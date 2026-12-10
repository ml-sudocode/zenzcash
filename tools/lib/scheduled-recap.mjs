import { PULL_DAYS, periodPosts, recapPeriod, recapProblems } from '../../site/js/recap.js';
import { sourceRecords } from './model-input.mjs';
import { sha256 } from './jobs.mjs';
import { datedReplies } from './reply-window.mjs';

function selectedThreads(threads, keys) {
  const selected = new Set(keys);
  return threads.map(thread => ({...thread, posts:thread.posts.filter(post => selected.has(`${thread.id}/${post.number}`))})).filter(thread => thread.posts.length);
}

function editionInput(snapshot, days, at, prompt) {
  const period = recapPeriod(days, at);
  const keys = periodPosts(snapshot.threads, period);
  const records = sourceRecords(selectedThreads(snapshot.threads, keys), {task:'recap'});
  return {keys, start:period.start, input:sha256(JSON.stringify([prompt, records]))};
}

// Freeze only validated editions whose complete source membership and content
// still match. An edit or withdrawal invalidates reuse even if it was uncited.
export function scheduledEditions(snapshot, published, prompt) {
  const editions = {};
  const match = (days, {start,input,keys}) => {
    const prior = published?.recap_editions?.[days];
    if (prior?.start !== start || prior.input !== input) return null;
    const statements = published.recaps[days];
    const errors = recapProblems({[days]:statements}, {[days]:keys});
    if (errors.length) throw new Error(`Invalid retained recap: ${errors.join(', ')}`);
    return statements;
  };
  for (const days of PULL_DAYS) {
    const edition = editionInput(snapshot, days, snapshot.recapThrough, prompt);
    editions[days] = {...edition, retained:match(days, edition)};
  }
  const week = editions[7];
  if (week.retained === null && week.keys.length > 1) {
    const midweek = editionInput(snapshot, 3, Date.parse(week.start) + 4 * 86400000, prompt);
    const statements = match(3, midweek);
    if (statements?.length) {
      if (midweek.keys.length === week.keys.length) week.retained = statements;
      else week.midweek = {keys:midweek.keys, statements};
    }
  }
  if (week.keys.length && week.retained === null && week.input === editions[3].input) week.sameAsMidweek = true;
  return editions;
}

export function scheduledPlans(snapshot, prompt) {
  const requests = [], dated = datedReplies(snapshot);
  for (const [days, edition] of Object.entries(snapshot.recapEditions)) {
    const {keys,retained,midweek} = edition;
    if (retained !== null || edition.sameAsMidweek || !keys.length || (keys.length === 1 && !dated.has(keys[0]))) continue;
    const earlier = new Set(midweek?.keys);
    const cited = new Set(midweek?.statements.flatMap(s => s.cites));
    const citable = keys.filter(key => !earlier.has(key) || cited.has(key));
    requests.push({days, citable, midweek});
  }
  // On a first import both editions can cover the same Monday–Wednesday posts.
  const [first, second] = requests;
  const earlier = new Set(first?.citable);
  const overlap = second?.citable.some(key => earlier.has(key));
  const batches = overlap ? [requests] : requests.map(request => [request]);
  return batches.map(batch => {
    const {midweek} = batch.at(-1);
    const windows = Object.fromEntries(batch.map(({days,citable}) => [days,citable]));
    const selected = new Set(batch.flatMap(request => request.citable));
    const threads = selectedThreads(snapshot.threads, selected);
    const citable = threads.flatMap(t => t.posts.map(p => `${t.id}/${p.number}`));
    const job = {task:'recap', name:`recap-${Object.keys(windows).join("-")}-${snapshot.topic}`, topic:snapshot.topic, windows, citable};
    const source = sourceRecords(threads, job, midweek ? {accepted_midweek:midweek.statements} : {});
    const instructions = midweek ? 'Use the accepted midweek recap and its cited originals together with the later posts. Incorporate corrections and unresolved disagreements.' : '';
    const view = JSON.stringify(source), viewHash = sha256(view+'\n'), promptHash = sha256(prompt);
    return {job, prompt, instructions, source, view, viewHash, promptHash, input:sha256(JSON.stringify([job, promptHash, viewHash, instructions]))};
  });
}

export function editionPublication(snapshot, results, marks) {
  const recaps = {}, recap_editions = {};
  for (const [days,{start,input,keys,retained,sameAsMidweek}] of Object.entries(snapshot.recapEditions)) {
    const generated = results.find(record => record.task === 'recap' && record.output.recaps[days]);
    const brief = keys.length === 1 && marks.get(keys[0]);
    recaps[days] = (sameAsMidweek ? recaps[3] : retained) ?? generated?.output.recaps[days] ?? (brief ? [{text:brief.summary,cites:keys}] : []);
    const errors = recapProblems({[days]:recaps[days]}, {[days]:keys});
    if (errors.length) throw new Error(`Invalid ${days}-day edition for ${snapshot.topic}: ${errors.join(', ')}`);
    recap_editions[days] = {start,input};
  }
  return {recaps,recap_editions};
}
