import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { explainCalls, validationEvidence, renderCall, PREVENTION } from '../tools/lib/pull-call-details.mjs';
import { parseAttempt } from '../tools/lib/pull-report.mjs';

const at='2026-12-12T01:00:00.000Z',now=Date.parse(at),run='11111111-1111-1111-1111-111111111111';
const attempt=(change={})=>({job:'summary-thread-123',task:'summary',status:'complete',accepted:false,request_sha256:'a'.repeat(64),
  started_at:at,usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20},elapsed_ms:1000,...change});
function fixture(t,raw){
  const root=mkdtempSync(join(tmpdir(),'call-details-'));mkdirSync(join(root,'attempts'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const parsed=raw.map((a,i)=>parseAttempt(a,'thread-123',run,i,[123]));
  return {root,write:(name,a)=>writeFileSync(join(root,'attempts',name+'.json'),JSON.stringify(a)),read:()=>explainCalls(root,raw,parsed,now-1,now+1)};
}
const artifact=(a,problem,output)=>({job:a.job,task:a.task,request_sha256:a.request_sha256,metrics:{usage:a.usage},problem,output});

test('summary rejection shows concrete citation order, attempt cost, and successful retry',t=>{
  const raw=[attempt(),attempt({accepted:true,request_sha256:'b'.repeat(64),usage:{input_tokens:110,cached_input_tokens:0,output_tokens:30}})];
  const f=fixture(t,raw);
  f.write('summary',artifact(raw[0],'summary: validation failed: points[0].cites: the first cite must be the earliest post making the point',{points:[{text:'PRIVATE',cites:['123/4','123/1']}]}));
  const [d]=f.read();assert.equal(d.ordinal,1);assert.equal(d.tokens,120);assert.equal(d.reason,'citation_order');
  assert.deepEqual(d.evidence.citations,[{point:1,order:[{thread:123,post:4},{thread:123,post:1}],total:2}]);
  assert.deepEqual(d.next,{accepted:true,status:'complete',tokens:140,requested:null});
  const text=renderCall(d);assert.match(text,/the model returned a result/);assert.match(text,/120 reported tokens/);
  assert.ok(text.includes('[123/4](https://forum.zcashcommunity.com/t/123/4) → [123/1](https://forum.zcashcommunity.com/t/123/1)'));
  assert.match(text,/The next attempt passed validation \(140 reported tokens\)/);assert.equal(text.includes('PRIVATE'),false);
});

test('post repair explains retained results, affected posts, real control characters and narrowed retry',t=>{
  const raw=[attempt({job:'marks-123-1-3',task:'marks',requested_posts:[1,2,3],accepted_posts:[1]}),
    attempt({job:'marks-123-1-3',task:'marks',requested_posts:[2,3],accepted_posts:[2,3],accepted:true,request_sha256:'b'.repeat(64)})];
  const f=fixture(t,raw);
  f.write('marks',artifact(raw[0],'posts[1] (#2).claims[0].exact_span: not verbatim authored text; posts[2] (#3).dimensions.tone.evidence_spans[0]: not verbatim authored text',
    {posts:[{post_number:1},{post_number:2,claims:[{exact_span:'PRIVATE\0'}]},{post_number:3,dimensions:{tone:{evidence_spans:['PRIVATE\u0019']}}}]}));
  const [d]=f.read();assert.equal(d.requested,3);assert.equal(d.retained,1);assert.equal(d.next.requested,2);
  assert.deepEqual(d.evidence,{citations:[],affected:[2,3],controls:[0,25]});
  const text=renderCall(d);assert.match(text,/Requested 3 posts; retained valid results for 1/);
  assert.match(text,/U\+0000, U\+0019/);assert.match(text,/next attempt requested 2 posts and passed validation/);
  assert.equal(text.includes('PRIVATE'),false);assert.equal(text.includes('\0'),false);
});

test('runtime failure is separate from returned-invalid output and unknown usage is explicit',t=>{
  const raw=[attempt({task:'recap',job:'recap-3-thread-123',status:'failed',usage:null,error:'timeout PRIVATE @everyone'})];
  const f=fixture(t,raw),[d]=f.read();assert.equal(d.kind,'execution');assert.equal(d.reason,'connection');assert.equal(d.tokens,null);
  const text=renderCall(d);assert.match(text,/execution failed before a usable result/);assert.match(text,/Token usage is unknown/);
  assert.match(text,/No later attempt is recorded/);assert.equal(text.includes('PRIVATE'),false);
});

test('invalid passage selections get a distinct explanation and checked affected-post links',t=>{
  const raw=[attempt({job:'marks-123-1-2',task:'marks',requested_posts:[1,2],accepted_posts:[1]})],f=fixture(t,raw);
  const record=artifact(raw[0],'marks: validation failed: posts[1] (#2): unexpected key(s) invalid_evidence_reference',
    {posts:[{post_number:1},{post_number:2,invalid_evidence_reference:true}]});
  f.write('reference',record);
  const [d]=f.read();assert.equal(d.reason,'evidence_reference');assert.deepEqual(d.evidence,{citations:[],affected:[2],controls:[]});
  assert.match(renderCall(d),/invalid source-passage selection/);assert.match(renderCall(d),/https:\/\/forum.zcashcommunity.com\/t\/123\/2/);
  assert.throws(()=>validationEvidence(record,{requested:[1]},[123]),{message:'Diagnostic post differs from requested output'});
  for(const number of ['2',0,1.5,null,Infinity])assert.throws(()=>validationEvidence({...record,output:{posts:[{post_number:number,invalid_evidence_reference:true}]}},{requested:[2]},[123]),{message:'Invalid call detail integer'});
});

test('ambiguous artifacts and missing artifacts do not invent per-call evidence',t=>{
  const raw=[attempt()],f=fixture(t,raw);assert.equal(f.read()[0].reason,'unknown');
  const record=artifact(raw[0],'validation failed: points[0].cites: the first cite must be the earliest post making the point',{points:[{cites:['123/2','123/1']}]});
  f.write('one',record);f.write('two',record);
  const [d]=f.read();assert.equal(d.reason,'unknown');assert.deepEqual(d.evidence,{citations:[],affected:[],controls:[]});
  f.write('two',{...record,metrics:{usage:{input_tokens:999,cached_input_tokens:0,output_tokens:0}}});
  assert.equal(f.read()[0].reason,'citation_order');
});

test('detail references reject injection, foreign membership, coercion and invalid evidence indexes',()=>{
  const record=cites=>({problem:'points[0].cites: the first cite must be the earliest post making the point',output:{points:[{cites}]}});
  for(const bad of ['123/2) @everyone','1/0','0/2','9007199254740992/1',null,{},1])assert.throws(()=>validationEvidence(record([bad]),{requested:[]},[123]),/Invalid call/);
  assert.throws(()=>validationEvidence(record(['124/1']),{requested:[]},[123]),/outside source threads/);
  const quote={problem:'posts[0] (#2).claims[0].exact_span: not verbatim authored text',output:{posts:[{post_number:2,claims:[{exact_span:'x'}]}]}};
  assert.throws(()=>validationEvidence(quote,{requested:[1]},[123]),/Diagnostic post differs/);
  assert.throws(()=>validationEvidence({...quote,output:{posts:[{post_number:2,claims:[{exact_span:2}]}]}},{requested:[2]},[123]),/Invalid diagnostic evidence span/);
});

test('Unicode evidence comes from the returned span, stays numeric and bounded across control ranges',()=>{
  for(let code=0;code<256;code++){
    const record={problem:'posts[0] (#1).claims[0].exact_span: not verbatim authored text "\\u0000 PRIVATE"',output:{posts:[{post_number:1,claims:[{exact_span:String.fromCodePoint(code)+' PRIVATE'}]}]}};
    const e=validationEvidence(record,{requested:[1]},[123]);
    assert.deepEqual(e.controls,code<32&&![9,10,13].includes(code)||code>=127&&code<=159?[code]:[]);
    assert.equal(JSON.stringify(e).includes('PRIVATE'),false);
  }
});

test('retries are matched to their own job across unrelated calls and reporting days',t=>{
  const raw=[attempt({started_at:'2026-12-11T23:59:00.000Z'}),attempt({job:'summary-thread-123-section-1',accepted:true}),attempt(),attempt({accepted:true})];
  const f=fixture(t,raw),[d]=f.read();assert.equal(d.ordinal,2);assert.equal(d.next.accepted,true);
  assert.equal(f.read().length,1);
});

test('prevention suggestions remain proposals and preserve validation',()=>{
  assert.match(PREVENTION.citation_order,/sort valid citations in code/);assert.match(PREVENTION.citation_order,/would not add or invent evidence/);
  assert.match(PREVENTION.quotation_mismatch,/does not establish where the corruption originated/);
  assert.match(PREVENTION.quotation_mismatch,/Do not silently rewrite/);
  assert.match(PREVENTION.quotation_mismatch,/Older frozen jobs keep their previous quotation contract/);
});
