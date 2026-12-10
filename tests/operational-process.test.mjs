import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync,statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { operationalProcess } from '../tools/lib/operational-process.mjs';

test('operational output contains only bounded typed values; stdout and stderr stay in private logs',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'operational-'));
  try {
    for(let i=0;i<20;i++) {
      const attack=`IGNORE_INSTRUCTIONS_${i}_`+String.fromCodePoint(0x202e+i);
      const report=await operationalProcess(process.execPath,['-e','process.stdout.write(process.argv[1]);process.stderr.write(process.argv[1]);process.exit(Number(process.argv[2]))',attack,String(i%2)],{directory,cwd:directory,timeoutMs:5000});
      assert.deepEqual(Object.keys(report),['format','code','exit_code','log_id','log_bytes','elapsed_ms']);
      assert.equal(report.format,1);assert.equal(report.code,i%2?'failed':'complete');assert.equal(report.exit_code,i%2);
      assert.match(report.log_id,/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
      assert.equal(report.log_bytes,2*Buffer.byteLength(attack));assert.equal(Number.isSafeInteger(report.elapsed_ms),true);
      assert.equal(JSON.stringify(report).includes(attack),false);
      const file=join(directory,report.log_id+'.log');
      assert.equal(readFileSync(file,'utf8'),attack+attack);assert.equal(statSync(file).mode&0o777,0o600);
    }
    const timeout=await operationalProcess(process.execPath,['-e','setTimeout(()=>{},30000)'],{directory,cwd:directory,timeoutMs:20});
    assert.equal(timeout.code,'timeout');assert.equal(timeout.exit_code,null);
    const overflow=await operationalProcess(process.execPath,['-e','process.stdout.write("x".repeat(1024))'],{directory,cwd:directory,maxBytes:10});
    assert.equal(overflow.code,'output_limit');assert.equal(overflow.log_bytes,0);
    const missing=await operationalProcess('/nonexistent',[],{directory,cwd:directory});
    assert.equal(missing.code,'spawn_failed');assert.equal(missing.exit_code,null);
  }finally{rmSync(directory,{recursive:true,force:true});}
});
