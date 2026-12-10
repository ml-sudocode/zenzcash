import { join } from 'node:path';
import { readJsonStrict } from './lib/fsio.mjs';
import { importSnapshot } from './lib/import-preview.mjs';
import { prepareSummaryTrial, verifySummaryTrial, trialReport, TrialError } from './lib/vm-summary-trial.mjs';
import { loadProcessingPolicy } from './lib/processing-policy.mjs';

const args = process.argv.slice(2);
const stage = args[0] === 'verify' ? 'verify' : 'prepare';
try {
  let report;
  if (args[0] === 'prepare' && args.length === 4) {
    const [, runDirectory, topicId, directory] = args;
    if (!/^thread-[1-9][0-9]{0,9}$/.test(topicId)) throw new TrialError('input_invalid');
    const state = readJsonStrict(join(runDirectory, 'report.json'));
    const topic = state.topics.find(topic => topic.id === topicId);
    if (!topic) throw new TrialError('input_invalid');
    const snapshot = importSnapshot(runDirectory, topic);
    loadProcessingPolicy().assert(topic.threadIds);
    report = prepareSummaryTrial({snapshot, prompts:state.settings.prompts, model:state.settings.model, directory});
  } else if (args[0] === 'verify' && args.length === 3) {
    report = verifySummaryTrial(args[1], args[2]);
  } else throw new TrialError('input_invalid');
  console.log(JSON.stringify(report));
  process.exitCode = ['ready','accepted'].includes(report.code) ? 0 : 1;
} catch (error) {
  const code = error instanceof TrialError ? error.code : ['ENOENT','EEXIST','EACCES','ELOOP'].includes(error.code) ? 'io_error' : 'internal_error';
  console.log(JSON.stringify(trialReport(stage, code, {source_posts:0, input_bytes:0, output_bytes:0, validation_errors:0})));
  process.exitCode = 1;
}
