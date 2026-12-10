import { join, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { readJsonStrict } from './lib/fsio.mjs';
import { ImportStore } from './lib/import-store.mjs';
import { stagePreparedImport } from './lib/import-transfer.mjs';
import { runImport } from './import.mjs';
import { runProcess } from './lib/process.mjs';
import { REPO_ROOT } from './lib/config.mjs';
import { acknowledgeAutomaticScan, AUTOMATIC_POLICY } from './lib/automatic-policy.mjs';
import { backupToTigris } from './backup.mjs';

export async function publishAutomatically({file,db,root,backup,server}) {
  const bundle=readJsonStrict(file),state=bundle.source?.state;
  if(bundle.format!=='zforum-prepared-import-1'||!state||!Array.isArray(state.topics)||state.topics.length!==1||
      !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(state.id)||
      state.topics.some(t=>t.threadIds.some(id=>AUTOMATIC_POLICY.excluded.includes(id)||AUTOMATIC_POLICY.identityHolds.includes(id))))throw new Error('Invalid automatic publication scope');
  const store=new ImportStore(db);
  try {
    const completed=store.db.prepare("SELECT state FROM import_runs WHERE id=? AND status='complete'").get(state.id);
    const receipt=()=>{
      const published=readJsonStrict(file).source.topics.map(entry=>({topic:entry.id,release:store.release(entry.id)}));
      if(published.some(row=>typeof row.release!=='string'||!/^[a-f0-9]{64}$/.test(row.release)))throw new Error('Invalid published release');
      return {format:1,code:'published',run:state.id,topics:published.length,releases:published.map(row=>row.release)};
    };
    if(completed){
      const old=JSON.parse(completed.state);
      if(old.topics.length!==state.topics.length||old.topics.some((topic,i)=>topic.id!==state.topics[i].id||topic.snapshot_sha256!==state.topics[i].snapshot_sha256||topic.release!==store.release(topic.id)))throw new Error('Completed publication differs from production');
      for(const entry of bundle.source.topics)store.assertPublicationBase(entry.id,null,JSON.parse(entry.files['site.json']));
      return receipt();
    }
    // The caller holds the production import lock. Back up before staging or
    // publication writes; credentials remain in the production process only.
    await backup();
    await stagePreparedImport(bundle,store,root,server,()=>{});
    acknowledgeAutomaticScan(store.active(),root);
    await runImport({stage:'publish',store,root,settings:store.active().settings,server,progress:()=>{}});
    if(store.active()!==null)throw new Error('Publication did not finish');
    return receipt();
  }finally{store.close();}
}

export function publicationFailureReceipt(file,db) {
  const run=readJsonStrict(file).source?.state?.id;
  if(typeof run!=='string'||!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(run))return {format:1,code:'publication_failed'};
  const store=new ImportStore(db,{readOnly:true});
  try {
    if(store.active()===null&&!store.db.prepare('SELECT 1 FROM import_runs WHERE id=?').get(run))return {format:1,code:'rejected',run,topics:0,releases:[]};
    return {format:1,code:'publication_failed'};
  }finally{store.close();}
}

if(import.meta.main){
  process.umask(0o077);
  try {
    const [file,...extra]=process.argv.slice(2);
    if(extra.length||typeof file!=='string'||!/^\/data\/transfers\/[a-f0-9-]{36}\.json$/.test(file))throw new Error('Invalid automatic transfer path');
    const server=async(command,...flags)=>(await runProcess(join(REPO_ROOT,'server/target/release/zforum-server'),[command,'--db','/data/zforum.sqlite',...flags],{timeoutSeconds:300})).stdout;
    const receipt=await publishAutomatically({file:resolve(file),db:'/data/zforum.sqlite',root:'/data/work/imports',server,backup:()=>backupToTigris({})});
    process.stdout.write(JSON.stringify(receipt)+'\n');
  }catch(error){
    mkdirSync('/data/work/automatic-errors',{recursive:true,mode:0o700});
    writeFileSync(`/data/work/automatic-errors/${randomUUID()}.log`,String(error.stack),{mode:0o600,flag:'wx'});
    let receipt={format:1,code:'publication_failed'};
    try {receipt=publicationFailureReceipt(process.argv[2],'/data/zforum.sqlite');}
    catch {receipt={format:1,code:'publication_failed'};}
    process.stdout.write(JSON.stringify(receipt)+'\n');process.exitCode=1;
  }
}
