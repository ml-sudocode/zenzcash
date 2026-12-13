import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLatestEdit, snapshotEdits, EDITED_POST_LABEL } from '../site/js/post-edits.js';
import { postEditNotice, topicEditNotice } from '../site/js/post-edit-view.js';
import { installDom, descendants, click } from './recorded-dom.mjs';
import { fetchSnapshot } from '../tools/lib/refresh-source.mjs';
import { POST_EDIT_POLICY } from '../tools/lib/post-edit-policy.mjs';
import { sha256 } from '../tools/lib/jobs.mjs';
import { snapshotFields } from '../tools/lib/content-review.mjs';
import { selectionMarkdown } from '../site/js/selection.js';

const date='2026-12-13T00:00:00.000Z';
const post=()=>({key:'7/1',number:1,created_at:'2026-12-01T00:00:00.000Z',hidden:false,raw:'Earlier wording',latest_edit:{raw:'Latest wording',observed_at:date}});

test('latest edits accept only differing visible text and bounded canonical timestamps',()=>{
  validateLatestEdit(post(),date);
  for(const edit of [null,[],1,{}, {...post().latest_edit,extra:true},{...post().latest_edit,raw:42},{...post().latest_edit,raw:'Earlier wording'}]){
    assert.throws(()=>validateLatestEdit({...post(),latest_edit:edit},date),{message:'Invalid latest edit for post 7/1'});
  }
  for(const observed_at of ['bad','2026-12-13T00:00:00Z','2026-12-14T00:00:00.000Z','2026-11-30T00:00:00.000Z']){
    assert.throws(()=>validateLatestEdit({...post(),latest_edit:{raw:'Changed',observed_at}},date),{message:'Invalid latest edit for post 7/1'});
  }
  for(const hidden of [true,null,undefined,0,1,'false'])assert.throws(()=>validateLatestEdit({...post(),hidden},date),{message:'Invalid latest edit for post 7/1'});
  validateLatestEdit({raw:'legacy'},undefined);
  const source={snapshotAt:date,threads:[{id:7,posts:[post()]}],latest_edits:{'7/1':post().latest_edit}};
  assert.deepEqual([...snapshotEdits(source)],[['7/1',post().latest_edit]]);
  assert.throws(()=>snapshotEdits({...source,latest_edits:{'7/2':post().latest_edit}}),{message:'Latest edit references missing post 7/2'});
});

test('repeated fetched edits remain separate from model source and disappear on reversion or hiding',async()=>{
  let text='Earlier wording',hidden=false;
  const options={topic:{id:'thread-7',threadIds:[7]},postEditPolicy:POST_EDIT_POLICY,retainForumIds:true,clock:()=>date,
    checkpoint:async()=>{},profile:async()=>({created_at:date}),get:async path=>path.includes('/posts.json')?
      {body:{post_stream:{posts:[{id:71,post_type:1,post_number:1,username:'alice',created_at:post().created_at,hidden,reply_to_post_number:null,...(hidden?{}:{raw:text})}]}}}:
      {body:{id:7,title:'Thread',slug:'thread',created_at:post().created_at,post_stream:{stream:[71]}}}};
  const initial=await fetchSnapshot({...options,previous:{threads:[]}});let previous=initial;
  for(let n=0;n<25;n++){
    text=`Latest edit ${n} <script>not executable</script>`;
    const next=await fetchSnapshot({...options,previous});
    assert.deepEqual(next.threads,initial.threads);
    assert.equal(next.source_sha256,sha256(JSON.stringify(initial.threads)));
    assert.deepEqual(next.latest_edits,{'7/1':{raw:text,observed_at:date}});
    assert.equal(snapshotFields(next).find(f=>f.field==='source.latest_edit.raw').text,text);
    previous=next;
  }
  text='Earlier wording';
  const reverted=await fetchSnapshot({...options,previous});assert.equal(reverted.latest_edits,undefined);
  hidden=true;
  const removed=await fetchSnapshot({...options,previous});assert.equal(removed.latest_edits,undefined);assert.equal(removed.threads[0].posts[0].raw,null);
});

test('comparison shows both versions as text, warns beside summaries, and supports source navigation',t=>{
  installDom(t);let opened=null;
  const view={transform:s=>s,actions:{openPost:key=>{opened=key;}}};
  for(const injection of ['<script>alert(1)</script>','<img src=x onerror=alert(1)>','[click](javascript:alert(1))']){
    const value={...post(),latest_edit:{raw:injection,observed_at:date}};
    const notice=postEditNotice(value,view),elements=descendants(notice);
    assert.equal(notice.tag,'details');assert.equal(notice.open,false);
    assert.equal(notice.querySelector('summary').textContent,`${EDITED_POST_LABEL} · Compare versions`);
    assert.ok(notice.textContent.includes('Version used for analysisEarlier wording'));
    assert.ok(notice.textContent.includes(`Latest fetched edit${injection}`));
    assert.equal(elements.some(n=>['script','img','a'].includes(n.tag)),false);
  }
  assert.equal(postEditNotice({...post(),hidden:true},view),null);
  const notice=topicEditNotice({threads:[{posts:[post()]}]},view);
  click(notice.querySelector('button'));assert.equal(opened,'7/1');
  assert.equal(topicEditNotice({threads:[{posts:[{...post(),hidden:true}]}]},view),null);
});

test('selection exports label both source versions without claiming updated analysis',()=>{
  const value={...post(),reply_to:null,author:'alice'};
  const data={snapshot_at:date,topic:{id:'thread-7',threads:[{id:7,title:'Thread',url:'https://forum.example/t/7',posts:[value]}]}};
  const exported=selectionMarkdown(data,new Set(['7/1']),'https://zenzcash.com/','Review the sources.');
  assert.ok(exported.includes('Earlier wording'));assert.ok(exported.includes('Latest wording'));
  assert.ok(exported.includes('existing AI analysis uses the earlier version above'));
});
