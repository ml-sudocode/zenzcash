# How Zenzcash works

Zenzcash has three parts: a Rust web server, a browser interface, and a separate
pipeline that prepares forum content for publication.

## Serving the site

The Rust server uses Axum and Tokio to serve the interface and APIs. SQLite stores
published forum content, accounts, bookmarks, reading preferences and feedback.
Passkey authentication uses WebAuthn. The browser interface is plain HTML, CSS and
JavaScript ES modules.

Discussion search uses SQLite full-text search over original posts, post summaries
and cited topic summaries. Each topic has a search field below its title and shows
matching posts and summaries in place. Topic-scoped queries filter by published
topic ID before counting and paging, including all source threads in a group.
The Topics directory also links to cross-topic search. The server keeps the search index in memory and checks
published release IDs and restricted post IDs in one read transaction per search.
Changed topics are indexed from the reader-visible release. Results link to the
cited forum posts.

## Preparing the content

Node.js tools fetch public threads from the Zcash community forum and retain the
original posts. AI analysis runs separately from the web server:

`scripts/automatic-pull` runs the complete pipeline without manual checkpoints.
It downloads a fresh production backup, verifies its checksum and SQLite
integrity, discovers forum listings, and adds eligible topics to a durable queue.
The existing discover/fetch/analyze/publish stages remain the internal workflow.
Preparation uses disposable local database copies; only validated prepared
content is sent back to production. The full-poll cutoff stays unchanged for
selected topic updates.

Analysis also checks a run-specific spending review before each model call. A token
spike holds further work on that topic while other topics continue. The hold and
total attempt count survive restarts. Automation defers failed topics with retry
backoff and continues other work. Usage is available after a call finishes, so
an invocation can exceed a token threshold before it is observed.

Approved downloads use `fetch --selection FILE --db LOCAL_DRAFT`. The selection
embeds the discovery packet and its hash, exact topic choices and history scope;
the importer checks the published baseline and grouped membership before fetching.
Selected runs do not advance the full-poll cutoff. Explicit opening-plus-recent
histories record omitted forum IDs; subsequent pulls retain the chosen opening
and range, add new replies, and recheck retained posts for edits/removals. Private
previews and model inputs carry the coverage limitation. Discovery responses may
include a forum-provided opening batch; only selected post bodies enter snapshots.

The topics page shows the newest published topic snapshot as its latest content
refresh date. This includes selected pulls and is independent of the internal
full-poll checkpoint and the reader's search or interest filters.

1. **Summarize the discussion.** Models produce topic summaries with questions,
   competing views and citations. Long histories are summarized in sections,
   then combined into a topic summary.
2. **Analyze individual posts.** Models generate short summaries, optional calmer
   rewrites, and separate assessments such as tone and argument support. These
   use the original text and discussion context. Older posts can remain available
   without an individual assessment. Newly imported topics use a six-calendar-month
   cutoff for individual assessments; older originals still inform the summary.
   The cutoff is frozen with the import and retained on subsequent pulls. Existing
   accepted assessments remain available. New pulls use `retain-imported-v1`: later
   edits to visible imported posts retain their earlier wording, reply relationship
   and matching assessments. Edit-only changes therefore do not trigger new reply
   analysis or invalidate an otherwise reusable summary. New posts are imported
   normally; hidden/deleted posts remain unavailable. Post identity changes fail
   explicitly. Old queued preparations containing edits are refetched under this
   policy; their historical artifacts and usage records remain intact.
3. **Validate and publish.** The tools check output structure, source references
   and quoted evidence. Accepted results retain their model and prompt provenance
   and can be reused. Automation takes a production backup, stages the prepared
   topic, records scan findings under the standing policy and publishes atomically.

Readers receive stored results; browsing, listening and saving posts do not
trigger model calls. Listening uses browser speech synthesis. AI exports package
selected originals for readers to take to a service of their choice.

Validation checks structure and source references, not whether an interpretation
is correct. Originals remain separate from generated text and available to readers.

Maintainer rules, including standing automation authorization D-266/D-267, are in
[CLAUDE.md](CLAUDE.md).

The VM summary trial uses `tools/vm-summary-trial.mjs prepare RUN_DIRECTORY
THREAD_ID TRIAL_DIRECTORY` to seal one existing frozen summary request and its
host verification context. Run the generated `TRIAL_DIRECTORY/job` through the
separate sandvm runner, then use `tools/vm-summary-trial.mjs verify TRIAL_DIRECTORY
RESULT_FILE`. The verifier reuses the canonical summary validator and writes a
private validated artifact; it does not publish or replace an accepted import.
The intended hardened boundary allows only fixed typed reports in an AI context
outside the VM. D-271 temporarily permits the outside development AI to inspect
content and diagnostics when useful for implementation/debugging. Restoring the
strict viewing rule remains subsequent hardening work; VM-only unattended model
execution and validation remain active. Under the hardened rule, source files,
results, diagnostics and screenshots remain untrusted even when schema-valid.
The trial supports one unsectioned summary. The normal importer now uses sandvm
for every model invocation: summaries, reply batches, partial repairs and section
merges. Jobs run sequentially, including when resuming an older frozen run that
requested concurrency. Each job receives a closed output schema; canonical
importer validation still checks references, evidence, target coverage and
provenance. Historical outputs remain reusable without model calls.

New imports freeze `source-passages-v1` for reply evidence. Authored text is split
deterministically into numbered passages of at most 600 UTF-16 code units, using
explicit sentence/newline boundaries without splitting surrogate pairs. Each
evidence field in the model transport selects an inclusive `{first,last}` range
within one authored segment of its own post. Code copies those original characters
before the unchanged canonical validators run; quoted and hidden text cannot be
selected. Invalid references reject the affected post, preserving other valid
batch results. Raw selections remain in private attempt/repair provenance, and
replay rederives the accepted text from the frozen source. Existing frozen jobs
retain their original quotation contract and accepted results. This reduces the
need for model transcription; it does not prove evidence is relevant or that a
future call will succeed. No quotation normalization or guessed correction occurs.

The runner requires the dedicated ChatGPT subscription in `/etc/sandvm/codex`.
It invokes the host-only `sandvm-auth refresh` helper before each job; the helper
uses Codex's account RPC and creates no model turn. The guest receives only the
dedicated login, never interactive or deployment credentials. There is no API-key
or host-model fallback. The dedicated credential exposure is accepted in D-263.

Use `scripts/zforum` for operational commands. Its outer process captures raw
progress, previews and errors in `work/operations/LOG_ID.log` (mode 0600), and
prints a closed JSON status report. `log_id` identifies that private human-review
file; it is not permission to show the file to an outside AI. For transfers, use
`node tools/operational-cli.mjs import-transfer ...`. Direct underlying tool
entrypoints are internal and can print content-bearing diagnostics. VM job
requests, results and guest logs stay private under `work/vm-jobs/`.

The approved policy runs daily at 06:00 UTC through `zforum-pull.timer`. It includes
eligible new public topics and existing topics with newer listed activity, preserving
groups. `tools/processing-policy.json` is the single processing-decision registry:
`include` permits work, `exclude` blocks work, and `hold` blocks work until a deliberate
policy change. Unlisted public topics default to inclusion under D-266. Each explicit
decision has a reason and source. D-279 reconciles the latest approved selection:
four exclusions and 27 holds, including prior scope deferrals and identity conflicts;
topics previously skipped only for unchanged activity remain eligible. The registry
also retains explicit approved inclusions. It controls future processing, not the
visibility of previously published content.
Held queue entries remain pending without reserving attempts. The ledger remembers
policy decisions and requeues a released hold/exclusion once, even when no new forum
activity would rediscover it. Permanent exclusions are removed from the work queue;
saved source and paid artifacts remain available.

Discovery, manual/scoped/selected fetches, frozen resumes, individual model launches,
prepared transfers and publication consult current policy. One blocked member blocks
the whole grouped topic. The Rust publication CLI independently reads the same file
for single-topic, batch and merge publications; an older review receipt cannot bypass
a new hold. Automation compares the host and production file hashes before its backup
and before upload, stopping before new spending if deployments disagree. Frozen import
settings and the database's `import_thread_reviews` are historical records, not current
policy. Old configuration exclusions must have a reconciled registry entry; an explicit
new include can supersede them. Stale manual review packets cannot override a newer
explicit decision. Missing or malformed policy fails closed.

For operator changes, edit the registry in a reviewed commit or use the existing
`scripts/zforum review-thread --db LOCAL_DB --thread ID --from CURRENT --to DECISION
--classification CLASS --operator NAME --reason REASON` command, then commit and deploy
the changed registry to both hosts. Unlike the old command, it supports holds and
already-tracked topics. The database path provides audit history, not the source of
eligibility. Manual new-thread confirmations write new decisions to the same registry;
receiving a prepared bundle records only history and cannot change policy. Policy edits
are host/operator operations, not instructions available to the isolated content model.

Limits are 20 topics
and 100 invocations per UTC day, 30 invocations per topic/day, 900 seconds per job,
200,000 reported tokens per job and a 1,000,000-token allowance per topic/day.
Reported usage is checked after each result; crossing a ceiling defers further
calls. Repairs count as attempts.
The SQLite ledger reserves attempts before execution with FULL synchronous commits.
Queued topics survive daily limits and restarts, with older waiting entries first.
Failed topics stay queued and retry after 1, 2, 4, then at most 7 days. New arrivals
do not reset an older entry's position. Analysis resumes the saved frozen import,
preserving its identity and accepted work. Next-day allowances retain cumulative
attempt/token history and explicitly record automatic hold releases. Interrupted
attempts remain failed with unknown usage. Saved drafts also recover work created
before this resume mechanism was installed; resumable drafts are exempt from
seven-day preparation cleanup. A changed production baseline requires a fresh
preparation, while canonical source/model artifacts remain retained. Publishing
an older frozen snapshot keeps any newer observed activity in the queue.

The host publishes one topic transaction at a time through
`tools/automatic-publish.mjs`, under the production import lock and application
user. Backup credentials remain on production. An uncertain SSH result is stored
as a pending publication and recovered before new spending; the publisher checks
the completed run and current release instead of publishing it twice. Source scan
findings are audited as automatic policy acknowledgments, explicitly without
human review. Invalid or inconsistent content fails validation rather than becoming
a request for permission. Automatic inclusion does not claim an editorial reading
of a new thread's prose by the outside coordinator.

Operational state is `work/automatic/status.json`; its fixed enums and counts are
the normal outside-AI reports. The intended hardened policy reserves private logs,
candidates and ledger data for code or human inspection; D-271's temporary
development exception is described above. `systemctl status zforum-pull.timer zforum-pull.service`
shows scheduling/service status; `systemctl start zforum-pull.service` starts a
run under the same durable daily limits. No API keys are used for model analysis.

`scripts/pull-notify` independently reports to ClickUp's "Msg with Codex" channel.
`zforum-notify.timer` checks every 15 minutes and sends one final digest per UTC
processing day, plus deduplicated 75/90/100-percent quota alerts and actionable
failure alerts. Login, policy and disk blockers alert immediately; other failures
or stalled active work alert after one hour. Routine progress and stale midnight
repeats are suppressed. Outage tracking survives notifier restarts. It does not
interrupt or approve the pull worker. The report groups actual attempt records
by UTC day and rolling seven days, ranks topics and steps, and separates summary,
reply, cached-input, rejected, failed, running and unknown usage. Reused job
records are not charged again. Tokens are guest-reported advisory accounting;
the dedicated account's quota windows are separately sampled on the host during
login renewal by sandvm `d8f87e9`, then read via `sudo sandvm-auth quota`.
Old quota observations and passed reset times are labeled, not extrapolated.
The notifier retains the latest numeric reading for each reported weekly reset
in `work/notifications/delivery.sqlite`, including checks that send no message.
Sampling is recorded before ClickUp delivery so transport failures do not prevent
history retention. These are cached host readings, not new model calls or a
claim of fresh quota sampling every fifteen minutes. A deadline changed before
its expected reset supersedes the old forecast. After a recorded deadline passes,
the next final daily digest includes its last observed used/remaining percentage
and the observation-to-reset gap; it does not claim an exact final total. Up to
four overdue windows are included per final digest, with the remainder retained.
Verified delivery atomically marks those windows reported alongside the outbox
receipt, preventing routine repeats or loss on restart. Quota alerts do not
consume weekly recaps. Missing historical readings are not reconstructed from
token totals or interpreted as zero use. Tracking begins when this feature is
activated; earlier reset changes in old message prose are not imported as facts.

Security/development review includes numeric source-scan findings, rejection and
failure counts, spending holds, pending publication receipts, stale worker status
and the existing identity holds. These are operational cues, not a security audit.
Scan details are bound to the scan's exact report hash and identity, then projected
to numeric thread/post IDs, counts and five fixed rule categories. The digest
distinguishes total matches from unique posts, groups duplicate source/analysis
matches and links to the current forum post. It shows up to six post/category
groups and complete category totals. Raw excerpts and arbitrary rule explanations
never enter the message. Each flagged scan also writes a private human-readable
`suspicious-content-review.txt` beside the authoritative JSON, grouped by post
with fixed explanations, escaped control characters and field offsets. The text
file is a convenience view, not publication authorization. Scanner feedback can
identify a post/category as ordinary discussion, suspicious instructions or unclear;
these labels are review judgments, and scanner matches do not spend model calls.
Closed diagnostic categories explain citation order, inaccurate quotations,
connection failures and other blockers without copying raw errors into messages.
Bounded per-call details show task/attempt number, tokens, partial results and the
next retry's scope/outcome. A stored result is attributed to a call only when its
job, task, request hash and usage identify one artifact. Validated citation IDs and
numeric Unicode code points explain specific evidence failures without reproducing
source/model prose. Prevention notes distinguish the source-passage behavior of
new frozen jobs from further suggestions; historical failures do not establish
where quotation corruption originated. Missing or ambiguous artifacts are
explicitly unclassified; unknown usage is not treated as free.
The latest publication receipts select up to three newly analyzed visible posts
for spot-checking, prioritizing recent substantive posts cited in summaries and
diverse topics. Strict post IDs, dates, score ranges and membership checks produce
site/original links; unscored posts remain unscored. Only successful publications
qualify. This selection uses existing analysis and makes no AI calls. Fixed prose
and validated links keep source/model text out of messages.
The ClickUp credential is read from `~/.config/clickup/token` at request time;
redirects are refused. A private SQLite outbox in `work/notifications` reserves
messages before sending and verifies delivery against channel history. Uncertain
requests are reconciled before retry; this reduces duplicate delivery but cannot
provide server-side exactly-once semantics. Failed checks retain the outbox and
private diagnostics for the next timer run. Check `zforum-notify.service` for
delivery failures. Phone/email delivery follows each member's ClickUp settings.

## Sandlab staging

The `sandlab-content-first` branch runs at https://sandlab.zenzcash.com on the development
host. Its Compose project is `zenzcash-sandlab`; it does not deploy to Fly.io.
Use the dedicated staging checkout for changes. The application uses the same
Dockerfile and Rust server as production, with its own origin, WebAuthn RP ID,
database and accounts. Production passkeys and recovery codes do not sign in here.

Caddy publishes ports 80 and 443, obtains a Let's Encrypt certificate and renews
it automatically. Keep both ports reachable and the DNS record pointing at this
host. The `caddy_data` volume retains certificates and ACME account keys. Only
Caddy can reach the app through the internal Compose network; the app has no
published port or outbound network. Caddy overwrites `Fly-Client-IP` with the
connection peer so the existing server proxy mode can apply per-client limits.
Do not expose the app port or forward untrusted client headers through unchanged.
Search engines receive `noindex` headers and a disallowing robots.txt. All HTTPS
paths require HTTP Basic Auth with username `sandlab`, including public health
and data endpoints. The app's internal container health check remains available.
The root-owned mode-0600 file `/etc/zenzcash-sandlab/basic-auth` contains the
username and bcrypt password hash and is mounted read-only into Caddy. Neither
the password nor its hash belongs in Git, environment files, images or docs.
Caddy strips the Basic Authorization header before proxying to the app. HTTP
redirects and Caddy-managed ACME challenges remain available for renewal.

The server-local auth file must exist before starting the proxy; a missing file
fails startup. To change credentials, use `caddy hash-password` with password input
on stdin, update the root-owned file on the host, then recreate the proxy with
`docker compose -f compose.sandlab.yaml up -d --force-recreate --no-deps proxy`.
Recreation also refreshes the bind mount if the file was replaced atomically.

Initialize from a verified local backup using Node 22.13+ (or Node 24). The seed
tool accepts schemas 11 and 12, checks the supplied SHA-256, removes accounts and
personal/history records, compacts deleted data, and refuses existing targets:

```sh
node tools/seed-staging.mjs SOURCE.sqlite work/sandlab.sqlite SOURCE_SHA256
docker compose -f compose.sandlab.yaml build app
docker volume create zenzcash-sandlab_app_data
docker run --rm --network none --user 0:0 --entrypoint /bin/sh \
  --mount type=volume,src=zenzcash-sandlab_app_data,dst=/data \
  --mount "type=bind,src=$PWD/work/sandlab.sqlite,dst=/seed.sqlite,readonly" \
  zenzcash-sandlab:dev -ec \
  'test ! -e /data/zforum.sqlite && test ! -e /data/zforum.sqlite-wal && test ! -e /data/zforum.sqlite-shm && cp /seed.sqlite /data/zforum.sqlite && chown 10001:10001 /data /data/zforum.sqlite && chmod 700 /data && chmod 600 /data/zforum.sqlite'
docker compose -f compose.sandlab.yaml up -d --wait
```

The real server runs directly, bypassing the production backup supervisor.
No production secrets, backup uploads, imports or model jobs run in staging.
The initial seed uses the November 21 published catalog. Content does not sync
automatically with production. Staging account changes stay in `app_data`.

After changing code, run the repository checks, then rebuild and recreate only
the application. Browser assets are built into the image, not live-mounted:

```sh
scripts/check.sh
scripts/build-auth.sh
docker compose -f compose.sandlab.yaml up -d --build --wait app
curl --fail --user sandlab https://sandlab.zenzcash.com/healthz
```

Use `docker compose -f compose.sandlab.yaml ps` for status and
`docker compose -f compose.sandlab.yaml logs --tail=100 app proxy` for logs.
`docker compose -f compose.sandlab.yaml restart app` restarts the app without
rebuilding. `docker compose -f compose.sandlab.yaml down` stops staging and retains
its volumes. Both services restart after host reboots. Do not use `down -v`: it
deletes certificate storage. The separately initialized `app_data` volume is
external to Compose and survives that command. Staging has persistent local
storage but no off-host backup; it is for disposable testing accounts.

The content-first redesign is isolated on `sandlab-content-first`; `sandlab`
retains the pre-redesign revision `611fd8a`. Posts open with their chosen text
version, and sticky Previous/Next buttons move through matching public posts in
the selected order, loading the next batch when necessary. Topic summaries precede new points and
posts. Search, sorting and filters remain visible in a distinct controls area;
post feedback and AI notes are optional disclosures below the text. Citation
links preview originals in a native dialog and support normal new-tab navigation.
Each post is a separate bordered surface with its actions and analysis inside an
attached footer. Newness is a per-post time-window label, not a connecting rail.
The header retains the circular author avatar, visible forum-tenure badge and
both absolute and relative post dates. Anonymous mode masks the avatar/name and
tenure together until the reader reveals that author. Topic-list metadata lives
below the description, including counts, dates, account statistics and tags.
Version selection uses labeled tabs and a subtle blue rewrite background without
vertical rails; originals use the normal post background. Mixed-thread views name
each post's source thread. Main questions and arguments start visible in paired
rows: question/context left and short attributed positions right at 1100px and
wider; each question stacks immediately above its arguments on narrower screens.
The whole overview can collapse, and each question's context and supporting
evidence expand separately and start folded on fresh visits. Compact 14px gray
explanations and tighter spacing keep the overview scannable. Summary and expanded
evidence use 14px text, while original/rewrite post bodies use 15px text with 1.5
line height. Compact card padding and footers retain distinct post boundaries.
Disclosure state survives control changes and Back.
Explore the arguments opens/scrolls to the concise overview without expanding
every detailed analysis. All published question fields, points and citations
remain available. A legend explains
that source-tag colors represent AI-rated original-post tone, not truth or argument
quality. It uses the filter names Good (restrained), Moderate (pointed) and Bad
(adversarial or attacking). Both source colors and tone filtering use the same
effective score, including a material harsh passage lowering the rating.
What’s New publishes a Monday–Wednesday midweek recap after Thursday’s 06:00
UTC pull and a Monday–Sunday weekly recap after Monday’s 06:00 UTC pull.
Each edition shows its coverage dates and next scheduled pull. Quiet periods
show an explicit empty message, and unavailable recaps show a pending message.
The importer freezes the editions using the earliest source pull in a group.
Matching published editions need no model call. The weekly edition can reuse
the validated midweek recap and its citations alongside the later posts.
The automatic queue checks due editions even when listing activity stops.
Reading settings v9 migrates the former one-day choice to three days.
Hidden-age profiles are included in fresh settings; explicit saved exclusions
remain honored. Filter labels and help icons share compact rows. Tone, argument
support and post-type checkboxes start checked to show every category is included.
Unchecking excludes a category; rechecking includes it again. Clearing the last
choice resets a group to all. Empty stored v8 lists mean no restriction and display
as all checked; saved narrower groups retain their selections.
Settings v8 records the empty-list meaning; older all-selected groups migrate to
empty, narrower choices remain selected, and old empty groups become unrestricted.
Account preferences and history snapshots migrate through the same settings parser.
Hide author names is the sole identity/display toggle in the sidebar; existing
assumption/newness/feedback display preferences and post features remain intact.
Clicking a help icon again explicitly dismisses both its pinned and hover/focus
preview, including while the pointer or focus remains on the icon. A fresh hover,
focus or click can reopen it; Escape dismisses it too.
Bulk-selection
buttons distinguish empty, partial and full selection. Each browser history entry
retains its page position, filters, loaded post batches, text versions, open
details and sidebar scroll. Tab-scoped session storage preserves these through
reloads and leaving the site; snapshots contain UI state, not credentials or
account responses. Topic restoration requires the same published release and
visibility state. Standalone reframing notes and their toggle are removed; the raw
assessment and stored preference field remain part of the existing data contract.
Reading controls keep a minimum
240px sidebar above phone widths, with an open pinned panel at 700px and below.
On mobile, both navigation buttons and post scroll offsets account for the measured header
height and the controls panel, including signed-in layouts.
Stored citations remain attached to their supported claim units; no historical
analysis was regenerated for this layout change.

Saved contains separate topic and post lists. Save topic appears beside the topic
title; both types of bookmark belong to the signed-in account and persist across
devices. Schema 12 adds `saved_topics` with account-cascade deletion, independently
of post reading state. `PUT /api/account/topics/{topic}` accepts only `{saved:
boolean}` under the existing session, CSRF and origin checks. Each account may
save up to 1000 topics; unavailable topics can still be removed from Saved.

Before the schema-12 migration, create a server-local backup with the app's
`backup --db /data/zforum.sqlite --to /data/UNIQUE_NAME.sqlite` command. Old
schema-11 images cannot open the migrated database. Older images also require
settings v7: before rolling back from v8, convert account preferences in a backed-up,
stopped staging database from v8 to v7, replacing empty tone/support/post-type lists
with their complete allowed lists and retaining every other field. Do not restore
the whole database merely to change preference representation. Browser-local v7
settings remain under their old key; v8 uses a separate key.
To roll back the Saved and
general-navigation UI while retaining accounts and saved data, use the preserved
schema-12-compatible image from backend revision `cd21511` (do not add `--build`):

```sh
docker tag zenzcash-sandlab:before-saved-navigation-20261124 zenzcash-sandlab:dev
docker compose -f compose.sandlab.yaml up -d --no-build --force-recreate --wait app
```

The next build from `sandlab-content-first` restores the current UI. For a source
rollback of these UI changes, build revision `cd21511`. Do not rebuild `sandlab`
or use the older pre-redesign image against schema 12; those require a separate
restore of the pre-migration backup and would discard subsequent account changes.
Keep the compatible rollback image until the changes have been reviewed.

The baseline immediately before Previous/Next and simplified filters is source
`5a33587`, image `zenzcash-sandlab:before-reader-simplify-20261124`. It retains
Saved topics and general history restoration. The same v8-to-v7 preference
conversion above is required before using that image; no database schema change
is involved in this UI update.

The image `zenzcash-sandlab:before-summary-pairs-20261124` retains settings v8,
Previous/Next and simplified filters; it predates the paired summary and help-icon
fix. It can replace the current image without a database/preference conversion.
For a rollback of just the paired layout while retaining the help-icon fix, use
source `c389727` or image `zenzcash-sandlab:before-paired-layout-20261124`.

Browser UI checks run with `node tests/browser.mjs` after the normal build/check
gate. The runner uses Chrome and delegates reading layout/navigation checks to
`tests/reading-flow-browser.mjs`, summary/disclosure/selection checks to
`tests/summary-usability-browser.mjs`, and mouse/touch/keyboard help dismissal to
`tests/filter-info-browser.mjs`. `node tests/browser.mjs --saved-history` checks
Saved and full browser-history restoration. The scripts assert explicit behavior
and geometry at desktop/phone viewport sizes and save `work/screenshots` for
separate visual inspection; they do not automatically judge overall design quality.
