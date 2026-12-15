import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { boundedPrivateFile } from './vm-protocol.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { summarizeAttempts } from './import-audit.mjs';
import { AUTOMATIC_POLICY } from './automatic-policy.mjs';
import { loadProcessingPolicy } from './processing-policy.mjs';
import { readJsonStrict } from './fsio.mjs';
import { workerFailure, postSamples, choosePostSamples, reportStatus, REASON_TEXT } from './pull-report-details.mjs';
import { explainCalls, renderCall, PREVENTION, MAX_CALL_DETAILS, MAX_TOPIC_PROBLEMS } from './pull-call-details.mjs';
import { scanDetails,renderScanDetails } from './pull-scan-details.mjs';

const DAY=86400000;
export const WEEKLY_QUOTA_MINUTES=7*24*60;
export const reportInteger=(n,max=Number.MAX_SAFE_INTEGER)=>{
  if(!Number.isSafeInteger(n)||n<0||n>max)throw new Error('Report numeric field invalid');return n;
};
const enumeration=(value,values)=>{if(!values.includes(value))throw new Error('Report enum invalid');return value;};
const array=value=>{if(!Array.isArray(value))throw new Error('Report array invalid');return value;};
const read=file=>parseStrictJson(boundedPrivateFile(file).toString('utf8'),'Report input');
const timestamp=value=>{if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)||!Number.isFinite(Date.parse(value)))throw new Error('Report timestamp invalid');return Date.parse(value);};
const UUID=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const TOPIC=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const terminalStage=stage=>['complete','failed','daily_limit'].includes(stage);
const tokens=rows=>{const n=summarizeAttempts(rows);return reportInteger(n.input_tokens+n.output_tokens);};

export function parseQuota(value) {
  if(!value||Object.keys(value).sort().join(',')!=='format,observed_at,windows'||value.format!==1)throw new Error('Quota report invalid');
  const observed=value.observed_at===null?null:reportInteger(value.observed_at,32503680000);
  const windows=array(value.windows).map(w=>{
    if(Object.keys(w).sort().join(',')!=='minutes,resets_at,used_percent,window')throw new Error('Quota window invalid');
    return {window:enumeration(w.window,['primary','secondary']),used_percent:reportInteger(w.used_percent,10000),
      minutes:w.minutes===null?null:reportInteger(w.minutes,525600),resets_at:w.resets_at===null?null:reportInteger(w.resets_at,32503680000)};
  });
  if(windows.length>2||new Set(windows.map(w=>w.window)).size!==windows.length||windows.some(w=>w.minutes===0||w.resets_at===0)||observed===null&&windows.length)throw new Error('Quota windows invalid');
  return {format:1,observed_at:observed,windows};
}

export function parseAttempt(a,topic,run,index,threads) {
  if(typeof a.job!=='string'||!/^\w[\w-]{0,200}$/.test(a.job))throw new Error('Report job invalid');
  const task=enumeration(a.task,['summary','marks','recap']);
  const status=enumeration(a.status,['running','complete','failed']);
  if(![null,true,false].includes(a.accepted))throw new Error('Report acceptance invalid');
  let usage=null;
  if(a.usage!==null){
    if(!a.usage||Object.keys(a.usage).sort().join(',')!=='cached_input_tokens,input_tokens,output_tokens')throw new Error('Report usage invalid');
    usage=Object.fromEntries(Object.entries(a.usage).map(([k,v])=>[k,reportInteger(v,1e9)]));
    if(usage.cached_input_tokens>usage.input_tokens)throw new Error('Report cached input invalid');
  }
  if(a.elapsed_ms!==null&&(!Number.isFinite(a.elapsed_ms)||a.elapsed_ms<0))throw new Error('Report duration invalid');
  const section=/-section-(\d+)$/.exec(a.job),merge=/-merge-(\d+)-(\d+)$/.exec(a.job);
  const step=task==='marks'?'Reply analysis':task==='recap'?'What’s New recap':section?`History summary section ${reportInteger(Number(section[1]))}`:
    merge?`Summary merge ${reportInteger(Number(merge[1]))}, group ${reportInteger(Number(merge[2]))}`:'Final summary';
  return {topic,run,index,threads,job:a.job,task,status,accepted:a.accepted,usage,elapsed_ms:a.elapsed_ms,at:timestamp(a.started_at),step};
}

export function collectPullReport(work,now,quota) {
  reportInteger(now);
  const automatic=join(work,'automatic'),status=read(join(automatic,'status.json'));
  if(status.format!==1||Object.keys(status).sort().join(',')!=='attempts_today,format,stage,topics_failed,topics_published,topics_queued')throw new Error('Pull status invalid');
  const stage=enumeration(status.stage,['starting','recovering','backup','discovery','fetching','analyzing','publishing','daily_limit','complete','failed']);
  for(const key of ['topics_failed','topics_published','topics_queued','attempts_today'])reportInteger(status[key]);
  const statusAt=Math.min(now,Math.floor(statSync(join(automatic,'status.json')).mtimeMs));
  const day=new Date(terminalStage(stage)?statusAt:now).toISOString().slice(0,10),midnight=Date.parse(`${day}T00:00:00.000Z`);
  const through=Math.min(now,midnight+DAY-1);
  const rows=[],scans=[],reused=[],holds=[],diagnostics=[],samples=[];
  const db=new DatabaseSync(join(automatic,'ledger.sqlite'),{readOnly:true});
  let ledger,publications,deferred;
  try {
    db.exec('PRAGMA busy_timeout=5000; BEGIN');
    ledger={queued:db.prepare('SELECT count(*) n FROM queue').get().n,
      deferred:db.prepare('SELECT count(*) n FROM queue WHERE failures>0').get().n,
      pending:db.prepare('SELECT count(*) n FROM pending').get().n,
      published:db.prepare('SELECT coalesce(sum(topics),0) n FROM receipts WHERE at>=? AND at<=?').get(midnight,through).n,
      reserved:db.prepare('SELECT count(*) n FROM attempts WHERE day=?').get(day).n,
      topics:db.prepare('SELECT count(*) n FROM topics WHERE day=?').get(day).n};
    Object.values(ledger).forEach(n=>reportInteger(n));
    const latest=db.prepare('SELECT max(at) at FROM receipts WHERE at<=?').get(now).at;
    publications=latest===null?[]:db.prepare('SELECT run,at FROM receipts WHERE at>=? AND at<=? ORDER BY at').all(Math.floor(reportInteger(latest)/DAY)*DAY,now);
    for(const row of publications){if(!UUID.test(row.run))throw new Error('Report publication invalid');reportInteger(row.at);}
    deferred=db.prepare('SELECT topic,available_at FROM queue WHERE failures>0 ORDER BY available_at,topic').all().map(row=>{
      if(!TOPIC.test(row.topic))throw new Error('Report deferred topic invalid');
      return {topic:row.topic,at:reportInteger(row.available_at)};
    });
    db.exec('COMMIT');
  }finally{db.close();}
  const published=new Map(publications.map(row=>[row.run,row.at]));
  const imports=join(work,'imports');
  for(const run of readdirSync(imports).filter(name=>UUID.test(name))){
    const root=join(imports,run),marker=join(root,'automatic-policy.json');
    if(!existsSync(marker))continue;
    const policy=read(marker);
    if(policy.policy!==AUTOMATIC_POLICY.id||policy.authorization!=='D-266')throw new Error('Automatic report policy invalid');
    const report=read(join(root,'report.json'));
    const topics=array(report.topics);
    let recent=false;
    for(const topic of topics){
      if(typeof topic.id!=='string'||!TOPIC.test(topic.id))throw new Error('Report topic invalid');
      const threads=array(topic.threadIds).map(id=>{reportInteger(id);if(id===0)throw new Error('Report thread invalid');return id;});
      if(!threads.length)throw new Error('Report threads empty');
      const path=join(root,topic.id,'candidate','manifest.json');
      if(!existsSync(path))continue;
      const manifest=read(path),attempts=array(manifest.attempts).map((a,i)=>parseAttempt(a,topic.id,run,i,threads));
      rows.push(...attempts);
      const details=explainCalls(join(root,topic.id,'candidate'),manifest.attempts,attempts,midnight,through);
      if(details.length)diagnostics.push({topic:topic.id,threads,calls:details.length,
        partial:details.filter(a=>a.retained!==null&&a.retained>0).length,details,
        reasons:[...new Set(details.map(a=>a.reason))].sort(),published:published.has(run),
        retryAt:deferred.find(row=>row.topic===topic.id)?.at??null});
      // Published site files contain full histories and exceed the VM-result size
      // cap. Use the importer's reader, then project only checked sample metadata.
      if(published.has(run))samples.push(...postSamples(readJsonStrict(join(root,topic.id,'candidate','site.json')),manifest,topic.id,threads,published.get(run)));
      if(attempts.some(a=>a.at>=midnight&&a.at<=through)){
        recent=true;
        reused.push(...array(manifest.jobs).filter(j=>{if(typeof j.reused!=='boolean')throw new Error('Report reuse invalid');return j.reused;}));
      }
    }
    if(recent){
      const file=join(root,'source-scan.json');
      if(existsSync(file)){
        const scan=read(file);if(scan.format!=='zforum-source-scan-1')throw new Error('Report scan invalid');
        scans.push({run,threads:topics.flatMap(t=>t.threadIds),status:enumeration(scan.status,['running','complete','incomplete','failed']),count:scan.finding_count===null?null:reportInteger(scan.finding_count),details:scanDetails(root,scan,run)});
      }
      const holdFile=join(root,'spending-holds.json');
      if(existsSync(holdFile)){
        const active=read(holdFile).active;
        if(!active||typeof active!=='object'||Array.isArray(active))throw new Error('Report holds invalid');
        holds.push(...Object.keys(active).map(id=>{if(!TOPIC.test(id))throw new Error('Report hold invalid');return id;}));
      }
    }
  }
  const today=rows.filter(a=>a.at>=midnight&&a.at<=through),week=rows.filter(a=>a.at>=now-7*DAY&&a.at<=now);
  const retries=today.filter(a=>rows.some(prior=>prior.run===a.run&&prior.topic===a.topic&&prior.job===a.job&&prior.index<a.index)).length;
  const groups=[...new Set(today.map(a=>a.topic))].map(topic=>{
    const attempts=today.filter(a=>a.topic===topic);return {threads:attempts[0].threads,tokens:tokens(attempts),attempts:attempts.length};
  }).sort((a,b)=>b.tokens-a.tokens);
  return {now,day,stage,statusAt,statusAge:now-statusAt,ledger,diagnostics,samples:choosePostSamples(samples),
    failureReason:stage==='failed'?workerFailure(join(automatic,'failure-private.log')):null,
    today:summarizeAttempts(today),week:summarizeAttempts(week),summaryTokens:tokens(today.filter(a=>a.task==='summary'||a.task==='recap')),
    replyTokens:tokens(today.filter(a=>a.task==='marks')),retries,reused:reused.length,groups,
    jobs:today.filter(a=>a.usage!==null).map(a=>({threads:a.threads,step:a.step,tokens:tokens([a]),accepted:a.accepted})).sort((a,b)=>b.tokens-a.tokens),
    scans,holds:holds.length,policyHolds:loadProcessingPolicy().entries.filter(row=>row.decision==='hold').map(row=>row.thread),quota:parseQuota(quota)};
}

export function quotaAlerts(report) {
  const q=report.quota;
  if(q.observed_at===null||report.now-q.observed_at*1000>30*60000)return [];
  return q.windows.filter(w=>w.resets_at!==null&&w.resets_at*1000>report.now).flatMap(w=>
    [75,90,100].filter(n=>w.used_percent>=n).map(n=>`${w.window}:${w.minutes}:${w.resets_at}:${n}`));
}

const number=n=>reportInteger(n).toLocaleString('en-US');
const date=ms=>new Date(ms).toISOString().replace('T',' ').slice(0,16)+' UTC';
const links=ids=>ids.slice(0,6).map(id=>`[Thread ${reportInteger(id)}](https://forum.zcashcommunity.com/t/${reportInteger(id)})`).join(', ');
export function renderPullReport(r,{initial=false,alert=false,weeklyQuota=[]}={}) {
  const t=r.today,w=r.week,total=t.input_tokens+t.output_tokens;
  const calls=r.diagnostics.flatMap(d=>d.details.map(detail=>({threads:d.threads,detail})));
  const reasons=[...new Set(calls.map(c=>c.detail.reason))].sort();
  const text=[`**Forum pull — ${r.day} (UTC)**`,
    initial?'Automatic ClickUp reporting is enabled; reports use no AI calls.':alert?'Subscription usage has crossed a notification threshold.':'Daily pull update.',
    `${r.day!==new Date(r.now).toISOString().slice(0,10)?`Last pull status (${date(r.statusAt)}): `:''}${reportStatus(r,AUTOMATIC_POLICY)}`,
    `${number(r.ledger.published)} topics published on ${r.day}. Awaiting retry: ${number(r.ledger.deferred)}. Total backlog: ${number(r.ledger.queued)} topics, including held work; these are not all failures and are retained for later pulls.`,
    '', `**Usage for ${r.day} (UTC)**`,
    `${number(total)} reported tokens: ${number(t.input_tokens)} input + ${number(t.output_tokens)} output. Cached input: ${number(t.cached_input_tokens)} (already included in input).`,
    `Topic summaries and recaps: ${number(r.summaryTokens)} tokens; individual post analysis: ${number(r.replyTokens)} tokens.`,
    `${number(t.invocations)} AI calls: ${number(t.accepted)} fully accepted; ${number(t.rejected)} returned results that were not fully valid; ${number(t.failed)} execution failures; ${number(t.incomplete)} still running. ${number(r.retries)} calls retried earlier jobs; ${number(r.reused)} saved job results reused without another AI call.`,
    `Usage unavailable for ${number(t.unknown_usage)} calls, including running work. Calls counted against the daily allowance: ${number(r.ledger.reserved)} of ${number(AUTOMATIC_POLICY.maxAttempts)}.`,
    `Rolling 7 days, automated pulls: ${number(w.input_tokens+w.output_tokens)} reported tokens; ${number(w.invocations)} attempts, ${number(w.unknown_usage)} with unknown usage.`,
    '', '**Problems and retries**',
    ...r.diagnostics.slice(0,MAX_TOPIC_PROBLEMS).map(d=>`${links(d.threads)}: ${number(d.calls)} ${d.calls===1?'call':'calls'} had problems${d.partial?`; ${number(d.partial)} retained valid results for some posts`:''}. ${d.reasons.map(reason=>REASON_TEXT[reason]).join(' ')} ${d.published?'The topic subsequently passed checks and was published.':d.retryAt!==null?`The update remains queued; eligible to retry after ${date(d.retryAt)}.`:'No successful publication is recorded for this update yet.'}`),
    ...(r.diagnostics.length>MAX_TOPIC_PROBLEMS?[`Showing ${MAX_TOPIC_PROBLEMS} of ${number(r.diagnostics.length)} topic problem summaries; all calls remain included in the usage totals.`]:[]),
    ...(r.diagnostics.length?[]:['No AI-call problems recorded for this reporting day.']),
    ...(calls.length?['', '**Why individual calls had problems**',
      'Validation retries receive the failed checks and previous output to correct. Each retry is another AI call. Usage totals count each call once; retry references below describe those same calls.',
      ...calls.slice(0,MAX_CALL_DETAILS).map(c=>`${links(c.threads)} — ${renderCall(c.detail)}`),
      ...(calls.length>MAX_CALL_DETAILS?[`Showing ${MAX_CALL_DETAILS} of ${number(calls.length)} problematic calls; all remain included in the usage totals.`]:[]),
      '', '**Failure prevention — current behavior and suggested next steps**',
      ...reasons.map(reason=>PREVENTION[reason])]:[]),
    '', '**Posts to spot-check from the latest publications**',
    ...r.samples.map(p=>`[Thread ${reportInteger(p.thread)}, post ${reportInteger(p.post)} — view on Zenzcash](https://zenzcash.com/#/topic/${p.topic}/post/${p.thread}/${p.post}) · [Original forum post](https://forum.zcashcommunity.com/t/${p.thread}/${p.post}). Posted ${date(p.created)}; published ${date(p.publishedAt)}. ${p.cited?'Cited in the topic summary or recap. ':''}${p.score!==null&&p.score>=2?'Existing analysis rated it as adding information.':'Included for a varied spot-check.'}`),
    ...(r.samples.length?['Selected from newly analyzed, published posts using recency, citations and existing contribution scores; no extra AI calls.']:['No newly analyzed posts available from the latest publications.']),
    '', `**Most expensive topics for ${r.day}**`,
    ...r.groups.slice(0,5).map(g=>`${links(g.threads)}: ${number(g.tokens)} tokens (${total?(g.tokens/total*100).toFixed(1):'0.0'}%); ${number(g.attempts)} attempts.`),
    ...(r.groups.length?[]:['No AI calls recorded for this reporting day.']),
    '', `**Most expensive individual AI calls for ${r.day}**`,
    ...r.jobs.slice(0,5).map(j=>`${links(j.threads)} — ${j.step}: ${number(j.tokens)} tokens${j.accepted===false?' (result not accepted in full)':''}.`),
    '', '**Subscription allowance**'];
  const q=r.quota;
  if(!q.windows.length)text.push('Quota reading unavailable; token totals cannot establish the percentage of the weekly allowance.');
  else{
    text.push(`Observed ${date(q.observed_at*1000)}${r.now-q.observed_at*1000>30*60000?' — stale; current remaining allowance is unknown':''}.`);
    for(const v of q.windows)text.push(`${v.minutes===WEEKLY_QUOTA_MINUTES?'Weekly':v.minutes===300?'5-hour':v.minutes===null?'Unspecified window':`${number(v.minutes)}-minute window`}: ${number(v.used_percent)}% used, ${number(Math.max(0,100-v.used_percent))}% remaining at observation; reset ${v.resets_at===null?'unknown':date(v.resets_at*1000)}${v.resets_at!==null&&v.resets_at*1000<=r.now?' (reset has passed; refresh needed)':''}.`);
  }
  if(weeklyQuota.length){
    text.push('', '**Completed weekly allowance**');
    for(const week of weeklyQuota){
      if(!week||Object.keys(week).sort().join(',')!=='observed_at,resets_at,used_percent')throw new Error('Weekly recap fields invalid');
      const reset=reportInteger(week.resets_at,32503680000),observed=reportInteger(week.observed_at,32503680000),used=reportInteger(week.used_percent,10000);
      if(reset<WEEKLY_QUOTA_MINUTES*60||observed<reset-WEEKLY_QUOTA_MINUTES*60||observed>=reset||reset*1000>r.now)throw new Error('Weekly recap interval invalid');
      text.push(`Week ending ${date(reset*1000)}: last recorded usage was ${number(used)}% of the weekly allowance; ${number(Math.max(0,100-used))}% remained at that reading.`,
        `Reading taken ${date(observed*1000)}, ${number(Math.ceil((reset-observed)/60))} minutes before reset. This is the last observed percentage, not a confirmed final total; later use may be missing.`);
    }
    text.push('This measures the dedicated subscription account, not just forum pulls. Reported token totals are separate and are not converted into quota percentages.');
  }
  text.push('', '**Security and development review**');
  const findings=r.scans.reduce((n,s)=>n+(s.count??0),0),incomplete=r.scans.filter(s=>s.status!=='complete').length;
  if(findings)text.push(`${number(findings)} suspicious-pattern scan findings across this reporting day's active imports. These are review cues, not confirmed attacks; benign discussions can match. Automatic publication does not wait for human review.`);
  text.push(...renderScanDetails(r.scans));
  if(incomplete)text.push(`${number(incomplete)} source scans incomplete or running; inspect before diagnosing a security issue.`);
  if(t.rejected||t.failed)text.push('AI-call problems are explained above. Partially valid results are retained; rejected content must pass validation before publication.');
  if(r.holds)text.push(`${number(r.holds)} active spending holds. Accepted work is retained; additional work is deferred under the automatic budget policy.`);
  if(r.ledger.pending)text.push(`${number(r.ledger.pending)} publication receipts pending. This can be normal during publishing; recovery verifies whether the transaction committed before retrying.`);
  if(r.stage==='failed')text.push('The overall pull stopped; this is separate from the AI-call counts. The service retries automatically after failure.');
  if(!terminalStage(r.stage)&&r.statusAge>60*60000)text.push('The active-stage status is over one hour old. Check whether the worker is stalled.');
  if(!findings&&!incomplete&&!t.rejected&&!t.failed&&!r.holds&&!r.ledger.pending&&r.stage!=='failed')text.push('No new review signals recorded in these counters. This is not a security audit or proof that content is safe.');
  text.push(`Central processing policy holds ${number(r.policyHolds.length)} threads for scope or identity review, including: ${links(r.policyHolds)}. Held threads do not receive new processing.`,
    'Counts and links are generated from validated fields. Forum text, model prose and private logs are excluded.',
    '', 'Accounting covers automated pull attempts, not development chats or other account activity. VM-reported tokens are advisory; subscription percentages are separately observed on the host. Each ClickUp member controls phone/email notifications for followed channels.');
  return text.join('\n');
}
