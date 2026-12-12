import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { parseStrictJson } from './strict-json.mjs';
import { quotaAlerts, renderPullReport, terminalStage } from './pull-report.mjs';

const ENDPOINT='https://api.clickup.com/api/v3/workspaces/90141839837/chat/channels/2kydymex-334/messages';
const messageId=value=>{if(typeof value!=='string'||!/^\d{1,30}$/.test(value))throw new Error('ClickUp message identity invalid');return value;};

export function clickUpClient({fetcher=fetch,tokenFile=join(homedir(),'.config/clickup/token')}={}) {
  async function request(method,url,body) {
    const token=readFileSync(tokenFile,'utf8').trim();
    if(!token||token.length>4096||/[\r\n]/.test(token))throw new Error('ClickUp credential unavailable');
    let response;
    try {response=await fetcher(url,{method,redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{Authorization:token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}
    catch {throw new Error('ClickUp network request uncertain');}
    if(!response.ok)throw new Error(`ClickUp HTTP ${response.status}`);
    const chunks=[];let size=0;
    for await(const chunk of response.body){size+=chunk.length;if(size>8*1024*1024)throw new Error('ClickUp response too large');chunks.push(chunk);}
    return parseStrictJson(Buffer.concat(chunks).toString('utf8'),'ClickUp response');
  }
  return {
    async send(content) {
      if(typeof content!=='string'||content.length>40000)throw new Error('ClickUp message length invalid');
      const response=await request('POST',ENDPOINT,{type:'message',content,content_format:'text/md'});
      return messageId(response.id);
    },
    async find(marker,since) {
      let cursor=null;
      const seen=new Set();
      for(let page=0;page<100;page++){
        const url=new URL(ENDPOINT);url.searchParams.set('limit','100');url.searchParams.set('content_format','text/md');
        if(cursor!==null)url.searchParams.set('cursor',cursor);
        const result=await request('GET',url.href);
        if(!Array.isArray(result.data))throw new Error('ClickUp history invalid');
        let older=false;
        for(const row of result.data){
          messageId(row.id);
          if(typeof row.content!=='string'||row.content.length>100000||!Number.isSafeInteger(row.date)||row.date<0)throw new Error('ClickUp history message invalid');
          if(row.content.includes(marker))return row.id;
          if(row.date<since-60000)older=true;
        }
        if(older||result.next_cursor===null||result.next_cursor===undefined)return null;
        if(typeof result.next_cursor!=='string'||result.next_cursor.length>4096||seen.has(result.next_cursor))throw new Error('ClickUp history cursor invalid');
        cursor=result.next_cursor;seen.add(cursor);
      }
      throw new Error('ClickUp history reconciliation incomplete');
    },
  };
}

export class PullNotifications {
  constructor(file){
    this.db=new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY, created INTEGER NOT NULL, body TEXT NOT NULL,
        metadata TEXT NOT NULL, attempted INTEGER NOT NULL DEFAULT 0, message TEXT, delivered INTEGER);
      CREATE TABLE IF NOT EXISTS state(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
  }
  close(){this.db.close();}
  pending(){return this.db.prepare('SELECT * FROM outbox WHERE delivered IS NULL ORDER BY created LIMIT 1').get();}
  last(){const row=this.db.prepare("SELECT value FROM state WHERE key='last'").get();return row?parseStrictJson(row.value,'Notification state'):null;}
  enqueue(report){
    if(this.pending())throw new Error('Notification delivery pending');
    const last=this.last();
    const previousAlerts=last?.alerts??[];
    const alerts=quotaAlerts(report),newAlert=alerts.some(a=>!previousAlerts.includes(a));
    const saved=this.db.prepare("SELECT value FROM state WHERE key='observation'").get();
    const previous=saved?parseStrictJson(saved.value,'Notification observation'):null;
    const failureSince=report.stage==='failed'?(previous?.failureSince??report.statusAt):null;
    this.db.prepare("INSERT INTO state VALUES('observation',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(JSON.stringify({failureSince}));
    const final=['complete','daily_limit'].includes(report.stage)&&report.statusAt>=Date.parse(report.day)&&last?.finalDay!==report.day;
    const blocked=report.stage==='failed'&&(['authentication','policy_mismatch','disk_space'].includes(report.failureReason)||report.now-failureSince>=3600000);
    const stalled=!terminalStage(report.stage)&&report.statusAge>=3600000;
    const incident=blocked?`failed:${failureSince}:${report.failureReason}`:stalled?`stalled:${report.statusAt}`:null;
    const previousIncidents=last?.incidents??[];
    const newIncident=incident!==null&&!previousIncidents.includes(incident);
    if(!final&&!newAlert&&!newIncident)return false;
    const id=randomUUID(),marker=`Forum report receipt: ${id}`;
    const body=renderPullReport(report,{initial:!last,alert:newAlert})+`\n\n${marker}`;
    const metadata={at:report.now,finalDay:final?report.day:last?.finalDay??null,
      alerts:[...new Set([...previousAlerts,...alerts])].slice(-200),
      incidents:[...new Set([...previousIncidents,...(incident===null?[]:[incident])])].slice(-100)};
    this.db.prepare('INSERT INTO outbox(id,created,body,metadata) VALUES(?,?,?,?)').run(id,report.now,body,JSON.stringify(metadata));
    return true;
  }
  async deliver(client,now){
    const pending=this.pending();if(!pending)return null;
    const marker=`Forum report receipt: ${pending.id}`;
    let id=null;
    if(pending.attempted){
      id=await client.find(marker,pending.created);
      // Give a timed-out successful POST time to appear before resending.
      if(id===null&&now-pending.attempted<120000)throw new Error('ClickUp delivery awaiting reconciliation');
    }
    if(id===null){
      this.db.prepare('UPDATE outbox SET attempted=? WHERE id=?').run(now,pending.id);
      id=await client.send(pending.body);
      // An HTTP success alone is not our verified delivery receipt.
      const found=await client.find(marker,pending.created);
      if(found!==id)throw new Error('ClickUp delivery not yet verified');
    }
    messageId(id);
    this.db.exec('BEGIN IMMEDIATE');
    try{
      this.db.prepare('UPDATE outbox SET message=?,delivered=? WHERE id=?').run(id,now,pending.id);
      this.db.prepare("INSERT INTO state VALUES('last',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(pending.metadata);
      this.db.exec('COMMIT');
    }catch(error){this.db.exec('ROLLBACK');throw error;}
    return id;
  }
}
