import { join } from 'node:path';
import { writeJsonAtomic } from './fsio.mjs';
import { importTimestamp } from './import-time.mjs';
import { sha256 } from './jobs.mjs';
import { frozenJobs } from './refresh-analysis.mjs';
import { expandedJobs } from './summary-sections.mjs';
import { importSnapshot } from './import-preview.mjs';
import { SPENDING_REVIEW } from './spending-guard.mjs';
import { importReviewInput } from './import-review.mjs';
import { requireScan, acknowledgeReview } from './content-review.mjs';

export const AUTOMATIC_POLICY = Object.freeze({id:'unattended-v1',maxTopics:20,maxAttempts:100,
  topicAttempts:30,jobTokens:200000,topicTokens:1000000,timeoutSeconds:900,
  excluded:Object.freeze([20456,41439]),identityHolds:Object.freeze([56890,59743,59350,59600])});

export function automaticSelection(review,store,lastAttempt) {
  if(review.format!=='zforum-pull-selection-1'||!Array.isArray(review.candidates))throw new Error('Invalid discovery for automation');
  importTimestamp(review.until);
  const candidates=review.candidates.filter(candidate=>{
    if(typeof candidate.id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(candidate.id)||!['new','existing'].includes(candidate.kind)||
       !Array.isArray(candidate.thread_ids)||!candidate.thread_ids.length||candidate.thread_ids.some(id=>!Number.isSafeInteger(id)||id<1)||
       !Array.isArray(candidate.active_threads)||!candidate.active_threads.length)throw new Error('Invalid automatic candidate');
    if(candidate.thread_ids.some(id=>AUTOMATIC_POLICY.excluded.includes(id)||AUTOMATIC_POLICY.identityHolds.includes(id)||store.threadReview(id)?.decision==='exclude'))return false;
    const times=candidate.active_threads.map(thread=>Date.parse(importTimestamp(thread.active_at)));
    if(candidate.kind==='new')return true;
    return Math.max(...times)>Date.parse(importTimestamp(store.published(candidate.id).snapshot_at));
  });
  return candidates.sort((a,b)=>lastAttempt(a.id)-lastAttempt(b.id)||
    Math.max(...b.active_threads.map(t=>Date.parse(t.active_at)))-Math.max(...a.active_threads.map(t=>Date.parse(t.active_at)))||a.id.localeCompare(b.id));
}

export function automaticDownload(review,candidate) {
  return {format:'zforum-download-selection-1',review,review_sha256:sha256(JSON.stringify(review)),choices:[{id:candidate.id,history:'full'}]};
}

export function automaticSpending(state,root) {
  const policy=AUTOMATIC_POLICY;
  const topics=state.topics.map(topic=>{
    const snapshot=importSnapshot(join(root,state.id),topic),plans=frozenJobs(snapshot,state.settings.prompts);
    const names=new Set(expandedJobs(plans).map(item=>item.job.name));
    // Each merge level strictly reduces section count; no run can perform more
    // merges than its total attempt ceiling. Authorize only that bounded set.
    for(const plan of plans.filter(item=>item.summarySections))for(let level=1;level<=Math.min(plan.summarySections.length,policy.topicAttempts);level++)
      for(let group=1;group<=Math.min(plan.summarySections.length,policy.topicAttempts);group++)names.add(`${plan.job.name}-merge-${level}-${group}`);
    return {id:topic.id,snapshot_sha256:topic.snapshot_sha256,max_tokens:policy.topicTokens,jobs:[...names].map(name=>({name,max_tokens:policy.jobTokens}))};
  });
  const review={format:'zforum-spending-review-1',run:state.id,attempt_limit:policy.topicAttempts,topics};
  writeJsonAtomic(join(root,state.id,SPENDING_REVIEW),review);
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
