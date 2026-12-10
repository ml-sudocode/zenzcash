import { join } from 'node:path';
import { chmodSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { runProcess } from './process.mjs';
import { sha256File, writeJsonAtomic, readJsonStrict } from './fsio.mjs';
import { assertProcessingTopics, PROCESSING_POLICY_FILE, loadProcessingPolicy } from './processing-policy.mjs';
import { inspectDatabase } from './database-backup.mjs';
import { parseStrictJson } from './strict-json.mjs';

const FLY='/home/sandsharks/.fly/bin/fly';
const app=['--app','zencash'];
export const remoteCommand=async(command,timeoutSeconds=1800)=>(await runProcess(FLY,['ssh','console',...app,'--quiet','-C',command],{timeoutSeconds,maxStdout:4096})).stdout;

export async function verifyRemoteProcessingPolicy(command=remoteCommand) {
  loadProcessingPolicy();
  const expected=await sha256File(PROCESSING_POLICY_FILE);
  const result=await command('sha256sum /app/tools/processing-policy.json',60);
  if(result.trim()!==`${expected}  /app/tools/processing-policy.json`)throw new Error('Host and production processing policies differ; synchronize policy before pulling or publishing');
}

export async function automaticBackup(directory) {
  await verifyRemoteProcessingPolicy();
  mkdirSync(directory,{recursive:true,mode:0o700});
  const id=randomUUID(),remote=`/data/transfers/${id}.sqlite`,local=join(directory,'baseline.sqlite');
  await remoteCommand(`/app/server/target/release/zforum-server backup --db /data/zforum.sqlite --to ${remote}`,300);
  const checksum=await remoteCommand(`sha256sum ${remote}`,60);
  const match=new RegExp(`^([a-f0-9]{64})  ${remote.replaceAll('.','\\.')}\\s*$`).exec(checksum);
  if(!match)throw new Error('Invalid remote backup checksum');
  await runProcess(FLY,['ssh','sftp','get',...app,remote,local],{timeoutSeconds:900,maxStdout:4096});chmodSync(local,0o600);
  if(await sha256File(local)!==match[1])throw new Error('Downloaded backup checksum differs');
  const info=inspectDatabase(local);writeJsonAtomic(join(directory,'backup.json'),{format:1,sha256:match[1],...info});
  await remoteCommand(`rm -- ${remote}`,60);
  return local;
}

export function parsePublicationReceipt(raw,run) {
  if(typeof raw!=='string'||Buffer.byteLength(raw)>4096)throw new Error('Invalid automatic publication receipt');
  let value;try{value=parseStrictJson(raw,'Publication receipt');}catch{throw new Error('Invalid automatic publication receipt');}
  if(!value||Object.keys(value).sort().join(',')!=='code,format,releases,run,topics'||value.format!==1||!['published','rejected'].includes(value.code)||value.run!==run||
      value.topics!==(value.code==='published'?1:0)||!Array.isArray(value.releases)||value.releases.length!==value.topics||value.releases.some(v=>typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v)))throw new Error('Invalid automatic publication receipt');
  return value;
}

export async function automaticPublish(file,run) {
  assertProcessingTopics(readJsonStrict(file).source.state.topics);
  await verifyRemoteProcessingPolicy();
  if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(run))throw new Error('Invalid publication run');
  const remote=`/data/transfers/${run}.json`;
  // SFTP refuses overwrites, so upload a fresh filename then rename atomically.
  const temporary=`/data/transfers/${randomUUID()}.json`;
  await runProcess(FLY,['ssh','sftp','put',...app,file,temporary],{timeoutSeconds:900,maxStdout:4096});
  await remoteCommand(`mv -- ${temporary} ${remote}`,60);
  await remoteCommand(`chown zforum:zforum ${remote}`,60);
  await remoteCommand(`chmod 600 ${remote}`,60);
  let raw;
  try {raw=await remoteCommand(`flock -w 60 /data/work/import.lock setpriv --reuid=zforum --regid=zforum --init-groups node /app/tools/automatic-publish.mjs ${remote}`);}
  catch(error){raw=error.stdout;}
  return parsePublicationReceipt(raw,run);
}
