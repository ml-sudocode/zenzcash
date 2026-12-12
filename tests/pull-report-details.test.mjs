import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticReason, REASON_TEXT, postSamples, choosePostSamples, reportStatus } from '../tools/lib/pull-report-details.mjs';
import { AUTOMATIC_POLICY } from '../tools/lib/automatic-policy.mjs';

const publishedAt=Date.parse('2026-12-12T03:00:00.000Z');
const post=(number,change={})=>({number,key:`123/${number}`,hidden:false,created_at:'2026-12-11T00:00:00.000Z',
  analysis:{dimensions:{contribution:{score:3}}},raw:'PRIVATE SOURCE @everyone',...change});
const data=posts=>({topic:{id:'thread-123',points:[{cites:['123/2'],text:'PRIVATE MODEL'}],threads:[{id:123,posts}]},recaps:{3:[{text:'PRIVATE RECAP',cites:['123/3']}],7:[]}});
const manifest={attempts:[{task:'marks',job:'marks-123-1-4',status:'complete',accepted:false,accepted_posts:[2,3]}]};

test('diagnostics project only fixed explanations, including arbitrary injected error text',()=>{
  const cases=[['validation failed: the first cite must be the earliest post making the point','citation_order'],
    ['validation failed: not verbatim authored text','quotation_mismatch'],['validation failed: malformed output','validation'],
    ['session has expired','authentication'],['renewal_failed','authentication'],
    ['Host and production processing policies differ','policy_mismatch'],['ENOSPC','disk_space'],
    ['Error contacting Fly.io API: timed out','fly_connection'],['timeout','connection'],['unexpected','unknown']];
  for(let n=0;n<40;n++)for(const [text,reason] of cases){
    assert.equal(diagnosticReason(text+' PRIVATE '+n+' @everyone <script>'),reason);
    assert.equal(REASON_TEXT[reason].includes('PRIVATE'),false);
  }
  for(const bad of [null,undefined,1,{},[]])assert.throws(()=>diagnosticReason(bad),/Invalid report diagnostic/);
});

test('samples use newly accepted post results, preserve partial successes, and exclude hidden or reused posts',()=>{
  const samples=postSamples(data([post(1),post(2),post(3),post(4,{hidden:true})]),manifest,'thread-123',[123],publishedAt);
  assert.deepEqual(samples,[2,3].map(n=>({topic:'thread-123',thread:123,post:n,created:Date.parse('2026-12-11T00:00:00.000Z'),publishedAt,score:3,cited:true})));
  assert.equal(JSON.stringify(samples).includes('PRIVATE'),false);
  const full={attempts:[{task:'marks',job:'marks-123-1-4',status:'complete',accepted:true,requested_posts:[1,4]}]};
  assert.deepEqual(postSamples(data([post(1),post(4,{hidden:true})]),full,'thread-123',[123],publishedAt).map(p=>p.post),[1]);
  assert.deepEqual(postSamples(data([post(2)]),{attempts:[]},'thread-123',[123],publishedAt),[]);
});

test('sample identity, numeric scores, membership and dates are strict boundaries',()=>{
  const check=p=>postSamples(data([p]),manifest,'thread-123',[123],publishedAt);
  for(const bad of ['3',true,undefined,NaN,Infinity,-1,4,0.5,{},[]])assert.throws(()=>check(post(2,{analysis:{dimensions:{contribution:{score:bad}}}})),/Invalid sample contribution score/);
  assert.equal(check(post(2,{analysis:{dimensions:{contribution:{score:null}}}}))[0].score,null);
  for(const bad of ['123/2)\n@everyone','0/2','123/0','9007199254740992/2',2,null])assert.throws(()=>check(post(2,{key:bad})),/Invalid report post/);
  assert.throws(()=>check(post(2,{key:'123/3'})),/Sample post identity differs/);
  assert.throws(()=>check(post(2,{hidden:'false'})),/Invalid sample visibility/);
  assert.throws(()=>check(post(2,{created_at:'2026-12-13T00:00:00.000Z'})),/newer than publication/);
  assert.throws(()=>postSamples(data([post(2)]),manifest,'thread-124',[123],publishedAt),/Sample topic differs/);
  assert.throws(()=>postSamples(data([post(2)]),manifest,'thread-123',[124],publishedAt),/Sample analysis thread differs/);
  assert.throws(()=>postSamples(data([post(2),post(2)]),manifest,'thread-123',[123],publishedAt),/Sample post identity differs/);
});

test('selection is deterministic, bounded, unique and diverse across generated candidate sets',()=>{
  for(let size=0;size<40;size++){
    const rows=Array.from({length:size},(_,i)=>({topic:`thread-${1+i%5}`,thread:1+i%5,post:i+1,created:publishedAt-(i+1)*86400000,publishedAt,score:i%5===4?null:i%4,cited:i%2===0}));
    const selected=choosePostSamples(rows);
    assert.equal(selected.length,Math.min(3,size));
    assert.equal(new Set(selected.map(p=>`${p.thread}/${p.post}`)).size,selected.length);
    assert.equal(new Set(selected.map(p=>p.topic)).size,Math.min(3,size));
    assert.deepEqual(choosePostSamples([...rows].reverse()),selected);
    for(const item of selected)assert.ok(rows.includes(item));
  }
  const rows=[{topic:'a',thread:1,post:1,created:publishedAt,publishedAt,score:1,cited:false},
    {topic:'b',thread:2,post:1,created:publishedAt-86400000,publishedAt,score:3,cited:true}];
  assert.equal(choosePostSamples(rows)[0].topic,'b');
});

test('every worker state has a concrete explanation and limits remain distinct from subscription quota',()=>{
  const r={ledger:{topics:20,reserved:82},failureReason:'fly_connection'};
  for(const stage of ['starting','recovering','backup','discovery','fetching','analyzing','publishing','complete','failed','daily_limit'])assert.equal(typeof reportStatus({...r,stage},AUTOMATIC_POLICY),'string');
  assert.equal(reportStatus({...r,stage:'daily_limit'},AUTOMATIC_POLICY),'Finished the daily allowance: 20 of 20 topics attempted. This is not the subscription quota.');
  assert.match(reportStatus({...r,stage:'daily_limit',ledger:{topics:5,reserved:100}},AUTOMATIC_POLICY),/100 AI calls/);
  assert.match(reportStatus({...r,stage:'failed'},AUTOMATIC_POLICY),/connection to Fly/);
});
