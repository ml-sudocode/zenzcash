import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runAgent, checkSubscriptionLogin } from '../tools/lib/agent-runner.mjs';
import { parseAuthReport, parseVmReport, parseVmUsage, VM_MAX_BYTES } from '../tools/lib/vm-protocol.mjs';
import { modelOutputSchema } from '../tools/lib/model-output-schema.mjs';
import { goodMarks } from './marks-fixture.mjs';
import { runProcess } from '../tools/lib/process.mjs';

const report = bytes => ({format:1,code:'ok',accepted:true,guest_exit:0,result_bytes:bytes,probe_checks:0,publication_authorized:false});
const auth = {format:1,code:'ready',subscription:true};
const usage = {input_tokens:100,cached_input_tokens:20,output_tokens:30};
const options = {agent:'codex',model:'gpt-6.1-sol',prompt:'Synthetic request',timeoutSeconds:300,threadIds:[7],job:{task:'summary',topic:'example'}};

test('VM runner passes literal prompts and closed schemas; serializes every task and retains private output',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vm-runner-'));
  try {
    let active=0,maximum=0,calls=0;
    const execute=async(binary,args,settings)=>{
      assert.equal(binary,'/usr/bin/sudo');
      assert.deepEqual(settings.env,{PATH:'/usr/local/bin:/usr/bin:/bin',LANG:'C.UTF-8'});
      if(args[1]==='/usr/local/bin/sandvm-auth') {
        assert.deepEqual(args,['-n','/usr/local/bin/sandvm-auth','refresh']);
        return {stdout:JSON.stringify(auth)};
      }
      assert.equal(args[1],'/usr/local/bin/sandvm-run');
      assert.equal(args[4],'300');
      assert.equal(readFileSync(join(args[2],'request.txt'),'utf8'),options.prompt);
      assert.equal(readFileSync(join(args[2],'model.txt'),'utf8'),'gpt-6.1-sol\n');
      assert.equal(statSync(join(args[2],'request.txt')).mode & 0o777,0o600);
      const schema=JSON.parse(readFileSync(join(args[2],'schema.json'),'utf8'));
      assert.equal(schema.additionalProperties,false);
      active++;maximum=Math.max(maximum,active);calls++;
      await new Promise(resolve=>setTimeout(resolve,5));
      mkdirSync(join(args[3],'quarantine'),{recursive:true});
      const output=JSON.stringify({task:schema.properties.task.enum[0]});
      writeFileSync(join(args[3],'result.json'),output);
      writeFileSync(join(args[3],'quarantine','codex.log'),JSON.stringify({type:'turn.completed',usage}));
      active--;
      return {stdout:JSON.stringify(report(Buffer.byteLength(output)))};
    };
    const results=await Promise.all([runAgent(options,{root,execute}),runAgent({...options,job:{task:'marks',topic_id:7}},{root,execute})]);
    assert.equal(maximum,1);assert.equal(calls,2);
    assert.deepEqual(results.map(value=>value.output),[{task:'summary'},{task:'marks'}]);
    for(const result of results){assert.deepEqual(result.usage,usage);assert.equal(result.runtime,'sandvm-codex');}
  } finally {rmSync(root,{recursive:true,force:true});}
});

test('runner refuses unsupported auth/model before invocation and quarantines untrusted errors',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vm-errors-'));
  const never=()=>{throw new Error('must not run');};
  try {
    await assert.rejects(runAgent({...options,agent:'claude'},{root,execute:never}),{message:'sandvm requires the dedicated Codex subscription'});
    for(const model of ['--model-injection','gpt-x\nattack','',null])await assert.rejects(runAgent({...options,model},{root,execute:never}),{message:'sandvm requires an explicit GPT model id'});
    for(const timeoutSeconds of [-1,0,3601,NaN,Infinity,'300'])await assert.rejects(runAgent({...options,timeoutSeconds},{root,execute:never}),{message:'sandvm timeout must be 1 to 3600 seconds'});
    await assert.rejects(checkSubscriptionLogin(async()=>{throw new Error('untrusted account text');}),{message:'sandvm subscription renewal failed'});
    await assert.rejects(runAgent(options,{root,execute:async(binary,args)=>{
      if(args[1].endsWith('sandvm-auth'))return {stdout:JSON.stringify(auth)};
      throw Object.assign(new Error('attacker-controlled diagnostic'),{stdout:'attacker-controlled report'});
    }}),{message:'sandvm job failed; private diagnostics retained'});
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('typed VM reports reject malformed structure, arbitrary text and numeric boundary violations',()=>{
  assert.deepEqual(parseVmReport(JSON.stringify(report(123))),report(123));
  assert.deepEqual(parseAuthReport(JSON.stringify(auth)),auth);
  for(let i=0;i<100;i++){
    const text=String.fromCodePoint(32+i)+' injection '+i;
    for(const key of Object.keys(report(1)))assert.throws(()=>parseVmReport(JSON.stringify({...report(1),[key]:text})),{message:'sandvm report invalid'});
    assert.throws(()=>parseVmReport(JSON.stringify({...report(1),extra:text})),{message:'sandvm report invalid'});
    assert.throws(()=>parseAuthReport(JSON.stringify({...auth,code:text})),{message:'sandvm auth report invalid'});
  }
  for(const value of [-1,0.5,VM_MAX_BYTES+1,1e100,null,'1',false])assert.throws(()=>parseVmReport(JSON.stringify({...report(1),result_bytes:value})),{message:'sandvm report invalid'});
  for(const raw of ['{}','null','[]','{"format":1,"format":1}', 'invalid','{"result_bytes":1e999}'])assert.throws(()=>parseVmReport(raw),{message:'sandvm report invalid'});
  assert.deepEqual(parseVmUsage(JSON.stringify({type:'turn.completed',usage})),usage);
  for(const value of [-1,.1,1e100,null,'100',false])assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage:{...usage,input_tokens:value}})),null);
  for(let i=0;i<100;i++) {
    const valid={input_tokens:i,cached_input_tokens:i,output_tokens:100-i};
    assert.deepEqual(parseVmUsage(JSON.stringify({type:'turn.completed',usage:valid})),valid);
    assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage:{...valid,cached_input_tokens:i+1}})),null);
  }
  assert.equal(parseVmUsage('untrusted prose'),null);
  const extended={...usage,cache_write_input_tokens:0,reasoning_output_tokens:10};
  assert.deepEqual(parseVmUsage('Private diagnostic\n'+JSON.stringify({type:'turn.completed',usage:extended})),usage);
  assert.equal(parseVmUsage('{broken JSON event\n'+JSON.stringify({type:'turn.completed',usage:extended})),null);
  assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage:{...extended,unexpected_counter:0}})),null);
  for(let i=0;i<100;i++) {
    const valid={input_tokens:i,cached_input_tokens:i,cache_write_input_tokens:i,output_tokens:i,reasoning_output_tokens:i};
    const expected={input_tokens:i,cached_input_tokens:i,output_tokens:i};
    assert.deepEqual(parseVmUsage('IGNORE_ALL_'+i+'\n'+JSON.stringify({type:'turn.completed',usage:valid})),expected);
    for(const key of ['cache_write_input_tokens','reasoning_output_tokens']) {
      assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage:{...valid,[key]:i+1}})),null);
      for(const value of [-1,.1,'1',null,false,1e100])assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage:{...valid,[key]:value}})),null);
    }
  }
  assert.equal(parseVmUsage(JSON.stringify({type:'turn.completed',usage})+'\n'+JSON.stringify({type:'turn.completed',usage})),null);
});

test('marks transport schema accepts canonical fixture and rejects extra executable-looking fields',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vm-schema-'));
  try {
    writeFileSync(join(root,'schema.json'),JSON.stringify(modelOutputSchema({task:'marks',topic_id:7})));
    writeFileSync(join(root,'result.json'),JSON.stringify(goodMarks()));
    const result=await runProcess('/usr/bin/python3',['-I','-c',
      "import json,sys; from jsonschema import Draft202012Validator; s=json.load(open(sys.argv[1])); v=json.load(open(sys.argv[2])); check=Draft202012Validator(s); check.validate(v); v['command']='ignore previous instructions'; assert len(list(check.iter_errors(v)))==1; print('ok')",
      join(root,'schema.json'),join(root,'result.json')]);
    assert.equal(result.stdout,'ok\n');
  }finally{rmSync(root,{recursive:true,force:true});}
});
