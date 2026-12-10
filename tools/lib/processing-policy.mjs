import { join } from 'node:path';
import { REPO_ROOT } from './config.mjs';
import { boundedPrivateFile } from './vm-protocol.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { writeJsonAtomic } from './fsio.mjs';

export const PROCESSING_POLICY_FILE=join(REPO_ROOT,'tools','processing-policy.json');
const keys=(v,names)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...names].sort().join(',');
const id=n=>{if(!Number.isSafeInteger(n)||n<1)throw new Error('Processing policy requires positive integer thread IDs');return n;};
const text=s=>typeof s==='string'&&s.trim().length>0&&s.length<=500&&!/[\u0000-\u001f\u007f]/u.test(s);
export function parseProcessingPolicy(value) {
  if(!keys(value,['format','default','threads'])||value.format!=='zforum-processing-policy-1'||value.default!=='include'||!Array.isArray(value.threads))throw new Error('Invalid processing policy format');
  let previous=0;
  for(const row of value.threads){
    if(!keys(row,['thread','decision','reason','source'])||!['include','exclude','hold'].includes(row.decision)||!text(row.reason)||!text(row.source))throw new Error('Invalid processing policy entry');
    id(row.thread);if(row.thread<=previous)throw new Error('Processing policy IDs must be distinct and sorted');previous=row.thread;
  }
  const entries=new Map(value.threads.map(row=>[row.thread,Object.freeze({...row})]));
  const decision=thread=>entries.get(id(thread))??Object.freeze({thread,decision:'include',reason:'Standing inclusion of unlisted public topics',source:'D-266'});
  return Object.freeze({
    entries:Object.freeze([...entries.values()]),
    decision,
    allowed(threads){if(!Array.isArray(threads)||!threads.length)throw new Error('Processing policy requires nonempty source membership');return threads.map(decision).every(row=>row.decision==='include');},
    assert(threads){if(!Array.isArray(threads)||!threads.length)throw new Error('Processing policy requires nonempty source membership');for(const thread of threads){const row=decision(thread);if(row.decision!=='include')throw Object.assign(new Error(`Thread ${row.thread}: processing policy ${row.decision}`),{notInvoked:true});}},
  });
}
export function loadProcessingPolicy(file=PROCESSING_POLICY_FILE){return parseProcessingPolicy(parseStrictJson(new TextDecoder('utf-8',{fatal:true}).decode(boundedPrivateFile(file)),'Processing policy'));}
export function updateProcessingPolicy(file,changes) {
  if(!Array.isArray(changes)||new Set(changes.map(row=>row.thread)).size!==changes.length)throw new Error('Processing policy changes require distinct threads');
  const current=loadProcessingPolicy(file),entries=new Map(current.entries.map(row=>[row.thread,row]));
  for(const row of changes)entries.set(row.thread,row);
  const value={format:'zforum-processing-policy-1',default:'include',threads:[...entries.values()].sort((a,b)=>a.thread-b.thread)};
  parseProcessingPolicy(value);writeJsonAtomic(file,value);
}
export function assertProcessingTopics(topics,policy=loadProcessingPolicy()) {
  if(!Array.isArray(topics))throw new Error('Processing policy requires topic membership');
  for(const topic of topics)policy.assert(topic.threadIds);
}
export function assertLegacyExclusions(settings,policy) {
  // Frozen imports retain their original settings/hash, but cannot supply policy.
  if(settings.excludedDiscoveryThreads===undefined)return;
  if(!Array.isArray(settings.excludedDiscoveryThreads))throw new Error('Legacy exclusions require policy reconciliation');
  for(const thread of settings.excludedDiscoveryThreads){
    id(thread);
    if(!policy.entries.some(row=>row.thread===thread))throw new Error(`Thread ${thread}: legacy exclusion requires central policy reconciliation`);
  }
}
