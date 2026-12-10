import assert from 'node:assert/strict';
import test from 'node:test';
import { post } from './helpers.mjs';
import { recapPlan, publishedRecaps } from '../tools/lib/recent-recap.mjs';
import { recapProblems } from '../site/js/recap.js';
import { boundedSummarySynthesis, summarySections, SUMMARY_SECTION_POLICY } from '../tools/lib/summary-sections.mjs';
import { modelOutputSchema } from '../tools/lib/model-output-schema.mjs';

const end = '2026-12-10T12:00:00.000Z';
const row = (n, days, text, hidden=false) => post(n,'reader',new Date(Date.parse(end)-days*86400000).toISOString(),text,{hidden});
const snapshot = (rows) => ({topic:'test', recapThrough:end, threads:[{id:1,title:'First',posts:rows}]});
const statement = (...cites) => ({text:'The replies report a correction.', cites});

test('only in-window originals are supplied once and each window enforces its own citations', () => {
  const data = snapshot([row(1,7,'old'),row(2,3,'week only'),row(3,1,'amendment'),row(4,-1,'future'),row(5,0,'private',true)]);
  data.threads.push({id:2,title:'Second',posts:[row(1,0,'correction')]});
  const plan = recapPlan(data,'instructions');
  assert.deepEqual(plan.job.windows,{3:['1/3','2/1'],7:['1/2','1/3','2/1']});
  assert.deepEqual(plan.source.threads.flatMap(t=>t.posts.map(p=>p.id)),plan.job.citable);
  const good = {3:[statement('2/1')],7:[statement('1/2','2/1')]};
  assert.deepEqual(recapProblems(good,plan.job.windows),[]);
  for (const key of ['1/1','1/2','1/4','1/5','2/6']) {
    assert.deepEqual(recapProblems({...good,3:[statement(key)]},plan.job.windows),['Invalid development or out-of-window citation in the 3-day recap']);
  }
  assert.deepEqual(Object.keys(modelOutputSchema(plan.job).properties.recaps.properties),['3','7']);
  assert.deepEqual(publishedRecaps(data,[{task:'recap',output:{recaps:good}}],new Map()),good);
  const changed = structuredClone(data);
  changed.threads[0].posts[0]=row(1,10,'older edit');
  assert.equal(recapPlan(changed,'instructions').input,plan.input);
  changed.threads[0].posts[2]=row(3,1,'recent edit');
  assert.notEqual(recapPlan(changed,'instructions').input,plan.input);
  assert.notEqual(recapPlan(data,'new instructions').input,plan.input);
});

test('empty, single-post and identical windows minimize generation', () => {
  const briefs = new Map([['1/1',{summary:'A single report.'}]]);
  const one = [{text:'A single report.',cites:['1/1']}];
  for (const [days,expected] of [[8,{3:[],7:[]}],[5,{3:[],7:one}],[0,{3:one,7:one}]]) {
    const data=snapshot([row(1,days,'report')]);
    assert.equal(recapPlan(data,'instructions'),null);
    assert.deepEqual(publishedRecaps(data,[],briefs),expected);
  }
  const both=snapshot([row(1,1,'proposal'),row(2,0,'answer')]);
  const recent=[statement('1/1','1/2')];
  assert.deepEqual(recapPlan(both,'instructions').job.windows,{7:['1/1','1/2']});
  assert.deepEqual(publishedRecaps(both,[{task:'recap',output:{recaps:{7:recent}}}],briefs),{3:recent,7:recent});
  const shifted={...both,recapThrough:'2026-12-11T00:00:00Z'};
  assert.equal(recapPlan(both,'instructions').input,recapPlan(shifted,'instructions').input);
  const mixed=snapshot([row(1,0,'answer'),row(2,4,'proposal')]);
  assert.deepEqual(recapPlan(mixed,'instructions').job.windows,{7:['1/1','1/2']});
  assert.deepEqual(publishedRecaps(mixed,[{task:'recap',output:{recaps:{7:recent}}}],briefs),{3:one,7:recent});
});

test('large windows split and synthesize only citations that belong to each window', () => {
  const data = snapshot(Array.from({length:10},(_,i)=>row(i+1,i<5?5:1,'x'.repeat(100000))));
  const item=recapPlan(data,'instructions');
  item.summarySections=summarySections(item,SUMMARY_SECTION_POLICY);
  assert.deepEqual(item.summarySections.flatMap(part=>part.job.citable),item.job.citable);
  const records=item.summarySections.map(part=>{
    const recaps=Object.fromEntries(Object.entries(part.job.windows).map(([days,keys])=>[days,[statement(keys[0])]]));
    assert.deepEqual(recapProblems(recaps,part.job.windows),[]);
    return {input:part.input,output:{recaps}};
  });
  const final=boundedSummarySynthesis(item,records).next();
  assert.equal(final.done,true);
  assert.deepEqual(final.value.coverage,item.job.citable);
  for (const [days,keys] of Object.entries(final.value.job.windows)) {
    assert.ok(keys.length);
    assert.ok(keys.every(key=>item.job.windows[days].includes(key)&&final.value.job.citable.includes(key)));
  }
});
