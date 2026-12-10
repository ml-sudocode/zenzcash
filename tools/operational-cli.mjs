import { join } from 'node:path';
import { REPO_ROOT, WORK_DIR } from './lib/config.mjs';
import { operationalProcess } from './lib/operational-process.mjs';

process.umask(0o077);
const [entry,...args]=process.argv.slice(2);
try {
  if (!['import','import-transfer','refresh','review-content','review-thread'].includes(entry)) throw new Error('Invalid entry');
  const report=await operationalProcess(process.execPath,[join(REPO_ROOT,'tools',`${entry}.mjs`),...args],
    {directory:join(WORK_DIR,'operations'),cwd:REPO_ROOT});
  process.stdout.write(JSON.stringify(report)+'\n');
  process.exitCode=report.code==='complete'?0:1;
} catch {
  process.stdout.write(JSON.stringify({format:1,code:'wrapper_failed',exit_code:null,log_id:null,log_bytes:0,elapsed_ms:0})+'\n');
  process.exitCode=1;
}
