import { closeSync, constants, fstatSync, openSync, readFileSync } from 'node:fs';
import { parseStrictJson } from './strict-json.mjs';

export const VM_MAX_BYTES = 4 * 1024 * 1024;
const codes = ['ok','archive_invalid','member_invalid','member_duplicate','size_limit','status_invalid','guest_failed','timeout','json_invalid','schema_invalid','result_invalid','probe_invalid','io_error','internal_error'];
const exactKeys = (value, keys) => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).sort().join(',') === [...keys].sort().join(',');
const integer = (value,max) => Number.isSafeInteger(value) && value >= 0 && value <= max;

export function boundedPrivateFile(path) {
  const descriptor = openSync(path,constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const info = fstatSync(descriptor);
    if (!info.isFile() || info.size > VM_MAX_BYTES) throw Object.assign(new Error('sandvm file size invalid'),{code:'input_invalid'});
    const raw = readFileSync(descriptor);
    if (raw.length > VM_MAX_BYTES) throw Object.assign(new Error('sandvm file size invalid'),{code:'input_invalid'});
    return raw;
  } finally { closeSync(descriptor); }
}

function strictReport(raw) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 4096) throw new Error('sandvm report invalid');
  try { return parseStrictJson(raw,'Host report'); }
  catch { throw new Error('sandvm report invalid'); }
}

export function parseVmReport(raw) {
  const value = strictReport(raw);
  if (!exactKeys(value,['format','code','accepted','guest_exit','result_bytes','probe_checks','publication_authorized']) ||
      value.format !== 1 || !codes.includes(value.code) || typeof value.accepted !== 'boolean' ||
      !(value.guest_exit === null || integer(value.guest_exit,255)) || !integer(value.result_bytes,VM_MAX_BYTES) ||
      ![0,11].includes(value.probe_checks) || value.publication_authorized !== false ||
      value.accepted !== (value.code === 'ok') || (value.accepted && (value.guest_exit !== 0 || value.result_bytes === 0))) throw new Error('sandvm report invalid');
  return value;
}

export function parseAuthReport(raw) {
  const value = strictReport(raw);
  if (!exactKeys(value,['format','code','subscription']) || value.format !== 1 ||
      !['ready','auth_invalid','request_invalid','renewal_failed','busy'].includes(value.code) ||
      typeof value.subscription !== 'boolean' || value.subscription !== (value.code === 'ready')) throw new Error('sandvm auth report invalid');
  return value;
}

export function parseVmUsage(raw) {
  // Guest-reported accounting is advisory, never proof of billing or execution.
  // Missing or malformed accounting stays unknown and the spending guard holds.
  try {
    if (Buffer.byteLength(raw) > VM_MAX_BYTES) return null;
    // The guest captures stderr alongside JSON stdout. Non-JSON diagnostics are
    // private text; malformed JSON events still invalidate the accounting.
    const completed = raw.split('\n').filter(line => line.trimStart().startsWith('{'))
      .map(line => parseStrictJson(line,'Guest event')).filter(event => event?.type === 'turn.completed');
    if (completed.length !== 1) return null;
    const usage = completed[0].usage;
    const basic=['input_tokens','cached_input_tokens','output_tokens'];
    const extended=[...basic,'cache_write_input_tokens','reasoning_output_tokens'];
    if (!(exactKeys(usage,basic)||exactKeys(usage,extended)) ||
        Object.values(usage).some(value => !integer(value,1_000_000_000)) || usage.cached_input_tokens > usage.input_tokens ||
        (exactKeys(usage,extended)&&(usage.cache_write_input_tokens>usage.input_tokens||usage.reasoning_output_tokens>usage.output_tokens))) return null;
    return {input_tokens:usage.input_tokens,cached_input_tokens:usage.cached_input_tokens,output_tokens:usage.output_tokens};
  } catch { return null; }
}
