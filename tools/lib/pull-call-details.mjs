import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { boundedPrivateFile } from './vm-protocol.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { diagnosticReason, REASON_TEXT } from './pull-report-details.mjs';

const integer=(n,min=0)=>{if(!Number.isSafeInteger(n)||n<min)throw new Error('Invalid call detail integer');return n;};
const list=value=>{if(!Array.isArray(value))throw new Error('Invalid call detail list');return value;};
const ids=value=>{const result=list(value).map(n=>integer(n,1));if(new Set(result).size!==result.length)throw new Error('Duplicate call post identifier');return result;};
const ref=(value,threads)=>{
  if(typeof value!=='string'||!(/^[1-9]\d*\/[1-9]\d*$/).test(value))throw new Error('Invalid call citation');
  const [thread,post]=value.split('/').map(n=>integer(Number(n),1));
  if(!threads.includes(thread))throw new Error('Call citation outside source threads');
  return {thread,post};
};
const usageMatches=(a,b)=>a===null?b===null:b!==null&&typeof b==='object'&&['input_tokens','cached_input_tokens','output_tokens'].every(k=>a[k]===b[k]);
const tokens=a=>a.usage===null?null:integer(a.usage.input_tokens+a.usage.output_tokens);
const control=code=>code<32&&![9,10,13].includes(code)||code>=127&&code<=159||code>=0x200b&&code<=0x200f||code>=0x202a&&code<=0x202e||code>=0x2060&&code<=0x2069;
export const MAX_CALL_DETAILS=6;
export const MAX_TOPIC_PROBLEMS=6;

export function validationEvidence(record,attempt,threads) {
  if(typeof record.problem!=='string')throw new Error('Invalid call diagnostic text');
  const output=record.raw_output??record.output,citations=[],posts=new Set(),codes=new Set();
  if(diagnosticReason(record.problem)==='evidence_reference')for(const post of list(output?.posts)){
    if(post?.invalid_evidence_reference!==true)continue;
    const number=integer(post.post_number,1);
    if(!attempt.requested.includes(number))throw new Error('Diagnostic post differs from requested output');
    posts.add(number);
  }
  for(const match of record.problem.matchAll(/points\[(\d+)\]\.cites: the first cite must be the earliest post making the point/g)){
    const index=integer(Number(match[1]));
    const cites=list(output?.points?.[index]?.cites).map(value=>ref(value,threads));
    citations.push({point:integer(index+1,1),order:cites.slice(0,4),total:cites.length});
  }
  const pattern=/posts\[(\d+)\] \(#(\d+)\)\.(claims\[(\d+)\]\.exact_span|dimensions\.(reasoning|tone|contribution)\.evidence_spans\[(\d+)\]): not verbatim authored text/g;
  for(const match of record.problem.matchAll(pattern)){
    const index=integer(Number(match[1])),number=integer(Number(match[2]),1);
    const post=output?.posts?.[index];
    if(post?.post_number!==number||!attempt.requested.includes(number))throw new Error('Diagnostic post differs from requested output');
    posts.add(number);
    const span=match[4]!==undefined?post.claims?.[integer(Number(match[4]))]?.exact_span:
      post.dimensions?.[match[5]]?.evidence_spans?.[integer(Number(match[6]))];
    if(typeof span!=='string')throw new Error('Invalid diagnostic evidence span');
    for(const ch of span){const code=ch.codePointAt(0);if(control(code))codes.add(code);}
  }
  return {citations:citations.slice(0,2),affected:[...posts].sort((a,b)=>a-b).slice(0,12),controls:[...codes].sort((a,b)=>a-b).slice(0,12)};
}

export function explainCalls(directory,raw,parsed,from,through) {
  const bad=parsed.filter(a=>a.at>=from&&a.at<=through&&(a.accepted===false||a.status==='failed'));
  if(!bad.length)return [];
  const hashes=new Set(bad.map(a=>{
    const hash=raw[a.index].request_sha256;
    if(typeof hash!=='string'||!(/^[a-f0-9]{64}$/).test(hash))throw new Error('Invalid call request hash');
    return hash;
  }));
  const folder=join(directory,'attempts'),records=[];
  if(existsSync(folder))for(const name of readdirSync(folder)){
    if(!/^[\w-]+\.json$/.test(name))throw new Error('Invalid diagnostic artifact name');
    const record=parseStrictJson(boundedPrivateFile(join(folder,name)).toString('utf8'),'Call artifact');
    if(hashes.has(record.request_sha256))records.push(record);
  }
  return bad.map(a=>{
    const source=raw[a.index],chain=parsed.filter(p=>p.job===a.job&&p.at<=through),ordinal=chain.findIndex(p=>p.index===a.index)+1;
    const next=chain.find(p=>p.index>a.index);
    let thread=null,requested=[],retained=[];
    if(a.task==='marks'){
      const match=/^marks-([1-9]\d*)-/.exec(a.job);
      if(!match)throw new Error('Invalid call analysis job');thread=integer(Number(match[1]),1);
      if(!a.threads.includes(thread))throw new Error('Call analysis thread differs');
      if(source.requested_posts!==undefined)requested=ids(source.requested_posts);
      if(source.accepted_posts!==undefined)retained=ids(source.accepted_posts);
      if(retained.some(n=>!requested.includes(n)))throw new Error('Retained call post was not requested');
    }
    const matches=records.filter(r=>r.job===a.job&&r.task===a.task&&r.request_sha256===source.request_sha256&&usageMatches(a.usage,r.metrics?.usage));
    // A repeated request can have several saved results. Do not attribute evidence
    // to a particular call unless both its request and usage identify one result.
    const artifact=matches.length===1?matches[0]:null;
    const reason=a.status==='failed'?diagnosticReason(source.error??''):artifact?.problem?diagnosticReason(artifact.problem):'unknown';
    const evidence=artifact?.problem?validationEvidence(artifact,{requested},a.threads):{citations:[],affected:[],controls:[]};
    return {step:a.step,task:a.task,ordinal,tokens:tokens(a),kind:a.status==='failed'?'execution':'validation',reason,
      thread,requested:source.requested_posts===undefined?null:requested.length,retained:source.accepted_posts===undefined?null:retained.length,
      evidence,
      next:next?{accepted:next.accepted,status:next.status,tokens:tokens(next),requested:raw[next.index].requested_posts===undefined?null:ids(raw[next.index].requested_posts).length}:null};
  });
}

export const PREVENTION=Object.freeze({
  citation_order:'Possible improvement: sort valid citations in code by their source timestamps before final validation, avoiding another AI summary call. This would not add or invent evidence.',
  quotation_mismatch:'Newly prepared reply jobs select numbered source passages, and code copies the exact original text. Older frozen jobs keep their previous quotation contract. Do not silently rewrite a bad quotation to make it pass. The stored symptom alone does not establish where the corruption originated; live improvement must be measured.',
  evidence_reference:'Next investigation: compare rejected passage IDs with the numbered source supplied to that call. Keep valid posts and retry only rejected posts; never guess a replacement selection.',
  validation:'Possible improvement: group repeated structural/evidence errors and tighten the corresponding output constraints; keep validation in place.',
  authentication:'Possible improvement: check and renew the required service login before starting work.',
  policy_mismatch:'Possible improvement: synchronize the reviewed policy files before starting work.',
  disk_space:'Possible improvement: verify preparation space and archive retention before starting work.',
  fly_connection:'Possible improvement: use bounded connection retries and resume retained work when Fly is reachable.',
  connection:'Possible improvement: use bounded retries for transient connection failures, preserving completed work.',
  unknown:'Next investigation: inspect the private record to identify the failing operation before changing prompts or retry limits.',
});

const number=n=>integer(n).toLocaleString('en-US');
const postLink=(thread,post)=>`[${integer(thread,1)}/${integer(post,1)}](https://forum.zcashcommunity.com/t/${thread}/${post})`;
export function renderCall(detail) {
  const parts=[`${detail.step}, attempt ${number(detail.ordinal)} — ${detail.kind==='validation'?'the model returned a result, but validation rejected some or all of it':'execution failed before a usable result was accepted'}.`,
    detail.tokens===null?'Token usage is unknown; this does not mean the call was free.':`${number(detail.tokens)} reported tokens.`,REASON_TEXT[detail.reason]];
  for(const citation of detail.evidence.citations)parts.push(`Summary point ${number(citation.point)} listed citations in this order: ${citation.order.map(p=>postLink(p.thread,p.post)).join(' → ')}${citation.total>citation.order.length?` (first ${number(citation.order.length)} shown)`:''}. The first citation must be the earliest of the cited source posts.`);
  if(detail.requested!==null)parts.push(`Requested ${number(detail.requested)} ${detail.requested===1?'post':'posts'}; ${detail.retained===null?'accepted-post count unavailable':`retained valid results for ${number(detail.retained)}`}.`);
  if(detail.evidence.affected.length)parts.push(`Quotation checks failed for ${detail.evidence.affected.map(p=>postLink(detail.thread,p)).join(', ')}.`);
  if(detail.evidence.controls.length)parts.push(`The returned quoted evidence contained nonprinting characters: ${detail.evidence.controls.map(n=>`U+${integer(n).toString(16).toUpperCase().padStart(4,'0')}`).join(', ')}. Quoted evidence must preserve the original characters exactly.`);
  if(detail.next){
    const n=detail.next,outcome=n.accepted===true?'passed validation':n.status==='running'?'is still running':n.status==='failed'?'had an execution failure':'still did not fully pass validation';
    parts.push(`The next attempt${n.requested===null?'':` requested ${number(n.requested)} ${n.requested===1?'post':'posts'} and`} ${outcome}${n.tokens===null?' (usage unknown)':` (${number(n.tokens)} reported tokens)`}.`);
  }else parts.push('No later attempt is recorded for this job yet.');
  return parts.join(' ');
}
