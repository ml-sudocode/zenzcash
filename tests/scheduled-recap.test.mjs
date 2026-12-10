import test from 'node:test';
import assert from 'node:assert/strict';
import { recapPeriod, periodPosts } from '../site/js/recap.js';
import { scheduledEditions, scheduledPlans, editionPublication } from '../tools/lib/scheduled-recap.mjs';
import { withDueEditions, automaticSelection } from '../tools/lib/automatic-policy.mjs';
import { parseAttempt } from '../tools/lib/pull-report.mjs';
import { post } from './helpers.mjs';

const ts = day => `2026-12-${day}T06:00:00.000Z`;
const row = (n, day) => post(n,'writer',ts(day),`Report ${n}`);
const thread = {id:1,title:'Example',posts:[row(1,'07'),row(2,'08'),row(3,'09'),row(4,'11'),row(5,'13')]};
const snap = (day, prior=null, threads=[thread]) => {
  const snapshot = {topic:'example', recapThrough:ts(day),threads};
  snapshot.recapEditions = scheduledEditions(snapshot,prior,'prompt');
  return snapshot;
};
const mid = [{text:'A proposed change.',cites:['1/1','1/2']}];
const week = [{text:'A correction to the proposal.',cites:['1/2','1/4']}];
const result = recaps => [{task:'recap',output:{recaps}}];

test('UTC dates cover every whole calendar day and change only at the scheduled pull across year boundaries', () => {
  for (let day=0;day<370;day++) for (const days of [3,7]) {
    const at = Date.UTC(2025,11,20+day,6), period = recapPeriod(days,at);
    assert.equal(new Date(period.start).getUTCDay(),1);
    assert.equal(new Date(period.through).getUTCDay(),days===3?3:0);
    assert.equal(Date.parse(period.through)-Date.parse(period.start)+1,days*86400000);
    const release = Date.parse(period.next)-7*86400000;
    assert.equal(new Date(release).getUTCHours(),6);
    assert.ok(release<=at && Date.parse(period.next)>at);
    assert.deepEqual(recapPeriod(days,Date.parse(period.next)-1),period);
    assert.equal(Date.parse(recapPeriod(days,period.next).start)-Date.parse(period.start),7*86400000);
    const posts=[period.cutoff,period.start,period.through,new Date(Date.parse(period.through)+1).toISOString(),period.start].map((created_at,i)=>({number:i+1,created_at,hidden:i===4}));
    assert.deepEqual(periodPosts([{id:2,posts}],period),['2/2','2/3']);
  }
});

test('midweek and weekly reuse completed editions, validate all source posts and synthesize late-week corrections once', () => {
  const thu=snap('10');
  assert.deepEqual(scheduledPlans(thu,'prompt').map(p=>p.job.windows),[{3:['1/1','1/2','1/3']}]);
  const first=editionPublication(thu,result({3:mid}),new Map());
  assert.deepEqual(first.recaps,{3:mid,7:[]});
  assert.deepEqual(scheduledPlans(snap('13',first),'prompt'),[]);
  const mon=snap('14',first);
  const [plan]=scheduledPlans(mon,'prompt');
  assert.deepEqual(plan.job.windows,{7:['1/1','1/2','1/4','1/5']});
  assert.deepEqual(plan.source.reference_data,{accepted_midweek:mid});
  const second=editionPublication(mon,result({7:week}),new Map());
  assert.deepEqual(second.recaps,{3:mid,7:week});
  assert.deepEqual(scheduledPlans(snap('15',second),'prompt'),[]);
  const edited=structuredClone(thread); edited.posts[2]=post(3,'writer',ts('09'),'An uncited correction');
  const [repair]=scheduledPlans(snap('15',second,[edited]),'prompt');
  assert.deepEqual(Object.keys(repair.job.windows),['3','7']);
  assert.deepEqual(repair.job.citable,['1/1','1/2','1/3','1/4','1/5']);
  assert.deepEqual(repair.source.reference_data,{});
  const quiet={...thread,posts:thread.posts.slice(0,3)};
  const monday=snap('14',first,[quiet]);
  assert.deepEqual(scheduledPlans(monday,'prompt'),[]);
  assert.deepEqual(editionPublication(monday,[],new Map()).recaps,{3:mid,7:mid});
  const next=snap('21',second);
  assert.deepEqual(scheduledPlans(next,'prompt'),[]);
  assert.deepEqual(editionPublication(next,[],new Map()).recaps,{3:[],7:[]});
});

test('discovery queues a quiet topic for a due edition and removes it after publication', () => {
  const quiet={...thread,posts:thread.posts.slice(0,3)};
  const first=editionPublication(snap('10',null,[quiet]),result({3:mid}),new Map());
  const data={...first,snapshot_at:ts('10'),topic:{id:'example',threads:[quiet]}};
  const store={editionCandidates:()=>[data],release:()=> 'baseline',threadReview:()=>null,published:()=>data};
  const review={format:'zforum-pull-selection-1',until:ts('14'),candidates:[]};
  const due=withDueEditions(review,store);
  assert.deepEqual(automaticSelection(due,store,()=>0).map(c=>[c.id,c.active_threads]),[['example',[]]]);
  Object.assign(data,editionPublication(snap('14',data,[quiet]),[],new Map()));
  assert.deepEqual(automaticSelection(due,store,()=>0),[]);
  assert.deepEqual(withDueEditions(review,store).candidates,[]);
});

test('recap spending is recognized by the automatic usage report', () => {
  const a={job:'recap-3-example',task:'recap',status:'complete',accepted:true,usage:null,elapsed_ms:100,started_at:ts('10')};
  assert.equal(parseAttempt(a,'example','run',0,[1]).step,'What’s New recap');
});

test('a first import with matching periods generates once and reuses the midweek text for the week', () => {
  const quiet={...thread,posts:thread.posts.slice(0,3)};
  const monday=snap('14',null,[quiet]);
  assert.deepEqual(scheduledPlans(monday,'prompt').map(p=>p.job.windows),[{3:['1/1','1/2','1/3']}]);
  assert.deepEqual(editionPublication(monday,result({3:mid}),new Map()).recaps,{3:mid,7:mid});
});
