import { DatabaseSync } from 'node:sqlite';
import { AUTOMATIC_POLICY, candidateTime } from './automatic-policy.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { importTimestamp } from './import-time.mjs';

const topicId=value=>typeof value==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
export class AutomaticLimit extends Error {constructor(){super('Automatic daily limit reached');this.notInvoked=true;}}

export class AutomaticLedger {
  constructor(file,clock=()=>Date.now()) {
    this.db=new DatabaseSync(file);this.clock=clock;
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS topics(day TEXT NOT NULL, topic TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(day,topic));
      CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY, day TEXT NOT NULL, topic TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS pending(run TEXT PRIMARY KEY, cycle TEXT NOT NULL, slot INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS queue(topic TEXT PRIMARY KEY, candidate TEXT NOT NULL, first_seen INTEGER NOT NULL, available_at INTEGER NOT NULL, failures INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS receipts(run TEXT PRIMARY KEY, topics INTEGER NOT NULL, at INTEGER NOT NULL);`);
  }
  close(){this.db.close();}
  day(){const now=this.clock();if(!Number.isSafeInteger(now)||now<0)throw new Error('Invalid automation clock');return new Date(now).toISOString().slice(0,10);}
  lastAttempt(topic){return this.db.prepare('SELECT max(at) AS n FROM topics WHERE topic=?').get(topic).n??0;}
  discoverySince(){const row=this.db.prepare("SELECT value FROM metadata WHERE key='discovery'").get();return row?new Date(Date.parse(importTimestamp(row.value))-300000).toISOString():undefined;}
  discovered(candidates,until){
    importTimestamp(until);this.db.exec('BEGIN IMMEDIATE');
    try {
      for(const candidate of candidates)this.enqueue(candidate);
      this.db.prepare("INSERT INTO metadata VALUES('discovery',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(until);
      this.db.exec('COMMIT');
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  syncProcessingPolicy(policy,store,at) {
    importTimestamp(at);
    const saved=this.db.prepare("SELECT value FROM metadata WHERE key='processing_policy'").get();
    const previous=saved?parseStrictJson(saved.value,'Stored processing policy'):[];
    if(!Array.isArray(previous)||previous.some(row=>!Number.isSafeInteger(row.thread)||row.thread<1||!['include','exclude','hold'].includes(row.decision)))throw new Error('Invalid stored processing policy');
    const released=previous.filter(row=>row.decision!=='include'&&policy.decision(row.thread).decision==='include');
    const baseline=released.length?store.discoveryBaseline():[];
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for(const {thread} of released){
        const existing=baseline.find(row=>row.thread===thread),id=existing?.topic??`thread-${thread}`;
        const thread_ids=existing?baseline.filter(row=>row.topic===id).map(row=>row.thread):[thread];
        this.enqueue({id,kind:existing?'existing':'new',thread_ids,baseline_release:existing?.release??null,active_threads:[],policy_release:at});
        this.db.prepare('UPDATE queue SET failures=0,available_at=? WHERE topic=?').run(this.clock(),id);
      }
      for(const row of this.db.prepare('SELECT topic,candidate FROM queue').all()){
        const candidate=parseStrictJson(row.candidate,'Queued processing policy');
        policy.allowed(candidate.thread_ids);
        if(candidate.thread_ids.some(id=>policy.decision(id).decision==='exclude'))this.remove(row.topic);
      }
      const decisions=policy.entries.map(({thread,decision})=>({thread,decision}));
      this.db.prepare("INSERT INTO metadata VALUES('processing_policy',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(decisions));
      this.db.exec('COMMIT');
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  enqueue(candidate) {
    if(!topicId(candidate.id))throw new Error('Invalid queue topic');
    this.db.prepare(`INSERT INTO queue VALUES(?,?,?,?,0) ON CONFLICT(topic) DO UPDATE SET candidate=excluded.candidate`)
      .run(candidate.id,JSON.stringify(candidate),this.clock(),this.clock());
  }
  queued(){return this.db.prepare('SELECT topic,candidate FROM queue WHERE available_at<=? ORDER BY first_seen,topic').all(this.clock())
    .map(row=>parseStrictJson(row.candidate,'Automatic queue'));}
  backlog(){return this.db.prepare('SELECT count(*) AS n FROM queue').get().n;}
  has(topic){if(!topicId(topic))throw new Error('Invalid queue topic');return this.db.prepare('SELECT 1 FROM queue WHERE topic=?').get(topic)!==undefined;}
  finishTopic(topic,snapshotAt){
    if(!topicId(topic))throw new Error('Invalid queue topic');
    const cutoff=Date.parse(importTimestamp(snapshotAt));
    const row=this.db.prepare('SELECT candidate FROM queue WHERE topic=?').get(topic);
    if(!row)throw new Error('Missing published queue topic');
    const candidate=parseStrictJson(row.candidate,'Automatic queue');
    const latest=candidateTime(candidate);
    if(!Number.isFinite(latest))throw new Error('Invalid queued activity');
    if(latest<=cutoff)this.remove(topic);
    else this.db.prepare('UPDATE queue SET failures=0,available_at=? WHERE topic=?').run(this.clock(),topic);
  }
  remove(topic){if(!topicId(topic))throw new Error('Invalid queue topic');this.db.prepare('DELETE FROM queue WHERE topic=?').run(topic);}
  defer(topic){
    const row=this.db.prepare('SELECT failures FROM queue WHERE topic=?').get(topic);
    if(!row)throw new Error('Missing queued topic');
    const failures=Math.min(row.failures+1,1000),delay=Math.min(7,2**Math.min(failures-1,3))*86400000;
    this.db.prepare('UPDATE queue SET failures=?,available_at=? WHERE topic=?').run(failures,this.clock()+delay,topic);
  }
  counts(){const day=this.day();return {topics:this.db.prepare('SELECT count(*) AS n FROM topics WHERE day=?').get(day).n,attempts:this.db.prepare('SELECT count(*) AS n FROM attempts WHERE day=?').get(day).n};}
  reserveTopic(topic) {
    if(!topicId(topic))throw new Error('Invalid automatic topic');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const day=this.day();
      if(this.db.prepare('SELECT 1 FROM topics WHERE day=? AND topic=?').get(day,topic)){this.db.exec('ROLLBACK');return false;}
      if(this.counts().topics>=AUTOMATIC_POLICY.maxTopics||this.counts().attempts>=AUTOMATIC_POLICY.maxAttempts)throw new AutomaticLimit();
      this.db.prepare('INSERT INTO topics VALUES(?,?,?)').run(day,topic,this.clock());this.db.exec('COMMIT');return true;
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  reserveAttempt(topic) {
    if(!topicId(topic))throw new Error('Invalid automatic topic');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const day=this.day();
      if(this.counts().attempts>=AUTOMATIC_POLICY.maxAttempts)throw new AutomaticLimit();
      if(!this.db.prepare('SELECT 1 FROM topics WHERE day=? AND topic=?').get(day,topic)){
        if(!this.db.prepare('SELECT 1 FROM topics WHERE topic=?').get(topic))throw new Error('Automatic topic not reserved');
        if(this.counts().topics>=AUTOMATIC_POLICY.maxTopics)throw new AutomaticLimit();
        this.db.prepare('INSERT INTO topics VALUES(?,?,?)').run(day,topic,this.clock());
      }
      const n=this.db.prepare('SELECT count(*) AS n FROM attempts WHERE day=? AND topic=?').get(day,topic).n;
      if(n>=AUTOMATIC_POLICY.topicAttempts)throw new AutomaticLimit();
      this.db.prepare('INSERT INTO attempts(day,topic,at) VALUES(?,?,?)').run(day,topic,this.clock());this.db.exec('COMMIT');
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  publishing(run,cycle,slot) {
    if(!uuid(run)||!uuid(cycle)||!Number.isSafeInteger(slot)||slot<0||slot>=AUTOMATIC_POLICY.maxTopics)throw new Error('Invalid automatic publication identity');
    this.db.prepare('INSERT INTO pending VALUES(?,?,?)').run(run,cycle,slot);
  }
  pending(){return this.db.prepare('SELECT * FROM pending ORDER BY rowid').all().map(row=>({...row}));}
  rejected(run,topic){
    if(!uuid(run)||!topicId(topic))throw new Error('Invalid rejected publication');
    this.db.exec('BEGIN IMMEDIATE');
    try{this.defer(topic);this.db.prepare('DELETE FROM pending WHERE run=?').run(run);this.db.exec('COMMIT');}
    catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  published(run,topics) {
    if(!uuid(run)||!Number.isSafeInteger(topics)||topics<1||topics>AUTOMATIC_POLICY.maxTopics)throw new Error('Invalid automatic receipt');
    this.db.exec('BEGIN IMMEDIATE');
    try {this.db.prepare('INSERT OR IGNORE INTO receipts VALUES(?,?,?)').run(run,topics,this.clock());this.db.prepare('DELETE FROM pending WHERE run=?').run(run);this.db.exec('COMMIT');}
    catch(error){this.db.exec('ROLLBACK');throw error;}
  }
}
