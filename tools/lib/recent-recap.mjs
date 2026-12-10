import { recapWindows } from '../../site/js/logic.js';
import { sourceRecords } from './model-input.mjs';
import { datedReplies } from './reply-window.mjs';
import { sha256 } from './jobs.mjs';

export function recapPlan(snapshot, prompt) {
  if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('Missing frozen recent-post recap prompt');
  const windows = {}, dated = datedReplies(snapshot);
  let widest = null;
  for (const [days, keys] of Object.entries(recapWindows(snapshot.threads, snapshot.recapThrough)).reverse()) {
    // Prefer the weekly key when both windows contain the same posts. Its cached
    // output can then survive the shorter window emptying on a subsequent pull.
    if (!keys.length || (keys.length === 1 && !dated.has(keys[0])) || widest?.length === keys.length) continue;
    windows[days] = keys;
    widest ??= keys;
  }
  if (!widest) return null;
  const job = {task:'recap', name:`recap-${snapshot.topic}`, topic:snapshot.topic, windows, citable:widest};
  const selected = new Set(widest);
  const threads = snapshot.threads.map(thread => ({...thread, posts:thread.posts.filter(post => selected.has(`${thread.id}/${post.number}`))})).filter(thread => thread.posts.length);
  const source = sourceRecords(threads, job);
  const view = JSON.stringify(source), viewHash = sha256(view+'\n'), promptHash = sha256(prompt);
  return {job, prompt, source, view, viewHash, promptHash, input:sha256(JSON.stringify([job, promptHash, viewHash]))};
}

export function publishedRecaps(snapshot, results, marks) {
  const generated = results.find(record => record.task === 'recap')?.output.recaps;
  const recaps = {};
  let previousKeys = null, previousRecap = null;
  for (const [days, keys] of Object.entries(recapWindows(snapshot.threads, snapshot.recapThrough)).reverse()) {
    if (!keys.length) recaps[days] = [];
    else if (keys.length === previousKeys?.length) recaps[days] = previousRecap;
    else if (generated?.[days]) recaps[days] = generated[days];
    else if (keys.length === 1 && marks.has(keys[0])) recaps[days] = [{text:marks.get(keys[0]).summary, cites:keys}];
    else throw new Error(`Missing ${days}-day recap for ${snapshot.topic}`);
    previousKeys = keys;
    previousRecap = recaps[days];
  }
  return recaps;
}
