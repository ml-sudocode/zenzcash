import { join } from 'node:path';
import { copyFileSync, lstatSync, mkdirSync, readdirSync, rmSync, statfsSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { REPO_ROOT, WORK_DIR } from './lib/config.mjs';
import { ImportStore } from './lib/import-store.mjs';
import { readJsonStrict, writeJsonAtomic } from './lib/fsio.mjs';
import { runProcess } from './lib/process.mjs';
import { runImport } from './import.mjs';
import { forumClient } from './lib/forum-client.mjs';
import { promptText } from './lib/prompt.mjs';
import { runAgent } from './lib/agent-runner.mjs';
import { prepareImport } from './lib/import-transfer.mjs';
import { AutomaticLedger, AutomaticLimit } from './lib/automatic-ledger.mjs';
import { AUTOMATIC_POLICY, automaticSelection, automaticDownload, automaticSpending } from './lib/automatic-policy.mjs';
import { automaticBackup, automaticPublish } from './lib/automatic-transport.mjs';
import { assertLocalPreparation } from './lib/preparation-boundary.mjs';

export async function automaticPull({directory=join(WORK_DIR,'automatic'),root=join(WORK_DIR,'imports'),backup=automaticBackup,publish=automaticPublish,
  get=forumClient(),modelRun=runAgent,clock=()=>Date.now()}={}) {
  assertLocalPreparation(directory);
  mkdirSync(directory,{recursive:true,mode:0o700});
  const ledger=new AutomaticLedger(join(directory,'ledger.sqlite'),clock);
  const status={format:1,stage:'starting',topics_published:0,topics_failed:0,topics_queued:ledger.backlog(),attempts_today:ledger.counts().attempts};
  const save=stage=>{status.stage=stage;status.topics_queued=ledger.backlog();status.attempts_today=ledger.counts().attempts;writeJsonAtomic(join(directory,'status.json'),status);};
  const publishPending=async pending=>{
    const file=join(directory,pending.cycle,`topic-${pending.slot}`,'prepared.json');
    const receipt=await publish(file,pending.run);
    const bundle=readJsonStrict(file);
    if(receipt.run!==pending.run)throw new Error('Unexpected publication receipt');
    if(receipt.code==='rejected'&&receipt.topics===0){ledger.rejected(pending.run,bundle.source.state.topics[0].id);status.topics_failed++;return;}
    if(receipt.code!=='published'||receipt.topics!==1)throw new Error('Unexpected publication receipt');
    ledger.published(pending.run,receipt.topics);ledger.remove(bundle.source.state.topics[0].id);
    writeJsonAtomic(join(directory,pending.cycle,`topic-${pending.slot}`,'receipt.json'),receipt);
    status.topics_published+=receipt.topics;
    const draft=join(directory,pending.cycle,`topic-${pending.slot}`,'draft.sqlite');
    for(const suffix of ['','-wal','-shm'])rmSync(draft+suffix,{force:true});
  };
  try {
    // Recover an uncertain remote commit before creating or spending on new work.
    for(const pending of ledger.pending()){save('recovering');await publishPending(pending);}
    if(ledger.counts().topics>=AUTOMATIC_POLICY.maxTopics||ledger.counts().attempts>=AUTOMATIC_POLICY.maxAttempts){save('daily_limit');return status;}
    for(const name of readdirSync(directory))if(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(name)){
      const path=join(directory,name),info=lstatSync(path);
      if(info.isDirectory()&&clock()-info.birthtimeMs>7*86400000)rmSync(path,{recursive:true});
    }
    const space=statfsSync(directory);if(space.bavail*space.bsize<8*1024**3)throw new Error('Insufficient automatic preparation space');
    const cycle=randomUUID(),cycleRoot=join(directory,cycle);mkdirSync(cycleRoot,{mode:0o700});
    save('backup');const baseline=await backup(cycleRoot);
    const baselineStore=new ImportStore(baseline,{readOnly:true});
    const settings={...readJsonStrict(join(REPO_ROOT,'tools/import-config.json')),concurrency:1,
      timeoutSeconds:AUTOMATIC_POLICY.timeoutSeconds,maxCallsPerTopic:AUTOMATIC_POLICY.topicAttempts,
      prompts:{summary:promptText('summary'),marks:promptText('marks')}};
    let discovery;
    try {
      save('discovery');
      discovery=await runImport({stage:'discover',since:ledger.discoverySince(),store:baselineStore,root,settings,get,progress:()=>{},clock:()=>new Date(clock()).toISOString()});
      const fresh=automaticSelection(discovery.review,baselineStore,topic=>ledger.lastAttempt(topic));
      ledger.discovered(fresh,discovery.review.until);
    }finally{baselineStore.close();}
    let slot=0;
    for(const queued of ledger.queued()) {
      if(slot>=AUTOMATIC_POLICY.maxTopics)break;
      if(!ledger.reserveTopic(queued.id))continue;
      const topicRoot=join(cycleRoot,`topic-${slot}`);mkdirSync(topicRoot,{mode:0o700});
      const db=join(topicRoot,'draft.sqlite');copyFileSync(baseline,db);
      const store=new ImportStore(db);
      let pending=null;
      try {
        // Backlogged entries may no longer appear in today's listings. Rebind
        // them to the current baseline, retaining their observed activity.
        const candidate={...queued,baseline_release:store.release(queued.id)};
        if(candidate.baseline_release!==null)candidate.kind='existing';
        const review={...discovery.review,candidates:[candidate]};
        if(!automaticSelection(review,store,()=>0).length){ledger.remove(queued.id);continue;}
        const selection=join(topicRoot,'selection.json');writeJsonAtomic(selection,automaticDownload(review,candidate));
        const server=async(command,...flags)=>(await runProcess(join(REPO_ROOT,'server/target/release/zforum-server'),[command,'--db',db,...flags],{timeoutSeconds:300})).stdout;
        const options={store,root,settings,get,server,progress:()=>{},clock:()=>new Date(clock()).toISOString(),modelRun:async options=>{
          ledger.reserveAttempt(candidate.id);save('analyzing');return modelRun(options);
        }};
        save('fetching');await runImport({...options,stage:'fetch',selectionFile:selection});
        automaticSpending(store.active(),root);
        save('analyzing');await runImport({...options,stage:'analyze',maxCalls:AUTOMATIC_POLICY.topicAttempts});
        const bundle=prepareImport(store,root);writeJsonAtomic(join(topicRoot,'prepared.json'),bundle);
        pending={run:bundle.source.state.id,cycle,slot};ledger.publishing(pending.run,cycle,slot);
      }catch(error){
        writeFileSync(join(topicRoot,'failure.log'),String(error.stack),{mode:0o600});
        ledger.defer(queued.id);status.topics_failed++;
        if(error instanceof AutomaticLimit){save('daily_limit');break;}
      }finally{store.close();slot++;}
      if(pending){save('publishing');await publishPending(pending);}
      if(ledger.counts().attempts>=AUTOMATIC_POLICY.maxAttempts)break;
    }
    save(ledger.counts().topics>=AUTOMATIC_POLICY.maxTopics||ledger.counts().attempts>=AUTOMATIC_POLICY.maxAttempts?'daily_limit':'complete');return status;
  }catch(error){save('failed');writeFileSync(join(directory,'failure-private.log'),String(error.stack),{mode:0o600});throw new Error('Automatic pull failed; private diagnostics retained');}
  finally{ledger.close();}
}

if(import.meta.main){
  process.umask(0o077);
  try {if(process.argv.length!==2)throw new Error('Automatic pull takes no arguments');console.log(JSON.stringify(await automaticPull()));}
  catch {console.log('{"format":1,"stage":"failed"}');process.exitCode=1;}
}
