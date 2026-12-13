import { ISSUE_DETAIL_IDS } from '../../site/js/summary-fields.js';
import { INTEREST_IDS } from '../../site/js/vocab.js';
import { CLAIM_TYPES, CONFIDENCES, DIMENSION_IDS, FLAG_IDS, FUNCTIONS, NULL_REASONS, RUBRIC_VERSION, SCOPES, SEVERITIES, VERIFICATION_STATUSES } from '../../site/js/rubric.js';
import { EVIDENCE_POLICY } from './source-evidence.mjs';

const object = properties => ({type:'object', properties, required:Object.keys(properties), additionalProperties:false});
const text = {type:'string'};
const integer = {type:'integer'};
const boolean = {type:'boolean'};
const list = items => ({type:'array', items});
const enumeration = values => ({type:'string', enum:values});
const nullable = schema => ({anyOf:[schema,{type:'null'}]});

// Transport schemas constrain shape. The canonical domain validators retain
// source/evidence checks, exact target coverage and editorial limits.
export function summaryOutputSchema(job) {
  const cites = list(text);
  const statement = object({text, cites});
  return object({
    task:enumeration(['summary']), topic:enumeration([job.topic]),
    card:object({title:text, byline:text, keywords:list(text), interests:list(enumeration(INTEREST_IDS))}),
    headline:text, overview:list(statement), points:list(object({id:text, text, cites})),
    issues:list(object({id:text, issue:text, description:statement, decision_at_stake:statement,
      positions_with_post_references:list(object({label:text, text, cites})), unresolved_status:statement,
      points:list(text), related_issues:list(text),
      ...Object.fromEntries(ISSUE_DETAIL_IDS.map(id => [id, list(statement)])),
    })),
  });
}

export function modelOutputSchema(job) {
  if (job?.task === 'recap') {
    const statement = object({text, cites:list(text)});
    return object({recaps:object(Object.fromEntries(Object.keys(job.windows).map(days => [days,list(statement)])))});
  }
  if (job?.task === 'summary' && typeof job.topic === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(job.topic)) return summaryOutputSchema(job);
  if (job?.task !== 'marks' || !Number.isSafeInteger(job.topic_id) || job.topic_id < 1) throw new Error('Invalid model job');
  if(job.evidencePolicy!==undefined&&job.evidencePolicy!==EVIDENCE_POLICY)throw new Error(`Unknown evidence policy ${job.evidencePolicy}`);
  const evidence=job.evidencePolicy===undefined?text:object({first:{type:'integer',minimum:1},last:{type:'integer',minimum:1}});
  const passage = {exact_span:evidence, severity:enumeration(SEVERITIES), scope:enumeration(SCOPES), confidence:enumeration(CONFIDENCES)};
  return object({task:enumeration(['marks']), topic_id:{type:'integer', enum:[job.topic_id]}, rubric_version:enumeration([RUBRIC_VERSION]),
    posts:list(object({post_number:integer, post_ref:text, summary:text, function:list(enumeration(FUNCTIONS)),
      context_refs:list(text), context_limitations:list(text),
      claims:list(object({claim_id:text, exact_span:evidence, paraphrase:text, type:enumeration(CLAIM_TYPES),
        support_refs:list(text), assumptions:list(text), verification_status:enumeration(VERIFICATION_STATUSES)})),
      dimensions:object(Object.fromEntries(DIMENSION_IDS.map(id => [id, object({score:nullable(integer),
        confidence:enumeration(CONFIDENCES), rationale:text, evidence_spans:list(evidence), null_reason:nullable(enumeration(NULL_REASONS))})]))),
      tone_peak:nullable(object({score:integer,...passage})),
      flags:list(object({code:enumeration(FLAG_IDS),...passage, explanation:text, target:text})),
      display_label:text, neutral_rendition:nullable(text),
      editor_analysis:list(object({text, evidence_spans:list(evidence), interpretation:boolean, confidence:enumeration(CONFIDENCES)})),
      rewrite_changes:list(object({source_span:evidence, operation:text, preserved_claim_ids:list(text)})),
      issue_ids:list(text), needs_human_review:object({needed:boolean,reasons:list(text)}),
    })),
  });
}
