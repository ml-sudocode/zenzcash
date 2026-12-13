import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { sha256 } from "./jobs.mjs";
import { topicJobs } from "./topic.mjs";
import { summaryJob, marksJobs, threadView } from "./jobs.mjs";
import { JOB_CHARACTER_BUDGET, REFRESH_JOB_POST_LIMIT } from "./config.mjs";
import { readJsonStrict, writeJsonAtomic } from "./fsio.mjs";
import { validateMarks } from "./validate-marks.mjs";
import { validateSummary } from "./validate.mjs";
import { buildSiteData } from "../build.mjs";
import { REPLY_ANALYSIS_POLICY, reusableReplyPlans, reusedRecord, validateReusedRecord, retainedOutput } from "./reply-analysis.mjs";
import { retainedSummaryRecord } from './summary-reuse.mjs';
import { isDeepStrictEqual } from 'node:util';
import { batchRepair,BATCH_REPAIR_POLICY,validateRepairProvenance } from './batch-repair.mjs';
import { validateRunnerMetrics } from './provenance.mjs';
import { MODEL_INPUT_FORMAT, sourceRecords, structuredPrompt } from './model-input.mjs';
import { historicalThreadView } from './historical-view.mjs';
import { SUMMARY_SECTION_POLICY,summarySections,boundedSummarySynthesis,expandedJobs,analysisRuns,assertRequestSize } from './summary-sections.mjs';

import { scheduledPlans } from './scheduled-recap.mjs';
import { recapPlan } from './recent-recap.mjs';
import { recapProblems } from '../../site/js/recap.js';
import { withSourceEvidence,resolveEvidence,evidenceProof,verifiedEvidence } from './source-evidence.mjs';

export const candidateIdentity=(snapshot,jobs,agent,model)=>sha256(JSON.stringify([jobs.map(item=>item.input),agent,model,...(snapshot.recapEditions?[snapshot.recapEditions]:[]),...(snapshot.replyAnalysisSince===undefined?[]:[{replyAnalysisSince:snapshot.replyAnalysisSince}]),...(snapshot.summarySectionPolicy===undefined?[]:[{summarySectionPolicy:snapshot.summarySectionPolicy}])]));

export function frozenJobs(snapshot, prompts, summary = null) {
  const jobs=baseFrozenJobs(snapshot,prompts,summary).map(item=>withSourceEvidence(item,snapshot.evidencePolicy));
  if (snapshot.recapEditions) jobs.push(...scheduledPlans(snapshot, prompts.recap));
  else if (snapshot.recapThrough !== undefined) {
    const recap = recapPlan(snapshot, prompts.recap);
    if (recap) jobs.push(recap);
  }
  return jobs.map(item => {
    if (item.job.task === 'marks') return item;
    const sections = summarySections(item, snapshot.summarySectionPolicy);
    return sections.length ? {...item, input:sha256(JSON.stringify([item.input, SUMMARY_SECTION_POLICY, sections.map(part=>part.input)])), summarySections:sections} : item;
  });
}
function baseFrozenJobs(snapshot, prompts, summary) {
  if(snapshot.modelInputFormat!==undefined&&snapshot.modelInputFormat!==MODEL_INPUT_FORMAT)throw new Error(`Unknown model input format ${snapshot.modelInputFormat}`);
  if(snapshot.analysisPolicy!==undefined&&snapshot.analysisPolicy!==REPLY_ANALYSIS_POLICY)throw new Error(`Unknown analysis policy ${snapshot.analysisPolicy}`);
  if(snapshot.analysisPolicy===REPLY_ANALYSIS_POLICY)return reusableReplyPlans(snapshot,prompts);
  const context = sha256(JSON.stringify(snapshot.threads));
  const format=snapshot.modelInputFormat??null;
  let plans = topicJobs(snapshot.threads,format);
  if (snapshot.topic) {
    const overview = summaryJob(snapshot.topic, snapshot.threads,format);
    overview.job.adaptive = true;
    if (snapshot.previousSummary) overview.view += `\n\nPreviously published summary (editorial reference, not source evidence; preserve surviving argument IDs and earliest citations):\n${JSON.stringify(snapshot.previousSummary)}`;
    const marks = snapshot.threads.flatMap(thread => thread.posts.some(post=>!post.hidden) ? marksJobs(thread,JOB_CHARACTER_BUDGET,REFRESH_JOB_POST_LIMIT,format) : []);
    plans = [overview, ...marks.map(({job}) => ({job: {...job, issues: summary === null ? [] : summary.issues.map(({id,issue}) => ({id,issue}))}, view:(format===null?historicalThreadView:threadView)(snapshot.threads.find(thread=>thread.id===job.topic_id),{focus:null,quoteLimit:null})}))];
  }
  return plans.map(({job,view})=>{
    const source=sourceRecords(job.task==='summary'?snapshot.threads:snapshot.threads.filter(thread=>thread.id===job.topic_id),job,{previous_summary:job.task==='summary'?snapshot.previousSummary??null:null});
    const instructions='Use previous_summary only as an editorial reference, not source evidence. Preserve surviving argument IDs and earliest citations.';
    if(format===MODEL_INPUT_FORMAT)view=JSON.stringify(source);
    const prompt=prompts[job.task];
    if(typeof prompt!=="string"||!prompt.trim())throw new Error(`missing frozen ${job.task} prompt`);
    const promptHash=sha256(prompt),viewHash=sha256(`${view}\n`);
    return {job,view,prompt,source,instructions,input:sha256(JSON.stringify([job,context,promptHash,viewHash,...(format===null?[]:[format,instructions])])),promptHash,viewHash};
  });
}
function outputProblems(output, job, threads) {
  if (job.task === 'recap') {
    if (!output || Object.keys(output).join(',') !== 'recaps') return ['Expected a recaps object'];
    return recapProblems(output.recaps, job.windows);
  }
  if(job.context_posts) {
    const context=threads.find(thread=>thread.id===job.topic_id);
    const supplied={...context,posts:context.posts.filter(post=>job.context_posts.includes(post.number))};
    return validateMarks(output,job,supplied,[supplied]);
  }
  return job.task==="marks"?validateMarks(output,job,threads.find((thread)=>thread.id===job.topic_id),threads):validateSummary(output,job,threads);
}
function validate(output, job, threads) {
  const problems=outputProblems(output,job,threads);
  if(problems.length)throw new Error(`${job.name}: validation failed (${problems.length}): ${problems.join("; ")}`);
}
function validateRecord(record, item, agent, model, threads) {
  if(!record||typeof record!=='object'||Array.isArray(record))throw new Error(`${item.job.name}: invalid analysis record`);
  if(item.summaryReuse){if(!isDeepStrictEqual(record,retainedSummaryRecord(item)))throw new Error(`${item.job.name}: reused summary differs from accepted baseline`);return;}
  if(item.reuse){validateReusedRecord(record,item);return;}
  if(record.input!==item.input||record.model!==model||record.agent!==agent||record.task!==item.job.task||record.job!==item.job.name||record.prompt_sha256!==item.promptHash||record.view_sha256!==item.viewHash)throw new Error(`${item.job.name}: checkpoint identity mismatch`);
  validateRunnerMetrics(record.metrics,item.job.name);
  if(item.summarySections){
    const proof=record.summary_sections;
    if(!proof||Object.keys(proof).sort().join(',')!=='merges,policy,records,synthesis_input'||proof.policy!==SUMMARY_SECTION_POLICY||!Array.isArray(proof.records)||proof.records.length!==item.summarySections.length||!Array.isArray(proof.merges))throw new Error(`${item.job.name}: invalid summary section provenance`);
    proof.records.forEach((part,index)=>validateRecord(part,item.summarySections[index],agent,model,threads));
    const steps=boundedSummarySynthesis(item,proof.records);let step=steps.next(),index=0;
    while(!step.done){const merge=proof.merges[index++];validateRecord(merge,step.value,agent,model,threads);step=steps.next(merge);}
    if(index!==proof.merges.length)throw new Error(`${item.job.name}: unexpected summary merge records`);
    const synthesis=step.value;
    if(proof.synthesis_input!==synthesis.input)throw new Error(`${item.job.name}: summary synthesis input changed`);
    validate(record.output,synthesis.job,threads);
  }else if(record.summary_sections!==undefined)throw new Error(`${item.job.name}: unexpected summary sections`);
  if(item.repairPolicy!==undefined){
    validateRepairProvenance(record.repair,item.job.expected,item.job.name,item,record.output);
    const last=record.repair.attempts.at(-1);
    if(!last||record.request_sha256!==last.request_sha256||!isDeepStrictEqual(record.metrics,last.metrics))throw new Error(`${item.job.name}: repair metrics differ from the last attempt`);
  }
  if(item.job.evidencePolicy!==undefined&&item.repairPolicy===undefined){
    if(!isDeepStrictEqual(record.evidence?.expected,item.job.expected)||!isDeepStrictEqual(verifiedEvidence(record.evidence,item),record.output))throw new Error(`${item.job.name}: evidence differs from frozen source selection`);
  }else if(record.evidence!==undefined)throw new Error(`${item.job.name}: unexpected evidence provenance`);
  validate(record.output,item.job,threads);
}
function cachedRecord(directory, cacheDirectory, item, agent, model, threads) {
  const path = join(directory, `${item.job.name}.json`);
  const cachePath = cacheDirectory === null ? null : join(cacheDirectory, `${sha256(JSON.stringify([item.input,agent,model]))}.json`);
  const from = existsSync(path) ? path : cachePath !== null && existsSync(cachePath) ? cachePath : null;
  if (from === null) return { path, cachePath, record: null };
  const record = readJsonStrict(from);
  validateRecord(record,item,agent,model,threads);
  return { path, cachePath, record };
}
function resultRecord(record,item,snapshot) {
  if(item.summaryReuse){const origin=item.summaryReuse.provenance;return {...record,input:origin.input,backend:origin.backend};}
  return item.reuse ? {...record,output:retainedOutput(record.output,snapshot),backend:record.reused_from.provenance.backend,reused_provenance:record.reused_from.provenance} : {...record,backend:record.agent==="codex"?"codex-cli":"claude-code-cli"};
}
export function previewAnalysis({ directory, cacheDirectory, snapshot, prompts, agent, model }) {
  const plans = frozenJobs(snapshot,prompts);
  const summary = cachedRecord(directory,cacheDirectory,plans[0],agent,model,snapshot.threads).record;
  return frozenJobs(snapshot,prompts,summary?.output ?? null).flatMap(item => {
    if(item.summaryReuse)return {name:item.job.name,task:'summary',cache:'accepted-summary',source_characters:0,prompt_characters:0,replies:0};
    if(item.reuse)return {name:item.job.name,task:"marks",cache:"accepted-reply",source_characters:0,prompt_characters:0,replies:item.job.expected.length};
    const pending = snapshot.analysisPolicy!==REPLY_ANALYSIS_POLICY && item.job.task === "marks" && summary === null;
    const record = pending ? null : cachedRecord(directory,cacheDirectory,item,agent,model,snapshot.threads).record;
    if(item.summarySections){
      const records=item.summarySections.map((part,index)=>record?.summary_sections.records[index]??cachedRecord(directory,cacheDirectory,part,agent,model,snapshot.threads).record);
      const mergeRows=[];let synthesis=null;
      if(records.every(Boolean)){
        const steps=boundedSummarySynthesis(item,records);let step=steps.next(),index=0;
        while(!step.done){const part=step.value,merge=record?.summary_sections.merges[index++]??cachedRecord(directory,cacheDirectory,part,agent,model,snapshot.threads).record;mergeRows.push({name:part.job.name,task:item.job.task,replies:0,cache:merge===null?'miss':'reusable',source_characters:JSON.stringify(part.source).length,prompt_characters:structuredPrompt(part).length});step=steps.next(merge);}
        synthesis=step.value;
      }
      return [...item.summarySections.map((part,index)=>({name:part.job.name,task:item.job.task,replies:0,cache:records[index]===null?'miss':'reusable',source_characters:JSON.stringify(part.source).length,prompt_characters:structuredPrompt(part).length})),
        ...mergeRows,{name:item.job.name,task:item.job.task,replies:0,cache:record!==null?'reusable':synthesis!==null?'miss':'depends-on-summary',source_characters:synthesis===null?null:JSON.stringify(synthesis.source).length,prompt_characters:synthesis===null?null:structuredPrompt(synthesis).length}];
    }
    return { name:item.job.name, task:item.job.task, replies:item.job.task==='marks'?item.job.expected.length:0, cache:pending ? "depends-on-summary" : record === null ? "miss" : "reusable",
      source_characters:JSON.stringify(item.source).length, prompt_characters:pending ? null : structuredPrompt(item).length };
  });
}
export async function analyzeCandidate({ directory, cacheDirectory = null, snapshot, prompts, agent, model, maxJobs, timeoutSeconds, budget, run, progress=()=>{}, concurrency=1 }) {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 3) throw new Error(`invalid analysis concurrency ${concurrency}`);
  mkdirSync(directory,{recursive:true,mode:0o700});
  if (cacheDirectory !== null) mkdirSync(cacheDirectory,{recursive:true,mode:0o700});
  const jobs=frozenJobs(snapshot,prompts);
  const stages=expandedJobs(jobs);
  const identity=candidateIdentity(snapshot,jobs,agent,model);
  const manifestPath=join(directory,"manifest.json");
  if(existsSync(manifestPath)&&readJsonStrict(manifestPath).identity!==identity)throw new Error("candidate identity changed; choose a new candidate name");
  const report={identity,input_sha256:sha256(JSON.stringify(jobs.map((item)=>item.input))),agent,model,status:"running",jobs:[],attempts:existsSync(manifestPath) ? readJsonStrict(manifestPath).attempts ?? [] : [],invoked:0,usage_note:"Attempt metrics include rejected outputs. Reused-job metrics describe their original generation, not new charges. Null cost means unavailable, not free."};
  let invoked=0;
  const results=[];
  try {
    const processJob = async (planned,{auxiliary=false}={}) => {
      const item = snapshot.analysisPolicy!==REPLY_ANALYSIS_POLICY && snapshot.topic && planned.job.task === "marks" ? frozenJobs(snapshot,prompts,results[0].output).find(({job}) => job.name === planned.job.name) : planned;
      const cached=cachedRecord(directory,cacheDirectory,item,agent,model,snapshot.threads);
      const {path,cachePath}=cached;
      let record=cached.record;
      if(record===null&&(item.reuse||item.summaryReuse)) {
        record=item.summaryReuse?retainedSummaryRecord(item):reusedRecord(item);
        validateRecord(record,item,agent,model,snapshot.threads);writeJsonAtomic(path,record);
      }
      if(record !== null) {
        if (!existsSync(path)) writeJsonAtomic(path,record);
        if(item.summarySections){
          for(const part of [...record.summary_sections.records,...record.summary_sections.merges])report.jobs.push({name:part.job,reused:true,...part.metrics});
          const steps=boundedSummarySynthesis(item,record.summary_sections.records);let step=steps.next(),index=0;
          while(!step.done){stages.splice(stages.indexOf(planned),0,step.value);step=steps.next(record.summary_sections.merges[index++]);}
        }
        report.jobs.push({name:item.job.name,reused:true,elapsed_ms:record.metrics.elapsed_ms,usage:record.metrics.usage,cost_usd:record.metrics.cost_usd});
      } else {
        let sectionRecords=null,summaryRequest=item;const mergeRecords=[];
        if(item.summarySections){
          sectionRecords=new Array(item.summarySections.length);let sectionCursor=0,sectionFailure=null;
          await Promise.all(Array.from({length:concurrency},async()=>{
            while(sectionCursor<item.summarySections.length&&sectionFailure===null){const index=sectionCursor++;try{sectionRecords[index]=await processJob(item.summarySections[index],{auxiliary:true});}catch(error){sectionFailure=error;}}
          }));
          if(sectionFailure!==null)throw sectionFailure;
          const steps=boundedSummarySynthesis(item,sectionRecords);let step=steps.next();
          while(!step.done){stages.splice(stages.indexOf(planned),0,step.value);const merged=await processJob(step.value,{auxiliary:true});mergeRecords.push(merged);step=steps.next(merged);}
          summaryRequest=step.value;
        }
        const repair=item.job.task==='marks'&&snapshot.batchRepairPolicy===BATCH_REPAIR_POLICY?batchRepair({item,threads:snapshot.threads,agent,model,directory,validate:outputProblems}):null;
        const invokedBefore=invoked;
        let requested=repair===null?summaryRequest:repair.request();
        const base=structuredPrompt(requested);
        let prompt=base;
        for(let attempt=0;attempt<3;attempt++) {
          if(repair!==null&&repair.remaining.length===0){record=repair.record;validateRecord(record,item,agent,model,snapshot.threads);break;}
          if(invoked>=maxJobs)throw new Error(`job limit ${maxJobs} reached; resume this candidate to continue`);
          assertRequestSize(prompt,item.job.name);
          invoked++; report.invoked=invoked;
          const auditAttempt={job:item.job.name,task:item.job.task,...(repair===null?{}:{requested_posts:requested.job.expected,partial_repair:requested.job.expected.length!==item.job.expected.length}),request_sha256:sha256(prompt),status:'running',accepted:null,usage:null,elapsed_ms:null,timing:'monotonic',started_at:new Date().toISOString()};
          report.attempts.push(auditAttempt);writeJsonAtomic(manifestPath,report);
          const attemptStarted=performance.now();let result;
          try {result=await run({agent,model,prompt,timeoutSeconds,budget,job:requested.job,threadIds:snapshot.threads.map(t=>t.id)});}
          catch(error) {
            if(error.notInvoked)report.attempts.splice(report.attempts.indexOf(auditAttempt),1);
            else Object.assign(auditAttempt,{status:'failed',accepted:false,...(error.metrics??{}),elapsed_ms:performance.now()-attemptStarted,error:error.message});
            writeJsonAtomic(manifestPath,report);throw error;
          }
          const {output:transportOutput,...metrics}=result;
          const rawOutput=resolveEvidence(transportOutput,requested);
          const problems=outputProblems(rawOutput,requested.job,snapshot.threads);
          const proof=requested.job.evidencePolicy===undefined?undefined:evidenceProof(transportOutput,requested);
          const acceptedPosts=repair===null?null:repair.accept(rawOutput,requested.job,prompt,metrics,proof);
          const output=repair!==null&&repair.remaining.length===0?repair.output:rawOutput;
          record={agent,model,input:item.input,request_sha256:sha256(prompt),task:item.job.task,job:item.job.name,prompt_sha256:item.promptHash,view_sha256:item.viewHash,output,metrics};
          if(proof!==undefined&&repair===null)record.evidence=proof;
          if(sectionRecords!==null)record.summary_sections={policy:SUMMARY_SECTION_POLICY,records:sectionRecords,merges:mergeRecords,synthesis_input:summaryRequest.input};
          if(repair!==null)record.repair=repair.provenance;
          const problem=problems.length ? `${item.job.name}: validation failed (${problems.length}): ${problems.join("; ")}` : null;
          if(problem===null)validateRecord(record,item,agent,model,snapshot.threads);
          writeJsonAtomic(join(directory,"attempts",`${item.job.name}-${randomUUID()}.json`),{...record,...(repair===null?{}:{raw_output:rawOutput}),...(proof===undefined?{}:{transport_output:transportOutput}),request:prompt,problem});
          Object.assign(auditAttempt,{status:'complete',accepted:problem===null,...(repair===null?{}:{accepted_posts:acceptedPosts}),...metrics,elapsed_ms:performance.now()-attemptStarted});
          writeJsonAtomic(manifestPath,report);
          if(problem===null)break;
          progress(`${item.job.name}: rejected attempt ${attempt+1}: ${problem}`);
          if(attempt===2)throw new Error(problem);
          requested=repair===null?summaryRequest:repair.request();
          const previous=repair!==null&&Array.isArray(transportOutput?.posts)?{...transportOutput,posts:transportOutput.posts.filter(post=>requested.job.expected.includes(post?.post_number))}:transportOutput;
          prompt=structuredPrompt(requested,{validation_errors:problem,previous_output:previous});
        }
        writeJsonAtomic(path,record);
        report.jobs.push({name:item.job.name,reused:invoked===invokedBefore,...record.metrics});
      }
      if (cachePath !== null && !existsSync(cachePath)) writeJsonAtomic(cachePath,record);
      if(!auxiliary)results.push(resultRecord(record,item,snapshot));
      writeJsonAtomic(manifestPath,report);progress(`${report.jobs.length}/${stages.length}: ${item.job.name} (${item.summaryReuse?'retained summary; no model call':item.reuse?'retained reply; no model call':cached.record!==null?'cached output; no model call':'accepted model output'})`);
      return record;
    };
    await processJob(jobs[0]);
    let cursor=1, failure=null;
    await Promise.all(Array.from({length:concurrency},async()=>{
      while (cursor < jobs.length && failure === null) {
        const planned=jobs[cursor++];
        try { await processJob(planned); } catch(error) { failure=error; }
      }
    }));
    if (failure !== null) throw failure;
    const order=new Map(stages.map(({job},index)=>[job.name,index]));
    results.sort((a,b)=>order.get(a.job)-order.get(b.job));
    report.jobs.sort((a,b)=>order.get(a.name)-order.get(b.name));
    const data=buildSiteData(snapshot,snapshot.accounts,results);
    data.analysis_runs=analysisRuns(results);
    writeJsonAtomic(join(directory,"site.json"),data);
    report.status="validated";report.site_sha256=sha256(readFileSync(join(directory,"site.json"),"utf8"));
    writeJsonAtomic(manifestPath,report);
    return report;
  } catch(error) {report.status="failed";report.error=error.message;writeJsonAtomic(manifestPath,report);throw error;}
}
export function validateCandidate(directory,snapshot,prompts) {
  const manifest=readJsonStrict(join(directory,"manifest.json"));
  if(manifest.status!=="validated")throw new Error("candidate is not fully validated");
  const jobs=frozenJobs(snapshot,prompts);
  if(manifest.input_sha256!==sha256(JSON.stringify(jobs.map((item)=>item.input)))||manifest.identity!==candidateIdentity(snapshot,jobs,manifest.agent,manifest.model))throw new Error("candidate manifest identity changed");
  const summary = snapshot.topic ? readJsonStrict(join(directory,`summary-${snapshot.topic}.json`)).output : null;
  const results=frozenJobs(snapshot,prompts,summary).map((item)=>{
    const record=readJsonStrict(join(directory,`${item.job.name}.json`));
    validateRecord(record,item,manifest.agent,manifest.model,snapshot.threads);
    return resultRecord(record,item,snapshot);
  });
  const text=readFileSync(join(directory,"site.json"),"utf8");
  if(sha256(text)!==manifest.site_sha256)throw new Error("candidate site file changed after validation");
  const built=buildSiteData(snapshot,snapshot.accounts,results),stored=JSON.parse(text);
  const {analysis_runs,...source}=stored;
  if(JSON.stringify(source)!==JSON.stringify(built)||JSON.stringify(analysis_runs)!==JSON.stringify(analysisRuns(results)))throw new Error("candidate site does not match its validated artifacts");
  return {manifest,data:stored};
}
