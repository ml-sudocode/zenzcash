import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { boundedPrivateFile } from './vm-protocol.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { importTimestamp } from './import-time.mjs';

const read=file=>parseStrictJson(boundedPrivateFile(file).toString('utf8'),'Pull report details');
const positive=n=>{if(!Number.isSafeInteger(n)||n<1)throw new Error('Invalid report post identifier');return n;};
const time=value=>Date.parse(importTimestamp(value));
const reference=value=>{
  if(typeof value!=='string'||!(/^[1-9]\d*\/[1-9]\d*$/).test(value))throw new Error('Invalid report post reference');
  const [thread,post]=value.split('/').map(Number);positive(thread);positive(post);return value;
};
const list=value=>{if(!Array.isArray(value))throw new Error('Invalid report detail list');return value;};

// Diagnostic text can influence only this closed vocabulary, never outgoing prose.
export function diagnosticReason(text) {
  if(typeof text!=='string')throw new Error('Invalid report diagnostic');
  if(text.includes('the first cite must be the earliest post making the point'))return 'citation_order';
  if(text.includes('not verbatim authored text'))return 'quotation_mismatch';
  if(text.includes('validation failed'))return 'validation';
  if(text.includes('session has expired')||text.includes('auth_invalid')||text.includes('renewal_failed'))return 'authentication';
  if(text.includes('Host and production processing policies differ'))return 'policy_mismatch';
  if(text.includes('Insufficient automatic preparation space')||text.includes('ENOSPC'))return 'disk_space';
  if(text.includes('Fly.io API')&&/timed out|timeout|tunnel unavailable/.test(text))return 'fly_connection';
  if(/timed out|timeout|tunnel unavailable|ECONNRESET|ENOTFOUND/.test(text))return 'connection';
  return 'unknown';
}

export const REASON_TEXT=Object.freeze({
  citation_order:'A summary cited a later post before the earliest supporting post.',
  quotation_mismatch:'A quoted passage did not exactly match the original post, sometimes because of changed or invisible characters.',
  validation:'The returned content did not meet the required structure or evidence checks.',
  authentication:'A service login expired or could not be renewed.',
  policy_mismatch:'The pull host and production have different processing policies; processing stopped before further spending.',
  disk_space:'There was not enough free disk space to prepare the pull.',
  fly_connection:'The connection to Fly, which hosts production, timed out or could not be established.',
  connection:'A service connection timed out or could not be established.',
  unknown:'The recorded error needs inspection of the private diagnostics; its cause is not classified.',
});

export function attemptReasons(directory, attempts) {
  const problems=attempts.filter(a=>a.accepted===false||a.status==='failed');
  if(!problems.length)return [];
  const reasons=new Set(problems.filter(a=>a.status==='failed').map(a=>diagnosticReason(a.error??'')));
  const hashes=new Set(problems.filter(a=>a.accepted===false).map(a=>{
    if(typeof a.request_sha256!=='string'||!(/^[a-f0-9]{64}$/).test(a.request_sha256))throw new Error('Invalid diagnostic request hash');
    return a.request_sha256;
  }));
  const folder=join(directory,'attempts');
  if(existsSync(folder))for(const name of readdirSync(folder)){
    if(!/^[\w-]+\.json$/.test(name))throw new Error('Invalid diagnostic artifact name');
    const record=read(join(folder,name));
    if(hashes.has(record.request_sha256)&&record.problem!==null)reasons.add(diagnosticReason(record.problem));
  }
  if(!reasons.size)reasons.add('unknown');
  return [...reasons].sort();
}

export function workerFailure(file) {
  return existsSync(file)?diagnosticReason(boundedPrivateFile(file).toString('utf8')):'unknown';
}

// Only identifiers, timestamps, scores and citation membership cross this projection.
export function postSamples(data,manifest,topic,threads,publishedAt) {
  if(data.topic?.id!==topic)throw new Error('Sample topic differs from publication');
  const fresh=new Set();
  for(const a of list(manifest.attempts))if(a.task==='marks'&&a.status==='complete'){
    const match=/^marks-([1-9]\d*)-/.exec(a.job);
    if(!match)throw new Error('Invalid sample analysis job');
    const thread=positive(Number(match[1]));
    if(!threads.includes(thread))throw new Error('Sample analysis thread differs');
    const accepted=a.accepted_posts??(a.accepted===true?a.requested_posts:[]);
    for(const n of list(accepted))fresh.add(`${thread}/${positive(n)}`);
  }
  const cited=new Set();
  for(const point of list(data.topic.points))for(const ref of list(point.cites))cited.add(reference(ref));
  for(const entries of Object.values(data.recaps))for(const entry of list(entries))for(const ref of list(entry.cites))cited.add(reference(ref));
  const result=[],seen=new Set(),seenThreads=new Set();
  for(const thread of list(data.topic.threads)){
    positive(thread.id);
    if(!threads.includes(thread.id)||seenThreads.has(thread.id))throw new Error('Sample source membership differs');
    seenThreads.add(thread.id);
    for(const p of list(thread.posts)){
      const key=reference(p.key);positive(p.number);
      if(key!==`${thread.id}/${p.number}`||seen.has(key))throw new Error('Sample post identity differs');
      seen.add(key);
      if(typeof p.hidden!=='boolean')throw new Error('Invalid sample visibility');
      if(p.hidden||p.analysis===null||!fresh.has(key))continue;
      const score=p.analysis.dimensions.contribution.score;
      if(score!==null&&(!Number.isInteger(score)||score<0||score>3))throw new Error('Invalid sample contribution score');
      const created=time(p.created_at);
      if(created>publishedAt)throw new Error('Sample post is newer than publication');
      result.push({topic,thread:thread.id,post:p.number,created,publishedAt,score,cited:cited.has(key)});
    }
  }
  if(seenThreads.size!==threads.length)throw new Error('Sample source membership differs');
  return result;
}

export function choosePostSamples(rows) {
  // Prefer substantive, recent posts; use diverse topics rather than three hits
  // from one long discussion. The score is the existing model's opinion.
  const rank=p=>(p.score!==null&&p.score>=2?8:0)+(p.publishedAt-p.created<=7*86400000?4:0)+(p.cited?2:0)+(p.score===null?0:p.score/4);
  const ordered=[...rows].sort((a,b)=>rank(b)-rank(a)||b.created-a.created||a.thread-b.thread||a.post-b.post);
  const chosen=[],topics=new Set(),keys=new Set();
  for(const distinct of [true,false])for(const p of ordered){
    const key=`${p.thread}/${p.post}`;
    if(chosen.length===3)return chosen;
    if(keys.has(key)||distinct&&topics.has(p.topic))continue;
    chosen.push(p);topics.add(p.topic);keys.add(key);
  }
  return chosen;
}

export function reportStatus(r,policy) {
  const states={starting:'Starting the pull.',recovering:'Checking whether an interrupted publication already reached the site.',
    backup:'Getting a fresh production backup before processing forum updates.',discovery:'Checking the forum for new or updated discussions.',
    fetching:'Downloading the selected forum posts.',analyzing:'AI is summarizing posts and checking their evidence.',
    publishing:'Publishing validated updates to the live site.',complete:'Finished the currently eligible work; queued or held topics may remain.',
    failed:`The pull stopped. ${REASON_TEXT[r.failureReason]}`};
  if(r.stage!=='daily_limit')return states[r.stage];
  if(r.ledger.topics>=policy.maxTopics)return `Finished the daily allowance: ${r.ledger.topics} of ${policy.maxTopics} topics attempted. This is not the subscription quota.`;
  if(r.ledger.reserved>=policy.maxAttempts)return `Finished the daily allowance of ${policy.maxAttempts} AI calls. This is not the subscription quota.`;
  return 'Stopped at a per-topic or daily work allowance; remaining work stays queued.';
}
