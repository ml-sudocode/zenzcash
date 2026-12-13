import { isCanonicalTimestamp } from './logic.js';

export const EDITED_POST_LABEL='Edited · analysis not rerun';
export const EDITED_POST_NOTICE='This post changed after import. AI summaries, assessments and re-writes still use the earlier version and may miss corrections in the latest edit.';

export function validateLatestEdit(post,through) {
  const edit=post.latest_edit;
  if(edit===undefined)return;
  if(!edit||typeof edit!=='object'||Array.isArray(edit)||Object.keys(edit).sort().join(',')!=='observed_at,raw'||
    post.hidden!==false||typeof post.raw!=='string'||typeof edit.raw!=='string'||edit.raw===post.raw||
    !isCanonicalTimestamp(edit.observed_at)||!Number.isFinite(Date.parse(through))||!Number.isFinite(Date.parse(post.created_at))||
    Date.parse(edit.observed_at)>Date.parse(through)||Date.parse(edit.observed_at)<Date.parse(post.created_at)){
    throw new Error(`Invalid latest edit for post ${post.key??post.number}`);
  }
}

export function snapshotEdits(snapshot) {
  if(snapshot.latest_edits===undefined)return new Map();
  if(!snapshot.latest_edits||typeof snapshot.latest_edits!=='object'||Array.isArray(snapshot.latest_edits))throw new Error('Invalid snapshot latest edits');
  const posts=new Map(snapshot.threads.flatMap(thread=>thread.posts.map(post=>[`${thread.id}/${post.number}`,post])));
  const edits=new Map(Object.entries(snapshot.latest_edits));
  for(const [key,edit] of edits){
    if(!posts.has(key))throw new Error(`Latest edit references missing post ${key}`);
    validateLatestEdit({...posts.get(key),key,latest_edit:edit},snapshot.snapshotAt);
  }
  return edits;
}
