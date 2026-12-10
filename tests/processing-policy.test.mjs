import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseProcessingPolicy, loadProcessingPolicy, updateProcessingPolicy, assertProcessingTopics, assertLegacyExclusions, PROCESSING_POLICY_FILE } from '../tools/lib/processing-policy.mjs';
import { analyzeImportTopics } from '../tools/lib/import-analysis.mjs';
import { prepareImport, stagePreparedImport } from '../tools/lib/import-transfer.mjs';
import { runAgent } from '../tools/lib/agent-runner.mjs';
import { automaticPublish, verifyRemoteProcessingPolicy } from '../tools/lib/automatic-transport.mjs';
import { sha256File } from '../tools/lib/fsio.mjs';
import { reviewInput, scanReview, authorizePublication } from '../tools/lib/content-review.mjs';
import { REPO_ROOT } from '../tools/lib/config.mjs';

const row=(thread,decision)=>({thread,decision,reason:'Explicit test decision',source:'Test operator'});
const packet=threads=>({format:'zforum-processing-policy-1',default:'include',threads});
function temporary(t){const root=mkdtempSync(join(tmpdir(),'processing-policy-'));t.after(()=>rmSync(root,{recursive:true,force:true}));return root;}

test('registry migration preserves explicit exclusions, scope/identity holds and accepted topics',()=>{
 const policy=loadProcessingPolicy();
 assert.deepEqual(policy.entries.filter(r=>r.decision==='exclude').map(r=>r.thread),[16488,20456,32260,41439]);
 assert.deepEqual(policy.entries.filter(r=>r.decision==='hold').map(r=>r.thread),[8,29765,34554,40744,41213,41618,52428,53515,53598,54884,56460,56475,56485,56890,56891,57228,58858,59199,59330,59350,59457,59462,59600,59668,59725,59743,59757]);
 assert.equal(policy.decision(58709).decision,'include');
 assert.equal(policy.decision(59933).decision,'include');
 assert.equal(policy.decision(99999999).decision,'include');
});

test('decisions apply to every grouped source; newer allow entries do not override held members',()=>{
 for(let id=1;id<150;id++)for(const decision of ['include','hold','exclude']){
  const policy=parseProcessingPolicy(packet([row(id,decision)]));
  for(const ids of [[id],[id,1000],[1000,id],[1000,id,2000]]){
   assert.equal(policy.allowed(ids),decision==='include');
   if(decision==='include')assert.doesNotThrow(()=>policy.assert(ids));
   else assert.throws(()=>policy.assert(ids),{message:`Thread ${id}: processing policy ${decision}`});
  }
 }
});

test('registry rejects coercion, malformed structure, duplicate IDs, duplicate JSON keys and unsafe prose fields',t=>{
 const file=join(temporary(t),'policy.json');
 for(const bad of [0,-1,1.1,NaN,Infinity,'7',true,null,[],{}])assert.throws(()=>parseProcessingPolicy(packet([row(bad,'hold')])),{message:'Processing policy requires positive integer thread IDs'});
 for(const rows of [[row(1,'include'),row(1,'exclude')],[row(2,'hold'),row(1,'include')]])assert.throws(()=>parseProcessingPolicy(packet(rows)),{message:'Processing policy IDs must be distinct and sorted'});
 for(const change of [{decision:'pending'},{reason:'bad\nmessage'},{source:''},{thread:7,extra:'injection'}])assert.throws(()=>parseProcessingPolicy(packet([{...row(7,'hold'),...change}])),{message:'Invalid processing policy entry'});
 writeFileSync(file,'{"format":"zforum-processing-policy-1","default":"include","threads":[],"threads":[]}');assert.throws(()=>loadProcessingPolicy(file),/duplicate key "threads"/);
 writeFileSync(file,'{"format":');assert.throws(()=>loadProcessingPolicy(file),/invalid JSON/);
});

test('policy edits are durable and old imported state cannot override a new hold',async t=>{
 const root=temporary(t),file=join(root,'policy.json');writeFileSync(file,JSON.stringify(packet([row(7,'include')])));
 assert.equal(loadProcessingPolicy(file).allowed([7]),true);
 updateProcessingPolicy(file,[row(7,'hold')]);
 assert.equal(loadProcessingPolicy(file).decision(7).decision,'hold');
 const state={id:'11111111-1111-1111-1111-111111111111',topics:[{id:'thread-7',threadIds:[7],status:'analyzed'}],settings:{analysisPolicy:'reply-reuse-v1',excludedDiscoveryThreads:[]}};
 const store={active:()=>state,cutoff:()=>null,get policy(){return loadProcessingPolicy(file);}};
 assert.throws(()=>prepareImport(store,root),{message:'Thread 7: processing policy hold'});
 let calls=0;
 await assert.rejects(analyzeImportTopics({state,root,policyFile:file,maxCalls:1,modelRun:()=>{calls++;},save:()=>{},progress:()=>{}}),{message:'Thread 7: processing policy hold'});
 assert.equal(calls,0);
 await assert.rejects(stagePreparedImport({format:'zforum-prepared-import-1',base_cutoff:null,source:{format:'zforum-import-source-1',state,topics:[]}},store,root,()=>{calls++;}),{message:'Thread 7: processing policy hold'});
 assert.equal(calls,0);
 assert.throws(()=>assertProcessingTopics(state.topics,loadProcessingPolicy(file)),{message:'Thread 7: processing policy hold'});
 updateProcessingPolicy(file,[row(7,'include')]);assert.equal(loadProcessingPolicy(file).allowed([7]),true);
});

test('excluded sources never reach VM renewal, execution or remote transfer',async t=>{
 const root=temporary(t);let calls=0;
 await assert.rejects(runAgent({threadIds:[16488]},{root,execute:()=>{calls++;}}),{message:'Thread 16488: processing policy exclude'});
 assert.equal(calls,0);
 const file=join(root,'prepared.json');writeFileSync(file,JSON.stringify({source:{state:{topics:[{threadIds:[16488]}]}}}));
 await assert.rejects(automaticPublish(file,'11111111-1111-1111-1111-111111111111'),{message:'Thread 16488: processing policy exclude'});
});

test('host and publisher must have the same validated registry',async()=>{
 const digest=await sha256File(PROCESSING_POLICY_FILE);let calls=0;
 await verifyRemoteProcessingPolicy(async(command,timeout)=>{calls++;assert.equal(command,'sha256sum /app/tools/processing-policy.json');assert.equal(timeout,60);return `${digest}  /app/tools/processing-policy.json\n`;});
 assert.equal(calls,1);
 for(const value of ['0'.repeat(64)+'  /app/tools/processing-policy.json\n','arbitrary output',digest+'  /tmp/policy.json\n'])await assert.rejects(verifyRemoteProcessingPolicy(async()=>value),{message:'Host and production processing policies differ; synchronize policy before pulling or publishing'});
});

test('an explicit central include supersedes frozen legacy exclusions; unmigrated decisions fail closed',()=>{
 const settings={excludedDiscoveryThreads:[7]};
 assert.throws(()=>assertLegacyExclusions(settings,parseProcessingPolicy(packet([]))),{message:'Thread 7: legacy exclusion requires central policy reconciliation'});
 for(const decision of ['include','exclude','hold'])assert.doesNotThrow(()=>assertLegacyExclusions(settings,parseProcessingPolicy(packet([row(7,decision)]))));
});

test('held backlog survives without attempts and releasing a hold queues it once without new forum activity',async t=>{
 const {AutomaticLedger}=await import('../tools/lib/automatic-ledger.mjs');
 const {automaticSelection}=await import('../tools/lib/automatic-policy.mjs');
 const root=temporary(t),file=join(root,'ledger.sqlite'),at='2026-12-10T06:00:00.000Z';
 let ledger=new AutomaticLedger(file,()=>Date.parse(at));
 const held=parseProcessingPolicy(packet([row(7,'hold'),row(8,'exclude'),row(9,'hold')]));
 const candidate=id=>({id:`thread-${id}`,kind:'existing',thread_ids:[id],active_threads:[{id,active_at:'2026-11-01T00:00:00.000Z'}]});
 ledger.enqueue(candidate(7));ledger.enqueue(candidate(8));
 const baseline=[{topic:'thread-7',thread:7,release:'a'.repeat(64)}];
 ledger.syncProcessingPolicy(held,{discoveryBaseline:()=>baseline},at);
 assert.deepEqual(ledger.queued().map(r=>r.id),['thread-7']);assert.deepEqual(ledger.counts(),{topics:0,attempts:0});
 ledger.close();ledger=new AutomaticLedger(file,()=>Date.parse(at));t.after(()=>ledger.close());
 const released=parseProcessingPolicy(packet([row(7,'include'),row(8,'exclude'),row(9,'include')]));
 ledger.syncProcessingPolicy(released,{discoveryBaseline:()=>baseline},at);
 assert.deepEqual(ledger.queued().map(r=>r.id),['thread-7','thread-9']);
 assert.deepEqual(automaticSelection({format:'zforum-pull-selection-1',until:at,candidates:ledger.queued()},{policy:released,published:()=>({snapshot_at:at})},()=>0).map(r=>r.id),['thread-7','thread-9']);
 ledger.finishTopic('thread-7',at);ledger.finishTopic('thread-9',at);
 ledger.syncProcessingPolicy(released,{discoveryBaseline:()=>baseline},at);assert.equal(ledger.backlog(),0);
});

test('real server refuses excluded or held publication before opening a database despite a valid scan receipt',t=>{
 const root=temporary(t),file=join(root,'publication.json'),db=join(root,'untouched.sqlite');
 const input=reviewInput({run:'policy-test',phase:'candidate',openings:[{id:7,title:'Title',raw:'Ordinary discussion'}],candidates:[]});
 scanReview(root,input);
 for(const [thread,decision] of [[16488,'exclude'],[56890,'hold']])for(const command of ['publish','publish-import','merge']){
  const data={topic:{threads:[{id:7},{id:thread}]}};
  const request=command==='publish'?data:command==='merge'?{data,plan:{}}:{format:'zforum-publication-1',topics:[{data}]};
  writeFileSync(file,JSON.stringify(request));authorizePublication(root,input,file);
  const result=spawnSync(join(REPO_ROOT,'server/target/release/zforum-server'),[command,'--db',db,'--file',file,'--review',root],{encoding:'utf8',timeout:10000});
  assert.equal(result.status,1);assert.equal(result.stderr.trim(),`Thread ${thread}: processing policy ${decision}`);assert.equal(existsSync(db),false);
 }
});
