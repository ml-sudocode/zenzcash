import test from 'node:test';
import assert from 'node:assert/strict';
import { POST_EDIT_POLICY, checkPostEditPolicy, retainedPostVersion, hasImportedPostEdits } from '../tools/lib/post-edit-policy.mjs';
import { fetchSnapshot } from '../tools/lib/refresh-source.mjs';
import { parsePost } from '../tools/lib/snapshot.mjs';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { automaticPreparations } from '../tools/lib/automatic-preparation.mjs';
import { AUTOMATIC_POLICY } from '../tools/lib/automatic-policy.mjs';

const date='2026-12-01T00:00:00.000Z';
const raw=(n,text='Original')=>({id:100+n,post_number:n,post_type:1,username:'alice',created_at:date,reply_to_post_number:null,hidden:false,raw:text});
const post=(n,text)=>({...parsePost(raw(n,text),7),forum_id:100+n});
const snapshot=posts=>({threads:[{id:7,posts}]});

test('retained versions preserve evidence and reply relationships across generated edits without mutating sources',()=>{
  for(let n=1;n<=100;n++){
    const before=post(n),current={...post(n,`Changed ${n}\u0000`),reply_to:n+1},saved=structuredClone(current);
    assert.deepEqual(retainedPostVersion(current,before,POST_EDIT_POLICY),before);
    assert.deepEqual(current,saved);
    assert.equal(retainedPostVersion(current,before,undefined),current);
    assert.equal(hasImportedPostEdits(snapshot([current]),snapshot([before])),true);
    assert.equal(hasImportedPostEdits(snapshot([before,post(n+1)]),snapshot([before])),false);
  }
});

test('new, hidden, deleted and restored posts do not resurrect unavailable text',()=>{
  const before=post(1),current=post(1,'Changed'),hidden={...current,hidden:true,raw:null,own_text:null,segments:null};
  assert.equal(retainedPostVersion(current,undefined,POST_EDIT_POLICY),current);
  assert.equal(retainedPostVersion(hidden,before,POST_EDIT_POLICY),hidden);
  assert.equal(retainedPostVersion(current,hidden,POST_EDIT_POLICY),current);
  assert.equal(hasImportedPostEdits(snapshot([]),snapshot([before])),false);
  assert.equal(hasImportedPostEdits(snapshot([hidden]),snapshot([before])),false);
  assert.equal(hasImportedPostEdits(snapshot([current]),snapshot([hidden])),false);
});

test('unknown policies and conflicting identities fail instead of carrying evidence to another post',()=>{
  for(const policy of [null,1,true,{},'guess'])assert.throws(()=>checkPostEditPolicy(policy),{message:`Unknown post edit policy ${JSON.stringify(policy)}`});
  for(const changes of [{number:2},{forum_id:999},{username:'someone-else'},{created_at:'2026-12-02T00:00:00.000Z'}]){
    assert.throws(()=>retainedPostVersion({...post(1),...changes},post(1),POST_EDIT_POLICY),{message:`Post ${changes.number??1}: identity differs from imported version`});
  }
  const legacy=post(1);delete legacy.forum_id;
  assert.deepEqual(retainedPostVersion(post(1,'Changed'),legacy,POST_EDIT_POLICY),post(1));
});

test('fetch policy keeps imported wording while accepting new posts, hiding, deletion and thread unavailability',async()=>{
  const previous=snapshot([post(1),post(2),post(3)]);
  let unavailable=false;
  const options={previous,topic:{id:'thread-7',threadIds:[7]},postEditPolicy:POST_EDIT_POLICY,retainForumIds:true,
    clock:()=>date,checkpoint:async()=>{},profile:async()=>({created_at:date}),get:async path=>{
      if(unavailable)return {unavailable:404};
      if(path.includes('/posts.json'))return {body:{post_stream:{posts:[raw(1,'Edited'),{...raw(2),hidden:true},raw(4,'New')]}}};
      return {body:{id:7,title:'Thread',slug:'thread',created_at:date,post_stream:{stream:[101,102,104]}}};
    }};
  const result=await fetchSnapshot(options);
  assert.deepEqual(result.threads[0].posts,[post(1),{...post(2),hidden:true,raw:null,own_text:null,segments:null},post(4,'New')]);
  unavailable=true;
  const missing=await fetchSnapshot(options);
  assert.deepEqual(missing.threads[0].posts,previous.threads[0].posts.map(p=>({...p,hidden:true,raw:null,own_text:null,segments:null})));
});

test('queued preparation recovery flags historical edits for refetch and preserves unaffected paid preparations',t=>{
  const root=mkdtempSync(join(tmpdir(),'post-edit-recovery-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const cycle='11111111-1111-4111-8111-111111111111',run='22222222-2222-4222-8222-222222222222';
  const directory=join(root,'automatic'),imports=join(root,'imports'),draft=join(directory,cycle,'topic-0'),topicDirectory=join(imports,run,'thread-7');
  mkdirSync(draft,{recursive:true});mkdirSync(topicDirectory,{recursive:true});
  const write=(file,data)=>writeFileSync(file,JSON.stringify(data));
  write(join(imports,run,'automatic-policy.json'),{policy:AUTOMATIC_POLICY.id,authorization:'D-266'});
  write(join(topicDirectory,'before.json'),snapshot([post(1)]));
  const state={id:run,until:date,settings:{},topics:[{id:'thread-7',status:'fetched',baseline_release:'baseline'}]};
  const db=new DatabaseSync(join(draft,'draft.sqlite'));
  db.exec(readFileSync(new URL('../server/src/import-schema.sql',import.meta.url),'utf8'));
  db.prepare('INSERT INTO import_runs VALUES(?,?,?,?,?)').run(run,'2026-11-30T00:00:00.000Z',date,'running',JSON.stringify(state));
  db.close();
  const read=()=>automaticPreparations(directory,imports,{has:id=>id==='thread-7'}).get('thread-7');
  for(const [posts,edited] of [[[post(1)],false],[[post(1,'Edited')],true],[[post(1),post(2)],false],[[],false]]){
    write(join(topicDirectory,'snapshot.json'),snapshot(posts));
    assert.deepEqual(read(),{cycle,slot:0,until:date,baseline:'baseline',cutoff:null,edited});
  }
  const update=new DatabaseSync(join(draft,'draft.sqlite'));
  try {
    state.settings.postEditPolicy=POST_EDIT_POLICY;
    update.prepare('UPDATE import_runs SET state=?').run(JSON.stringify(state));
    assert.equal(read().edited,false);
    state.settings.postEditPolicy='unknown';
    update.prepare('UPDATE import_runs SET state=?').run(JSON.stringify(state));
    assert.throws(read,{message:'Unknown post edit policy "unknown"'});
  }finally{update.close();}
});
