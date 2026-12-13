import { TOPIC } from "./config.mjs";
import { parsePost } from "./snapshot.mjs";
import { accountProfile } from "./forum-client.mjs";
import { sha256 } from "./jobs.mjs";
import { assertLocalPreparation } from "./preparation-boundary.mjs";
import { selectedPostStream } from './source-coverage.mjs';
import { checkPostEditPolicy, retainedPostVersion } from './post-edit-policy.mjs';
export async function fetchSnapshot({ get, previous, checkpoint, profile = username=>accountProfile(get,username), topic = TOPIC, history, postEditPolicy, clock = () => new Date().toISOString(), retainForumIds = false }) {
  assertLocalPreparation();
  checkPostEditPolicy(postEditPolicy);
  const threads = [], pulls = [], latestEdits = {};
  for (const id of topic.threadIds) {
    const result = await get(`/t/${id}.json?include_raw=true`);
    const old = previous.threads.find((thread) => thread.id === id);
    const oldPosts=new Map((old?.posts??[]).map(post=>[post.number,post]));
    if (result.unavailable) {
      if (!old) throw new Error(`thread ${id} is unavailable and has no previous metadata`);
      threads.push({ ...old, posts: old.posts.map((post) => ({ ...post, hidden: true, raw: null, own_text: null, segments: null })) });
      pulls.push({ thread: id, pulled_at: clock(), unavailable: result.unavailable });
      await checkpoint({ threads, pulls }); continue;
    }
    const topic = result.body;
    if (topic.id !== id || typeof topic.title !== "string" || typeof topic.slug !== "string" || !Number.isFinite(Date.parse(topic.created_at)) || !Array.isArray(topic.post_stream?.stream)) throw new Error(`thread ${id}: malformed topic response`);
    const available = topic.post_stream.stream;
    if (available.length > 10000 || new Set(available).size !== available.length || available.some((key) => !Number.isSafeInteger(key) || key <= 0)) throw new Error(`thread ${id}: invalid or oversized post-id stream (${available.length})`);
    const {stream,coverage}=selectedPostStream(available,old,history,id);
    const records = new Map();
    // Re-fetch older posts to honor hiding/deletion even when text edits are ignored.
    for (let offset = 0; offset < stream.length; offset += 20) {
      const ids = stream.slice(offset, offset + 20);
      const query = new URLSearchParams({ include_raw: "true" }); for (const key of ids) query.append("post_ids[]", String(key));
      const batch = await get(`/t/${id}/posts.json?${query}`);
      if (batch.unavailable || !Array.isArray(batch.body?.post_stream?.posts)) throw new Error(`thread ${id}: post batch unavailable; partial pulls are not fresh snapshots`);
      for (const raw of batch.body.post_stream.posts) {
        if (!ids.includes(raw.id) || records.has(raw.id)) throw new Error(`thread ${id}: unexpected or repeated post id ${raw.id}`);
        if (raw.post_type !== 1) { records.set(raw.id, null); continue; }
        const normalized = { ...raw };
        if (raw.hidden === true || raw.deleted_at) { normalized.hidden = true; delete normalized.raw; }
        const post = parsePost(normalized, id);
        if (retainForumIds) post.forum_id = raw.id;
        const retained=retainedPostVersion(post,oldPosts.get(post.number),postEditPolicy);
        if(!post.hidden&&retained.raw!==post.raw)latestEdits[`${id}/${post.number}`]={raw:post.raw,observed_at:clock()};
        records.set(raw.id, retained);
      }
      if (ids.some((key) => !records.has(key))) throw new Error(`thread ${id}: missing post in requested batch; retry the pull`);
      await checkpoint({ threads, pulls, cursor: { thread: id, fetched: records.size, total: stream.length } });
    }
    const thread = { id, title: topic.title, slug: topic.slug, created_at: topic.created_at, ...(coverage===undefined?{}:{source_coverage:coverage}), posts: [...records.values()].filter((post) => post !== null).sort((a,b) => a.number-b.number) };
    threads.push(thread); pulls.push({ thread: id, pulled_at: clock(), unavailable: null });
    await checkpoint({ threads, pulls });
  }
  const accounts = {};
  for (const username of [...new Set(threads.flatMap((thread) => thread.posts.map((post) => post.username)))].sort()) accounts[username] = await profile(username);
  return { topic: topic.id, snapshotAt: clock(), threads, source_sha256: sha256(JSON.stringify(threads)), accounts, pulls,
    ...(Object.keys(latestEdits).length?{latest_edits:latestEdits}:{}) };
}

export function sourceChanges(previous, snapshot) {
  const rows = (source) => new Map(source.threads.flatMap((thread) => thread.posts.map((post) => [`${thread.id}/${post.number}`, post])));
  const old = rows(previous), current = rows(snapshot);
  const result = { added: [], changed: [], unavailable: [] };
  for (const [key, post] of current) {
    if (post.hidden) { if (old.has(key) && !old.get(key).hidden) result.unavailable.push(key); }
    else if (!old.has(key)) result.added.push(key);
    else if (JSON.stringify(old.get(key)) !== JSON.stringify(post)) result.changed.push(key);
  }
  for (const [key, post] of old) if (!post.hidden && !current.has(key)) result.unavailable.push(key);
  return result;
}
