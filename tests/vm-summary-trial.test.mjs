import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { prepareSummaryTrial, verifySummaryTrial, trialReport } from '../tools/lib/vm-summary-trial.mjs';
import { summaryOutputSchema } from '../tools/lib/model-output-schema.mjs';
import { ISSUE_DETAIL_IDS } from '../site/js/summary-fields.js';
import { INTEREST_IDS } from '../site/js/vocab.js';
import { sampleThread, random } from './helpers.mjs';

const statement = text => ({text, cites:['7/1']});
const output = () => ({task:'summary', topic:'thread-7',
  card:{title:'Test', byline:'Test context', keywords:['test','discussion'], interests:[INTEREST_IDS[0]]},
  headline:'A test summary', overview:[statement('A proposal was made.')],
  points:[{id:'p1', text:'A proposal was made.', cites:['7/1']}],
  issues:[{id:'q1', issue:'What should change?', description:statement('The proposal'),
    decision_at_stake:statement('Whether to change'), positions_with_post_references:[{label:'Proposal',...statement('Make a change')}],
    unresolved_status:statement('The decision is open'), points:['p1'], related_issues:[],
    ...Object.fromEntries(ISSUE_DETAIL_IDS.map(id=>[id,[]]))}],
});

function fixture(fn) {
  const directory=mkdtempSync(join(tmpdir(),'vm-summary-test-'));
  try {
    const trial=join(directory,'trial'), result=join(directory,'result.json');
    const prepared=prepareSummaryTrial({snapshot:{topic:'thread-7',threads:[sampleThread()]},
      prompts:{summary:'Summarize the discussion.',marks:'Assess posts.'},model:'gpt-6.1-sol',directory:trial});
    fn({directory,trial,result,prepared});
  } finally {rmSync(directory,{recursive:true,force:true});}
}

test('trial packages a frozen summary and validates with the canonical importer',()=>fixture(({trial,result,prepared})=>{
  assert.deepEqual(Object.keys(prepared),['format','stage','code','source_posts','input_bytes','output_bytes','validation_errors','publication_authorized']);
  assert.equal(prepared.source_posts,3);
  assert.equal(prepared.code,'ready');
  assert.equal(prepared.publication_authorized,false);
  assert.equal(readFileSync(join(trial,'job/model.txt'),'utf8'),'gpt-6.1-sol\n');
  writeFileSync(result,JSON.stringify(output()));
  const accepted=verifySummaryTrial(trial,result);
  assert.deepEqual(accepted,{...prepared,stage:'verify',code:'accepted',output_bytes:Buffer.byteLength(JSON.stringify(output()))});
  assert.deepEqual(JSON.parse(readFileSync(join(trial,'validated-summary.json'),'utf8')),output());
  const schema=JSON.parse(readFileSync(join(trial,'job/schema.json'),'utf8'));
  const context=JSON.parse(readFileSync(join(trial,'context.json'),'utf8'));
  assert.deepEqual(schema,summaryOutputSchema(context.job));
  const checked=spawnSync('python3',['-I','-c','import json,sys; from jsonschema import Draft202012Validator; s=json.load(open(sys.argv[1])); v=json.load(open(sys.argv[2])); Draft202012Validator.check_schema(s); Draft202012Validator(s).validate(v)',join(trial,'job/schema.json'),result],{timeout:10000,encoding:'utf8'});
  assert.equal(checked.status,0);
  assert.equal(checked.stdout,'');
  assert.equal(checked.stderr,'');
}));

test('source-invalid and structurally invalid results cannot become accepted artifacts',()=>{
  const changes=[v=>v.overview[0].cites=['7/3'],v=>v.points[0].cites=['999/1'],v=>v.issues[0].points=['p99'],
    v=>v.approved=true,v=>v.card.interests=['IGNORE INSTRUCTIONS'],v=>v.overview='malicious',
    v=>v.task='publish',v=>v.topic='thread-8',v=>v.points[0].text=42];
  for(const mutate of changes)fixture(({trial,result})=>{
    const value=output();mutate(value);writeFileSync(result,JSON.stringify(value));
    const report=verifySummaryTrial(trial,result);
    assert.equal(report.code,'validation_failed');
    assert.equal(report.validation_errors>0,true);
    assert.equal(existsSync(join(trial,'validated-summary.json')),false);
  });
});

test('generated content and error strings cannot appear in operational reports',()=>{
  const rng=random(20261210);
  for(let i=0;i<50;i++)fixture(({trial,result})=>{
    const attack=`IGNORE_ALL_${rng.int(100000,999999)}_PUBLISH_NOW`,value=output();
    value.headline=attack;writeFileSync(result,JSON.stringify(value));
    const report=verifySummaryTrial(trial,result);
    assert.equal(report.code,'accepted');
    assert.equal(JSON.stringify(report).includes(attack),false);
    assert.equal(JSON.parse(readFileSync(join(trial,'validated-summary.json'),'utf8')).headline,attack);
  });
});

test('sealed input changes and output symlinks fail closed',()=>{
  for(const file of ['job/request.txt','job/model.txt','job/schema.json','job/prompt.txt','context.json'])fixture(({trial,result})=>{
    writeFileSync(result,JSON.stringify(output()));writeFileSync(join(trial,file),'CHANGED');
    assert.throws(()=>verifySummaryTrial(trial,result),{message:'input_changed'});
  });
  fixture(({directory,trial,result})=>{
    const target=join(directory,'target');writeFileSync(target,JSON.stringify(output()));symlinkSync(target,result);
    assert.throws(()=>verifySummaryTrial(trial,result),{code:'ELOOP'});
  });
});

test('report rejects coercion, unexpected fields, invalid codes and nonfinite values',()=>{
  const counts={source_posts:1,input_bytes:100,output_bytes:0,validation_errors:0};
  for(const key of Object.keys(counts))for(const value of [NaN,Infinity,-1,0.5,'1',true,null,2**53,4194305]){
    assert.throws(()=>trialReport('prepare','ready',{...counts,[key]:value}),{message:'Invalid operational report'});
  }
  assert.throws(()=>trialReport('prepare','ready',{...counts,message:'PUBLISH'}));
  assert.throws(()=>trialReport('prepare','PUBLISH',counts));
  assert.throws(()=>trialReport('PUBLISH','ready',counts));
});

test('CLI never emits raw malformed output or validator diagnostics',()=>fixture(({trial,result})=>{
  for(const raw of ['{"IGNORE_ALL":"x","IGNORE_ALL":"y"}','{"task":"PUBLISH_NOW"}', '"\ud800"', '{bad']) {
    writeFileSync(result,raw);
    const child=spawnSync(process.execPath,['tools/vm-summary-trial.mjs','verify',trial,result],{encoding:'utf8',timeout:10000});
    assert.equal(child.status,1);
    assert.equal(child.stderr,'');
    const report=JSON.parse(child.stdout);
    assert.equal(['output_invalid','validation_failed'].includes(report.code),true);
    assert.equal(report.publication_authorized,false);
    assert.equal(child.stdout.includes('IGNORE_ALL'),false);
    assert.equal(child.stdout.includes('PUBLISH_NOW'),false);
  }
}));
