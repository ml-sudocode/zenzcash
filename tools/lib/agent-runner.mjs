import { runProcess } from './process.mjs';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORK_DIR } from './config.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { assertRequestSize } from './summary-sections.mjs';
import { assertAiText } from '../../site/js/source-characters.js';
import { modelOutputSchema } from './model-output-schema.mjs';
import { boundedPrivateFile, parseVmReport, parseVmUsage, parseAuthReport } from './vm-protocol.mjs';
import { loadProcessingPolicy } from './processing-policy.mjs';

const environment = {PATH:'/usr/local/bin:/usr/bin:/bin', LANG:'C.UTF-8'};
let pending = Promise.resolve();

export async function checkSubscriptionLogin(execute = runProcess) {
  let result;
  try { result = await execute('/usr/bin/sudo', ['-n','/usr/local/bin/sandvm-auth','refresh'], {env:environment,timeoutSeconds:55,maxStdout:4096}); }
  catch { throw new Error('sandvm subscription renewal failed'); }
  if (!parseAuthReport(result.stdout).subscription) throw new Error('sandvm subscription is unavailable');
}

// Old frozen snapshots may specify concurrency > 1. Serialize without changing
// their identity; the privileged runner also locks across host processes.
export function runAgent(options, {execute = runProcess, root = join(WORK_DIR,'vm-jobs')} = {}) {
  const operation = pending.then(() => runVm(options, execute, root));
  pending = operation.then(() => undefined, () => undefined);
  return operation;
}

async function runVm({agent,model,prompt,timeoutSeconds,job,threadIds}, execute, root) {
  loadProcessingPolicy().assert(threadIds);
  assertAiText(prompt);
  assertRequestSize(prompt,'Model runner');
  if (agent !== 'codex') throw new Error('sandvm requires the dedicated Codex subscription');
  if (typeof model !== 'string' || !/^gpt-[a-z0-9.-]{1,60}$/.test(model)) throw new Error('sandvm requires an explicit GPT model id');
  if (!Number.isSafeInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 3600) throw new Error('sandvm timeout must be 1 to 3600 seconds');
  const schema = modelOutputSchema(job);
  await checkSubscriptionLogin(execute);
  loadProcessingPolicy().assert(threadIds);
  mkdirSync(root,{recursive:true,mode:0o700});
  const directory = mkdtempSync(join(root,'job-'));
  const input = join(directory,'input'), output = join(directory,'output');
  mkdirSync(input,{mode:0o700});
  mkdirSync(join(input,'data'),{mode:0o700});
  const files = {'request.txt':prompt,'prompt.txt':'Process the supplied structured request.\n',
    'model.txt':model+'\n','schema.json':JSON.stringify(schema)+'\n'};
  for (const [name,value] of Object.entries(files)) writeFileSync(join(input,name),value,{mode:0o600,flag:'wx'});
  const started = performance.now();
  let usage = null;
  const metrics = () => ({runtime:'sandvm-codex',reported_model:null,usage,cost_usd:null,elapsed_ms:performance.now()-started});
  try {
    let raw;
    try {
      raw = await execute('/usr/bin/sudo',['-n','/usr/local/bin/sandvm-run',input,output,String(timeoutSeconds)],
        {env:environment,timeoutSeconds:timeoutSeconds+120,maxStdout:4096});
    } catch (error) {
      writeFileSync(join(directory,'runner-error.txt'),String(error.stack),{mode:0o600,flag:'wx'});
      raw = {stdout:typeof error.stdout === 'string' ? error.stdout : '',stderr:''};
    }
    const report = parseVmReport(raw.stdout);
    writeFileSync(join(directory,'report.json'),JSON.stringify(report)+'\n',{mode:0o600,flag:'wx'});
    if (!report.accepted) throw new Error(`sandvm ${report.code}`);
    const result = boundedPrivateFile(join(output,'result.json'));
    if (result.length !== report.result_bytes) throw new Error('sandvm result size mismatch');
    usage = parseVmUsage(boundedPrivateFile(join(output,'quarantine','codex.log')).toString('utf8'));
    // Deterministic importer code consumes this prose. Canonical validators
    // still check evidence, targets and references before acceptance.
    return {output:parseStrictJson(new TextDecoder('utf-8',{fatal:true}).decode(result),'VM result'),...metrics()};
  } catch (error) {
    writeFileSync(join(directory,'failure.txt'),String(error.stack),{mode:0o600,flag:'wx'});
    throw Object.assign(new Error('sandvm job failed; private diagnostics retained'),{metrics:metrics()});
  }
}
