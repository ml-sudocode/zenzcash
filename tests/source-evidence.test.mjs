import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EVIDENCE_POLICY,passages,resolveEvidence } from '../tools/lib/source-evidence.mjs';
import { frozenJobs,analyzeCandidate,validateCandidate } from '../tools/lib/refresh-analysis.mjs';
import { structuredPrompt } from '../tools/lib/model-input.mjs';
import { modelOutputSchema } from '../tools/lib/model-output-schema.mjs';
import { runAgent } from '../tools/lib/agent-runner.mjs';
import { readJsonStrict,writeJsonAtomic } from '../tools/lib/fsio.mjs';
import { validateMarks } from '../tools/lib/validate-marks.mjs';
import { sampleThread,random } from './helpers.mjs';
import { goodReferenceMarks as transport } from './marks-fixture.mjs';
import { ISSUE_DETAIL_IDS } from '../site/js/summary-fields.js';

const prompts={summary:'summary',marks:'marks'};
const snapshot=()=>({topic:'test',snapshotAt:'2026-11-01T23:00:00Z',threads:[sampleThread()],
  accounts:Object.fromEntries(['alice','bob','carol'].map(n=>[n,{created_at:'2020-01-01T00:00:00Z',status:'ok'}])),
  analysisPolicy:'reply-reuse-v1',analysisBaseline:null,importRun:'evidence-test',batchRepairPolicy:'invalid-posts-v1',evidencePolicy:EVIDENCE_POLICY});
const itemFor=source=>frozenJobs(source,prompts).find(i=>i.job.task==='marks');
const request=prompt=>JSON.parse(prompt.split('\n').find(line=>line.startsWith('{"job":')));
const summary=()=>{
  const s={text:'The opening post proposes ending funding.',cites:['7/1']};
  return {task:'summary',topic:'test',card:{title:'Funding',byline:'A funding discussion',keywords:['funding','grants'],interests:['grants']},headline:'A funding proposal',overview:[s],points:[{id:'p1',...s}],issues:[{id:'q1',issue:'Should funding end?',description:s,decision_at_stake:s,positions_with_post_references:[{label:'Opening proposal',...s}],unresolved_status:s,points:['p1'],related_issues:[],...Object.fromEntries(ISSUE_DETAIL_IDS.map(id=>[id,[]]))}]};
};
const result=output=>({output,runtime:'fixture',elapsed_ms:1,reported_model:null,cost_usd:null,usage:{input_tokens:100,output_tokens:20}});

test('passage splitting preserves generated Unicode byte-for-byte and bounds each piece',()=>{
  const rng=random(719),alphabet=['a',' ','. ','!\n','\r\n','é','e\u0301','💡','\u0000','\u0019','\u202e','\\u0000','中'];
  for(let n=0;n<350;n++){
    const text=Array.from({length:rng.int(0,2500)},()=>rng.pick(alphabet)).join(''),parts=passages(text);
    assert.equal(parts.join(''),text);assert.deepEqual(passages(text),parts);
    for(const part of parts){assert.ok(part.length>0&&part.length<=600);assert.equal(part.isWellFormed(),true);}
  }
  assert.deepEqual(passages('One. Two!\nThree'),['One. ','Two!\n','Three']);
});

test('all evidence fields resolve to authored source; quotes and hidden posts have no passage IDs',()=>{
  const source=snapshot(),item=itemFor(source),raw=transport(item),output=resolveEvidence(raw,item);
  assert.deepEqual(validateMarks(output,item.job,source.threads[0]),[]);
  assert.equal(output.posts[0].claims[0].exact_span,'ZCG should end. ');
  assert.equal(output.posts[1].rewrite_changes[0].source_span,'You are clearly paid to say that. ZCG funded 400 grants.');
  assert.deepEqual(raw.posts[0].claims[0].exact_span,{first:1,last:1});
  const quote=item.source.threads[0].posts[1].segments.find(s=>s.type==='quote');assert.equal(Object.hasOwn(quote,'passages'),false);
  assert.equal(item.source.threads[0].posts.some(p=>p.id==='7/3'),false);
  const legacy={...source};delete legacy.evidencePolicy;
  assert.notEqual(item.input,itemFor(legacy).input);assert.equal(itemFor(legacy).job.evidencePolicy,undefined);
  assert.equal(resolveEvidence(raw,itemFor(legacy)),raw);
  assert.throws(()=>frozenJobs({...source,evidencePolicy:'unknown'},prompts),{message:'Unknown evidence policy unknown'});
  assert.deepEqual(modelOutputSchema(item.job).properties.posts.items.properties.claims.items.properties.exact_span,
    {type:'object',properties:{first:{type:'integer',minimum:1},last:{type:'integer',minimum:1}},required:['first','last'],additionalProperties:false});
});

test('reference failures reject only their post, including coercion, invented IDs, strings and crossing quote boundaries',()=>{
  const source=snapshot(),item=itemFor(source);
  for(const bad of ['ZCG should end.',null,[],{},true,{first:1,last:1,extra:true},...[-1,0,.5,NaN,Infinity,'1',true,null,{},[],99999].flatMap(n=>[{first:n,last:1},{first:1,last:n}]),{first:2,last:1}]){
    const raw=transport(item);raw.posts[0].claims[0].exact_span=bad;
    const output=resolveEvidence(raw,item);
    assert.deepEqual(output.posts[0],{post_number:1,invalid_evidence_reference:true});
    assert.deepEqual(output.posts.slice(1),resolveEvidence(transport(item),item).posts.slice(1));
    assert.ok(validateMarks(output,item.job,source.threads[0]).length>0);
  }
  const crossed=structuredClone(item);crossed.source.threads[0].posts[0].segments=[{type:'text',passages:[{id:1,text:'A'}]},{type:'quote',text:'not authored'},{type:'text',passages:[{id:2,text:'B'}]}];
  const raw=transport(item);raw.posts[0].claims[0].exact_span={first:1,last:2};
  assert.equal(resolveEvidence(raw,crossed).posts[0].invalid_evidence_reference,true);
});

test('every contiguous same-segment range copies the exact original; oversized ranges are rejected',()=>{
  const item=itemFor(snapshot());
  const parts=Array.from({length:20},(_,n)=>({id:n+1,text:`${n} 💡 `+'a'.repeat(500)}));
  item.source.threads[0].posts[0].segments=[{type:'text',passages:parts}];
  for(let first=1;first<=20;first++)for(let last=first;last<=20;last++){
    const output=resolveEvidence({posts:[{post_number:1,claims:[{exact_span:{first,last}}]}]},item);
    const text=parts.slice(first-1,last).map(p=>p.text).join('');
    assert.deepEqual(output.posts[0],text.length<=8000?{post_number:1,claims:[{exact_span:text}]}:{post_number:1,invalid_evidence_reference:true});
  }
});

test('Unicode is preserved through structured request, UTF-8 VM result parsing and evidence resolution',async t=>{
  const root=mkdtempSync(join(tmpdir(),'evidence-vm-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const source=snapshot(),unicode=' é e\u0301 💡 \u0000 \u0019 \u202e \\u0000';
  source.threads[0].posts[0].segments[0].text=unicode+source.threads[0].posts[0].segments[0].text;
  const item=itemFor(source),raw=transport(itemFor(snapshot()));raw.posts[0].claims[0].exact_span={first:1,last:1};
  const prompt=structuredPrompt(item);
  assert.equal(request(prompt).source.threads[0].posts[0].segments[0].passages[0].text,unicode+'ZCG should end. ');
  const vm=await runAgent({agent:'codex',model:'gpt-6.1-sol',prompt,timeoutSeconds:30,threadIds:[7],job:item.job},{root,execute:async(binary,args)=>{
    if(args[1]==='/usr/local/bin/sandvm-auth')return {stdout:JSON.stringify({format:1,code:'ready',subscription:true})};
    assert.equal(readFileSync(join(args[2],'request.txt'),'utf8'),prompt);
    mkdirSync(join(args[3],'quarantine'),{recursive:true});const bytes=Buffer.from(JSON.stringify(raw));
    writeFileSync(join(args[3],'result.json'),bytes);writeFileSync(join(args[3],'quarantine','codex.log'),JSON.stringify({type:'turn.completed',usage:{input_tokens:1,cached_input_tokens:0,output_tokens:1}}));
    return {stdout:JSON.stringify({format:1,code:'ok',accepted:true,guest_exit:0,result_bytes:bytes.length,probe_checks:0,publication_authorized:false})};
  }});
  assert.deepEqual(vm.output,raw);assert.equal(resolveEvidence(vm.output,item).posts[0].claims[0].exact_span,unicode+'ZCG should end. ');
});

for(const repair of [true,false])test(`evidence candidates retain provenance across retries, resume and cache (repair=${repair})`,async t=>{
  const root=mkdtempSync(join(tmpdir(),'evidence-candidate-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const source=snapshot();if(!repair)delete source.batchRepairPolicy;
  const item=itemFor(source),requested=[];let calls=0;
  const options={directory:join(root,'candidate'),cacheDirectory:join(root,'cache'),snapshot:source,prompts,agent:'codex',model:'fixture',maxJobs:2,timeoutSeconds:5,run:async({prompt})=>{
    const payload=request(prompt);if(payload.job.task==='summary')return result(summary());
    requested.push(payload.job.expected);const raw=transport({...item,job:payload.job});
    if(calls++===0)raw.posts.find(p=>p.post_number===2).claims[0].exact_span={first:999,last:999};
    return result(raw);
  }};
  await assert.rejects(analyzeCandidate(options),{message:'job limit 2 reached; resume this candidate to continue'});
  await analyzeCandidate({...options,maxJobs:1});
  assert.deepEqual(requested,[[1,2,4],repair?[2]:[1,2,4]]);
  const built=validateCandidate(options.directory,source,prompts).data;
  assert.equal(built.topic.threads[0].posts[0].analysis.claims[0].exact_span,'ZCG should end. ');
  const record=readJsonStrict(join(options.directory,item.job.name+'.json'));
  const noCalls=()=>assert.fail('Unexpected model call');
  await analyzeCandidate({...options,directory:join(root,'cached'),run:noCalls});
  validateCandidate(join(root,'cached'),source,prompts);
  if(repair){rmSync(join(options.directory,item.job.name+'.json'));await analyzeCandidate({...options,run:noCalls,cacheDirectory:null});}
  const bad=structuredClone(record);
  const proof=repair?bad.repair.attempts[0].evidence:bad.evidence;
  proof.raw_output.posts[0].claims[0].exact_span={first:2,last:2};
  writeJsonAtomic(join(options.directory,item.job.name+'.json'),bad);
  assert.throws(()=>validateCandidate(options.directory,source,prompts),repair?{message:item.job.name+': evidence output hash mismatch'}:{message:item.job.name+': evidence differs from frozen source selection'});
});
