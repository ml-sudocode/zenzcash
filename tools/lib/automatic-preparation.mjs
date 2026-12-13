import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ImportStore } from './import-store.mjs';
import { readJsonStrict } from './fsio.mjs';
import { importTimestamp } from './import-time.mjs';
import { AUTOMATIC_POLICY } from './automatic-policy.mjs';
import { checkPostEditPolicy, hasImportedPostEdits, POST_EDIT_POLICY } from './post-edit-policy.mjs';

const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
export function automaticTopicRoot(directory,{cycle,slot}) {
  if(!uuid(cycle)||!Number.isSafeInteger(slot)||slot<0||slot>=AUTOMATIC_POLICY.maxTopics)throw new Error('Invalid automatic preparation location');
  return join(directory,cycle,`topic-${slot}`);
}
export function discardAutomaticDraft(directory,location) {
  const file=join(automaticTopicRoot(directory,location),'draft.sqlite');
  for(const suffix of ['','-wal','-shm'])rmSync(file+suffix,{force:true});
}

// Frozen SQLite drafts are the durable preparation journal, including drafts
// created before recovery was installed. Paid artifacts remain under imports.
export function automaticPreparations(directory,root,ledger) {
  const result=new Map();
  for(const cycle of readdirSync(directory).filter(uuid)) {
    if(!lstatSync(join(directory,cycle)).isDirectory())throw new Error('Invalid automatic cycle directory');
    for(let slot=0;slot<AUTOMATIC_POLICY.maxTopics;slot++) {
      const location={cycle,slot},file=join(automaticTopicRoot(directory,location),'draft.sqlite');
      if(!existsSync(file))continue;
      if(!lstatSync(file).isFile())throw new Error('Invalid automatic draft file');
      const store=new ImportStore(file,{readOnly:true});
      try {
        const state=store.active();
        if(state===null||state.topics.length!==1||!['fetched','held','analyzed'].includes(state.topics[0].status))continue;
        if(!uuid(state.id))throw new Error('Invalid frozen automatic run');
        const policyPath=join(root,state.id,'automatic-policy.json');
        if(!existsSync(policyPath))continue;
        const policy=readJsonStrict(policyPath);
        if(policy.policy!==AUTOMATIC_POLICY.id||policy.authorization!=='D-266')throw new Error('Invalid frozen automatic policy');
        const topic=state.topics[0];
        if(!ledger.has(topic.id))continue;
        const until=importTimestamp(state.until),old=result.get(topic.id);
        if(old&&old.until<=until)continue;
        const topicDirectory=join(root,state.id,topic.id);
        checkPostEditPolicy(state.settings.postEditPolicy);
        const edited=state.settings.postEditPolicy!==POST_EDIT_POLICY&&hasImportedPostEdits(
          readJsonStrict(join(topicDirectory,'snapshot.json')),readJsonStrict(join(topicDirectory,'before.json')));
        result.set(topic.id,{...location,until,baseline:topic.baseline_release,cutoff:store.cutoff(),edited});
      }finally{store.close();}
    }
  }
  return result;
}
