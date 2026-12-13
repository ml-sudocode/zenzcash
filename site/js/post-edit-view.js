import { h } from './dom.js';
import { EDITED_POST_LABEL, EDITED_POST_NOTICE } from './post-edits.js';
import { shortDate } from './logic.js';

export function postEditNotice(post,view) {
  if(post.hidden||post.latest_edit===undefined)return null;
  return h('details',{class:'post-edit-notice'},
    h('summary',{},EDITED_POST_LABEL,' · Compare versions'),
    h('p',{},EDITED_POST_NOTICE),
    h('p',{class:'small muted'},`Latest edit fetched ${shortDate(post.latest_edit.observed_at)}. Further forum edits may not yet be included.`),
    h('div',{class:'post-edit-versions'},
      h('section',{},h('h3',{},'Version used for analysis'),h('div',{class:'post-edit-text'},view.transform(post.raw))),
      h('section',{},h('h3',{},'Latest fetched edit'),h('div',{class:'post-edit-text'},view.transform(post.latest_edit.raw)))));
}

export function topicEditNotice(topic,view) {
  const edited=topic.threads.flatMap(t=>t.posts).filter(post=>!post.hidden&&post.latest_edit!==undefined);
  if(!edited.length)return null;
  return h('p',{class:'notice topic-edit-notice'},
    `${edited.length} ${edited.length===1?'post has':'posts have'} newer wording. AI summaries use the earlier imported versions. `,
    h('button',{class:'linkish',on:{click:()=>view.actions.openPost(edited[0].key)}},'Review edited source'));
}
