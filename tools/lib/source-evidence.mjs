import { isDeepStrictEqual } from 'node:util';
import { sha256 } from './jobs.mjs';

export const EVIDENCE_POLICY='source-passages-v1';
export const EVIDENCE_INSTRUCTIONS='Evidence transport contract: in exact_span, source_span and every evidence_spans element, return an object {"first":1,"last":1} selecting numbered authored passages from that same post. Do not transcribe quotation text. Select the smallest relevant contiguous range within one text segment; first and last are inclusive passage IDs, at most 8000 UTF-16 code units combined. Quoted/context/hidden text is not authored evidence. Application code copies the selected original characters. All other fields retain the rubric contract. This replaces only the rubric’s string representation of evidence.';

// Bound passage length without splitting surrogate pairs. Boundaries use explicit
// punctuation/newlines, not locale-dependent sentence segmentation.
export function passages(text) {
  const parts=[];
  let start=0;
  while(start<text.length){
    let end=Math.min(start+600,text.length);
    if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1])&&/[\uDC00-\uDFFF]/.test(text[end]))end--;
    const boundary=/[.!?](?:[ \t]+|\r?\n)|\r?\n/.exec(text.slice(start,end));
    if(boundary)end=start+boundary.index+boundary[0].length;
    parts.push(text.slice(start,end));start=end;
  }
  return parts;
}

export function withSourceEvidence(item,policy) {
  if(policy===undefined)return item;
  if(policy!==EVIDENCE_POLICY)throw new Error(`Unknown evidence policy ${policy}`);
  if(item.job.task!=='marks'||item.reuse)return item;
  const source={...item.source,threads:item.source.threads.map(thread=>({...thread,posts:thread.posts.map(post=>{
    let id=0;
    return {...post,segments:post.segments.map(segment=>segment.type!=='text'?segment:
      {type:'text',passages:passages(segment.text).map(text=>({id:++id,text}))})};
  })}))};
  const job={...item.job,evidencePolicy:policy};
  const view=JSON.stringify(source);
  return {...item,job,source,view,viewHash:sha256(`${view}\n`),instructions:`${item.instructions}\n${EVIDENCE_INSTRUCTIONS}`,
    input:sha256(JSON.stringify([item.input,policy,source]))};
}

const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function select(reference,segments) {
  if(!object(reference)||Object.keys(reference).sort().join(',')!=='first,last'||
    !Number.isSafeInteger(reference.first)||!Number.isSafeInteger(reference.last)||reference.first<1||reference.last<reference.first)return null;
  for(const segment of segments){
    if(segment.type!=='text')continue;
    const first=segment.passages.findIndex(p=>p.id===reference.first),last=segment.passages.findIndex(p=>p.id===reference.last);
    if(first<0||last<first)continue;
    const text=segment.passages.slice(first,last+1).map(p=>p.text).join('');
    return text.trim().length&&text.length<=8000?text:null;
  }
  return null;
}

export function resolveEvidence(raw,item) {
  if(item.job.evidencePolicy===undefined)return raw;
  if(item.job.evidencePolicy!==EVIDENCE_POLICY)throw new Error(`Unknown evidence policy ${item.job.evidencePolicy}`);
  const output=structuredClone(raw);
  if(!object(output)||!Array.isArray(output.posts))return output;
  const posts=new Map(item.source.threads.filter(t=>t.id===item.job.topic_id).flatMap(t=>t.posts).filter(p=>!p.hidden).map(p=>[p.id,p]));
  output.posts=output.posts.map(post=>{
    if(!object(post))return post;
    const source=posts.get(`${item.job.topic_id}/${post.post_number}`);
    if(!source||!item.job.expected.includes(post.post_number))return post;
    let invalid=false;
    const span=value=>{const text=select(value,source.segments);if(text===null)invalid=true;return text;};
    const single=(value,key)=>{if(object(value)&&Object.hasOwn(value,key))value[key]=span(value[key]);};
    const multiple=value=>{if(object(value)&&Array.isArray(value.evidence_spans))value.evidence_spans=value.evidence_spans.map(span);};
    if(Array.isArray(post.claims))post.claims.forEach(c=>single(c,'exact_span'));
    if(object(post.dimensions))Object.values(post.dimensions).forEach(multiple);
    single(post.tone_peak,'exact_span');
    if(Array.isArray(post.flags))post.flags.forEach(f=>single(f,'exact_span'));
    if(Array.isArray(post.editor_analysis))post.editor_analysis.forEach(multiple);
    if(Array.isArray(post.rewrite_changes))post.rewrite_changes.forEach(c=>single(c,'source_span'));
    // A rejected reference invalidates its post, while other posts in the batch
    // remain eligible for ordinary validation and durable partial acceptance.
    return invalid?{post_number:post.post_number,invalid_evidence_reference:true}:post;
  });
  return output;
}

export function evidenceProof(raw,item) {
  return {policy:EVIDENCE_POLICY,expected:item.job.expected,raw_output:raw};
}

export function verifiedEvidence(proof,item) {
  if(!object(proof)||Object.keys(proof).sort().join(',')!=='expected,policy,raw_output'||proof.policy!==EVIDENCE_POLICY||
    !Array.isArray(proof.expected)||!isDeepStrictEqual(proof.expected,item.job.expected.filter(n=>proof.expected.includes(n))))throw new Error(`${item.job.name}: invalid evidence provenance`);
  return resolveEvidence(proof.raw_output,{...item,job:{...item.job,expected:proof.expected}});
}
