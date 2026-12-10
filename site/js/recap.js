// Both the importer and the reader use the same half-open interval (start, end].
export const PULL_DAYS = Object.freeze([3, 7]);

export function windowPosts(threads, cutoff, through) {
  const start = Date.parse(cutoff), end = Date.parse(through);
  if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error(`Invalid recap interval ${cutoff} through ${through}`);
  return threads.flatMap(thread => thread.posts.filter(post => {
    const created = Date.parse(post.created_at);
    if (!Number.isFinite(created)) throw new Error(`Invalid post timestamp ${thread.id}/${post.number}`);
    return !post.hidden && created > start && created <= end;
  }).map(post => `${thread.id}/${post.number}`));
}

export function recapProblems(recaps, windows) {
  if (!recaps || typeof recaps !== 'object' || Array.isArray(recaps) ||
      Object.keys(recaps).sort().join(',') !== Object.keys(windows).sort().join(',')) return ['Expected recaps for exactly the assigned windows'];
  const problems = [];
  for (const [days, keys] of Object.entries(windows)) {
    const statements = recaps[days];
    const allowed = new Set(keys);
    if (!Array.isArray(statements) || statements.length > 4 || Boolean(statements.length) !== Boolean(keys.length)) {
      problems.push(`Window ${days} requires ${keys.length ? '1–4 developments' : 'an empty list'}`);
      continue;
    }
    for (const claim of statements) {
      if (!claim || Object.keys(claim).sort().join(',') !== 'cites,text' ||
          typeof claim.text !== 'string' || !claim.text.trim() || claim.text.length > 600 ||
          !Array.isArray(claim.cites) || !claim.cites.length || claim.cites.length > 6 ||
          new Set(claim.cites).size !== claim.cites.length || !claim.cites.every(key => allowed.has(key))) {
        problems.push(`Invalid development or out-of-window citation in the ${days}-day recap`);
      }
    }
  }
  return problems;
}
