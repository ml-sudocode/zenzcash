import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

// Raw source, previews and errors go to a private human-readable log. The outer
// process emits only this closed protocol, including when a child crashes.
export async function operationalProcess(binary,args,{directory,cwd,timeoutMs=12*60*60*1000,maxBytes=64*1024*1024}) {
  if (!Number.isSafeInteger(timeoutMs)||timeoutMs<1||!Number.isSafeInteger(maxBytes)||maxBytes<1) throw new Error('Invalid operational process limits');
  const logId=randomUUID();
  mkdirSync(directory,{recursive:true,mode:0o700});
  const file=openSync(join(directory,`${logId}.log`),'wx',0o600);
  const started=performance.now();
  let bytes=0,code='complete';
  try {
    const exitCode=await new Promise(resolve=>{
      const child=spawn(binary,args,{cwd,stdio:['ignore','pipe','pipe']});
      let killTimer=null;
      const stop=reason=>{
        code=reason;child.kill('SIGTERM');
        if(killTimer===null)killTimer=setTimeout(()=>child.kill('SIGKILL'),5000);
      };
      const timer=setTimeout(()=>stop('timeout'),timeoutMs);
      const record=chunk=>{
        if(code==='io_error'||code==='output_limit')return;
        if(bytes+chunk.length>maxBytes){stop('output_limit');return;}
        try {writeSync(file,chunk);bytes+=chunk.length;}
        catch {stop('io_error');}
      };
      child.stdout.on('data',record);child.stderr.on('data',record);
      child.once('error',()=>{code='spawn_failed';});
      child.once('close',status=>{
        clearTimeout(timer);clearTimeout(killTimer);
        if(code==='complete'&&status!==0)code='failed';
        resolve(Number.isSafeInteger(status)&&status>=0&&status<=255?status:null);
      });
    });
    return {format:1,code,exit_code:exitCode,log_id:logId,log_bytes:bytes,elapsed_ms:Math.round(performance.now()-started)};
  }finally{closeSync(file);}
}
