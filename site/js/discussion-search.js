import { h, link } from './dom.js';
import { shortDate } from './logic.js';
import { postRoute } from './selection.js';

const labels = { original: 'Original post', 'post-summary': 'Post summary', 'topic-summary': 'Topic summary' };
export function searchHref(query, page = 1) {
  const params = new URLSearchParams({ q: query });
  if (page !== 1) params.set('page', String(page));
  return '#/search?' + params;
}
export function searchRoute(hash) {
  if (hash === '#/search') return { kind: 'search', query: '', page: 1 };
  if (!hash.startsWith('#/search?')) return null;
  const params = new URLSearchParams(hash.slice(hash.indexOf('?') + 1));
  const page = Number(params.get('page') ?? '1');
  if (!Number.isSafeInteger(page) || page < 1 || page > 4294967295) return { kind: 'missing' };
  return { kind: 'search', query: params.get('q') ?? '', page };
}

export function parseSearchResults(data) {
  if (!Number.isSafeInteger(data?.total) || data.total < 0 || !Number.isSafeInteger(data.page_size) || data.page_size < 1 ||
      !Array.isArray(data.hits) || data.hits.length > Math.min(data.total, data.page_size)) throw new Error('Invalid discussion search results');
  for (const hit of data.hits) {
    if (!Object.hasOwn(labels, hit.kind) || typeof hit.topic !== 'string' || !/^[a-z0-9-]{1,80}$/.test(hit.topic) ||
        !Array.isArray(hit.sources) || !hit.sources.length || !hit.sources.every(key => typeof key === 'string' && /^[1-9]\d*\/[1-9]\d*$/.test(key)) ||
        !Number.isFinite(Date.parse(hit.date)) || typeof hit.title !== 'string' || typeof hit.snippet !== 'string') {
      throw new Error('Invalid discussion search result');
    }
  }
  return data;
}

export class SearchSession {
  attempts = 0;
  successes = 0;
  elapsed = 0;
  active = null;
  start(query, now) {
    this.attempts++;
    this.active = { query, start: now, found: false };
  }
  found(query, now) {
    if (this.active?.query !== query || this.active.found) return;
    this.active.found = true;
    this.successes++;
    this.elapsed += now - this.active.start;
  }
}

export function renderSearch(route, state, actions, anonymous) {
  const input = h('input', { id: 'discussion-query', type: 'search', value: state.draft,
    on: { input: e => { state.draft = e.target.value; e.target.setCustomValidity(''); } } });
  input.maxLength = 160;
  input.required = true;
  const form = h('form', { role: 'search', on: { submit: e => {
    e.preventDefault();
    const query = input.value.trim();
    const terms = query.match(/[\p{L}\p{N}]+/gu) ?? [];
    if (!terms.length || terms.length > 20) {
      input.setCustomValidity('Enter 1 to 20 search words.'); input.reportValidity(); return;
    }
    actions.submit(query);
  } } }, h('label', { for: 'discussion-query' }, 'Search original posts and summaries'),
  h('div', { class: 'search-input-row' }, input, h('button', { type: 'submit' }, 'Search')));
  const results = state.results;
  const session = state.session;
  const show = text => anonymous ? text.replace(/@[\w.-]+/g, '@reader') : text;
  return h('div', { class: 'discussion-search' }, h('h1', {}, 'Search within discussions'), form,
    h('p', { role: 'status' }, state.problem ?? (state.loading ? 'Searching discussions…' :
      results ? results.total === 0 ? 'No matches. Try fewer words or a different term.' :
        results.hits.length ? `${(route.page - 1) * results.page_size + 1}–${(route.page - 1) * results.page_size + results.hits.length} of ${results.total} matches` :
          'No matches on this page.' : '')),
    state.problem ? h('button', { type: 'button', on: { click: actions.retry } }, 'Try again') : null,
    results?.hits.map(hit => h('article', { class: 'search-hit' },
      h('p', { class: 'small muted' }, labels[hit.kind], ' · ', hit.kind === 'topic-summary' ? 'Summary as of ' : 'Posted ', shortDate(hit.date)),
      h('h2', {}, h('a', { href: postRoute(hit.topic, hit.sources[0]) }, show(hit.title))),
      h('p', {}, show(hit.snippet)),
      h('div', { class: 'search-sources' }, hit.sources.map(key => link('https://forum.zcashcommunity.com/t/' + key, 'Forum source ' + key))))),
    results && (route.page > 1 || route.page * results.page_size < results.total) ? h('nav', { class: 'search-pages', 'aria-label': 'Search results pages' },
      route.page > 1 ? h('a', { href: searchHref(route.query, route.page - 1) }, 'Previous page') : null,
      route.page * results.page_size < results.total ? h('a', { href: searchHref(route.query, route.page + 1) }, 'Next page') : null) : null,
    Boolean(results?.hits.length) && session.active?.query === route.query ? h('section', { class: 'search-outcome' },
      h('button', { type: 'button', disabled: session.active.found, on: { click: actions.found } }, session.active.found ? 'Marked as found' : 'I found what I needed'),
      session.successes ? h('p', { class: 'small muted', role: 'status' },
        `This session: ${session.successes} of ${session.attempts} searches marked successful. Average time to find an answer: ${Math.round(session.elapsed / session.successes / 1000)} seconds.`) : null) : null);
}
