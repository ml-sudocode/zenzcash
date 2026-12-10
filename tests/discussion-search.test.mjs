import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSearchResults, renderSearch, searchHref, searchRoute, SearchSession } from '../site/js/discussion-search.js';
import { descendants, installDom } from './recorded-dom.mjs';

test('a multi-thread summary opens its cited post and links each forum source', t => {
  installDom(t);
  const route = searchRoute(searchHref('treasury & funding', 2));
  assert.deepEqual(route, { kind: 'search', query: 'treasury & funding', page: 2 });
  const data = { total: 21, page_size: 20, hits: [{ kind: 'topic-summary', topic: 'group', title: 'Funding', date: '2026-12-01T05:00:00Z', sources: ['7/2','9/10'], snippet: '<b>treasury</b> @reader1' }] };
  const tree = renderSearch(route, { draft: route.query, session: new SearchSession(), results: parseSearchResults(data) }, {}, true);
  assert.match(tree.textContent, /21–21 of 21 matches/);
  assert.match(tree.textContent, /<b>treasury<\/b> @readerForum source/);
  assert.deepEqual(descendants(tree).filter(n => n.tag === 'a').map(n => n.attributes.get('href')),
    ['#/topic/group/post/7/2','https://forum.zcashcommunity.com/t/7/2','https://forum.zcashcommunity.com/t/9/10',searchHref(route.query)]);
  data.hits[0].sources = ['bad'];
  assert.throws(() => parseSearchResults(data), {message:'Invalid discussion search result'});
});
test('only an explicit success counts, once per submitted search, timed from submission', () => {
  const s = new SearchSession();
  s.start('first', 1000); s.start('second', 6000); s.found('first', 6500);
  assert.equal(s.successes, 0);
  s.found('second', 8000); s.found('second', 10000);
  s.start('third', 11000); s.found('third', 14000);
  assert.deepEqual([s.attempts, s.successes, s.elapsed], [3, 2, 5000]);
});

test('topic results preserve scope through paging, linking and an empty search', t => {
  installDom(t);
  const route = searchRoute(searchHref('shared', 2, 'group'), 'group');
  assert.deepEqual(route,{kind:'search',query:'shared',page:2,topic:'group'});
  const hit={kind:'original',topic:'group',title:'A topic',date:'2026-12-01T00:00:00Z',sources:['8/3'],snippet:'Shared phrase'};
  const data={total:41,page_size:20,hits:[hit]};
  const state={draft:'shared',session:new SearchSession(),results:parseSearchResults(data,'group')};
  const threads = [{id:7,title:'First thread'},{id:8,title:'Grant discussion'}];
  const tree=renderSearch(route,state,{},false,threads);
  assert.equal(tree.querySelector('h2').textContent,'Grant discussion · Post #3');
  assert.equal(renderSearch(route,state,{},false,[threads[1]]).querySelector('h2').textContent,'Post #3');
  assert.equal(tree.querySelector('label').textContent,'Search this topic');
  const hrefs=descendants(tree).filter(n=>n.tag==='a').map(n=>n.attributes.get('href'));
  assert.deepEqual(hrefs,['#/topic/group','#/topic/group/post/8/3','https://forum.zcashcommunity.com/t/8/3',
    '#/topic/group/search?q=shared','#/topic/group/search?q=shared&page=3']);
  assert.throws(()=>parseSearchResults(data,'different'),{message:'Invalid discussion search result'});
  state.results={total:0,page_size:20,hits:[]};
  assert.ok(renderSearch(route,state,{},false,threads).textContent.includes('No matches in this topic.'));
});
