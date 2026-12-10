import { PULL_DAYS, periodPosts, recapPeriod } from '../../site/js/recap.js';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { readJsonStrict, writeJsonAtomic } from './fsio.mjs';
import { importTimestamp } from './import-time.mjs';
import { sha256 } from './jobs.mjs';
import { frozenJobs } from './refresh-analysis.mjs';
import { expandedJobs } from './summary-sections.mjs';
import { importSnapshot } from './import-preview.mjs';
import { SPENDING_REVIEW, inspectSpending, releaseSpendingHold } from './spending-guard.mjs';
import { importReviewInput } from './import-review.mjs';
import { requireScan, acknowledgeReview } from './content-review.mjs';
import { loadProcessingPolicy } from './processing-policy.mjs';

export const AUTOMATIC_POLICY = Object.freeze({id:'unattended-v1',maxTopics:20,maxAttempts:100,
  topicAttempts:30,jobTokens:200000,topicTokens:1000000,timeoutSeconds:900});

function needsEdition(data, until) {
  return PULL_DAYS.some(days => {
    const period = recapPeriod(days, until);
    if (data.recap_editions?.[days]?.start === period.start) return false;
    return Boolean(data.recap_editions && data.recaps[days].length) || periodPosts(data.topic.threads, period).length > 0;
  });
}

export function withDueEditions(review, store) {
  const candidates = new Map(review.candidates.map(c => [c.id, c]));
  const earliest = PULL_DAYS.map(days => recapPeriod(days, review.until).start).sort()[0];
  for (const data of store.editionCandidates(earliest)) {
    if (!needsEdition(data, review.until)) continue;
    const {id,threads} = data.topic;
    const candidate = candidates.get(id) ?? {id,kind:'existing',thread_ids:threads.map(t => t.id).sort((a,b) => a-b),
      baseline_release:store.release(id),active_threads:[]};
    candidates.set(id,{...candidate,edition_check:review.until});
  }
  return {...review,candidates:[...candidates.values()]};
}

export function candidateTime(candidate) {
  const times = candidate.active_threads.map(thread => Date.parse(importTimestamp(thread.active_at)));
  if (candidate.edition_check !== undefined) times.push(Date.parse(importTimestamp(candidate.edition_check)));
  if (candidate.policy_release !== undefined) times.push(Date.parse(importTimestamp(candidate.policy_release)));
  return Math.max(...times);
}

export function automaticSelection(review,store,lastAttempt) {
  const policy=store.policy??loadProcessingPolicy();
  if(review.format!=='zforum-pull-selection-1'||!Array.isArray(review.candidates))throw new Error('Invalid discovery for automation');
  importTimestamp(review.until);
  const candidates=review.candidates.filter(candidate=>{
    if(typeof candidate.id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(candidate.id)||!['new','existing'].includes(candidate.kind)||
       !Array.isArray(candidate.thread_ids)||!candidate.thread_ids.length||candidate.thread_ids.some(id=>!Number.isSafeInteger(id)||id<1)||
       !Array.isArray(candidate.active_threads)||(!candidate.active_threads.length && !candidate.policy_release && !(candidate.kind==='existing' && candidate.edition_check)))throw new Error('Invalid automatic candidate');
    if(candidate.policy_release!==undefined)importTimestamp(candidate.policy_release);
    if(!policy.allowed(candidate.thread_ids))return false;
    const times=candidate.active_threads.map(thread=>Date.parse(importTimestamp(thread.active_at)));
    if(candidate.kind==='new')return true;
    if(candidate.policy_release!==undefined)return true;
    const data = store.published(candidate.id);
    return Math.max(...times)>Date.parse(importTimestamp(data.snapshot_at)) ||
      (candidate.edition_check !== undefined && needsEdition(data, review.until));
  });
  return candidates.sort((a,b)=>lastAttempt(a.id)-lastAttempt(b.id)||
    candidateTime(b)-candidateTime(a)||a.id.localeCompare(b.id));
}

export function automaticDownload(review,candidate) {
  return {format:'zforum-download-selection-1',review,review_sha256:sha256(JSON.stringify(review)),choices:[{id:candidate.id,history:'full'}]};
}

export function automaticSpending(state,root,{resume=false}={}) {
  const policy=AUTOMATIC_POLICY;
  if(resume)for(const topic of state.topics){
    const file=join(root,state.id,topic.id,'candidate','manifest.json');
    if(!existsSync(file))continue;
    const manifest=readJsonStrict(file);
    if(!Array.isArray(manifest.attempts))throw new Error('Missing frozen automatic attempts');
    let changed=false;
    for(const attempt of manifest.attempts)if(attempt.status==='running'){
      Object.assign(attempt,{status:'failed',accepted:false,usage:null,elapsed_ms:null,error:'Automatic worker interrupted before accepting a result'});changed=true;
    }
    if(changed)writeJsonAtomic(file,manifest);
  }
  const previous=resume?inspectSpending(state,root):null;
  const topics=state.topics.map(topic=>{
    const snapshot=importSnapshot(join(root,state.id),topic),plans=frozenJobs(snapshot,state.settings.prompts);
    const names=new Set(expandedJobs(plans).map(item=>item.job.name));
    // Each merge level strictly reduces section count; no run can perform more
    // merges than its total attempt ceiling. Authorize only that bounded set.
    for(const plan of plans.filter(item=>item.summarySections))for(let level=1;level<=Math.min(plan.summarySections.length,policy.topicAttempts);level++)
      for(let group=1;group<=Math.min(plan.summarySections.length,policy.topicAttempts);group++)names.add(`${plan.job.name}-merge-${level}-${group}`);
    const spent=previous?.topics.find(row=>row.id===topic.id).completed_tokens??0;
    return {id:topic.id,snapshot_sha256:topic.snapshot_sha256,max_tokens:spent+policy.topicTokens,jobs:[...names].map(name=>({name,max_tokens:policy.jobTokens}))};
  });
  const review={format:'zforum-spending-review-1',run:state.id,attempt_limit:(previous?.attempts??0)+policy.topicAttempts,topics};
  writeJsonAtomic(join(root,state.id,SPENDING_REVIEW),review);
  for(const topic of topics)if(previous?.holds[topic.id])releaseSpendingHold(state,root,{topic:topic.id,maxTokens:topic.max_tokens,jobLimits:[],
    reason:'Standing automation policy D-266/D-270: next-day allowance; prior attempts and usage retained. This is not human review.'});
  writeJsonAtomic(join(root,state.id,'automatic-policy.json'),{policy:policy.id,authorization:'D-266',review_sha256:sha256(JSON.stringify(review))});
  return review;
}

export function acknowledgeAutomaticScan(state,root) {
  const directory=join(root,state.id),input=importReviewInput(state,root);
  const scan=requireScan(directory,input,{acknowledged:false});
  if(scan.finding_count>0)acknowledgeReview(directory,input,{candidate_digest:scan.candidate_digest,report_digest:scan.report_digest,
    operator:AUTOMATIC_POLICY.id,reason:'Standing automation policy D-266; findings recorded without human review. VM isolation and canonical validation are required.'});
  return scan.finding_count;
}
