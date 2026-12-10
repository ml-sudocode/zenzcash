import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from './jobs.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { frozenJobs } from './refresh-analysis.mjs';
import { structuredPrompt } from './model-input.mjs';
import { validateSummary } from './validate.mjs';
import { summaryOutputSchema } from './model-output-schema.mjs';
import { boundedPrivateFile, VM_MAX_BYTES } from './vm-protocol.mjs';

const MAX_BYTES = VM_MAX_BYTES;
const STAGES = ['prepare', 'verify'];
const CODES = ['ready', 'accepted', 'input_invalid', 'input_changed', 'output_invalid', 'validation_failed', 'io_error', 'internal_error'];
const COUNTS = ['source_posts', 'input_bytes', 'output_bytes', 'validation_errors'];

export class TrialError extends Error {
  constructor(code) {
    if (!CODES.includes(code)) throw new Error('Unknown trial error code');
    super(code);
    this.code = code;
  }
}

export function trialReport(stage, code, counts) {
  if (!STAGES.includes(stage) || !CODES.includes(code) || !counts ||
      Object.keys(counts).sort().join(',') !== [...COUNTS].sort().join(',') ||
      COUNTS.some(key => !Number.isSafeInteger(counts[key]) || counts[key] < 0 || counts[key] > MAX_BYTES)) {
    throw new Error('Invalid operational report');
  }
  return {format:1, stage, code, ...Object.fromEntries(COUNTS.map(key => [key, counts[key]])), publication_authorized:false};
}

function privateFile(path, content) {
  writeFileSync(path, content, {mode:0o600, flag:'wx'});
}

function boundedFile(path) {
  try { return boundedPrivateFile(path); }
  catch (error) {
    if (error.code === 'input_invalid') throw new TrialError('input_invalid');
    throw error;
  }
}

export function prepareSummaryTrial({snapshot, prompts, model, directory}) {
  if (typeof model !== 'string' || !/^gpt-[a-z0-9.-]{1,60}$/.test(model) ||
      typeof snapshot.topic !== 'string' || !/^thread-[1-9][0-9]{0,9}$/.test(snapshot.topic)) throw new TrialError('input_invalid');
  const item = frozenJobs(snapshot, prompts)[0];
  if (item.job.task !== 'summary' || item.summarySections || item.summaryReuse || item.reuse || item.job.citable.length === 0) throw new TrialError('input_invalid');
  const request = structuredPrompt(item);
  const schema = JSON.stringify(summaryOutputSchema(item.job)) + '\n';
  const context = JSON.stringify({format:1, job:item.job, threads:snapshot.threads}) + '\n';
  if ([request, schema, context].some(raw => Buffer.byteLength(raw) > MAX_BYTES)) throw new TrialError('input_invalid');
  const sources = item.job.citable.length;
  mkdirSync(directory, {mode:0o700});
  const jobDirectory = join(directory, 'job');
  mkdirSync(jobDirectory, {mode:0o700});
  mkdirSync(join(jobDirectory, 'data'), {mode:0o700});
  // request.txt selects the tool-disabled, stdin-fed guest path. prompt.txt is
  // retained as the runner's fixed job marker, never constructed from a title.
  const files = {'job/request.txt':request, 'job/prompt.txt':'Process the supplied structured request.\n',
    'job/model.txt':model+'\n', 'job/schema.json':schema, 'context.json':context};
  for (const [name, raw] of Object.entries(files)) privateFile(join(directory, name), raw);
  const seals = Object.fromEntries(Object.entries(files).map(([name, raw]) => [name, sha256(raw)]));
  privateFile(join(directory, 'seal.json'), JSON.stringify(seals)+'\n');
  return trialReport('prepare', 'ready', {source_posts:sources, input_bytes:Buffer.byteLength(request), output_bytes:0, validation_errors:0});
}

export function verifySummaryTrial(directory, outputFile) {
  const expected = ['job/request.txt','job/prompt.txt','job/model.txt','job/schema.json','context.json'];
  const seal = parseStrictJson(boundedFile(join(directory, 'seal.json')).toString('utf8'), 'Trial seal');
  if (!seal || Object.keys(seal).sort().join(',') !== expected.sort().join(',')) throw new TrialError('input_changed');
  for (const name of expected) {
    if (typeof seal[name] !== 'string' || !/^[a-f0-9]{64}$/.test(seal[name]) || sha256(boundedFile(join(directory, name))) !== seal[name]) throw new TrialError('input_changed');
  }
  const context = parseStrictJson(boundedFile(join(directory, 'context.json')).toString('utf8'), 'Trial context');
  const raw = boundedFile(outputFile);
  let output;
  try { output = parseStrictJson(new TextDecoder('utf-8', {fatal:true}).decode(raw), 'VM output'); }
  catch { throw new TrialError('output_invalid'); }
  let problems;
  try { problems = validateSummary(output, context.job, context.threads); }
  catch { throw new TrialError('validation_failed'); }
  const counts = {source_posts:context.job.citable.length, input_bytes:boundedFile(join(directory, 'job/request.txt')).length,
    output_bytes:raw.length, validation_errors:problems.length};
  if (problems.length) return trialReport('verify', 'validation_failed', counts);
  // This private artifact is for importer consumption, not an outside AI context.
  privateFile(join(directory, 'validated-summary.json'), JSON.stringify(output)+'\n');
  return trialReport('verify', 'accepted', counts);
}
