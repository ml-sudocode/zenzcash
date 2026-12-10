import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { corpusSnapshot } from './corpus-fixture.mjs';
import { analyzeCandidate, frozenJobs, validateCandidate } from '../tools/lib/refresh-analysis.mjs';
import { runAgent } from '../tools/lib/agent-runner.mjs';
import { runProcess } from '../tools/lib/process.mjs';
import { RESULTS_DIR, PROMPTS_DIR, REPO_ROOT } from '../tools/lib/config.mjs';

test('complete candidate uses the VM adapter for summaries and marks and resumes without model calls',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vm-candidate-'));
  try {
    const snapshot=corpusSnapshot();
    const prompts={marks:readFileSync(join(PROMPTS_DIR,'marks.md'),'utf8')+'\n'+readFileSync(join(REPO_ROOT,'site/js/rubric.js'),'utf8'),summary:readFileSync(join(PROMPTS_DIR,'summary.md'),'utf8')};
    let calls=0;
    const run=options=>runAgent(options,{root:join(root,'jobs'),execute:async(binary,args)=>{
      assert.equal(binary,'/usr/bin/sudo');
      if(args[1].endsWith('sandvm-auth'))return {stdout:'{"format":1,"code":"ready","subscription":true}'};
      calls++;
      const value=JSON.parse(readFileSync(join(RESULTS_DIR,options.job.task,options.job.name+'.json'),'utf8')).output;
      const raw=JSON.stringify(value);
      mkdirSync(join(args[3],'quarantine'),{recursive:true});
      writeFileSync(join(args[3],'result.json'),raw);
      const checked=await runProcess('/usr/bin/python3',['-I','-c',
        "import json,sys; from jsonschema import Draft202012Validator; Draft202012Validator(json.load(open(sys.argv[1]))).validate(json.load(open(sys.argv[2])))",
        join(args[2],'schema.json'),join(args[3],'result.json')]);
      assert.equal(checked.stdout,'');
      writeFileSync(join(args[3],'quarantine','codex.log'),'\n'+JSON.stringify({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:0,output_tokens:10}})+'\n');
      return {stdout:JSON.stringify({format:1,code:'ok',accepted:true,guest_exit:0,result_bytes:Buffer.byteLength(raw),probe_checks:0,publication_authorized:false})};
    }});
    const options={directory:join(root,'candidate'),snapshot,prompts,agent:'codex',model:'gpt-6.1-sol',maxJobs:100,timeoutSeconds:300,budget:0,run,concurrency:3};
    await analyzeCandidate(options);
    assert.equal(calls,frozenJobs(snapshot,prompts).length);
    const checked=validateCandidate(options.directory,snapshot,prompts);
    assert.equal(checked.manifest.status,'validated');
    assert.equal(checked.data.topic.threads[0].posts.find(post=>!post.hidden).analysis_run.runtime,'sandvm-codex');
    await analyzeCandidate({...options,run:()=>{throw new Error('completed candidate must reuse artifacts');}});
  }finally{rmSync(root,{recursive:true,force:true});}
});
