import { join } from 'node:path';
import { boundedPrivateFile } from './vm-protocol.mjs';
import { parseStrictJson } from './strict-json.mjs';
import { sha256 } from './jobs.mjs';
import { SCAN_RULE_DESCRIPTIONS } from './scan-rules.mjs';
import { FINDINGS_FILE,DETECTOR_VERSION } from './content-review.mjs';

const integer=(value,min=0)=>{if(!Number.isSafeInteger(value)||value<min)throw new Error('Invalid scan detail integer');return value;};
const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);

export function scanDetails(root,meta,run) {
  if(meta.status==='running'||meta.status==='failed')return [];
  integer(meta.finding_count);
  if(meta.finding_count===0)return [];
  const bytes=boundedPrivateFile(join(root,FINDINGS_FILE));
  if(!hash(meta.report_digest)||sha256(bytes)!==meta.report_digest)throw new Error('Scan detail report hash mismatch');
  const report=parseStrictJson(new TextDecoder('utf-8',{fatal:true}).decode(bytes),'Scan report');
  if(!uuid(run)||meta.run!==run||!uuid(meta.scan_id)||!hash(meta.source_digest)||!hash(meta.candidate_digest)||
    meta.detector_version!==DETECTOR_VERSION||
    !['fetch','candidate','discovery'].includes(meta.phase)||
    ['format','run','scan_id','phase','status','finding_count','source_digest','candidate_digest','detector_version'].some(k=>report[k]!==meta[k])||
    report.source_label!=='untrusted_forum_content'||!Array.isArray(report.findings)||report.findings.length!==meta.finding_count)throw new Error('Scan detail report identity mismatch');
  const groups=new Map();
  for(const f of report.findings){
    if(!f||typeof f!=='object'||Object.keys(f).sort().join(',')!=='end,excerpt,field,offset_unit,post,reason,rule,start,thread'||
      typeof f.rule!=='string'||!Object.hasOwn(SCAN_RULE_DESCRIPTIONS,f.rule)||typeof f.field!=='string'||typeof f.reason!=='string'||typeof f.excerpt!=='string'||
      f.offset_unit!=='UTF-16 code units'||integer(f.end,1)<=integer(f.start))throw new Error('Invalid scan finding');
    const thread=f.thread===null?null:integer(f.thread,1);
    let post=null;
    if(f.post!==null){
      if(typeof f.post!=='string'||!(/^[1-9]\d*\/[1-9]\d*$/).test(f.post))throw new Error('Invalid scan post identifier');
      const ids=f.post.split('/').map(n=>integer(Number(n),1));
      if(ids[0]!==thread)throw new Error('Scan post differs from thread');
      post=ids[1];
    }
    const key=JSON.stringify([thread,post,f.rule]),old=groups.get(key);
    if(old)old.count=integer(old.count+1);
    else groups.set(key,{thread,post,rule:f.rule,count:1});
  }
  return [...groups.values()];
}

export function renderScanDetails(scans) {
  const groups=new Map();
  for(const scan of scans)for(const row of scan.details){
    const key=JSON.stringify([row.thread,row.post,row.rule]);
    if(groups.has(key))groups.get(key).count+=row.count;else groups.set(key,{...row});
  }
  const rows=[...groups.values()],posts=new Set(rows.filter(r=>r.post!==null).map(r=>`${r.thread}/${r.post}`));
  if(!rows.length)return [];
  const text=[`${posts.size} distinct posts have findings. Counts below include repeated matches in original text, quoted text and generated copies; they are not counts of attacks or AI retries. These scan cues are separate from quotation-validation failures.`];
  for(const [rule,explanation]of Object.entries(SCAN_RULE_DESCRIPTIONS)){
    const selected=rows.filter(r=>r.rule===rule);
    if(selected.length)text.push(`${rule}: ${selected.reduce((n,r)=>n+r.count,0)} matches. ${explanation}`);
  }
  const ordered=rows.sort((a,b)=>(a.rule==='misleading-character')-(b.rule==='misleading-character')||b.count-a.count||(a.thread??0)-(b.thread??0)||(a.post??0)-(b.post??0)||a.rule.localeCompare(b.rule));
  for(const row of ordered.slice(0,6)){
    const link=row.post!==null?`[Thread ${row.thread}, post ${row.post}](https://forum.zcashcommunity.com/t/${row.thread}/${row.post})`:row.thread!==null?`[Thread ${row.thread} title](https://forum.zcashcommunity.com/t/${row.thread})`:'Topic summary or other non-post field';
    text.push(`${link} — ${row.rule}, ${row.count} matches.`);
  }
  if(rows.length>6)text.push(`Showing 6 of ${rows.length} post/category groups; category totals include every match.`);
  text.push('To tune the scanner, note the post link, category and whether it is ordinary discussion, suspicious instructions or unclear. No automatic exclusion or extra AI call is caused by these matches. Links show current forum text; the private review file retains the scanned excerpt.');
  return text;
}
