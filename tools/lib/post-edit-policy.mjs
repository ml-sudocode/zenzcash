import { isDeepStrictEqual } from 'node:util';

export const POST_EDIT_POLICY='retain-imported-v1';

export function checkPostEditPolicy(policy) {
  if(policy!==undefined&&policy!==POST_EDIT_POLICY)throw new Error(`Unknown post edit policy ${JSON.stringify(policy)}`);
}

export function retainedPostVersion(post,previous,policy) {
  checkPostEditPolicy(policy);
  if(policy===undefined||!previous||previous.hidden||post.hidden)return post;
  if(post.number!==previous.number||post.created_at!==previous.created_at||post.username!==previous.username||
    (post.forum_id!==undefined&&previous.forum_id!==undefined&&post.forum_id!==previous.forum_id)){
    throw new Error(`Post ${post.number}: identity differs from imported version`);
  }
  return {...post,raw:previous.raw,own_text:previous.own_text,segments:previous.segments,reply_to:previous.reply_to};
}

// Old frozen preparations remain reusable unless they would process an edit.
export function hasImportedPostEdits(snapshot,previous) {
  return snapshot.threads.some(thread=>{
    const old=new Map((previous.threads.find(t=>t.id===thread.id)?.posts??[]).map(post=>[post.number,post]));
    return thread.posts.some(post=>!isDeepStrictEqual(post,retainedPostVersion(post,old.get(post.number),POST_EDIT_POLICY)));
  });
}
