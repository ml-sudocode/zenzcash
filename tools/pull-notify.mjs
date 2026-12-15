import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { WORK_DIR } from './lib/config.mjs';
import { parseStrictJson } from './lib/strict-json.mjs';
import { writeFileAtomic } from './lib/fsio.mjs';
import { collectPullReport } from './lib/pull-report.mjs';
import { clickUpClient, PullNotifications } from './lib/pull-notifications.mjs';

process.umask(0o077);
if(process.argv.length!==2)throw new Error('Pull notifier takes no arguments');
const directory=join(WORK_DIR,'notifications');mkdirSync(directory,{recursive:true,mode:0o700});
const outbox=new PullNotifications(join(directory,'delivery.sqlite'));
try {
  const client=clickUpClient();
  const quota=parseStrictJson(execFileSync('/usr/bin/sudo',['-n','/usr/local/bin/sandvm-auth','quota'],
    {encoding:'utf8',timeout:5000,maxBuffer:4096,stdio:['ignore','pipe','ignore']}),'Quota helper');
  const now=Date.now();
  outbox.observeQuota(quota,now);
  let message=await outbox.deliver(client,now);
  const report=collectPullReport(WORK_DIR,now,quota);
  if(outbox.enqueue(report))message=await outbox.deliver(client,now);
  console.log(JSON.stringify({format:1,status:message?'delivered':'unchanged',message}));
} catch(error) {
  // Transport and source diagnostics can contain private fields. State/outbox
  // remain available for investigation without copying exceptions to journald.
  writeFileAtomic(join(directory,'failure-private.log'),String(error.stack));
  console.error('{"format":1,"status":"report_failed"}');process.exitCode=1;
} finally {outbox.close();}
