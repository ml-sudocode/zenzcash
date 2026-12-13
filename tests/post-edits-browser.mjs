import assert from 'node:assert/strict';

export async function checkPostEdits({send,evaluate,waitFor,capture,data}) {
  const post=data.topic.threads.flatMap(t=>t.posts).find(p=>p.latest_edit);
  const selector=`#post-${post.key.replace('/','-')}`;
  for(const width of [1280,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<700});
    await send('Page.navigate',{url:`http://localhost:8017/#/topic/${data.topic.id}/post/${post.key}`});
    await waitFor(`document.querySelector(${JSON.stringify(selector+' .post-edit-notice summary')})!==null`);
    assert.equal(await evaluate("document.querySelector('.topic-edit-notice').textContent.includes('AI summaries use the earlier imported versions')"),true);
    const notice=selector+' .post-edit-notice';
    await evaluate(`(()=>{const node=document.querySelector(${JSON.stringify(notice)});if(node.open)node.querySelector('summary').click();})()`);
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(notice)}).open`),false);
    await evaluate(`document.querySelector(${JSON.stringify(notice+' summary')}).click()`);
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(notice)}).open`),true);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll(${JSON.stringify(notice+' .post-edit-text')})].map(n=>n.textContent)`),[post.raw,post.latest_edit.raw]);
    assert.equal(await evaluate("document.querySelector('#edit-injection')===null"),true);
    await evaluate(`document.querySelector(${JSON.stringify(notice)}).scrollIntoView({block:'start'})`);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
    await capture(`edited-post-${width}.png`);
    await evaluate(`document.querySelector(${JSON.stringify(selector+' .post-toggle')}).click()`);
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(notice+' summary')}).getBoundingClientRect().height>0`),true);
    await evaluate(`document.querySelector(${JSON.stringify(`.topic-summary a.cite[href="#/topic/${data.topic.id}/post/${post.key}"]`)}).click()`);
    await waitFor("document.querySelector('dialog.citation-preview[open] .post-edit-notice')!==null");
    await evaluate("document.querySelector('dialog.citation-preview .post-edit-notice summary').click()");
    assert.equal(await evaluate("document.querySelector('dialog.citation-preview').textContent.includes('Latest fetched edit')"),true);
    await capture(`edited-citation-${width}.png`);
    await evaluate("document.querySelector('dialog.citation-preview button[aria-label=\"Close citation preview\"]').click()");
  }
  console.log('Edited-post browser passed: both versions, summary/citation warnings, collapsed-post notice, safe text rendering and desktop/mobile layout.');
}
