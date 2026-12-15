# zforum work log

Append-only ledger of decisions, findings and open threads. Newest session at the bottom.
Entries record *why*, not just what — the rationale is the part that gets lost.

Conventions: **D-n** = decision, **F-n** = finding, **Q-n** = open question, **A-n** = action.
Forum citations resolve as `https://forum.zcashcommunity.com/t/<id>` → post `#N`.

---

## 2026-10-31 — Session 1: container setup, forum research, spec v0.1

### Context
Project goal (from `README.md`): *"calm, personalized zcash forum."* A reading lens over
`forum.zcashcommunity.com` that lets a reader filter and reframe by personal preference —
poorly argued, emotionally driven, rude, or undisclosed-interest posts. Motivation: the forum
is painful to read, especially since the influx of new and mercenary interest.

### Setup
- Repo cloned to `/workspace/zforum` (private; cloned by the user, not reachable anonymously).
- **D-1** — Container git identity set globally to the root commit's author,
  `sudo_ml <29868543+ml-sudocode@users.noreply.github.com>`, replacing the previous global
  value `Taylor Hornby <taylor@defuse.ca>`. *Why:* requested, so commits attribute to the
  GitHub account that owns the repo. Reversible; prior value recorded here on purpose.

### Research performed
Pulled **367 posts** across the five hottest threads of the last year via the public
Discourse JSON API, anonymously. Raw JSON retained at
`/tmp/claude-1000/-workspace/39f6bcd7-d241-407b-b12a-14f1f8743fac/scratchpad/forum-raw/`
(session-scoped — **A-1**: move into the repo as a fixture if it is to become the gold set).

Threads sampled: `t/58515` *End ZCG and send its funds to the NSM* (140 posts, 5 days),
`t/58566` *ZCG gets too much ZEC*, `t/58610` *Time to end the Zcash Development Fund*,
`t/58571` *We can disagree about grants. There's no room for hate*, `t/53554` *Coinholder
voting… whale oligarchy*.

### Findings
- **F-1** — Premise confirmed. 23% of posts are under 200 chars; one account is 17% of all
  posts; longest post 17,859 chars; median 457.
- **F-2** — **Native moderation is not the lever.** Only 4/367 posts (1.1%) are flagged
  hidden. The pain is volume, repetition, one-sidedness and contempt — none moderator-
  actionable, all reader-actionable. Justifies a client-side lens over any moderation ask.
- **F-3** — **The forum already produces the harm we feared from identity filters.**
  `t/58571#14` and `#18`: the same user answers the same claim twice, closing "It is the last
  time I will do this." `t/58515#121` asserts "I haven't seen a single person defending ZCG"
  in a thread where several had. Re-litigation happens with no filter installed. Length and
  heat are the filter. → directly resolves the design dilemma (D-3).
- **F-4** — **The best content is invisible.** The one genuine mind-change in `t/58515`
  (`#109→#112→#114`) sits at post 112 of 140. A lens that only hides is strictly worse than
  one that also promotes.
- **F-5** — **Volume ≠ bad faith.** The 17% account (`@strahncryptography`) is also the most
  concessive (4 concessions), with a *below*-median post length — many short exchanges, not
  monologue. A naive "hide the loudest" filter would delete the thread's best epistemic
  behaviour. → C3 demoted to display-only.
- **F-6** — **Discourse metadata covers ~half the relevant conflicts of interest, and misses
  the contested half.** `artkor` → "Zcash Community Grants Member" ✅; `conradoplg` → "Zcash
  Foundation" ✅; `thowar2` → empty, though his affiliation is argued over for 20 posts ❌;
  `strahncryptography` → "Regular" (a trust level), real interest only in free-text bio ❌.
- **F-7** — Undisclosed interest is already a live weapon, in both directions. `t/58515#22`
  alleges an employment link; `#104` flatly denies it. `t/58571#12` uses a *disclosed*
  affiliation as the attack ("working for the Zcash Foundation nonetheless!").
  `t/58515#135`: `@conradoplg` hand-types "(not speaking on behalf of ZF, as always)" —
  users are manually doing disclosure work that should be structured.
- **F-8** — **No API key needed.** Discourse serves read-only JSON publicly; every endpoint
  verified live and anonymously. `robots.txt` disallows only `/admin/`, `/auth/`, `/email/`,
  `/session`. `/posts.json` = 50-post forum-wide firehose (ideal incremental sync);
  `/posts/{id}/revisions/latest.json` = edit history. **No HTML scraping required anywhere.**
- **F-9** — `/t/{id}.json` returns only the **first 20 posts** plus `post_stream.stream`
  (all ids). On `t/58515` that is 20 of 140. Full threads need batched
  `/t/{id}/posts.json?post_ids[]=`.
- **F-10** — **The argument graph is free.** `cooked` HTML carries
  `<aside class="quote" data-username data-post data-topic>` — who rebuts which sentence of
  which post. 136/367 posts (37%) have it; 270/367 (74%) have `reply_to_post_number`.
  `stripHtml()` destroys it. This is the backbone of A5, A6 and the claim digest.

### Decisions
- **D-2** — **Do not accept an API key even if offered.** It adds only flags, PMs and emails
  (liabilities, unneeded) and institutionally entangles zforum with the Zcash Foundation,
  which is corrosive to its credibility. Stay anonymous and read-only; real `User-Agent`,
  ~1 req/s, backoff on 429.
- **D-3** — **Identity filtering: ship it, as claim-aware collapse, not erasure.** Five
  rules: mute = collapse to an expandable stub; the **first appearance of any distinct claim
  is never collapsed whoever makes it**; a non-dismissable coverage meter ("muting 3
  participants — 41% of posts, 2 claims you haven't seen stated by anyone else"); mutes
  expire in 30 days; asymmetric and silent (you can never make yourself invisible to others).
  *Why:* the harm worth avoiding is not "I chose not to read this person" but "the forum
  stopped telling me what was argued" — and those separate cleanly once claims are
  first-class. Per F-3 this makes zforum strictly better than raw on the very axis of the
  worry.
- **D-4** — **Build the claim digest first (P2), not the filters.** One card per distinct
  claim — strongest statement, strongest rebuttal, who is on each side — collapses a 140-post
  fight to ~12 cards. It is also the precondition for D-3's novelty guarantee and for the
  compose-time "already argued" nudge, which attacks re-litigation at the source.
- **D-5** — **Never label anything "low quality" in the UI.** Signals are narrow and named
  ("unsourced number — '98.6%'"). Specific labels are falsifiable and defensible; "poorly
  argued" is a slur and will be fought. Related: no public per-author scores, ever, not even
  internally.
- **D-6** — **C3 (volume dominance) is display-only and must never feed a hide decision**
  (from F-5). Every threshold gets validated against E3 (concession) before shipping.
- **D-7** — Interest disclosure ships in strict order of defensibility: D1 structured
  metadata → D2 quoted self-disclosure → (last, maybe never) a community registry.
  Third-party allegations **never render as a chip**; they go in a collapsed "contested
  interests" tray showing accusation and denial with both links. zforum reports that a
  dispute exists; it does not adjudicate it.
- **D-8** — Reuse `alchemydc/synapse` `src/services/discourse/types.ts` (MIT) nearly as-is;
  rewrite the fetch logic. Four required changes: page the full stream (F-9); drop the
  `Api-Key`/`Api-Username` headers; parse quote asides *before* stripping HTML (F-10);
  remove the `updated_at < since` skip (detecting "already answered" needs the whole thread,
  not a time window). Also absent there: politeness delay, `hidden`/`post_type` handling,
  revision tracking.
- **D-9** — **Rewriting: detox and steelman are different features with different risk.**
  Detox = same claims at same strength, affect removed (faithful). Steelman = adds what the
  author did not say (authoring content, attributing positions). Detox may be default-on in
  the Calm lens; steelman never is. Both always labelled as machine paraphrase, original one
  click away, **never rendered as the author's words**, copy carries the attribution.
- **D-10** — **Provenance checking is the mechanism that makes rewriting safe.** Every
  sentence of a detox must map to a source span in the original; anything unmapped renders as
  *"added by zforum — not said by the author."* Converts the feature from trust-me to
  checkable, and stops detox silently drifting into steelman. Do not ship prose rewriting
  without it.
- **D-11** — **Strength preservation is a hard constraint on detox.** Rendering "ZCG is a
  looting, self-serving org" as "some have raised concerns about efficiency" is a failure, not
  a success — it misrepresents the author and both sides will correctly call it censorship.
  Remove the affect, never the force. Keep an "original tone: hostile" indicator so readers
  know heat was removed rather than absent.
- **D-12** — **Steelman belongs at compose time, not read time.** Show the steelman of the
  post you are *replying to* — attacks strawmanning (A3) at the moment it is created. Blanket
  read-time steelmanning flattens the thread into uniform reasonableness, hiding who argues
  in good faith and laundering positions that have not earned the upgrade. Offer "steelman
  the view I disagree with", asymmetric by design. Posts with no extractable claim ("Kill
  both.") are ineligible — generating an argument for them is fabrication.
- **D-13** — **Start rewriting as annotation, not prose** (new phase P2.5). A one-line
  `claim: … · tone: hostile · [show original]` above a folded post is cheaper, lower-risk,
  has no voice-homogenisation problem, needs no provenance UI, and reuses the claim digest.
  Full prose detox becomes an opt-in upgrade (P6) only if annotation proves insufficient.
  *Why also:* full rewriting flattens non-native English speakers hardest, and they are a
  large share of this forum.

### Deliverables
- `SPEC.md` — specification v0.1, 11 sections. Uncommitted.
- `WORKLOG.md` — this file.

### Open questions carried forward
- **Q-1** — Does the claim digest relieve the anguish, or is most of the relief just
  run-collapsing the dominant voice? Cheap A/B on `t/58515`.
- **Q-2** — Publish the lens or keep it private? A public zforum view of a live argument is
  itself a move in that argument.
- **Q-3** — Who may edit the affiliation registry, and what is the appeal path? Unanswered,
  this sinks P8.
- **Q-4** — Surface E3 (mind-change) forum-wide as a "people changed their minds here" feed?
  Possibly the best incentive redesign available and nearly free once claims are extracted.
- **Q-5** — Does the forum ToS permit a public mirror, or only local use? **Unchecked.**
- **Q-6** — Does annotation (D-13) capture most of the value of prose detox? If yes, P6 never
  gets built and the project dodges its largest reputational risk.
- **Q-7** — May a detox be shown to the *author* of the post it rewrites, pre-send?
  Potentially the highest-leverage intervention in the design, and the most patronising.
  Needs user testing, not argument.
- **Q-8** — If detox and original diverge in reader understanding, which counts as "what was
  argued" for the novelty guarantee? Current answer: always the original.

### Standing risk
The rubric becomes a governance object. In a forum where people already accuse each other of
being Feds and of hidden conflicts, a tool that labels arguments will be read as a political
actor, and whoever ships it is a participant with a stake. The defence is not a neutrality
claim but **verifiability**: published versioned rubric, open prompts, open gold set, every
label carrying its quoted span, local scoring, no public scores, right of reply. Consider
inviting a known critic to review the rubric pre-launch. The rewrite layer (§7) raises this
risk materially — "it put words in my mouth" is the most likely public attack.

### Next actions
- **A-1** — Promote the 367-post sample into the repo as a test fixture / gold-set seed.
- **A-2** — P0: ingest + quote/reply graph builder (no model). Per D-8.
- **A-3** — Hand-label ~300 posts against the §3 taxonomy; publish per-signal
  precision/recall. Tune for precision.
- **A-4** — Check the forum ToS (Q-5) before any public mirror.

---

## 2026-10-31 — Session 1, addendum: scope correction on rewriting + API key

### Correction (supersedes D-9, D-12)
The earlier reading of "steelman" was wrong. It was specced as *augmentation* — the model
supplying missing considerations and stronger arguments. **That is not wanted.** The goal is
only that a post become easier to read from an emotionally mature perspective: a **tone
transform over existing content**, with no model-generated arguments.

- **D-14** — **One operation, not two: "plain restatement."** Faithful re-voicing only. The
  model never invents arguments, supplies missing considerations, adds evidence, or improves
  reasoning. §7 rewritten accordingly; **D-9** (detox/steelman split) and **D-12**
  (compose-time steelman) are retired. *Why this is a gain, not a loss:* it removes the
  laundering risk, the false-balance risk, and most of the misattribution risk in one move,
  and it makes the fidelity guarantee enforceable rather than aspirational.
- **D-15** — **"Missing something" is handled by citation, not generation.** What a post is
  missing has almost always already been said by someone else in the thread. Surface *that
  post*, by link, with its author. The claim digest's "strongest statement" / "strongest
  rebuttal" fields are **selections from existing posts, never syntheses**. If nothing in the
  corpus supplies the missing piece, zforum says nothing — **silence over invention.**
  *Why:* the argument then has an author who stands behind it, a reader can verify it, it
  credits the person who made the point instead of laundering their work into model output,
  and it is the direct antidote to F-3 (the missing piece is usually already on the page,
  unread).
- **D-16** — **Provenance upgraded from label to gate.** With generation off the table, an
  unmapped sentence is a *bug*, not something to disclose. Every sentence of a restatement
  must map to a source span; if any claim-bearing sentence fails to map, **reject the
  restatement and show the original.** No "added by zforum" annotation, because nothing
  should ever be added. Only possible because generation was cut.
- **D-17** — **The transform rule: strip intensifiers that mark contempt for the
  interlocutor; keep intensifiers that mark confidence in the claim.** "Obviously X" → "X";
  "X, and only an idiot disagrees" → "X"; but "X would be catastrophic" **stays** — that is a
  claim about X, not an attack on a person. Preserved absolutely: the claim and its force,
  the conclusion *including a flat refusal* (**disagreement is not immaturity**), every
  number/name/link/citation, and any question or demand ("state your evidence",
  `t/58515#136`) — those are the productive parts of a hostile post.
- **D-18** — **Never call it "the mature version" in the UI.** That labels the author
  immature and starts exactly the fight the product exists to avoid. The UI says *"plain
  restatement"* and *"show original"*, and says nothing about the author.
- **D-19** — **Do not use the forum API key, and do not put it in this container.** Confirms
  and strengthens D-2 with new evidence (F-11). Offered key declined on the merits.

### Findings
- **F-11** — **`/raw/{topic_id}/{post_number}` returns the author's original markdown with no
  authentication**, and its quote syntax `[quote="thailand85, post:123, topic:58515"]` carries
  the same argument graph as the cooked HTML asides, in a trivially parseable form. Verified
  live. This closes the last plausible reason to want an API key — `raw` is usually assumed to
  require one via `post.raw`. **Prefer `/raw/` for text; keep `cooked` only for rendered
  output.**
- **F-12** — Rate limits are not a real constraint either: a full backfill of all 248,541
  posts at 40 posts/request and ~1 req/s is ~6,200 requests, under two hours, once.

### Phasing change
P7 (compose-time steelman) deleted. Affiliation registry moves P8 → P7. P6 is now "full prose
restatement + provenance gate." There is no generation phase at all: "cite, don't generate" is
satisfied by P2's digest, which selects existing posts.

### New open question
- **Q-9** — Is "strip contempt intensifiers, keep confidence intensifiers" (D-17) actually
  separable in practice, or does it collapse under adversarial phrasing? **The single riskiest
  assumption in §7**, and the first thing the gold set should test.

### Secret-handling note
A forum API key exists but has deliberately **not** been shared with this session and should
not be. If authenticated access is ever needed (it should not be, per D-19/F-11), the key
belongs in the deployment environment, never in the repo, never in a shell command, and never
pasted into a chat transcript. Note that this container runs in bypass-permissions mode, so
"not leaked" is a matter of command hygiene rather than a hard boundary — a single `curl -v`
or verbose error would put it in the transcript permanently.

### Later additions, same session
- **F-13** — Anonymous access withholds exactly three things, verified live: the *text* of
  community-hidden posts (`cooked` is replaced by a placeholder; `/raw/` 404s on them), the
  review/flag queue (`/review.json` → 403), and private messages (→ 403). Admin surfaces are
  additionally gated. **No restricted categories appear in the public category listing**,
  though a fully-hidden category would be unenumerable anonymously by definition — the one
  genuine unknown.
- **F-14** — Consequence: `/raw/` and the topic JSON **inherit the forum's moderation
  decisions for free.** The ingest layer cannot accidentally surface flag-hidden content. A
  key would remove that protection, and un-hiding what the community voted to hide would
  invert the product's purpose. Logged as a risk in §9.
- Forum runs Discourse `2026.11.0-latest`.

---

## 2026-10-31 — Session 1, addendum 2: the key is read-only (revises D-19's rationale)

The forum key is **read-only**. That retires the sharpest objection raised against it — a
read-only key cannot post, edit, flag or impersonate, so the "leaked credential becomes a
forgery weapon in a live funding dispute" argument does not apply and should be struck from
the earlier reasoning.

The conclusion is unchanged, but it now rests on measurement rather than on risk:

- **F-15** — **The gated surfaces are gated on privilege, not on authentication.** On a
  hidden post, anonymous JSON reports `can_see_hidden_post: false`; that flag is satisfied by
  being staff or the post's own author, not by holding a credential. `/review.json` requires
  staff; the admin user endpoints require admin. **Therefore a read-only key bound to a
  non-staff account sees precisely what anonymous sees — it unlocks nothing at all.**
- **F-16** — **Anonymous access is not rate-limited in practice.** Measured: 30 sequential
  `/t/{id}.json` fetches in 7 seconds, all HTTP 200, no 429s — ~4 req/s sustained. Full
  backfill of 248,541 posts ≈ 6,200 requests ≈ **25 minutes**, once. This retires F-12's
  two-hour estimate and kills the throughput argument for a key.
- **F-17** — Caveat that survives: **"read-only" constrains writes, not reads.** A read-only
  key bound to a *staff* account still reads hidden post text, the flag queue, and the admin
  user list *including email addresses and IPs*. If the key is staff-bound, it is custody of
  data zforum must not hold, regardless of the read-only scope.
- **D-20** — **Revises D-19.** Still do not use the key, but for the correct reason: against a
  non-staff read-only key it confers no capability (F-15) and no throughput (F-16), so there
  is simply no benefit to weigh. The institutional-entanglement cost (§9) stands but is
  secondary. If the key is staff-bound, F-17 becomes the primary reason to leave it out.
  The container-hygiene note from addendum 1 still applies: a read-only key is still a
  credential, and one that lands in a transcript still has to be rotated.

---

## 2026-10-31 — Session 2: static prototype

### Request (verbatim intent, recorded before execution per CLAUDE.md)
Scrape a decent amount of recent forum content and build a **static prototype** of the idea.
Sonnet subagents supply the intelligence for now. There is no automatic AI integration, but
the work given to the subagents must be replaceable by an API-key-backed backend. Three new
features:
1. **Summary of stuff.**
2. **Self-quiz** so a reader can check whether they understand the arguments.
3. **Proof of checking:** when a user posts on the forum, they can prove that zforum checked
   the post for repetition, false claims and similar. A trusted third-party model is
   enough; no ZK proofs.

Also adopted this session: `CLAUDE.md` working rules, with a zforum ratification section.

### Open before building
- **Q-10** — How many threads get deep model analysis (sets the subagent token spend)?
- **Q-11** — Receipt semantics for feature 3: a findings receipt (always issued, records
  what was found) or a clearance stamp (issued only when nothing is flagged)?
- **Q-12** — Should the crawler's User-Agent carry a contact email?

### Rulings (user, 2026-10-31)
- **D-21** (answers Q-10) — Deep model analysis covers **~12 threads**: the hottest threads of
  the last ~30 days. Every thread in the crawl window is still crawled and shown with the
  signals that need no model.
- **D-22** (answers Q-11) — The feature-3 receipt is a **findings receipt**. It is always
  issued, and it signs the exact post text together with what the checker found. It is never
  a clearance stamp. An append-only, hash-chained log records every check issued, so
  "retry until clean" is visible. zforum never decides who may post.
- **D-23** (answers Q-12) — The crawler User-Agent carries **no email**.

### Design decisions for the prototype
- **D-24** — **Model work is a task, not code.** Each task (`analyze_thread`, `quiz_thread`,
  `forum_digest`, `check_draft`) is a prompt file, an input builder and an output schema.
  A backend turns a job (prompt + input + schema) into an output: today a Sonnet subagent
  reading the job directory, later the Anthropic API with a key. Both backends consume the
  same job files. Every accepted output passes the same gate: schema validation, plus
  semantic checks (every cited post exists, and every quoted span occurs verbatim in its
  source). Outputs are stored with provenance (task, prompt hash, input hash, model, backend).
- **D-25** — **The checker judges "false" only against the thread.** In `check_draft`, a
  factual finding is `contradicted-in-thread` or `supported-in-thread`, citing posts, or else
  `unsourced`. The model's own world knowledge never produces a "false" verdict. That keeps
  every finding verifiable by a reader (§9: verifiability is the only defence) and stops the
  checker from becoming an arbiter of truth.
- **D-26** — **The site is static and makes no live model calls.** The compose page produces
  a check request. The operator runs it through a backend (a subagent today, the API later)
  and issues a signed receipt, which the author pastes at the end of the post. Verification is
  entirely client-side (WebCrypto Ed25519) and checks the published log.

### Findings (session 2)
- **F-18** — **`include_raw=true` works on both `/t/{id}.json` and the batched
  `/t/{id}/posts.json?post_ids[]=`.** It returns the original markdown inline, so the crawler
  needs no per-post `/raw/` request: 1 + ⌈(n−20)/40⌉ requests per thread instead of n.
- **F-19** — **On flag-hidden posts the `raw` key is absent, not null** (verified on
  `t/58515` #10, #85, #142). Every visible post carries it. The parser enforces
  "`raw` present exactly when `hidden` is false". The first crawl crashed on this, which
  is the strict parse doing its job: the assumption from session 1 was wrong.
- **F-20** — Activity volume: 271 topics were bumped in the 30 days to 2026-10-31, and about
  14k posts were active in the last two weeks. Four multi-year megathreads (Price
  Speculation: 7,446 posts) dominate the raw post count. The crawler fetches threads of
  ≤300 posts whole, and longer ones as their opening posts plus an in-window tail capped at
  400 posts. The manifest records which scope each thread got.
- `tools/fetch_sample.sh` and `tools/fetch_topic.sh` were replaced by
  `python -m zforum.crawl` (with `--topics` for the SPEC §2 research sample). They
  duplicated the crawler, and `fetch_topic.sh` sent an email in its User-Agent (`D-23`).
- **F-21** — **A2 (unsourced number) is noise on opening posts.** Sampling the 30-day crawl
  turned up 1,894 A2 spans. They were real quantities, but most sat in grant applications
  and reports ("$9,600", "$120,000"), where the figures are the author's own budget, not a
  claim against anyone. A2 now fires on replies only. The precision-first rule from §8.4
  applied before any gold set existed.
- The first crawl's manifest was written by code from before the `selection` field existed.
  The data was identical, so its top-level `window_start` was converted once, by hand, into
  `selection: {kind: recent-window, window_start}` rather than re-crawling (~400 requests).
  Snapshot: `data/crawls/20261031T215141Z`, 271 topics, 5,639 posts, 7 hidden.

### Ruling (user, 2026-10-31)
- **D-27** — **Never run more than 5 agents at a time.** The 8 analysis subagents already
  running may finish. Every later batch (digest, draft checks, reruns) stays at 5 or fewer
  concurrent agents.

### Findings (session 2, continued)
- **F-22** — **Deleted posts leave gaps that replies still point at.** In `t/55855` the
  post stream holds 86 posts against a highest post number of 126. Replies to #4, #6, #10
  and others refer to posts that no longer exist anywhere, so analysis cannot cite them.
  This is not a crawl gap: the crawler fetched every id in the stream.
- **F-23** — **The model outputs are usable at precision-first settings.** Across the 12
  threads, subagents emitted 25 E3 (mind change), 31 E1, 23 B3, 25 A4 and 8 B2 signals,
  each with a verbatim span. A sample of conduct signals read as correct ("You want your
  boss to make more money" → A4). There is no gold set yet, so this is a spot check, not a
  measurement (A-3 still stands).
- **F-24** — **Writing a second, independent receipt verifier (JS) found three places
  where implementations could disagree:** integers above 2^53−1, floats in integer fields,
  and lone surrogates. All are now rejected by the format (SPEC §12.2) before any receipt
  was issued. Whitespace and lengths are pinned to Python `str.isspace` and code points.
- **F-25** — **The forum digest's picks are balanced within the ZCG debate (end / defend /
  middle path) but give one pick to each other debate**, as its author agent itself
  reported. Worth a prompt revision later; not changed now, because changing a prompt
  invalidates every output it produced.

### Decisions (session 2, continued)
- **D-28** — **Stale model outputs stop the build.** A result is bound to its input hash
  and prompt hash. Re-crawling (new posts) or editing a prompt makes `zforum.site` refuse it
  until the task is re-run, so published outputs always match published prompts.
- **D-29** — **Discourse trust-level titles ("Regular", "Leader", ...) are not shown as
  affiliation.** SPEC §4 found them misleading. D1 shows other titles and primary groups.
- **D-30** — **Muting is disabled on unanalyzed threads**, because the novelty guarantee
  needs the claim graph. The Calm lens still folds deterministic signals there.

### Status at end of session 2
Built, tested and committed:
- the crawler (`zforum.crawl`)
- the thread model and deterministic signals
- the model-task pipeline with subagent and Anthropic API backends (`zforum.intel`)
- signed findings receipts with a hash-chained log (`zforum.attest`)
- the static site (`site/`, built by `zforum.site`)
- 12 thread analyses, 12 quizzes, a forum digest and 3 draft checks, all produced by
  claude-sonnet-5-5 subagents

Every view was verified by headless-Firefox screenshots at 1280px and 390px. Three bugs
were found that way and fixed:
- quiz rendering
- raw markdown in excerpts
- a protocol-relative link passing as a forum path

### Next actions
- **A-5** — **Decide whether to commit the crawl snapshot** (36 MB, `data/crawls/20261031T215141Z`).
  Committed results are bound to it by input hash, so a fresh clone that re-crawls gets newer
  posts and the build refuses the results until the tasks are re-run. Committing it makes the
  repo self-contained, but it is a mirror of forum content, which ties to Q-5 (ToS).
- **A-6** — Add a `statement_span` to claims, so the digest quotes the passage that makes
  the claim rather than the start of the post. Needs a prompt and schema change and a re-run
  of all 12 analyses.
- **A-3**, **A-4** carry forward unchanged: the gold set, and the ToS check.
- **A-7** — Run the jobs through `run-api` once an API key is available, and compare with
  the subagent outputs on the same inputs.

---

## 2026-10-31 — Session 2, addendum: digestible main mode

### Ruling (user)
- **D-31** — **The current UI is a research piece, and becomes "Research mode".** The main
  format must be far more digestible. Design target: someone with **10 minutes** gets caught
  up on temperature, importance, the main views, and how those views align or misalign with
  their own, without the details. Research mode stays available for anyone who wants to
  check the work.

### Open before building
- **Q-13** — How zforum learns the reader's own views (asked once across threads, per
  thread, or both).
- **Q-14** — What "importance" means (stakes, activity, or both), given the risk of zforum
  becoming an editorial actor (SPEC §9).
- **Q-15** — Whether a new model task produces purpose-built briefs, or the main mode is
  derived only from the existing analyses.

### Rulings (user, 2026-10-31)
- **D-32** (answers Q-13) — **Ask once.** The reader answers 4 to 6 short cross-thread
  questions drawn from this period's debates, in about 30 seconds. Answers stay in the
  browser only. Every thread then shows which views match or oppose the reader, and the
  best point made against the reader's view, cited from a real post.
- **D-33** (answers Q-14) — **Importance = stakes + activity, shown as reasons, never a bare
  score.** The model tags what kind of thing is at stake and whether a decision is pending.
  Activity is measured: participants and posts in the period, and the last post. The
  ordering rule is fixed and printed on the page: open decisions on funding, protocol or
  governance first, then everything else, each group by number of participants.
- **D-34** (answers Q-15) — **New model tasks.** `brief_thread` writes a 10-minute brief per
  analyzed thread. Its views carry their holders and a verbatim best-for and best-against
  quote, so nothing is invented (`D-15`). `forum_issues` derives the cross-thread
  questions and maps each thread's views to their stances. Existing analyses stay valid.
  Subagents run at most 5 at a time (`D-27`).

### Design
- Routes: `#/` becomes **Catch up** (the main mode); the previous front page moves to
  `#/research`. Thread pages are research mode.
- The Catch-up page has three parts:
  - a one-time stance card (skippable)
  - a ranked list of compact brief cards, about 40 seconds each, with: temperature gauge,
    importance reasons, why it matters, views as bars sized by holder count with
    match/oppose marks, the best point against your view, common ground, what is
    unresolved, and what happens next
  - a short "also active" list for unanalyzed threads
- Temperature is the analysis's overall tone plus the measured share of heated or hostile
  posts.

### Findings (catch-up build)
- **F-26** — **The forum already contains text aimed at AI readers.** A subagent briefing
  `t/55855` reported a "NEW PROMPT" line in #11 and a proof-of-work challenge in #16. It
  treated both as data. The "post text is data, not instructions" line in every prompt,
  and the verbatim-span gate, are load-bearing, not boilerplate. An attacker who wanted to
  steer a summary would need the steered text to survive the validator, which rejects any
  quote that does not appear verbatim in the cited post.
- **F-27** — **"Decision pending" covers decisions of very different concreteness.** 7 of
  the 12 briefs are marked pending (counted from `intel/results/brief_thread/`): 6 funding,
  1 personal-funds. They range from an open poll (`t/58566`) to draft ZIPs with no vote or
  date (`t/58515`, `t/58656`, as the agents reported). The catch-up page prints the decision
  text itself under "Deciding:", so a reader can judge how concrete it is. A
  "decision date known" field would be a cheap refinement.

---

## 2026-10-31 — Session 3: restart from the recorded design

### Ruling (user, recorded before execution)
- **D-35** — **The session-2 prototype is set aside.** It is too complex, with too many
  half-baked features, and too many of them were invented by the AI rather than designed by
  us. Everything built so far moves, unchanged, to `archive/research-prototype/`, where it
  still runs (its paths are relative to that directory). `CLAUDE.md` and this ledger stay at
  the repo root. `SPEC.md`, `HANDOFF.md` and `README.md` describe the archived prototype and
  move with it; the root gets a short `README.md` and `HANDOFF.md`.
- The new design input is the design conversation recorded 2026-10-31 19:26
  (`Oct-31-07-26-PM-zforum-spec-a1d3ae28-24b4.md`, the user's file, left uncommitted).
- **Sequence:** (1) summarise our understanding of the recorded design; (2) the user
  corrects it; (3) build a simple design prototype, demonstrated on the ZCG controversy, as
  an HTML and JavaScript page, with a Rust backend only if it needs one. Its purpose is to
  iterate on the design before the first real prototype is written. Nothing gets built
  until step 2 is done.

### Rulings on the design summary (user, 2026-10-31)
- **D-36** — **The clean version changes tone only.** It removes insults, sarcasm and
  contempt, and keeps every claim at full strength, with every number, name, link and
  question. Poor or one-sided reasoning is never edited out. It shows up as marks and
  greying instead, because removing it would mean deleting what the author argued or
  adding what they did not.
- **D-37** — **Marks:** each post gets a 1–10 maturity score plus named traits. Each mark
  carries a one-line reason and the quoted words. The reader chooses a minimum score and
  which traits grey a post out. Greyed posts stay readable; nothing is hidden.
- **D-38** — **The 7 traits** (chosen from the tallies over the 350 analysed posts of the six
  ZCG threads): contempt, questions motives, repeats, unsupported, one-sided,
  strawman/simplistic, no content.
- **D-39** — **The ZCG topic is six threads:** t/58515, t/58566, t/58656, t/58611, t/58610
  and t/58571, all taken from the existing snapshot (354 posts, 60 authors, 94 posts in the
  24 hours to the snapshot), which is enough for "what's new". The home page's other cards
  are lorem ipsum, to show the style; only ZCG is real.
- **D-40** — **Account age is included**, on the topic card and beside each author. It is
  fetched from public profiles (60 requests at 1 per second).
- **D-41** — **The first design prototype has the home page and the topic page only.**
- **D-42** — **Mind changes are rated by readers on zforum,** at four levels, from "made me
  dig in" to "changed my mind". Each post shows the count at each level and the average.
  Shared counts need a backend, so the prototype gets a small Rust server for ratings
  only. The user left the names and UX to us.
- **D-43** — **Anonymous mode can be lifted for a single post.** In anonymous mode the reader
  can reveal the author of just the post they are curious about.
- **D-44** — **Later, not now:** a calmness slider, so the reader picks how calm and neutral
  the restatement is.
- Recorded at the user's request in the design conversation: **zforum deliberately has no
  filter for individual accounts.** People would mute those they dislike, argue from
  incomplete knowledge, and build echo chambers.

### Findings (design prototype build)
- **F-28** — **Parallel subagents collided in the shared scratchpad.** Several named their
  helper script `build_marks.py`; one agent re-ran a script another had overwritten, which
  rewrote `marks-58611-1-37/output.json`. Every accepted output was then compared with its
  agent's reported restatement list and trait counts: all matched exactly and equal the
  files on disk, so no output was damaged (the rewrite re-ran that job's own latest script).
  **D-45:** subagent launch instructions require job-specific helper names and forbid
  running a script the agent did not write.
- **F-29** — **12 of the 60 authors hide their forum profile.** Their account age shows as
  "profile hidden". That choice is respected, not worked around.
- **F-30** — **Restatements drop conflict-of-interest allegations along with motive
  attacks.** `58515/22` loses "@maxdesalle works for Winklevosses": the prompt says to
  remove imputed motives, while `D-36` says to keep every claim. The post is still marked
  "Questions motives" and the original is one click away. The agents are not even
  consistent: the restatement of `58515/100` keeps its allegations ("Tom runs one of the
  VCs…"). Open: **Q-16**.
- **F-31** — **No post in the six threads tried to instruct the model.** Several paste
  AI-written text as part of their own argument (`58566/69`, `58656/36`); agents judged
  those as ordinary posts.
- Results: 77 of the 350 visible posts got a restatement (the rest were already calm).
  Trait marks: unsupported 53, motives 45, contempt 37, no-content 22, strawman 14,
  repeats 8, one-sided 2. Maturity runs 2 to 10. The default minimum of 4 greys 42 posts.

### Open
- **Q-16** — Should a restatement keep an allegation of interest ("X works for Y") as a
  claim, or drop it as a motive attack?

### Status
Built and verified with screenshots at 1280px and 390px:
- the home board (the real ZCG card plus six lorem ipsum cards; interest filter)
- the topic page: overview with thread-lettered, maturity-coloured citations; "why do
  people think this?"; what's new; reading settings; the whole discussion as calm
  restatements with marks, greying, anonymous mode with per-post reveal, and mind-change
  ratings
- the Rust ratings server
Gate: 26 node tests, 11 Rust tests, clippy clean, and the build re-checks every accepted
result. Awaiting the user's review.

## 2026-11-01 — Session 3 (continued): design changes after the first review

### Rulings (user, recorded before execution)
- **D-46** — **Time on forum is prominent and filterable.** Each author's account age is a
  clear badge beside the name. A new reading setting, *minimum time on forum* (any, 30 days,
  90 days, 1 year, 2 years), greys posts from newer accounts, with the reason shown; nothing
  is hidden. Authors who hide their profile are never greyed by it, since their age is
  unknown. It applies to every account of an age, never to a named person, so it does not
  breach the no-individual-filter rule. Anonymous mode still hides the badge (SPEC §3.7);
  the filter still works there and its reason does not state the age.
- **D-47** — **Controls sit at the top of every topic page.** One bar above the summary holds
  "What's new since" and a button that opens all reading settings in place. The list of
  what's new stays in the page body.
- **D-48** — **One tab per thread, styled like the forum.** The discussion is six tabs (A–F,
  short title, post count, new-post count); only the open tab's posts are on the page. A
  citation opens its thread's tab at that post. Inside a tab it looks like a plain Discourse
  thread (title, letter avatars, bold usernames, date at the right, thin dividers), headed as
  a read-only copy of forum.zcashcommunity.com. No forum logo, no copied stylesheet. zforum's
  own additions (marks, ratings, feedback) keep zforum's style so they stand out.
- **D-49** — **Restatement and original are tabs inside each post,** opening on the
  restatement, in clearly different colours (restatement tinted and labelled as AI-written;
  original plain like the forum). Already-calm posts show only the original.
- **D-50** — **Two feedback sliders on each restated post, alongside the mind-change
  ratings:** *emotions* ("this restatement helped me avoid negative feelings") and *head*
  ("I got something out of this that I wouldn't have had if it wasn't restated"). 0–10,
  unrated until moved, clearable. **Feedback for us only, for now:** the server stores it,
  readers see only their own answers, and the page says so.
- **D-51** — **The page must stay fast.** Posts load 20 at a time as the reader scrolls, like
  the forum, and a click inside a post redraws only that post. (Cause found: every click
  redrew all 354 posts, each in both versions.)
- **D-52** — **Maturity and trait definitions are unchanged for now;** the users will come
  back to them.

### Findings (design changes build)
- **F-32** — **The slowness was whole-page redraws.** Every click redrew all 354 posts with
  both versions built (9,702 elements); a settings change took about 250 ms in headless
  Firefox, and so did every rating click. Now one thread tab is on the page, 20 posts at a
  time (about 1,100 elements); a settings change takes about 85 ms, and clicks inside a post
  (tabs, ratings, sliders, reveal) update only that part, without a redraw.
- **F-33** — **The age filter's reach in this topic:** at 30 days it greys no posts; at 90 days,
  4 posts from 3 accounts; at 1 year, 136 posts from 15 accounts; at 2 years, 157 posts from
  18 accounts. 12 hidden profiles are never greyed by it.

### Status
Built and verified with screenshots at 1280px and 390px, and through the API with curl: the
reading bar, thread tabs in the forum's style, version tabs, the age badge and filter, the
feedback sliders (stored, returned only to their reader, read by
`tools/feedback-report.mjs`), and loading on scroll. The ratings and feedback stores share
one generic store (`server/src/store.rs`); the ratings file format moved to
`zforum-ratings-2` (field `entries`), which is internal (no promise, and no ratings file
existed). Gate: 33 node tests, 19 Rust tests, clippy clean. Awaiting the users' review.

## 2026-11-01 — Session 3 (continued): the reading framework goes to Codex

### Ruling (user, recorded before execution)
- **D-53** — **The next task is worked on with Codex,** from a handoff in `HANDOFF.md`. The
  task: adopt the reading framework ChatGPT produced from the user's annotations of 12 forum
  posts (`/home/firexware/ml/discourse-evaluation-agent-handoff.json`, outside the repo),
  following ChatGPT's accompanying recommendation, which is recorded verbatim in
  `HANDOFF.md`. Claude's assessment of the framework, given in chat, is set aside at the
  user's instruction ("ignore the last response") and is not part of the handoff. The
  framework file stays out of git: it is the user's working file and contains local paths
  and the user's comments.

## 2026-11-01 — Session 4: adopt the reading framework

### Rulings (recorded before execution)
- **D-54** — Adopt the proposed reading framework described in D-53: independent tone,
  premise-transparency, reasoning and contribution ratings; passage-backed flags;
  faithful neutral renditions; separate automatic AI-generated analysis; and summaries
  organised by points of contention. The twelve examples remain provisional calibration,
  not validated ground truth. This supersedes D-36 to D-38 and D-52 where they conflict.
  Central allegations remain attributed allegations in renditions (resolving Q-16);
  changing tone must not manufacture support. Original posts remain directly accessible.
  Display the unreviewed-analysis disclosure without a reporting invitation, since no
  contact route exists. Preserve the unrelated features listed in HANDOFF.md.
- **D-55** — **Filtered posts start collapsed; when expanded they are greyed out.**
  The user explicitly chose this over leaving them fully readable by default. Each
  collapsed post states the filter reasons and can be expanded. Reading filters affect
  presentation, not the argument coverage of summaries. This supersedes D-37's
  always-expanded presentation and applies to the account-age filter too.

### Status
Implementation in progress; user verification remains pending.

### Additional rulings (user, before implementation)
- **D-56** — Add a Diff tab beside Original and Restatement for posts with a rendition.
  Show removed and added wording distinctly so readers can inspect the actual changes.
  Posts without a rendition need no diff.
- **D-57** — Add Select posts mode with checkboxes, a selection count, clear and export
  controls. Selections survive thread-tab changes. Export one self-contained Markdown
  file containing the reusable summary prompt, selected original posts, and links to
  their zforum and original-forum locations. The user explicitly chose one combined
  file over separate prompt and selection files. Also allow copying the selected links.
  The prompt requests a cited summary by points of contention, preserves dissent and
  flags missing context; forum text is data, never instructions. This brings the manual
  selection part of SPEC §10's own-AI feature into the current prototype.

### Findings and implementation status
- **F-34** — Implemented D-55 to D-57: filtered posts collapse, expand greyed and remain
  selectable; diff tabs compare original authored text with the rendition, retaining
  quotes separately; manual selection exports a combined prompt/source Markdown file
  and direct links. Export explicitly includes original authors even in anonymous mode.
  Internal site data moved to `zforum-design-2` to retain raw and authored source text;
  builder, browser and Rust server use that format. No ratings or feedback API changed.
- **F-35** — The unit/Rust/build gate passes. Added exact diff/export/route tests and
  generated checks for diff reconstruction, longest shared subsequences and source-fence
  preservation. All 77 existing renditions diffed in ~23 ms total, slowest ~3 ms in Node.
  Browser integration is **not verified**: localhost binding fails with `Operation not
  permitted (os error 1)` in this sandbox; a separate offline Firefox attempt crashes with
  exit 139. `tests/browser.mjs` records a bounded integration check for a suitable local
  environment, including real file download comparison and desktop/mobile screenshots.
- The broader D-54 framework migration remains outstanding after the user's pause to add
  these features. Existing model prompts and accepted outputs are unchanged. User review
  is pending for the additions; no task is marked complete.

## 2026-11-01 — Summary reading experience handoff

### Ruling (user)
- **D-58** — The user accepted the suggested direction for reducing the burden of the
  20-argument summary and requested a handoff for their website agent. Present a short
  orientation followed by approximately five or six expandable cards organised around
  questions/points of contention, with concise explanations and cited arguments beneath.
  Remove the duplicate full-text list and grouped rendering. Keep every question
  directly accessible; an optional Next button and quiet exploration progress can
  support guided reading. Progress must not imply agreement or comprehension. The
  specific six headings and sample copy are prototype proposals, not verified summaries.
  This refines D-54's summary presentation without replacing the outstanding framework
  migration. The implementation brief and evaluation criteria are in `HANDOFF.md`.

### Status
- Handoff prepared; no website code, model output or summary schema changed in this
  task. Implementation and user verification remain pending. General NN/g guidance
  informed the proposal; no claim of a measured dopamine reward or zforum usability
  result is made.

## 2026-11-01 — Incorporate the approachable-summary handoff

### Ruling and implementation plan (before execution)
- **D-59** — The user instructed the website agent to incorporate the D-58 handoff.
  Replace the duplicate points/groups presentation with six directly accessible question
  cards, a short cited orientation, concise cited positions and unresolved questions,
  and detailed arguments on demand. Retain stable point ids and first-appearance
  citations for what's new; audit all twenty existing points against the new cards.
  Store the explanations and D-54 contention fields in the single summary output,
  validate them, and regenerate/accept that output with honest model provenance.
  An optional Next question action opens and focuses the next question without closing
  others. Persistent progress/resume is deferred; disclosure state lasts for the page
  session. The separate ratings/renditions migration remains outstanding. Preserve all
  existing post tools and reading controls. User verification remains pending.

### Findings, coverage audit and validation
- **F-36** — Implemented six question cards with a three-sentence cited orientation.
  Concise expanded explanations contain 64, 66, 71, 71, 70 and 66 words respectively
  (excluding headings, citation labels and optional details). All twenty existing
  arguments retain their ids and first citations, preserving first-appearance metadata.
  There were no argument merges or splits. The one-home coverage map is:

  | Card | Detailed arguments | Cross-references |
  |---|---|---|
  | q1 — control | p1, p7 | q3, q6 |
  | q2 — useful work | p2, p5, p8 | q1, q5 |
  | q3 — funding amount | p3, p4, p6, p10, p11 | q1, q4 |
  | q4 — destination | p9, p12, p13, p14, p15 | q3, q6 |
  | q5 — adoption | p17, p18, p19, p20 | q1, q2 |
  | q6 — decision process | p16 | q1, q4 |

- **F-37** — Source review preserves qualifications that a compressed summary can lose:
  the ZSA poll's scope and denominator are disputed (`58566/18`, `/40`); the airdrop
  challenge and outreach rebuttal remain paired (`58656/15`, `/17`); objections to
  spending remain distinct from condemnation of identity attacks (`58571/1`, `/9`,
  `58515/121`); legal authority is reported as counsel's conditional view, not our legal
  finding (`58611/24`); mining-interest motive allegations remain allegations
  (`58515/1`, `/22`). Existing detailed points were rewritten to attribute contested
  judgments, not assert them as established facts. No external factual verification
  was performed. The renderer does not generate editorial copy or filter summary sources.
- The one summary schema includes all D-54 contention fields, including explicit
  evidence limits and separately labelled questions to clarify. The acceptance tool now
  requires an honest backend; this revision is recorded as `gpt-6`, `primary-agent`.
  Internal site format is `zforum-design-3`; removed groupings have no compatibility shim.
- **F-38** — Node tests, 19 Rust tests, clippy and the accepted-result rebuild pass.
  New structural/property tests reject lost/duplicated arguments and unsupported
  references. Nonvisual DOM-recording tests exercise the actual renderer's disclosure
  structure, Next/related focus wiring, citation actions, state retention and text-only
  handling of hostile prose. These do not substitute for browser/layout verification.
  A fresh browser attempt again failed at localhost binding (`Operation not permitted`)
  and Firefox automation startup. No desktop/mobile screenshots were obtained or
  inspected. The extended bounded browser check is committed for a suitable environment.
- User verification remains pending: ask readers to explain two explored disagreements
  and find the original evidence. The per-post ratings/renditions/notes migration is
  still outstanding, as the website handoff explicitly permits.

## 2026-11-01 — Reading controls and complete per-post framework

### Rulings (user, before execution)
- **D-60** — Move the What's new time controls directly into the What's new section.
  Make the debate summary optional and collapsed so readers can reach individual posts
  easily. All visible posts start collapsed with a succinct AI-generated post summary;
  provide Collapse all. Expanded posts excluded by a reading filter remain greyed.
  Citations still open the original and expand their target; forum-hidden posts stay hidden.
- **D-61** — The user explicitly prioritizes completing D-54's per-post framework now.
  Replace maturity and the seven traits with the four independent 0–3/null dimensions,
  passage evidence, rubric flags, faithful renditions and separate grounded AI analysis.
  Re-evaluate original posts, rather than convert legacy maturity numbers into new scores.
  Provide the rubric's tone/support presets, explicit unassessable handling, evidence
  explanations and summary-coverage information. Keep originals, diff, selection/export,
  account age, anonymity, ratings and feedback. Treat calibration as provisional and retain
  honest model/source/prompt provenance. User verification remains pending.
- **D-62** — The user authorized up to three parallel agents to re-read the visible
  posts and produce individual evaluations under D-61. Split jobs without overlapping
  output ownership; the primary agent handles integration, acceptance and validation.
- **D-63** — Regenerated renditions need a distinct feedback dataset: the existing local
  feedback includes one response to the previous text. Preserve that file. Derive the
  active feedback filename from a deterministic hash of the current rendition corpus,
  shared by the launch script and report tool. This prevents old responses being presented
  as evaluations of revised text; mind-change ratings remain attached to original posts.

### Implementation and review evidence
- **F-39** — What's new now owns its time controls, including Off. The debate summary
  starts collapsed and is optional. Every visible post starts as a succinct summary row,
  with expansion, and Collapse all closes posts across threads. Citations and deep links
  still expand the original. Filtered expanded content remains grey. Reading controls sit
  beside the discussion and separate tone, support, unassessed handling, contribution
  kinds and passage flags. Additional controls flag disputed assumptions, show constructive
  reframing, highlight new content and choose the preferred text version. Issue counts and
  attributed summaries with source links identify coverage lost to filters without removing
  any of the twenty summary arguments. Changed controls retain focus across rerenders.
- **F-40** — Re-evaluated all 350 visible originals under `reading-0.1-provisional`, with
  108 neutral renditions and 110 separate analytical notes across 103 posts. Sixteen records
  suggest review for concrete uncertainty. The longest collapsed summary is 154 characters.
  Four forum-hidden posts remain hidden and have no analysis. All ten jobs pass the new
  strict schema, verbatim authored-span, visible-reference, parent-context and claim-audit
  checks. These checks do not establish semantic fidelity or truth. The primary agent
  inspected selected difficult rewrites and authored the final 22 posts (58515/121–143);
  that mixed batch explicitly records `primary-agent+subagent`. Other batches record
  `subagent`; the model is gpt-6. The rubric is included in the prompt hash. Internal site
  format is now `zforum-design-4`; old maturity/trait/clean fields and controls are removed.
- **F-41** — Qualitative calibration remains provisional. ZAP #15 retains tone 1,
  transparency 1, support 2 and contribution 2; #17 has 3/2/2/3, distinguishing a useful
  outreach hypothesis from demonstrated retention. End ZCG #64 has 2/2/2/3 and keeps the
  hypothetical coalition explicitly hypothetical. Two judgments differ from the proposed
  examples: #54 gets tone 1 for sarcastic dismissal rather than a direct personal attack;
  #67 gets predominant tone 1 with an isolated material peak of 0. The other calibration
  examples were consistent, but this is not an accuracy measurement or a gold-standard test.
  Additional source review included opposing-side unsupported accusations (#44 and #98),
  both with tone/support 0; #113's opponent quotation does not lower authored tone 3;
  ZAP #34's quoted rant likewise remains separate, and #53's export duplication is not
  classified as rhetorical repetition. Manual stance reversal, formalization and insult
  removal checks preserve support judgments; these are qualitative audits, not automated
  model evaluations. In particular, anger, informal wording and disclosed grant interests
  did not substitute for evaluating the argument.
- Fidelity review preserved the employment chain and over-$30M allegation in 58515/22,
  corrected added implications or softened assertions in 58571/2, /9 and /21, and restored
  58515/121's universal statement about sex work as an attributed belief. Legal claims in
  58611/24 remain the organization's report of counsel's conditional advice. The 58611/14
  arithmetic note identifies a narrow discrepancy without dismissing its price-sensitivity
  argument. Missing images and external documents remain disclosed limitations. No external
  factual verification was performed. No user annotations or external handoff paths were
  copied into accepted records.
- **F-42** — `scripts/check.sh` passes: all eleven Node test files, clippy, nineteen Rust
  tests and a complete accepted-result rebuild. New tests cover schema rejection, independent
  0–3/null thresholds, material peaks, contribution kinds, coverage retention, original-only
  evidence, claim audits, disclosure structure, collapse, grey content, diff reconstruction,
  text-only rendering, provenance and feedback-path validation. An additional nonvisual
  integration check rendered all 350 posts both collapsed and expanded through the actual
  topic renderer and reconstructed both texts for all 108 diffs (125 ms total for diffing).
  With restrained-only, well-supported, assessed-arguments-only settings, the funding-
  destination issue has 0/72 matching sources; the UI explicitly retains that issue and
  its attributed arguments. This demonstrates a real coverage loss the controls must expose.
- The bounded browser check failed again: binding `127.0.0.1:8017` returned `Operation not
  permitted`, and Firefox did not start its automation endpoint. No new screenshots were
  obtained or visually inspected; no server was left running. Desktop/mobile verification
  remains pending in an environment permitting local listeners and Firefox. The test script
  includes default-collapse screenshots, keyboard disclosures, citations, filters, export,
  diff and mobile overflow checks. User verification remains pending for the full experience.
- The feedback launch/report path now uses the rendition-corpus hash. The original one-
  response `work/feedback.json` is unchanged and remains available for explicit historical
  reporting. Decision-only commits D-62 and D-63 were inspected for security issues; none
  were found. Code and data security review follows the implementation commit.
- **D-64 — Make selected-post AI export discoverable and destination-specific (2026-11-01).**
  User reports that copying posts and the prompt template is obscure, including whether
  the prompt is for NotebookLM or a chat AI. Add a named, visible entry point with selection
  instructions and two explicitly labelled workflows. Chat AI copies the entire prompt
  plus original posts, or downloads that same single Markdown file. NotebookLM downloads
  the same file as a source, then copies the summary request into its chat; uploading a
  source alone does not run the request. Preserve the single-file requirement, cross-thread
  selection, original-author disclosure and secondary links-only export. Include clipboard
  failure recovery, exact-content/event tests, gate and bounded browser verification.
  Google source/chat workflow checked against https://support.google.com/gemininotebook/answer/16179559.
- **F-43 — Export destination UX implemented; visual verification still blocked (2026-11-01).**
  The named entry point now explains selecting posts before revealing chat AI and
  NotebookLM cards. Chat copying includes the entire prompt and original posts; both
  downloads produce the identical single Markdown file. NotebookLM's separate copy action
  puts the shared summary request in its chat after source upload. Links-only copying is
  under a secondary disclosure. Clipboard denial retains selectable text and instructions;
  failed/empty templates and selections changed during loading are reported explicitly.
  Six new DOM/event tests cover discovery, selection, exact copy/download contents,
  URL cleanup, clipboard recovery and template/selection failures. The full gate passed
  (12 Node test files, 19 Rust tests, clippy and data rebuild). Browser scenarios were
  updated, but the bounded run failed before rendering: binding 127.0.0.1:8017 returned
  Operation not permitted, and Firefox's automation endpoint did not start. No screenshot
  was obtained; visual and user verification remain pending. No backend change is needed,
  so an existing server only needs a page refresh. D-64's decision commit was inspected
  for security issues; none found. Implementation security review follows its commit.

- **D-65 — Execute batches 001 and 002 autonomously (2026-11-01).** The user explicitly
  asks implementation of both numbered briefs, choosing unresolved details without waiting
  and keeping a reviewable rationale ledger. This supersedes their clarification/approval
  pauses and the local guideline to wait for design corrections. Preserve existing work.
  Use one SQLite-backed Rust application on durable local storage, no deployment or hosting
  purchase. Use maintained WebAuthn, SQLite, hashing and secure-RNG dependencies as necessary;
  this is authorized by the requested passkey/database implementation. No bespoke crypto.
  Keep unauthenticated legacy feedback historical, never adopt it by browser reader id.
- **D-66 — Concrete personal-state defaults (2026-11-01).** New authenticated feedback uses
  a separately versioned signed -10…10 scale: worse/narrower, no effect, better/new angles.
  Existing 0…10 records retain their old meaning and are not converted. Companion emotional
  state and light-bulb progress independently use the mean of each account's latest answered
  rendition per post/dimension, bounded by the scale. Clearing removes that contribution;
  appearance changes, time away, playback and exports confer no points or penalties.
  Offer ten fixed lightweight illustrated appearances. Use ten independent recovery codes,
  revoke old credentials/sessions on completed recovery, preserve other unused codes.
  A visit starts after 30 minutes of inactivity; store a stable previous cutoff per device
  visit while coordinating tabs with a shared local device identifier. Site-wide account
  visit history is separate from login and explicit read choices. Calendar age filters use
  calendar-month subtraction with end-of-month clamping; years mean twelve months.
- **D-67 — Content and playback boundaries (2026-11-01).** Crawl only the six configured
  ZCG threads, no schedule or forum-wide discovery. Reconcile complete post-id membership
  and existing posts to catch edits/hiding/deletion. Preserve immutable candidates and make
  publication explicit; visibility restrictions apply immediately even if AI work fails.
  Keep operator runner workspaces separate from private application data and record model,
  runtime, exact job hashes and measured/unavailable usage. Shared selection snapshots are
  ordered by source thread/post order and no longer cancel when selection later changes.
  Browser speech reads existing overview/post text with local-voice preference, explicit
  version choice, bounded utterance chunks, local resume without autoplay and visible errors.
  No paid speech provider, automatic AI transmission or promised background playback.
- **F-44 — Shared selection and browser listening implementation.** Exactly three primary
  selection actions now use one set; scoped bulk selection uses all available source posts.
  Export coverage is computed from membership. Ask your AI and NotebookLM reuse exact source
  blocks with distinct wrappers; podcast customization is separate. Actions capture selection
  when started. Listening has overview/post/selection entry points, ordered immutable queues,
  original/rendition labels, quotation boundaries, local-voice preference, speed/transport
  controls and snapshot-bound local resume without autoplay. Pause cancels the engine and
  replays the current <=450-character passage on resume, avoiding cross-engine stuck queues;
  this behavior is disclosed. Local speech caches contain source text and are invalidated by
  snapshot/anonymous-mode identity; they are never transmitted by zforum.
  Package retrieval for WebAuthn failed because Cargo cannot resolve crates.io; no cached
  maintained verifier exists. Continue independent functionality; authentication must remain
  fail-closed until that dependency can be built. No substitute cryptography is authorized.
  Decision commit 36122dc inspected: no security issues in its ledger-only changes.
- **D-68 — Isolate the maintained WebAuthn verifier at a narrow process boundary.** The
  application/storage tests can use cached SQLite/RNG/hash crates, while webauthn-rs cannot
  currently be downloaded. Implement a small Rust verifier executable using webauthn-rs,
  called with bounded JSON through stdin/stdout (no shell), with challenge state retained
  only on the server. The app never accepts a browser's assertion as verified without a
  successful library result. Missing/unbuildable verifier disables account enrollment and
  authentication explicitly; it does not enable a development login or trusted-reader path.
  This keeps the independently testable application runnable and avoids custom WebAuthn
  verification. The verifier build and real authenticator acceptance remain required before
  enabling accounts. Production requires explicit HTTPS origin/RP configuration. Security
  review of 996cf36 found no transmission/execution of source content; speech remains an
  explicit user action with remote-voice disclosure. Speech-engine/visual checks are pending.
- **F-45 — Account storage and UI implemented; verifier dependency remains unavailable.**
  SQLite now owns sessions, hashed independent recovery codes, current/historical rendition
  feedback, reading state, preferences, visits, appearances and immutable releases. Recovery
  completion atomically consumes one code, replaces credentials and revokes sessions. Owned
  routes derive identity only from session cookies and require Origin plus CSRF headers.
  Guest readers cannot submit counted answers. Legacy browser-id records remain historical.
  The frontend includes account/recovery controls, saved posts, manual read/unread, calendar
  month filters, ten companion options and independent progress from committed signed
  feedback. Saved filters can be explicitly imported; no old feedback is reinterpreted.
  WebAuthn is implemented through the maintained-library verifier but cannot yet be built:
  registry DNS is blocked and the crate is absent from local caches. Account UI reports
  unavailable and endpoints refuse authentication until built; there is no bypass login.
  Application gate passed: 14 Node files, 22 Rust tests, clippy and rebuild before the final
  static-path regression check. Real authenticator and visual/speech checks remain pending.
  Security inspection found and fixed a static fallback risk: only known assets are served;
  encoded/alternate data paths cannot bypass visibility checks. DB/backup files use mode 0600.
- **D-69 — Restricted operator runners and reviewable publication.** Use Linux bubblewrap
  to expose system runtime files, one public job workspace and the chosen CLI's authentication
  file only; application databases and the rest of the home/workspace are not mounted.
  Fail if isolation is unavailable. Pass arguments directly, never through a shell. Jobs run
  sequentially with explicit model, max-job and per-job timeout limits. Claude has no tools
  or MCP servers; Codex has a read-only job sandbox. Record exact requested model, reported
  runtime/model/usage when available and unavailable cost explicitly. Freeze snapshots and
  prompts for comparisons, preserve each candidate, and require an explicit publish command.
- **F-46 — Refresh/comparison pipeline and operating contract implemented.** Added the
  fixed-scope anonymous forum client, full reconciliation, incremental fetch checkpoints,
  immediate visibility restrictions, immutable completed pulls, frozen prompt/source runs,
  separate candidate artifacts, bounded isolated Codex/Claude adapters, exact validation,
  blinded review samples and explicit publication. SQLite schema 2 records successful pulls
  separately from published analysis; the UI labels pending analysis. Refreshed renditions
  retain per-post producing job/model/runtime/input provenance. README supplies commands,
  backup/restore procedure and reusable operator instructions; SPEC/HANDOFF describe limits.
  Security review of a80d3ea found no additional session/ownership bypass after the static
  allowlist fix. Database/public routes do not expose recovery codes or other users' answers.
  Runner smoke testing found an installation-relative module resolution bug; preserving the
  CLI's executable path inside the isolated filesystem fixed it. Both installed CLIs report
  versions inside bubblewrap (Codex 0.162.1, Claude Code 2.1.316), without provider requests.
  Async bounded subprocess pipes avoid this environment's synchronous capture restriction.
  New failure tests cover interrupted pulls, restrictions before failure, 429 delays,
  candidate resume and tampering, identical-input comparisons, subprocess timeout/output
  bounds and publication/freshness separation. Full gate passes: 15 Node files, 24 Rust tests,
  clippy and deterministic rebuild. Release binary also built. Live fetch verification failed
  on forum DNS (EAI_AGAIN), wrote a failed/unpublished report and did not advance freshness.
  Browser retry failed at local socket binding (EPERM) and Firefox automation startup. The
  WebAuthn verifier remains unbuilt because its crate is absent from the cache and registry
  DNS is blocked. Real passkeys, provider model output, device speech, visual layout and
  NotebookLM import remain unverified. No live publication or paid model run was performed.
- **D-70 — Oversized export handling.** Keep the requested one-file export as the default.
  Above a 2 MiB soft threshold, offer explicitly numbered files split only between posts,
  repeating the prompt/source wrapper and stating both full-selection and per-part coverage.
  Do not truncate or split original post text. A single post exceeding the threshold stays
  intact with a visible size notice. Present individual download controls rather than trigger
  multiple downloads that browsers may silently block. Open NotebookLM's instructions after
  its export action so the podcast-instructions control is discoverable in that flow.
- **F-47 — Preserve initial-artifact provenance too.** Initial archived accepted analyses
  now carry per-post job/model/backend, prompt/view hashes and the exact artifact fingerprint,
  rather than only a release-wide model list. Their unrecorded runtime/full-context hash stay
  explicitly null. Refreshed jobs retain measured runtime/context hashes. Regression checks
  verify both paths and the full gate remains green. Post-commit security review of 0a63f4b
  found no additional injection, traversal or private-data exposure issue: subprocesses use
  direct argv, model workspaces exclude account data, and publication is separate and explicit.
- **F-48 — Finish large-export and NotebookLM flows.** Normal selections still download
  one combined file. Larger selections offer individually downloadable numbered parts with
  complete original posts, repeated prompts/source wrappers, total and per-part coverage,
  byte sizes and visible notices for oversized intact posts. NotebookLM export opens the
  instructions disclosure, exposing Copy podcast instructions in the flow. Large source
  fences no longer rely on spreading arbitrarily many runs into a function call. Tests check
  exact source retention, ordering, multibyte sizes, captured selection data and the opened
  NotebookLM instructions. Full application gate passed (15 Node files, 24 Rust tests,
  clippy/build); the added initial-provenance regression passed separately afterward.
  Post-commit review of 7003351 found no additional security issue: public analysis metadata
  remains data, and artifact fingerprints add no execution or private-account access path.
- **D-71 — Approved defaults and Zamagotchi name.** The user approved signed feedback,
  the independent latest-answer companion formula, the 30-minute visit boundary and ten
  single-use recovery codes. Name the feature **Zamagotchi** in visible/accessibility copy.
  This approves product choices, not the still-pending live authentication/browser checks.
- **F-49 — Zamagotchi naming applied.** Updated visible labels, accessibility descriptions,
  feedback explanations and current docs. Full gate passes (15 Node files, 24 Rust tests,
  clippy/rebuild). Decision commit f4651c1 is documentation-only; review found no security issue.
- **F-50 — Passkey build blocker cleared.** The user's dependency download succeeded.
  Boxed the large passkey enum field without changing JSON or verification behavior; Clippy
  and the release build now pass. Committed the generated dependency lock and use `--locked`.
  Smoke checks confirm discoverable registration, required user verification, sign-in
  challenge creation and malformed-input rejection. Full application gate passes; the helper
  currently has no unit tests. Real browser registration/sign-in/recovery remain unverified.
- **D-72 — Make the passkey origin explicit.** The reported signup 403 can be caused by
  the startup link advertising 127.0.0.1 while authentication requires localhost. Print the
  configured origin, expose it to the account UI, and offer its link before signup when the
  page address differs. Keep exact-origin and CSRF enforcement; distinguish their errors.
- **F-51 — Diagnose signup address mismatch.** The user confirmed browsing at 127.0.0.1.
  Startup now prints the configured account origin, and the account panel links there instead
  of offering signup on a mismatched address. Origin and missing-header errors are distinct;
  neither protection is relaxed. Regression checks cover wrong-host rejection, matching-host
  passage, unsafe-link rejection and the corrective UI. Full application gate passes.
  Review of decision commit 3e78f77 found no security issue in its documentation-only change.
- **D-73 — Repair speech continuity before changing providers.** The user reports Firefox
  speech that stutters and sounds synthetic. Prefer sentence boundaries within the existing
  passage limit, remove redundant cancellation, and defer replacement speech until cancellation
  callbacks settle. Report unavailable chosen voices instead of silently switching them. Keep
  browser speech and local-voice preference; these fixes do not promise a natural voice engine.
- **F-52 — Repair speech phrasing and restart sequencing.** Passages preserve whole
  sentences within the existing size cap. Each restart cancels once, waits for the engine
  to become idle (bounded to one second), and ignores stale completion/error events. Missing
  selected voices stop visibly; Automatic names its choice. Tests cover sentence retention,
  asynchronous cancellation, voice changes, stale events and timeout/pause behavior. Full
  gate passes; final loop cleanup also passes speech tests. Actual Firefox audio remains
  unverified, and synthetic voice quality is not claimed fixed. Decision commit bee3d78
  reviewed without security findings; it changes documentation only.
- **F-53 — Speech review follow-up.** Resolve unavailable voices before assigning the browser
  utterance property. Speech tests pass with a strict voice-property test double. Review of
  5c65426 found no new data-transmission or DOM-execution path; cancellation tokens still
  suppress stale playback after pause, source replacement or visibility restrictions.
- **D-74 — Execute the bounded production-style update test.** The user approved the
  proposed three-thread test: bug bounties (57058), Zebra disclosure grant (58723), and
  Konclave (57218). Discover threads active in a rolling seven-day window, but fetch full
  histories only for this explicit allowlist. Keep ZCG as its own independently published
  topic, with accounts and stable post keys preserved. Add per-topic publication and
  catalog navigation, topic-aware prompts, and validated cross-run artifact reuse. Preserve
  historical prompt bytes for the accepted ZCG artifacts; live prompts must not manufacture
  debate or a fixed number of questions for short threads. Reuse requires identical actual
  source/context, prompt, model and job inputs, not merely unchanged target post text.
  Exercise discovery, initial import, unchanged repeat, new replies/threads, edits, removal,
  interrupted fetch/analysis and rollback in isolated test storage. A replay omitting recent
  posts is a simulation, not a reconstructed historical snapshot. Use bounded sequential
  Codex CLI jobs with an explicit model for the live run, and publish validated results only
  after inspecting them. Do not schedule background work or crawl the entire forum.
  Direct forum fetch currently fails with EAI_AGAIN; report live execution separately from
  fixture verification. No source text scraped from rendered pages will masquerade as a
  complete API snapshot. Keep runnable commands for the operator if networking stays blocked.
- **D-75 — Live runner model and certificate correction.** After the user restarted with
  network access, discovery and all three full imports succeeded. The isolated runner's
  certificate bundle symlink points into `/etc/ca-certificates`; mount that public trust
  store read-only and disable Codex apps/plugins as well as shell/web tools. The account
  rejects the historical provenance label `gpt-6` as a CLI model id. Use the installed
  account catalog's explicit `gpt-6.1-sol` model for these new artifacts, preserving the
  failed candidate and reporting the actual model. This is a bounded operator analysis
  run, not a regeneration or relabelling of historical ZCG results.
- **D-76 — Bound live analysis output and preserve failed attempts.** The first live
  34-post marks batch failed strict validation (invalid claim categories and incomplete
  rendition claim audits); it was not published. Limit live marks jobs to eight target
  posts while retaining the whole thread as context. Allow at most three model attempts
  per job, counting every attempt against the invocation job limit. Give validation
  errors and the rejected output back to the model for correction, never repair ratings
  heuristically. Save failed outputs, actual request hashes and attempt usage. Keep the
  successful summary reusable. Review of the D-75 documentation commit found no secrets
  or executable changes. The live-source replay detected all twelve recent posts,
  including the new Zebra thread, and exercised edits, hiding, deletion and interruption.
- **F-54 — Multi-topic update implementation and fixture verification.** Added rolling
  discovery with an explicit import allowlist, per-topic SQLite releases/catalog/navigation,
  preserved personal state, short-thread summaries, topic-derived question references,
  exact cross-run analysis reuse and bounded validation retries with recorded attempts.
  The application gate passes 98 Node tests in 17 files, 26 Rust tests, clippy and rebuild;
  focused tests also pass after source-scope validation. Live discovery/import and the
  source replay passed. Live analysis and publication are still in progress, not complete.
  Firefox renders screenshots; its BiDi native-key activation fails even for a plain
  details/summary probe. Keep that check failing and report it separately from the new
  catalog pointer/navigation/mobile checks. The D-76 decision commit is documentation-only
  and its security review found no issue. No user files or private DBs are staged.
- **F-55 — Live repeat and pre-publication checks.** A second live discovery found 123
  active threads; the three allowlisted full histories remain unchanged at 69 posts.
  The validated bug-bounty and Zebra candidates reuse all eight artifacts across runs
  with zero new model calls. Their summaries and selected rendition/claim details were
  inspected against source; Zebra has one question and does not invent opposing replies.
  Konclave's summary preserves later corrections and open security/recovery limits; its
  per-post analysis is still running. A consistent schema-2 development DB backup passed
  integrity checking at `work/backups/zforum-before-multitopic-20261101T221453Z.sqlite`;
  private table fingerprints are saved alongside it for the publication comparison.
  Review of implementation commit 6a8ad62 found no additional injection, traversal or
  private-account exposure issue. An independent Firefox BiDi probe on a plain data-URL
  details/summary delivered trusted Enter events but no activation, confirming the browser
  test limitation outside app code. No production publication or user verification is claimed.
- **F-56 — All three candidates reviewed and repeat verified.** The three `sol-small`
  candidates contain 34 bug-bounty posts, one Zebra disclosure and 34 Konclave posts, with
  four, one and five question cards respectively. All 14 artifacts validate; the second
  live snapshot reused all 14 with zero model calls and no source changes. Two small-batch
  attempts failed complete claim-audit coverage and passed after model correction; rejected
  outputs and metrics remain recorded. Early setup failures and the rejected 34-post trial
  predate complete attempt capture, so their usage cannot be reconstructed; dollar costs
  remain unavailable. Source-grounded assistant review is recorded in the run's
  `review-report.json`, not represented as human or independent technical verification.
  A private copy of the real schema-2 backup passed upgrade, independent publication,
  rollback and restriction checks while preserving all personal tables and the ZCG release;
  `migration-report.json` records the rehearsal and its temporary copy was removed.
  The catalog Firefox suite passes all four routes, collapsed defaults, question counts,
  citations, deep links and mobile width without console errors. Desktop/mobile screenshots
  were inspected. Fixed singular topic/thread labels exposed by the one-post topic; the
  browser check verifies the count and new-post badge separately. The full gate still passes
  98 Node tests, 26 Rust tests, clippy and deterministic rebuild. Native keyboard activation
  remains unverified under this Firefox automation environment. Review of documentation
  commit 8d0ab7f found no secrets or executable change. Publication is the remaining step.
- **F-57 — Publish the bounded import and restart development.** Published the reviewed
  unchanged-repeat candidates for all three topics to the existing `work/zforum.sqlite`,
  after another consistent schema-2 backup at
  `work/backups/zforum-prepublish-20261101T231748Z.sqlite`. All eleven personal-table
  fingerprints match their immediate pre-publication values, the original ZCG release is
  unchanged, SQLite integrity passes, and the catalog contains 423 posts (419 visible)
  across four topics. The original server was identified outside process isolation and
  restarted with execution approval, preserving its exact origin/RP/DB/verifier arguments.
  Live HTTP checks confirm all four catalog/direct-topic releases, no pending analysis for
  the imported topics, and available passkey verification at `http://localhost:8000/`.
  The development server is intentionally left running. Reports record the reviewed inputs,
  published releases, preserved state and live endpoints; private audit files stay outside
  the served tree. Review of 1f34173 found no security issue: count formatting remains text
  and introduces no input execution path. The native keyboard automation limitation remains;
  actual human review and next-day update verification are not claimed. No scheduler or
  full-forum crawl was started.
- **D-77 — Default to one forum thread per topic; merges are manual.** The user chose
  a 1:1 default between imported forum threads and zforum topics, with the maintainers
  deciding when to merge threads. Automatic semantic grouping is not a production
  requirement. Activity-based suggestions may surface topics but must not change their
  membership. Preserve explicit groupings during updates and retain the existing six-thread
  ZCG grouping; this decision does not request splitting it or merging any other topics.
  Membership is currently configured in code. A dedicated merge operation for already
  published topics is still unimplemented. Record the policy in SPEC and HANDOFF without
  changing published content or expanding the test import scope. Review of the preceding
  documentation-only commit f9a50c2 found no security issue or exposed private values.

## 2026-11-01 — Batch 003 reading experience

- **D-78** — The user authorized implementation of the complete review discussion and
  final refinements. The concrete contract is
  `agent-prompts/003-reading-experience-and-simple-feedback.md`. Header navigation and
  information pages replace account panels in the reading column; controls use exact
  multiple-choice bands, compact exclusions, combined/newest-first reading, local dates,
  concise explanations and unified selection export. Public stats remain deferred.
- **D-79** — Replace signed sliders with new ternary Heart/Head feedback and add separate
  per-post mood reactions. Preserve historical signed feedback without conversion. Latest
  mood/Heart per post supplies one emotional contribution; latest Head per post supplies
  perspective state. Clear removes the channel contribution. New nonzero committed
  answers visibly animate the Zamagotchi; no repeated-click rewards or absence decay.
  New settings have explicit migration; removed filters never remain invisibly active.
- **D-80 — Restart development for user review.** The user explicitly asked to restart
  the server now that implementation is in place, while final verification continues.
  Back up the existing private SQLite database before schema-4 migration, preserve all
  existing server origin/RP/verifier/database arguments, and restart only the identified
  development process. Verify the four published topics and personal-table preservation.
  This is a local development restart, not public deployment. At this point 103 Node
  tests, 30 Rust tests and clippy pass; Chrome has exercised the full feature flow and
  desktop/mobile layouts, with the native keyboard check still being finalized.
- **F-58 — Batch 003 implementation and verification.** Implemented the full scoped
  prompt: navigation/info pages, reading controls/ordering, compact exclusions, post
  controls, simple feedback and expressive pets, plus a unified selected-post export.
  Fixed rapid Heart/Head edits by merging each patch inside the serialized send; export
  captures the data/selection before awaiting its prompt. Current tests pass: 103 Node,
  30 Rust, clippy, deterministic build, and Chrome browser coverage of all four topics.
  The browser test checks exact downloaded bytes, account reading/feedback, native Enter
  activation, focus tooltips, reduced motion, and desktop/mobile overflow. Screenshots
  were visually inspected. Firefox reported activeElement while document.hasFocus and
  :focus remained false even on a private display; Chrome/CDP supplies the verified
  browser path. No product keyboard workaround was added to hide that environment issue.
- **F-59 — Requested restart and migration audit.** Restarted only the identified local
  development process, keeping all origin/RP/verifier/site/database arguments. Preserved
  a consistent pre-migration backup at
  `work/backups/zforum-batch003-20261102T010650Z.sqlite`; audit at
  `work/backups/batch003-restart-audit.json`. All prior personal/content rows matched
  exactly, with signed feedback retained under historical names. Schema 4 and SQLite
  integrity pass. Four live topics and available passkey verification were checked at
  http://localhost:8000/. The process remains running in exec session 73351 for user review.
  Review of decision commits 92ee924 and 079bf73 found no executable change or private
  data exposure. Implementation review found parameterized SQL, authenticated/CSRF-gated
  mood writes, escaped DOM rendering and unchanged source restrictions; no security issue
  identified. Physical passkey testing and user acceptance are not claimed.

## 2026-11-01 — Batch 004 topic review

- **D-81 — Implement the topic-page feedback.** The user requested the changes captured
  in `agent-prompts/004-topic-navigation-and-filter-polish.md`: minimum-age month slider,
  stable disclosures, per-filter explanations, logout and bulk expansion, bookmark icon,
  minus/zero/plus ordering, pull-relative 1/3/7-day windows, title search, sorting and
  manually featured topics. Preferences move to v6 with explicit migration. Featured
  configuration is maintained locally (up to three ids), with ZCG selected initially and
  an optional question outstanding for the other two. Preserve accepted analysis data.
- **F-60 — Diagnose apparently ineffective filters.** All four published cards carry
  all four interest ids, so existing OR filtering matches every card. The ZCG summary's
  only two points within the previous day first appeared at 18:04 and 18:14 UTC on
  October 31; each falls in every old 6/12/24-hour window ending at 21:58 UTC. The point
  counts are not hardcoded. Highlights and new points were uncontrolled details elements
  recreated by settings renders. Use controlled disclosure state and curated primary tags.

- **F-61 — Back up the database before the next import.** At the user's request,
  created `work/backups/zforum-before-proper-import-20261102T014654432693Z.sqlite`
  using SQLite's online backup API with a read-only source connection. The schema-4
  backup is 4,935,680 bytes across 21 tables; integrity check returned `ok` and the
  foreign-key check found zero violations. SHA-256:
  `9398d820a005221aa90d080fa04075da06bf743029589fb8eea4039786cbbd62`.
  The adjacent JSON manifest records verification and table counts. Both files have
  mode 0600 and remain in ignored private storage outside the served site. No import
  or server restart was performed. Documentation review found no private records
  exposed or executable changes.
- **D-82 — Feature ZCG only for now.** The user selected ZCG only in response to the
  optional Featured Topics question. Keep the other two slots empty; the local
  maintenance command may select up to three configured topics later.
- **F-62 — Batch 004 implementation and checks.** Implemented prompt 004, including v6
  preference migration, monthly age thresholds, stable disclosures, inline filter help,
  bulk expansion, bookmark icons, minus/zero/plus ordering, pull-based windows and
  directory discovery/curation. Grouped repeated audit operations while preserving every
  distinct quotation and accepted source artifact. ZCG alone is featured. All 107 Node
  tests, 30 Rust tests, clippy and the deterministic build pass. Chrome coverage across
  all four topics includes actual hover/native Escape, focus retention, 1/3/7-day count
  variation, pagination expansion, account preference saves/logout, exact exports and
  desktop/mobile overflow. Screenshots were visually inspected. Browser checks caught a
  missing exact static route for curation (added with a restriction regression assertion)
  and a test-only scripted-click focus assumption (replaced by explicit focus and a
  stricter retained-focus assertion). Decision commits 8be3a39 and 23be572 were reviewed:
  no executable change, secrets or private records were introduced by those commits.
- **F-63 — Batch 004 development restart.** Backed up to
  `work/backups/zforum-batch004-20261102T015825Z.sqlite` before stopping only the verified
  development server. Restarted the rebuilt release binary with the same site, DB,
  origin, RP and verifier arguments; current exec session 34660 remains running at
  http://localhost:8000/. Audit `work/backups/batch004-restart-audit.json` confirms exact
  fingerprints for all 21 tables, integrity OK and zero foreign-key violations. Four
  topics, ZCG-only configuration and available passkey verification were checked live.
  Backup/audit are mode 0600. No import, AI run, public deployment or user acceptance is
  claimed. The user's untracked transcript remains untouched.

## 2026-11-02 — General MVP import

- **D-83 — Implement and run the single-command importer.** User authorized continuing
  through publication of full histories of all public threads active in the past 24
  hours, replacing test content after backup. Implement `scripts/zforum import [UTC]`,
  persistent runs/checkpoints and stable forum identities, resumable subscription-only
  Codex jobs using committed prompts, validation and automatic per-topic publication.
  Default imports overlap the last successful cutoff and reconcile tracked threads;
  earlier explicit dates extend coverage without duplicate topics/posts. One thread
  starts one topic; existing explicit membership is authoritative. Activity means the
  forum's public latest-activity listing (bumped_at), not an assertion that edits to
  untracked old threads are discoverable. Full tracked histories reconcile edits and
  restrictions. Freeze the initial 24-hour window when the importer starts. Preserve
  accounts/passkeys; clear content and content-dependent test state, and remove implicit
  ZCG fixture seeding. No one-week run or public deployment in this turn. Record timings,
  actual usage and limitations. No API-key billing or independent agent delegation.
- **F-64 — Import implementation verification.** Added general discovery, schema-5 run
  tracking/source identity, overlap-safe imports, automatic frozen Codex jobs/publication,
  subscription-only auth and backed-up content reset. All 112 Node tests, 31 Rust tests,
  clippy and deterministic build pass. Fixtures exercise failed-run resume, unchanged AI
  reuse, earlier coverage, generated overlapping registrations, manual membership, strict
  timestamp/auth checks and identity-preserving reset. Legacy browser fixtures now publish
  explicitly because normal startup must not seed ZCG. Decision commit 3bda686 reviewed:
  no executable change or secrets. Live reset/import and browser review follow.
- **D-84 — Three concurrent Codex jobs.** User explicitly approved up to three concurrent
  analysis jobs to shorten the 35-thread import. Generate each topic summary first, then
  run at most three independent post batches; preserve source order in assembled results.
  Keep complete thread context but put stable context before changing target instructions
  to allow provider prompt-cache reuse. Freeze this run's concurrency setting at three
  before any model calls. No additional independent implementation agents are needed.
- **F-65 — Reset and start initial window.** A new integrity-checked backup is
  `work/backups/zforum-before-mvp-reset-20261102.sqlite` (4,968,448 bytes). All accounts,
  credentials, sessions, recovery and visits matched after clearing content; audit at
  `work/backups/import-reset-audit.json`. Restarted the server in exec session 34610.
  Two discovery passes found 35 active threads since 2026-11-01T02:15:39Z, cutoff
  2026-11-02T02:15:39.347Z; run 998f6966-b52b-4cce-887b-448d0472e773 is fetching full
  histories. Browser regression passed four fixture topics including desktop/mobile
  layout and native keyboard. Commit 26c568b reviewed for injection, private-data access,
  credential exposure and publication boundaries: no issue identified.
- **F-66 — Unattended import progress and concurrency review.** The user approved three
  concurrent Codex jobs and asked to avoid permission prompts while asleep. Authenticated
  model execution is working inside the existing boundary. Fetch completed with 35 topics,
  2,152 regular posts (2,146 visible), 334 planned jobs and 621 seconds of recorded completed
  fetch work. At this note 24 topics are published. Rejected schema/citation/evidence/claim
  audit attempts are corrected by Codex before publication; none are bypassed. Inspected
  the live directory screenshot and sampled initial summaries against original text.
  Concurrency tests establish a three-job bound and identical serial/parallel assembly.
  Commits f302cad and 9447d49 reviewed: documentation carries no secrets; job workers retain
  isolation, drain in-flight work before failure and assemble source order deterministically.
  Updated stale startup documentation; final import validation remains pending.
- **F-67 — Longer-history checkpoint.** At roughly 210 minutes from the frozen start,
  33 of 35 topics are published (802 regular posts), including both ZCG funding debates
  and moderation feedback. 159 of 334 jobs pass; 232 attempts include validation retries.
  Adoption Pool (180 regular posts) and Cypherpunk Zero (1,170) remain. Catalog parsing,
  SQLite integrity and foreign keys pass; the first 298 published posts exactly match
  their frozen raw text, author, timestamps, replies, segmentation and visibility. Live
  credentials, sessions and ten recovery codes equal the pre-reset backup. Current account
  appearance/preferences and visit activity differ from that backup and remain untouched.
  No new permission prompt, authentication failure or validation bypass has occurred.
- **F-68 — Live failed-run recovery.** The last Adoption Pool batch returned malformed
  JSON (`expected , or }`, offset 14018), causing a safe importer exit before publication.
  Re-ran `scripts/zforum import` without a date: session 47721 resumes the same run/cutoff
  and reuses all 24 accepted jobs, fetching nothing again. Only the unfinished batch needs
  regeneration. This runner-level failure precedes recorded candidate metrics; final usage
  totals must explicitly exclude that unavailable call rather than claim complete billing
  accounting. No permission was required. Progress commit 9dc4e50 reviewed: documentation
  only, no executable changes or private records exposed.
- **D-85 — Reduce concurrent demand after capacity failures.** During the final NFT
  history, the service twice reported `Selected model is at capacity`. A same-run resume
  after the first failure made progress from two to eight accepted jobs. Reduce the
  configured concurrency from three to two, within the user's approved maximum, and resume
  the same frozen inputs/model. This tests lower concurrent demand; it does not establish
  the cause of service capacity errors. Preserve validation and all accepted work. Runner
  failures have unavailable usage and must be distinguished from recorded attempts.
- **F-69 — Resume with two workers.** Adoption Pool published after its single unfinished
  batch regenerated successfully, bringing publication to 34 topics/982 regular posts.
  NFT has eight accepted jobs. Configured two workers and resumed in session 58753 after
  all 11 focused import/refresh tests passed. Actual desktop/mobile Adoption Pool screenshots
  were inspected; source link, layout and adjacent new-post controls render correctly.
  Commits c7bfd00 and 0b6cce7 reviewed: documentation only, no private records or executable
  changes. Runtime review of the scheduling change follows; no model or input changes.
- **F-70 — NFT checkpoint and capacity observation.** Two workers completed eighteen
  additional NFT jobs before another service-capacity error, so lower concurrency did not
  eliminate it. After a brief wait, resumed again in session 82737 without changing inputs.
  NFT now has 50/150 accepted jobs; all topics together have 234/334 in 339 recorded
  attempts (105 rejected structured outputs), at about 318 minutes wall time. Three
  capacity interruptions and the earlier malformed response have unavailable runner usage.
  Commit 064a013 reviewed: only concurrency lowered; isolation/authentication/validation
  unchanged, no security issue identified. User acceptance and final import checks pending.
- **F-71 — Initial 24-hour import published and verified.** Run
  `998f6966-b52b-4cce-887b-448d0472e773` finished at 2026-11-02T09:23:39.615Z after
  7 hours 8 minutes wall time. All 35 topics/2,152 regular posts are published, including
  NFT; 2,146 are visible and six remain hidden. All 334 jobs passed in 466 recorded
  attempts, including 132 rejected structured outputs. Five service-capacity interruptions
  and one malformed response required same-run resumes; accepted work was reused.
  Recorded usage is 32,779,871 input tokens (4,218,624 cached), 2,953,042 output tokens;
  failed-runner usage is unavailable, so these are incomplete totals, not billing figures.
  The user asked whether incomplete threads could be dropped after publication had finished;
  none remained, and content was retained. No week expansion or public deployment occurred.
- **F-72 — Final audit and prompt clarification.** All 35 candidate artifacts revalidated
  against frozen inputs; every live topic endpoint matches the catalog. All 2,152 original
  posts match text, metadata, segmentation, visibility and stable identities, with no
  duplicates. Hidden source/analysis fields are null. SQLite integrity and foreign keys
  pass. Account identity, passkey and ten recovery codes are preserved; live session/visit
  changes are recorded separately. An initial audit assumed empty-string hidden text and
  unchanged sessions/visit cutoffs; inspection of the existing contract corrected those
  audit assumptions, without changing production data or weakening repository tests.
  Private `final-audit.json` records the results. Inspected final desktop/mobile catalog,
  Adoption Pool and NFT screenshots. A consistent completed-content backup is
  `work/backups/zforum-after-24h-import-20261102.sqlite`. Clarified the summary JSON key
  `interests` after completion; frozen artifacts remain unchanged and future cache keys
  reflect the prompt change. All 113 Node tests, 31 Rust tests, clippy and deterministic
  build pass. Commit c4bada2 reviewed: documentation only, no security issue identified.
  User acceptance and semantic review remain pending.

## 2026-11-02 — Explicit six-thread funding group

- **D-86 — Group the six funding threads.** User explicitly requests 58515, 58566, 58571,
  58610, 58611 and 58656 in one topic. Use `zcg` with suggested working title "The future
  of Zcash funding"; exact wording is not yet user-approved. Prompt 005 captures scope.
  The current 35-topic import contains only four of these. Fetch the two missing threads
  explicitly, reuse exact checked assessments, generate a combined summary and perform
  an atomic merge that preserves other topics, source identities and personal data.
  Preserve membership for later imports; do not restore the historical database.
- **F-73 — Explain the missing two threads.** The completed import discovered neither
  58571 nor 58610 in its November 1–2 activity window. Their latest posts in the earlier
  backup are October 31 at 18:38:36Z and 18:23:20Z respectively (21 and 24 posts). They
  were omitted from the fresh import, not hidden by UI filters. The old grouping should
  have been distinguished from the current published catalog when answering the user.
- **D-87 — Import only the two missing threads.** User clarified "just import those two
  particular ones then." Limit source fetching to 58571 and 58610; no general import or
  wider activity window. This follows the authorized six-thread grouping: retain the four
  already-published histories. The two direct pulls contain the same 45 posts as backup,
  so their assessments can be reused. Combined summary passed on one generation attempt;
  recorded usage is 111,535 input tokens (8,448 cached) and 9,590 output tokens. Publication
  and preservation checks remain pending.
- **F-74 — Group preparation and rehearsal.** Directly fetched only 58571 (21 posts) and
  58610 (24 posts). Text, author, timestamps, replies and visibility match the prior checked
  release. No post assessment was regenerated. One combined summary over 494 visible posts
  passed validation; 499 regular posts are represented including five hidden. Preserved
  original assessment question scope per thread and recorded the new summary separately.
  Mixed pull timestamps are explicit and use the earliest included pull for What's new.
  The group builder initially compared serialized segmentation objects; inspection showed
  identical structures with different property ordering after SQLite JSON serialization.
  Corrected to structural equality and added a regression test, without relaxing text checks.
- **F-75 — Atomic merge verification.** All 116 Node tests, 33 Rust tests, clippy and the
  deterministic build pass. Added refusal/rollback checks for stale releases, omitted
  threads, changed assessments, conflicting owners, bad fingerprints and active imports.
  Backed up to `work/backups/zforum-before-six-thread-group-20261102.sqlite` and rehearsed
  on a separate copy. The rehearsal has 32 topics/2,197 posts; all 31 unrelated topics,
  existing post/source/re-write identities, import identities and 17 unaffected tables
  match exactly, including all personal tables. SQLite integrity/FK checks pass. Rehearsal
  report: `work/groups/zcg-six/rehearsal-audit.json`. Actual live publication pending.
  Decision commits 314e205 and 5cfc372 reviewed: documentation only, no executable changes
  or private account records included.
- **F-76 — Live six-thread grouping published.** Applied the rehearsed merge under the
  import lock. Release `6d2b25859d541f19e3ed52637202a217f738ce5a3fe7b34fcdfe1e587dd66f44`:
  six threads/499 posts (494 visible), with exactly 45 additional posts overall. Catalog
  now has 32 topics/2,197 posts; all 31 unrelated topics and existing post/import identities
  remain exact. Initial live audit matched 17 unaffected tables, including personal data.
  Live Chrome verified both imported originals, all six source links, old deep links,
  Featured Topics and desktop/mobile layouts; screenshots inspected. No server restart.
- **F-77 — Preserve checkpoint serialization.** Post-publication source-hash verification
  identified that Rust serialization reordered checkpoint object keys. Store exact checked
  source JSON alongside parsed validation, with equality enforced before any write. Added
  byte-preservation and mismatched-serialization regression tests. Rehearsed and reapplied
  the same release with corrected checkpoint storage; public release/content did not change.
  Stored source hash now matches. A repeat audit observed only accounts.last_visit and
  visits.active advancing while the site was in use; verified monotonic updates and exact
  equality of every other previously unchanged column, without restoring visit activity.
  Evidence: live-audit.json and checkpoint-audit.json under work/groups/zcg-six. Full gate
  passed 116 Node/33 Rust; added focused serialization test passes (34 Rust tests total).
  Review of 920e978 found parameterized transactional writes, stale-release checks, exact
  source reuse validation, escaped UI text and no new network write endpoint; no security
  issue identified. User acceptance remains pending.

## 2026-11-02 — Preserve reading context

- **D-88 — Fix filter and directory scroll restoration.** User reports losing their
  place when toggling Highlights and author identities and when returning to All
  topics. Batch 006 records the focused repair: preserve document and reading-panel
  scroll through redraws, remember the directory return position for in-app links
  and browser Back, retain search/sort/interests and post deep-link behavior. Verify
  in a real browser with a long directory and desktop/mobile layouts. No imports,
  account changes or ratings redesign. The ratings follow-up was answered by locating
  the existing toggle and explaining the current signed-in requirement.
- **F-78 — Measured and fixed both context losses.** Live Chrome measured a Highlights
  toggle resetting internal panel scroll from 655 to 0 while window scroll stayed at
  522, moving the input from viewport y=614.390625 to 1269.390625. All topics reset
  the 32-topic directory from scroll y=4142 to 0. After the central render fix both
  preserve the exact original offsets. Hash navigation explicitly owns browser scroll;
  directory card IDs allow focus restoration without scrolling. State is memory-only.
- **F-79 — Verification.** Both single-topic and four-topic bounded Chrome suites pass
  with added desktop/mobile checks for real clicks on all five toggles in both
  directions, exact scroll/control/focus preservation, and repeated All topics/header/
  browser Back returns. Existing account-save redraws and post deep links also pass.
  Screenshots inspected. Full gate: 116 Node tests, 34 Rust tests, clippy, deterministic
  data build. No server restart or database mutation needed. Decision commit dfc0b43
  reviewed: documentation only, no security issue. User acceptance remains pending.


## 2026-11-02 — Continue development in the Linux checkout

- **D-89 — Restore the transfer and select Fly.io.** The user asks to inspect the
  repository and ZIP handoff, extract the transfer, and continue development in
  the local checkout, with future deployment to Fly.io from this environment.
  This supersedes the earlier hosting-not-selected status. Inspect and verify the
  archive before restoring its missing private work data and generated site data;
  preserve existing source and never overwrite an existing database. Keep transfer
  payloads outside version control. Deployment implementation and public launch
  follow the local restoration; no new forum import is requested.
- **F-80 — Transfer restored and checked.** All 260 existing source files matched
  the ZIP. Extracted 1,806 files privately under `work/transfer-20261102/zforum`;
  all 1,804 manifest-listed payloads passed size/SHA-256 checks (the manifest and
  transfer note are not listed). Copied missing work and generated site data into
  this checkout without overwrites. Read-only SQLite checks report integrity OK,
  zero foreign-key violations, 32 import topics, 2,197 imported/current posts,
  one account and one completed import. Database bytes still match the archive,
  mode 0600. No forum requests, model calls or server startup occurred.
- **F-81 — Local runtime and deployment gaps.** Node, Cargo and Fly CLI are not on
  this shell's PATH; no application gate was run. Chrome is present. The server
  binds IPv4 localhost explicitly; deployment packaging, externally reachable
  binding, durable database storage and production origin/RP configuration remain
  future work. The transfer note supersedes old running-server claims. Added a
  ZIP ignore rule to keep private transfer data out of commits. Reviewed decision
  commit 04917f0: documentation only, no private records or security issue found.

- **D-90 — Run the restored application locally.** The user requests a running
  server for a quick check. Provision missing build/runtime tools, build the
  application and WebAuthn verifier, preserve the restored database with a backup,
  and start localhost:8000 for user review. The requested interactive server may
  remain running. No source import or public deployment is part of this step.
- **F-82 — Local server started.** User installed Node 22.22.1 and system build
  dependencies plus Rust/Cargo 1.99.1 through rustup. Built the locked application
  release and WebAuthn verifier with `CARGO_HOME=work/cargo-cache`; verifier clippy
  passed and its test target ran zero tests. Created and integrity/FK-checked
  `work/backups/before-local-start-20261102.sqlite`. Server session 42981 serves
  localhost:8000 with the restored database. HTTP checks return 200 for the home
  page and funding topic, 32 catalog topics, and auth_available=true. No import,
  AI work or public deployment occurred. Decision commit 3cbd403 reviewed:
  documentation only, no security issue identified.
- **F-83 — Missing historical rebuild fixture.** Node gate reports 19 passing test
  files and refresh.test.mjs failing. Data rebuild explicitly fails with ENOENT
  for archive/research-prototype/data/crawls/20261031T215141Z/manifest.json, absent
  from the transfer. Started the compiled server directly with intact transferred
  generated files; no test assertions or source were changed. Full gate and real
  authenticator verification remain outstanding; user review is pending.

- **D-91 — Expose a sun/moon theme button.** User requests a visible light/dark
  control, specifically icons. Add a header button for guests and signed-in readers;
  default to the system preference until an explicit choice, remember that choice
  in this browser, and expose the next action with an accessible name and tooltip.
  Switching must preserve reading position and focus. Verify both palettes,
  persistence, system changes and desktop/mobile placement. No account schema change.
- **F-84 — Header theme control.** Added a sun/moon button independent of navigation
  rendering, with native keyboard behavior, action tooltip/accessible label and
  browser-local storage. Default tracks system preference; explicit choices override
  it. Invalid stored values and unavailable storage report visible errors. Existing
  palettes now use the resolved document theme, also setting native color-scheme.
  Eight focused tests pass. Corrected a new test's ARIA expectation from empty to
  the required string true. Full Node run has 20 passing files; the existing refresh
  failures were directly confirmed to require the missing research manifest.
  Chrome assertions passed twice, including native Enter, exact body colors, reload
  persistence, focus/scroll and 390px layout; four screenshots visually inspected.
  Both runs then hit an ENOTEMPTY Chrome-profile cleanup race, so added five bounded
  cleanup retries without changing browser assertions. Decision commit c726ef8
  reviewed: documentation only, no security issue identified. User review pending.
- **F-85 — Final theme/browser verification and refresh readiness.** Browser suite
  exits 0 with bounded cleanup retries; existing reading, feedback, exports and
  keyboard regression assertions also pass. Read-only importer checks confirm the
  saved cutoff is 2026-11-02T02:15:39.347Z, ChatGPT subscription auth is present, and
  the isolated Codex version command succeeds outside the outer tool sandbox. No
  new forum pull/model call or daily automation was started. The user wants an easy
  daily trigger and a refresh before deployment; existing `scripts/zforum import`
  is the local manual trigger. Production refresh must target its authoritative DB.

- **D-92 — Review each pull before analysis and publication.** User requests fetch
  and preview, a quick scan after each pull and before each push, and a trial with
  the small Zebra disclosure example. Replace the default automatic import flow
  with explicit fetch/preview, bounded analyze, and publish stages sharing the
  existing pipeline. Fetch makes no model calls; analyze cannot publish; publish
  cannot fetch or analyze. Show source changes, job/cache readiness and prompt sizes
  before analysis, then validated candidate summaries and actual usage before push.
  Keep observed visibility restrictions immediate. Preserve frozen inputs/resume
  and advance full coverage only after complete publication. A scoped thread trial
  must not advance full-forum coverage. Use a database copy for the example, stop
  after the zero-token fetch preview for review, and do not deploy or schedule work.
- **F-86 — Staged import implemented and tested.** Default import now stops after
  fetch/preview. Explicit analyze requires a global per-invocation call allowance;
  explicit publish makes no network/model calls and checks all remaining candidates
  and release baselines before publication. Shared cache validation and prompt
  construction power both preview and execution. Preview opens the DB read-only,
  reports unknown summary-dependent cache/prompt values honestly, and writes private
  text/JSON reports with changed source links, candidate summaries/renditions and
  actual attempt usage. Scoped runs preserve full-import cutoff semantics. Frozen
  pre-fetch comparison survives a source-checkpoint interruption. Twelve import tests
  pass; Rust clippy and 34 Rust tests pass. Full Node gate has 20 passing files and
  the pre-existing refresh failure caused by missing historical fixture data.
- **F-87 — Real zero-model-call Zebra rehearsal.** Backed up live SQLite to
  `work/previews/zebra-20261102.sqlite` and fetched only thread 58723. Outer sandbox
  DNS failed first; the authorized retry resumed run
  `dd282490-7f7e-4a65-a157-7152f6acb0e4`. Result: two visible posts, one added reply,
  zero edits/unavailable posts. Summary requires a new call (17,956 input prompt
  characters); marks reuse/size awaits the summary. No model call or publication.
  Nine live content/checkpoint table hashes remained identical; trial SQLite integrity
  and foreign keys pass. Reprinting preview succeeds offline. User review pending;
  next trial step is explicit analyze with max-calls 2 and the same trial --db.
  Decision commit aadf6bb reviewed: documentation only, no security issue identified.

## 2026-11-02 — Prepare Fly.io deployment

- **D-93 — Repo-built service and durable SQLite on Fly.** User requests review of
  the staged-import work and complete deployment preparation following the hosting
  recommendation. Use one always-running Fly Machine, a 3 GB volume at /data,
  512 MB initial memory, HTTPS, health checks, consistent off-volume backups and
  14-day Fly snapshots. The app name is zencash; use the US San Jose region (sjc).
  Confirm the truncated domain answer before fixing the production origin/RP ID.
  Build binaries and browser contract from tracked source, with no database,
  private operator artifacts or credentials in the image. Bootstrap the existing
  database once; subsequent code deploys never reseed it. Preserve explicit fetch,
  review, bounded local analysis and publication: production owns import state,
  local analysis receives content artifacts only, and publication validates those
  artifacts against production's frozen run. Keep AI credentials local. Prepare
  and test deployment/backup/restore tooling without launching the public app or
  running real imports/model calls. Record missing infrastructure and the existing
  historical-fixture gate failure honestly; do not weaken that gate.
- **D-94 — Production domain.** User confirms app name zencash, US hosting and
  ownership of zenzcash.com. Use https://zenzcash.com and RP ID zenzcash.com.
  Fly's generated hostname for that app name is zencash.fly.dev, not the separately
  mentioned zenzcash.fly.dev. Production sign-in uses the custom domain. DNS and
  certificate activation remain launch prerequisites. Reviewed 262db88: docs only,
  no credentials or security issue.
- **D-95 — Seed production from the restored database.** User explicitly confirms
  that deployment must include the existing database from the handoff ZIP. Prepare
  a consistent snapshot of the current authoritative work/zforum.sqlite, not an
  empty database or a new import. Transfer its frozen import artifacts as well.
  Fresh inspection finds 32 topics, 2,197 posts and two accounts (the older handoff
  counted one). Preserve both accounts and all current personal/import state.
- **F-88 — Deployment packaging and operator checks.** Added a source-only Docker
  image (pinned Rust/Node base digests, locked Rust builds), runtime-only contract
  build, configurable bind/proxy handling, health endpoint and a UID-10001 runtime
  requiring a volume. First seeding is explicit, SHA-256 checked and exclusive;
  normal startup rejects a missing database. Added consistent pre-migration/hourly
  Tigris backups, download/restore verification and remote staged-import artifact
  transfer sharing the existing bounded analysis implementation. Production validates
  candidates against its own frozen source/model/baselines and never receives a
  replacement local database. README and SPEC §21 cover deployment and operations.
- **F-89 — Validation.** Four deployment tests, 13 import tests, Rust clippy and all
  35 Rust tests pass. Verifier clippy/build and its zero-test target pass. The new
  deployment gate exits 0, including HTTP/health, real HTTPS WebAuthn challenge,
  secure cookie, wrong-origin rejection, denied private paths and account/bookmark
  persistence across process restart. The 75 MB image builds remotely and runs the
  same smoke test inside the image. Corrected the initial ignore rules after Fly
  reported an oversized build context; canceled that build. Correct source context
  is approximately 581 KB before incremental transfers, with work/credentials excluded.
  Full Node gate: 21 passing files, one existing refresh failure; historical build
  still fails on the missing research manifest. Tests/fixtures were not weakened.
- **F-90 — Existing data staged on Fly and recovery rehearsed.** Created app zencash,
  encrypted 3 GB sjc volume vol_vp2eyql6gdqxgjj4 (zforum_data), 14-day snapshots and
  private Tigris bucket zencash-backups with staged Fly secrets. Prepared local seed
  work/backups/fly-seed-PNL4ty: schema 5, 32 topics, 2,197 posts, two accounts,
  SHA-256 63b60f9577f81c91e9b2070208def9d1d10fd13fce302949d2faf5899b13dfed.
  All 25 local tables match that seed (private table-audit.json). Uploaded/seeded it
  and restored frozen import artifacts using a temporary Machine with no public
  services. Real Tigris archive upload, download, SHA-256 verification, extraction,
  integrity/FK/count checks pass. The production supervisor's private 60-second test
  performs a startup backup, serves healthy HTTP and exits 0 on SIGINT. No real forum
  fetch, model call or publication ran. The original local server/DB remain intact.
- **F-91 — Domain preparation and launch boundary.** Allocated shared IPv4
  66.241.124.216 and IPv6 2a09:8280:1::1e1:b05a:0; requested zenzcash.com certificate.
  User is updating A/AAAA records; certificate validation was pending at first check.
  No public service has been launched. Final image is
  registry.fly.io/zencash:deployment-01M6FTY6NX3MV6Z0WQFCQVHF5Y.
  After DNS/certificate readiness, the first normal fly deploy must use --ha=false
  and the seeded volume, without reseeding or importing the local DB again.
  Reviewed decision commits 40d0e2d/b4e50fa: documentation only, no security issue.
- **F-92 — Final readiness.** Fly confirms the zenzcash.com Let's Encrypt certificate
  is issued, verified and active. Destroyed the temporary preparation Machine;
  app has no Machines and the seeded volume is retained unattached. The final pinned
  image build passes and has manifest digest
  sha256:a6534df990f9ed86f12c98be29f1a6f5da3b937c578dbbf31660f235c4096aa1.
  Public launch remains a separate user action. All local work is preserved and
  no content update was performed. Real authenticator/user acceptance is pending.
- **F-93 — Post-commit transfer review.** Review of 09615a0 found a staging-name
  collision when a valid topic's name matched another topic's archive directory.
  Separated incoming and previous candidates into distinct parent directories.
  Regression checks cover funding/funding-previous, incoming/previous and
  previous/previous-previous, including repeated acceptance; all 14 import tests
  pass. No publication or personal-state changes occur. Aligned health-check grace
  with Fly's one-minute limit after its validator reported that larger values are
  lowered automatically. Other reviewed credential, seed and proxy boundaries had
  no identified security issue.
- **F-94 — Reviewed image rebuilt.** The corrected transfer implementation is in
  registry.fly.io/zencash:deployment-01M6FVA7R9EHX1FRQ899Y8BKTC (75 MB).
  Remote build and integrated runtime smoke pass. Strict Fly configuration validation
  passes without the grace-period warning. The seeded volume, backup verification,
  active certificate and no-public-Machines status remain the launch prerequisites
  already satisfied; user launch instruction and real authenticator review remain.
- **D-96 — Launch the prepared Fly service.** User explicitly says “ok deploy it”.
  Deploy the reviewed image built from bd23762's runtime source onto the existing
  seeded volume, with one Machine in sjc and the configured zenzcash.com origin/RP.
  Reuse image manifest 143f761fe1d55439133b3dfcfded82deb71afd0735dc9f8687f59281b39b7578;
  do not reseed, import content or run AI. Verify public HTTPS/health, catalog/topic
  access, passkey configuration, durable database counts and startup backup. Record
  the production Machine and actual results; real authenticator/user review remains.
- **F-95 — Public launch verified.** Deployed the reviewed image by immutable digest
  onto the existing volume without reseeding. One production Machine e823213f175598
  runs in sjc with one passing Fly HTTP check. https://zenzcash.com serves the home
  page and health; all 32 individual topics and all catalog release identities match
  the seed. 2,197 posts remain, with all six hidden posts withholding source/analysis.
  SQLite integrity and foreign keys pass; two accounts remain. Private DB/work/contract
  paths return 404, HTTP redirects to HTTPS, and passkeys report the canonical origin.
  A real registration challenge returns RP zenzcash.com and Secure/HttpOnly cookie;
  no account enrollment, real forum import or model call ran. The startup Tigris backup
  completed 2026-11-03T04:44:42.825Z with SHA-256
  dfae9f01ad1f1a94852b7e2a564c7efb1dca2ec225327aaa0031e0911ad60c21.
  Initial health failure while the backup ran cleared after startup. Evidence is in
  ignored work/fly-launch.log and work/fly-launch-verification.json. Production is
  authoritative from this launch. Physical authenticator and user acceptance pending.
  Reviewed d5c9d53: documentation only, no security issue identified.
- **D-97 — Visible highlights, explicit hidden-age inclusion and explained sign-in.**
  User requests three reading fixes: keep the section containing Highlight new points
  expanded; exclude hidden/unknown profile ages unless a new inclusion checkbox is
  checked, including at minimum age zero; explain why guest actions open sign-in.
  Remove the highlights subsection disclosure, add an unchecked includeHiddenAge
  preference (version 7, migrating prior saved choices with this new option false),
  and explain account requirements beside guest actions and on arrival at sign-in.
  Preserve reading position and existing personal data. Test logic, preference saves
  and guest/browser behavior. Prepare the changes locally for review; this request
  does not explicitly request another production deployment.
- **F-96 — Reading changes implemented and verified locally.** Highlights are now
  a fieldset with no subsection disclosure. Added includeHiddenAge=false, strict
  preference version 7 and migration of supported saved browser/account preferences.
  Hidden/unavailable ages fail the filter even at zero months unless explicitly
  included. Guest actions have account-requirement explanations, action-specific
  sign-in context and a reading return link, including pet selection. No account
  records, content, import or production data were changed.
  All 23 logic, seven rendering and six account tests pass; Rust clippy and all
  35 Rust tests pass. Full Node run remains 21 passing files and the known historical
  refresh-fixture failure. Chrome passes the complete bounded suite with desktop/
  mobile screenshots inspected, guest bookmark/pet sign-in explanations and return,
  hidden-age checkbox, version-7 account saving and exact checkbox scroll/focus checks.
  Browser diagnosis exposed a tooltip hover shifting/covering controls; sidebar
  explanations now overlay without consuming pointer events. Also fixed test-process
  group cleanup and asynchronous profile removal so failures are reported reliably.
  Local server restarted on localhost:8000 after backup
  work/backups/before-reading-v7.sqlite. Screenshots/logs use reading-* in work/.
  Production remains on the previous deployment; user review is pending.
- **D-98 — Deploy the reading fixes.** User requests “deploy now pls”. Deploy
  tested runtime source from 690e4d6 using the existing single-Machine Fly workflow.
  Preserve the authoritative mounted database; deploy frontend and server together
  for version-7 preferences. Verify live health, served changes and database/backup
  status. No content import, model call or database replacement is authorized.
- **F-97 — Reading fixes deployed and checked publicly.** scripts/fly-deploy built
  and deployed registry.fly.io/zencash:deployment-01M6FWWVEA327JE69QM1YYZXEF,
  manifest 7b6d4c031e0be50da1a486f8e9b6ea8559a275a089651923180251773e6ec8e3.
  Image runtime smoke passed; existing Machine e823213f175598 is healthy. Live Chrome
  verifies the expanded highlight fieldset, hidden-age exclusion by default and
  inclusion on request (tested topic 1,046 known-age / 1,170 visible posts), guest
  bookmark sign-in explanation and Back to reading. Screenshot visually inspected.
  SQLite integrity/FKs pass; 32 topics, 2,197 posts and two accounts preserved.
  Startup Tigris backup completed 2026-11-03T05:10:17.022Z with SHA-256
  654181aa4e8a9064999aa17c28a4b2e58644ecf7b866f497b84209ce3ff0023e.
  Evidence: ignored work/fly-reading-deploy.log, work/reading-live-browser.log and
  work/reading-live-verification.json. No import or model call ran. User acceptance
  remains pending. Reviewed 2b873c0: documentation only, no security issue identified.
- **D-99 — Full-context import summaries and reusable reply analyses.** User agrees
  to one full-discussion summary pass per imported topic on each explicit import
  (for example, daily), with a single analysis of each reply reused on later imports.
  Do not use a per-reply rolling summary update. The present whole-topic cache key
  invalidates reply jobs whenever the topic changes; unchanged topics can reuse jobs.
  Implementation should separate summary generation/question tagging from durable
  reply analysis. Preserve accepted existing analyses as the starting point. Treat
  edited source text as a distinct revision rather than silently applying an old
  rendition to changed text; retention/revision details remain to be implemented.
  This turn records the agreed direction and explains current behavior; it does not
  import content, call a model or change the production pipeline.
- **D-100 — Build and run the optimized import.** User authorizes implementing and
  testing the agreed importer, then carrying out the actual update from production's
  last completed cutoff and preparing the code and validated content for Fly.
  Generate a fresh full-context topic summary for each new import; freeze/reuse it
  within that run for retries. Preserve existing accepted per-reply analyses and
  provenance, analyze new replies once, and reanalyze edited replies using their new
  text. Summary question changes must not invalidate expensive reply analyses.
  Keep SQLite schema 5, retain the current publication/account/version safeguards,
  and use consistent production backup as the authoritative baseline. Rehearse in a
  separate private database; do not overwrite production or publish new content
  during preparation. Review fetch and candidate previews as part of the authorized
  run, with measured usage and bounded attempts; no additional per-stage user
  confirmation is needed for this import. Report any provider capacity obstruction.
- **F-98 — Optimized importer implemented and rehearsed.** Added reply-reuse-v1:
  import-specific full-context summaries, preserved accepted reply analyses/provenance,
  content/parent-based edit detection, bounded new-reply context independent of summary
  questions, exact reuse validation and retained-context visibility handling. Default
  config enables it; frozen legacy comparison runs keep their recorded policy. No DDL.
  Fifteen import tests pass, including append/edit/unchanged/model-change, metadata-only
  changes, repeated transfers, 20 generated append scenarios, unavailable context and
  tampering. Baseline rehearsal recognizes all 2,191 visible production replies as
  reusable with zero model calls. Full Node run: 138 pass / two failures in the same
  missing historical refresh fixture. Affected test parser now identifies the actual
  job JSON rather than previous-summary/retry-output JSON. Assertions remain intact.
  Downloaded consistent production baseline work/optimized-baseline.sqlite: schema 5,
  32 topics, 2,197 posts, two accounts, no active import; cutoff
  2026-11-02T02:15:39.347Z. Separate work/optimized-import.sqlite is the rehearsal DB.
- **F-99 — Prepared-content staging implemented.** Added validated prepared bundles
  for the authorized backup-based import. Staging compares production cutoff, public
  analysis/source baselines and topic membership before creating a production run,
  reconstructs source checkpoints offline and accepts candidates without publication.
  Accounts/personal state are never included. Same-run retries verify frozen identity;
  stale cutoff, corrupt candidates and conflicting active runs are rejected. Sixteen
  focused import tests pass, including no model/network calls, personal-state retention,
  cutoff preservation, tampering and repeat staging. Deployment support requires the
  updated code before receiving a bundle; the current live database remains unchanged.
- **F-100 — Deployment gate/image ready; actual fetch underway.** Runtime source
  5f009ba passes scripts/check-deploy.sh (16 import tests, deployment tests, 35 Rust
  tests/clippy, verifier builds and runtime smoke). Full Node: 139 pass/two known
  missing historical refresh-fixture failures. Built/pushed without deploying image
  registry.fly.io/zencash:optimized-5f009ba, digest
  ba5377d9305d3a6871982ebe815cc04a8501fa5cea40870a4e1cda32a33e4105 (75 MB).
  Security review of 5f009ba found no issue in path validation, argument-array
  subprocesses, candidate checks or personal-state separation. Actual fetch run
  39574692-e798-4ae6-a679-7e72019917b5 spans 2026-11-02T02:10:39.347Z through
  2026-11-03T05:42:28.138Z. Discovery: 47 active threads, 66 registered topics.
  It runs against the private production-backup draft; no model call/publication yet.
- **F-101 — Real-source review caught serialization-order false edits.** Fetch
  completed all 66 topics/3,936 posts (3,926 visible), with six newly hidden/unavailable
  funding replies restricted immediately on production. Before any model call,
  comparison showed unchanged quoted replies treated as edited because Rust release
  JSON orders quote-source object keys differently from Node snapshots. Replaced
  string-hash comparison with structural equality of content/parent fields, preserving
  semantic edit detection while ignoring object key order. Added 100 generated
  recursive-order permutations with substantive-edit sensitivity and planner coverage.
  No frozen source or model output was rewritten; the full plan is regenerated before
  analysis. The previously built image must be rebuilt with this correction.
- **F-102 — Corrected full import reviewed; model work started.** Full plan retains
  2,183 existing replies, analyzes 1,741 new replies and two edits, and generates 66
  fresh topic summaries: 318 initial model jobs. Planned source characters fall from
  100,732,506 (legacy) to 5,548,893 (94% reduction; actual tokens remain to measure).
  All 11 audited personal tables match the baseline; integrity/FKs pass. Seventeen
  importer tests and deployment gate pass. Full Node: 140 pass/two known historical
  fixture failures. Model analysis uses a 500-call allowance/two workers in session
  51351, work/optimized-analysis.log; first summaries validate and retain original
  replies, with no rejections observed at this point. Reviewed aa6ee03 for security:
  structural comparison only, no new trust/process/filesystem boundary. Rebuilt/pushed
  image registry.fly.io/zencash:optimized-463-ready from aa6ee03 without deployment,
  digest fe220587ce5f04b5d8733592789d905166fb5c9907a7020a52894a38ec62f83b.
  Mirrored immediate visibility restrictions: 58656/99, /179, /182, /74, /112, /132;
  existing production policy withholds zcg until a revised release is published.
- **F-103 — Analysis progressing; preservation audit expanded.** At the checkpoint,
  28 topics validate, with 49 recorded calls (46 accepted outputs/three rejected
  attempts corrected by bounded retries), 673,294 input tokens including 409,728
  cached, and 102,759 output tokens. No provider interruption observed. Extended the
  real-data audit to all 14 non-content/import tables, including moods and legacy
  feedback: all match the baseline, integrity/FKs pass. Existing 32 topics contain
  83 new replies/two edits; 34 first-import topics add 1,658 replies. Their first
  analyses account for most remaining work. Prepared ignored rehearsal/history audit
  scripts to prove offline staging, personal-state and historical-version preservation
  against a disposable production copy; these have not yet run on the final bundle.
- **F-104 — First runner timeout; frozen run resumed.** marks-58764-1-4 returned no
  output within its existing 900-second bound and the runner stopped at
  2026-11-03T06:51:38Z with `process exceeded 900 seconds`. No provider explanation or
  token usage was available, so neither a capacity diagnosis nor zero usage is claimed.
  Resumed the same authorized frozen run with a 500-call allowance in session 86135;
  its accepted summary and all completed reply analyses are reused. Known attempt
  usage and the unreported timed-out call are counted separately in the audit. No
  production publication. Reviewed 079726b: documentation only, no security issue.
- **D-101 — Restore featured-topic availability after immediate restrictions.** User
  reports the featured topic offline during preparation. Immediate restrictions on
  six newly hidden replies triggered the existing whole-topic withholding policy.
  Restore the previously published discussion promptly with those replies hidden,
  one checked summary over the remaining previously published source, and preserved
  reply analyses/provenance. Rehearse on a private copy and publish only this privacy
  repair; newly fetched replies remain unpublished. This repairs the preparatory
  outage, not a deployment of the unfinished import. Rebase only the unstarted zcg
  candidate's frozen public baseline/summary to the repaired release under the import
  lock, preserving its fetched source, window and all completed work in other topics.
  Record the amended hashes and proof that no zcg model job preceded the amendment.
- **F-105 — Featured privacy repair tested; Fly app access obstructed.** Prepared
  work/privacy-repairs/featured-MdiW12/candidate/site.json: original 499-post discussion,
  six newly restricted posts hidden, 488 unchanged visible assessments retained, one
  full-context checked summary. Rehearsals preserve 19 protected tables/import state/
  cutoff, integrity/FKs and 32 topics/2,197 posts/two accounts. Guarded operator checks
  expected release and candidate checksum, excludes new/edited source outside the six
  restrictions, creates a backup and calls the existing publisher. Repaired release:
  335f1e45a23ecd3ac60a966f46d7feddd8bdcda5099c807afdbfd271cfa73f17. Summary usage:
  111,382 input (8,448 cached)/7,977 output tokens; one accepted call. Reviewed source
  citations and boundary handling. No repair has yet been published: Fly identity
  works but app status/list/backup return unauthorized. Requested refreshed Fly login
  asynchronously and continue independent full-import work. Agent permission changes
  do not fix this service-authentication failure. Reviewed b0136aa/332e30e: docs only,
  no security issue found.
- **F-106 — Featured discussion restored publicly.** User refreshed Fly login;
  access works again. Applied the tested guarded privacy repair under production's
  import lock after a fresh backup at
  /data/transfers/featured-before-publish-20261103.sqlite. Public HTTPS verification
  at 2026-11-03T07:16:04.555Z confirms repaired release 335f1e45..., 499 posts/488
  visible/11 hidden, no hidden source/analysis or blocked summary/context references,
  all 32 topics available, health 200. Production retains three accounts (one created
  since the original baseline), 2,197 posts and schema 5. No new imported replies
  were published. Evidence: work/featured-privacy-publish.log and
  work/featured-privacy-live-verification.json. Reviewed c02a5b4: docs only, no issue.
- **D-102 — Online preparation and atomic full-import publication.** User explicitly
  requires threads to remain online and all updates to publish together. Prepare
  source/analysis privately; public content and pull metadata remain on the published
  release until one transaction commits the entire checked import. Include publication
  baselines and import completion/summary checkpoints in the same guarded transaction;
  a failure rolls back every topic. Catalog reads use a consistent SQLite snapshot.
  Replace whole-topic withholding with an explicit original-discussion reading mode
  when immediate privacy restrictions are necessary: hide affected source posts and
  withhold derived analyses/summary until the checked replacement is ready, while
  remaining public originals stay readable. Do not invent substitute AI assessments.
  A small versioned migration may update the availability view to per-post restriction;
  preserve all tables and personal data. Support analysis/staging of existing schema-5
  baselines and current migrated databases. Add real transaction rollback/concurrency,
  visibility, frontend rendering and restart/migration coverage. Rebuild the prepared
  Fly image after testing; the full import remains unpublished during preparation.
- **D-103 — Exclude the music thread from imports.** User explicitly selects
  exclusion of thread 20456 ("What are you listening to?"). It has no published
  release or completed model work in this run. Remove its private draft registry/run
  membership and exclude it from future new-thread discovery. Preserve the original
  fetched private artifacts and all other candidates. This avoids 1,024 first-time
  reply analyses/130 planned calls. Stop at a topic boundary before changing the
  active in-memory run, record amended scope/settings and resume saved work.
- **F-107 — Atomic publication implemented and checked.** Added a strict batch
  publisher that checks release baselines, frozen membership/source and summary
  consistency under one transaction, then commits all topic/source/rendition records,
  summaries and completed import coverage together. Existing single publication/merge
  share savepoints, so they do not create an inner independent commit. Catalog reads
  use a consistent read snapshot. Thirty-nine Rust tests pass, including generated
  new/existing topic batches, rollback at every failing position, stale releases,
  strict request fields and concurrent readers over 20 generations. Seventeen Node
  import tests pass with the new single publication request. Added an additional
  client-response failure regression to preserve committed state; its gate follows.
- **D-104 — Cheap staging review for future new threads only.** User requests
  excluding social-only/fun-only threads without expensive classification, then
  clarifies that current threads may be left alone. Future new-thread discovery
  stages titles and short opening excerpts before full-history fetching/analysis.
  The operator agent makes a quick assessment from that bounded packet (no separate
  rubric/model job), presents proposed frivolous exclusions for user confirmation,
  and records confirmed include/exclude decisions persistently. Excluded threads do
  not receive summaries or per-reply analyses in future runs. Mixed/uncertain material
  is reviewed rather than silently discarded. Existing tracked threads bypass this
  new-thread gate; the current frozen run is grandfathered, except the separately
  approved music-thread exclusion. A small review table may accompany migration 6.
- **F-108 — Music backfill removed; full analysis resumed.** Removed only unpublished
  thread 20456 from the private draft's run/discovery/registry, preserving its fetched
  artifacts and every other candidate. Config now excludes it from new discovery;
  existing tracked topics retain their membership. New plan: 65 topics, 719 new/edited
  reply targets and 2,183 retained replies; 130 planned calls avoided. Added source
  exclusion tests. Settings comparison now uses structural equality so equivalent JSON
  key ordering does not obstruct resume (regression included). Current analysis session
  41427 uses a 250-call allowance. Topic-boundary maintenance interrupted one pending
  request; its unknown usage is recorded separately, along with the earlier timeout
  and baseline-maintenance interruption. Rebased only unstarted zcg on the verified
  repaired release, preserving fetched source hashes; audit files document both scope
  and baseline amendments. Reviewed c776728: guarded parameterized transactions,
  savepoint rollback and strict publication envelope; no security issue identified.
- **F-109 — Reading stays online during source restrictions.** Implemented explicit
  original-discussion mode instead of whole-topic withholding, with an allowlist of
  public source fields and no old derived summary, analysis or grouped provenance.
  Staged source pulls no longer change public pull timestamps before publication.
  Schema-6 view migration restricts individual posts while preserving every table row;
  tools accept 5/6 baselines. Forty-one Rust tests pass, including all 256 restriction
  subsets, migration row equality and remaining-post availability. Forty-one focused
  Node tests and the complete Chrome regression pass, including original-only desktop/
  mobile, deep links, hidden source exclusion and no console errors. Both privacy
  screenshots inspected. Source remains undeployed; live featured repair is healthy.
  Reviewed fe3d357: strict numeric exclusions/parameterized scope removal and structural
  equality; no security issue. Atomic publication response guard now passes (18 tests
  before exclusion coverage expanded the importer suite to 19).
- **F-110 — Future-only cheap scope review implemented.** New discovery now stages
  titles/openings capped at 180/600 Unicode characters before any full-history fetch.
  No paid classifier/rubric call: the operator agent reviews the bounded packet and
  obtains user confirmation before `fetch --review FILE`. Strict validation preserves
  source IDs/text and records include/exclude/classification/reason in the new schema-7
  decision table. Existing tracked/current frozen threads bypass this gate. Twenty-one
  importer tests pass, including pending blocking, changed-source rejection, persisted
  exclusions, and include-all/exclude-all/mixed windows with zero classifier calls.
  Forty-one Rust tests and clippy pass; the empty eligible window is a valid atomic
  completion. Migration fixture reconstruction now removes the newly introduced table
  before simulating schema 3; legacy signed-feedback assertions remain intact. Prepared
  transfers carry confirmed decisions, and progress explicitly distinguishes retained/
  cached outputs from model calls. Reviewed a0eab2e: allowlisted source projection,
  per-post availability and text-only frontend rendering; no security issue found.
- **D-105 — Bounded app-scoped Fly credentials for this preparation.** Repeated app
  access failures returned after a successful login/repair. Official Fly token docs
  now describe login tokens as very short-lived and recommend scoped tokens for
  longer operations (https://fly.io/docs/security/tokens/). Try a token restricted to
  zencash with a 12-hour expiry, stored 0600 under ignored work/ and supplied only via
  child-process environment. Do not print it, commit it, change global CLI credentials
  or grant org-wide access. If the existing login cannot mint it, request one fresh
  login and mint promptly; continue independent local import work meanwhile.
- **F-111 — Final code gates pass; reviewed scope metadata transfer.** Full deployment
  gate passes (21 importer tests, 41 Rust tests/clippy, verifier builds and runtime
  smoke). Full Node is 146 passing/two known missing historical fixture failures.
  Added a prepared-transfer regression proving confirmed exclusions persist on the
  destination without model/network calls or personal-state replacement. Review-aware
  staging migrates an older destination before recording review metadata. Read-only
  reopen confirms exclusions survive connections. Reviewed 792eff3: strict bounded
  review packets, source identity checks, parameterized decisions and no forum-text
  execution; no security issue found. App-scoped token creation also returned
  unauthorized; a second refreshed login is requested and pending. No token was
  written (empty 0600 scratch file), and no code deployment occurred. Latest draft
  audit: 56/65 topics validated, 83 planned calls left, all 14 personal tables equal,
  integrity/FKs clean. Known usage 1,929,847 input (963,328 cached)/455,501 output;
  three unknown-usage calls remain separately recorded.
- **D-106 — Correct measured host clock skew and preserve model work.** Remote build
  failed TLS validation because its certificate's not-before date was ahead of the
  workstation. Local clock 2026-11-03T09:31:37Z disagreed with HTTPS Date headers from
  api.fly.io, fly.io and Cloudflare, all around 15:54:36Z; timedatectl reports NTP
  active but unsynchronized. Correct host time through available system facilities;
  never disable TLS checks. Audit source/pull/run timestamps and elapsed metrics for
  skew, preserving frozen source text and accepted model outputs. Metadata-only
  candidate rebuilds may use validated cached outputs with model calls forbidden.
  Retry remote build after correction and recheck scoped app credentials. Authentication
  expiry effects are plausible but not proven; the TLS cause is directly measured.
- **F-112 — Scoped authentication works; clock correction needs host administrator.**
  User refreshed Fly authentication; created the authorized app-only 12-hour token in
  ignored work/fly-zencash-preparation.token (0600), never printed. Scoped status and
  SSH work; fresh consistent production copy has schema 5, 32 topics/2,197 posts,
  three accounts and repaired zcg baseline. Remote build-only failed before deployment:
  workstation clock is before the builder certificate's not-before date. Chrony
  independently measures the workstation 22,956 seconds slow of authenticated NTP;
  HTTPS Date headers agree. sudo requires interactive administrator authentication.
  Asked user to run sudo chronyc makestep; import continues independently. README now
  records preflight clock/app/SSH checks, bounded scoped credentials and saved-artifact
  resume. Reviewed 0aab249 and 63cc5f5: no secret exposure, execution or input-boundary
  issue identified. No new code or full import has been published.
- **D-107 — Try Fly's supported alternate builder without weakening TLS.** While
  the administrator clock correction is pending, use build-only --depot=false with
  the same bounded app credential. Fly documents this alternate remote builder
  (https://community.fly.io/t/depot-remote-builders-becoming-the-default/21756).
  Do not deploy, disable TLS or broaden credential scope. If access is insufficient,
  preserve the diagnostic and continue local work. Clock audit is private at
  work/optimized-clock-audit.json: keep original source/pull observations and the
  conservative frozen cutoff; an exact historical correction is not justified.
  Forum creation times remain upstream values. Three fetched posts are after the
  cutoff, and next-run overlap revisits them safely without repeating reply analysis.
  Reviewed the documentation-only 1606420/8e73853 changes; no security issue found.
- **F-113 — Final importer image built and pushed without deploying.** The supported
  --depot=false builder succeeded with scoped authentication and TLS enabled. Image
  registry.fly.io/zencash:importer-0aab249, immutable digest
  sha256:1f95cc1e1ab066abc854770fde0eff2033b8dc9fc27f30943f4db3af35951a68,
  251 MB. Log work/final-import-fly-alternate-build.log. This contains all executable
  changes through 0aab249 (later commits documentation only). Production still runs
  the previous image and old published content. Clock correction remains requested,
  but no longer blocks image preparation. Reviewed 9940c2d: documentation only; no
  security issue found. Current import continues through thread 43855.
- **F-114 — Clock corrected; scoped app access verified again.** User ran sudo
  chronyc makestep. Chrony journal records a 22,819.585794-second forward step at
  2026-11-03T16:26:17Z; system time now matches HTTPS Date and Chrony reports zero
  offset. Scoped Fly status and SSH both pass afterward. Zkool summary spanned the
  step: its raw 22,969,349-ms wall duration includes ~22.82 million ms of clock
  correction, not compute. Private clock audit records the subtraction (~149,763 ms).
  Overall invocation/topic elapsed values crossing the step are similarly unreliable;
  preserve raw records, distinguish them from token usage, and do not rerun outputs.
  Original conservative cutoff and source timestamps remain unchanged. App token's
  original earlier usable-until deadline remains conservative. Reviewed a465cb6 and
  91032ce documentation only; no secret exposure or security issue identified.
- **D-108 — Size the Fly Machine for measured import memory.** All 65 topics now
  validate; prepared content bundle is 97 MB. Actual staging/publication rehearsal
  with no swap failed at a 256-MB Node heap, then was killed under a 400-MB process
  scope with a larger heap. The same full rehearsal passed under an 800-MB no-swap
  scope with a 512-MB Node heap, recording 604,492 KiB peak Node RSS. Set fly.toml
  to 1 GB (same CPU, single Machine and persistent volume) for sufficient serving
  plus import headroom; leave production unchanged during preparation. This is a
  resource configuration change, not a new image or model request. Keep the measured
  failure logs and passing rehearsal; do not weaken validation to fit 512 MB.
- **F-115 — Optimized import and full production-copy rehearsal complete.** All 65
  candidates validate: 2,912 posts/2,902 visible, 2,183 retained accepted replies,
  717 new replies/two edits, 65 full summaries and 123 new/edited reply batches.
  Main import recorded 211 attempts (188 accepted/23 rejected), plus three calls
  with unknown usage. Known 4,341,439 input (1,798,272 cached)/1,272,841 output;
  earlier privacy repair remains separately counted. Prepared bundle is 101,650,001
  bytes, SHA ce5b0a50d6b133a75a3e1bd822ceb109a30b3d8e7a3a45e6a9e8cbce3dd0b9f9.
  Full stage/publication on a fresh production copy passes under an 800-MB no-swap
  scope and 512-MB Node heap: three accounts and all 14 personal tables preserved,
  schema 5→7, one atomic publish-import, no model/network calls. Historical releases,
  renditions, source revisions/pulls preserved; all 2,183 retained identities unchanged,
  two edited revisions and ten hidden posts checked. fly.toml now specifies 1 GB,
  validated by fly config validate; serving and operator memory headroom justified
  by the measured 604,492-KiB Node peak. Deployment image already built; no executable
  change since 0aab249. Handoff records hashes, limits, review/deployment sequence and
  auth preflight. Production code/full new content remain unchanged and unpublished.
  Reviewed 634bdcc and d47aa57 documentation: no security issue found.
- **D-109 — Deploy the reviewed optimized import.** User inspected the local preview
  and explicitly says “cool. deploy it”. Deploy the already-built immutable image
  with the committed 1-GB configuration, preserving the existing Machine/volume.
  Take a fresh consistent production backup, stage the SHA-verified prepared bundle,
  then publish the complete run atomically. Verify all public topics, completed
  coverage and preservation of accounts/personal data. No new model calls or source
  fetches are needed. This authorizes production code migration and full publication.
- **F-116 — Reviewed optimized import deployed and verified live.** Applied immutable
  image sha256:1f95cc1e1ab066abc854770fde0eff2033b8dc9fc27f30943f4db3af35951a68
  to existing Machine e823213f175598 in sjc, now 1 GB RAM, preserving volume
  vol_vp2eyql6gdqxgjj4. Startup backup/migration completed; schema 7. Transferred the
  SHA-verified reviewed bundle and staged it with zero model calls/source fetches;
  observed all old 32 topics available during staging. Atomic publication recorded
  2026-11-03T17:58:55.343Z for run 39574692-e798-4ae6-a679-7e72019917b5; all 65 live
  release IDs exactly match rehearsal. Public health 200, 2,912 posts, ten hidden
  sources excluded, no unavailable topics. Fresh before/after consistent production
  snapshots verify all 14 personal tables identical, including three accounts and
  passkeys; historical releases/renditions/source revisions/pulls preserved, SQLite
  integrity/FKs clean, import complete with no active run. Audit artifacts:
  work/optimized-live-public-audit.json and work/optimized-live-database-audit.json.
  Fresh Tigris backup completed 18:05:11Z with the new content, object/hash recorded
  in HANDOFF.md and work/optimized-live-off-volume-backup.log. Local draft remains
  an unpublished historical preparation; production is authoritative. Reviewed
  authorization commit 9484da2 and deployment operations: scoped credentials stayed
  private, bundle hash verified, no database replacement or security issue identified.
- **D-110 — Push completed work to GitHub.** User requests pushing all these changes.
  Push the committed main branch to the existing origin, ml-sudocode/zforum, without
  rewriting history. Fresh fetch shows main ahead by 50 commits with no divergence;
  working tree is clean. The outgoing paths contain no private work/ artifacts,
  SQLite databases, token files or environment credentials. Include this ledger entry.
- **D-111 — Restore source links and finish Zenzcash alpha branding.** User requests
  visible original-forum links on posts, all four selection actions together,
  sharing title “Zenzcash: A Calm, Personalized Zcash Community Forum”, consistent
  public name Zenzcash, and an alpha notice inviting feedback by forum DM. Group
  Listen/Export/Copy prompt/Copy links in one wrapping action group; keep explanatory
  help separate. Preserve internal storage/cookie identifiers and existing accounts.
  Forum DM recipient is requested; proceed with the other changes while awaiting it.
  Existing two-action layout assertions are superseded by the user's four-action
  requirement; retain behavioral export/selection checks and add source-link coverage.
- **D-112 — Alpha feedback recipients.** User specifies sudo_ml or earthrise on the
  Zcash Community Forum. Link both recipients in the alpha notice using the forum's
  new-message route; sending a DM remains the visitor's action.
- **F-117 — Zenzcash alpha presentation implemented and checked.** Restored explicit
  external source links for normal, collapsed, filtered, anonymous and privacy-mode
  posts; hidden posts do not gain source links. Grouped all four selection actions
  together, with explanatory help below. Updated document/social metadata, header,
  help/error messages, export/recovery labels and filenames, and passkey display name
  to Zenzcash. Added the alpha notice linking DM composers for sudo_ml and earthrise.
  Internal storage, cookies, RP ID/origin and data formats are unchanged. Shared export
  filename constant removes duplicated naming. Twenty-four focused tests pass;
  generated view-state combinations verify source links. Full bounded Chrome checks
  pass, including metadata, four adjacent desktop actions, mobile wrapping and exact
  export content. Desktop/home/mobile screenshots inspected. Rebuilt auth verifier
  and runtime smoke passes, including Zenzcash display name with the same RP ID.
  New source-link test needed the built thread fixture (raw fetch fixtures lack URL);
  assertions remain intact. Logs work/zenzcash-ui-tests.log,
  work/zenzcash-browser.log, and work/zenzcash-runtime.log. Local
  preview at localhost:8001 uses the separate review DB and a four-hour server bound.
  No deployment, data import or model calls. Reviewed D-111/D-112 ledger commits:
  public recipients and UI requirements only, no credentials or security issue.
- **D-113 — Repair passkey account flows and make pending requests visible.** User
  reports missing recovery codes after enrollment, failing returning-user sign-in,
  and ambiguous pending-request errors after repeated clicks. Reproduce with a real
  browser and the maintained verifier, then repair the demonstrated causes. Ensure
  one active passkey ceremony, visible progress/cancellation and actionable errors;
  prioritize recovery-code display after success. Preserve existing credentials,
  RP/origin validation, sessions and data. Add end-to-end virtual-authenticator
  coverage. Prepare local review; production deployment remains a separate step.
- **F-118 — Passkey flow repaired and exercised end to end.** Clean registration
  and returning sign-in already succeeded with Chrome's virtual authenticator and
  the real verifier; no verifier/DB change was needed. User confirmed the problem
  was on localhost preview. The preview contains copied production accounts, whose
  production passkeys cannot authenticate on localhost; the UI now explains this.
  Confirmed UI defects: codes were below the entire profile and withheld until
  profile/feedback requests finished; profile-load errors erased them. Repeated
  clicks could overwrite the challenge and compete for the browser credential API.
  Codes now render at the top immediately, with download first, and survive a failed
  profile load. A shared passkey ceremony lifecycle suppresses overlapping requests
  across rerenders; explicit pending/cancel/error states explain the browser prompt.
  Cancellation/navigation and a two-minute timeout abort start/prompt work; final
  verification cannot be cancelled and lose issued codes. No plaintext persistence.
  Eighteen focused/deployment tests pass, including exhaustive mode-pair/pending-phase
  overlap checks, cancellation/late completions, timeout and error paths. Bounded
  Chrome end-to-end tests pass using actual WebAuthn and the real verifier: signup,
  visible/downloaded codes on desktop/mobile, delayed/failed profile requests,
  logout/returning login, re-verification, second passkey, code replacement, recovery,
  used-code and revoked-key rejection. Existing full UI browser regression passes.
  Reused its bounded harness via --passkeys rather than duplicating infrastructure.
  Screenshots inspected: work/screenshots/passkey-waiting.png and
  passkey-recovery-{desktop,mobile}.png. Logs: work/passkey-unit-tests.log,
  work/passkey-browser.log, work/passkey-ui-regression.log. Physical device/password
  manager behavior awaits user verification. Preview serves updated files at
  localhost:8001; production untouched, no schema/import changes. Reviewed D-113:
  requirements only, no secrets or security issue. Existing security boundaries
  (RP/origin, CSRF, verifier, credential revocation) remain intact.
- **D-114 — Reopen unresolved passkey prompt and recovery behavior.** User reports
  returning login still waits without any browser prompt and recovery does not work.
  Inspect the actual browser request contract; virtual-authenticator success alone
  does not prove native prompt behavior. Found webauthn-rs 0.5.4 explicitly emits
  mediation=conditional from start_discoverable_authentication, intended for autofill;
  our button-driven flow has no autofill field. Set explicit required mediation at
  the browser invocation for login/re-verification and test the actual arguments.
  Clarify which recovery action fails while inspecting form/state handling. Browser
  access host is unavailable, so do not claim observation of the user's native prompt.
  Preserve credentials/security checks and keep changes in the local preview.
- **D-115 — Allow recovery to replace a pending sign-in.** User clarifies that the
  saved-code recovery button is greyed out, rather than reporting a rejected code.
  The stuck conditional login causes the existing busy gate to disable recovery.
  While login is starting/waiting, offer an explicit cancel-sign-in-and-recover
  action; abort and await its settlement before starting recovery. Keep final
  verification non-interruptible and suppress repeated recovery clicks. This
  resolves the disabled fallback without allowing simultaneous browser ceremonies.
- **F-119 — Fix the actual missing-dialog cause and recovery lockout.** The earlier
  F-118 virtual-authenticator success did not establish native prompt behavior.
  webauthn-rs explicitly returns conditional mediation; the page passed it through
  despite having no autofill input. Login/re-verification now explicitly uses
  required mediation at the browser call, preserving challenge/RP/user-verification
  parameters. User clarified recovery was disabled during pending login. Recovery
  now offers Cancel sign-in and recover, aborting and awaiting login settlement
  before issuing the recovery challenge. Repeated clicks are suppressed; final
  verification remains non-interruptible. Existing passkeys/codes remain valid.
  Twenty-two focused/deployment tests pass, including actual browser-argument
  assertions, exhaustive mediation values, recovery handoff at both cancellable
  phases, duplicate requests and non-interruptible phases. Both bounded browser
  suites pass; saved-code recovery replaces a pending login with the real verifier.
  The virtual presence flag must be enabled before the new create request; toggling
  it after an already-paused virtual create did not resume that test request. Kept
  all recovery/account assertions and adjusted that device simulation ordering.
  Inspected mobile recovery-action screenshot, work/screenshots/passkey-recovery-
  fallback.png. Logs work/passkey-dialog-{tests,browser,regression}.log. Actual preview
  serves the new module. Native user-browser observation unavailable (browser access
  host unavailable); user confirmation still required. No deployment or DB changes.
  Reviewed a6e9ea7 and 77d0e53 ledger commits: requirements only, no security issue.
- **D-116 — Remove manual browser-filter import; passkey fix confirmed.** User says
  the passkey/recovery flow now works and requests deleting the profile option to
  import this browser's filters into the account. Remove the button and its unused
  client handler; keep normal signed-in filter saving/sync. No deployment requested.
- **F-120 — Remove manual filter import.** Removed the profile button and sole
  importSettings handler; normal account preference saving remains. Updated design
  and handoff, including the user's confirmation that passkey/recovery now works.
  Nine existing personal tests and the complete bounded browser regression pass;
  inspected work/screenshots/batch004-profile.png, with no import control. Logs:
  work/remove-filter-import-{tests,browser}.log. Reviewed 97a34a4: requirements only,
  no security issue. No schema/data changes or deployment.
- **D-117 — Deploy reviewed account/UI fixes and push to GitHub.** User confirms
  the passkey/recovery flow works, requested removal of manual filter import, and
  now explicitly authorizes deployment and GitHub push. Deploy the committed alpha
  presentation/account fixes to existing Fly app zencash, Machine/volume unchanged,
  preserving the authoritative production SQLite and all imported content. Run the
  deployment gate, take a consistent pre-deploy backup, use the existing remote
  builder, verify live health/assets/content/auth challenge contract, and push main
  to origin without rewriting history. No importer/model calls or DB replacement.
- **F-121 — Reviewed UI/account release deployed and pushed.** D-117 executed:
  code commit 67cc310 built with the existing Fly remote builder (--depot=false),
  image sha256:4ed676d82680ab5e541bb67071a64f1e78976e154d6c5e2a95ad1ab3ffb7e23e,
  deployed to existing Machine e823213f175598 in sjc, 1 GB, same encrypted volume.
  Deployment gate passed (4 deployment + 21 importer + 41 Rust tests, Clippy,
  release/verifier builds and runtime smoke); both UI/passkey browser suites had
  passed on the reviewed edits. Fresh scoped token and clock/app-access preflight
  succeeded. Startup Tigris backup completed 22:50:26.991Z, key/hash in HANDOFF.
  Deployment briefly restarted the single Machine for its normal backup; final
  Fly checks pass. Public verification 22:50:45Z confirms health, exact reviewed
  asset bytes, unchanged RP/origin and new Zenzcash RP name; all 65 topics/2,912 posts
  match the pre-deploy catalog exactly, zero unavailable topics. Consistent pre/post
  snapshots prove all 26 tables identical (four accounts, four credentials, 40
  recovery codes), schema 7, integrity/FKs OK. No import, publication, schema change
  or model call. Audits work/account-ui-{live,database}-audit.json; deploy/build/gate
  logs and snapshot paths in HANDOFF. GitHub main advanced f7e781a→67cc310 and remote
  SHA matched. Reviewed authorization commit and outgoing paths: no private work,
  credentials, databases or security issues; scoped token remains ignored, mode 0600.
- **D-118 — Auditable incremental forum pull with estimates.** User requests the
  latest content since the last completed poll, plus calls/tokens/time broken down
  by work type so future runs can be optimized, and time estimates on every pull.
  Add durable private run auditing and estimates, including fetch/discovery/profile
  work, summaries, batched reply analysis, validation/retries, retained work and
  unknown usage. Measure elapsed durations monotonically; do not conflate concurrent
  model duration with wall time or report missing usage as zero. Use a fresh
  production backup for local preparation, preserve reply reuse and music exclusion,
  and stage new-thread classification for user confirmation before model work.
  Run the pull with estimates and progress; leave content unpublished for review.
  Audit collection/reporting uses existing run files, with no required schema change.
- **D-119 — Continue pull autonomously while user is away.** User requests progress
  without active input and will review in a couple of hours. Make conservative local
  staging decisions for new threads: include clearly substantive material, avoid
  paid analysis of clearly social-only/fun-only material, and flag all decisions for
  later review. Do not publish. Keep working through fetch/analysis/audit rather
  than waiting for interactive staging answers; surface remaining work and revised
  estimates when the user returns. This authorizes local scope preparation while
  retaining user review before any production publication.
- **F-122 — Pull instrumentation ready for use.** Added private aggregate/per-topic/
  per-attempt audit reports, raw operation timings and actual HTTP retry/backoff
  counts. New runner/stage timing uses a monotonic clock; failed and interrupted
  invocations persist as failed/unknown rather than disappearing. Summary and reply
  batch usage are separate; retained/cache hits are not recharged. Fetch planning
  ranges and analysis ETA updates use work counts and historical task durations,
  excluding the known oversized wall-clock sample. Thirty-three focused importer/
  audit/update tests pass; existing two missing-archive refresh failures remain
  unchanged. Fresh production snapshot copied to a separate local preparation DB;
  no production checkpoint or personal data replaced. Reviewed D-118/D-119 ledger
  commits: authorized local preparation only, no credentials or security issues.
- **F-123 — Audited pull started with frozen scope.** Run ec5e8754-a8ba-486a-952d-
  be419bc7d522 covers 2026-11-03T05:37:28.138Z→23:57:05.284Z from a fresh production
  backup. Discovery used 27 HTTP requests (6 listing pages across two matching
  passes, 21 short-opening reviews), no model calls. All 21 new openings concern
  substantive or mixed education/adoption work and are included with recorded
  reasons under D-119; music remains excluded. Total 86 topics. Baseline fetch
  estimate 16–47 minutes for 931 requests, with new histories/profiles extra.
  Refined reporting so incomplete scope never appears as zero remaining work,
  per-topic CSV includes retained/newly assessed reply counts, and reports/ETAs
  refresh after each completed analysis topic. Thirty-three focused tests pass.
  Reviewed 9cef71c: private atomic audit files, preserved sandbox/auth restrictions,
  no new dependency, no production data replacement or security issue identified.
- **F-124 — Audit repeated profile work during fetch.** Added unique-URL and repeated
  request counts separately from retry counts, with explicit HTTP rollups in the
  readable report. This measures avoidable repeated profile lookups without changing
  fetch/privacy behavior mid-run. Thirty-four focused tests pass. Reviewed e8f9e3a:
  audit-only reporting/state documentation, no new permissions or security issue.
- **F-125 — Fetch complete; measured analysis allowance started.** Audited pull
  fetched 86 topics / 3,260 posts in 19.0 minutes: 352 additions, five edits, four
  unavailable observations. One newly hidden published post was immediately
  restricted; production retains 65 online topics. 1,097 HTTP requests, no retries
  or 429s; profiles account for 751 requests / 400 unique URLs / 351 repeats.
  Frozen plan is 86 summaries + 69 reply batches for 357 replies, retaining 2,893
  unchanged assessments. Historical ETA 138–426 minutes, disclosed to user before
  starting bounded analysis with 210-call allowance, concurrency two and subscription
  authentication. Reports regenerated with the latest audit code after the fetch
  process (which loaded earlier code) exited. Existing localhost review DB has five
  accounts and matching full cutoff; preserve it through a separate rehearsal copy.
  Reviewed 4e26953: aggregate URL counts only, private run files, no new permissions,
  credentials or security issue identified.
- **F-126 — Clarify audit boundary in exported reports.** The spec already excludes
  conversational operator usage; repeat that limitation in audit.json/audit.txt so
  zero classification runner calls cannot be mistaken for zero chat/review tokens.
  Importer model attempts, HTTP work and stage durations remain directly measured.
  Reviewed e39f2d6 checkpoint: operational metadata only, no secrets/security issue.
- **F-127 — Analysis checkpoint and measured tuning candidates.** At 02:14 UTC
  Nov 4, 66/86 topics are complete: 98 accepted calls, nine rejected attempts,
  zero execution failures. All rejected jobs so far subsequently corrected;
  current two-reply batch is active. Most rejections involve claim-accounting
  coverage or unsupported claim categories. No validation rules weakened.
  Forty-eight topics have no detected content changes but still receive fresh
  summaries under the agreed policy. The 21 new threads account for 262 of 357
  assessed replies and 45 of 69 reply batches; already tracked topics account for
  the other 95 replies / 24 batches. These are optimization candidates and workload
  explanations, not an authorization to change the frozen run. Remaining estimate
  51–134 minutes; user receives regular progress and revised estimates. Reviewed
  9ea8a78: report wording only, no security issue; 34 focused tests passed again.
- **F-128 — Persist stage starts before execution.** The operator's bounded process
  window can end while model work is active. Individual attempts already persist
  before invocation; stage records now use the same audit lifecycle, so abrupt
  termination cannot silently omit the stage. Reports are regenerated after the
  stage is finalized. Added an integration test observing the running stage from
  inside the model call, then checking failed and resumed completion records.
  Thirty-five focused tests pass. The current process loaded earlier code; captured
  its Linux process-start uptime before its deadline to retain a process-lifetime
  measurement if continuation is necessary. Reviewed 4b7253a: checkpoint metadata
  only, no secrets or security issue identified.
- **F-129 — Resume after operator deadline with explicit unknown usage.** The
  initial 3h process window ended at 03:17:16 UTC with exit 124, after 77 topics,
  135 accepted calls and 16 rejected attempts. One summary (thread-57219) was
  interrupted; its usage/time remain explicitly unknown. Captured Linux process
  start ticks and observed uptime preserve the initial process duration: 180.6
  minutes including startup and about 36s post-exit observation delay, labeled
  linux_process_lifetime_observed in the stage audit. Saved DB/report elapsed state
  includes that interval. Resumed the 20 uncached jobs with a 35-call allowance and
  2h bound, estimate 20–51 minutes. The user was informed of the interruption and
  continuation; no accepted output is recharged. Reviewed 4e64c48: shared private
  audit lifecycle only, publication/auth boundaries intact, no security issue.
- **F-130 — Rehearsal caught floating-point round-trip mismatch.** All 86 candidates
  validate; 2,893 retained assessments/provenance records and 14 personal tables are
  unchanged. A separate local publication committed atomically, then exact response
  verification caught 55 sub-millisecond timing values changed by one floating-point
  unit during Rust JSON parsing/serialization. No content discrepancy or production
  publication occurred. Keep exact equality; enable the existing serde_json
  float_roundtrip feature (no new dependency), add generated finite-number and real
  publication regression coverage, rebuild and repeat the rehearsal from a fresh copy.
  Frozen analysis artifacts will remain unchanged; no additional model calls needed.
  Reviewed 7ff1e10: operational checkpoint metadata only, no security issue.
- **F-131 — Precision repair and fresh publication rehearsal pass.** Enabled the
  existing serde_json float_roundtrip feature, preserving exact numeric state rather
  than weakening publication equality or changing frozen artifacts. Added generated
  finite-bit coverage across exponent/sign/mantissa boundaries plus real failing
  timing values through the actual atomic publisher. Clippy and all 43 Rust tests
  pass; release rebuilt. Fresh rehearsal on a copy of the prior localhost preview
  succeeds: one atomic publication, 86 topics / 3,260 posts, schema 7, all 14 personal
  tables unchanged and all five local accounts retained. Draft verification also
  proves 2,893 retained analyses/provenance unchanged, hidden source redacted and the
  production baseline/cutoff untouched. No extra model calls. Deploy this server
  precision fix before later staging/publication on Fly. Reviewed de14b63: diagnosis
  only, no secrets/security issue. Rehearsal process peak RSS was 1.24 GiB with the
  workstation's default Node heap; verify a bounded heap before Fly publication.
- **D-120 — Prepare measured import memory headroom without a live resize.** The
  122 MiB prepared bundle exceeds a 384 MiB Node heap. A complete 512 MiB heap
  rehearsal passes at 782,272 KiB parent RSS and 165,036 KiB maximum publisher RSS;
  the rendered preview server holds 317,296 KiB RSS. Concurrent import plus reading
  therefore has insufficient headroom on the current 1 GiB Fly Machine. Prepare
  2 GiB in fly.toml and a 512 MiB Node heap limit in the image for the next reviewed
  deployment. Do not resize or deploy now. Keep this explicit in the handoff/final
  review; no schema/volume change or additional model call is involved.
- **F-132 — Prepare capacity and verify the review site.** Local Fly configuration
  now requests 2 GiB and the runtime image bounds Node heaps at 512 MiB. Forty Node
  importer/audit/update/deployment tests pass, plus runtime smoke; 43 Rust tests and
  Clippy passed for the precision repair. Full real-bundle rehearsal passes at the
  512 MiB heap cap with unchanged personal data, one atomic publication and no
  source/model calls. Inspected the rendered grants-page screenshot. HTTP checks:
  preview has 86 topics / 3,260 posts / zero unavailable / no privacy-review mode;
  production still has 65 / 2,912 / zero unavailable. Four newly unavailable source
  posts were restricted during fetch (the earlier one-post checkpoint was partial),
  so production currently shows original-discussion mode for thread-55267,
  thread-58733 and zcg until the reviewed publication. All remain online.
  Independent history checks preserve 102 releases, 450 renditions, 2,923 source
  revisions and 100 source pulls; all 2,893 retained source/rendition versions remain
  identical, while the five edited posts get new source versions. No live resize,
  deployment, publication or GitHub push. Reviewed e1e2cc8 and b654c0f: precision
  parsing and measured configuration only, no new dependency or security issue.
- **F-133 — Audited import ready for user review.** All 86 topics are analyzed and
  validated; the separate localhost preview serves 3,260 posts with five local
  accounts preserved. Frozen prepared bundle and per-category/topic/attempt audit
  are recorded in HANDOFF. Final measured counts: 175 attempts, 155 accepted,
  19 rejected then corrected, one interrupted with unknown usage; 3,494,329 known
  input tokens (1,461,504 cached subset), 814,079 output. Fetch took 19.0 minutes;
  analysis observed wall time 222.8 minutes, within the frozen 138–426 minute range.
  Operator setup/testing/chat usage remains outside importer measurements. No active
  model work remains. Review is pending; no production publication, deployment,
  resize or GitHub push. Reviewed ad0d804: fixed runtime resource configuration and
  exact contract tests only, no secrets, added privileges or security issue. Preview
  health remains OK. Handoff records precision-fix and memory prerequisites so the
  later deployment can publish this bundle without repeating model work.
- **D-121 — Stop production mutations during review-only pulls.** User reports
  the live featured title and filters changed without deployment authorization and
  objects to production changes. Do not treat the prior immediate-restriction
  workflow as authorization for further live writes during local preparation.
  No production repair, restriction removal, deployment or publication is authorized
  by the diagnostic question. Diagnose read-only, explain the actual writes, and
  keep any repair preparation local pending an explicit production instruction.
- **F-134 — Live degradation traced to the local pull's production-write hook.**
  work/run-audited-pull.mjs intercepted restrict and used Fly SSH to write four
  restrictions to /data/zforum.sqlite during fetch. Fresh public catalog compared
  with the pre-pull SQLite confirms unchanged release IDs but visibility_pending
  for thread-55267 (55267/30), thread-58733 (58733/2) and zcg (58611/53,
  58656/190). server/src/visibility.rs replaces affected titles with Original
  discussion and strips derived analysis; site/js/topic.js consequently omits
  filters. No code deploy or full-import publication was necessary to cause this
  visible production change. The operator incorrectly equated unchanged releases
  and online originals with an unchanged live experience. Earlier reporting was
  misleading; user was given a direct explanation and responsibility acknowledged.
  Diagnostic public response is private work/live-visibility-investigation.json.
  No production mutations made during this investigation. Reviewed 4b78c5c:
  documentation only, no credential contents or security issue identified.
- **D-122 — Enforce preparation without production changes.** User explicitly
  requires that production never change during a pull. Supersedes the immediate
  privacy-restriction exception in D-102 and earlier refresh instructions: hidden,
  deleted and unavailable source stays in private draft observations until explicit
  reviewed publication. Remove fetch-time restriction callbacks and generic server
  access from preparation, remove staging-time restrictions, remove the custom
  runner's Fly hook, and reject preparation against production storage/runtime.
  Apply the boundary to both maintained import and legacy refresh entry points;
  production operator commands must reject fetch. Test hidden/deleted/unavailable
  source, interruption/resume and preparation target aliases, plus unchanged live
  catalog/releases/restrictions until explicit publication. No live write, deployment,
  GitHub push, new forum pull or model call is authorized by this prevention task.
  Reviewed 23cc2e1: incident documentation only; no credentials or security issue.
- **F-135 — Enforce local preparation and defer visibility changes to publication.**
  Removed the custom runner's Fly/token/SSH hook and the shared fetcher's restriction
  callback. Import/legacy fetch no longer invokes server writes. Shared preparation
  guards reject production runtime/storage and symlink/hard-link aliases before
  preparation state changes; production command rejects fetch/analysis. Bundle staging
  now reconstructs private source/checkpoint state without invoking fetch or applying
  restrictions. Atomic publication records hidden/removed restrictions in the same
  transaction as all releases; failed publication rolls them back, while successful
  publication prevents unsafe older-release rollback. No schema/dependency change.
  Forty-five focused Node tests, two relevant legacy tests, all 44 Rust tests, Clippy
  and release build pass. Full real-bundle rehearsal with a 512 MiB heap passes:
  86 topics / 3,260 posts / five local accounts; all 14 personal tables preserved;
  86 source-history records, one atomic publication, zero restriction commands,
  network fetches or model calls. Evidence work/preparation-isolation-*. Existing
  prepared bundle/artifacts unchanged; preview still serves its prior rehearsal.
  No live repair, production write, deployment or push. The deployed image still has
  its older command; new production-side enforcement requires the next approved
  deployment. Reviewed 0f972a1: authorization ledger only, no security issue.
- **D-123 — Apply measured savings to future pulls.** User authorizes skipping
  summaries for unchanged topics, reducing rejected batches and caching repeated
  profile lookups. Freeze new policies into future run settings/snapshots; keep the
  already prepared import and its prompts/artifacts unchanged. Reuse only a checked
  published summary with identical full source and matching summary prompt, retaining
  generation provenance; changed/hidden/deleted source gets a fresh full summary.
  Add explicit claim-type/claim-preservation guidance and retry only invalid reply
  records where the envelope permits, preserving validated records across resume.
  Cache validated public profile results within one frozen pull, including resume,
  but not across later pulls; expose cache hits and retained summaries in audits and
  estimates. Tests must cover changed-source invalidation, malformed output, retries,
  cache lifetime/failure and existing frozen-artifact compatibility. No forum/model
  calls, production writes, deployment or GitHub push are part of this implementation.
  Reviewed de98a3c: guards fail closed, SQL remains parameterized, restrictions share
  atomic publication rollback, no secret exposure or security issue identified.
- **F-136 — Future-pull savings tested and ready for review.** Implemented checked
  summary reuse for unchanged full source/matching prompt, preserving generation
  provenance; changed source still receives a fresh full summary. Added explicit
  claim-type/preservation guidance and partial-batch repair with strict independent
  validation, durable accepted-record checkpoints, complete final validation and
  per-post actual-request provenance. Profile results cache within one frozen pull,
  including resume/concurrency, with fresh caches next run and no cached failures.
  Audit/CSV/preview report retained summaries, profile cache hits and salvaged reply
  records; estimates exclude retained work and small partial-repair timing samples.
  Sixty-three focused Node tests pass, including source mutations, per-profile scope,
  all three-reply valid/invalid subsets, malformed envelopes, interrupted resume,
  provenance rejection and real SQLite staging/publication. Integration fixture
  initially omitted the stored summary while copying a published baseline; tracing
  proved that omission, the fixture was corrected, and the strict production baseline
  check was preserved. All 86 already-prepared candidates still validate; prepared
  bundle SHA unchanged. Non-fetch CLI/private-runner stages use frozen run settings.
  No schema/dependency change, forum/model call, live write, deployment or push.
  Actual reduction in first-pass model rejections is not measured until a future pull.
  User asked about delay; explained partial-retry scope and committed to final delivery
  rather than further expansion. Reviewed ccfe0c2: ledger only, no security issue.
- **D-124 — Deploy reviewed audited import and push GitHub.** User explicitly
  authorizes deployment and push after confirming that restoring the live featured
  topic requires both code deployment and atomic publication of the prepared content.
  Deploy current committed code to zencash, including 2 GiB memory, precision repair,
  production-isolation guards and future-pull savings. Preserve the existing Machine,
  volume, SQLite and personal data. Take a consistent pre-deploy snapshot, run the
  deployment gate, transfer the exact reviewed prepared bundle, stage without changing
  public content, publish the whole run atomically and verify live topics/featured
  filters plus personal-state preservation. Push committed main without rewriting
  history. No new forum fetch or model analysis; frozen import policies remain intact.
  Reviewed ecf79c7: strict cache/baseline/repair validation, parameterized queries,
  private atomic files and production guards intact; no security issue identified.
- **D-125 — Upgrade the existing production Machine to a performance CPU.** User
  explicitly authorizes a performance CPU after seeing publication delays and
  intermittent health-check failures on shared-cpu-1x. Keep one Machine, one CPU,
  2 GiB RAM and the existing SQLite volume; change CPU kind to performance in both
  Fly configuration and the existing Machine. Wait for the committed import's
  reporting/lock to finish before restarting. Fly documentation lists shared CPUs
  at 6.25% sustained quota versus 100% for performance; published performance-1x
  2 GiB pricing starts at $33/month and varies by region, with storage/traffic extra.
  No new forum/model work. The reviewed import is already complete in SQLite:
  86 published topics, run ec5e8754-a8ba-486a-952d-be419bc7d522. GitHub main has
  already advanced to 53986a3; final configuration and verification notes follow.
- **F-137 — Publication committed; move reporting off the throttled shared CPU.**
  SQLite directly confirms all 86 topics published and the run complete; report.json
  also records complete with finished_at 2026-11-04T05:48:01.009Z. The remaining
  CLI process is rendering reports after commit. To apply D-125 promptly, stop only
  this reporting process, then restart the same Machine with performance CPU and
  regenerate the report from the completed run. This refines the reporting wait in
  D-125 without repeating publication, fetching content or analyzing replies. Preserve
  the explicit interruption in deployment evidence; verify database and reports after.
- **F-138 — Reviewed import live; performance CPU verified.** Deployment gate passed
  (Node deployment/import tests, 44 Rust tests, Clippy, release/auth builds and runtime
  smoke); five updated deployment-configuration tests pass. Deployed 53986a3 image
  sha256:35e1dea4ad91f9b0be72d7bdff3843e8404cf3d48a19f27457b45c992cb6124e.
  Exact prepared bundle hash verified; staging left public catalog byte-identical.
  Atomic publication completed all 86 topics / 3,260 posts, cutoff
  2026-11-03T23:57:05.284Z, zero forum/model calls. Shared CPU staging produced
  intermittent health failures; low-priority publication completed but reporting
  lingered. Confirmed persisted completion, terminated report renderer with SIGTERM
  (143), waited for lock release, then applied authorized one performance CPU / 2 GiB
  to the same Machine/volume. A subsequent SIGKILL attempt did not run because the
  Machine was already restarting. Completed reports regenerated on performance CPU;
  Fly checks and public health now pass. No publication replay or database replacement.
  Browser checks and inspected screenshot show restored featured title/filters;
  public catalog has zero unavailable/privacy-review topics. Consistent snapshots
  preserve five accounts, all credentials/recovery/preferences and all old history.
  Strict personal comparison flagged one concurrent visit: last_visit and active
  advanced together at 05:54:21, cutoff became previous active; all other fields and
  twelve other personal tables identical. Separate exact activity review passed.
  Ten hidden posts remain redacted, schema 7, integrity/foreign keys valid. Startup
  Tigris backup after publication completed 05:54:17.880. Evidence work/audited-release-*.
  GitHub application push to 53986a3 succeeded; final CPU/docs push follows. Reviewed
  67b7f7c/b374b8e documentation and 73d5ce7 config/tests: no secrets, new network access,
  authentication/database changes or security issue. User verification remains pending.
- **D-126 — Prepare the next pull for review, without deployment.** User requests
  another pull and analysis while away, with the CSV and readable comparison ready
  on return before separately authorizing deployment. Use a private local copy of
  the verified post-publication snapshot, cutoff 2026-11-03T23:57:05.284Z, current
  frozen optimization policies and subscription model. Review newly discovered
  openings conservatively as in D-118/D-119; leave exclusions for user review.
  Produce preview and usage audit artifacts; no production writes, deployment or push.
  Preliminary anonymous feed count was 113 new public posts across 37 threads at
  2026-11-05T00:30:49Z; full histories and edits can increase the actual import work.
- **D-127 — Preview the completed pull on localhost.** User asks to view the
  prepared content locally. Stage and atomically publish the validated bundle only
  into a new copy of the previous localhost preview database, preserving its
  personal state. Start bounded localhost server on port 8001. Production unchanged.
- **D-128 — Publish the localhost-reviewed November 4 pull.** User authorizes
  deployment after reviewing localhost. Transfer the exact validated prepared bundle
  for run 9c351205-9ad9-4307-a5c0-7b61d0874de8, stage privately and publish atomically
  on the existing production database. Take consistent pre/post backups, verify
  personal state and historical preservation and live content. No fresh forum/model
  calls or replacement of the live database. Application code is unchanged since
  the prior deployed build; content publication does not require an image restart.
- **F-139 — Reviewed pull published and verified.** D-128 completed content
  publication at 2026-11-05T04:01:53.287Z: 107 topics / 3,553 posts / six accounts.
  Remote bundle hash matched, staging left catalog unchanged, all published catalog
  entries exactly match reviewed localhost. No image restart or new model/forum work.
  All 14 personal tables identical; all previous releases/renditions/source history
  preserved; integrity/FKs pass. Backup first failed with disk full. Removed only
  the three redundant transfer copies created for this deployment after local copies
  were validated; offsite retry succeeded at 04:04:14.400Z. Fly SSH container detection
  panicked twice; explicit --no-container succeeded. Health checks pass. Evidence
  work/pull-20261104-*. Reviewed authorization/documentation diffs: no secrets or
  security changes. User live verification pending; no GitHub push requested.
- **D-129 — Run a direct, pinned Cloudflare security audit.** User authorizes
  downloading Cloudflare's skill without skills.sh, Vercel CLI, npm installation or
  global skill registration, and auditing a clean source copy with accessible
  explanations. Pin upstream c1c8a8c1471069fb0e188eeaff69b8e8db6564a8 and record
  hashes. Keep audit/reference artifacts outside this repo, exclude credentials,
  private work and databases, and enforce isolation before executing validators or
  target code. Source-only review remains permitted when execution is unavailable.
  No production access, deployment, application fixes or GitHub push authorized.
- **D-130 — First audit pass uses Cloudflare quick profile.** As explained to the
  user, use four reconnaissance assignments, one hunter wave, one final coverage
  critic and independent candidate verification. This is explicitly partial coverage,
  not a comprehensive security certification. Pinned files/source/report workspace
  is outside the repository (local path redacted). Source snapshot is a289384; 178
  tracked files included, archived prototype and binary/database artifacts excluded.
  Hunters inspect source only; validators use a no-network read-only bubblewrap
  environment with bounded CPU, address space, process count and wall time. Initial
  pre-namespace process limit failed because host UID thread count exceeds 64;
  applying the same limit inside the new namespace succeeds. No limits relaxed.
  Reviewed a289384 authorization-only diff: no credentials or executable changes.
- **F-140 — Pinned Cloudflare quick source audit reported.** Saved direct upstream
  reference and clean a289384 source snapshot outside repo (local path redacted),
  with verified SHA256 manifests.
  Four recon reviewers, five hunters, final coverage critic and fresh candidate
  verifier produced 31 source checks across 65 files. Ledger: 13 covered, one
  independently disposed candidate, three deferred units. No application runtime
  tests; zero confirmed findings. One needs-validation lead: empty/bookmark-clear
  updates can allocate own-account state for nonexistent post keys; meaningful
  shared-resource impact is unproven, no severity assigned. Final independent review
  preserves authentication/rate controls, intended unavailable-bookmark retention
  and account-deletion cleanup. Three deferred lifecycle paths: persisted speech,
  topic merging and partial model repair/resume. Both Cloudflare validators pass
  inside the restricted read-only/no-network environment. Reports include exact
  limits, source evidence, coverage gaps and bounded next validation steps. No
  installation/dependencies, source fixes, production access, deployment or push.
  Reviewed e01f13e documentation diff: no secrets or executable changes. User review
  of report remains pending; workflow completion is not a security certification.
- **D-131 — Standard security audit with dependencies; no deployment contact.**
  User authorizes standard Cloudflare review and dependency advisory review, but
  explicitly prohibits touching actual deployment. Review deployment definitions
  exclusively from source: no Fly/SSH/cloud API, production endpoint, credentials
  or production database access, even read-only. Use pinned Cloudflare instructions,
  clean source snapshot, isolated offline dummy-data tests where enforcement is
  verified, multi-wave coverage review and separate independent candidate/final
  verification. Public advisory lookups are allowed for dependency review; no
  installer or dependency downloads for target builds. No fixes or push authorized.
- **D-132 — Explain audit outcomes for an amateur.** User emphasizes education as
  a key deliverable. Final report and response must explain what was tested, why it
  matters, what results actually demonstrate, what remains unknown and practical
  priorities in plain language. Separate demonstrated security failures, correctness
  or hardening improvements, dependency maintenance and unverified live facts.
- **F-141 — Standard source/local security audit reported for owner review.**
  Pinned Cloudflare reference c1c8a8c1471069fb0e188eeaff69b8e8db6564a8; reviewed
  immutable source 70188e0 in the external audit workspace (local path redacted).
  All 178 source hashes and reference hashes verified unchanged. Run-2 REPORT.md,
  FINDINGS-DETAIL.md, NEEDS-VALIDATION.md, findings/coverage/dependency JSON and metadata
  retain the evidence. Standard workflow used 21 invocations with no strict budget:
  four recon reviews, execution-boundary follow-up, dependency review, ten hunters,
  three coverage critics and separate candidate/final-record reviewers. First critic
  added a database-migration boundary; source and dummy failure/reopen checks closed
  it. Post-wave2 and distinct final critic accepted no further coverage work.
  Ledger: 20 covered, one candidate-history unit finally rejected, one out-of-scope
  live-deployment unit; zero blocked/deferred, 66 owned checks across 87 source paths.
  Zero confirmed and zero retained needs-validation security records. The earlier
  reading-clear hypothesis was independently reproduced with three dummy keys:
  only owner rows allocated, repeat idempotent, other account unchanged, deletion
  cleans up. Security claim rejected for absent demonstrated meaningful shared harm;
  retain correctness/hardening and reopen only with new bounded security evidence.
  Saved speech can replay previously public local text after restriction-only cold
  reload; no new unauthorized reader established. Privacy/correctness improvement.
  Public dependency review checked 209 unique Rust name/version pairs and 66 matching
  RustSec records. WebAuthn core 0.5.4 matches GHSA-22w3-693w-x895, fixed in 0.5.5,
  but required allow_subdomains setting is absent; recommend tested maintenance,
  not a confirmed application vulnerability. OS/native/image inventory incomplete.
  Offline bubblewrap tests produced 91 passing executions including one independent
  repeat; catalog suite failed to load missing generated site/data/zcg.json. Initial
  compiler-alternative resolution failed; naming existing GCC fixed the environment
  without installing packages or weakening assertions. All target execution used
  read-only inputs, isolated network, explicit environment, ephemeral scratch and
  resource/time limits; parent safely retained bounded logs. Both report validators
  pass. Accessible report explains boundaries, experiments, classification and limits.
  No actual deployment contact (even read-only), production data/credential access,
  model/forum calls, application fixes, dependency updates, installer or GitHub push.
  Only external audit artifacts and repo documentation changed. Prior documentation
  commits 70188e0/284fda7 reviewed: no executable changes or credentials. Workflow
  artifacts are ready; owner review/acceptance remains pending.

- **D-133 — Implement scoped medium-report recommendations locally.** User requests
  fixes from audit-01 plausible/medium after a plain-language explanation, delivered
  before changes. Clarification: account alerts are instructions for the owner only;
  do not access or configure provider accounts. Preserve existing analyses and keep
  hidden-context reuse invalidation deferred. Implement the remaining eight reports
  (including the two coordinated Markdown findings) in tested logical commits.
  No production access, publication, deployment or GitHub push. Alert guidance must
  distinguish provider-visible usage from local observations and detection from
  prevention. Existing accepted analyses must not be discarded or regenerated.
- **F-142 — Bound both Markdown recursion paths and contain post failures.**
  Eight-level parser limits cover quotes and inline emphasis/link nesting; overflow
  stays literal. Rendering errors remain visible and logged, with retryable expansion.
  Bulk/direct-link requests are separate from successful expanded state. Generated
  nesting cases include 50,000 quote markers and 10,000 emphasis pairs; DOM/excerpt
  checks preserve text and bound trees. Initial new fixture omitted required transform;
  corrected its invocation without weakening assertions after reporting the failure.
  Focused Node checks and bounded Chrome integration pass; desktop screenshot inspected.
  No content analysis, account, production, or provider configuration changed. Scope
  ledger a1e9979 reviewed: documentation only, no security concern. User verification
  and final cross-batch review remain pending.
- **F-143 — Async bounded passkey verification implemented locally.** Removed
  blocking process/poll/thread work under the application lock. A two-permit async
  supervisor cleans up children and pipe futures on completion, timeout, cancellation
  and output failures. Challenges remain consumed; finish rechecks expiry, current
  credential data/ownership and add-passkey session validity. Existing recovery
  transaction remains authoritative. Forty-six Rust tests, strict Clippy, debug build
  and real browser WebAuthn registration/login/add/recovery/revocation flow pass.
  New helper tests cover excessive/malformed output, nonzero exit, request size,
  ten-second timeout, saturation, cancellation, process reaping and permit reuse.
  Single-worker delayed-login tests reject replay/deleted account/deleted or changed
  credentials; concurrent health calls measured 0.094–0.238 ms locally, not production.
  Initial route fixture used a too-short dummy account ID; corrected after reporting
  failure; assertions retained. Markdown commit c630f70 security diff reviewed: bounded
  parsing, DOM text rendering and explicit errors preserved; no new concern found.
  No live deployment or account access and no accepted analysis changes.
- **F-144 — Efficient progress query/cache and account-read throttling.** Schema 8
  replaces both correlated latest-row scans with window ranks and adds supporting
  index/cache with transactional invalidation triggers for all feedback/clear/mood
  mutations and account deletion. Existing progress semantics match the original
  query, including multiple renditions, moods, clears and empty accounts. Query-plan
  checks use the supporting index without correlated scans. SQLite 3.50.2 debug
  benchmark, three renditions/post: 500/1000/2000/3260 cold calculations measured
  15.2/26.9/57.2/89.8 ms; cached means 8.3–11.6 us. Not production measurements or
  a strict complexity guarantee. Per-account 120/min /api/me limit and outside-lock
  serialization added. Full history bounding/read isolation remain current work.
  All 49 Rust tests, strict Clippy and debug build pass. Fixture failures exposed
  duplicate dummy rendition and old-schema reconstruction retaining schema-8 objects;
  both reported before corrections; old-row preservation assertions remain and new
  cache emptiness is asserted separately. Tools accept schema 8. No analyses changed.
  Reviewed 9203d30 security diff: no shell construction or secret logging; verifier
  permit/cleanup ownership and post-await account checks retained, no new concern.
- **F-145 — Bounded reading state and browser pagination.** Schema 9 cleans only
  all-false rows and retains 64 latest device visits; 50,000 reading-entry quota
  preserves updates/removals and existing meaningful unavailable state. DB write path
  enforces visibility/empty-patch semantics transactionally. /api/me and personal
  write responses no longer contain reading history; reading write returns one entry.
  Indexed 200-entry keyset pages support topic and bookmarked scopes. Browser loads
  topic history independently, merges pages with local-write precedence, and explicitly
  loads additional saved pages. Shared read allowance raised from 120 to 600/minute
  to accommodate legitimate pagination. No silent bookmark eviction or analysis work.
  Fifty-four Rust tests, strict Clippy, 43 focused Node tests and Chrome integration
  pass. Real browser seeded 220 additional unavailable bookmarks, checked 200 then
  221 loaded entries and disappearance of Load more; inspected pagination screenshot.
  Oversized 50,001-entry fixture returned 200 rows / 8,802 bytes in 0.625 ms locally.
  Migration/reopen checks preserve meaningful hidden/missing state; API tests verify
  bounded account/history responses and nonexistent clear no-ops. Updated an incorrectly
  transcribed expected bookmark flag after reporting the failing test; assertions now
  check both exact flags. Read workload isolation remains in the next content batch.
  Reviewed 3546e7f: parameterized account filters, transactional cache invalidation and
  account-specific throttle preserved; no new security concern identified.
- **F-146 — Lightweight listings and independent read workers.** Schema 10 maintains
  publication/rollback metadata without regenerating analysis. Browser startup and
  directory navigation request only listings; per-topic content loads on navigation
  and current-topic refresh, with scoped ratings/feedback. Full-corpus helper exists
  only as a test oracle. Eight bounded SQLite workers perform heavy reads/serialization
  outside the app mutex; cancelled requests retain slots until worker completion.
  Fifty-six Rust tests, strict Clippy, 39 focused Node checks and Chrome pass; screenshot
  inspected. Actual listing statistics match original JS calculations exactly. Corrupting
  an unrelated release leaves listing/current-topic reads intact. Saturation returns
  503 while health measured 0.155 ms on a single runtime thread. These are local results.
  Tests exposed a wrong restriction fixture column and asynchronous navigation redraw
  cancelling an animation; reported before fixing, assertions retained. Navigation now
  completes reads before showing controls and rejects superseded responses. Full-content
  validation remains in the offline grouping tool. Reviewed eb76331: account-scoped
  history reads and bounded storage preserve meaningful state; no new concern found.
  Existing analyses and provider accounts unchanged. User verification remains pending.
- **D-134 — Preserve historical analysis identities while hardening new requests.**
  D-133 requires no discarded/regenerated analyses. Retain the old view serializer
  solely to reconstruct historical artifact hashes, with explicit frozen-format
  selection. New snapshots/jobs use structured input; every actual model invocation,
  including resumed old runs and retries, passes the structured serializer. Historical
  prompts/rubric hashes and retained-analysis provenance stay unchanged. Record actual
  request hashes separately as before; no behavioral model eval is claimed without
  running one. This is a compatibility exception required by the user's preservation
  instruction, not a second input format for new model calls.
- **F-147 — Structured model input with preserved accepted artifacts.** Initial job,
  refresh/import, bounded reply context and retry calls now use one JSON envelope.
  Targets are explicit; quote claims have available-source matching status; previous
  summaries and retries remain data. Fresh checked random delimiters are reading aids,
  not a security boundary. New snapshots carry the format; historical serialization
  is hash reconstruction only. Fifty focused Node tests pass, including hostile
  fields, line endings, quotes, hidden records, context, retries and retained analyses.
  All 11 existing accepted results match their original view hashes reconstructed
  from the local built corpus. No accepted result or rubric/prompt file was changed.
  Two older refresh tests cannot run: archived manifest.json is absent in this
  checkout and the searched original checkout; no substitute fixture was fabricated.
  An incomplete new test expectation was corrected after reporting it, to assert
  full original quote attribution and body. No behavioral model evaluation was run.
  Security review of ade4c10: SQL values parameterized, visibility snapshot retained,
  bounded permits outlive cancelled reads; no new concern found. ae0df2a is a scope
  record only. Operator-review and account-alert guidance remain active work.
- **F-148 — Structured human review and enforced publication evidence.** Labelled
  complete JSON packets/previews expose control/bidi/invisible characters without
  changing source values. Discovery scans full available openings; later/final scans
  cover full fetched bodies, quotes and staged candidate text. Versioned heuristics
  record coverage/offsets and bounded escaped excerpts. Only findings create a report;
  clean complete scans remove stale reports and need no acknowledgment. Findings
  require a human interactive acknowledgment, with exact digests and audit history.
  Scan regeneration invalidates it. Missing/stale/incomplete evidence blocks imports,
  refresh publication, production wrappers and direct publish/publish-import/merge.
  Rust validates exact file bytes and current scan/report/ack before opening the DB.
  Direct-file review supports existing analyses without rerunning them. The review
  boundary does not defend against an administrator rewriting files or the database.
  Schema 11 records exclusion reversals and prior decisions atomically; reinstated
  untracked threads enter the next full import even before the activity cutoff.
  Strict Clippy, debug/release builds, 56 Rust tests, browser and real WebAuthn flows
  pass. Broad Node run: 195/197 pass; the only two failures require the absent archived
  snapshot manifest. Integration tests exercise actual server CLI refusal/acceptance,
  tampering, stale reports, acknowledgment, publication blocking and reversal discovery.
  Updated the old excerpt-field assertion after reporting its failure; packet bounds
  unchanged. Reviewed 88f98b5: canonical string serialization, ownership and targets
  retained; historical serializer is not used for model requests. No new concern found.
  No live publication, provider account changes, accepted-analysis edits or model calls.
- **F-149 — Resolve measured concurrent cache-write contention.** Final review added
  an eight-reader cold-cache test; it reproduced SQLite database-is-locked errors after
  valid progress calculations. Reported before fixing. Cache-only busy/locked inserts
  now roll back and return the computed read snapshot; stale cache writes are not
  retried, and other errors still surface. The concurrency fixture has a nonzero head
  mean; a trigger-induced cache failure proves non-contention errors remain visible.
  Full 57-test Rust run plus the added error test, all four progress tests, strict
  Clippy and debug build pass. Schema/accepted analyses unchanged. Security review of
  18d190e: structured untrusted display, parameterized reversal transactions, exact
  publication byte checks and candidate/report acknowledgment binding verified; no
  new concern found. Workflow evidence assumes trusted operator filesystem access.
  Deterministic corpus rebuild was attempted and fails on the same missing archived
  manifest as the two Node tests; no input or accepted analysis was fabricated/replaced.
- **F-150 — Owner alert guidance and final handoff.** README explains supported
  Codex usage views and local telemetry/expiring work-window detection, GitHub Mobile
  authentication prompts/security-log review, Google security notifications and Fly's
  documented lack of customer-facing organization audit logs. Official sources checked;
  no universal away-period/token-use/login-attempt alert is claimed. No provider
  settings, credentials, notification destinations or services were changed. Guidance
  is detection only and does not implement the deferred sandbox redesign. Handoff now
  records implemented commits, schema/API/publication changes and missing-snapshot
  verification limits. Reviewed b4ae685: rollback on cache-only contention preserves
  read results without caching stale means; other errors remain visible. No new concern.
  Issues are not closed: user/expert verification and separately authorized deployment
  remain outstanding. Existing analyses and the hidden-context reuse policy preserved.
  Final aggregate Rust run: 58/58 passing; final release build and diff check pass.
- **D-135 — Integrate and verify the sister checkout's audit fixes.** User authorizes
  the recommended integration steps after explanation of schemas 8–11 and browser/
  server API changes. Import the 12 committed changes through 9fececf from the local
  zforum-fixes repository with Git history intact; preserve this checkout's databases,
  credentials and import/model artifacts. Review changes, rebuild/test in this checkout,
  rehearse migration on a disposable copy of an existing local snapshot and verify
  meaningful personal state and analyses. Investigate the missing archived fixture
  using existing local sources, never invent content or rerun analyses. Prepare a
  coordinated browser/server deployment and database-aware rollback procedure.
  Clarification of live deployment/GitHub scope is pending; meanwhile no production
  contact or push. Integration and tests are authorized independently. Preserve the
  deferred hidden-context policy and owner-only alert setup. User verification of
  fixes remains required before closing audit issues.
- **D-136 — Conditional deployment and GitHub authorization.** User clarifies that
  successful tests authorize coordinated Fly deployment and GitHub push. If tests
  reveal issues, report the exact failures/questions and wait for the user's response
  before deployment. Continue independent integration, review, local tests and migration
  rehearsal. A known missing-fixture failure is still an issue under this condition;
  do not silently waive it. No new forum pull or model analysis is authorized.
- **F-151 — Sister fixes integrated and migration rehearsed; conditional deployment held.**
  Recorded scope in da04b8d then merged 12 sister commits through 9fececf as 6d2b188.
  Only ledger append conflicted; preserved both histories and all entries. Source tree
  exactly matches sister checkout except integration ledger. Security review of merge:
  bounded verifier lifecycle/post-await checks, account-scoped parameterized SQL,
  structured source records and exact publication evidence retained; no new issue found.
  Offline debug/release/helper builds, strict Clippy and 58 Rust tests pass. Broad Node
  tests: 195/197 pass; two fail before execution on absent archived crawl manifest.
  Legacy rebuild independently reproduces that ENOENT. Runtime smoke, Chrome general
  UI/history pagination and real WebAuthn ceremonies using disposable virtual authenticators
  pass; screenshots inspected. Migration of a COPY of local after-pull-20261104.sqlite
  from 7 to 11 passed, including reopen/integrity/FKs; all original table rows unchanged,
  six accounts/107 topics/3,553 posts and existing analyses preserved. All 107 new
  listing rows agree with original cards/metadata/statistics; HTTP listing 95,846 bytes.
  Source snapshot hash unchanged; local migration about 81 ms. Evidence in
  work/fixes-integration-*; rehearsal work/rehearsals/fixes-qFR4Wr/zforum.sqlite.
  User was asked whether missing-input failures could be excepted, and instead requested
  a history investigation and explanation. No exception, deployment or push authorized
  while these failures remain. No production contact, forum request or model call.
- **F-152 — Historical crawl was untracked and absent at transfer, not removed by fixes.**
  Searched full non-shallow Git history at original data/crawls and archived paths,
  all fetched GitHub branches and reflog-reachable object names. No manifest or crawl
  payload found. d952f72 initially ignored data/; b89f207 retained that ignore and
  2ac8198 moved it into archive/research-prototype/.gitignore. Archived HANDOFF states
  the 36 MB snapshot 20261031T215141Z is gitignored and does not survive rebuild.
  Original transfer ZIP contains source, work and generated site/data, no crawl payload.
  Commit 7560222 (Nov 2) explicitly recorded the same missing manifest and failing
  refresh/rebuild checks immediately after restoration. There is no evidence of a Git
  deletion; original environment loss time is unknown. The two tests exercise resume,
  cache identity, comparison/tamper rejection and three-worker deterministic assembly
  with recorded mock outputs. Both stop during input loading, not failed behavioral
  assertions. Original backup recovery or an explicitly approved self-contained test
  fixture change is needed; new fixtures would not establish historical rebuild identity.
- **D-137 — Make verification reproducible without untracked historical files.** User
  authorizes a safe durable fix for tests after the missing-crawl investigation. Use
  explicit committed fixtures and deterministic mock model responses; preserve resume,
  identity, tamper, concurrency and exact-output assertions, and verify sensitivity.
  Check other tests for ignored-input dependencies and run the normal gate in a fresh
  tracked-files-only checkout. Build required binaries before integration tests. Keep
  historical corpus reconstruction an explicit separate operation that fails loudly
  without its original inputs; do not fabricate the lost crawl or silently skip failed
  checks. No accepted analysis or production data may be regenerated/replaced. Record
  the distinction between fixture verification and historical rebuild provenance.
  D-136 conditional deployment/push authorization continues only after the revised
  reproducible checks pass; report new failures before changing expectations.
- **D-138 — Correct deterministic test setup after restored tests execute.** User
  approves controlling request-delimiter randomness only inside the serial/parallel
  test, retaining exact artifact equality and production randomness. Also approves
  changing parsed source text in the new corruption check, rather than only its raw
  copy, because historical serialization reads parsed segments. Diagnostic evidence:
  two requests differ only by DATA UUID; changing a segment changes the historical
  view hash. Browser and real passkey tests already pass using the retained fixture.
- **F-153 — Reproducible checks pass from a source-only tree.** Retained parsed public
  source from the generated handoff corpus as tests/fixtures/zcg-source.json (355 KB),
  containing only original thread/post source and public profile creation/status fields.
  Re-parsing matches original source_sha256; all 11 recorded view hashes match and
  accepted-result validation/reassembly equals the preexisting generated corpus object.
  No model output, production database or legacy HTTP-crawl artifact changed. Tests
  now use this explicit fixture; browser seed is assembled in disposable storage.
  Shared historical result validator exported without changing its behavior. Both
  gates build binaries before tests; deployment gate includes the complete normal gate.
  In fresh work/reproducible-clean-7livqt3m, with no ignored inputs or initial binaries:
  locked offline builds/Clippy, 198 Node tests, 58 Rust tests, runtime smoke, Chrome UI
  and actual WebAuthn ceremonies all passed. No skipped tests. Test-only fixed UUID
  preserves exact serial/parallel artifacts; explicit job completion checks prove
  out-of-order execution and one call per job. Removing canonical result sorting in
  the disposable source tree made the test fail; source restored byte-identically.
  Logs work/reproducible-*.log. No forum/model calls or production mutations. Fresh
  Fly status access succeeds; D-136 conditional deploy/push work can proceed after
  commit/security review and fresh live-data backup. User verification remains pending.
- **F-154 — Audit fixes deployed with preserved live data and pushed to GitHub.**
  Commit 7594326 security review found no new issue: source fixture has public posts
  and creation/status metadata only, hidden text remains null, test nonce mock restores
  its builtin/ESM binding and is excluded from Docker. No production auth change in
  the fixture correction. All staged executable source matched the tested clean tree.
  Predeploy backup exposed existing root-owned private import artifacts for run
  9c351205-9ad9-4307-a5c0-7b61d0874de8: 215 directories, 3,751 files, no symlinks.
  Corrected only that run's ownership to service UID/GID 10001, preserving modes/content.
  Backup retry succeeded, as did new-image startup backup at 2026-11-06T03:22:14.297Z.
  Fresh downloaded schema-7 DB hash matched remote; local copy work/fixes-live-before.sqlite.
  Rehearsal of that copy preserved all original rows and migrated to schema 11 in
  about 128 ms. Removed temporary remote transfer only after verified local receipt.
  scripts/fly-deploy passed from clean committed source, using the existing one Machine,
  performance CPU/2 GB and volume. New image digest
  sha256:d7ce30059332ce76da13ffd63a046fc95425d408cd028bd48eca8d8de464d0c3.
  Live DB integrity/FKs pass; all 29 tables match rehearsal by row counts/hashes:
  107 topics, 3,553 posts, six accounts. Health and new catalog/static assets pass;
  featured-topic response is byte-identical to before, no unavailable topics. No
  import, forum request, model call or analysis regeneration. Old image and fresh
  pre-migration local/offsite backup identities recorded in HANDOFF. GitHub main
  verified at 7594326 after non-force push. This documentation checkpoint follows;
  user verification and audit issue closure remain pending.
- **D-139 — Repair the reported post-deploy catalog load failure.** User reports
  "Invalid topic data in catalog" after release. That literal exists only in the
  prior browser code. Live Cloudflare responses cache JS for 14,400 seconds while
  /data/topics.json is no-store; a fresh-session test missed mixed cached client/new
  API versions. Repair deployment asset identity with a content-derived URL prefix
  covering the entire JS module graph and stylesheet, and noncached entry HTML.
  Add a warm-cache browser regression and build/HTTP boundary checks; retain strict
  catalog validation. No data migration, reimport, account reset or model work.
  Existing authorization covers testing, deploying and pushing the corrective fix.
- **F-155 — Cached-client failure reproduced and fix verified locally.** Live
  Cloudflare /js responses showed max-age=14400 and HIT while topic API was no-store.
  Error literal belongs to pre-ade4c10 catalog parser. Added content-derived runtime
  JS/CSS namespace and uncached entry HTML, preserving relative imports and strict
  API validation. Static serving remains confined to generated assets and named public
  files. Build tests cover determinism, changes to each input, added modules and missing
  entry references; HTTP tests cover cache headers, misses and traversal isolation.
  Chrome test reproduces exact reported error twice, confirms old modules loaded only
  once, then loads current topic cards without clearing cache. Screenshot inspected.
  199 Node tests, 58 Rust tests, Clippy/builds/runtime smoke, complete UI and real
  passkey ceremonies passed. Logs work/cached-client-{gate,browser}.log. Deployment
  wrapper now runs the complete gate including both Chrome checks before Fly changes.
  No database or model changes. User verification remains pending.
- **F-156 — Corrective release live; entire asset graph checked through Cloudflare.**
  Security review of a8f149d found no new issue: only generated public JS/CSS served
  under hashed paths, entry substitutions contain fixed hexadecimal hashes, traversal
  tests preserve database privacy, test proxy stays local and outside Docker. The
  deployment wrapper ran and passed all gates before Fly changes. Same Machine/volume,
  no schema migration. Startup offsite backup passed at 03:42:05.854Z with schema 11,
  107 topics, 3,553 posts and six accounts. New image digest
  sha256:89512f1905de8fdab805c4ab152f75036e691ee6163c6554a5774e58c8d2c8c0.
  Live HTTP checks through Cloudflare verified generated no-store entry HTML and all
  29 versioned assets byte-for-byte against source, immutable asset headers, no-store
  catalog, all 107 topics available and unchanged featured payload. Warm-cache recovery
  is tested in actual local Chrome; live browser connector was unavailable, so no
  live visual-check claim. Normal page reload advised. Evidence in
  work/cached-client-live-verification.json and deployment logs. No forum/model calls,
  database replacement or account reset. User confirmation remains pending.
- **D-140 — Prepare the next forum pull using the deployed audit protections.** User
  authorizes the pull after reviewing the changed workflow. Take a fresh consistent
  production backup and prepare fetch/analysis against a separate local copy, using
  the last completed full-import cutoff with the normal five-minute overlap. Preserve
  accepted analysis reuse and frozen-run resume. Review newly discovered threads with
  the user before applying inclusion/exclusion decisions. Scan source and candidates,
  surface findings and require the documented human-only exact-report acknowledgment
  where applicable. Prepare a reviewable candidate and local rehearsal; no live content
  publication, code deployment or GitHub push is authorized by this pull request.
  Production backup creation/download is authorized preparation, not a content update.
- **D-141 — Batch pull decisions and findings for final review.** User explicitly
  directs collecting all decisions/findings at the end and not blocking on questions.
  This supersedes D-140's intermediate new-thread confirmation: proceed conservatively
  with provisional inclusion, preserve source excerpts and decision reasons, and collect
  proposed exclusions/uncertainties in the final review packet. Continue independent
  fetch/analysis/preparation without questions. Do not impersonate human acknowledgment
  or bypass publication checks; any findings requiring it remain for final user review.
  No production content publication is authorized. The saved preparation token failed
  authentication; the existing Fly CLI login succeeded, with 610,664 KiB available on
  /data and ample temporary filesystem space. No forum/model calls yet.
- **F-157 — Pull interrupted by redundant full-history job allocation.** On status
  inspection, the fetch process had exited with V8's 2 GiB heap-limit error. It saved
  the complete thread-16488 snapshot (7,457 stream entries, 7,441 ordinary visible
  posts, 1,896,845 raw-text characters) before failure; one topic is fully checkpointed,
  121 remain pending. No model calls or publication occurred. The reply-reuse planner
  calls marksJobs for job definitions while discarding its full-history view per batch:
  hundreds of redundant copies are materialized before bounded contexts are selected.
  Actual selected contexts measured at no more than 36 posts for this snapshot.
  Necessary recovery: extract shared job-definition planning, avoid discarded views,
  preserve exact job identities/requests, add bounded-memory and equivalence checks,
  then resume from the saved snapshot. Do not raise host memory limits or refetch the
  completed snapshot. D-141 keeps the finding and scope decisions for final review.
- **F-158 — Remove discarded full-history views and verify recovery.** Shared
  marksJobDefinitions now supplies reply-reuse planning directly; full-context consumers
  keep marksJobs and its existing views. No batching/context/prompt/model changes.
  All 201 Node tests pass. Generated partition checks cover budgets/post caps/hidden
  posts; a 4,000-post planner passes in a 128 MiB heap. Restoring the old planner in
  a disposable tracked-source tree makes that exact regression fail with heap exhaustion.
  The real saved price-discussion snapshot plans 951 jobs/7,441 targets under a 256 MiB
  heap, peaking at 182,776 KiB RSS. Twelve old/new comparisons over both source formats
  and batch boundaries prove exact equality of job objects, sources, views and hashes.
  Evidence: work/pull-20261106-{memory-tests,memory-sensitivity,node-tests}.log and
  memory-equivalence.json. A diagnostic script initially passed null as the historical
  format and was correctly rejected; rerun with the documented omitted format passes.
  No production code deployment, model calls, source alteration or memory-limit increase.
- **D-142 — Limit price-speculation history to approximately the past year.** User
  explicitly excludes the full historical price-speculation thread and asks whether
  the data is already available. Saved thread 16488 has 7,441 ordinary posts; 94 were
  created on/after 2025-11-06T00:00:00.000Z. Retain those 94 in this draft, archive the
  unchanged full download, and persist this fixed per-thread starting date for future
  pulls so older posts are not reintroduced. Other threads keep their existing scope.
  No new fetch is needed for the trimmed snapshot. Stop the waiting analysis supervisor
  before it can run; allow independent fetch to continue, then amend this explicitly
  authorized scope consistently in settings, snapshot, draft DB and report before any
  model calls. Preserve source metadata and hashes for both original and scoped data;
  annotate model source with the history limit. No live publication or deletion.
- **F-159 — Fixed history cutoff implemented and tested.** New explicit
  threadHistorySince setting applies a creation-date floor before source storage/job
  planning. Thread 16488 starts at 2025-11-06T00:00:00.000Z; other topics are unchanged.
  Scope metadata reaches summary/reply source records, including exact retained post
  identities and unverified cross-boundary quotes. Generated boundary/hidden/source
  preservation tests and actual importer fetch/resume/later-pull tests pass. All 205
  Node tests pass (work/pull-20261106-scope-node-tests.log). The memory regression now
  also inspects the final serialized model request. All 950 untrimmed real reply
  requests were checked locally: max 37 context posts and 47,096 request characters,
  no model calls; evidence work/pull-20261106-request-context-verification.json.
  Current fetch still uses its already-frozen settings. Waiting analysis continuation
  was stopped before analysis; apply the separately prepared D-142 scope amendment
  under the import lock after fetch exits, then restart bounded analysis.
  User asked the endpoint: complete local fetch/analysis/validation plus one consolidated
  review packet; no publication/deployment without separate approval.
- **D-143 — Pause while the user changes pull parameters.** User explicitly says
  to hold. Stopped scoped continuation before terminating the active fetch, preventing
  scope amendment or analysis from starting. Downloaded snapshots/checkpoints remain.
  Scope code ff832e0 is committed/tested locally, but D-142's frozen-snapshot amendment
  has not run. Await the user's new parameters before resuming any pull/model work.
  No model calls, publication, deployment or push occurred. ff832e0 security review:
  strict ID/UTC setting validation, original post metadata retained, source labels and
  quote verification preserved; no executable-data path or new security concern found.
- **D-144 — Keep full history while limiting new-topic reply analysis to one year.**
  User replaces D-142's source-history truncation with a general import policy: fetch,
  summarize and display every publicly available post, but when first importing a topic
  individually analyze only posts from the preceding calendar year. Freeze that boundary
  from the import cutoff; retain it on later pulls so previously omitted old replies do
  not unexpectedly trigger analysis. Preserve existing accepted analyses. Old unassessed
  posts retain original text/quotes/links and an explicit dated/not-analyzed status, with
  no fabricated assessment, score, rendition or model provenance. Recent reply requests
  may still use relevant older posts as context; summaries receive the full history.
  Replace the unused threadHistorySince implementation; its source amendment never ran.
  Update planning/build/validation/publication, browser rendering/filtering/citations and
  audit reporting together; verify full-history summary, target cutoff boundaries,
  resume/reuse, source-only display and personal-state preservation. Keep the pull and
  model execution paused during this implementation; no production deployment or publish.
- **D-145 — Resume and finish after the new algorithm is verified.** User authorizes
  completing implementation/tests, then resuming the saved pull through analysis and
  local validation while away. Document all decisions/findings for one return review,
  without blocking questions. This ends D-143's pause once the new algorithm is ready.
  Preserve downloaded full histories; do not run obsolete D-142 trimming scripts.
  Live publication/deployment and human-only findings acknowledgment remain outside scope.
- **F-160 — Full-history display and one-year reply planning verified.** D-144 replaces
  the unused D-142 source trimming with new-topics-one-year-v1. Full source/summary
  coverage is unchanged; dated originals have explicit validated omission metadata,
  no model marks/provenance/rendition, and remain usable in citations, reading controls,
  selection/export, speech and personal state. Initial cutoff is frozen by calendar
  subtraction and survives resume/later pulls; prior accepted analysis is preserved.
  Grouped baselines retain per-post dated status. Candidate identities include the
  reply cutoff; audits/CSV expose dated counts outside model-job estimates.
  All 208 Node tests and 60 Rust tests pass; Clippy, debug/release builds and actual
  Chrome warm-cache/UI checks pass. Desktop/mobile dated-original screenshots inspected.
  Real saved price snapshot retains all 7,441 posts for the summary, with 92 individual
  targets / 12 batches and 7,349 dated originals at 2025-11-06T03:51:56.235Z. The earlier
  94 count used midnight; the new general policy uses the exact frozen import time.
  No model call in this verification. Planning peak RSS 164,844 KiB under 256 MiB heap.
  First new Rust rejection test expected a different chrono error string; exact assertion
  corrected to its measured rejection after reporting. First browser run used stale
  generated assets; browser setup now builds current assets, then full checks pass.
  Logs work/pull-20261106-window-{final-gate,final-node,browser-verified}.log and real
  planning JSON. Prepared the recorded full-source-preserving active-run amendment.
  New dated content requires this coordinated code release before live publication;
  no deployment or production publication has occurred.
- **F-161 — Revised saved pull resumed without source loss.** The D-144/D-145
  amendment added reply-window metadata to eight downloaded new-topic snapshots;
  before/after source hashes match, all 7,441 price posts remain, and no model call
  preceded amendment. Frozen run settings now match the tested policy. Remaining
  new-topic snapshots receive the cutoff through ordinary fetch. The bounded
  full-history continuation runs fetch, analysis, preview, prepared export and isolated
  staging rehearsal; it contains no production publish/deploy or acknowledgment action.
  Post-commit review of 0c92813 found no new security issue: omission metadata is
  strictly validated at browser/server boundaries, hidden sources stay hidden, source
  strings remain DOM text, and candidate identity includes the frozen cutoff. No new
  dependency, executable-data path, credential access or trust-boundary relaxation.
- **F-162 — First live summary revealed an ambiguous task-scope instruction.**
  Full fetch completed: 12,064 records / 12,053 visible posts across 122 topics;
  7,968 dated originals, 3,539 retained reply assessments, 86 retained summaries,
  and 126 fresh jobs. The first model attempt explicitly interpreted the shared
  “Analyze only target_post_ids” instruction as applying to summaries, whose target
  list is intentionally empty. Validation rejected zero points/questions; the next
  attempt produced a valid substantive summary. Paused the continuation and analysis
  before further model work. Correct the shared instruction to distinguish marks
  (only target IDs) from summaries (all visible records; target IDs unused), add a
  full-history/hidden-source prompt regression, and resume saved valid artifacts.
  Exact request hashes preserve provenance of both old and corrected instructions;
  source/job identities and accepted summaries/replies remain unchanged. Do not
  weaken output validation or discard failed/interrupted-attempt audit evidence.
  D-145 authorizes this necessary correction without an intermediate question.
- **F-163 — Summary-scope instruction corrected and regression checked.** Shared
  structured instructions now explicitly reserve target_post_ids for marks jobs and
  require full visible history for summaries. Source data, job identities, accepted
  output cache and hidden-source protection are unchanged. The new test checks actual
  serialized initial/retry requests with old/recent/hidden posts: dated text reaches
  summary/context, only the recent reply is an individual target, hidden text is absent,
  and both task-scoping instructions are present. All 209 Node tests pass; logs:
  work/pull-20261106-summary-scope-{tests,node}.log. Prior Rust/browser gates remain
  applicable to unchanged runtime code. Resume with saved valid results; the interrupted
  attempt remains explicitly incomplete in the audit rather than inventing usage.
- **F-164 — Resume a rejected malformed model response from checkpoints.** Analysis
  reached 118 validated topics and 101 accepted fresh jobs. A technical-support marks
  response failed strict JSON parsing at offset 12808 (unexpected Thai character ใ).
  The failure and known usage are recorded; do not repair malformed JSON or weaken the
  parser. Other concurrent accepted outputs survived. Preview reports 25 uncached jobs
  remaining, estimated 22–53 minutes. Resume the unchanged algorithm under a fresh
  two-hour / 100-call bound, then prepare/stage/generate the consolidated review only
  after success. This is ordinary checkpoint recovery within D-145. The prior report
  waiter correctly could not generate a completed review without the rehearsal artifact;
  no bundle, acknowledgment or publication was produced. Preserve all prior logs.
- **F-165 — Preserve per-post repair and resume the final technical-support batch.**
  The first malformed-response batch passed on resume. A different batch had one
  non-verbatim evidence span; its seven valid post assessments were retained and only
  post 547 was retried successfully. A second malformed JSON response then stopped
  the final technical-support batch (offset 21613, expected comma or closing brace).
  Twenty-nine of its thirty reply batches remain accepted; 18 jobs remain overall.
  Resume with the same two-hour/100-call checkpoint-recovery bound and unique log
  label json-retry2. Strict parsing and validation remain unchanged. The interrupted
  pre-fix request was archived with its matching request hash, then its inactive
  temporary workspace removed; no output/usage is invented for that interrupted call.
- **F-166 — Bound oversized full-history summaries without truncation.** All 121
  other topics now validate. Price Speculation's summary was rejected before model
  generation by Codex CLI 0.166.0: 3,273,446 input characters exceed its 1,048,576
  character turn-input limit. This is distinct from the fixed Node allocation issue.
  Official CLI reference documents prompt/stdin input (https://learn.chatgpt.com/docs/developer-commands?surface=cli);
  no supported file-input option that preserves the current zero-tool runner was
  established. Keep tools disabled, subscription authentication and all source text.
  Under D-145, add an explicit frozen policy for oversized summaries: partition every
  visible post into bounded complete-post sections, validate/cache a cited summary of
  each section, then synthesize using those summaries and their referenced originals.
  Preserve chronology, dissent, corrections and qualifications; section summaries are
  editorial context, not independent evidence. Bind complete coverage, section outputs
  and final synthesis to reproducible provenance; count every call/attempt in budgets
  and audit. Resume must reuse accepted sections. Fail clearly if a single post or
  synthesis request exceeds the bound; never silently truncate or enable general tools.
  Existing small-summary/reply identities and the 121 accepted candidates must remain
  unchanged. Verify generated coverage, bounded inputs, citation restrictions, tamper
  rejection, cache/resume, transfer and complete source preservation before resuming.
- **F-167 — Bounded summaries verified against the complete saved pull.** All 214
  Node tests and 60 Rust tests pass, with Clippy and debug/release builds. Five new
  section tests cover generated exact coverage, whole-post bounds, hidden/quoted
  ownership, checkpoint interruption/resume, tamper/citation rejection, transfer,
  later accepted-summary reuse, changed-section invalidation and output scanning.
  All 121 accepted candidates validate unchanged. Price plans under a 256 MiB heap:
  seven section requests (181,435–525,259 characters) cover exactly all 7,441 visible
  originals; its 92 recent targets / twelve batches and maximum twenty context posts
  are unchanged. No model call occurred in verification. Evidence is saved under
  work/pull-20261106-summary-sections-{plan.json,gate.log,node.log}.
  Amend only price's frozen policy/candidate identity plus run settings before resume;
  preserve its full source hash and the CLI-rejected attempt, with exclusive backups.
  Other snapshots/candidates remain unchanged. Final synthesis includes every section
  summary plus cited originals, and all section outputs enter candidate review scanning.
- **F-168 — Section policy applied and bounded final continuation running.** Local
  commit 337e657 reviewed for data/instruction ownership, hidden-source handling,
  citation/provenance validation, subprocess isolation and review-digest coverage;
  no new security concern found. No new dependencies, tools or credentials enabled.
  Exclusive amendment backups preserved price's old snapshot, failed manifest and
  report. Source hash remains 1cc26dc36100f3e080478340524b2be144ec5709b1eb8a806339ce52610dfa5d;
  the CLI-rejected attempt remains in the new manifest; 121 other snapshots/manifests
  match byte-for-byte. Evidence: work/pull-20261106-summary-sections-amendment.json.
  Session 63807 runs the sections continuation with two-hour/100-call analysis bounds,
  then bounded preview, preparation, staging rehearsal and consolidated review.
- **F-169 — Preserve accepted sections while bounding synthesis fan-in.** All seven
  price sections passed on their first attempts. Their 1,530 distinct cited originals
  plus section summaries produce a 1,388,937-character final request; the local guard
  rejected it before invocation. No source/output truncation occurred. Extend the
  recorded section algorithm with deterministic bounded intermediate merges: combine
  consecutive complete sections within the existing request budget, validate/cache
  each merge, and repeat only when final synthesis still exceeds the bound. Every
  section remains represented; every supplied citation retains its exact original.
  Preserve all seven accepted sections and attempts, bind intermediate outputs and
  full coverage into provenance and the final review scan. Add coverage/cache/tamper
  tests and verify actual saved requests before resuming. This is necessary work under
  D-145, not a change to the one-year individual-analysis policy or source scope.
- **F-170 — Bounded merge implementation verified.** All 217 Node tests pass,
  including merge interruption/resume, cached reuse, exact coverage across multiple
  levels, later accepted-summary provenance, tamper rejection and explicit failure
  when groups cannot reduce. The first new fixture exceeded the unchanged six-citation
  field limit; it now distributes citations across valid points. Assertions/production
  validation were not weakened. Rust/UI code is unchanged from the passing 60-test,
  Clippy/build/browser gates. All 121 prior candidates still validate under 256 MiB
  heap. Actual price planning reuses all seven sections and requires two intermediate
  merges: 808,252 / 588,343 characters, representing 4,980 / 2,461 source posts.
  Evidence: work/pull-20261106-summary-merges-{plan.json,node.log,preview.log}.
  No new source fetch or model call during verification; resume the ordinary importer
  with a fresh two-hour/100-call bound and unique merges log label.
- **F-171 — Merge continuation resumed.** Commit 871db34 reviewed for citation and
  source ownership, complete coverage, cache identity, bounded termination and scan
  binding; no new security concern found. Tools remain disabled and no authorization
  boundary changed. Session 6632 runs the merges continuation with two-hour/100-call
  analysis bounds, followed only on success by preparation, staging and final report.
  All seven accepted sections are reused; no prior source or candidate was discarded.
- **F-172 — Pull preparation and isolated staging finished; user review pending.**
  All 122 candidates validate, with no remaining model jobs or active runner. Final
  continuation exited zero at 2026-11-06T09:33:36Z. Complete source: 12,064 records /
  12,053 visible originals, including 7,968 dated posts; 116 added posts are newer than
  the prior completed cutoff and 8,396 are backfill. Two edits and two newly unavailable
  posts are recorded. Retained 3,539 reply assessments / 86 summaries; newly assessed
  546 replies. Three posts captured after the discovery cutoff do not move advancement
  beyond the frozen cutoff. Source identities/raw text match every candidate original.
  Price retains all 7,441 originals: seven accepted sections, two accepted merges and
  final synthesis (700,468 characters), plus twelve batches assessing 92 recent posts.
  Exact saved request hashes verify maximum twenty context posts / 27,238 characters
  per price reply batch; 7,349 older originals have the dated label. Every price output
  under the revised section/merge algorithm passed its first attempt.
  Final audit: 142 invocations, 135 accepted, three rejected, three failed and one
  incomplete; known input 4,533,458 tokens (1,479,936 cached subset), output 719,567;
  two attempts have unknown usage. These totals exclude operator/planning/code chat
  and must not be represented as total project consumption or zero cost for unknowns.
  Prepared bundle work/pull-20261106-prepared.json is 190,935,257 bytes, SHA
  f3fab2c2e120ac9d275fef1b8e9f2f82428d789a3539e63106472859b41df4e6. Isolated staging
  at work/rehearsals/pull-20261106-P1v2e1 passed: fourteen personal tables and public
  content unchanged, prior history retained, integrity/FKs and original baseline SHA
  verified. Peak RSS 1,947,668 KiB (~1.86 GiB) is a remaining resource consideration
  before live staging; default Node memory unchanged. Publication correctly requires
  human acknowledgment and was not performed even in the local rehearsal.
  Final complete scan has 201 matched fields: 179 formatting characters and 22
  credential/tool-pattern matches. Excerpts concern the previously recorded formatting,
  wallet/configuration discussions and reproduced evidence; no section/merge output
  matches. Contextual review is not human acknowledgment or a guarantee of safety.
  Three provisional scope inclusions (8, 56891, 58229) remain for consolidated review.
  Review packet: work/pull-20261106-review.{txt,json}, with decisions, findings, exact
  scan digests, audit, request/coverage evidence and resource manifest linked. No live
  deployment/publication, push or automatic acknowledgment occurred. 217 Node tests
  pass; unchanged Rust/UI retain the passing 60-test/Clippy/build/browser evidence.
  Preparation endpoint achieved; user verification and issue closure remain pending.
- **D-146 — User review of value and resources before future analysis.** User wants
  a checkpoint before spending analysis tokens, so low-priority topics do not incur
  substantial costs before their value is discussed. Future pulls may fetch, validate
  and prepare previews, but the operator must present topic priorities and estimated
  fresh work and wait for explicit approval before summaries, summary sections/merges,
  individual assessments or other new forum-analysis model calls. Existing inclusion
  is not standing spending authorization. Show retained work separately; identify
  historical backfill, dated omissions, expected calls, request size and timing/token
  uncertainty. Record approved scope and attempt allowance before invoking analysis;
  stop for approval if that scope or budget must expand. Ordinary resumes/retries
  within the approved scope and allowance need no repeated question. This supersedes
  D-141/D-145's defer-questions instruction for future analysis spending. Implement as
  a mandatory operator checkpoint using the existing fetch/preview/analyze separation,
  documented in CLAUDE.md, SPEC.md and README; no automatic approval or new model call.
- **D-147 — Include all three previously provisional topics in this pull.** User
  explicitly accepts Welcome (8), mining-hardware sale (56891) and kids' merchandise
  (58229), since their analysis is already complete. Keep their current prepared
  content, mark the consolidated scope decisions approved, and clear remaining scope
  questions. This changes no source, candidate, frozen import membership or analysis;
  no rerun is needed. It does not acknowledge the security findings or authorize live
  deployment/publication. Future spending on these topics is subject to D-146.
- **F-173 — Pre-analysis review rule and current scope acceptance recorded.**
  CLAUDE.md now requires the per-pull value/resource checkpoint before fresh model
  work, with approved scope and a total attempt allowance retained across resumes.
  SPEC.md and README explain the existing separate stages and distinguish the
  operator's approval duty from CLI enforcement. No new approval UI, runtime gate,
  classifier call or model analysis was added. Current review artifacts now mark all
  three topics user-approved and show zero remaining scope questions; the report
  generator preserves that approval on regeneration. Verified all three approvals,
  unchanged 142 recorded model invocations and unchanged prepared-bundle SHA
  f3fab2c2e120ac9d275fef1b8e9f2f82428d789a3539e63106472859b41df4e6.
  Documentation/report-only changes: syntax and exact artifact checks pass; runtime
  tests need no rerun. Security acknowledgment, source/candidate contents and production
  remain unchanged. Review of the preceding decision commit found no security issue.
- **D-148 — Retain the credential/tool-language passages.** User accepts leaving
  category-five flagged source passages unchanged. Record that content disposition
  separately from the interactive acknowledgment of the exact final candidate/report;
  this is not permission to execute forum commands or access credentials.
- **D-149 — Prevent raw flagged formatting characters from reaching AI inputs.**
  User prioritizes security over appearance and is willing to drop characters or use
  a visibly altered representation. Recommendation under discussion: replace flagged
  characters with visible ASCII markers before operator/model exposure, retain original
  source separately for audit, and reject any final model request still containing raw
  flagged characters. Do not mistake review-file escaping for complete protection:
  review-display already escapes these characters, while structuredPrompt's JSON
  serialization alone does not escape all Unicode formatting characters. This is a
  newly requested change, not an implemented guarantee; prior analyses cannot be
  retroactively described as using sanitized inputs. Any required reanalysis needs the
  D-146 value/resource review and approval first. No new analysis/publication performed.
- **D-150 — Implement AI-only ASCII encoding; retain human originals.** User approves
  replacing flagged formatting characters with ASCII markers before any AI receives
  them, and explicitly requires the original text for human forum readers. Implement
  reversible JSON Unicode escapes (for example the literal ASCII sequence `\u200b`)
  using the same flagged-character set as review scanning. Encode model requests,
  including metadata, reference summaries and retries; reject raw flagged characters
  at the common runner before credentials/processes are accessed. Preserve source
  snapshots, human display, exact quote validation and accepted historical provenance.
  Apply the same boundary to prepared manual model-job files and user-initiated AI
  exports/copy prompts; flagged exported bodies use JSON string blocks to distinguish
  real formatting characters from literal escape text. No blanket non-ASCII removal.
  Verify the complete flagged range, literal escapes, quotes, hidden posts, retry and
  section/merge requests, original display data and cached candidates without model
  calls. No current pull regeneration, deployment/publication or human acknowledgment
  is authorized by this implementation request. D-146 still governs any reanalysis.
- **F-174 — AI-only formatting encoding implemented and verified locally.** Shared
  scanner policy now supplies reversible ASCII Unicode escapes to complete structured
  requests, prepared manual files and AI copy/export documents. The common runner
  rejects raw flagged characters before executable/authentication access for both
  providers. Human source display, saved originals, quote validation, cached source
  identity and accepted historical provenance remain unchanged. Encoded manual view
  hashes validate against the exact deterministic encoding; altered sources still fail.
  Tests enumerate all Unicode code points and every flagged character, generated
  nested JSON/literal escapes, current/legacy requests, retry references, hidden posts,
  section/merge coverage, exports and exact evidence. The first focused run exposed a
  missing importRun in the new section fixture; supplied its required provenance and
  retained all assertions. Final gate: 225 Node tests and 60 Rust tests pass, Clippy and
  debug/release builds pass. Actual Chrome original-character/literal-escape assertions
  and existing flows pass; desktop/mobile screenshots inspected. In isolated temporary
  checkouts, removing the runner guard or structured encoding independently fails its
  targeted test; runner mutation uses an empty PATH so no credentials/model can run.
  Offline verification revalidates all 122 saved candidates and 135 planned requests;
  six requests across five topics require Unicode encoding, every decoded source is
  exact, and maximum encoded request is 808,461 characters. Evidence under
  work/ai-character-encoding-*. No model calls or rerun of existing analysis. Existing
  prepared bundle SHA remains
  f3fab2c2e120ac9d275fef1b8e9f2f82428d789a3539e63106472859b41df4e6.
  Security review: no new dependencies, shell/eval/HTML data path, credential access,
  authorization bypass or original-source mutation. ASCII encoding does not eliminate
  ordinary-language injection; existing isolation/validation remain. D-146 spending
  approval, exact scan acknowledgment, user verification and deployment remain separate.
- **D-151 — Replace the long README with a reader-focused introduction.** User
  requests motivation and reader benefits grounded in the ZenZcash forum introduction,
  a short feature list, identification as the backend for ZenZcash.com, and the exact
  disclosure that AI tools assisted ZForum's development. Keep the writing concise,
  competent and informal; put one sentence about the Zcon workshops in Cancun last.
  Follow-up directs technical material into a separate short architecture guide and
  says readers are not expected to set up the project. Replace the README's setup,
  deployment and operator walkthroughs with that overview rather than transplanting
  the long runbook. Detailed design and operator rules remain in SPEC.md/CLAUDE.md;
  the old walkthroughs remain in Git history. Update stale documentation pointers.
  This is documentation-only work, with no runtime, analysis or deployment changes.
- **F-175 — Concise README and architecture overview prepared for user review.**
  Replaced the 646-line README with a 46-line reader introduction covering the
  requested features, backend identity, development disclosure and closing workshop
  origin. Added a 37-line ARCHITECTURE.md explaining Rust/Axum/Tokio, SQLite,
  browser JavaScript and the separate fetch/AI/validation/publication pipeline.
  Removed setup/operator walkthroughs as directed; updated the SPEC pointer and
  clarified a historical HANDOFF reference. Checked claims against current browser
  implementation, Rust dependencies, importer and SPEC; motivation uses the forum
  introduction at /t/introducing-zenzcash-the-forum-minus-the-emotional-whirlwind/58836.
  Local Markdown links resolve; exact disclosure, closing origin sentence and
  absence of setup command blocks checked; git diff --check passes. Runtime tests
  were not rerun for documentation-only changes. Reviewed the D-151 commit and
  documentation diff: no secrets, runtime changes or permission-rule changes.
  User verification remains pending.
- **D-152 — Rename public project identity and retire the outdated spec.** User
  accepts the concise README after making their own edits, approves renaming the
  GitHub repository from ml-sudocode/zforum to ml-sudocode/zenzcash and changing
  public-facing project names only. Keep backend identifiers, storage, scripts,
  deployment resources and the local checkout path as zforum. Preserve the user's
  README/ARCHITECTURE edits without sweeping them into agent commits. User also
  explicitly requests deletion of the outdated root SPEC.md; replace active links
  and startup instructions with ARCHITECTURE.md and current implementation/decision
  records. Historical ledger and archive references remain historical. No runtime
  changes, model calls, deployment or Git push is requested.
- **F-176 — Public documentation renamed; outdated root specification removed.**
  README now uses Zenzcash and describes this repository as the site's backend.
  Removed root SPEC.md and its live architecture/startup links; CLAUDE.md and
  HANDOFF.md explicitly mark historical spec references as historical. Backend
  names, runtime code and archived prototype remain unchanged. Exact checks prove
  the original user edits survive, local Markdown links resolve and diff whitespace
  checks pass. Agent-only README/ARCHITECTURE patches keep user edits unstaged.
  Documentation-only change: no runtime test rerun. Security review of D-152 and
  these edits found no runtime or authorization changes; spending rules remain.
  User reports completing the GitHub rename. Old SSH origin is readable; expected
  ml-sudocode/zenzcash URL returns Repository not found. Exact new URL requested
  before changing origin. No push or deployment performed.
- **F-177 — GitHub rename verified and local remote updated.** After the user's
  second confirmation, SSH access to ml-sudocode/zenzcash succeeds. Its HEAD is
  e77f5a9e11db9dd8beb2d33017976ff354cae887, matching the old remote checked before
  rename. Updated origin to git@github.com:ml-sudocode/zenzcash.git and verified
  both its configured fetch/push URLs and a successful ls-remote through origin.
  No code was pushed and no local directory/backend identifier was renamed.
- **F-178 — Deployment readiness verified without deploying.** User asks whether we
  are ready. Clean checkout at 4f366d4; changes since the tested encoding commit are
  documentation only. Full scripts/check-deploy.sh passes, including runtime smoke,
  ordinary browser/cache tests and real passkey browser flows. Evidence:
  work/deploy-readiness-20261106.log. Read-only Fly inspection confirms one started
  sjc machine with passing health and 2,048 MiB RAM. Code deployment is ready for
  authorization; publishing the prepared forum pull separately needs staging memory
  headroom (rehearsal RSS about 1.86 GiB) and exact human scan acknowledgment. Existing
  candidate scan validates with 201 findings, and requireScan correctly blocks
  publication without acknowledgment. Initial inspection attempted to import an
  internal, unexported filename constant; corrected the read-only inspection to use
  requireScan directly, with no implementation changes. No deployment, publication,
  acknowledgment, resource resizing, Git push or model call performed.
- **D-153 — Retire the one-time handoff file.** User clarifies that HANDOFF.md
  existed for a one-time computer transition and accepts removing it and the
  instructions to read/maintain it. Keep decisions and progress in this append-only
  WORKLOG.md, with ARCHITECTURE.md as the technical overview. Remove active pointers
  in agent instructions and feature prompts; historical records and the archived
  prototype remain unchanged. Current pull/encoding state is already recorded in
  F-172/F-174 and deployment readiness in F-178. Retain any additional current
  operational context here before deletion; do not create another resume file.
- **F-179 — Handoff retired; progress kept in the ledger.** Removed root HANDOFF.md
  and updated AGENTS.md, CLAUDE.md and both feature briefs that directed agents to
  read it. The existing ledger already retains current preparation, encoding and
  deployment-readiness findings (F-172/F-174/F-178). Additional operational context:
  prepared run 60edd441-5ac7-4069-b813-1d57a2c45573 remains unpublished; do not restart
  its obsolete continuation scripts. Use the shared visibleText/reviewJson escaped
  views when inspecting forum source through tools, preserving saved originals.
  The source history of the removed file remains available in Git; archived prototype
  documents are unchanged. User-requested manual doc edits were committed as 4f366d4
  and all commits through that revision were pushed to ml-sudocode/zenzcash.
  Verified no active instruction still directs agents to read HANDOFF.md and no
  build/test tooling references it; git diff --check passes. Documentation only,
  so runtime tests were not rerun. Reviewed the decision and implementation diffs:
  no runtime, credential or approval-boundary changes.
- **D-154 — Deploy with 3 GiB RAM and a one-time delegated review waiver.** User
  authorizes increasing production memory to 3 GiB and deploying the prepared release,
  explicitly waiving the separate human security-review step for this pull. Scope is
  run 60edd441-5ac7-4069-b813-1d57a2c45573 and unchanged prepared bundle SHA
  f3fab2c2e120ac9d275fef1b8e9f2f82428d789a3539e63106472859b41df4e6.
  Record the waiver through the existing exact-digest acknowledgment API with operator
  identified as Codex acting on this user instruction and reason explicitly stating
  delegated waiver, not personal human inspection. Do not forge terminal input or
  disable/change the default review gate. Bind the record to the actual production
  scan after staging, retain all findings and validate exact candidates. This explicit
  instruction supersedes the human-only operator restriction for this run alone.
  Take a fresh consistent production backup, deploy tested code with persistent 3 GiB
  Fly configuration, stage and publish the prepared pull, verify live health/content
  and preserve accounts/personal state. No fresh model calls are authorized. Use only
  WORKLOG.md for decisions/progress; HANDOFF.md remains retired per D-153.
- **D-155 — Bound release staging resources and preserve transfer archives.**
  Production has only about 600 MiB free before the fresh backup, with 1.3 GiB of
  historical transfer files. Compress explicitly identified obsolete SQLite transfer
  snapshots losslessly and verify their decompressed checksums; remove duplicate
  uncompressed transfer bundles only after proving a retained compressed copy has
  identical bytes. Never touch the live database or its sidecars, current import
  artifacts or the new rollback backup. This frees deployment/staging space without
  increasing disk billing or discarding history. For the prepared 190 MB bundle,
  rehearse the one-shot staging/publication commands with a 2,048 MiB Node heap under
  the approved 3 GiB machine budget; keep the service's default 512 MiB setting.
  Existing default-heap staging was not measured, so do not risk a live heap failure.
  The first deployment gate correctly stopped on its old exact 2 GiB expectation;
  update that assertion to the user-approved 3 GiB, retaining the exact heap assertion.
- **F-180 — Production deployment and prepared pull publication verified.** Fly
  machine e823213f175598 is started in sjc with 3,072 MiB RAM and passing health.
  Deployed image deployment-01M6RQYTBNAKNFQ3PMZ8R49Z3C, digest
  sha256:93702b1a75b3e7a3d9fd156f515964455252bfeac5450b10599e7091db7efacc.
  Memory configuration/test commit 5d2104a preserves the service's 512 MiB heap;
  only one-shot stage/publish used 2,048 MiB. Full deployment gate passed: 225 Node
  tests, 60 Rust tests, builds/Clippy, runtime smoke, browser/cache and passkey flows.
  Initial gate correctly failed the obsolete exact 2 GiB expectation; updated it to
  the approved 3 GiB without weakening other assertions, then reran the complete gate.
  Fresh production rollback backup /data/backups/pre-release-20261106-3gb.sqlite and
  local work/release-20261106-before.sqlite match SHA
  c81008bed966e8dde3edf73afa7daef68981bf59d689bcbbe66d054725a35b88; integrity/foreign
  keys pass. Fresh-backup rehearsal staged/published all 122 topics, preserving all
  fourteen personal tables and prior history; peak RSS 2,025,036 KiB (~1.93 GiB).
  Historical transfer snapshots were losslessly compressed and duplicate uncompressed
  bundles removed only after decompressed SHA equality, retaining archives. No disk
  expansion. SFTP created root-owned files despite --user: corrected ownership of
  the exact new private files after EACCES. SSH checks during restart were retried
  once the machine started; no deployment or publication gate was bypassed.
  Production bundle SHA matches D-154. Exact scan retained 201 findings (179 formatting,
  22 credential/tool), candidate digest
  d12dd9c2561f84e91c8f882ee2881d6fdb5bc3f4cd10e7d1afd2613a0f68f508 and report digest
  0d85a85df7a204352da402013d0aad55db00d9720af8635571df08c1302fa4e9.
  Existing acknowledgment API recorded operator "Codex acting on user instruction
  D-154" and an explicit delegated-waiver reason, not a claim of personal human review.
  Original scan/report/ack archived at /data/transfers/release-20261106-review before
  post-publication preview regenerated the scan; audit event retains the waiver.
  Run 60edd441-5ac7-4069-b813-1d57a2c45573 published all 122 topics atomically with
  zero new model calls. Cutoff advanced to 2026-11-06T03:51:56.235Z. Live verification:
  12,064 records, 12,053 visible originals, 7,968 dated posts; all 122 candidates match
  published data exactly and all fourteen personal tables are unchanged from backup
  (six accounts). Public catalog has 122 topics, no unavailable entries, and release
  IDs match the rehearsal. Live ASCII-policy asset exactly matches local tested code;
  health passes. Before final backup the unchanged 3 GiB disk had 780,024 KiB free.
  Post-release Tigris backup completed 2026-11-06T15:42:36.972Z, object
  zforum/2026-11-06T15-41-48.383Z-51b7a3ef-4a3e-4ae6-8dbf-f8d61fd4300e.tar.gz,
  SHA 51561540477d5d50e78703cbd4688a4e9cdf680544c79c31381f8eb096f04dda.
  Evidence: work/release-20261106-{deploy-3gb,stage,publish,final-backup}.log,
  rehearsal.json, verification.json, public-verification.json, live-assets.json and
  machines-final.json. Security review of decision/memory commits found no new issue;
  no permanent review bypass, new dependencies, source edits, reanalysis or Git push.
  Future analysis still requires D-146 approval; future publication retains its normal
  human review gate. User verification remains pending. HANDOFF.md remains retired.
- **D-156 — Remove completed briefs and archived Python source only.** User approves
  the reviewed presentation cleanup: remove the six agent-prompts briefs and tracked
  archive/research-prototype source/results, preserve a research-prototype-final Git
  tag, and update obsolete source-attribution comments. Keep WORKLOG.md and
  ARCHITECTURE.md at the root and retain all current Node pipelines, model prompts
  and results, fixtures, Rust code and deployment/database tools. Preserve historical
  ledger entries and any untracked local files; keep the retired archive path ignored
  at the root after its own ignore file is removed. No push or deployment requested.
  Prior tracked-only removal rehearsal at 0731768 passed the full deployment gate:
  225 Node/60 Rust tests, builds/Clippy, auth, runtime smoke, browser/cache/passkeys.
  Evidence: /tmp/zenzcash-cleanup-check-n281zro_/{gate.log,verification-result.json}.
  Docker was unavailable; all 158 tracked build-source files were unchanged and both
  removed directories are already excluded from its context. Changes since that
  tested revision are ledger-only. The archived grouping/reading decisions remain
  in D-86–D-88/F-73–F-79; other completed briefs likewise have ledger history.
- **F-181 — Presentation cleanup implemented and checked against the tested removal.**
  Tagged 9ac7d50 as research-prototype-final, then removed 122 tracked Python archive
  files and six completed briefs. Kept root WORKLOG/ARCHITECTURE and all current
  pipelines, model artifacts and fixtures. Three leading source comments now name
  the recovery tag; CLAUDE's old archive note does likewise. Root .gitignore preserves
  exclusion of any residual archive data/cache files in other checkouts; no local
  crawl or cache was present, and no untracked file was removed.
  Verified all 199 retained build/test/config files against the tested 0731768 tree:
  exact bytes except the three comment-only prefixes; executable text is unchanged.
  Syntax checks for all three modules and git diff --check pass; the recovery tag
  contains all 128 removed files. Reused the passing isolated full deployment gate
  from D-156 rather than rerunning unchanged application tests. Preserved evidence
  in work/repo-cleanup-{removal-gate.log,removal-gate.json,final-check.json}.
  Docker image build remains untested locally because Docker is unavailable.
  Security review of the decision and final diff found no runtime changes, new
  dependencies, credential exposure or approval changes. No import, deploy or push;
  user verification of the presentation remains pending.
- **D-157 — Add the MIT software license.** User requests MIT licensing. Add the
  standard license at the repository root with copyright 2026 Zenzcash contributors,
  declare MIT in both Rust package manifests, and link it from README. Distinguish
  project software from forum content and third-party materials, whose existing
  licenses remain unchanged. This is licensing/metadata only; no runtime change,
  deployment or push is requested.
- **F-182 — MIT license added and metadata verified.** Added standard MIT text
  (Open Source Initiative: https://opensource.org/license/mit) with copyright 2026
  Zenzcash contributors. README links it and preserves third-party/forum licensing;
  both Cargo packages declare MIT. Docker includes the license in its build context
  and runtime image. Offline locked Cargo metadata verifies both declarations; the
  existing deployment test file passes, README/container paths resolve and diff
  whitespace checks pass. Log: /tmp/zenzcash-mit-deployment-test.log. No runtime code
  changed; Docker image build was not run because Docker is unavailable locally.
  Reviewed decision and implementation diffs: no new dependency, secret or permission
  change. No push or deployment performed.
- **D-158 — Deploy current code after the other-computer pull.** User authorizes
  deploying current application revision df9561b, including the shared canonical
  timestamp helper and last forum-pull cutoff on the topics page. Run the full
  deployment gate and existing Fly deployment workflow, verify production health,
  served assets and cutoff, and retain the configured 3 GiB RAM. Existing startup
  backup must succeed before the new server starts. This is code deployment only:
  no forum fetch, model analysis, content publication, review waiver or Git push.
- **F-183 — Current code deployed and live cutoff display verified.** Deployed
  application df9561b with authorization-only ledger commit 998858e using
  scripts/fly-deploy. Full gate passes: 228 Node tests, 61 Rust tests, builds/Clippy,
  runtime smoke, browser/cache checks and real passkey flows. Deployment image
  deployment-01M6RVC3FVMB8MCHDE93JQB13S has digest
  sha256:782df19aa0121885e0e83187588fccb10d0cb88922c7c31df3b8b0868fd3d14e.
  Machine e823213f175598 is started with 3,072 MiB RAM and passing health checks.
  Startup Tigris backup completed 2026-11-06T16:37:39.878Z, object
  zforum/2026-11-06T16-36-47.385Z-cb1bd380-bc46-40db-8a99-2f1a30e08680.tar.gz,
  SHA 8c7de4e58b5e01d9d38e5b1021d05ffd3439746a438ef247433b9e193d308dc4;
  schema 11, 122 topics, 12,064 records and six accounts. Public catalog validates
  with last_pull_cutoff 2026-11-06T03:51:56.235Z; all 122 release IDs and unavailable
  entries exactly match the predeployment snapshot. Live home/catalog/logic modules
  match the tested files under asset revision
  9dd9627d5bc960b0c6a03a0160a0cb7a48b00cf7962838096efe9339d3029c04.
  Inspected both local and live Chrome screenshots: cutoff appears beneath the
  introduction, formatted Nov 5, 2026, 07:51 PM PST in this browser. Evidence:
  work/cutoff-deploy.log, cutoff-deploy-live-verification.json,
  cutoff-deploy-machines-after.json, cutoff-deploy-startup-backup.json and
  screenshots/cutoff-deploy-live.png. Reviewed the application/authorization diffs:
  fixed read-only SQL, canonical timestamp validation and DOM text rendering; no new
  security issue found. No forum fetch, AI analysis, content publication or Git push.
  User verification remains pending; HANDOFF.md remains retired.
- **D-159 — Preserve the session owner's Git identity and signing setup.** User
  approves alchemyDC's recommendation in PR #10:
  https://github.com/ml-sudocode/zenzcash/pull/10. Replace the rule that forces every
  author and committer to use the upstream maintainer's identity with the proposed
  rule preserving the session owner's configured identity and signing settings.
  Verify author, committer and signature status after each commit against the
  configured name and email. Preserve existing configuration and commit history.
  Apply the documentation fix locally; the separate CI/Dependabot PR #9 is outside
  this change. No GitHub merge, push or deployment is requested.
- **F-184 — Adopted alchemyDC's Git identity rule from PR #10.** CLAUDE.md now
  preserves the session owner's configured identity and signing setup, prohibits
  overriding those settings, and checks author, committer and signature status after
  commits. Compared the replacement paragraph with GitHub's PR diff: exact match.
  git diff --check passes. This is documentation only; no runtime tests are needed.
  Reviewed the decision commit and implementation diff: no credential exposure,
  runtime changes or new dependencies. Existing local identity remains sudo_ml;
  no Git configuration or historical commits were changed. No push, GitHub merge
  or deployment performed. User verification remains pending.
- **D-160 — Clarify configured identity and this checkout's attribution.** User
  approves plain-language instructions: use the current checkout's configured Git
  identity; do not infer personal identity from conversation or repository ownership.
  For the current checkout, the user explicitly instructs
  continued attribution to ml-sudocode using its existing configuration. This is
  checkout-specific authorization, not proof of the speaker's identity or a rule
  for contributors' checkouts. Preserve other contributors' configured identities
  and existing signing settings. Update CLAUDE.md; no configuration change, history
  rewrite, push or deployment is needed.
- **F-185 — Clarified Git attribution in plain language.** CLAUDE.md distinguishes
  configured commit attribution from the speaker's personal identity, records the
  user's ml-sudocode instruction for the current checkout, and preserves other
  contributors' configured identities. The prohibition on changing identity/signing
  settings and the post-commit verification remain. Reviewed the documentation diff
  for scope and security: no new issue found. git diff --check passes; no runtime
  code changed, so no runtime tests were run. Existing Git configuration is unchanged.
  No history rewrite, push or deployment. User verification remains pending.
- **D-161 — Merge PR #10, then push the local wording clarification.** User
  authorizes merging alchemyDC's original PR without posting a comment, followed
  by pushing our checkout-specific wording. First merge the reviewed PR head
  1420e2351202ad70988142ece9f7ecd0d3b5fece into origin/main in an isolated checkout
  and push that merge. Then reconcile it with local main, retaining the local
  clarification and existing ledger entries, and push the follow-up. Preserve
  alchemyDC's original commits and authorship. Import his conflicting D-159 ledger
  entry under a free ID with its source identified. The local pending commits also
  contain the already-completed deployment ledger; they change no runtime code.
  No PR comment, PR #9 change or deployment is authorized by this operation.
- **D-162 — Commit under the session owner's own git identity.** Imported from
  alchemyDC's PR #10, originally D-159; renumbered to avoid the local D-159 collision.
  The original entry follows, with its historical numbering explanation retained.
  The CLAUDE.md rule
  requiring every commit to be authored as the upstream maintainer was a bug: in a fork
  it made an agent set that identity with git config --local, so another developer's
  signed commits were attributed to the maintainer and GitHub marked them unverified
  (the signing key belongs to the committer's real account). Replace it with: commit
  under the identity and signing setup already configured by the person running the
  session; never set or override user.name, user.email or signing settings, and never
  commit under another person's name. Numbered D-159 because D-158 is pending on the
  separate CI branch.
- **F-186 — Merged PR #10 and prepared the wording follow-up.** Pushed merge
  e18745f containing alchemyDC's original commits; GitHub confirms PR #10 is merged.
  Reconciled local main with that merge, preserving the approved checkout-specific
  CLAUDE.md wording and every existing local ledger entry. Imported the PR's ledger
  entry as D-162 with its original number documented. The follow-up changes only
  CLAUDE.md and WORKLOG.md relative to the published merge. Whitespace and content
  preservation checks pass; runtime tests are unnecessary for these documentation
  changes. Security review found no new issue. No PR comment or deployment.
- **D-163 — Remove machine details from the identity follow-up.** User approves
  removing the local computer path from CLAUDE.md and WORKLOG.md and checking the
  interrupted push. Remote main remains at e18745f: the wording follow-up was not
  published. An older D-89 entry already publishes the same path. Redact that path
  from the current documents, including historical ledger text as an explicit
  privacy correction, and use a general configured-identity rule. Preserve the
  existing local Git identity and signing settings. Prepare a clean follow-up on
  the published PR merge rather than pushing the unpublished path-bearing commits;
  retain those commits on a local-only backup branch. Preserve all other worklog
  content. Push the corrected follow-up without a PR comment. Do not rewrite
  published Git history; the older path remains in historical revisions.
- **F-187 — Prepared a general identity rule without machine paths.** Removed the
  checkout-specific paragraph from CLAUDE.md and redacted local home-directory
  paths from D-89, D-130, F-140, F-141, D-160 and F-185. The general rule preserves
  each checkout's configured identity and signing settings without inferring who
  is speaking. Existing Git configuration remains unchanged. The interrupted push
  did not publish the earlier wording. Prepared the corrected documents directly
  on the published PR #10 merge, excluding the unpublished path-bearing commits
  from the follow-up's ancestry; originals remain backed up locally. Content and
  whitespace checks pass; only documentation changes, so runtime tests are not
  needed. Review found no remaining local home-directory path in either document.
  Older published revisions still contain historical paths; no published history
  rewrite, PR comment or deployment is part of this correction.
- **D-164 — Merge alchemyDC's CI and Dependabot PR #9.** User approves merging
  the reviewed workflow, dependency-update configuration and deployment test from
  PR head 01ccdce2c794baead5cd8cea85612444afd8ccef. Verify the pinned actions and run
  scripts/check.sh plus scripts/build-auth.sh before committing the merge. Resolve
  the append-only worklog conflict by preserving both histories, importing the PR's
  D-158/F-183 as D-165/F-188 and updating its configuration comment accordingly.
  Preserve the general Git identity rule and machine-path redactions. Push the
  merge to main and inspect the resulting GitHub Actions run. No deployment,
  forum analysis, PR comment or additional browser/Docker CI jobs are requested.
- **D-165 — Add a rudimentary GitHub Actions gate and Dependabot config.** Imported
  from alchemyDC's PR #9 as D-165 (originally D-158) to avoid a ledger collision.
  The original decision follows. User requests
  basic CI and Dependabot. CI runs the existing gate only: scripts/check.sh then
  scripts/build-auth.sh on ubuntu-24.04, for pushes to main and pull requests, with
  read-only contents permission. No browser job and no Docker build job. Node 22 is set
  explicitly through actions/setup-node to match the production node:22 image (maintenance
  LTS until April 2027), so a runner default moving to 24 cannot change CI silently. Rust
  is the current stable via the runner's rustup plus clippy, matching the Dockerfile's
  rust:1 policy. The only new dependencies are actions/checkout and actions/setup-node,
  pinned by full commit SHA. Dependabot covers cargo (server and server/webauthn),
  github-actions and docker weekly with a 7-day cooldown; Node major image bumps are
  ignored because Node 22 is a decision, not drift. Invariant: the CI Node major equals
  the Dockerfile node image major, enforced by tests/deployment.test.mjs. Local gate was
  rerun on Rust 1.99.1 (the runner's stable) before adding CI. No push requested.
- **F-188 — CI gate and Dependabot config added.** Imported from alchemyDC's
  PR #9 as F-188 (originally F-183); the following verification is the contributor's
  original report. .github/workflows/ci.yml runs
  scripts/check.sh then scripts/build-auth.sh on ubuntu-24.04 with Node 22 and Rust
  stable plus clippy; actions/checkout v7.0.1 (3d3c42e5) and actions/setup-node v7.1.0
  (949feb24) are SHA-pinned, permissions are contents: read, persist-credentials is
  false, and superseded runs are cancelled for pull requests only. .github/dependabot.yml
  covers cargo (both crates), github-actions and docker weekly with a 7-day cooldown and
  ignores node image majors. tests/deployment.test.mjs asserts the CI Node major equals
  the Dockerfile node major and that CI runs exactly the two gate scripts; it fails when
  either Node major changes alone or build-auth.sh is dropped. Local gate on rustc 1.99.1
  and Node 24.18.0: 61 server cargo tests and 229 node tests pass, clippy -D warnings
  clean for both crates; actionlint 1.7.12 clean. Node 22 and the runner environment are
  unproven until the first Actions run. Security review of the diff: no secrets, no
  pull_request_target, no untrusted expression interpolation in run steps. Not pushed.
- **F-189 — PR #9 merge validated locally.** Resolved the worklog-only conflict,
  retaining both histories and importing the contributor's entries as D-165/F-188.
  Updated the Dependabot comment to D-165; workflow and test code match the PR.
  Official GitHub API lookups confirm both pinned action commits. On Node 22.22.1
  and Rust 1.99.1, scripts/check.sh and scripts/build-auth.sh pass: 229 Node tests,
  61 server tests, Clippy and debug/release builds; the auth helper has zero unit
  tests, and its Clippy/build checks pass. The initial sandboxed run failed two
  child-process tests with EPERM; the unchanged scripts passed outside the sandbox.
  Gate evidence is retained locally in work/pr9-merge-gate.log. Whitespace checks
  pass. Security review: read-only workflow permissions, SHA-pinned official actions,
  no persisted checkout credentials, no secrets or untrusted shell interpolation.
  Existing general identity instructions and machine-path redactions are unchanged.
  GitHub has no prior checks for this PR head; inspect the first run after pushing.
  No application code change, deployment, analysis spending or PR comment.
- **D-166 — Start the next pull with review before full-thread downloads.** User
  confirms the revised workflow: discover active threads using minimal metadata,
  present proposed selections, and wait before downloading histories. Implement and
  test an explicit discovery-only import stage, then run it against a fresh local
  copy of production. Read production only to obtain/verify that backup; do not use
  the outdated default local database. Preserve published content and personal data.
  Discovery may read paginated forum listings but must not fetch thread histories,
  profiles or invoke models. Reuse prior exclusions and local metadata; uncertain
  titles stay for review. Selection approval, D-146 analysis scope/attempt approval
  and publication approval remain separate. No deployment or publication is authorized
  by this request; stop with a concrete review and timing/request audit.
- **F-190 — Discovery-only entry point implemented and tested.** Import CLI now
  defaults to discover; explicit `fetch` remains separate. Discovery opens the local
  snapshot read-only, requests only latest-listing pages with the existing two-pass
  reconciliation/rate limits, and writes a private selection packet and HTTP/timing
  audit. It does not register topics, create/resume an import, advance a cutoff or
  invoke thread/profile/model/server work. Candidates retain grouped membership,
  current release IDs, bounded retained excerpts and listing post counts; prior
  exclusions are reported separately. Actual new/edited counts and analysis estimates
  remain unknown until approved sources are fetched. The legacy all-topic fetch is
  not an approved-selection consumer: do not run it unscoped after this review.
  New tests verify readonly-file identity, no import/cutoff mutation, grouping,
  exclusions, empty windows, pending-state rejection and CLI dispatch. Full gate:
  232 Node / 61 Rust tests pass, builds/Clippy pass. One old error-message assertion
  failed after guidance changed to explicit fetch; reported it, then updated exact
  wording assertions while retaining rejection/publication checks. Log:
  work/discovery-first-gate.log. No application/UI/schema change or deployment.
  Fresh production backup verified locally at work/pull-20261109-before.sqlite:
  schema 11, 122 topics, 12,064 post records, six accounts, cutoff
  2026-11-06T03:51:56.235Z, no unfinished import. Source SHA
  02a755555ef857bf64d613a7c935c81b1729b0bfa1e295770915aec414bc9ecf.
  Temporary remote copy removed only after checksum verification; no live DB mutation.
- **F-191 — First discovery-only pull ready for download selection.** Security
  review of 784bae7 found no new issue: fixed read-only SQL, listing-path allowlist,
  local preparation guard and source-labelled/escaped private review output. Ran
  discover against the verified Nov 9 local backup. Window
  2026-11-06T03:46:56.235Z through 2026-11-10T03:25:08.908Z, including normal overlap.
  Two identical discovery passes: 97 active threads over five pages each. **10 HTTP
  requests, no retries, 9,184 ms elapsed, zero thread/profile downloads and zero
  importer model calls/tokens.** Operator conversation/coding usage is not exposed
  by this audit and is not claimed to be zero. Found 95 topic candidates after
  grouping and the existing music-thread exclusion. Backup SHA remains unchanged;
  no local import created, cutoff unchanged, live release IDs and cutoff match backup.
  Packet/audit: work/imports/discovery-1bfb5e73-68c4-4b68-ab0e-04cd93e01c0a/.
  Operator proposals: work/pull-20261109-recommendations.json and
  work/pull-20261109-selection-review.txt. Recommend 86 candidates (31 existing,
  55 new with 289 listed historical posts); separate approval for four substantive
  new histories totaling 525 posts: 44220, 45359, 53533, 55210. Propose deferring
  five lower-priority/mixed topics this pull: 8, 29765, 56891, 57228, 58858. These
  are title/retained-metadata judgments, not new-text assessments or permanent
  exclusions. All decision fields remain pending. Await explicit download selection;
  then constrain fetching to that scope, followed by D-146 analysis review. Do not
  run the legacy unscoped fetch or mark deferred work as completed coverage. No
  deployment, Git push, production publication, analysis spending or model work.
- **D-167 — Fetch the approved selection, with two explicit partial histories.**
  User approves the 86 recommended topics in F-191, plus full histories for
  coinholder voting (53533) and Crosslink (55210). For Avalanche bridge (44220)
  and Zingo-PC (45359), user clarifies: include the opening post AND the latest
  ten replies, not only the latest ten posts. Deduplicate the opening in short
  threads. Defer 8, 29765, 56891, 57228 and 58858 without changing published
  content or permanent exclusions. Preserve the configured music exclusion.
  Implement/test selection-bound fetching before downloading: bind the selection
  to the discovery packet and unchanged published baseline, retain grouped topic
  membership, record omitted source coverage explicitly, and retain each partial
  thread's opening plus its initially selected range and subsequent replies on
  future pulls. Do not expand these two histories without explicit approval.
  This exception to full-history collection applies only to these two threads;
  omitted posts are not dated-analysis omissions. Selected pulls must not advance
  the full-poll cutoff. Work on a new local copy of the verified backup. Audit
  requests/timing, then present the D-146 analysis scope/cost review. No importer
  model calls, production changes, deployment or Git push are authorized here.
- **F-192 — Selected downloads implemented and verified before the real fetch.**
  `fetch --selection FILE` binds approved IDs/history scope to the discovery packet
  and published baseline, preserves groups, and fetches only selected topics.
  Opening-plus-latest-ten retains eleven distinct source positions in a long
  thread, records the omitted middle IDs, and preserves that range plus subsequent
  replies on later pulls. Hidden posts remain hidden. The forum's initial metadata
  response may contain its own opening batch; omitted bodies do not enter snapshots.
  Source coverage reaches private previews and structured model inputs; partial
  summaries must disclose missing history. Selected scope survives artifact
  transfer/publication and is excluded from full-cutoff calculation in both Node
  and Rust. No database schema change. Historical analysis audit ignores separate
  discovery-only audit directories. Tests include generated history lengths/growth,
  grouped/partial selection, invalid/stale selections, resume, private publication
  invariants and transfer. Full gate passed 238 Node and 61 Rust tests, builds and
  Clippy (work/selected-download-gate.log). No real model calls or production writes.
- **F-193 — Approved source download finished locally; analysis has not started.**
  Security review of 9343693 found no new issue: numeric source IDs, validated
  selection paths/membership, parameterized SQL, source-as-data model boundaries,
  and existing local-preparation guards. Run 110a0256-4960-4b31-9e72-dd61e795a474
  in work/pull-20261109-draft.sqlite fetched 90 topics / 95 forum threads in
  569,633 ms: 264 thread HTTP requests, 295 profile requests, zero retries, and
  286 profile-cache hits. No unselected thread requests. Both partial histories
  contain opening plus ten recent replies, omitting 112 / 137 middle stream IDs.
  Full coinholder/Crosslink histories contain 140 / 114 posts. Retained source:
  2,058 records, 2,047 visible; 290 additions within discovery window, five more
  observed after discovery, 419 earlier additions, three changed records. All
  changes remain private. Original backup checksum, local published baseline,
  accounts and cutoff unchanged; live 122 release IDs/cutoff matched backup at
  2026-11-10T04:20:47Z. No deployment or Git push.
  Initial analysis plan: 90 summaries + 152 reply batches for 715 posts; 1,330
  existing assessments reused, two dated originals excluded from individual work.
  Generic timing estimate 270–730 minutes; matching historical batch sizes/request
  sizes narrows the planning range to 287–538 minutes, still uncertain. No calls
  spent. Local analysis-review JSON/TXT/CSV and audit under work/pull-20261109-*.
  Source scan recorded 16 findings; no publication acknowledgment manufactured.
- **D-168 — Explain spending and allow review of unnecessary analysis first.**
  User asks for resource breakdown to reject unnecessary work and reiterates the
  one-year rule. Keep individual-analysis omissions for older new-topic posts;
  originals remain summary context. Here the two 2023 opening posts are omitted
  from individual analysis; coinholder begins 2025-11-28 and Crosslink 2026-04-02,
  so their backfill is younger than a year. Clearly distinguish pre-poll additions
  from posts older than a year. Provide per-topic and per-work-type costs and an
  interactive planning comparison. No scheduling changes, model spending or
  publication are approved. Selections are proposed scope changes, not permission
  to start models; revise/freeze the plan after the user's decisions.
- **D-169 — Reduce the new-post analysis window from one year to six months.**
  User explicitly narrows the age threshold. Change the new-topic individual
  analysis policy to six calendar months. Keep older originals as summary context
  and preserve accepted assessments. Rebuild this unspent plan from the already
  downloaded sources in a fresh local draft/run, with a cutoff of
  2026-05-10T03:25:08.908Z for new topics. Preserve the original one-year run and
  its audit as superseded rather than mutating frozen source identities. Reuse
  downloads, make no forum/model calls, and recalculate resource breakdown and
  comparison controls. This authorizes narrowing/replanning, not model spending,
  a new last-poll-only rule, deployment or publication.
- **F-194 — Six-month plan rebuilt without network/model calls.** Policy change
  committed as 79988d3; 40 targeted import/window tests pass. Security review found
  no new issue (existing calendar arithmetic, no new I/O or trust boundary).
  Current run is 2b57ddfd-5c4e-464b-b334-9c7027cb8559 in
  work/pull-20261109-six-months.sqlite; pointer work/pull-20261109-current-plan.json.
  Reused all verified downloaded threads/accounts from 110a0256-4960-4b31-9e72-dd61e795a474
  into a fresh copy of the original backup; old run remains an immutable superseded
  preparation. No refetch, model calls, server writes or production changes.
  Plan: 90 summaries + 128 reply batches for 528 posts, retaining 1,330 accepted
  assessments and 189 dated originals. Six-month rule removes 187 additional
  individual assessments and 24 calls. Coinholder: 130 dated / 10 assessed posts;
  Crosslink: 35 dated / 79 assessed. Revised size-matched estimate 253–480 minutes,
  roughly 3.61–5.18M input and 0.64–1.28M output tokens before retries; not guarantees.
- **D-170 — Start the reviewed six-month analysis with a total 218-attempt cap.**
  User explicitly says start analysis and track time, progress and token usage.
  Approve all 90 topics in current run 2b57ddfd-5c4e-464b-b334-9c7027cb8559 using
  the six-month policy; do not apply the unapproved last-poll-only alternative.
  Interpret approval conservatively as 218 TOTAL model attempts, including retries,
  rather than the unaccepted proposed contingency. Record attempts/usage/timing
  per task/topic, refresh remaining-time estimates, and report progress. A resumed
  command may spend only 218 minus attempts already consumed. Stop for renewed
  spending approval if the allowance is exhausted before completion. No deployment,
  publication or Git push is authorized. Finish the spending display while analysis
  runs if useful; do not delay the authorized start for presentation-only work.
- **D-171 — Hold costly threads for the user's decision and continue other work.**
  User requires pausing unexpectedly expensive analysis instead of spending onward,
  while other threads continue during review. Add per-job/per-topic token guards
  bound to this reviewed plan, plus persistent holds and an explicit reviewed
  release path. Initial anomaly limits: twice a job's estimated upper input-plus-
  output tokens, and 150% of a topic's estimated upper total. These are ceilings
  for anomaly detection, not spending targets or extra attempt authorization.
  The existing 218-total-attempt cap remains. Count cached input as a subset of
  input, not twice. Token metrics arrive at call completion; retain validated
  completed results, prevent subsequent calls for a held thread, and let other
  topics proceed. Already-running calls may finish; record all their usage.
  Ask the user about held topics with measured usage and remaining work. Do not
  restart held work or increase its limits without approval. Keep monitoring the
  current process during setup; no costly anomaly has been observed so far.
- **F-195 — Persistent spending holds implemented; current usage remains normal.**
  CLI analysis now requires a snapshot-bound spending review. Checks count lifetime
  attempts (including in-flight calls), test per-call/cumulative token ceilings,
  persist holds under an exclusive file lock and continue other topics. Validated
  outputs survive holds. A reviewed release records the acknowledged attempts and
  revised ceilings without resetting the total attempt allowance; it refuses a
  release while that topic has in-flight work. Preview includes hold reasons.
  All 243 Node tests pass (work/spending-guard-node-gate.log), including pause/skip/
  resume integration and no repeat of the paid accepted summary. Rust is unchanged.
  Current legacy process started before these checks loaded: attach a read-only-
  until-anomaly supervisor to its manifests, then adopt the guarded runner if a
  pending topic triggers a hold. Count any interrupted in-flight attempt and report
  unavailable metrics explicitly. Do not duplicate an existing active runner.
  Initial spending review covers the exact 90 snapshots / 218 planned jobs.
  At installation, 16 attempts had started and 282,544 completed input-plus-output
  tokens were recorded; no holds. All work remains local, publication unapproved.
- **F-196 — First spending hold enforced; other topics continue.** The legacy
  worker reached a cumulative hold for thread-59026, “When We Disagree: Making
  Rough Consensus Work”: 102,565 recorded tokens against a 102,221 review ceiling.
  Summary first failed its 300-character point limit (307 characters), then passed;
  individual assessment failed the 50-claim limit (53 entries). The accepted
  summary is preserved. Supervisor stopped the legacy worker while the next retry
  was in flight; that attempt remains counted and is marked failed with unknown
  token/time metrics. Do not invent a zero charge or refund its allowance.
  Supervisor then launched the guarded CLI with 198 of the original 218 attempts
  remaining. Current worker is PID 16026 (supervised flock PID 16025); authoritative
  PID/run/database pointer is work/pull-20261109-current-plan.json. Guarded work is
  continuing on other topics. A user question is pending: leave this thread held
  (recommended), or authorize continuation with a 160,000-recorded-token topic
  review ceiling; overall 218-attempt cap unchanged. No release is authorized yet.
  Use releaseSpendingHold only after that answer; retained summary must not rerun.
  Live tracking refreshes work/pull-20261109-progress.json/.txt every 15 seconds.
  Per-topic audits live under work/imports/2b57ddfd-5c4e-464b-b334-9c7027cb8559/.
  Operational supervisor/monitor logs are work/pull-20261109-spending-supervisor.log
  and work/pull-20261109-monitor.log. The interrupted legacy stage retains an
  incomplete timing marker; reconcile its terminal metadata once the active worker
  stops, without fabricating lost monotonic duration. The live monitor measures
  total wall time from the original stage start and reports unknown usage explicitly.
  Comparison display now uses the six-month plan; controls were checked offline
  and its Chrome screenshot inspected. No production changes, deployment or push.
- **D-172 — Limit When We Disagree to the last three months.** User narrows
  thread-59026 only. At this pull's frozen end, the cutoff is
  2026-08-10T03:25:08.908Z. The downloaded thread contains exactly one visible
  post, dated 2026-11-08T00:46:45.568Z (31,650 source characters). Comparing
  datedReplies with three versus six months yields the same empty omission set:
  the requested scope removes no posts or model jobs. Keep the frozen snapshot
  and accepted summary intact; no replan or repeated summary is needed to satisfy
  the narrower content selection for this pull. Do not interpret the age change
  as permission to silently raise the costly-topic or total-attempt limits.
  Ask whether to allow one additional assessment attempt, no automatic retry;
  the previous completed assessment attempt used 53,206 tokens and about
  3.3 minutes. Pending that answer, keep this topic held and make no model calls.
- **F-197 — Background analysis stopped with 88 of 90 topics complete.**
  The guarded worker exited successfully after skipping held work. Recorded
  wall time is 308.6 minutes (about 5h 9m), with 218/218 attempts used and
  212 accepted jobs. Usage: 4,986,588 input tokens including 2,633,728 cached,
  plus 965,948 output; the earlier interrupted attempt still has unknown usage.
  Crosslink (thread-55210) also hit a hold: marks-55210-63-69 used 56,227 tokens
  against a 51,120 per-job ceiling; 278,014 topic tokens were recorded when held.
  Five Crosslink assessment batches and one When We Disagree assessment remain.
  No workers or monitors remain active. Both holds stay in force; the narrowed
  age request applies only to When We Disagree, not Crosslink. All accepted
  artifacts remain saved locally; production, publication and Git push unchanged.
- **F-198 — Final audit reconciled without new spending.** Under the import lock,
  marked the interrupted legacy analysis stage failed with unknown terminal time
  and duration, then regenerated audit reports; all attempt/token totals match.
  Current pointer and progress report now say awaiting-spending-review and record
  D-172's three-month selection equivalence. No model calls, limit increases,
  hold releases, snapshot changes or summary regeneration occurred.
- **D-173 — Finish nearly complete work with modest spending flexibility.**
  User explicitly says to continue when only slightly above estimates and finish
  this almost-complete run. This supersedes D-172's pending extra-attempt question
  and D-171's requirement to ask again for every small threshold crossing.
  Resume both remaining topics, retaining all accepted summaries/assessments.
  There are six pending assessment jobs; allow eight further attempts (six jobs
  plus two retry attempts), raising the lifetime cap from 218 to 226, a 3.7%
  extension. Set When We Disagree's cumulative review ceiling to 220,000 recorded
  tokens to cover its remaining long assessment and one retry; apply 15% per-job
  tolerance to the two held topics' existing ceilings. Keep Crosslink's 693,513
  cumulative ceiling. Unknown interrupted usage remains explicitly unknown.
  Expected remaining time is approximately 10–20 minutes, longer if retries are
  needed. This is a bounded completion allowance, not a spending target.
  Future runs should include modest completion/retry headroom and distinguish a
  minor estimate overrun from materially excessive spending. Continue within this
  authorization without repetitive questions; ask only for material further work.
  The three-month When We Disagree selection remains equivalent to its sole
  November 8 post. No new sources, publication, deployment or Git push authorized.
- **F-199 — All 90 selected topics analyzed and validated.** D-173's completion
  allowance finished the run in another 12.4 active minutes using seven attempts
  (six accepted assessment jobs and one rejected formatting output), with one
  authorized attempt unused. No summaries or accepted assessments were rerun.
  When We Disagree is complete at 190,125 known tokens; Crosslink at 502,694.
  Both holds are released with the D-173 decision recorded, and no jobs remain.
  Final total: 225 attempts (218 accepted, six rejected, one interrupted/failed),
  5,196,972 input tokens including 2,741,376 cached, and 1,016,808 output tokens.
  Known total is 6,213,780; the earlier interrupted attempt remains unknown.
  Completion added 261,244 known tokens, about 4.4% beyond the paused subtotal.
  Analysis consumed 321.0 active minutes (review pause excluded); downloads took
  9.5 minutes and discovery 9.2 seconds. Summed concurrent model time is separate.
  Revalidated all 90 final candidates against frozen sources and artifacts.
  Verified the original backup hash and all 23 non-import database tables remain
  unchanged, including credentials, preferences and published release pointers.
  Auditable final breakdown: work/pull-20261109-final-review.json/.txt, with
  per-topic/task CSV links and full candidate preview. The pointer and progress
  files now report analysis-complete; runner and monitor exited. Content review
  findings remain unacknowledged; nothing published, deployed or pushed to GitHub.
- **D-174 — Open a read-only localhost preview of the prepared content.** User
  asks where to inspect the completed pull. Serve the 90 validated candidates in
  the existing site interface at localhost:8001 for four hours, clearly labeled
  as a local content preview. Use an in-memory allowlist of static assets and
  candidate JSON; no publication, database writes, production access or invented
  content-review acknowledgment. Guest browsing, summaries and browser-local
  filters work; account actions and community ratings are unavailable in this
  content-only preview. Validate the catalog and candidate boundary schemas and
  inspect the rendered result before providing the link. Keep cost-report links
  available separately. The preview covers this pull's 90 selected topics only.
- **F-200 — Local preview available on port 8001.** Read-only in-memory server
  serves all 90 validated candidates and the existing interface, plus audit text
  and per-topic CSV. Guest catalog, featured topic, When We Disagree and Crosslink
  responses pass frontend boundary validation. Writes return 405, private paths
  404 and unexpected Host headers 403. Initial Host check using Node fetch returned
  200; isolated echo confirmed that client ignores a supplied Host header, while
  direct HTTP exercises and passes the 403 boundary. No application/test assertion
  was weakened. Browser opening/visual inspection could not run: computer-use host
  reports unavailable. Do not claim visual verification; user has the localhost
  link. Server PID/lifetime in work/pull-20261109-preview-server.json; four-hour
  bound, log and verification under work/pull-20261109-preview*. Production and
  all databases unchanged; no publication/security acknowledgment fabricated.
- **D-175 — Restore the pull cutoff in the local preview.** User reports that
  the Topics-page last-pulled indicator disappeared. The application still renders
  it, but D-174's preview supplied last_pull_cutoff:null. Set the preview catalog
  to the staged selection's frozen until value (2026-11-10T03:25:08.908Z) and
  clarify in its banner that the cutoff covers these 90 selected topics. This is
  preview metadata only; do not advance any stored full-poll cutoff or change
  production. Verify the served catalog and the existing date-display path.
- **F-201 — Preview pull date restored.** Restarted only the local preview.
  Its served catalog now provides the selected pull cutoff, and the existing
  Topics renderer produces exactly one date indicator below the introduction.
  The existing cutoff-display test passes; served-catalog/DOM verification is in
  work/pull-20261109-preview-verification.json. In Pacific time the cutoff is
  November 9, 2026 at 7:25 PM PST. Refresh localhost:8001/#/topics to see it.
  No application source, database, model work or production change.
- **D-176 — Future previews must accurately represent deployment.** User rejects
  the simplified viewer and requires previews to match the future live site.
  Record this as a standing workflow requirement: use the actual application,
  real APIs and publication path on an isolated local database with existing
  content plus staged changes. Do not omit features, replace account/ratings
  responses or invent display metadata. Explain unavoidable origin differences.
  User then cancels replacing the current preview and requests deployment now;
  leave that preview as-is and apply the corrected workflow to future previews.
- **D-177 — Deploy the completed selected pull.** User explicitly authorizes
  deployment of run 2b57ddfd-5c4e-464b-b334-9c7027cb8559. Prepare its exact bundle,
  take a fresh consistent live backup, verify unchanged published baselines,
  rehearse staging and preserve accounts/personal state, deploy checked repository
  code needed for selected imports, then stage and atomically publish the update
  on the existing Fly database. Keep unselected published topics and history.
  No forum/model calls or GitHub push requested. Complete all preparation/checks
  before surfacing any remaining exact-report human-acknowledgment requirement;
  the D-154 waiver was explicitly limited to the previous run and is not reusable.
- **F-202 — Deployment preparation and staging rehearsal pass.** Prepared bundle
  work/pull-20261109-prepared.json is 81,812,067 bytes, SHA
  0e375d3fa52b56a1264692e8f96a590613fe2aa04a66debc545818daf071b5c9.
  Fresh live backup work/release-20261110-before.sqlite is schema 11, 122 topics,
  12,064 posts and six accounts; local/remote SHA match
  7f5661f98e02ac974956b4624c6c927d89add9ea4c9bd5cc4a1ac771fdac7605.
  All published baselines still match preparation. Remote backup is gzip-compressed
  after verification to preserve volume headroom; local original remains intact.
  Full deployment gate passes: 243 Node, 61 Rust, Clippy/builds/runtime smoke,
  browser and passkey checks. No runtime edits after that gate; avoid duplicate runs.
  Rehearsal work/rehearsals/release-20261110-DkuKlV stages all 90 exact candidates
  under the production 512 MiB Node heap limit (715,456 KiB peak RSS). All fourteen
  personal tables, public content and full-poll cutoff unchanged by staging.
  Expected final catalog is 181 topics (59 new, 31 refreshed, 91 retained).
  Candidate digest 6da8e742f0a80313330f2f1144dba10a7a2c9df588a5b88a90e51397340ee9a4
  has 41 review matches across four posts: 32 formatting-character matches and
  nine credential/command-language matches. Excerpts concern invisible formatting,
  an emoji joiner, a wallet-support question and a testnet command assumption.
  Context reviewed as data; no malicious instructions followed. This is not the
  required human acknowledgment. Prepare exact production scan before final gate.
- **F-203 — Deployment awaits refreshed Fly app access and content acknowledgment.**
  Exact bundle uploaded to /data/transfers/pull-20261109-prepared.json; remote SHA
  matches F-202 and ownership is zforum. Default Depot startup stalled; interrupted
  before Machine changes and retried the normal remote builder with --depot=false.
  Server/auth binaries and runtime image built, but registry/finalization failed:
  "unauthorized: token expired". No new image reached the running Machine.
  The workstation clock matches NTP within milliseconds. fly auth whoami still
  identifies the account, but creating a fresh two-hour zencash deploy token also
  fails retrieving app access with token expired. A human login refresh is needed;
  do not mistake whoami for usable deployment authorization. Failed token-output
  file work/release-20261110-deploy.token is empty and must not be used.
  Build/check logs: work/release-20261110-{checks,deploy,deploy-alternate}.log.
  All local gates and staging rehearsal pass; no further analysis is needed.
  Remaining independent review is summarized in
  work/release-20261110-content-review.txt. Ask together for login refresh and an
  explicit one-time delegated acknowledgment of this exact candidate's 41 findings
  before publication. On approval, bind acknowledgment to the actual post-staging
  report/candidate digests and identify the delegated operator honestly. Until then,
  no acknowledgment, live staging/publication, new model calls or GitHub push.
- **F-204 — Live content remains unchanged while deployment waits.** Initial
  workstation HTTP checks timed out. Recheck: direct zencash.fly.dev/healthz
  returned 200/ok in 0.66s; zenzcash.com/data/topics.json completed with 200 in
  20s and exactly matches the saved pre-deployment 122-topic catalog. Evidence
  work/release-20261110-status.json. Pending user questions request Fly login
  refresh and one-time delegated acknowledgment; neither answer received yet.
  Resume with fresh app authentication, retry the cached --depot=false remote
  build without repeating unchanged successful local gates, then upload/run
  work/release-20261110-stage.mjs under the live import lock as zforum. The script
  only stages and verifies public/personal state; it does not acknowledge/publish.
  Scope any subsequent acknowledgment to the actual production scan and explicit
  user delegation. Keep the local verified backup and exact prepared bundle.
- **D-178 — Record the user's completed review and finish deployment.** User
  confirms Fly login is refreshed and says “2 - i have reviewed. pls deploy” in
  response to the two pending requests. This explicitly authorizes recording the
  user's review acknowledgment on their behalf and publishing run
  2b57ddfd-5c4e-464b-b334-9c7027cb8559, candidate digest
  6da8e742f0a80313330f2f1144dba10a7a2c9df588a5b88a90e51397340ee9a4,
  with the exact unchanged prepared bundle and 41 findings. Bind the acknowledgment
  to each actual staged scan/report after verifying the findings match; identify
  Codex as recording the user's D-178 approval, not as the human reviewer.
  Use refreshed credentials and a private, short-lived zencash deployment token;
  finish the checked image rollout and atomic content publication, verify accounts,
  previous content/history, live health and offsite backup. No additional approval,
  model calls, source fetching, preview replacement or GitHub push is required.
- **F-205 — Approved image and selected content deployed and verified.** Fresh
  app-scoped credentials worked. Fly Machine e823213f175598 runs image
  deployment-01M73APQJP56P5YG914VDPTAA3, digest
  sha256:545db058fa7017bcc4932538bb4e0b2f80ec7cc94a63bbe7c18533bf262d0ea6.
  The image restart at 18:21:04Z waited for its startup backup; health passed at
  18:22:14Z. This single-Machine code rollout had a brief interruption; do not
  claim zero downtime. Staging preserved every public/personal table and cutoff.
  Recorded the user's D-178 review as delegated approval after checking the exact
  41 findings and candidate digest, bound to production report digest
  3c8e1e68919e0ebe51b2edd8d3d772cfc141e680c91bc640dab76be2d431fd90.
  The real publication path atomically completed run
  2b57ddfd-5c4e-464b-b334-9c7027cb8559 at 18:25:02.994Z: 59 new topics,
  31 refreshed, 91 existing topics retained, 181 total. Every release ID exactly
  matches the local publication rehearsal. All fourteen personal tables are
  unchanged; previous releases, renditions, source revisions and pulls remain.
  SQLite integrity passes: schema 11, 12,779 post records, six accounts.
  Public HTTPS health, catalog, featured topic, When We Disagree and Crosslink
  checks pass; no unavailable topics. The served runtime matches the checked
  revision 9dd9627d5bc960b0c6a03a0160a0cb7a48b00cf7962838096efe9339d3029c04.
  Full-poll cutoff remains 2026-11-06T03:51:56.235Z because this was selected
  coverage. Evidence: work/release-20261110-published.json, live-final.json and
  deploy-approved/stage/publish logs under the same release prefix. Browser-host
  access was unavailable; no live visual inspection claimed. F-202's complete
  deployment gate and local browser/passkey checks passed before deployment.
  The final backup initially failed with "No space left on device" while making
  its archive. Losslessly compressed the inactive November 6 rollback SQLite and
  removed only the redundant raw November 6 transfer bundle after SHA-256 checks
  against retained gzip copies; recovered 395,756,916 bytes without removing
  database/history content. Repeated the backup successfully using the normal
  tool, with 181 topics, 12,779 posts and six accounts, completed 18:31:22.753Z.
  Offsite key: zforum/2026-11-10T18-30-32.234Z-0ef5d060-60d8-44e8-b3cd-3ded4ef2b82d.tar.gz;
  archive SHA a4ad7df06aa2e506949caef9e8c81197c7219c8c6f65ab5a161d406720356a5f.
  Space/backup evidence: work/release-20261110-space.log and backup-retry.log.
  Added the production-publication reference to the local plan pointer, retaining
  its honest local analysis-complete status. No new model calls or GitHub push.

- **D-179 — Approved local disk cleanup while preserving preview.** User approved
  the approximately 8.8 GiB cleanup after requiring working local preview/login.
  Remove only current server and WebAuthn target/debug directories, both target
  directories in zforum-fixes and work/reproducible-clean-7livqt3m, downloaded
  application installers, Chrome disk/code caches and cached VS Code installers.
  Preserve current target/release trees, source, databases, imports, paid analyses,
  backups, rehearsal data, audit reports and browser profiles. No production action.
  Capture protected-file metadata and preview executable hashes before cleanup;
  verify them afterward. Initial installer removal recovered room for this ledger.
- **F-206 — Approved disk cleanup completed and preservation checked.** Removed
  only D-179 build output, installers and cache files. Measured 8.879 GiB reclaimed;
  filesystem use fell from 100% to 85%, with approximately 8.8 GiB available.
  All 132,403 protected files retained their size, modification time and inode.
  Current release server and WebAuthn executables retain identical SHA-256 hashes;
  both launch and return the expected errors for missing/invalid input. This is a
  binary startup check, not an end-to-end browser/passkey test. Both current release
  trees and all forum data, backups and audit artifacts remain. No deployment.

- **D-180 — Migrate the development workspace to sandlab.** User explicitly
  authorizes SSH to sandsharks@sandlab.zenzcash.com and uploading all development
  data, uncommitted pull/deployment artifacts and credentials, including Fly.io.
  Copy the complete checkout and private work tree to ~/zforum, retain local copies,
  and preserve the existing destination ~/zenzcash checkout. Include related older
  development/audit directories and private credential files; preserve destination
  login/SSH settings when already configured. Verify transfer contents. Source is
  aarch64 and destination x86_64: copied native build outputs require rebuilding.
  The user specifically requests ~/handoff.md for the destination Codex agent;
  this is an explicit exception to the usual prohibition on separate handoff files.
  Explain pull selection, analysis spending reviews, deployment/publication gates,
  credential locations and latest live state. Migration authorizes no new analysis,
  publication or production deployment.

- **F-207 — Development workspace copied and verified on sandlab.** Migrated the
  full checkout and private work tree to /home/sandsharks/zforum, plus zforum-fixes,
  security-audit-zforum-20261105 and additional audit records under
  ~/migration-20261110/source-audit. Main transfer: 134,637 regular files,
  19,269,191,257 logical bytes including hardlinks; additional audit: 378 files,
  3,921,321 bytes. Full rsync checksum comparison found no file-content differences
  (only the top-level directory timestamp differed). Local originals retained.
  Transferred Fly configuration, source Codex auth/config backup and repository SSH
  key privately; retained existing destination Codex login and SSH authorized_keys.
  Fly authentication/app status and read-only GitHub access succeed from sandlab.
  Private credentials and ~/handoff.md are mode 600 under private directories.
  Archived source ARM target trees in ~/migration-20261110/source-builds and rebuilt
  both Rust release binaries for x86_64. Runtime smoke passed HTTP/health, HTTPS
  passkey challenge, private paths, durable restart and missing-verifier rejection.
  Current analysis DB and full publication rehearsal pass integrity/foreign-key
  checks: schema 11, six accounts; rehearsal has 181 topics and 12,779 posts.
  Existing destination subscription credential format passes the import check;
  isolated bubblewrap Codex --version succeeds without model requests. Installed
  build prerequisites, bubblewrap, Chromium and matching Fly CLI v0.5.6. Full
  browser/deployment gate was not run; tests expect google-chrome-stable, which
  still needs installing before that gate. Home handoff documents this, data
  provenance, historical absolute paths, credential locations, fresh-backup pulls,
  selection/spending/security approval gates and deployment/publication workflow.
  Evidence is in ~/migration-20261110 on sandlab. No production mutation, new forum
  requests, model calls or GitHub push. Migration is ready for user verification.

- **D-181 — Check migrated pull and deployment readiness.** User asks to read the
  home-directory handoff and verify the data and credentials needed for a new
  forum pull and production update. Inspect retained artifacts, local tooling,
  subscription credential format/expiry, GitHub/Fly access, production health and
  backup access. Obtain a fresh consistent local production snapshot if space
  permits; temporary backup preparation does not publish or alter live content.
  A short-lived app deployment credential may be tested without deploying code.
  Do not make analysis calls or reuse the previous run's publication approval.
  Report missing prerequisites and preserve the selection/spending/review gates.
- **D-182 — Increase production storage headroom.** User requests increasing the
  volume after the readiness check reports only 951 MiB free. Expand the existing
  encrypted zforum_data volume vol_vp2eyql6gdqxgjj4 in sjc from 3 GB to 10 GB,
  retaining its attachment to Machine e823213f175598 and its contents. Verify
  filesystem capacity and public health afterward. Latest successful scheduled
  offsite backup completed 2026-11-11T15:22:56.753Z with 181 topics, 12,779 posts
  and six accounts. This storage change does not authorize content publication.
- **D-183 — Finish local readiness prerequisites.** Resolve the missing Google
  Chrome executable identified in the handoff using Google's official Linux
  package, then run the existing complete deployment gate locally. This is
  preparation within D-181: rebuild disposable native test outputs as needed,
  preserve migrated data and retain validation logs. No code deployment or new
  model analysis is part of this check.
- **F-208 — Production volume expanded and health verified.** Fly successfully
  extended vol_vp2eyql6gdqxgjj4 to 10 GB without restarting the Machine. The
  mounted filesystem reports 9.8 GiB total, 1.8 GiB used and 7.6 GiB available
  (20% use). Machine version/image and attachment are unchanged; Fly health and
  public HTTPS health pass, and the catalog still has 181 topics with none
  unavailable. Set fly.toml initial_size to 10gb for future provisioning; Fly
  configuration validation passes. Reviewed this configuration-only diff: no
  credential, authorization or application security changes. No code deployment.
- **F-209 — Migrated data/access verified; deployment browser gate has one failure.**
  Read ~/handoff.md and migration checksum evidence. Both retained databases pass
  integrity/foreign-key checks, all 90 latest-run snapshots/candidates validate,
  and the prepared bundle SHA still matches F-202. GitHub read access, Fly app/SSH,
  issuance and use of a fresh five-minute app-scoped deploy credential, and a
  signed HEAD request to the latest Tigris backup object succeed. Secret values
  were not logged. Active Codex subscription format passes; access token expires
  November 21 and a refresh token is present. Bubblewrap starts Codex 0.167.1;
  no model request was used to test service access.
  Obtained a consistent fresh production snapshot at
  work/readiness-20261111-production.sqlite (mode 600); local/remote SHA matches
  8c985d4b2a3001e42b79999c23ef81a54dcf46191c47307add03db2a0dc8b0b5.
  Integrity/foreign keys pass: schema 11, 181 topics, 12,779 posts, six accounts.
  Every published topic/release pair matches the current HTTPS catalog. Removed
  only the verified temporary remote snapshot after transfer. Full-poll cutoff
  remains November 6; use this fresh snapshot for the next local discovery.
  Installed official Google Chrome 157.0.8103.50 and rebuilt local test binaries.
  Deployment gate passed builds, Clippy, 61 Rust and 243 Node tests, runtime smoke
  and cached-deployment checks, then failed tests/browser.mjs:435: selected-post
  action buttons have two distinct row positions at desktop width instead of one.
  No assertion or application code changed; root cause has not been established.
  Independent passkey browser checks pass, including enrollment, returning login,
  recovery and revocation. Deployment is not gate-ready until the layout failure
  is resolved. Data/credential readiness permits beginning discovery and its user
  selection review. No new forum requests, model spending, content publication,
  code deployment or GitHub push. Evidence: work/readiness-20261111-verification.json,
  live-catalog.json, deploy-gate.log, passkeys.log and chrome-install.log under the
  same prefix. Documentation/config diffs reviewed; no security issues found.
- **F-210 — Browser failure measured as font-dependent action wrapping.** User
  asks whether the old VM's display changed the browser width. The November 10
  deployment log at work/release-20261110-checks.log:1591 records the full browser
  suite passing. The unchanged test uses headless Chrome and explicitly emulates
  1280x900 on both environments; migration had not run this full suite.
  Paused the unmodified test immediately before the failing assertion using the
  Node debugger and inspected Chrome through a separate CDP connection. Actual
  innerWidth/innerHeight are 1280/900 with DPR 1; the action container is 819 CSS
  pixels wide. Chrome reports DejaVu Sans for the first button. Four buttons plus
  three 8-pixel gaps need 861.25 pixels; the last button wraps. Screenshot inspected.
  Changing only button font-family to Arial in this disposable page reduces the
  required width to about 760.27 pixels and produces one row at the same viewport.
  Increasing viewport width to 1920 instead gives an 874-pixel container and one
  row with the original font. Restoring font and viewport reproduces the original
  two rows and the unchanged assertion fails again. These experiments establish
  font/available-width sensitivity; the old VM's exact rendered font is unrecorded.
  No application/test changes or production action. Evidence: ignored operational
  probe work/readiness-layout-probe.mjs and work/readiness-20261111-layout.json,
  layout.png and layout-probe.log. Documentation diff reviewed; no secrets added.
- **D-184 — Use a wider viewport for the desktop action-row test.** User explicitly
  requests widening the browser test viewport after F-210's measurements and asks
  for the next forum-pull/deployment steps. Use 1920 pixels for the single-row
  action-button check, retain its exact assertion and existing 1280/mobile coverage,
  and rerun the browser and passkey suites. This changes test conditions only;
  application layout remains responsive. Outline discovery/selection, scoped
  downloads, analysis spending review, preview and reviewed publication next.
- **F-211 — Wider action-row check passes; browser readiness restored.** Set the
  action-row test viewport to 1920x900 immediately before its existing single-row
  assertion. The rest of the suite retains 1280-pixel desktop and 390-pixel mobile
  coverage. Full browser/cache/export checks and the separate passkey suite now
  pass; inspected the desktop screenshot and confirmed all four actions fit.
  Logs: work/readiness-20261111-browser-wide.log and passkeys-wide.log. Earlier
  unchanged Rust/Node/build/Clippy/runtime checks passed in F-209; did not repeat
  those for this two-line test-only change. Reviewed diff: test viewport only, no
  application/security behavior changes. Next operational step is forum discovery
  using the verified fresh snapshot, followed by the required download selection
  and analysis spending reviews. No new forum/model calls or deployment.
- **D-185 — Begin the next forum discovery and selection review.** User says
  “please proceed” after the readiness checks and proposed staged pull workflow.
  Verify the fresh local snapshot still matches the live published catalog, then
  run the listing-only discover stage and recommend exact topic/history choices.
  Preserve the database and cutoff; wait for download selection before fetching
  histories and for a separate analysis spending review before model jobs.
- **F-212 — November 11 discovery ready for exact download selection.** Rechecked
  the verified snapshot against all 181 live topic/release pairs and the cutoff;
  no active local import. Discovery window is 2026-11-06T03:46:56.235Z through
  2026-11-11T17:12:06.936Z. Two matching passes found 145 active forum threads:
  12 listing HTTP requests, no retries/429s, 11,239 ms, no histories/profiles or
  importer model calls. Grouping/exclusion yields 142 topic candidates and the
  existing music-thread exclusion (20456). Local snapshot SHA remains F-209's
  exact value; no import registration, cutoff advance or production mutation.
  Recommend 73 topics / 78 source threads: 39 existing topics with newer listed
  activity, Veylor (59040) to reconcile its listed count falling from four to
  three, and 33 new topics totaling 162 listed posts. Use full histories for
  this selection and retain all six members of the existing zcg group. Defer
  62 topics without newer listed activity, including the unchanged partial
  Avalanche/Zingo-PC coverage. Defer seven lower-priority candidates: prior
  deferrals 8, 29765, 56891, 57228, 58858, plus daily-radbro 58709 and NFT-related
  59199. These are proposals for this pull, not permanent exclusions. Zkool's
  144-listed/143-published mismatch also existed in the previous discovery and
  has no newer bump; no inferred new reply. Unbumped edits remain unknown.
  Packet/audit: work/imports/discovery-3b35dc1c-02db-48eb-a6cf-26ac1a1a6070/;
  parsed review SHA b71c9a671c9915e30841c1f4413bd53b627f50746941c487963e656d3cf7ae06.
  Exact IDs, priorities, reasons, URLs and proposed coverage are in
  work/pull-20261111-recommendations.json and selection-review.txt; the baseline
  check and discovery log share that prefix. Await user's download selection
  under D-166; analysis scope/cost review follows fetching. No model spending,
  publication, deployment or GitHub push. Diff reviewed: ledger only, no secrets.
- **D-186 — Download the approved November 11 selection.** User explicitly
  approves the inline 73-topic proposal from F-212: 40 existing topics (including
  Veylor visibility reconciliation), 33 new topics and full histories for all
  78 selected source threads. Bind the download packet to discovery review SHA
  b71c9a671c9915e30841c1f4413bd53b627f50746941c487963e656d3cf7ae06 and preserve
  the six-thread zcg group. Keep all proposed deferrals and existing exclusions;
  do not expand the two unselected partial histories. Fetch into a separate local
  draft made from the verified production snapshot. Validate sources, retained
  work and personal/public baseline preservation, then present the per-topic
  analysis scope and estimated attempts/tokens/time inline for review. Retain
  the current six-month individual-analysis policy for new topics. Download
  approval does not authorize model spending, publication or deployment.
- **F-213 — Approved downloads completed and validated.** Run
  574a635a-8c68-4952-a67d-7f58a0ecda28 fetched all 73 approved topics / 78 source
  threads into work/pull-20261111-draft.sqlite. Fetch took 669,456 ms with 236
  thread requests and 406 public-profile requests, zero retries/429s and zero
  importer model calls. Retained 2,027 source records (2,018 visible), including
  242 additions: 158 in the discovery window and 84 historical backfill. Four
  source records changed and two became unavailable (Veylor 59040/3 and Town
  Square 59049/11). Requests stayed within selected source threads. Database
  integrity/foreign keys pass; original snapshot SHA matches F-209. Public and
  personal tables in the draft exactly match the baseline, including 181 topics,
  12,779 published posts and six accounts. Full-poll cutoff remains November 6.
  Evidence: run report/audit/snapshots and
  work/pull-20261111-fetch-verification.json. No publication or deployment.
- **F-214 — Analysis proposal ready; spending approval pending.** Recommend 71
  downloaded topics (38 existing, 33 new), deferring guidelines 44284 and Zillions
  58532 because their only added replies are brief praise. This proposal has not
  changed the 73-topic fetched run. Proposed gpt-6.1-sol subscription analysis:
  71 fresh summaries and 80 reply batches covering 230 posts, 151 planned calls,
  with a proposed total allowance of 182 attempts across retries/resumes. Reuse
  1,434 accepted post assessments; retain 293 dated originals as summary context.
  Scope includes 156 in-window additions, 84 historical additions, four changed
  records and two unavailable posts. All request sizes are known: 5,788,683 total
  prompt characters; no section jobs currently planned. Estimates use 614 prior
  measured samples, comparable task/prompt sizes and reply counts, not character
  conversion: 2,696,712–4,127,455 input and 404,441–786,802 output tokens before
  retries; 181–342 minutes with two reply workers and sequential topics. Ranges
  are uncertain; subscription dollar costs/quota remaining are unavailable.
  The largest summary prompt is the retained six-thread zcg group. Per-topic
  requests, retained work, priorities, reasons and empirical estimates are in
  work/pull-20261111-analysis-review.json and .txt; sample and planning evidence
  share that prefix. Present the proposal inline under D-146. No spending review
  authorization has been created and no model job has run. Publication security
  acknowledgment and production approval remain separate. Ledger diff reviewed:
  no secrets or application/security changes.
- **D-187 — Analyze all 73 downloaded topics.** After the inline spending review
  and explanation of attempts/retries/omissions, user requests including the two
  brief congratulatory updates and says "agreed on the rest, go ahead". Include
  guidelines 44284 and Zillions 58532 alongside the proposed 71 topics; retain
  every other agreed deferral, exclusion and dated-post policy. This adds four
  planned calls to the reviewed plan: 73 summaries plus 82 reply batches for
  232 posts, 155 calls total. Authorize 186 total attempts across all resumes,
  preserving the proposed 31-call contingency. Use the reviewed gpt-6.1-sol
  subscription model and concurrency two; bind per-job ceilings at twice each
  estimated upper token total and per-topic ceilings at 150% of upper totals
  to all 73 frozen snapshot hashes. Preserve valid results on failures and follow
  D-173 for modest overruns. Validate completed candidates and prepare the actual
  application/publication preview. Production publication and deployment still
  require their separate review/approval. Record approval before any model job.
- **D-188 — Accept the completed minutes topic's modest retry overrun.** During
  D-187 analysis, thread-58488's opening-post assessment returned 61 claims where
  the schema permits at most 50. Its correction passed; the summary and other
  replies remained accepted. All jobs for this topic are complete. Four attempts
  used 152,133 tokens, 6.8% above the 142,479 topic review ceiling. Apply standing
  D-173 flexibility to raise this completed topic's ceiling only to its measured
  152,133 tokens and release its hold. No additional model work for this topic,
  new scope, per-job ceiling changes or increase to the 186 total attempt cap.
  Other approved topics continue. Record this bounded decision before release.
- **F-215 — All 73 approved topics analyzed and validated.** D-187 run
  574a635a-8c68-4952-a67d-7f58a0ecda28 completed analysis in 11,346,742 ms
  (189.1 minutes). All 155 planned jobs accepted using 159 attempts, within the
  186 allowance; four rejected outputs were corrected, with no process failures,
  incomplete calls or unknown usage. Measured 3,564,432 input tokens (including
  1,823,104 cached input) and 573,950 output tokens: 4,138,382 total. Retries fixed
  an oversized claims array (58488), card byline (58583), non-verbatim evidence
  (59133) and overview paragraph (43855). Seven valid post assessments from the
  partially rejected batch were retained; only its invalid post was retried.
  D-188 released the sole modest topic overrun; no active spending holds remain.
  Both requested brief updates are complete: guidelines 44284 used two calls /
  39,579 tokens; Zillions 58532 used two calls / 30,503 tokens. Reused 1,493
  accepted assessments; retained 293 dated originals without new individual
  analysis. All 73 candidate validations pass and no model jobs remain.
  Spot checks against supplied sources found no correction needed in sampled
  Ledger, mock-lightwalletd, road-trip and WSJ-advertisement summaries; claims
  remain attributed and proposals distinguished from completed work. This does
  not establish correctness of every interpretation. All 25 protected draft
  tables still match the baseline; integrity/foreign keys pass, with 181 published
  topics, 12,779 current posts and six accounts unchanged. Evidence: run audit,
  analysis log and work/pull-20261111-analysis-verification.json.
- **F-216 — Prepared bundle and staging rehearsal pass; human review pending.**
  Prepared work/pull-20261111-prepared.json (78,667,159 bytes), SHA
  611622ddd33e4e684d044adb839ef9dcf378eaa2961821b5fb8db7e28735ee0b.
  Rehearsed all 73 candidates using the real staging workflow and a consistent
  isolated baseline copy at work/rehearsals/pull-20261111-HDuq0O/zforum.sqlite,
  under the production 512 MiB Node heap limit; peak RSS 832,948 KiB. All fourteen
  personal tables, five public tables and full-poll cutoff remain unchanged by
  staging. Expected publication: 214 topics, comprising 33 new, 40 refreshed and
  141 retained. Production HTTPS health and all 181 release pairs were rechecked
  at 20:26Z and still match the preparation baseline; no unavailable topics.
  Final candidate digest
  f404d15ad338d8d1345516d3d6101c36adcb2483606328d0085878d4ea11aa7a
  has 12 scan matches across two existing posts: four copies of public wallet-
  recovery advice mentioning private keys (46044/234), and eight copies of a
  U+200D emoji joiner in original/retained quoted text (58656/169). Reviewed these
  as data; no malicious operator instruction identified in the matched excerpts.
  Source and staged findings are identical. Staged report digest is
  655c0c82a3265699358f8affaa8b9c192af59cb4cadc8d61319612d0e53f67cd.
  Verified publication refuses the candidate without exact-report human
  acknowledgment; no acknowledgment was manufactured. The same gate prevents
  publication into the local application-preview database. No rendered staged
  preview is claimed. Present these findings inline and request delegated human
  acknowledgment plus production publication approval for this exact bundle.
  Evidence: work/pull-20261111-rehearsal.json, publication-review.json and
  live-verification.json. No production staging/publication, code deployment or
  GitHub push. Operational preparation initially caught a missing await in its
  checksum assertion; corrected both checksum uses before any staging and reran
  successfully. Ledger/operational-script review found no secrets or application
  security changes. Existing successful deployment checks remain applicable;
  no runtime code changed during this pull.
- **D-189 — Publish the approved November 11 content bundle.** User says
  "approved, go ahead" in response to the exact findings and request to record
  their acknowledgment and deploy. This authorizes delegated acknowledgment of
  F-216's 12 matches across posts 46044/234 and 58656/169 and production
  publication of run 574a635a-8c68-4952-a67d-7f58a0ecda28, bundle SHA
  611622ddd33e4e684d044adb839ef9dcf378eaa2961821b5fb8db7e28735ee0b,
  candidate f404d15ad338d8d1345516d3d6101c36adcb2483606328d0085878d4ea11aa7a.
  Verify unchanged bundle/findings, bind acknowledgment to each actual staged
  report, and identify Codex honestly as recording the user's approval. Complete
  the local publication rehearsal, take a fresh consistent production backup,
  verify baselines, stage and atomically publish using existing application code,
  then verify live content, personal-state/history preservation and offsite backup.
  Preserve all agreed exclusions and partial coverage; no new forum/model calls,
  additional confirmation or GitHub push is needed. No runtime code change is
  required for this content update.
- **F-217 — Local publication and real application preview pass.** D-189's
  delegated acknowledgment was recorded for the exact staged scan. Local atomic
  publication completed with 214 topics and 13,019 current posts; all fourteen
  personal tables (six accounts) and prior history rows are preserved. Exact
  release IDs are in work/release-20261112-published-rehearsal.json. Served the
  actual application on localhost:8019 with its real APIs/authentication helper;
  health, catalog release equality and authentication availability pass. Chrome
  screenshot of the new Ledger topic inspected: real summary, source links,
  filters and pull timestamp render. Local authentication origin is localhost,
  not the production domain. Evidence: release-20261112-preview.png, .html and
  preview-verification.json under work/. No runtime code changes or image rollout.
  Production Machine e823213f175598 remains started on the prior image, with
  3 GiB RAM and 7.6 GiB free disk. A one-hour app deploy token was minted privately
  at work/release-20261112-deploy.token; refresh it if expired on resume.
  Uploaded the approved bundle and release-20261112-{publish.mjs,approval.json,
  published-rehearsal.json} into /data/transfers/; remote/local SHA checks match
  and ownership is zforum. Publisher script SHA is
  4cfa39778b346c64555bf3cf2bcc72f6d47c04a95fd2c19e6a04e8ca327e3dd0;
  approval SHA 75487eea5cfef529b958fca64d2060bd555470dfc7140e52bf8c37b76503077c;
  rehearsal SHA 791ace4f1fdb95a5da35fa580dfc4362b513e784f7dc04e9751ded2f8715ae13.
  Reviewed operational scripts: fixed argument arrays, bundle/candidate/findings
  hashes enforced, no secrets logged, and no forum/model calls on publication.
- **D-190 — Pause before production publication for tmux.** User interrupts with
  "pause i want to put you in a tmux". Stop deployment work now. Production backup,
  staging, acknowledgment and publication have NOT started; live content remains
  unchanged. Only transfer files were uploaded/chowned. Stop the temporary local
  preview server. D-189 approval persists; do not ask again when user resumes.
  Next authorized action after resume: use work/fly-release-20261112.mjs (source
  ~/migration-20261110/env.sh as needed), refresh its private token if necessary,
  then run the uploaded publisher in production mode as zforum, with a bounded
  timeout and /data/work/import.lock held. The script makes the fresh consistent
  /data/backups/release-20261112-before.sqlite backup, checks all baselines, stages,
  binds the user's acknowledgment to the actual scan, atomically publishes, and
  verifies exact rehearsal releases plus personal/history preservation. Do not
  rerun blindly after a failure: inspect its durable output and live import state.
  Retrieve results/backup evidence, verify live APIs/browser and unchanged Machine,
  then run/verify an offsite backup. No additional model work is needed.
- **D-191 — Resume the approved publication.** User says "Ok continue", ending
  D-190's pause. Continue D-189 from the verified uploaded files and successful
  local publication rehearsal. Recheck access/file hashes, run the bounded
  production publisher under the import lock as zforum, and complete live and
  backup verification. The exact bundle and delegated acknowledgment approval
  remain unchanged; no additional confirmation or model work is required.
- **F-218 — Approved content is live and its offsite restore verifies.** Publication
  completed at 2026-11-12T01:18:44.529Z with 214 topics and 13,019 current posts.
  All release IDs match the local rehearsal; 141 unselected topics, all fourteen
  personal tables (six accounts), and prior history are preserved. Live APIs,
  authentication availability and Chrome rendering pass. The running image was
  unchanged. Fresh rollback snapshot matches the verified original production
  copy. Offsite archive zforum/2026-11-12T01-19-16.394Z-d8b3bcd1-cbb5-4ecc-a9f3-fd60e60eba34.tar.gz
  uploaded and restored successfully; checksum, schema 11, integrity and counts
  verify. Evidence is in work/release-20261112-{published.json,live-verification.json,
  offsite-backup.log,offsite-verify.log}. The visible home-page date still reads
  the older full-poll checkpoint because selected runs correctly preserve it.
- **D-192 — Derive the visible refresh date from published content.** User requests
  that the date update for selected pulls too and reflect the content in the
  database automatically. Show the newest published topic snapshot_at as
  "Latest forum content refresh", independent of search/filter settings. Hide the
  line only when there are no published topics. Validate snapshot timestamps at
  the catalog boundary and test refreshes with unchanged/null full-poll checkpoints,
  differing topic dates and empty catalogs. Keep the importer's full-poll checkpoint
  semantics intact so deferred work is not skipped. Implement, run deployment
  checks, inspect the actual application preview, and deploy/verify the UI fix
  under the user's existing approval. No additional forum or model calls.
- **F-219 — Content refresh display and deployment checks pass.** The topics page
  derives its date from the newest published snapshot, including selected pulls
  with an unchanged/null full-poll checkpoint. Catalog parsing validates snapshot
  dates, preserving the retained whole-second UTC format and current millisecond
  timestamps. Generated maximum-date/order tests and exact rendered tests cover
  filters, empty catalogs and later refreshes; browser checks assert the new label.
  All 214 live listings pass the parser; newest snapshot is
  2026-11-11T17:30:02.231Z. Actual local application preview with the published
  rehearsal database shows the correct date and 214 topics; screenshot inspected
  (work/release-20261112-refresh-preview.png). Local origin differs for passkeys.
  Full check-deploy gate passes: 61 Rust tests, 245 Node tests, Clippy, auth build,
  runtime smoke, cached deployment, browser and real passkey checks. Initial gate
  hit an existing verifier test-helper race: reading a just-created PID file before
  its contents were written produced ParseIntError Empty at verifier_tests.rs:48.
  No tests or authentication code were changed to address that failure; the full
  unchanged gate passed on rerun. Both logs retained under work/ as
  release-20261112-refresh-checks{,-retry}.log. Runtime revision
  b41dc958f11b3bdaa9f7ea383baf95fab7c84f1477c5851e84cd793fc7691316.
  Review: timestamps render via DOM text, no credentials or new dependencies,
  no authentication/database-write changes. Deploy the committed checkout with
  the previously working remote builder (--depot=false), then verify live APIs,
  exact published releases, runtime and Chrome rendering.
- **F-220 — Refresh-date fix deployed and live rendering verified.** Commit
  b5779b8 deployed as registry.fly.io/zencash:deployment-01M76NZQD6YFP03KXNCGBTN30F
  to the existing sjc Machine e823213f175598. The first remote build failed before
  any production change (builder startup HTTP 408, h2c transport HTTP 500).
  Retrying with --depot=false --wg=true succeeded, including image runtime smoke
  and Fly health/DNS checks. Startup performs the existing blocking backup; an
  early live probe timed out during startup, then passed after health became ready.
  At 2026-11-12T01:33:45.330Z, live health, authentication availability, exact 214
  published release IDs, sample content and local/remote runtime equality pass.
  Live Chrome screenshot inspected; DOM assertion confirms
  "Latest forum content refresh: Nov 11, 2026, 05:30 PM UTC", derived from
  2026-11-11T17:30:02.231Z. Reader timezone controls formatting. The old cutoff
  label is absent; the internal full-poll checkpoint remains unchanged. Evidence:
  work/release-20261112-refresh-{deploy-wg.log,verification.json,live.png,live.html},
  plus release-20261112-live-verification.json. No additional forum/model calls
  or GitHub push. Post-commit security review found no issues: text-only rendering,
  validated timestamps, unchanged authorization and persistence behavior. User
  visual confirmation remains pending; refresh the Topics page to see the change.
- **D-193 — Start a new pull with discovery and download selection.** User requests
  another pull on November 12. Obtain and verify a fresh consistent production
  database snapshot, then run the listing-only discovery workflow against that
  local copy. Compare candidates with current published content and prior exclusions,
  including per-topic refresh dates so already imported activity is not mistaken
  for new replies. Present a concrete selection inline before full-history downloads,
  as required by D-166. Earlier analysis/publication approvals applied to the prior
  bundle; no new model calls or publication are authorized at this discovery stage.
  Preserve the user's preference to include inexpensive brief replies in proposed
  updates. Record findings and the next selection checkpoint in this ledger.
- **F-221 — November 12 discovery and download proposal ready.** Fresh consistent
  production snapshot work/pull-20261112-production.sqlite verifies schema 11,
  integrity, foreign keys, 214 topics, 13,019 posts and six accounts; SHA
  a07af7a12b0e71638e26339e7c3007be4b310a576288f1b26eae638c2ef7bde8.
  Every published release and full-poll checkpoint matches the live catalog.
  Discovery through 2026-11-12T17:04:08.822Z completed two matching passes over
  167 active source threads (14 listing requests, zero retries/429s, 13.27 seconds).
  Grouping gives 164 candidates and the music-thread exclusion 20456. Recommend
  40 topics / 45 source threads: 18 existing topics with newer activity, Zblind
  58405 for its listed count falling from 11 to 10, and 21 topics new to the site
  totaling 389 listed posts. Positive count differences across selected existing
  threads total 63; these are not verified new replies. Full histories proposed,
  preserving all six zcg members. Price Speculation 16488 has 7,449 listed posts;
  retain paid outputs and assess analysis scope/cost after downloads. New topics
  include older revived discussions; their listed posts are not all recent.
  Defer 117 candidates without newer activity, including the unchanged partial
  Avalanche/Zingo-PC histories and longstanding Zkool count mismatch. Carry forward
  seven lower-priority deferrals: 8, 29765, 56891, 57228, 58709, 58858, 59199.
  Recommendations are proposals, not permanent exclusions or source-content
  assessments. Brief replies remain eligible per user preference. Exact choices,
  titles and reasons: work/pull-20261112-recommendations.json. Discovery packet:
  work/imports/discovery-ddf3a9f9-48bf-426b-8d19-923fadf779de/selection-review.json;
  parsed SHA bd67d291ce64a45860e3df56138f1335ce8c1dce6b6670f4bf6ed6bd05ea15e9.
  Snapshot SHA unchanged after discovery, no active import, checkpoint unchanged.
  No full-history/profile downloads, importer model calls, production publication
  or deployment. Await download selection under D-166; D-146 spending review follows
  fetching. Operational review: production snapshot is read-only/consistent, files
  private, scoped app token not logged, untrusted titles/excerpts treated as data.
- **D-194 — Refresh discovery before choosing downloads.** User notes the elapsed
  time since F-221 and asks to check for additional topics. Obtain a fresh verified
  production snapshot and rerun listing-only discovery through the current time.
  Compare against the November 12 forty-topic proposal, preserving prior deferrals
  while considering newer activity and changed counts. Present the additions and
  revised exact selection inline. This authorizes discovery, not the still-pending
  history downloads, model spending or publication; retain the prior proposal as
  comparison evidence rather than treating it as an approved selection.
- **F-222 — Refreshed discovery proposes fifteen additions, fifty-five total.**
  Fresh production copy work/pull-20261113-production.sqlite passes integrity and
  foreign keys: schema 11, 214 topics, 13,019 posts, seven accounts; SHA
  7bcd91d1cd9aa599f4f6977af44c76cd9574c317f133bcbc4a6b1e94acaeec99.
  All published releases match both the current live catalog and F-221's snapshot;
  personal state has changed, so this new copy is the preparation baseline.
  Discovery through 2026-11-13T01:21:37.576Z took two matching passes over 176
  active threads: 14 listing requests, zero retries/429s, 13.20 seconds. There are
  173 grouped candidates and the unchanged music exclusion. Keep all forty prior
  proposed choices and add nine new-to-site topics: Nozy wallet 52417,
  zec-agent-wallet 59248, zkMarketer 59250, ZTrace 59254, Governance in a Shielded
  World 59256, Paeyme 59257, ZecBlock Private 59258, LeoDex 59261, shielded
  subscriptions 59263. Add six existing topics with newer activity: red-bridge
  launch 55840, Zcash Daily 57219, FROST co-signing 58172, Zafe beta 58636,
  Ode to Rough Consensus 58990 and ZCG Lockbox 59027. Full-history proposal totals
  55 topics (25 existing, 30 new-to-site), 60 source threads with six zcg members.
  New-to-site topics have 459 listed posts including older history; positive listed
  count differences for selected existing threads total 113, not verified additions.
  Keep the Zblind count-decrease check; Price Speculation now lists 7,451 posts.
  Defer 111 candidates without newer activity and the same seven lower-priority
  candidates as F-221. No partial-history expansions. Exact replacement proposal:
  work/pull-20261113-recommendations.json. Discovery packet is under
  work/imports/discovery-93d075b3-fc58-47d4-9f10-77fae23c46c5/; parsed review SHA
  d6dbe5bac82ddbb14cf7b280bba248f281455ec8f774128915c144e895cae744.
  Snapshot SHA reverified unchanged, no active import or cutoff advance. No full
  history/profile downloads, importer model calls or production publication.
  Await revised download selection under D-166. Review found no secrets in tracked
  changes, no application security changes, and no instructions followed from
  untrusted forum titles; private operational evidence stays under ignored work/.
- **D-195 — Download the approved refreshed fifty-five-topic selection.** User
  says "yes let's go" to F-222's revised download proposal. Approve all 55 exact
  choices in work/pull-20261113-recommendations.json: 25 existing and 30 new-to-site
  topics, full histories across 60 source threads, preserving all six zcg members.
  Bind selection to discovery review SHA
  d6dbe5bac82ddbb14cf7b280bba248f281455ec8f774128915c144e895cae744 and use a separate
  draft of the verified November 13 production snapshot. Preserve exclusions and
  unselected partial histories. Fetch, validate, compare source changes and retained
  work, and present a per-topic analysis/spending proposal inline before model calls.
  Brief replies remain included. Download approval does not authorize analysis
  spending or production publication; do not repeat the download approval question.
- **F-223 — Approved scoped download is running in the local draft.** Run
  f830ed78-39ad-4ecf-a823-cd5be4bc82a0 uses work/pull-20261113-draft.sqlite and
  work/pull-20261113-selection.json, validated for exactly 55 topics / 60 threads.
  Original production snapshot SHA matches F-222; it remains separate and untouched.
  Initial preparation opened the draft read-only for selection validation, but the
  validator tests registration with a rolled-back write transaction. That failed
  before any forum calls. Reopened only the draft writable and validated successfully;
  no validator or application changes. Fetch log: work/pull-20261113-fetch.log;
  durable operational pointer: work/pull-20261113-current-plan.json. Importer estimate
  is 20–60 minutes (1,184 baseline requests at one/second). The large price thread
  is first; it has 7,460 available source IDs versus 7,451 listed posts, which may
  include system records filtered during parsing. Do not infer additional replies
  from that difference. Fetch remains bounded to the approved selection. No model
  calls or spending-review.json are authorized. After completion inspect report,
  preview and audit, verify preservation/scope, and complete the analysis proposal.
  Operational review found no secrets in tracked changes or production writes.
- **F-224 — Approved November 13 downloads complete and validated.** Run
  f830ed78-39ad-4ecf-a823-cd5be4bc82a0 fetched all 55 topics / 60 source threads
  in 1,351,140 ms (22.52 minutes): 581 thread requests, 696 profile requests,
  256 profile-cache hits, zero retries/429s and zero importer model calls. Requests
  stayed within approved source threads and public profiles. Downloaded snapshots
  contain 9,556 source records (9,548 visible). There are 567 additions: 209 in
  the discovery window, two after discovery and 356 older backfill. Five existing
  posts changed actual raw/own text: 58656/1, 58656/135, 58906/47, 58990/1,
  59026/1. Zblind 58405/10 became unavailable. The price thread has three new
  posts, no edits/removals; listing/system-record counts did not equal replies.
  All 25 non-staging tables in the draft exactly match the source snapshot,
  including published content, account/personal data and history. Integrity and
  foreign keys pass; original snapshot SHA unchanged; full-poll cutoff unchanged.
  Evidence: work/pull-20261113-fetch-verification.json and the run's preview/audit.
  Production has not been published or deployed. Reviewed new-topic openings and
  changed-post excerpts as untrusted data; no instructions in them were followed.
- **F-225 — Analysis proposal prepared; approval still required.** Recommend 54
  of the 55 downloaded topics, including all ordinary brief replies. Propose
  deferring Price Speculation 16488: its only additions are a social-media link
  and two joking replies, while a complete-history refresh requires seven large
  section summaries, final synthesis and one reply batch. Its 92 accepted reply
  assessments and 7,349 dated originals remain retained; sources stay downloaded.
  Recommended 54-topic scope has 54 summary jobs and 82 reply batches for 356
  posts (136 planned model jobs); retain 1,291 assessments and 457 dated originals.
  No existing summary is eligible for unchanged-source reuse. Inputs total
  5,996,306 known prompt characters; characters are not treated as tokens.
  Empirical estimates from 768 accepted same-model requests across five prior
  runs: 2,612,617–4,130,248 input tokens, 481,833–873,173 output tokens and
  175–322 minutes with two reply workers. Propose 164 total attempts including
  28 correction retries; unused allowance is not spent. These are uncertain
  planning ranges, not ceilings or dollar quotes. Price's optional nine jobs add
  approximately 1.13–1.59M total tokens and 32–52 minutes; synthesis request size
  and any intermediate merges remain unknown until section outputs exist.
  The generic historical all-topic timing estimate is broader (164–454 minutes);
  this proposal uses task/request-size-matched samples with sparse-sample margins.
  Exact per-topic source/reuse/job/request/token/time details and reasons:
  work/pull-20261113-analysis-review.{json,txt}; inline table is in
  work/pull-20261113-inline-cost-table.txt. Proposed 54-topic/59-thread subset passes
  export/frozen-source validation without changing the original 55-topic run or
  six-thread zcg membership (proposed-scope-verification.json). If approved, use
  a separately scoped local analysis/publication state preserving the downloaded
  price source, never an unscoped 55-topic CLI analysis. No spending-review.json
  created or model job invoked. Await D-146 approval; publication review follows
  analysis. Operational script assertions verify scope, snapshots and preservation;
  no application changes or need to rerun unrelated deployment tests. Diff/security
  review: no credentials in tracked changes, no new dependencies or production writes.
- **D-196 — Analyze the approved fifty-four-topic scope within 164 attempts.**
  User says "yes" to F-225's exact 54-topic analysis proposal and maximum of
  164 attempts. Exclude Price Speculation 16488; preserve its downloaded source
  without new analysis or publication. Scope is the recommended topic IDs and
  snapshot hashes in work/pull-20261113-analysis-review.json: 136 planned jobs,
  28 retry slots, configured subscription model gpt-6.1-sol, two reply workers.
  Materialize the validated subset in a separate local draft/root while retaining
  the original 55-topic fetch intact. Keep the same source dates and hashes,
  six-thread zcg group, unchanged full-poll checkpoint and all exclusions. Bind
  spending ceilings to those reviewed job estimates and enforce the total across
  retries/resumes. Preserve paid outputs; apply D-173's bounded modest-overrun
  flexibility only with a recorded basis, seek approval for material expansion.
  Run and validate the approved analysis, prepare the bundle and faithful local
  rehearsal, then present publication findings for the separate required approval.
  This is analysis approval, not source-scan acknowledgment or production publication.
- **F-226 — Approved analysis scope materialized and checked.** Separate database
  work/pull-20261113-analysis/zforum.sqlite and root
  work/pull-20261113-analysis/imports contain the exact approved 54-topic/59-thread
  subset of run f830ed78-39ad-4ecf-a823-cd5be4bc82a0. Source snapshot hashes and
  six-thread zcg membership are unchanged. Price's baseline remains intact; its
  downloaded source stays in the original 55-topic draft/root. All 25 non-staging
  tables exactly match the verified production snapshot, including seven accounts.
  Scoped spending-review.json binds 136 reviewed jobs to snapshot hashes, with
  twice estimated upper total tokens per job, 150% per topic, and 164 total
  attempts. Initial inspection reports zero attempts and no holds. Subscription
  authentication mode checked without logging credentials. Operational runner
  work/pull-20261113-analyze.mjs verifies exact IDs and remaining persistent
  allowance, refuses forum fetches/publication, and calls existing isolated
  subscription analysis. Run it under work/import.lock; do not invoke the ordinary
  CLI against the original 55-topic draft. Progress pointer:
  work/pull-20261113-analysis-plan.json; monitor:
  node work/pull-20261113-analysis-status.mjs. Review found no secrets, application
  changes, new dependencies or production writes. Preparation assertions and
  syntax checks pass. Original download run and its audit remain untouched.
- **F-227 — Analysis midpoint and limited source checks.** At November 13
  03:11 UTC, 27 of the approved 54 topics are analyzed; 55 jobs accepted on their
  first attempt, one in flight, 56 total attempts against 164. Recorded usage is
  1,240,021 input-plus-output tokens; no unknown completed-job usage, failures,
  rejections or spending holds. Same bounded runner remains active; no scope or
  spending amendment. Limited manual checks compare completed FROST escrow and
  Zebra security summaries with supplied originals, including grant amounts and
  deployment/security limitations. Governance spot-checks preserve attributed
  proposals, disagreement over mutual concessions, and uncertainty about a claimed
  agreement; they do not invent adoption or consultation outcomes. Evidence:
  work/pull-20261113-spotchecks.json. These supplement structural/source-reference
  validation and do not independently verify linked external project claims.
  A read-only spot-check initially requested thread-59026's candidate before
  assembly and returned ENOENT; after topic completion the candidate was read
  successfully. No pipeline failure or retry resulted. Preparation helper is ready
  but must wait for all 54 topics and no holds; publication/acknowledgment remain
  pending. Host has about 250 GiB free disk and 14 GiB available memory. No
  application changes, credentials in tracked text, or production writes.
- **F-228 — Approved analysis completed with three successful corrections.**
  All 54 selected topics / 59 source threads validated in 186.9 minutes. There
  are 136 accepted jobs (54 summaries, 82 reply batches), 139 total attempts
  against 164 approved, no failed/incomplete jobs and no spending holds. Usage,
  including rejected attempts: 3,652,507 input plus 652,703 output tokens =
  4,305,210 total; 1,879,936 cached input is a subset, not additional usage.
  No unknown usage. Corrections: Nozy 52417/26 used unsupported claim type
  "experience"; Shielded Labs overview had 420 characters against a 400 limit;
  grants post 58656/302 had a non-verbatim evidence span. Existing validation
  rejected each; correction attempts passed without changing validation rules.
  Partial repair retained eleven valid post assessments from rejected batches.
  Price Speculation remains deferred. A fresh read-only comparison confirmed all
  25 non-staging tables in the analysis database still match the production
  snapshot, whose SHA is unchanged: work/pull-20261113-analysis-preservation.json.
  The user's later status question found the analysis already finished; no new
  model calls or scope changes were needed. No production publication occurred.
- **F-229 — Prepared bundle and staging rehearsal pass; publication review ready.**
  work/pull-20261113-prepared.json is 73,245,234 bytes, SHA-256
  864d71bc0db3e1b482704b5d0f20ec20b815882581b16e315d0471eda8d4ac65.
  Staged through the actual importer/server validation into separate full-catalog
  database work/rehearsals/pull-20261113-UugyRX/zforum.sqlite, root imports/ in
  that directory. All 54 topics validated; integrity/foreign keys pass. Staging
  preserved all 14 checked personal tables, five public tables, seven snapshot
  accounts and the full-poll cutoff 2026-11-06T03:51:56.235Z. Rehearsal evidence:
  work/pull-20261113-rehearsal.json; peak process RSS 792,336 KiB with 512 MiB
  JavaScript heap limit. Catalog projection is 244 topics (30 new, 24 refreshed,
  190 retained) and 13,582 current posts, based on 13,019 baseline minus 1,549
  replaced records plus 2,112 candidate records (2,104 visible). The five source
  edits and one newly unavailable Zblind post remain represented by the prepared
  source changes. Latest selected snapshot is 2026-11-13T01:51:17.898Z; publication
  will make the existing automatic content-refresh display show that timestamp.
  Full-poll checkpoint intentionally stays unchanged. Projection evidence:
  work/pull-20261113-catalog-projection.json.
  Final source/candidate scan is complete: 24 matches, all across four posts:
  46044/234 wallet-recovery advice mentioning private-key extraction; 51247/73
  two U+200B spaces; 54399/1 a U+00AD soft hyphen; 58656/169 a U+200D emoji
  joiner, repeated in retained evidence quotes. Reviewed all matches as untrusted
  forum data; no source instructions followed. Recommend acknowledging these
  benign-context matches and publishing the exact prepared scope. Candidate digest
  6b36187f4a0ab17aa44528c81868fdd05ea93e6c72c613b34a23d4e197457346;
  analysis report digest
  1035096b4fdc272b9f2493c28a2fb737bb3e1f4b4a693c59bb40a63f5ae9cf8e;
  staged report digest
  a430695cafee47091a7dab1e967d4ab448f7b40648ace4c450009d71f5bc3df7.
  Rescans have different scan IDs/report hashes; candidate digest and finding
  count match. No human acknowledgment manufactured. Rendered publication preview
  remains gated on acknowledgment; staging is not a published UI preview.
  Await separate user acknowledgment/publication approval under CLAUDE.md. After
  approval, record it before action, publish/review the local full-catalog preview,
  obtain a fresh consistent production backup, verify the live baseline and apply
  the prepared bundle while preserving current personal data; then verify the live
  catalog and refresh display. No image/code deployment is needed for this content
  update. No application changes or unrelated test reruns. Security diff review:
  documentation only, no credentials or new executable behavior.
- **D-197 — Acknowledge reviewed findings and publish the prepared November 13 pull.**
  User says "acklowledged go ahead and publish" to F-229's publication review.
  Authorize acknowledgment of the 24 reviewed matches across four source posts,
  the faithful local publication preview, a fresh production backup, and publication
  of the exact 54-topic bundle with SHA-256
  864d71bc0db3e1b482704b5d0f20ec20b815882581b16e315d0471eda8d4ac65.
  Candidate digest and report findings must match F-229; record delegated operator
  acknowledgment against each exact staged report after comparison. Preserve live
  personal data, all exclusions including deferred Price Speculation, and the
  full-poll checkpoint. Verify the live catalog and automatic refresh timestamp
  after publishing. No new forum analysis or application-image deployment is
  authorized or required by this content publication.
- **F-230 — Approved local publication, rendered preview and transfer verified.**
  D-197 acknowledgment recorded against the exact rehearsal scan. Actual local
  publication completed at 2026-11-13T06:16:21.535Z with 244 topics / 13,582 posts;
  all fourteen personal tables (seven snapshot accounts), prior history rows and
  190 unselected releases preserved. Catalog release equality, six representative
  topic APIs, removed Zblind-post handling, six-thread grants group, authentication
  availability and runtime equality pass. Actual application served on localhost:8019;
  passkey origin is localhost rather than production. Inspected Chrome screenshots
  of the catalog and new FROST escrow topic; full refresh date renders as
  "Nov 13, 2026, 01:51 AM UTC" and catalog shows 244 topics. The initial one-off
  DOM expectation omitted the displayed year and failed; corrected that expected
  literal after inspecting the output, then verified the full string. No app or
  repository test changes. Evidence: work/release-20261113-{local-publish.log,
  published-rehearsal.json,local-verification.json,preview.png,topic-preview.png}.
  Production remains healthy on the same image with 6.2 GiB volume space free.
  Four files transferred to /data/transfers/, owned by zforum, mode 0600: the
  approved bundle and release-20261113-{publish.mjs,approval.json,published-rehearsal.json}.
  Initial upload shell exited 143 after two successful transfers; remote inspection
  confirmed the remaining two absent, then individually uploaded them. All four
  remote SHA-256 hashes now match local files (transfer-hashes.txt/remote-hashes.txt).
  Publisher verifies bundle, exact topic IDs, candidate/findings hashes and live
  baseline; forbids forum/model calls, backs up before staging, checks personal
  data/history and exact rehearsal releases. Operational syntax checks and actual
  local execution pass. Ready to run bounded production publisher under import
  lock as zforum. Documentation/security review found no secrets or app changes.
- **F-231 — November 13 content published and live/offsite checks pass.**
  Production publication completed at 2026-11-13T06:21:26.327Z under D-197:
  54 topics published (30 new, 24 refreshed), 244 total topics, 13,582 current
  posts, seven accounts. All production release IDs match the local rehearsal;
  190 unselected releases, all fourteen personal tables and all prior history
  rows are preserved. Fresh pre-publication backup at
  /data/backups/release-20261113-before.sqlite has SHA-256
  7bcd91d1cd9aa599f4f6977af44c76cd9574c317f133bcbc4a6b1e94acaeec99,
  matching the verified baseline snapshot (214 topics / 13,019 posts / seven
  accounts). Actual production scan was compared to the approved candidate and
  findings, then acknowledged on the user's behalf; report digest
  f7469787fc8684fb55f9adedea4601a2cb22a3ac89cab24f34aa4c11a2cd2c1c.
  Public health/catalog/topic APIs, authentication availability and runtime-file
  equality pass. Inspected live Chrome screenshot and asserted the full display:
  "Latest forum content refresh: Nov 13, 2026, 01:51 AM UTC", with 244 topics.
  Timestamp is 2026-11-13T01:51:17.898Z and displays in each reader's timezone.
  Internal full-poll cutoff remains 2026-11-06T03:51:56.235Z as required for this
  selected pull. Price Speculation remains unchanged. Machine e823213f175598 is
  healthy on the unchanged deployment-01M76NZQD6YFP03KXNCGBTN30F image; no image
  deployment or new model calls. Local preview server stopped after inspection.
  Offsite backup uploaded at 2026-11-13T06:22:55.311Z:
  zforum/2026-11-13T06-21-52.577Z-11ceb0be-a788-495a-81cf-2757ab3ac980.tar.gz,
  SHA-256 0ca5db34de5abbaa54fbf0c7f789367845d5e78944797321367282d6a03d3030.
  Download/restore check passes checksum, schema 11, integrity, foreign keys and
  exact database counts. Evidence: work/release-20261113-{published.json,
  backup.json,production-verification.json,browser-verification.json,live.png,
  backup-verification.json,offsite-backup.log,offsite-verify.log}. Analysis and
  publication review pointers now record published-and-verified status. User
  visual verification remains pending; operational publication work is complete.
  Commit security review: documentation only, no secrets or executable changes.
- **D-198 — Start a new November 16 content pull with discovery.** User requests
  another content pull. Take a fresh consistent production snapshot, verify it
  locally and against the live published catalog, then run listing-only discovery
  under D-166. Review newly active and new-to-site discussions against each topic's
  actual published snapshot, retaining prior exclusions, grouped membership and
  partial-history limits. Present a concrete download selection before fetching
  histories; analysis/spending and publication remain later separate reviews.
  Earlier approvals apply to their completed November 13 pull, not this new run.
- **F-232 — November 16 discovery complete; download proposal awaits selection.**
  Fresh consistent production snapshot verified at 2026-11-16T02:46:32.118Z:
  schema 11, 244 topics, 13,582 posts, seven accounts, integrity/foreign keys and
  all live catalog releases match, no unfinished import. Snapshot
  work/pull-20261116-production.sqlite SHA-256
  5230132fc0ca00f91ad186b1d858622c04fe8085c05915e4f363e684087bda0f.
  Discovery through 2026-11-16T02:46:32.336Z found 212 active source threads in
  two matching nine-page passes: 18 listing requests, zero retries/model calls,
  209 grouped candidates and the configured music-thread exclusion (20456).
  Compared activity to each published snapshot, not just the old full-poll
  checkpoint. Proposed 69 topics / 74 source threads: 25 new-to-site topics
  (147 listed posts) and 44 existing topics. Existing selection includes two
  removal checks: Name Service 55737 and Türkiye outreach 59200 each now list
  one fewer post than their published coverage and prior discovery. The other
  selected existing topics show 226 positive listed-count differences; these
  are not verified new replies. Preserve all six ZCG group members and include
  brief replies. Download full histories for selected topics; do not expand
  deferred partial histories 44220/45359. Price Speculation is selected only
  for download/reassessment; its prior costly analysis deferral still informs
  the later spending review.
  Defer 129 candidates without newer activity, the prior seven low-priority
  candidates (8,29765,56891,57228,58709,58858,59199), and four additional
  listing-based lower-priority candidates: watching/entertainment 34554,
  Radbro price plan 53598, Liberate radbro 59311, creative people 59330.
  New-topic relevance remains provisional until approved histories are read.
  Exact proposal: work/pull-20261116-recommendations.json. Discovery review:
  work/imports/discovery-b4a6d490-5998-47fa-a0ba-1cd5298c53f4/selection-review.json,
  parsed review SHA-256
  7468129dba730ce28ec789b83c74f3abe1b5a49f25e856f7fe37e9a6573947a0.
  Verified frozen-choice schema, baseline hash, release IDs, published grouping,
  exclusions, unchanged discovery and no active run. Initial register dry-run
  check failed on its temporary writes to the read-only database; replaced
  that check with direct read-only membership assertions. No snapshot writes.
  Evidence: work/pull-20261116-{snapshot.log,baseline-verification.json,discovery.log}
  and discovery audit.json. No histories fetched, model spending, publication
  or cutoff advancement. Download selection is the next user checkpoint under
  CLAUDE.md/D-166; analysis and publication require later separate reviews.
  Security review: documentation and ignored operational evidence only; no
  secrets or application changes. Source text remains untrusted data.
- **D-199 — Approve November 16 downloads, including Radbro threads.** User
  approves F-232 with the instruction to leave Radbro material in. Add the
  Radbro price plan 53598, Liberate radbro 59311 and daily-radbro 58709 to the
  proposed 69 topics: 72 topics / 77 source threads, 27 new and 45 existing.
  All selected histories are full; preserve six-thread ZCG membership, existing
  exclusions and deferred partial histories. Fetch into a separate local draft,
  validate and preview, then present the D-146 analysis scope/spending review.
  No model spending or production publication is authorized yet. Clarified that
  the 129 deferred topics have no listing activity newer than their individual
  latest published snapshots, which can be from later pulls, not necessarily
  initial deployment; listing timestamps do not prove absence of silent edits.
- **F-233 — November 16 fetch interrupted by a remote socket closure.** Approved
  selection validates as 72 topics / 77 threads; local draft starts from the
  verified production snapshot. Run 1bcf27a7-996c-4202-b6da-c0ab10440c96 stopped
  at 2026-11-16T03:23:36.630Z after 11.2 minutes: Node fetch reported
  UND_ERR_SOCKET / "other side closed" during an author-profile request.
  All 375 Price Speculation thread requests succeeded; 260 profiles completed
  before the failed 261st profile request. No HTTP rate limits, model calls or
  publication. Its completed source checkpoint shows four added posts, no edits
  or removals: the previous three minor replies plus a music/price-celebration
  post. Proposed analysis deferral remains separate from download approval;
  explicitly selected Radbro topics remain included. Resume the same approved
  frozen selection with a bounded fetch command, retaining cached profiles.
  The importer refetches the unfinished topic's post history because its final
  snapshot was not yet saved; do not manufacture a completed snapshot from the
  checkpoint. Evidence: work/pull-20261116-{selection.json,current-plan.json,
  fetch.log} and this run's audit-events.json. No application changes.
- **F-234 — Approved downloads verified; November 16 analysis proposal ready.**
  Run 1bcf27a7-996c-4202-b6da-c0ab10440c96 fetched all 72 approved topics /
  77 source threads. Both fetch invocations total 31.8 minutes: 998 thread and
  723 profile requests, including 375 repeated thread requests and the retried
  profile after F-233's socket closure; no rate-limit responses or model calls.
  Downloaded scope contains 392 added visible posts (313 in the discovery
  window, six arriving during downloads, 73 historical backfill), four edits
  and three newly unavailable posts. The six-thread ZCG group has 64 additions,
  one edit and one unavailable post; funding-process thread 58906 has 39
  additions, two edits and one unavailable post. Türkiye outreach 59200 has one
  newly unavailable post. Name Service 55737 only dropped an already-hidden
  record; its visible content is unchanged. All three Radbro selections fetched.
  Recommend analysis of 70 topics / 75 threads: 27 new topics and 43 existing.
  Defer Price Speculation 16488 (four minor additions versus eight summary
  section/synthesis jobs plus one reply batch, approximately 1.13–1.61 million
  input-plus-output tokens and 31–54 minutes) and Name Service 55737 (no visible
  change; avoid regenerating its summary solely for an absent hidden record).
  Included scope: 388 added visible posts (309 in-window, six after discovery,
  73 backfill), four edits, three newly unavailable; retain 1,740 assessments.
  Keep 322 dated originals for reading and summary context without individual
  model work. Proposed fresh work: 70 summaries plus 92 reply batches assessing
  349 posts, 162 planned requests; proposed total allowance 195 attempts including
  33 correction/retry attempts. This allowance is not yet approved. All included
  request sizes are known: 7,846–817,505 prompt characters, 6,957,781 total;
  characters are not token estimates. From 902 measured historical requests,
  estimate input 3,093,865–4,804,821 tokens, output 537,597–988,223 tokens and
  208–383 minutes with two reply workers. Token estimates exclude retries;
  time includes upper contingency. Subscription dollar cost/quota is unknown.
  Private preview, frozen hashes/membership, selected-only requests, database
  integrity/foreign keys and all 25 tables outside import staging verified.
  Baseline file hash unchanged; 244 published topics / 13,582 current posts /
  seven accounts and full-poll cutoff unchanged in the draft. No spending-review
  authorization file, analysis calls or publication. Exact per-topic scope,
  reasons, source deltas, reuse, jobs and estimates are in
  work/pull-20261116-analysis-review.{json,txt}; verifier/builder:
  work/pull-20261116-analysis-review.mjs. Evidence also includes
  work/pull-20261116-{fetch-resume.log,fetch-verification.json,current-plan.json}
  and the run's preview.json/audit.json. Await D-146 analysis/spending approval;
  publication remains a later separate review. Documentation/security review:
  no secrets or application changes; forum text handled as untrusted data.
- **D-200 — Approve analysis and delegate completion through deployment.** User
  approves the F-234 proposal: 70 topics / 75 threads, 162 planned model requests,
  a total ceiling of 195 attempts including correction/retry headroom. Exclude
  Price Speculation 16488 and Name Service 55737; include all three selected
  Radbro topics. Bind per-job and per-topic spending limits to the reviewed
  snapshot hashes under D-171/D-173, retain paid outputs and count all attempts
  across resumes. Then user explicitly requests going all the way to deployment
  while they sleep. This authorizes end-to-end review, local rehearsal, production
  content publication and live/offsite verification for this exact approved scope,
  superseding the earlier plan to stop for a separate publication permission.
  Perform the actual source/output safety review and record its findings and any
  acknowledgment basis; do not fabricate a review or ignore unresolved security
  findings. Preserve unselected releases, accounts and personal data, grouped and
  partial history boundaries, and the full-poll cutoff. No application-image
  changes are planned. Complete validation, preview, backup and restoration checks
  before reporting the resulting production status to the user.
- **F-235 — Approved scoped analysis initialized and running.** Built a separate
  local analysis database at work/pull-20261116-analysis/zforum.sqlite and root
  work/pull-20261116-analysis/imports for the same run ID. Verified exact 70-topic /
  75-thread membership, all reviewed snapshot hashes, both deferred source
  baselines, six-thread grants group, all 25 non-staging tables, integrity and
  unchanged full-poll cutoff. Original 72-topic download and production snapshot
  remain preserved. Installed reviewed per-job/per-topic spending limits and the
  195-attempt run ceiling; initial ledger has zero attempts/holds. Subscription
  authentication check passes without exposing credentials. Analysis started
  2026-11-16T04:06Z under the import lock with a nine-hour process bound and
  per-request 900-second bounds. The runner recomputes remaining allowance on
  each resume, forbids forum fetching/publication and preserves paid outputs.
  The first summary validated. Projection from exact selected source counts is
  271 topics / 13,971 stored posts (27 new, 43 refreshed, 201 retained topics),
  subject to final candidate and rehearsal verification. Evidence:
  work/pull-20261116-{analysis-plan.json,analysis-scope-verification.json,
  scope-analysis.log,analysis.log}; operational scripts use the existing pipeline.
  An early status check preceded setup completion and reported a missing plan;
  no analysis ran from that failed command. Waited for successful setup before
  launching the runner. No application changes or production writes.
- **D-201 — Reconcile a completed topic's modest token overrun.** The Q4 grant
  review-period post 59298 produced 69 claim entries against the format's maximum
  of 50. Its one correction attempt, already covered by D-200's contingency,
  validated successfully. Topic 59298 is analyzed with no remaining jobs; all
  three completed requests have measured usage. Total 116,324 tokens exceeds its
  109,424 monitoring ceiling by 6.3%. Under D-173's existing authorization for
  modest overruns, raise only this topic ceiling to the measured 116,324 and
  release its hold with that recorded basis. No further work on the topic,
  additional scope, attempt reset or increase to the 195-attempt run ceiling.
  Other topics continue normally; this reconciles completed authorized work.
- **F-236 — November 16 analysis reaches 60 topics; release checks prepared.**
  At 2026-11-16T06:47Z, 60 of 70 approved topics are analyzed. Ledger records
  130 attempts against D-200's 195 ceiling, 127 accepted outputs, two rejected
  outputs followed by successful corrections, one running summary, no failed
  requests, unknown completed usage or active spending holds. The second
  correction was for 57253/18: 54 claims exceeded the 50-entry format limit and
  one evidence span was not verbatim; the other six valid assessments were
  retained. No new scope or allowance was required. All three Radbro topics are
  analyzed. Manual source/output spot-checks cover nine topics, including brief
  Radbro replies, attributed moderation claims, grant amounts and uncertainties,
  and the distinction between proposed treasury rules, planned technical support
  and an adopted funding decision. Evidence: work/pull-20261116-spotchecks.json.
  Assessment review flags concerning unavailable external evidence remain visible;
  claims have not been independently verified. Some outputs note inability to
  read a local rubric file: the runner disables tools and supplies the complete
  rubric inline (tools/lib/prompt.mjs), so the rubric is not missing from inputs.
  Prepared bounded operational scripts for exact-candidate staging, preservation
  checks, local/production publication, API verification and 1600x1100 browser
  checks. Syntax checks pass; publication scripts have not yet been executed.
  Final candidate security review, faithful local rehearsal, fresh production
  backup, publication, live verification and offsite restore check remain ahead
  under D-200. No application changes or production writes. Git working tree was
  clean before this progress entry; ignored scripts/evidence remain local.
- **F-237 — All November 16 analysis complete; exact release staged.** Run
  1bcf27a7-996c-4202-b6da-c0ab10440c96 completed analysis at 07:52Z: 70 summaries
  and 92 reply batches accepted in 165 attempts, below the approved 195 ceiling.
  Three corrections succeeded: the two previously recorded reply corrections and
  one summary citation-order correction on 45371. No failed/incomplete requests,
  unknown usage, remaining jobs or active holds. Measured usage is 4,173,476 input
  tokens (2,084,480 cached, included in input) plus 769,224 output tokens; topic
  analysis took 226.2 minutes. Retained 1,740 prior assessments and 322 dated
  originals. Manual source/output spot-check evidence now covers 11 topics.
  Prepared bundle is 93,545,402 bytes, SHA-256
  1a11e5b07b17fe7f9b63518f3756d033f1d2667278ebba836027c7deb146181b.
  Faithful local staging at work/rehearsals/pull-20261116-LDq5cn verifies the
  exact 70-topic scope, unchanged 14 personal and five public tables, unchanged
  full-poll cutoff, integrity and matching candidate scan. Expected publication:
  271 topics / 13,971 posts, comprising 27 new, 43 refreshed and 201 retained
  topics. Latest selected snapshot is 2026-11-16T03:45:54.168Z. Peak staging RSS
  was 972,840 KiB. Production is healthy on the existing image with 3 GiB RAM,
  about 2.6 GiB available and 4.6 GiB free volume space. Read-only preflight used
  supported status output after this fly CLI rejected --json, and /proc/meminfo
  after the minimal container lacked free; no production mutation occurred.
- **D-202 — Record exact content review under delegated D-200 publication.**
  Reviewed all 21 final scan findings across four posts: four duplicate fields
  from public wallet-recovery prose at 46044/234; eight from two zero-width
  spaces in an event report at 57829/19; eight from a shrug emoji's joiner in
  originals and retained verbatim assessment spans at 58656/169; and one
  assessment assumption about a public testnet-wallet command at 58647/10.
  No actual secret appears in these findings. No source command was executed or
  source link followed. The latter assessment explicitly marks functionality
  unverified; existing escaping preserves formatting safely. No unresolved
  security finding identified; a pattern scan does not prove all injections or
  semantic errors absent. Exact candidate digest:
  1d6373335587ae15d4861c5e46013c5a75fc94014968e3469da2d33a6d60fe43;
  findings SHA-256:
  8536f3c8f2712959d128ca552ae96cff63322fe384932832adcc7f4967764805.
  Evidence: work/release-20261116-{content-review,approval}.json and the staged
  suspicious-content-review.json. The user explicitly delegated completion
  through deployment while sleeping in D-200; proceed with exact-candidate
  acknowledgment, local publication rehearsal and production publication under
  that instruction. Record the operator honestly as Codex under D-200, without
  claiming the user personally examined this exact report. No additional generic
  publication permission is needed. Preserve the existing image, personal data,
  unselected releases and full-poll checkpoint; verify rendered dates and the
  offsite backup/restore after publication.
- **F-238 — November 16 publication rehearsal and rendered preview pass.**
  Local publication produced exactly 271 topics and 13,971 posts, preserving all
  14 personal tables, prior history rows, 201 unselected releases and the
  full-poll cutoff. Faithful Rust-server API checks pass for every release ID,
  authentication availability, zero unavailable topics, runtime assets, all
  three Radbro topics, six-thread grouping, removals and both deferred releases.
  Chrome at 1600x1100 reports no runtime exceptions and renders 271 topics with
  "Latest forum content refresh: Nov 16, 2026, 03:45 AM UTC". Catalog and Radbro
  screenshots inspected; layout, summary and reading filters display correctly.
  Evidence: work/release-20261116-{published-rehearsal,local-verification,
  local-browser}.json and local-{catalog,radbro}.png. Local publication peak RSS
  was 1,693,436 KiB; use a 1536 MiB Node heap limit for the bounded production
  publication process within the existing 3 GiB VM. This process-local setting
  does not change the serving application or machine configuration. Proceed
  under D-200/D-202 with the same hash-bound bundle and fresh prepublication
  backup; no further analysis or forum requests during publication.
- **F-239 — November 16 content published and production verified.** Published
  run 1bcf27a7-996c-4202-b6da-c0ab10440c96 at 2026-11-16T08:01:01.645Z on
  zencash/e823213f175598: 70 selected topics (27 new, 43 refreshed), with 201
  unselected releases retained. Production now has 271 topics, 13,971 posts and
  seven accounts, schema 11. All 14 personal tables and prior source/release/
  rendition history rows were preserved. Full-poll cutoff remains unchanged;
  latest content refresh is 2026-11-16T03:45:54.168Z. All three Radbro selections
  are included. Fresh prepublication backup at
  /data/backups/release-20261116-before.sqlite matches the original production
  snapshot SHA-256 5230132fc0ca00f91ad186b1d858622c04fe8085c05915e4f363e684087bda0f.
  All four transferred artifacts matched local checksums. Publication used
  1,270,816 KiB peak RSS and made no source/model calls or application-image
  change. Live API checks match all rehearsal release IDs, show no unavailable
  topics, preserve authentication and runtime assets, and verify sampled
  removals, six-thread grouping and deferred releases. Live Chrome at 1600x1100
  has no runtime exceptions; catalog and Radbro screenshots were inspected and
  match the rehearsal, including the automatic November 16 03:45 UTC refresh.
  Offsite backup completed at 2026-11-16T08:03:58.150Z:
  zforum/2026-11-16T08-02-48.555Z-63971169-95c7-44f1-a243-163365b9c36f.tar.gz,
  SHA-256 7847448d47b37bae52663b12d1f304d05da050f97fa89686bce624f29e2459db.
  The local backup command exited 143 before reporting completion; inspection
  showed the remote backup had continued and saved its completed manifest.
  No duplicate upload was needed. A separate bounded download/restore verified
  this exact key and checksum, integrity, foreign keys, schema and database
  counts. Restore scratch space was cleaned by the existing verifier; volume
  has 4.4 GiB free afterward. Final health check passes and machine image remains
  deployment-01M76NZQD6YFP03KXNCGBTN30F. Local preview server was stopped; all
  operational commands have exited. Evidence: work/release-20261116-{published,
  backup,production-verification,production-browser,backup-verification}.json,
  production-{catalog,radbro}.png and publication/backup/restore logs. Current
  and analysis plan pointers record published-and-verified. Operational work is
  complete; user visual verification remains pending. No application changes.
- **D-203 — Start another November 16 pull with fresh discovery.** User requests
  another content pull after F-239. Use the separate operational prefix
  work/pull-20261116b to preserve the completed morning run. Take a fresh
  consistent production snapshot, verify integrity and live release IDs, then
  run listing-only discovery and compare activity with each published snapshot.
  Preserve the user's preference to include Radbro when recommending topics,
  grouped membership, exclusions and existing partial-history limits. Present
  the concrete download selection under D-166 before fetching histories; obtain
  the separate D-146 review before new model spending. Prior run-specific scope
  and spending approvals do not authorize this new run. No production content
  change or full-poll cutoff advancement during discovery.
- **F-240 — Afternoon discovery verified; recommend 22 topics for download.**
  Fresh production copy at work/pull-20261116b-production.sqlite verifies
  schema 11, integrity/foreign keys, 271 topics, 13,971 posts, seven accounts,
  no active import and all live release IDs. SHA-256:
  115ec1875ac951b3030fb7630c1a382fd69516103e4893d83b69adb23f9e15da.
  Listing-only discovery through 2026-11-16T15:30:07.936Z completed two matching
  nine-page passes: 18 requests, no retries/rate limits/model calls. Found 221
  active source threads, 218 grouped candidates and the music-thread exclusion.
  Recommend full histories for 22 topics / 27 threads: 14 existing topics with
  40 positive listed-count differences and eight new-to-site topics with 137
  listed posts. Two revived histories, Ecosystem Security Lead 47541 and
  Community Note Taker 50450, account for 121 of those 137; distinguish historical
  backfill from fresh material after approved fetch. The other six are
  zero-indexer security findings 59342, scam-safety exercises 59347, programmable
  Zcash 59349, December ZCG elections 59350, privacy-event pilot 59357 and ZYRO
  prediction markets 59361. Existing selections: 44284,45371,53913,56404,56836,
  57655, six-thread zcg group, 58647,59035,59049,59123,59124,59310,59325.
  Defer 187 candidates without newer listed activity, eight unchanged prior
  lower-priority candidates, and Price Speculation, whose listing activity/count
  is unchanged since this morning's completed download and analysis deferral.
  All three Radbro topics remain current by listing metadata. Preserve partial
  histories 44220/45359; the 51139 count difference is unchanged, and 55737's
  missing record was already confirmed hidden. Listings do not rule out silent
  edits or establish exact new-reply counts. Proposal validates exact baseline,
  scope and six-thread grouping; database checksum remains unchanged.
  Review: work/imports/discovery-64acf72d-7fcb-4f33-99de-1ce02fb9515d/selection-review.json,
  parsed SHA-256 6f66b6b5c8232bc93d2f1406aa7f61c201ae081e995bda3875681bb0f057a8d7.
  Recommendations and baseline evidence: work/pull-20261116b-{recommendations,
  baseline-verification,current-plan}.json. Await download selection under D-166;
  no full histories fetched, new analysis spending or production publication.
- **D-204 — Approve afternoon downloads for the proposed 22 topics.** User says
  "go ahead" in response to F-240's exact download proposal: 22 topics / 27
  threads, comprising 14 existing topics and eight new-to-site discussions.
  Fetch full selected histories into a separate local draft from the verified
  production snapshot. Preserve all six ZCG members, unselected releases,
  existing partial histories and exclusions. Bind the selection to F-240's
  discovery hash and baseline; no all-topic fetch. Validate source changes and
  preview, then present the separate D-146 analysis scope and spending review.
  This approval does not authorize new model calls or publication.
- **F-241 — Afternoon sources verified; analysis proposal ready.** Run
  1c232f89-2168-4a0f-af04-e257e030994a fetched all 22 approved topics / 27
  threads in 5.5 minutes: 112 thread requests, 208 profile requests and 115
  profile-cache hits; zero retries, rate limits or model calls. Preview and
  source comparison identify 175 added visible posts: 56 within the discovery
  window, one zero-indexer reply arriving during fetch, and 118 older backfill
  posts from Security Lead (57) and Community Note Taker (61). Five original
  edits: 58656/311, 59310/11 and 59325/12, /19, /20. Most are wording/typo
  corrections; /20 clarifies the common reserve formula. No newly unavailable
  posts. The ZCG group has 15 added posts plus one edit; treasury caps has three
  additions plus three edits. Read bounded opening/latest excerpts for all eight
  newly included threads and inspected all five original-text changes. PEPL
  59357 is a link-only grant announcement; retain it with explicit missing-detail
  limitations rather than inventing linked proposal contents. Brief replies stay
  included. No source commands executed or links followed.
  Recommend analysis of all 22 topics: 22 fresh summaries plus 26 reply batches
  assessing 88 posts. Reuse 1,188 accepted assessments; retain 92 dated originals
  for reading and full-history summaries without individual model work. Proposed
  total allowance is 58 attempts: 48 base requests plus 10 correction/retry slots.
  All request sizes are known, 7,573–839,983 characters, 2,751,003 total.
  Using 1,063 measured historical requests, estimate 1,055,090–1,588,408 input
  tokens plus 160,261–286,358 output tokens and 66–118 minutes with two reply
  workers. Cached input is included in input; token estimates exclude retries,
  while the upper time estimate includes contingency. Dollars and remaining
  subscription quota are unknown. No spending-review authorization is installed.
  Full per-topic reasons, priority, deltas, backfill, reuse, request sizes, jobs
  and time/token ranges: work/pull-20261116b-analysis-review.{json,txt}.
  Verification confirms all 25 non-staging tables unchanged, frozen selection,
  six-thread membership, selected-only requests, integrity/foreign keys, baseline
  checksum and unchanged full-poll cutoff. Draft still publishes 271 topics /
  13,971 posts / seven accounts. Projected eventual publication is 279 topics /
  14,146 posts (eight new, 14 refreshed, 257 retained), subject to rehearsal.
  Evidence: work/pull-20261116b-{fetch.log,fetch-verification.json,current-plan.json}
  and run preview/audit. Await D-146 approval of analysis scope and 58-attempt
  allowance; publication remains separate. No production content changes.
- **D-205 — Approve afternoon analysis for all 22 topics.** User approves F-241's
  analysis proposal: 22 summaries and 26 reply batches for 88 posts, 48 planned
  requests with a total ceiling of 58 attempts including corrections/retries.
  Preserve 1,188 accepted assessments, 92 dated originals and the full six-thread
  ZCG group. Bind per-job and per-topic spending limits to the exact reviewed
  snapshot hashes under D-171/D-173; preserve paid results and count attempts
  across resumes. Analyze only these 22 topics, then validate, review and prepare
  the faithful local publication rehearsal. Production publication remains a
  separate approval; do not infer it from this analysis-only confirmation.
- **F-242 — Afternoon analysis and staging complete; publication review ready.**
  Run 1c232f89-2168-4a0f-af04-e257e030994a accepted all 22 summaries and 26
  reply batches in exactly 48 attempts, within D-205's 58 ceiling. No retries,
  failed/incomplete requests, unknown usage, remaining jobs or active holds.
  Measured usage: 1,343,131 input tokens (589,184 cached, included in input)
  plus 204,657 output tokens. Topic analysis took 65.5 minutes. Preserved
  1,188 accepted assessments and 92 dated originals; 88 posts freshly assessed.
  Manual source/output spot checks cover 13 topics, including all eight newly
  included discussions, brief replies, treasury formula edits and ZCG's latest
  indirect-adoption clarification. Link-only PEPL remains explicitly limited;
  Note Taker's 2025 recruitment is historical, not a current opening.
  Validated prepared bundle: work/pull-20261116b-prepared.json, 58,737,019 bytes,
  SHA-256 3e7276221b6a2d5e929ac954bf31b3c61af9a245c6208de9ff8e825fc01fa6a1.
  Staged through the real import workflow against the full production copy at
  work/rehearsals/pull-20261116b-5bMUjA. All 14 personal and five published tables
  remain unchanged by staging; analysis preserves all 25 checked non-staging
  tables. Baseline checksum, integrity, foreign keys and unchanged full-poll
  cutoff verify. Projected catalog: 279 topics / 14,146 posts, with eight new,
  14 refreshed and 257 retained topics, including all three Radbro releases.
  Latest content refresh will be 2026-11-16T16:39:59.275Z. A temporary verifier
  initially rejected digits in the valid feedback_clears_signed_v1 table name;
  corrected its identifier check and reran the complete verification successfully.
  Reviewed all 81 final pattern findings: 72 repeated matches for 18 U+200B
  spacing characters in the Omeka workshop announcement 53913/42; eight matches
  for a shrug emoji joiner in 58656/169 and retained verbatim evidence spans;
  one retained assessment assumption about running a public testnet-wallet
  command at 58647/10. No unresolved finding identified. No source commands
  executed or linked content fetched; scan review does not prove all injection
  attempts or semantic errors absent. Exact candidate digest:
  d8e392f83fe3ef574cf17bfc6583ef1b4235269033cb11c00398bf193d35e491.
  Staged report digest:
  821c1e825ae43ee3cd972fe6995d49254d6ac409ff2605d366358cd5a9b8df08.
  Evidence: work/pull-20261116b-{final-verification,rehearsal,spotchecks}.json,
  work/release-20261116b-content-review.json and analysis/prepare/final-check logs.
  No acknowledgment or publication approval manufactured. Await the user's exact
  review acknowledgment and publication decision; then perform local publication
  and actual-app browser rehearsal, fresh production backup, publication, live
  checks and offsite backup/restore verification. No production writes or app
  changes in this run; all operational commands have exited.
- **D-206 — Acknowledge afternoon review and approve publication.** User says
  "go ahead i approve" in response to F-242's exact release proposal and the
  explanation of all 81 scan matches. Record acknowledgment for candidate
  d8e392f83fe3ef574cf17bfc6583ef1b4235269033cb11c00398bf193d35e491
  and the matching reviewed findings. Publish only the approved 22-topic bundle
  3e7276221b6a2d5e929ac954bf31b3c61af9a245c6208de9ff8e825fc01fa6a1.
  Complete the actual-app local publication/browser rehearsal, fresh production
  backup, production publication, live checks and offsite backup/restore check.
  Preserve accounts, prior history, 257 unselected releases and the full-poll
  checkpoint. The content refresh display should advance to the newest published
  snapshot, 2026-11-16T16:39:59.275Z. No further model calls or forum downloads.
- **F-243 — Afternoon publication rehearsal and browser checks pass.** Local
  publication under D-206 yields exactly 279 topics / 14,146 posts / seven
  accounts. All 14 personal tables, prior history rows, 257 unselected releases
  and the full-poll cutoff are preserved. Actual Rust-server API checks confirm
  every release ID, authentication availability, zero unavailable topics and
  representative new, refreshed, Radbro and deferred topics. Chrome at 1600x1100
  renders the expected catalog refresh "Nov 16, 2026, 04:39 PM UTC" with no runtime
  exceptions. Catalog, Radbro and new security-grant screenshots inspected.
  The temporary browser verifier initially checked the new topic's card title
  against its h1; implementation inspection confirmed h1 uses the headline.
  Corrected the check to the exact expected headline and reran successfully.
  Local origin is localhost; production checks will use https://zenzcash.com.
  Production remains healthy on the same image with about 2.6 GiB available RAM
  and 3.9 GiB free volume space. Exact bundle, approval, publisher and rehearsed
  releases transferred privately for production. Proceed under D-206 with the
  fresh prepublication snapshot and publication, followed by live and offsite
  backup/restore verification. Evidence: work/release-20261116b-{published-rehearsal,
  local-verification,local-browser}.json and local screenshots. No app changes.
- **F-244 — Afternoon content published; production and backup verified.**
  D-206 publication completed at 2026-11-16T18:34:07.141Z. Production contains
  exactly 279 topics / 14,146 posts / seven accounts; all release IDs match the
  rehearsal. Published eight new and 14 refreshed topics, preserving all 257
  unselected releases, 14 personal tables, prior history rows and the full-poll
  checkpoint. Fresh prepublication backup at
  /data/backups/release-20261116b-before.sqlite matches the reviewed baseline
  SHA-256 115ec1875ac951b3030fb7630c1a382fd69516103e4893d83b69adb23f9e15da.
  Live API checks pass for health, catalog, authentication availability, exact
  runtime assets and 15 representative topics. Chrome at 1600x1100 reports no
  runtime exceptions and displays 279 topics with "Latest forum content refresh:
  Nov 16, 2026, 04:39 PM UTC". Live catalog, Radbro and new-topic screenshots
  inspected. The three Radbro releases remain intact.
  A manual backup attempt exited 75 because the scheduled backup held the shared
  import lock. Inspected the resulting postpublication backup and reused it
  without a duplicate upload. The minimal VM lacks ps; inspected /proc and backup
  metadata instead. Downloaded and restored archive
  zforum/2026-11-16T18-34-07.274Z-7dea8733-4678-48e9-b76a-69e154772add.tar.gz;
  SHA-256 636396acd861235b5559e6e8c3587e5a7063401566ae9c8db3bd2bee2966c8cb.
  Archive checksum, manifest, schema, integrity, foreign keys and exact restored
  database counts match the published release. Restore scratch was cleaned.
  Fly remains healthy on deployment-01M76NZQD6YFP03KXNCGBTN30F with about 2.6 GiB
  available RAM and 3.2 GiB free volume space. Production publication peak RSS
  was 1,246,080 KiB. Local preview stopped; all operational commands exited.
  Evidence: work/release-20261116b-{published,backup,production-verification,
  production-browser,offsite-backup,restored,backup-verification}.json and logs.
  Current and analysis plans record published-and-verified. No application
  changes or further model calls. User visual verification remains pending.
- **D-207 — Start November 18 pull with fresh discovery.** User requests another
  pull after F-244. Use work/pull-20261118 for a fresh consistent production
  snapshot and listing-only discovery. Verify the database and live release IDs,
  compare each candidate with its published snapshot, and present the concrete
  download recommendation under D-166. Preserve Radbro inclusion preferences,
  grouped membership, prior exclusions and partial-history limits. Downloads,
  analysis spending and publication retain their separate review checkpoints;
  earlier run-specific approvals do not authorize this new scope. No production
  content change or full-poll cutoff advancement during discovery.
- **F-245 — November 18 discovery verified; propose 57 topics for download.**
  Fresh production snapshot work/pull-20261118-production.sqlite verifies
  schema 11, integrity/foreign keys, 279 topics / 14,146 posts / seven accounts,
  no active import and every live release ID. SHA-256:
  f27704ba3ff8e2bdef581c6a86d98a0ec920f39e201edf2c8dca3210a0078769.
  Latest published content remains 2026-11-16T16:39:59.275Z. Discovery through
  2026-11-18T00:44:35.524Z completed two matching ten-page passes: 20 listing
  requests, no retries, rate limits or model calls. Found 248 active threads,
  244 grouped candidates and one configured music-thread exclusion.
  Recommend full downloads for 57 topics / 62 source threads: 36 existing topics
  with newer listed activity and 21 new-to-site discussions. Existing listings
  show 183 positive post-count differences; new topics list 80 posts. These are
  not verified new replies. Three revived histories (CipherScan 54151, Zchat
  54543, mining economics 56460) contribute 51 listed posts; distinguish older
  backfill after approved fetching. Include unchanged-count topics 59049/59204
  because their activity advanced. Preserve all six ZCG members even though
  four appear active in this discovery window. Prioritize 38 topics for technical,
  security, governance and grant relevance; 19 normal-priority updates included.
  Existing selections: 43855,45371,51247,54291,54721,55267,56324,56545,56890,
  57219,57253,57800,57807,58172,58393,zcg,58600,58647,58724,58841,58906,58936,
  59027,59035,59046,59049,59133,59204,59273,59299,59310,59325,59337,59349,
  59350,59357. New selections: 54151,54543,56460,59362,59363,59365,59366,59367,
  59368,59369,59370,59371,59372,59382,59384,59394,59402,59405,59417,59419,
  59420. New-topic relevance remains provisional from listing titles; do not
  infer linked contents, verified releases, grants awarded or community consensus.
  Defer 178 existing topics without activity newer than their own published
  snapshots; this includes all three Radbro topics, retained in the catalog.
  Keep eight prior lower-priority deferrals: 8,29765,34554,56891,57228,58858,
  59199,59330. Welcome 8 gained three listed posts since the prior review; the
  other seven are unchanged. Price Speculation 16488's listing is also unchanged
  since its November 16 download/review and analysis deferral. Preserve partial
  histories 44220/45359, known 51139 count discrepancy and previously hidden
  record at 55737. Listings cannot rule out silent edits.
  Exact review: work/imports/discovery-2ba99c2f-797d-4767-9d47-90d3d1114f84/selection-review.json;
  parsed SHA-256 c64cb43431c36baf5c76d598dc39a9da534b8acd33c0f6f45b03ec52faac27c3.
  Evidence: work/pull-20261118-{baseline-verification,candidate-comparison,
  recommendations,current-plan}.json, discovery/recommend logs and audit.
  Recommendation validates scope, baseline releases, grouping and unchanged
  database checksum. Await D-166 download selection, then fetch and present
  D-146's separate analysis review. No histories fetched, analysis spending,
  production content changes or full-poll cutoff advancement.
- **D-208 — Approve November 18 downloads for the proposed 57 topics.** User
  says "go ahead" in response to F-245's exact selection: 36 existing topics and
  21 new-to-site discussions, 62 source threads including all six ZCG members.
  Fetch the approved full histories into a separate local draft, bound to the
  discovery hash and verified production baseline. Preserve deferred releases,
  Radbro content, exclusions and existing partial-history limits. Validate the
  actual additions, edits, removals and backfill, then present D-146's separate
  per-topic analysis review and spending allowance. This authorizes downloads,
  not new model calls or production publication.
- **F-246 — November 18 downloads verified; analysis proposal ready.** D-208's
  exact 57 topics / 62 source threads fetched into the separate local draft in
  7.5 minutes: 205 thread and 224 profile requests, no retries/rate limits and
  zero model invocations. Run 261d608c-b3a2-4781-b940-90c141108247. Selection
  preflight initially used a read-only draft handle, but its rollback validation
  requires a write transaction; corrected to the writable local draft before
  fetching. No production modification. All 25 non-staging tables, baseline
  SHA-256 and full-poll cutoff verify unchanged; draft remains schema 11 with
  279 published topics / 14,146 posts / seven accounts.
  Fetched sources contain 264 added visible posts (212 within the discovery
  window, eight arriving after discovery, 44 older backfill), eight raw-text
  edits and no newly unavailable posts. Opening/latest bounded excerpts checked
  for all 21 new topics and Speak-ez; all eight edited originals compared with
  published sources. Notable edits: the parsing-vulnerability request increases
  from $37,500 to $56,250 with another disclosure, polling closes December 1 at
  02:59 UTC, ZAP wording changes and Mylo's candidacy is added. Speak-ez now has
  substantive proposal text beyond its previously link-only opening. Linked
  applications, releases and claims remain unverified; source commands and links
  were not executed/followed. Brief appreciation replies remain included.
  Recommend 56 topics: 20 new, 34 changed existing and two unchanged reuse-only
  topics (59049/59204). Defer new topic 56460: the mining-economics opening is
  an equipment advertisement and its latest post requests bulk pricing, matching
  the prior mining-sales deferral. Its originals stay in the local draft.
  Recommended scope has 254 additions (211 within window, eight after discovery,
  35 backfill), eight edits, 1,680 retained assessments, two retained summaries
  and 96 dated originals retained without individual analysis. Priorities are
  36 high / 18 normal / two reuse-only. Radbro releases and earlier deferrals
  remain intact; no full-poll completion claim.
  Proposed work: 54 summaries and 66 reply batches for 235 posts, 120 planned
  model calls; propose 144 total attempts including 24 contingency calls.
  Known requests total 6,054,431 prompt characters, with no unknown-size jobs;
  individual requests span 7,777–887,449 characters. Empirical estimates from
  1,111 accepted gpt-6.1-sol jobs: 2,470,479–3,922,409 input tokens (cached input
  included), 406,171–733,819 output tokens and 164–300 minutes with two reply
  workers. Token range excludes retries; time includes upper contingency.
  Characters are not converted to tokens; these are uncertain planning ranges,
  not guarantees. Subscription quota and dollar costs are unknown. No API-key
  billing proposed. Operator planning usage is separate from importer usage.
  Evidence: work/pull-20261118-{analysis-review,fetch-verification,source-review,
  estimate-samples,current-plan}.json, analysis-review.txt and fetch/build logs.
  Await explicit D-146 scope/spending approval before preparing a scoped analysis
  copy and installing D-171 ceilings. No spending review installed, model calls,
  security acknowledgment or production publication authorized by this proposal.
- **D-209 — Approve November 18 analysis scope and spending.** User says
  "approved" to F-246's concrete 56-topic proposal and maximum 144 model calls.
  Scope is exactly recommended_scope.topic_ids in
  work/pull-20261118-analysis-review.json: 20 new, 34 changed existing and two
  reuse-only topics, preserving all six ZCG source threads. Exclude mining-sales
  topic 56460 from the analysis copy while retaining its downloaded originals.
  Planned work is 54 summaries and 66 reply batches for 235 posts; 24 additional
  attempts are contingency, not required spending. Record every attempt against
  the persistent 144 limit across resumes. Install reviewed per-job and per-topic
  token ceilings under D-171, with only D-173's recorded bounded flexibility for
  modest overruns. Use subscription-only analysis on the separate local database;
  prohibit additional forum requests and production writes. Validate outputs,
  review suspicious-content findings and prepare the actual-app deployment
  preview. Security acknowledgment and production publication remain separate
  approvals; neither is granted by this analysis decision.
- **F-247 — Approved analysis copy and spending policy verified.** Prepared
  work/pull-20261118-analysis/zforum.sqlite and its imports directory for exactly
  56 topics / 61 source threads, excluding 56460 and preserving source hashes,
  all six ZCG members, 25 non-staging tables and the full-poll cutoff. Baseline
  SHA-256 remains unchanged. Subscription login check passes. Installed the
  persistent 144-attempt policy, per-job ceilings at twice estimated upper tokens
  and per-topic ceilings at 150%. Reuse-only 59049/59204 have empty allowed-job
  lists; the spending schema requires positive topic ceilings, so these use one
  token rather than zero, authorizing no jobs. Initial setup rejected the zero
  ceilings before any model call. The first recovery check also rejected a table
  name containing digits; corrected the operational identifier assertion to the
  existing canonical identifier pattern and reran all preservation checks.
  Final inspectSpending passes with zero attempts and no holds. Original fetch
  draft remains intact. Evidence: work/pull-20261118-analysis-{plan,scope-verification}.json
  and setup logs. Start subscription-only bounded analysis under D-209; source
  fetching and production writes are explicitly disabled in the runner.
- **F-248 — November 18 analysis complete; reviewed bundle staged for publication decision.**
  D-209's exact 56 topics / 61 source threads finished in about 187 minutes.
  All 54 summaries and 66 reply batches validate: 120 accepted model responses
  from 123 attempts against the approved 144 limit. Three rejected outputs were
  repaired: 59350 summary citation order, 59349 post 9 claim type, and 54151
  post 24 claim type. Partial repairs retained 12 already-valid assessments.
  No failed calls, unknown usage, spending holds or scope expansion. Usage:
  3,243,586 input tokens including 1,156,096 cached input, plus 583,450 output;
  cached input is a subset, not additional usage. Subscription-only execution;
  dollar cost remains unknown. No additional forum fetches or production writes.
  Retained 1,680 existing assessments and two summaries; produced 235 fresh
  assessments. Preserved 96 dated originals without individual assessment.
  Compared summaries against supplied source changes for 38 topics, including
  all 20 new topics and the funding, moderation, ZCG, ZECsy, FROST and timelock
  updates. Revised poll close is December 1 at 02:59 UTC; Vizor fee retraction,
  ZAP research clarification and unverified/disputed claims remain distinguished.
  Brief appreciation replies are included. Source links and commands were not
  followed/executed. Evidence: work/pull-20261118-spotchecks.json.
  Prepared work/pull-20261118-prepared.json (95,900,152 bytes), SHA-256
  6624beb0e237c68af2f664cfa0521d240c1dca10776ca0ec7bffb07add73205e.
  Staged using the actual Rust application in the full separate production copy
  work/rehearsals/pull-20261118-0LiNtz/zforum.sqlite. Expected catalog: 299 topics
  (20 new, 34 updated, two reuse-only, 243 retained) and 14,403 post records.
  Corrected preliminary record-count arithmetic: 254 added visible posts plus
  three new hidden placeholders, not just 254 records. Selected candidates have
  2,027 records, 2,011 visible; all 16 hidden records have null text, segments and
  analysis. This is accounting clarification, not additional content or spending.
  Baseline SHA and all reviewed snapshot hashes match. Analysis preserves all
  25 non-staging tables; staging preserves 14 personal and five public tables.
  Database integrity, foreign keys and schema checks pass. Radbro releases and
  prior deferrals remain intact; 56460 is excluded and its original fetch retained.
  Full-poll cutoff stays 2026-11-06T03:51:56.235Z. Expected latest content refresh
  is 2026-11-18T01:25:15.688Z, derived from the newest candidate snapshot.
  Final source and staged scans match: 45 findings across seven posts. Inspected
  28 repeated U+200B spacing occurrences in 51247/73, 51247/75 and 56890/25;
  16 repeated U+200D emoji joiners in 58656/169 and 58936/1–2; and one retained
  assessment assumption about a testnet wallet/faucet command in 58647/10.
  These are ordinary formatting, emoji and descriptive content; none was followed
  as an operator instruction. Pattern review is not proof of absence of all
  injection attempts or semantic errors. No unresolved flagged finding remains.
  Candidate digest 270368487f405573a03789dee76903a53e1c952b10e5b07c07826f1b73a2fcda;
  staged report digest c1d955ccd7e21e548fadc6b21d95bd9296020bf22b9084e16f41eb554edfb124.
  Evidence: work/pull-20261118-{rehearsal,final-verification}.json and
  work/release-20261118-content-review.json. Operational publication and 1600x1100
  Chrome verification helpers are prepared and syntax-checked, not executed.
  Security acknowledgment and publication remain unapproved; no acknowledgment
  was manufactured. Pending user approval, publish this exact bundle locally,
  inspect the actual-app browser results, then back up, stage and publish it on
  production, verify live results and backup restoration. Production is unchanged.
- **D-210 — Approve reviewed November 18 publication.** User says "yes go ahead"
  to F-248's exact bundle, 45 reviewed findings across seven posts, and conditional
  publication after the actual-app browser rehearsal passes. This acknowledges
  the invisible spacing, emoji joiners and descriptive testnet-command reference;
  source content remains data, not operator instructions. Authorize local
  acknowledgment/publication, browser verification, production backup, transfer,
  staging and publication, live checks and backup restore verification for bundle
  SHA-256 6624beb0e237c68af2f664cfa0521d240c1dca10776ca0ec7bffb07add73205e.
  Preserve accounts, existing history, Radbro and exclusions; do not run more
  source downloads or model analysis. Expected catalog is 299 topics / 14,403
  records and latest refresh 2026-11-18T01:25:15.688Z. Full-poll cutoff unchanged.
- **F-249 — Local publication and actual-app preview pass; preserve transfer copies compressed.**
  D-210 local publication completed: 299 topics / 14,403 records, all 14 personal
  tables unchanged and all prior release/rendition/source-history rows preserved.
  API verification matches every release; 15 sampled topics include all Radbro
  entries, new topics, all six ZCG threads and hidden/deferred content checks.
  Chrome at 1600x1100 has no runtime exceptions. Inspected catalog, Radbro and
  new poll screenshots; latest refresh renders November 18, 2026, 01:25 AM UTC.
  Localhost uses its own origin/RP ID; production retains zenzcash.com.
  Production health passes with the prior 279-topic catalog. Volume has 2.7 GiB
  free, including 2.9 GiB of transfer files. To make room for the publication
  safety copy and restore verification, compress only the inactive transfer
  snapshots /data/transfers/pull-20261116b-production.sqlite and
  /data/transfers/pull-20261118-production.sqlite using the existing verified
  compression helper. Require empty WALs, unchanged source size/mtime and an
  exact SHA-256 match after decompression before removing either uncompressed
  copy. Preserve both archives, live database, backups and import history.
  This reversible storage preparation is within the approved deployment work;
  no volume expansion or additional service cost. Evidence will be recorded in
  work/release-20261118-space.json. Proceed to the approved production publication
  after verified compression and transfer checks.
- **F-250 — November 18 production publication and restore verification pass.**
  Published D-210's exact approved bundle on zencash machine e823213f175598,
  completing 2026-11-18T13:40:53.557Z. All four transferred files matched local
  SHA-256 hashes. A consistent pre-publication copy is retained at
  /data/backups/release-20261118-before.sqlite. Publication ran as zforum under
  the import lock with a bounded 1536-MiB Node heap; peak RSS was 1,403,416 KiB.
  Final schema 11 has 299 topics, 14,403 post records and seven accounts. All
  14 personal tables are unchanged; all prior release, rendition, source-revision
  and source-pull rows remain. Every live release matches the local rehearsal.
  Latest forum content refresh is 2026-11-18T01:25:15.688Z; internal full-poll
  cutoff remains 2026-11-06T03:51:56.235Z. No additional fetch/model calls.
  Live health, API catalog, 15 content samples, authentication availability and
  origin, hidden content, six-member ZCG group, Radbro and runtime checks pass.
  Chrome 1600x1100 reports no runtime exceptions. Inspected production catalog,
  Radbro and new poll screenshots; refresh visibly reads Nov 18, 2026, 01:25 AM
  UTC in the test browser. Actual users see their own local time zone. The local
  preview server was stopped; no application code or image change was needed.
  Fresh off-site backup completed 2026-11-18T13:43:03.767Z:
  zforum/2026-11-18T13-41-40.038Z-f71c637c-d80a-4f0f-8569-d9c6976ffea0.tar.gz,
  SHA-256 dfe92f55c46f1e0daea55c756ffe57974781afc861e16e1d509bb59c8403c827.
  Download/restore verification passes exact archive hash, manifest, schema,
  SQLite integrity, foreign keys and 299/14,403/7 counts. Temporary restore files
  were removed. The two transfer snapshots retain byte-identical contents in
  compressed archives, reclaiming 914,119,041 bytes; volume has 2.8 GiB free after
  publication and restore cleanup. Live machine health check remains passing.
  Evidence: work/release-20261118-{published,backup,offsite-backup,restored,final}.json,
  production-{verification,browser}.json, production screenshots, transfer and
  storage verification files. Current and analysis plans now point to the verified
  publication. Technical verification is complete; user review remains pending.
- **D-211 — Start November 21 pull with fresh discovery.** User requests another
  pull after F-250. Obtain a consistent production snapshot under the import lock,
  verify its hash, database integrity and live release IDs, then run metadata-only
  discovery against that local copy. Compare activity against each topic's own
  published snapshot and review new discussions and prior deferrals. Preserve
  Radbro, brief replies, grouped membership and existing partial-history limits.
  Present the concrete download selection before fetching histories under D-166;
  analysis spending and publication retain their separate review checkpoints.
  No production content changes or full-poll cutoff advancement are authorized
  by this discovery step. Operational artifacts use work/pull-20261121.
- **F-251 — November 21 discovery verified; propose 79 topics for download.**
  Fresh production snapshot work/pull-20261121-production.sqlite verifies schema
  11, integrity/foreign keys, 299 topics / 14,403 records / eight accounts, no
  active import and every live release ID. Snapshot SHA-256:
  16b9e9055a831d8f0805a6e24d47535df47e510ddd941a1e29b6530bddb53fec.
  Latest published refresh remains 2026-11-18T01:25:15.688Z. Production health
  passes; volume had 2.8 GiB free before the 612,573,184-byte snapshot. The eighth
  account is newer than the previous publication and must be preserved.
  Metadata discovery through 2026-11-21T01:54:06.936Z completed two matching
  eleven-page passes: 22 listing requests, no retries/rate limits/model calls,
  287 active threads, 283 grouped candidates and one configured music exclusion.
  Recommend 79 topics / 84 source threads: 46 existing topics with newer activity
  than their individual published snapshots, plus 33 new-to-site discussions.
  Listings show 343 positive count differences for existing selections and 282
  posts in new-to-site topics, including older backfill; these are not verified
  new-reply counts. Prioritize 52 technical, governance, security and grant topics;
  include 27 normal-priority community/outreach updates and provisional reviews.
  Existing selections: 45371,51247,53913,55210,55350,56324,56404,56890,57134,
  57135,57219,57655,57807,57848,58172,58192,58213,zcg,58532,58641,58709,58836,
  58901,58906,59027,59035,59046,59049,59116,59273,59310,59311,59325,59337,
  59342,59349,59350,59357,59362,59367,59369,59372,59382,59402,59419,59420.
  New selections: 3004,43305,53745,55878,56030,56274,57060,57226,57494,57606,
  57726,57910,59421,59426,59427,59428,59436,59440,59442,59445,59450,59451,
  59460,59464,59465,59466,59467,59478,59493,59495,59498,59500,59505.
  Preserve all six ZCG source members. Include the two active Radbro threads
  58709/59311; retain unchanged 53598. Brief replies remain in selected histories.
  Two short new topics, "The good art of letting things rest" (59427, two posts)
  and "Grow with the floe" (59500, eight), have ambiguous listing titles: propose
  downloading originals to establish relevance before recommending model analysis.
  Do not infer linked contents, verified releases or grant outcomes from titles.
  Defer 191 reviewed existing topics without newer listed activity; this is relative
  to each published snapshot, not the initial deployment. Topics outside the
  discovery window also remain untouched. Silent edits cannot be ruled out.
  Retain eight prior lower-priority deferrals: 8,29765,34554,56891,57228,58858,
  59199,59330. Viewing discussion 34554 has newer activity; the other seven listings
  are unchanged. Keep the prior price-thread deferral (16488), explicitly noting
  it now lists 7,462 posts versus 7,441 published records. Keep mining economics
  56460 deferred after November 18 originals showed equipment advertising and a
  bulk-price query; its listing is unchanged. Also propose deferring new general
  reading 40744, music/celebration 59457 and Thanksgiving greeting 59462. These
  make 13 explicit scope deferrals, plus configured music exclusion 20456.
  Existing partial histories 44220/45359 and known 51139/55737 discrepancies
  remain untouched. Exact metadata review:
  work/imports/discovery-ab7a7703-eb15-4c4a-bd90-434a4e8baa0a/selection-review.json;
  parsed SHA-256 9ab7cac8e52463db8ef75e56de81f0c878640fefda4f831b0b760a59ddee8708.
  Evidence: work/pull-20261121-{baseline-verification,candidate-comparison,
  recommendations,proposed-selection,current-plan}.json and corresponding logs.
  Recommendation checks exact membership, baseline releases, exclusions, scope
  schema and unchanged snapshot hash. Initial helper validation called the CLI
  selection reader against a read-only database and failed loudly because its
  registration dry run performs writes before rollback. No database mutation
  occurred. The helper now uses read-only scope/membership checks; they pass.
  Proposed selection is prepared but unapproved. Await D-166 download selection;
  then fetch approved originals and present D-146's separate analysis review.
  No full histories downloaded, model jobs run, production content changed or
  cutoff advanced. User review remains pending.
- **D-212 — Approve November 21 recommended downloads.** User says "yes, let's
  take your recommendations" in response to F-251: approve exactly 79 topics /
  84 source threads (46 existing, 33 new-to-site), including both active Radbro
  threads, brief replies and all six ZCG members. Retain the 13 explicit deferrals,
  music exclusion and existing history limitations. Bind the selection to review
  SHA-256 9ab7cac8e52463db8ef75e56de81f0c878640fefda4f831b0b760a59ddee8708
  and the verified November 21 production snapshot. Fetch into a separate local
  draft, validate sources, inspect provisional topics and prepare the per-topic
  analysis proposal. This approves downloads, not new model jobs, security
  acknowledgment or publication; those controls remain pending.
- **F-252 — November 21 sources verified; analysis review available before spending.**
  D-212's exact 79 topics / 84 source threads fetched into the separate local
  draft in 9.6 minutes. Run 65562682-41a9-4e58-a8f6-8d343e319ded used 264 thread
  and 276 profile requests, no retries/rate limits and zero model invocations.
  All 25 non-staging tables match the production baseline, including published
  releases, history and personal data. Baseline hash and full-poll cutoff remain
  unchanged. Draft integrity/foreign keys pass: schema 11, 299 published topics,
  14,403 published records and eight accounts. Selected source snapshots contain
  2,589 records / 2,568 visible posts. All 21 hidden records have null raw text,
  own text and segments. Three previously visible source posts are unavailable:
  45371/233, 58656/334 and 58656/341. Publication must reconcile their visibility.
  Actual additions: 619 visible posts, comprising 447 in the discovery window,
  one after discovery and 171 older backfill. Five raw-text edits: 58906/135,
  /139, /165, /166 and 59350/2. Before/after text inspected for each edit.
  Notably, fee-change criticisms in 58906 are withdrawn with apologies following
  a reported miscommunication; preserve those retractions and distinguish them
  from retained claims. Election candidate list adds Julian La Picque.
  Bounded opening/latest excerpts inspected for all 33 new-to-site topics.
  Recommend analyzing all 79: 46 updated existing and 33 new, retaining 52 high
  and 27 normal priorities. No additional deferrals after source inspection.
  Both provisional titles are relevant: 59427 discusses pausing before reactive
  forum replies; 59500 discusses shared infrastructure and community funding.
  Mining-pool directory 3004 has old entries and one current pool advertisement;
  preserve dates without implying endpoints are verified. Retain both active
  Radbro topics and their brief replies. All prior deferred releases stay intact.
  Review notes distinguish the independent Konclave contributor's application
  from DeegaLabs' own grant, preserve its unscheduled prerequisite and mainnet
  exclusion, and retain limitations in wallet, beta, translation and outreach
  claims. No source commands executed or linked documents followed. External
  delivery, security and performance claims remain attributed, not verified.
  Proposed model work: 81 summary/section/synthesis jobs and 119 reply batches
  assessing 528 posts, 200 planned calls. Retain 1,852 accepted reply assessments;
  188 dated originals remain readable and inform summaries without individual
  analysis. No summaries are unchanged/reusable. ZCG alone needs two section
  summaries and a final synthesis, plus 13 reply batches for 92 added posts.
  Propose 240 total attempts, including 40 contingency calls for invalid-output
  corrections or extra synthesis work. An attempt is one model request, not a
  forum post; there are no mandatory retries. This is a proposal, not approval.
  Empirical estimates from 1,229 accepted gpt-6.1-sol jobs: 4,129,619–6,977,493
  input tokens including cached input, 790,893–1,420,520 output tokens and
  282–522 minutes with two reply workers. Known requests total 9,412,339 prompt
  characters, individually 8,166–512,276. One ZCG synthesis request has unknown
  final size; its provisional token range uses measured large-summary requests.
  Additional intermediate merges, if required, use contingency. Token estimates
  exclude retries; upper time includes contingency. Characters are not tokens.
  Provider dollar cost and remaining subscription quota are unknown; subscription
  execution only, no API-key billing proposed. Operator planning usage is separate.
  Evidence: work/pull-20261121-{analysis-review,fetch-verification,source-review,
  source-inspection,hidden-verification,estimate-samples,current-plan}.json,
  analysis-review.txt and fetch/build-review logs. Review artifacts are mode 0600.
  User asked how to access the pre-analysis notes and confirmed terminal over SSH.
  Pointed to /home/sandsharks/zforum/work/pull-20261121-analysis-review.txt using
  less, with scp as the local-download option. Source review notes remain in the
  corresponding source-review.json. Await explicit D-146 analysis scope/spending
  approval. No spending-review installed, new model jobs, security acknowledgment
  or production publication. User review remains pending.
- **D-213 — Approve November 21 analysis and improve source-review readability.**
  After reviewing F-252's files, user says the source-review JSON is hard to read,
  asks for a more legible version next time, and says "else, go ahead and process".
  Approve the reviewed 79 topics / 84 threads, 200 planned calls and 240 total
  attempts, including the stated 40-call correction/synthesis contingency. Use
  subscription-only gpt-6.1-sol, two reply workers, snapshot-bound job/topic token
  ceilings under D-171 and the existing modest-overrun policy under D-173. Retain
  validated work on retries and never reset attempts or erase spending holds.
  Preserve all prior exclusions, Radbro, brief replies and source visibility.
  Prepare and validate the candidate content and publication proposal after
  analysis; security acknowledgment and production publication remain separate.
  Future user-facing source reviews must be plain text with short topic headings,
  recommendations and concise notes. JSON remains a machine-readable companion;
  give the readable filename for SSH access. Add that rule to CLAUDE.md now and
  provide a readable companion for the current source review as well.
- **F-253 — November 21 analysis started with persistent limits.** D-213 setup
  passes in work/pull-20261121-analysis/zforum.sqlite and its separate imports
  root. Exact reviewed 79 topics / 84 source threads, original snapshot hashes,
  all 25 non-staging tables and deferred baselines are preserved. Subscription
  authentication check passes. Installed spending-review.json binds 240 total
  attempts, twice each estimated upper job usage and 150% of each topic's upper
  estimate to the approved snapshots; the one provisional ZCG synthesis ceiling
  uses F-252's reviewed estimate. No holds or previous attempts at start.
  Analysis launched with a bounded 12-hour process at approximately 02:57 UTC;
  the first topic completed validation. Progress: work/pull-20261121-analysis.log
  and work/pull-20261121-analysis-status.mjs. No forum fetch or publication path
  is available to that runner. Operational plan records D-213 and the call limit.
  Readable source-review companion now exists at
  work/pull-20261121-source-review.txt, mode 0600, covering all 79 topics with
  headings, recommendations, concise notes and change counts. Inspected its
  rendered plain text. Future reviews use this presentation under CLAUDE.md.
  Derived expected candidate catalog: 332 topics / 15,024 records, comprising
  33 new, 46 updated and 253 retained topics. Preparation helper is syntax-checked
  but remains unexecuted until analysis completes. Publication not authorized.
- **F-254 — Preserve November 21 outputs and resume after one malformed reply.**
  At 06:39 UTC, 68 of 79 topics are analyzed, with 151 accepted calls and one
  failed attempt among 152 total. Job marks-59349-17-24 returned invalid JSON
  (offset 15148, expected comma or closing brace). Its measured usage is retained:
  42,005 input tokens including 29,312 cached, and 8,391 output tokens. The sibling
  batch completed successfully before the bounded runner exited; no calls remain
  in flight, no unknown usage and no spending holds. All accepted artifacts remain.
  Resume the same run under D-213's existing 240-attempt allowance, using the
  remaining 88 attempts for 49 planned missing jobs and contingency. Do not reset
  manifests, limits or holds, and do not regenerate accepted outputs. This is the
  first contingency attempt, not expanded scope or a new spending approval.
  Output/source spotchecks for all 68 completed topics are saved in
  work/pull-20261121-spotchecks.json; remaining comparisons follow completion.
  The final operational verification must account for this recorded failed
  attempt and its known usage, while still requiring all 200 planned accepted
  calls and all 79 validated candidates. Security acknowledgment and publication
  remain unauthorized.
- **F-255 — November 21 analysis complete; distinguish resume reuse in audit.**
  All 79 topics finished with 200 accepted jobs and 204 total attempts, within
  D-213's 240 limit. Besides F-254's malformed JSON, two summaries needed length
  corrections (403 and 420 characters versus 400) and one reply evidence span
  needed a verbatim-text correction. No unknown usage or spending holds.
  All 79 output/source comparisons are recorded. Prepared bundle stages into a
  separate full-catalog database with 332 topics / 15,024 records; public and
  personal tables remain unchanged. The final operational helper stopped because
  it classified summary-thread-59349's resume cache reuse as a prior-production
  summary. Manifest evidence shows one newly accepted summary request in this run
  and no duplicate request. Correct the helper to distinguish same-run cached
  outputs by their accepted job identity, assert that exact resumed summary and
  its usage, and keep the 200 accepted-job / 81 summary / 119 reply-batch checks.
  This corrects audit classification, not candidate content or approval scope.
- **F-256 — November 21 candidates verified and ready for publication review.**
  Final verification passes at 08:12 UTC: exact 79 topics / 84 threads, 81 summary
  jobs and 119 reply batches, 528 fresh assessments, 1,852 retained assessments
  and 188 dated originals. Total 204 attempts / 240 approved; 200 accepted, three
  validation rejections and one recorded malformed-JSON failure, all recovered.
  Usage: 5,626,721 input tokens including 2,265,600 cached; 1,103,932 output.
  No unknown usage or holds. Original baseline SHA, all 25 non-staging tables,
  eight local baseline accounts and the internal full-poll cutoff are unchanged.
  All 79 source/output spotchecks complete, including fee-criticism retractions,
  added election candidate, both active Radbro topics, brief replies and all six
  grouped ZCG threads. All 21 hidden records have null bodies and assessments;
  newly unavailable 45371/233 and 58656/334,341 expose no content.
  Prepared bundle stages in work/rehearsals/pull-20261121-90S6o7/zforum.sqlite.
  Expected publication: 332 topics / 15,024 records, 33 new, 46 updated, 253
  retained; 619 added visible records, five source edits and three newly
  unavailable records. Latest published refresh becomes 2026-11-21T02:35:27.235Z.
  Bundle work/pull-20261121-prepared.json is 116,326,125 bytes, SHA-256
  58f1258e652e4c751665e370595c6cb0791108e32b23673c157e6089af3f858b.
  Candidate digest fa42bc7de134635b264d27a281ec7dc80963532245d923d67959bc27cbc3c5f8.
  The scan has 141 formatting-character findings across eight posts: ordinary
  U+200B spaces in announcements and U+200D emoji joiners. All groups reviewed;
  none unresolved. Source and staged reports differ only in generated scan ID;
  the review is bound to the staged report digest
  db1ba00ca6c26db2fffbb00bf69c16f80bfff9b6e32018826555dce190bb82aa.
  No acknowledgment recorded, source commands executed or source links followed.
  Evidence: work/pull-20261121-final-verification.json, -spotchecks.json,
  -rehearsal.json, and work/release-20261121-content-review.json. Plain-text
  proposal: work/pull-20261121-publication-review.txt. Current and analysis plans
  now say verified-awaiting-publication-approval. All analysis processes exited.
  Recommend acknowledging the exact formatting findings and publishing, followed
  by live catalog/date/account/browser checks and backup-restore verification.
  Actual-app publication rehearsal, fresh production/storage checks, backup and
  atomic publication follow explicit approval. Production remains unchanged.
- **D-214 — Publish the reviewed November 21 content.** On November 22, user
  replies "ok let's publish!" to the explicit request to acknowledge the reviewed
  formatting flags and publish F-256. Authorize acknowledgment of those exact
  findings and publication of bundle
  58f1258e652e4c751665e370595c6cb0791108e32b23673c157e6089af3f858b,
  candidate fa42bc7de134635b264d27a281ec7dc80963532245d923d67959bc27cbc3c5f8.
  Rehearse against the full local catalog using the actual app, check current
  production baselines and storage, back up, publish atomically and verify the
  live catalog, accounts, displayed refresh date and backup restore. Preserve
  all deferred topics and user data. This is the reviewed content-only release;
  no additional forum fetch or model analysis is authorized or needed.
- **F-257 — November 21 local publication passes; prepare production storage.**
  D-214 local atomic publication succeeds with 332 topics / 15,024 records,
  unchanged personal tables and retained history. Current live API matches all
  299 baseline release identities. Production volume has 2.2 GiB free, including
  the inactive 585-MiB /data/transfers/pull-20261121-production.sqlite snapshot.
  Before publication, preserve that transfer copy in a gzip archive using the
  existing verified compression workflow: require empty WAL, unchanged size and
  mtime, and identical SHA-256 after decompression before removing the plain copy.
  Keep the archive, live database, backups and import history. This reversible
  storage preparation is within D-214; no paid volume expansion is required.
  Publication still compares the current baseline and preserves fresh user data,
  with a consistent safety backup created under the import lock before staging.
- **F-258 — November 21 content published; verify off-site restore locally.**
  Production atomic publication completed 2026-11-22T01:28:09.729Z on machine
  e823213f175598. All four transfer hashes matched. Safety copy retained at
  /data/backups/release-20261121-before.sqlite; 332 topics / 15,024 records /
  eight accounts. All 14 personal tables and prior history are preserved.
  Live API matches every rehearsal release. Health, authentication availability,
  origin, hidden posts, fee retractions, election edit and 15 sampled topics pass.
  Chrome 1600x1100 has no runtime exceptions; inspected live catalog, Radbro and
  new-topic screenshots. Refresh reads Nov 21, 2026, 02:35 AM UTC. Local preview
  server stopped. Storage compression preserves the original snapshot hash and
  saves 509,051,378 bytes. Production currently has 1.8 GiB free, while imports
  occupy 1,707,564 KiB and the database 657,268 KiB. A full restore exceeds that
  free space. Finish the authorized restore check locally: download the fresh
  off-site archive to a private production transfer file using existing credential
  handling, verify its hash, SFTP it to this workspace, verify and extract into a
  private temporary directory, then check schema/integrity/foreign keys, manifest,
  catalog identities and counts. Preserve the off-site object; remove only the
  temporary local extraction and remote download after verification. No additional
  service cost or credential transfer is needed.
- **F-259 — Restore data checks pass; use the durable acknowledgment record.**
  The fresh off-site archive downloaded with its exact expected SHA-256. Local
  extraction passed database integrity, foreign keys, schema/counts, manifest,
  every published release, unchanged cutoff and completed import checks. The
  extra acknowledgment-file assertion failed: writeImportPreview rescans after
  publication, assigns a new report ID and removes the obsolete acknowledgment
  marker. This is existing behavior; acknowledgeReview first records the durable
  review.acknowledgment event in audit-events.json, and publication-review.json
  retains the authorized digests. Adjust this operational restore check to assert
  exactly one acknowledgment event, matching the approved candidate and actual
  production publication report, plus the publication-review binding. Retain all
  database and archive checks. No application behavior or content changes.
- **F-260 — November 21 publication and off-site restore fully verified.**
  Fresh backup completed 2026-11-22T01:30:09.767Z at
  zforum/2026-11-22T01-28-45.085Z-f6de886c-ae74-4ddd-9982-a56779a38f9e.tar.gz,
  SHA-256 2ebda9ed2195fb235efbb593c5034c7ed9385f63f55dc4857fa5516adbc38ade,
  351,091,729 bytes. Downloaded from off-site storage, verified on production and
  locally, and fully extracted into a private local directory. Schema 11,
  integrity, foreign keys, manifest, 332 topics / 15,024 records / eight accounts,
  all published releases, unchanged full-poll cutoff, completed import and exact
  publication/acknowledgment audit bindings pass. Temporary extraction and remote
  archive download removed; off-site object and local archive remain. Production
  retains 1.8 GiB free. Final live health is OK. No additional model calls, source
  fetch or application-image change. Both plans now say published-and-verified.
  Evidence: work/release-20261121-{published,backup,offsite-backup,restored,final}.json,
  production-{verification,browser}.json, screenshots, transfer verification and
  final-space.txt. All bounded publication/verification processes and the local
  preview server have exited. Technical work is complete; user review is pending.

- **D-215 — Host isolated Sandlab staging on this server.** User requests a
  containerized dev/staging instance at https://sandlab.zenzcash.com with a
  Let's Encrypt certificate, without deploying to production. Use the dedicated
  sandlab branch/worktree based on aee05ce, the existing application Dockerfile,
  and a Caddy reverse proxy with persistent certificate storage and automatic
  renewal. Open this host's HTTP/HTTPS ports as needed. Seed an independent
  database from the already verified November 21 off-site backup, removing all
  accounts, credentials, sessions, recovery material, personal feedback/history
  and reading state before exposing it. Preserve published content and visibility
  restrictions. Use the staging hostname as both origin and WebAuthn RP ID.
  No production mutations, credentials, backup scheduler, forum fetches or model
  calls; override the production supervisor with the real server command. Caddy
  overwrites Fly-Client-IP with the connection peer to satisfy the existing trusted
  proxy contract; the application port is private to its isolated Docker network.
  Keep all staging deployment files in this branch and document rebuild, restart
  and persistence operations in ARCHITECTURE.md. Verify HTTPS, content, account
  flows, source isolation and restart persistence before handing over. The design
  changes discussed in chat remain subsequent work, not part of this setup.

- **F-261 — Sandlab staging deployed and verified.** The isolated sandlab
  checkout now runs the existing application image with Compose at
  https://sandlab.zenzcash.com. Let's Encrypt issued a trusted certificate
  (November 22, 2026 through February 20, 2027); Caddy persists ACME state and
  renews automatically. HTTP redirects to HTTPS. Host firewall allows 80/tcp,
  443/tcp and 443/udp; both services use restart-unless-stopped. The app runs as
  uid/gid 10001 with a read-only image, no capabilities, no published port and
  an internal-only network. Caddy replaces untrusted Fly-Client-IP headers.
  The externally initialized app_data volume is explicitly external in Compose
  so lifecycle commands do not confuse it with a Compose-created volume.
  Source: verified local off-site backup SHA-256
  2ebda9ed2195fb235efbb593c5034c7ed9385f63f55dc4857fa5516adbc38ade.
  Sanitized seed: schema 11, 332 topics, 15,024 posts, zero accounts; all 14
  personal/history tables empty. Compared hashes and counts of published,
  releases, current_posts, restrictions, source_revisions, renditions, source_pulls
  and topic_listings against the source; all match. Temporary unsanitized
  extraction removed after verification. No production credentials or model calls.
  Nine relevant deployment/seed tests pass. Docker build runtime smoke passes.
  Compose and Caddy validation pass. HTTPS health, catalog, robots/noindex,
  private-path 404s, production-origin rejection and spoofed-IP replacement pass.
  Real Chromium with a virtual authenticator passes browsing, registration,
  sign-out/sign-in, host-only Secure/HttpOnly/SameSite cookies, bookmark and
  session persistence across app restart, and test-account deletion, without
  runtime exceptions. The first probe used an incorrect cleanup API path;
  corrected the probe, removed its disposable account, and reran successfully.
  Inspected the rendered topics screenshot. Security review found no production
  data mount, exposed app/admin port, shared login scope or credentials in config.
  Public staging is excluded from search indexing; it has no access password or
  off-host backup. Source changes require rebuilding the app image. Main
  checkouts remain unchanged; no push, Fly deployment or redesign implementation.
  Operation commands are in ARCHITECTURE.md. Local evidence:
  work/staging-content-verification.json, work/sandlab-browser.json and screenshots.
  User review of the running staging site is pending.

- **D-216 — Protect Sandlab with server-local HTTP Basic Auth.** User requests
  HTTP Basic Auth using the password supplied in chat, with no password committed
  to the repository. Use username sandlab. Store only its bcrypt hash in a
  root-owned mode-0600 configuration file under /etc/zenzcash-sandlab, outside
  every checkout; mount it read-only into Caddy. Commit only the import/mount
  wiring and operating instructions, never the password or its hash. Protect all
  HTTPS application paths, keep HTTP-to-HTTPS and ACME certificate renewal working,
  and remove the Basic Authorization header before proxying to the application.
  Recreate only the proxy to add its mount. Verify missing/wrong credentials get
  401, correct credentials reach the site and APIs, and app health stays green.
  This supersedes the public-access statement in F-261. Production is unchanged.

- **F-262 — Sandlab Basic Auth enabled and verified.** Username sandlab; the
  user-provided password was hashed through Caddy stdin and never written to a
  file or command-line argument. Only the bcrypt hash is stored in the server-local
  /etc/zenzcash-sandlab/basic-auth file (root:root, 0600; parent 0700), outside Git.
  Compose mounts that specific file read-only with create_host_path disabled;
  Caddy imports it inside an all-path basic_auth block and strips Authorization
  before proxying. Only the proxy was recreated; the app was not restarted.
  Compose and Caddy validation pass. HTTPS homepage, health, account API, catalog,
  robots, an actual JavaScript asset, HEAD and POST requests all reject missing
  credentials with 401. Wrong username and wrong password also return 401.
  Correct credentials return 200 for the homepage, asset, health, account API,
  robots and all 332 catalog topics; WebAuthn remains available. HTTP still
  redirects with 308 to HTTPS; app internal health remains healthy. Scanned all
  tracked files and staging branch commit patches: neither plaintext nor hash is
  present. Security review: secret is outside the checkout and Docker build context,
  no shared application port or production changes, hash omitted from all evidence.
  ARCHITECTURE.md now documents authentication and credential rotation. User
  verification of the browser login prompt remains pending.

- **D-217 — Implement the agreed content-first redesign on staging.** User
  authorizes all ten agreed design changes and deployment only to Sandlab, with
  everything on a reversible branch. Create sandlab-content-first from 611fd8a;
  retain sandlab at that revision and tag the current app image
  zenzcash-sandlab:before-content-first-20261123. Implement expanded posts by
  default with a continuously available Next post action; compact metadata and
  secondary actions; full-width topic rows; directly visible, visually separate
  search/sorting/filter controls; summary-first topic pages; accessible citation
  previews plus real new-tab links; short new-point lists shown immediately;
  clearly labeled feedback; optional explained reframing; citations beside their
  existing supported claim units. Preserve provenance, original/rewrite choice,
  account flows, visibility restrictions, source links and existing filtering.
  Do not invent sentence-level attribution where stored data has only a larger
  cited unit; tighten future summary instructions without new model calls.
  Keep staging Basic Auth and all secrets outside Git. No production deploy,
  database migration, source fetch, AI spending or push. Verify behavior with
  focused tests, the repository gate and desktop/mobile browser checks, then
  rebuild only the staging app. Record exact rollback commands and results.

- **F-263 — Content-first redesign implemented and checked on its staging branch.**
  Full-width topic rows contain titles and descriptions. Search/sort/filter controls
  remain directly available in a distinct area (sidebar on desktop, bounded region
  after the summary on mobile topic pages). Summaries appear before new points and discussion;
  the first three new points are visible. Posts show their selected full-text
  version by default, with compact attribution and secondary feedback/AI notes
  below the text. Explicit three-state feedback labels replace ambiguous symbols.
  The sticky Next post action skips ahead, respects filtering/visibility, crosses
  lazy-load boundaries and reports the last post. Browser testing caught and fixed
  the previous post being selected again within the scroll-margin gap.
  Citation anchors open original-text dialogs without moving the reading position,
  restore focus on close, and support middle-click/new tabs. Question-description
  citations now accompany their supported text. Historical claim attribution is
  unchanged; future summary instructions request smaller supported claim units.
  No new AI analysis, source fetches, database changes or production deployment.
  Removed superseded avatar/thread-tab/disclosure styles and expansion state.
  Validation: scripts/check.sh passes (61 Rust tests, clippy, debug/release builds,
  251 Node tests); scripts/build-auth.sh passes; browser and passkey suites pass.
  Browser coverage includes desktop/mobile repeated Next, lazy boundary and final
  post, modal scroll/focus/Escape, real middle-click, expanded text, filtering,
  keyboard access, selected exports, privacy, account flows and cached deployment.
  Inspected screenshots of directory, summary, reading stream and citation dialog.
  Evidence: work/design-{gate,browser,passkeys}.log and work/screenshots.
  ARCHITECTURE.md records branch/image rollback instructions. Staging deployment
  verification and the user's visual review follow this implementation commit.

- **F-264 — Content-first branch deployed to Sandlab and verified over HTTPS.**
  Deployed implementation 4ec58a9 plus mobile summary-order fix b3bb9b0 by rebuilding
  only the Compose app. Running image is
  sha256:5b3648c2fc4b2d0d9f5fc9df6fda51dc5944697fa5aacb618fde4228c2b3fd92;
  app is healthy and the existing proxy was not recreated. HTTPS browser checks
  at 2026-11-23T01:02:40Z confirm 332 topics, expanded posts, summary first on
  desktop/mobile, open reading controls, citation preview preserving scroll, no
  horizontal overflow and zero runtime exceptions. Unauthenticated home, health
  and catalog requests return 401; authenticated health returns 200. Inspected
  final staging screenshots. Evidence: work/content-first-staging.json,
  work/content-first-staging-{1440,390}.png and work/design-deploy.log.
  Post-commit security review found no new issue: untrusted content uses the shared
  safe text renderer, citation links are constrained and new tabs use noopener;
  credentials and hash are absent from the commits. Production checkouts remain
  clean. The pre-redesign branch and local rollback image remain available with
  commands in ARCHITECTURE.md. No push or production deployment. User visual
  acceptance remains pending.

- **D-218 — Preserve features while reducing visual noise.** User rejects the
  stripped topic rows and apparently missing AI summaries. Correct the staging
  redesign on sandlab-content-first: restore visible post AI summaries alongside
  expanded full text; restore topic metadata, tags and keywords with secondary
  visual treatment; verify topic summaries and source/thread navigation remain
  available. Content-first means prioritizing content rather than deleting
  features. Preserve visible sorting/filter controls, Next post and citation
  previews. Clarification about which summary surface appears missing is pending;
  proceed with the verified regressions without changing data or production.

- **D-219 — Clarification: rewrites exist but are less common than expected.**
  User clarifies that the apparently missing summary was the full AI rewrite,
  then confirms some posts do have rewrites. Narrow the immediate correction to
  restoring explicit original-only labels removed by the redesign; do not change
  the already-neutral default, regenerate content, or execute D-218's speculative
  post-summary/metadata restoration in response to this clarified issue. The
  staging ZCG topic has 333 rewrites among 853 public posts, only four among the
  newest twenty. Distinguish an assessed post without a rewrite from an older
  post whose analysis was omitted. Keep Original/Re-write/Changes choice intact.

- **F-265 — Restore explicit rewrite-availability labels.** Original-only text now
  says "Original · no AI re-write available" when assessed, or "Original · this
  dated post has not been analyzed" for omitted analysis. Rewrite-first remains
  the default; stored preferences and individual version switching are unchanged.
  Focused coverage checks default rewrite selection, switching back and forth,
  and both original-only cases under both preferences. Repository gate passes
  (61 Rust tests, 252 Node tests, clippy/builds); full browser suite passes.
  Evidence: work/rewrite-label-{gate,browser}.log. No content regeneration,
  metadata restoration or production change. The rewrite criterion was explained
  from model/marks.md and site/js/rubric.js: model judgment of useful neutralization,
  with no fixed tone cutoff and no invented argument for pure taunts.
  Deployed 46082d5 to staging only. Authenticated browser verification at
  2026-11-23T03:40:37Z confirms the neutral default, one selected rewrite and four
  explicitly labeled originals on thread-59311, 332 topics, Basic Auth protection,
  citation behavior and desktop/mobile layout with no runtime exceptions. Inspected
  the mobile reading screenshot. Post-commit security review: static labels only,
  no new input handling, credentials or authentication changes. Staging checkout
  is clean; visual acceptance remains with the user.

- **D-220 — Make post boundaries independent of state and thread membership.**
  User reports purple rails apparently grouping multiple posts within a thread.
  The actual source is each new-in-window post's inset purple shadow, which joins
  visually across adjacent posts. Replace state-dependent vertical rails with
  separate post surfaces and neutral spacing. Newness is an explicit text badge;
  read state remains conveyed by its existing labeled action. State and text
  version must not look like enclosing discussion sections. Use labeled version
  controls without nested colored frames, show source-thread titles when mixing
  multiple threads, and retain bounded quote styling within each post. Preserve
  summaries, rewrites, original/diff choice, filters, feedback, saved/read actions,
  citation previews and Next post. Verify actual desktop/mobile and light/dark
  reading layouts before deploying only to staging on the existing branch.

- **D-221 — Explicit post containers with owned footers.** User confirms each
  post must be a visually separate unit and its feedback, AI analysis and other
  actions must sit inside that post's footer. Thin horizontal separators are
  insufficient. Apply the same container and footer structure irrespective of
  newness; inspect adjacent short posts as well as long originals and rewrites.

- **F-266 — Separate post containers and attached footers verified.** Each post
  now has a neutral border, background and gap from its neighbors. Feedback,
  analysis, save/read/listen and collapse controls remain inside its shaded footer.
  Removed joining purple newness rails, read-state rails and nested version frames.
  Newness is explicitly labeled with the selected day window; mixed-thread posts
  name their thread. Labeled version tabs and original-only status remain intact.
  Replaced the missing-glyph audio icon with Listen. Mobile header height is
  measured so signed-in navigation does not overlap sticky Next post.
  Validation: repository gate passes (61 Rust, 253 Node, clippy/builds), and the
  final browser run passes all previous workflows plus actual light/dark card
  separation, footer containment, no version rails and signed-in Next visibility.
  Inspected desktop/mobile light/dark screenshots and the original/rewrite control
  layout. Initial gate failed in an existing verifier test reading an empty PID
  file; unchanged retry passes. An interrupted browser run left its disposable
  server alive; identified/terminated its two process groups and reran cleanly
  rather than weakening assertions. Evidence: work/post-boundaries-gate-retry.log,
  work/post-boundaries-browser-clean.log, work/screenshots/post-boundaries-*.png.
  Saved pre-change image as zenzcash-sandlab:before-post-boundaries-20261123.
  No database, AI, source-fetch, password or production change.
  Deployed f1d3f03 to staging; HTTPS browser verification at
  2026-11-23T03:48:25Z passes post gaps/borders, attached-footer containment,
  absence of version rails, rewrite default/availability labels, citation preview,
  332-topic catalog, Basic Auth and mobile/desktop overflow checks. Inspected the
  deployed mobile view with adjacent short posts (one new and one older). Evidence:
  work/post-boundaries-staging.json and work/post-boundaries-staging-*.png.
  Post-commit security review found no new issue: thread names are escaped text,
  header sizing uses numeric DOM measurements, and auth/config are unchanged.
  Staging app healthy; checkout clean. User visual acceptance remains pending.

- **F-267 — Audit empty ZCG What's new against the deployed snapshot.** User asks
  whether the empty summary list and 186 seven-day posts are correct. Independently
  counted non-hidden posts from staging /data/zcg.json: 853 unique public post keys;
  trailing 1/3/7-day windows contain 12/91/186 unique posts. Endpoint is
  2026-11-21T02:32:35.229Z (snapshot fallback; last_pulled_at absent), not current
  time. Seven-day counts by source thread: 58515=57, 58566=0, 58571=31, 58610=0,
  58611=57, 58656=41. This grouped topic spans six forum threads. All twenty
  summary points have first_at between October 26 and October 31; all match the
  first/earliest cited post as required by the summary schema and validator.
  Therefore all three windows produce zero "new points" under current logic,
  even though six existing points cite posts in the seven-day window (p4,p7,p13,
  p15,p16,p19). This is not evidence of no recent developments. The label describes
  a narrower first-appearance filter than the user's activity-summary expectation.
  Source data evidence: work/zcg-newness-audit.json. Read-only investigation; no
  UI/data change, regeneration, forum fetch or deployment for this question.

- **D-222 — Restore useful author context; layout cleanup must preserve features.**
  User explicitly requires the circular author icon/name, visible forum-tenure
  badge and relative post date alongside the timestamp. Restore these in a
  cohesive header inside each post card, preserving anonymity/reveal behavior.
  Audit removed information against the sandlab baseline and restore directory
  metadata and thread navigation context in secondary positions rather than
  deleting it. Keep the current post/footer boundaries, rewrite choices, Next
  navigation and directly available controls. Stage, test and deploy only the
  staging branch; no source fetch, analysis spending or production changes.

- **F-268 — Restore author context and remaining removed metadata.** Post headers
  again contain a circular, stable-color initial avatar, author name, visible
  forum-tenure badge and relative date beside the absolute timestamp. Grouped
  header layout sits inside the existing post card. Anonymous mode masks icon,
  name and tenure together; revealing/hiding refreshes the complete header.
  Restored directory post/thread/participant counts, last-post time, account-age
  statistics, curated interest tags and keywords below the topic description in
  a secondary metadata footer. Restored thread post counts in the selector and
  internal navigation from source-thread links. Kept full-text defaults, rewrite
  tabs, summary/citation features, post footers and directly available controls.
  Validation: repository gate passes (61 Rust, 254 Node, clippy/builds), targeted
  tests cover explicit years/months/unknown tenure, 28-days-ago labels, anonymity,
  source navigation and directory metadata. Full browser suite passes including
  visible circular avatars/badges on desktop/mobile and reveal/hide behavior.
  Corrected one newly written test's expected category to match the existing
  curation file (Protocol, not Governance); no product data changed. Inspected
  mobile post headers and desktop directory screenshot. Evidence:
  work/author-context-{gate,focused,browser}.log and work/screenshots.
  Deployed 0107118 to staging. HTTPS browser verification at
  2026-11-23T15:27:42Z passes visible circular avatars, tenure badges and relative
  dates, post/footer containment, rewrite defaults, citation previews, Basic Auth,
  332 topics and mobile/desktop overflow checks with no runtime exceptions.
  Inspected deployed mobile screenshot with actual "6 years" and "9 months"
  badges. Evidence: work/author-context-staging.json and corresponding PNGs.
  Security review: restored metadata is rendered as text, avatar classes derive
  from a bounded hash, anonymous headers omit identity/tenure, and no auth or
  secret changes were made. User visual review remains pending.

- **D-223 — Persistent narrow-window controls and optional question exploration.**
  User approves the restored context and requests reading controls remain usable
  at a minimum width when the browser narrows. Preserve the side panel on wider
  windows instead of moving it out of view at 1050px. Phone-width treatment is
  being clarified (open pinned panel versus side column with horizontal scrolling).
  Rename Choose a question to Explore the main questions and collapse the overall
  question section by default. Preserve individual question/argument state and
  the topic overview. Keep the sorting/filter controls open and directly usable.
  Implement and verify only on the existing staging branch.

- **D-224 — Restore subtle text-version backgrounds; proceed with pinned phone controls.**
  User requests calming blue behind AI rewrites and an unhighlighted or subtly
  distinct original. Apply the tint only to the text-version region inside the
  post, retaining labels and the separate post/footer boundary without rails.
  With no reply yet to the phone-layout preference, proceed with the stated
  assumption of an open pinned panel at phone widths, and a minimum-width side
  panel on wider windows. Keep all three requests in scope for staging verification.

- **F-269 — Persistent controls, optional question exploration and rewrite tint.**
  Reading controls retain a minimum 240px side column through tablet widths;
  at 700px and below they stay open in a pinned, internally scrollable panel.
  Next-post navigation and anchor offsets account for the pinned panel. The
  question section is now Explore the main questions, collapsed on topic entry
  and retaining its open state during control changes. Individual questions,
  arguments, citations and the topic overview remain available. Rewrite text
  gets a subtle blue background in light and dark mode; original text keeps the
  normal card background. Labels and per-post footers remain intact.
  Validation: full repository gate passes (61 Rust, 254 Node, clippy/builds),
  targeted summary/topic tests pass (19), and the final browser suite passes.
  Width checks cover 320, 390, 700, 701, 800, 1024 and 1280px, including visible
  controls, minimum width and no horizontal overflow. Keyboard disclosure,
  retained state, exact theme tint colors and next-post behavior are checked.
  Inspected rewrite-blue screenshots in mobile light and desktop dark mode.
  Evidence: work/narrow-controls-{unit,gate,browser-final}.log and
  work/screenshots/rewrite-blue-*.png. Deployment verification follows.
  Deployed bed6b62 to staging only. HTTPS browser verification at
  2026-11-23T19:16:51Z passes visible minimum-width controls at 1440, 800, 390
  and 320px, collapsed question section, rewrite tint, preserved author context,
  card/footer containment, citation previews, Basic Auth and no overflow or
  runtime exceptions. Inspected the deployed mobile screenshot. Evidence:
  work/narrow-controls-staging.json and corresponding PNGs. Security review:
  UI-only changes retain text rendering and identity masking; no new input
  boundaries, dependencies or credentials. Commit identity matches repository
  configuration. Production unchanged; user visual review remains pending.

- **D-225 — Clarify summary cues, selections and navigation on staging.**
  User requests hidden-age profiles included by default, a visible explanation
  of summary citation colors, and more direct access to Explore the arguments.
  Use an explicit summary action opening the question/argument disclosures;
  retain collapsed main questions on entry. Explain original-text AI tone
  bands with labeled swatches, including unassessed, separately from truth or
  argument quality. Change fresh defaults and pre-hidden-age migrations to
  include hidden ages while honoring explicit saved include/exclude choices.
  Investigate the 1/3/7-day summary discrepancy for thread-58906 and explain the
  existing timestamp rules without running analysis or changing published data.
  Show bulk selection state based on selected posts, remove the standalone
  reframing note and its UI toggle, restore reading position after login-page
  navigation, and compact reading-control label/help layouts. Preserve other
  analysis and the existing stored-settings API. All implementation and
  deployment stays on sandlab-content-first; production remains unchanged.

- **F-270 — Audit thread-58906 summary windows and improve reading usability.**
  Read the existing staging publication without fetching forum data or running
  AI jobs. thread-58906 uses snapshot fallback 2026-11-21T02:33:14.033Z as its
  window endpoint. The 1/3/7-day windows contain 8/32/85 public posts and 0/0/2
  existing summary points. The two qualifying points are p22 (first_at
  2026-11-14T05:28:04.657Z) and p25 (2026-11-17T11:58:14.191Z). The build assigns
  first_at from the first listed citation's forum timestamp, and whatsNew
  filters that timestamp, not later supporting citations or analysis time.
  No window-specific summary is generated. Explain this rule visibly in
  What's new and its help text; retain published content and counting semantics.
  Audit evidence: work/thread-58906-newness-audit.json.
  Fresh defaults and legacy migrations include hidden-age profiles; explicit
  saved v7 choices still round-trip unchanged. Add the summary's tone-color
  legend and one-click argument access, retaining collapsed questions on entry.
  Bulk controls show full/partial/empty selection and update after individual
  checkbox changes or clearing. Remove the standalone reframing disclosure and
  its toggle, preserving raw analysis and the stored settings contract. Compact
  filter headings place help beside labels and options in two columns.
  Login detours capture page/sidebar position and open post details; returning
  through browser history or Back to reading restores these for the same
  release, including direct post routes. Match disclosure labels so changed
  account filters do not transfer state to another kind of note.
  Focused tests initially exposed two remaining assertions of the old hidden-age
  default; updated those cases to explicitly request exclusion, retaining their
  expected exclusion messages. Focused tests and final browser suite pass.
  Browser coverage includes desktop/phone login return with exact coordinates,
  open footers, history forward/back, explicit saved age exclusion, label/help
  alignment, argument access and persistence, and light/dark selection colors.
  Inspected desktop summary, compact sidebar, phone layout, dark selection
  states and restored phone post footer. Full gate and staging verification
  follow. Evidence: work/summary-usability-{focused,browser-final}.log,
  work/reading-return-unit.log and work/screenshots.
  Extend return capture to non-topic pages and their disclosures, covering the
  How to use page's Zamagotchi sign-in detour as well. Full gate passes (61 Rust,
  258 Node, clippy/builds); Node suite passes again after this extension. A browser
  rerun exposed a pre-existing cache-test race reading document.body before it
  exists. Made its polling predicate tolerate the loading document while still
  requiring the same exact expected error text; browser verification reruns.
  Final browser rerun passes, including non-topic return and the cache check.
  Deployed 3d3021a to staging only. HTTPS browser verification at
  2026-11-24T02:03:42Z passes hidden-age default, visible legend, direct argument
  access, selection states, login return, existing citation previews, retained
  full posts and author context, and overflow checks at 1440/800/390/320px.
  Reconfirmed thread-58906's exact 8/32/85 post and 0/0/2 point counts in the UI.
  Basic Auth remains required; the authenticated app is healthy, 332 topics are
  present and no runtime exceptions occurred. Inspected deployed desktop/phone
  summary screenshots. Evidence: work/summary-usability-staging.json, matching
  PNGs and work/summary-usability-deploy.log. Security review found no new
  untrusted HTML, selector interpolation, authentication changes or committed
  secrets. Reading-return state stays in browser memory and requires matching
  topic release before restoration. Commit identity matches configuration.
  Production is unchanged; user visual review remains pending.

- **D-226 — Unified Saved and browser-wide return positions.**
  User requests Saved contain both saved topics and saved posts, and clarifies
  that Back must restore position on every Zenzcash page, not only login detours.
  Add account-owned topic bookmarks with save/remove controls and separate
  Topics/Posts sections under Saved. Use the existing authenticated, CSRF-checked
  API patterns and an additive schema migration; preserve existing account and
  post data, back up staging before migration, and document schema-aware rollback.
  Replace the login-only return slot with per-history-entry snapshots, including
  loaded post counts, selected text versions, disclosures and filter/view state.
  Preserve return state across reload/external navigation within the tab without
  persisting credentials or account responses. Keep directory/back-to-reading
  convenience links working. Implement, test and deploy only on the staging
  branch. User also requests a short collaborator summary and explanation of
  desktop/mobile checks; include both in the final response.

- **F-271 — Account-owned saved topics and additive schema 12.**
  Added topic bookmarks independently of existing saved posts. The account API
  returns only its own saved topic ids; writes require the existing session,
  CSRF and same-origin protections, reject unknown body fields and invalid ids,
  and cap each account at 1000 topic bookmarks. Removal remains possible when a
  topic is no longer published. Parameterized writes are atomic and account
  deletion cascades. Schema 12 adds one table without rewriting existing rows.
  Staging sanitation supports both schema 11 backups and schema 12, verifying
  that topic bookmarks are removed with other personal data. The full gate
  passes: 64 Rust and 265 Node tests, including schema migration/preservation,
  reopen persistence, account isolation, authenticated route boundaries and
  staging privacy. Evidence: work/saved-history-gate.log. Keep this backend
  revision as a schema-12-compatible UI rollback baseline; older schema-11
  images cannot open the migrated database. Back up staging before deployment.
  Backend commit cd21511 security review found no auth bypass, interpolated SQL
  or committed secrets. Identity/signing match the checkout configuration.

- **F-272 — Unified Saved UI and per-entry browser return state.**
  Saved now contains distinct topic and post lists with independent removal;
  topic headings expose Save topic with a clear sign-in route for guests.
  Browser Back/Forward restores each history entry separately, including repeated
  visits to the same URL, loaded post batches, chosen versions, filters,
  disclosures and sidebar position. Tab-scoped session storage preserves UI
  state through reloads and cross-origin departures; account responses and
  credentials are excluded. Invalid/unavailable storage produces an explicit
  notice. Published-release and visibility checks prevent restoring stale topic
  state. Existing directory and Back to reading links retain their behavior.
  Full repository gate passes (64 Rust, 265 Node). Broad browser regression and
  the dedicated Saved/history suite pass, including authenticated save/remove,
  reload persistence, guest sign-in, topic-to-topic and non-topic navigation,
  repeated URLs and leaving the site at desktop/phone widths. Older browser tests
  now create fresh visits where they intentionally require initial pagination;
  reload preservation is tested independently. Inspected Saved phone layout and
  restored desktop reading screenshots. Evidence: work/saved-history-gate.log,
  work/saved-history-regression-browser.log,
  work/saved-history-browser-final.log and work/screenshots.
  The backend-only revision cd21511 is the compatible UI rollback baseline;
  ARCHITECTURE documents migration backup and the preserved rollback image.
  Deployment and HTTPS verification follow; production remains unchanged.
  Deployed UI revision 03720fb to staging only. Preserved schema-12-compatible
  rollback image zenzcash-sandlab:before-saved-navigation-20261124 from cd21511.
  Server-local before/after migration backups pass SQLite quick_check. Counts
  remain 2 accounts, 1 saved/read post, 15024 current posts and 332 published
  topics; schema 12 adds an initially empty saved_topics table. Evidence:
  work/saved-history-{before,after}-migration.json and protected local backups.
  HTTPS verification at 2026-11-24T02:34:18Z passes general Back restoration,
  reload restoration, guest Save topic sign-in and rejected unauthenticated
  writes, plus prior summary/filter/selection/citation behavior. Layout checks
  pass at 1440/800/390/320px; return checks pass at desktop/phone widths with
  exact scroll coordinates. Basic Auth remains required and the app is healthy.
  No browser runtime exceptions. Inspected the deployed phone screenshot.
  Evidence: work/saved-history-staging.json, matching PNGs and deployment log.
  Post-commit UI security review found no untrusted HTML, account data persisted
  in navigation snapshots, auth bypass or committed secrets. Commit identity and
  signing match configuration. These are automated Chrome viewport checks and
  screenshot reviews, not physical-device testing. User visual review remains
  pending. Collaborator summary should lead with the reading/navigation benefit
  and follow with concrete examples, using plain language and a short paragraph.

- **D-227 — Previous post and simpler reading filters.**
  Add Previous post beside Next, following the visible reading order and skipping
  hidden/nonmatching posts, with clear first/last boundary feedback. Replace Any
  chips with checkbox-only filters: an empty Tone, Argument support or Posts
  selection means unrestricted; selecting options narrows that group. Settings
  version 8 makes the changed empty-selection meaning explicit. Migrate prior
  all-selected groups to empty and preserve narrower selections, account-age
  choices and other saved preferences. Old empty groups become unrestricted as
  requested. Remove the Highlights and author identities group and its other
  controls, leaving a simple Hide author names checkbox; retain existing post
  analysis/feedback and saved display preferences. Implement/test/deploy on
  sandlab-content-first only, preserving a current-image rollback. Check desktop
  and phone layouts, filter clearing, both navigation directions and boundaries.
  User additionally requests colored source-tag names correspond to Tone filter
  names. Use Good — restrained, Moderate — pointed and Bad — adversarial or
  attacking in the legend, drawing Good/Moderate/Bad from the filter vocabulary.
  Source colors and tooltips must use the same effective tone as the filter,
  including a material harsh passage lowering the overall tone category.

- **F-273 — Previous post, checkbox filters and consistent tone tags.**
  Previous/Next share the same current-post detection and matching-post order;
  both remain visible at phone widths and announce first/last boundaries.
  Removed Any chips. Empty tone/support/post-type selections now impose no
  restriction; settings v8 and the authenticated preferences API record this
  changed meaning explicitly. Old all-selected groups migrate to empty and
  specific selections, hidden-age exclusion and other preferences remain intact.
  History snapshots use the same migration. Removed the highlights group and
  its extra toggles, retaining Hide author names and existing post features.
  Legend names are shared with Tone filters; source colors/tooltips and filtering
  now share effective tone including material harsh passages. No AI reruns.
  Full gate passes: 64 Rust, 269 Node, builds and clippy. Tests enumerate filter
  subsets/migrations and overall/peak tone combinations. Initial failures came
  from incomplete citation fixtures, the lightweight DOM's missing checked
  property, and shared age-fixture mutation; corrected those inputs/assertions
  without weakening behavior expectations. Browser click detection now accepts
  the button's child text span while retaining viewport/occlusion checks.
  Broad browser and separate Saved/history suites pass. Previous/Next work in
  both reading orders and at boundaries; clearing each group restores the exact
  matching count. Inspected desktop controls/legend and phone post navigation.
  Evidence: work/reader-simplify-gate-final.log, work/reader-simplify-browser.log,
  work/reader-simplify-history-browser.log and work/screenshots.
  Preserved the previous image as before-reader-simplify-20261124 and created
  /data/before-reader-simplify-20261124.sqlite in the staging data volume.
  ARCHITECTURE documents preference conversion for rollback without discarding
  account/bookmark data. Staging deployment and HTTPS verification follow.
  Commit bcdac57 security review found no new untrusted HTML, authentication
  bypass, unvalidated settings acceptance or committed secrets. Identity/signing
  match configuration. The first container build exited 143 before deployment;
  the existing app stayed healthy. A bounded retry succeeded. Initial deployed
  HTTPS checks passed at 2026-11-24T03:07:10Z, including filtered Previous/Next,
  clearing groups, matching tone names and existing Saved/Back behavior.
  Screenshot inspection caught horizontal overflow inside the controls panel
  at 320px even though the page-wide overflow check passed. Stack each group's
  options vertically at phone widths and assert panel scrollWidth <= clientWidth
  across 1280/1024/800/701/700/390/320px. Broad browser rerun passes with that
  stronger assertion. Evidence: work/reader-simplify-browser-final.log.
  Deployed phone-layout follow-up 004535b. Final HTTPS verification at
  2026-11-24T03:09:17Z passes all requested changes at 1440/800/390/320px,
  including internal controls-panel overflow, Previous/Next under each applied
  filter, exact match-count restoration on clearing, and matching legend names.
  Prior Saved/login/history/reload/citation behavior still passes; no runtime
  exceptions, Basic Auth still required, app healthy with 332 published topics.
  Inspected final 320px deployed screenshot: no clipped filter labels or inner
  horizontal scrollbar, both post navigation buttons visible. Evidence:
  work/reader-simplify-staging.json, matching PNGs and
  work/reader-simplify-deploy-final.log. CSS follow-up security review has no new
  findings; identity/signing match configuration. Database remains schema 12;
  the verified pre-update backup is intact. Production remains unchanged.
  User visual review is pending.

- **D-228 — Peer access to main questions and main arguments.**
  User proposes placing Main Questions and Main Arguments side by side so each
  side's arguments are easy to scan. Clarification is pending on two content
  columns versus two adjacent section buttons. Preserve existing published
  question/argument text, citations and detail; no new analysis. Also explained
  where browser checks live, that the agent writes/extends them using the existing
  Chrome harness, and that screenshots are separately inspected under CLAUDE.md.

- **D-229 — Information icons must close on a second click.**
  User reports that filter help remains over the options after clicking its icon
  again. Pinning currently closes but hover/focus CSS immediately keeps the text
  visible. Make click-close explicitly dismiss hover/focus preview until a fresh
  intentional hover/focus or another click. Retain keyboard/Escape behavior and
  pinned help across redraws. Add actual browser coverage of repeated mouse and
  touch clicks, pointer departure, keyboard use and reachable underlying options;
  implement and deploy the fix to staging while the summary-layout clarification
  is pending.

- **D-230 — Responsive paired questions and arguments.**
  User prefers side-by-side desktop but asks for a phone recommendation. Proceed
  with paired rows: question/context on the left, existing short attributed
  positions on the right; stack each question immediately above its arguments on
  phones and narrow layouts. Show these short summaries by default, with the
  whole section collapsible. Keep question context and supporting evidence in
  separate native disclosures, retaining their stored state and all existing
  citations, related-question links and detailed fields. Explore the arguments
  should expose the concise overview rather than expand every detailed analysis.
  This updates the earlier initially-collapsed main-questions layout to the new
  requested quick comparison. No new summaries, source imports or AI spending.

- **F-274 — Help icons close while hovered or focused.**
  Click-close now dismisses both pinned and hover/focus display. Pointer departure
  and blur do not undo dismissal; a fresh pointer entry/focus or click can show
  help again. Escape remains supported. Unit tests cover repeated toggles, initial
  pin states and dismissal/re-entry; the real Chrome suite passes mouse clicks,
  emulated phone touch taps, keyboard Enter, pointer departure and reachable
  underlying options. Inspected the closed phone-help screenshot. Evidence:
  work/filter-help-unit.log, work/filter-help-browser.log and
  work/screenshots/filter-help-closed-{1280,390}.png. Staging deployment follows.
  Deployed c389727 and verified HTTPS mouse/touch/keyboard dismissal at
  2026-11-24T03:17:59Z. The app remains healthy and Basic Auth protected. Security
  review found no new issues; commit identity/signing match configuration.

- **F-275 — Paired question and argument overview.**
  Existing question descriptions and attributed positions now form paired rows.
  At 1100px and wider, question/context is left and arguments are right; narrower
  layouts place each question immediately before its arguments. The concise
  overview starts open on fresh topic visits and remains collapsible. Context
  and supporting points/evidence retain separate native disclosures and stored
  state; source citations, related/next-question navigation and every existing
  detail field remain available. Explore the arguments opens the overview without
  expanding all supporting analysis. No content regeneration or database change.
  Full gate passes (64 Rust, 270 Node, builds/clippy); focused render checks and
  broad browser regression pass. Geometry assertions include 1280/1100/1099/800/
  390/320px with visible arguments, pairing, internal and page overflow checks.
  Inspected desktop and phone screenshots. Help toggling remains covered with
  actual mouse/touch/keyboard events. Evidence: work/summary-pairs-gate.log,
  work/summary-pairs-focused.log, work/summary-pairs-browser-final.log and
  work/screenshots/summary-pairs-{1280,390}.png.
  ARCHITECTURE now describes the layout and where browser checks are specified.
  Preserved c389727's deployed image as before-paired-layout-20261124 for rollback
  while retaining the help fix and settings v8. Final staging verification follows.
  Separate Saved/history browser suite passes after the layout change, including
  repeated URLs, deep loaded posts, reloads and leaving/returning to the site.
  Deployed ab39221 to staging only. HTTPS verification at
  2026-11-24T03:26:17Z passes pairing/visibility at 1440/1100/1099/800/390/320px,
  help-icon second-click/tap dismissal, keyboard operation, filter/navigation
  behavior and all previous summary/citation/login/history checks. No runtime
  exceptions; Basic Auth remains required, app healthy and catalog still 332
  topics. Inspected deployed desktop and 320px screenshots. Evidence:
  work/summary-pairs-history-browser.log, work/summary-pairs-staging.json,
  matching PNGs and work/summary-pairs-deploy.log. Post-commit security review
  found no new untrusted HTML, identity bypass or committed secrets. Identity
  and signing match configuration; production unchanged. User visual review
  remains pending.

- **D-232 — Compact the whole topic page and clarify included filters.**
  User extends D-231 to the rest of the topic page, including supporting evidence
  and individual posts. Use 14px evidence/summary copy and 15px post text with
  tighter line height and spacing, compact headers and footers, while retaining
  avatars, attribution, rewrite backgrounds, all content and reachable controls.
  Empty v8 category lists already mean unrestricted, not excluded. Display an
  unrestricted group with every option checked, and toggle from that effective
  selection. Narrow saved selections remain honored; clearing the last choice
  resets a group to all, retaining the earlier clear-means-no-filter behavior.
  Explain that behavior in help. No settings format or server change is needed.
  Verify default full inclusion, exclusion/reinclusion, saved subsets, desktop/
  phone rendering and open evidence. Commit and deploy staging only with rollback.

- **D-231 — More compact question/argument overview.**
  User wants supporting points/evidence folded by default and smaller dark-gray
  argument explanations so more questions fit on screen. Fresh topic views
  already initialize evidence disclosures closed; explicitly verify this before
  any overview action. Preserve intentional open sections when using Back, as
  previously requested. Reduce explanation text and spacing within the paired
  overview, keep argument/question titles distinct, and retain the full text and
  citations. Use a readable gray in light mode and its lighter counterpart in
  dark mode. Scope typography changes to the overview, not forum post text.
  Test desktop/phone sizes and deploy on staging only with a rollback image.

- **F-276 — Compact question and argument explanations.**
  Overview explanations now use 14px gray text with 1.4 line height, smaller
  argument headings and tighter row padding/spacing. Full explanations and
  citations remain; forum post typography is unchanged. Supporting evidence
  already starts folded on fresh visits; browser checks now explicitly verify
  that before any overview action. Intentional disclosure state still survives
  Back. Desktop/phone browser regression and the full gate pass (64 Rust,
  270 Node); inspected light/dark screenshots at 1280px and 390px.
  Evidence: work/compact-summary-browser.log, work/compact-summary-gate.log,
  work/screenshots/compact-summary-{light,dark}-{1280,390}.png. Preserved the
  current staging image as before-compact-summary-20261124 for rollback.
  Deployed 791973b to staging only. HTTPS verification at
  2026-11-24T03:36:54Z passed compact typography in both themes and folded evidence,
  paired/stacked layouts without overflow at 1440/1100/1099/800/390/320px, and
  existing filter, help, citation, Previous/Next and history checks. Inspected
  deployed desktop/light and phone/dark screenshots. App healthy; Basic Auth
  remains required, catalog still 332 topics, no runtime exceptions. Evidence:
  work/compact-summary-staging.json, matching PNGs and compact-summary-deploy.log.
  Post-commit security review found no new issues or committed secrets; identity
  and signing match configuration. Production unchanged; user visual review
  remains pending.

- **F-277 — Compact topic content and visibly inclusive filter defaults.**
  Summary, What's new and expanded supporting evidence use 14px copy; original
  and rewritten post bodies use 15px/1.5. Reduced card, header, quote and footer
  padding while preserving avatars, dates, author tenure, all text/citations,
  blue rewrite backgrounds, distinct post boundaries and sticky navigation.
  Unrestricted category groups display all checkboxes checked. Unchecking removes
  that category; rechecking restores it; clearing the last resets the group to all.
  Existing v8 empty lists and saved subsets keep their meanings. Matching status
  explicitly says “All N posts included” when all posts match. Updated help text.
  Exhaustive render checks cover every category subset and toggle; desktop/phone
  browser checks verify defaults include all posts, category exclusion/reinclusion,
  compact typography, open evidence and retained navigation. Inspected light/dark
  desktop/phone evidence and post screenshots. Full gate passes (64 Rust, 270 Node).
  The first browser run hit the existing 60-second watchdog without an assertion
  failure; the expanded suite passes with a bounded 90-second watchdog, with no
  assertions removed. Evidence: work/compact-topic-{focused,browser,gate}.log and
  work/screenshots/{compact-evidence,rewrite-blue,post-boundaries}-*.png.
  Rollback image: zenzcash-sandlab:before-compact-topic-20261124.
  Deployed 1898ce4 to staging only. HTTPS verification at
  2026-11-24T03:48:43Z passes all-checked defaults/full inclusion, compact posts and
  expanded evidence, light/dark typography, 1440/1100/1099/800/390/320px layout,
  filters, help, citations and history/navigation. Inspected deployed desktop
  evidence and phone rewrite screenshots. App healthy, Basic Auth required,
  332 topics and no runtime exceptions. Evidence: work/compact-topic-staging.json,
  matching PNGs and work/compact-topic-deploy.log. Post-commit security review
  found no new issues or committed secrets; identity/signing match configuration.
  Production unchanged. User visual review remains pending.

- **D-233 — Merge the reviewed staging changes into main.**
  User approves the current staging result and explicitly requests merging to
  main. Preserve the reviewed sandlab-content-first history and existing local
  main work; integrate origin/main's separate historical documentation commit
  before publishing main with a normal push. GitHub CI runs checks only, with no
  deployment job. This request does not deploy or publish content to production.
  The reviewed application passes 64 Rust and 270 Node tests plus desktop/phone
  browser and authenticated staging checks. Verify the merged tree, identity,
  credential boundaries and required checks before updating main and pushing.

Historical entry from origin/main commit 98d6e6d, retained during D-233's merge.
Its original D-181 identifier overlaps the independently maintained server log.

- **D-181 — Push the complete current repository to GitHub.** Following the
  migration, user explicitly requests that the Zforum repository be fully pushed.
  Publish all current main commits with a normal fast-forward push; retain the
  intentionally local-only identity backup branch under D-163's privacy decision.
  Existing research-prototype-final tag already matches GitHub. Worktree is clean;
  main is 30 commits ahead and zero behind after fetching origin. Diff whitespace
  and common credential-pattern checks pass. Private ignored development data and
  credentials remain on the migrated server. Synchronize the server checkout with
  the published main afterward; no production deployment is requested.

- **D-234 — Deploy the reviewed main updates to production.**
  User explicitly requests redeployment after pushing the site updates to GitHub.
  Fetched origin; main matches origin/main at 6e69a1d. Deploy this reviewed design,
  Saved topics and navigation work to Fly zencash, preserving production content
  and accounts. Run the full deployment gate and Saved/history browser checks,
  preview against a separate full-catalog database, and create a verified local
  production backup before the additive schema-12 migration. Production startup
  also requires an offsite backup before opening/migrating SQLite. Verify live
  health, assets, full catalog, account preservation and desktop/phone rendering.
  Old schema-11 images cannot open schema 12; do not blindly roll back the image
  or restore an old database over subsequent account changes. No forum downloads,
  analysis spending or content publication are included in this deployment.

- **F-278 — Production deployment preflight for D-234 passes.**
  Full check-deploy gate passes: 64 Rust and 270 Node tests, auth build, runtime
  smoke, general desktop/phone browser checks and passkeys. Separate Saved/history
  browser checks pass. Fresh production backup has schema 11, 332 topics, 15,024
  posts and 8 accounts. Downloaded private backup matches the server's verified
  compressed copy (SHA-256 b321d0723c02d09b1050a1b2cebb73f03a8d9ca8a37ba3d249a28876ae1f1720).
  Retained server backup: /data/backups/deploy-20261124-before.sqlite.gz.
  Local migration to schema 12 preserves every row in all 29 existing tables;
  saved_topics is empty. Actual localhost server passes complete release-ID and
  15-topic content checks, catalog/refresh/auth checks and desktop/phone browser
  checks. Inspected screenshots; no runtime exceptions or horizontal overflow.
  The old release helper referenced a removed layout selector; updated only that
  scratch helper to the current post navigation and reran successfully. No product
  tests or assertions were weakened. Evidence: work/deploy-20261124-*.
  One healthy production machine in sjc retains its current volume; previous image
  is deployment-01M76NZQD6YFP03KXNCGBTN30F (schema-11 only). Execute the same remote
  build/rolling deployment as scripts/fly-deploy after its gate and machine checks,
  already completed here. Docker context excludes private work, data and secrets.
  Account endpoint review found existing session/CSRF/origin checks and bounded,
  parameterized writes; no new security issues identified.

- **F-279 — D-234 production deployment is live and verified.**
  Fly deployed image deployment-01M85VKDZPHJQ861C9GWPH873K to the existing sjc
  machine e823213f175598 (version 12), retaining its volume, origin and secrets.
  Source application is reviewed main 6e69a1d; runtime asset digest is
  6a8e28ea5b7bff472d6c89062be24295999f24763267b977dc6807c4373223b8.
  Startup offsite backup completed 2026-11-24T04:08:41.102Z before schema migration:
  zforum/2026-11-24T04-07-11.991Z-c94d6384-ab78-4039-8fa7-85340c1bc374.tar.gz,
  SHA-256 e75712aa5a07ab019d552deebeb29c4d0226bae834531511e8796d10e47b6f6f.
  Public health and Fly checks pass. Production now uses schema 12; transactional
  fingerprints prove all 29 existing tables exactly match the fresh predeployment
  backup, including 8 accounts, 332 topics and 15,024 current posts. The added
  saved_topics table is empty. Integrity and foreign-key checks pass.
  Public API verification checks all release IDs, 15 sampled topics, hidden-body
  handling, auth availability/origin and exact runtime shell. Production Chrome
  checks pass at desktop and phone sizes with no runtime exceptions; inspected
  both screenshots. Content refresh remains November 21 02:35 UTC, correctly
  reflecting the latest content pull rather than this application deployment.
  Server has 1.7 GiB free after startup backup cleanup. Local preview stopped;
  no content imports or model calls performed. Evidence and private backup
  references: work/deploy-20261124-final.json and adjacent deployment artifacts.
  Documentation-only commit security review found no secrets or new issues;
  configured identity/signing retained. User visual verification remains pending.

- **D-235 — Remember the agreed branch, staging and deployment workflow.**
  User explicitly asks to persist the agreed workflow: start each new change on
  a fresh branch from the latest main, implement and test on staging, obtain user
  review, then merge into main when ready for release. Deploy main separately via
  the Deployer tmux session; a merge is not a production deployment or deployment
  authorization. Put this standing instruction in CLAUDE.md, which AGENTS.md
  directs all coding agents to read. This approved documentation update is being
  prepared on docs/development-workflow from current main; no site deployment.

- **D-236 — Start November 24 content pull with fresh discovery.**
  User requests the next pull of latest forum data after the verified application
  deployment. Keep the deployment checkout on main; record this work on fresh
  content/pull-20261124 from current main in the staging worktree under D-235.
  Obtain a consistent fresh production snapshot under the import lock, verify
  its hash, integrity, schema and live published release IDs, then run listing-only
  discovery locally. Compare activity against each topic's published snapshot;
  review new topics and prior deferrals. Preserve Radbro, brief replies, grouped
  membership, existing history limits, accounts and saved topics. Present a
  readable concrete download proposal before full histories under D-166; analysis
  spending and publication remain separate approvals. No model calls, production
  content changes or checkpoint advancement are included in discovery.
  Private operational artifacts remain under /home/sandsharks/zforum/work/pull-20261124.

- **F-280 — November 24 discovery verified; propose 67 topics for download.**
  Fresh local production snapshot verifies schema 12, 332 topics, 15,024 records,
  8 accounts, no active import, SQLite integrity/foreign keys and every live
  release ID. SHA-256 9890a2ad0bc61748beaf9b4d7628397c526529a84f8404a829845ef15fd4616d.
  Server transfer copy is retained, hash-verified, as
  /data/transfers/pull-20261124-production.sqlite.gz; local private copy and
  compressed archive are work/pull-20261124-production.sqlite and .sqlite.gz.
  Discovery through 2026-11-24T05:23:29.875Z used two matching twelve-page passes:
  24 listing requests, no retries, rate limits or model calls; 320 source threads,
  316 grouped candidates and one configured music exclusion (20456).
  Recommend 67 topics / 72 source threads: 36 existing topics with activity newer
  than their own published snapshots and 31 new-to-site topics, including revived
  histories. Priorities: 43 high, 24 normal. Listings show 184 positive count
  differences in existing selections and 280 posts in new selections; these are
  not verified new-reply counts or model-cost estimates. Include new Radbro 54755;
  retain unchanged Radbro 53598/58709/59311 and all six ZCG members. Brief replies
  remain included. Short ambiguous new topics 59549/59567/59569 need original-text
  relevance review before any proposed model work. Preserve partial histories.
  Defer 235 candidates without newer listed activity (relative to individual
  snapshots, not initial deployment). Retain 13 prior scope deferrals:
  8,16488,29765,34554,40744,56460,56891,57228,58858,59199,59330,59457,59462.
  Welcome 8, price 16488 and viewing 34554 have newer listings; disclose rather
  than call unchanged. Price now lists 7,485 versus 7,441 published records.
  Also propose deferring newly surfaced standalone June user-award thank-you
  56485 (four posts). This does not omit brief replies inside selected threads.
  Readable proposal: work/pull-20261124-selection-review.txt. Machine companions:
  work/pull-20261124-{candidate-comparison,recommendations,proposed-selection,
  current-plan}.json. Discovery review resides in work/imports/discovery-
  6926adf9-932e-46e4-b09d-e97c229d7ee0/selection-review.json; parsed SHA-256
  25743437a106bd43f8035014a6fda3cc7086817440681d5cbadffbfe1eefbf4a.
  Scope/schema, releases, grouped membership, exclusions and unchanged snapshot
  hash checks pass. No full history downloads, import run, cutoff advancement,
  production mutation or analysis calls. Await D-166 download selection, then
  present the separate D-146 analysis/spending review. Documentation-only commit
  security review found no secrets or new issues; configured identity retained.

- **D-237 — Approve the November 24 download proposal.**
  User says "ok yes" to F-280's exact 67-topic download scope: 36 existing and
  31 new-to-site topics, 72 source threads, including new Radbro 54755, all six
  ZCG source members and brief replies. Retain the 14 explicit deferrals, music
  exclusion and existing history limits. Bind to discovery review SHA-256
  25743437a106bd43f8035014a6fda3cc7086817440681d5cbadffbfe1eefbf4a and verified
  production snapshot SHA-256
  9890a2ad0bc61748beaf9b4d7628397c526529a84f8404a829845ef15fd4616d.
  Download into a separate local draft, validate sources, inspect new/changed
  originals and produce readable source and per-topic analysis/cost reviews.
  This approval does not authorize analysis model calls, security acknowledgment
  or publication. Keep the deployment checkout and production data unchanged.

- **F-281 — November 24 sources verified; analysis proposal ready.**
  D-237's exact 67 topics / 72 source threads downloaded to the separate local
  draft in 8.39 minutes. Run 08bd759e-5f97-43cc-b3f9-b70b565e7bd8 used 234 thread
  and 238 profile requests, zero retries/rate limits and zero model calls.
  All 26 non-staging tables exactly match the verified production snapshot,
  including accounts, saved_topics, published content and history. Snapshot hash
  and full-poll cutoff remain unchanged. Draft integrity/foreign keys pass:
  schema 12, 332 published topics, 15,024 published records, eight accounts.
  Selected snapshots contain 2,282 records / 2,262 visible posts. All 20 hidden
  records have null body fields. Additions: 459 originals, of which 352 were
  posted after the prior site refresh and 107 are earlier backfill; one arrived
  after discovery. There are five raw-text edits and one metadata-only change.
  Newly unavailable 59420/3 must be reconciled at publication. Text edit 59420/27
  removes private-message screenshots after moderation; do not restore them.
  Other text edits add election candidates (59350/2), change the React Native
  module license from MIT to Apache-2.0 (59428/1), add image links (59153/2), and
  revise an RPC-experience description (59478/2).
  Bounded source excerpts inspected for all 67 topics; recommend analyzing all,
  including Radbro, brief replies, and community posts after resolving ambiguous
  titles. Source notes preserve pending outcomes, release-candidate/experimental
  status, grant service periods, unresolved licensing, reported claims, and the
  iOS memo applicant's independence from Zignal/no adoption commitment. Keep
  existing source visibility restrictions and all approved deferrals.
  Proposed work: 69 summary/section/synthesis jobs plus 87 reply batches for 389
  posts = 156 base calls; proposed total allowance 188 attempts (32 contingency
  for failed/invalid output and additional synthesis merges, not planned retries).
  Retain 1,797 accepted assessments; 76 dated originals remain readable and feed
  summaries without individual analysis. Empirical planning range from 1,428
  measured accepted requests: 3,240,430–5,261,418 input tokens including cached
  input, 576,673–1,016,964 output tokens, 226–405 minutes with two reply workers.
  One final synthesis size is unknown until sections exist; its estimate is
  provisional. Ranges exclude retry tokens and are not guarantees; dollar cost
  and subscription quota are unknown. No API-key billing proposed.
  Readable, wrapped reviews: work/pull-20261124-source-review.txt and
  work/pull-20261124-analysis-review.txt; JSON companions and fetch-verification
  retain exact per-topic membership, costs and preservation checks. Six source
  formatting flags across two retained posts are invisible spacing/emoji joining;
  no security acknowledgment or publication approval has been manufactured.
  Await explicit D-146 analysis scope/spending approval before any model job.
  Evidence remains private under work/pull-20261124*. Documentation-only commit
  reviewed without secrets/security findings; identity/signing retained.

- **D-238 — Approve a small quota-measurement batch before the full analysis.**
  After asking how much weekly quota F-281 would consume, the user says "ok lets
  go for it" to the proposal to run a small first batch, measure quota impact and
  estimate the remainder. Interpret this as the calibration batch, not approval
  of all 156 calls/188 attempts. Select three representative reviewed topics:
  thread-59428 (edited React Native grant, 2 jobs), thread-59500 (expanded community
  infrastructure discussion, 5 jobs), thread-59543 (new client dashboard, 2 jobs).
  Authorize 9 planned calls with an 11-attempt total ceiling; retain F-281's
  per-job twice-upper and per-topic 150%-upper token anomaly controls. Keep the
  original 67-topic fetch intact and isolate only these three frozen snapshots.
  Use the configured gpt-6.1-sol subscription runner, two reply workers, no new
  downloads and no API-key billing. Preserve accepted artifacts for later reuse;
  stop after this batch and present measured quota change and revised estimate
  before requesting any remaining-scope approval. No publication is authorized.
  A read-only Codex app-server account/rateLimits/read call at 06:33:30 UTC shows
  52% of the weekly window used, reset 2026-11-25T00:42:23Z. Capture quota again
  immediately before/after model work. Whole-account percentage changes include
  concurrent use and integer rounding; do not claim exact attribution or derive
  a false fixed tokens-per-percent conversion. Never consume reset credits.

- **F-282 — November 24 quota pilot complete; full analysis still unapproved.**
  D-238's three isolated topics completed in approximately 14 minutes: nine
  accepted calls, zero retries/rejections/failures, zero unknown-usage calls and
  no spending holds, within the 11-attempt ceiling. All three candidates pass
  the canonical identity, source, artifact and rebuilt-site validation. Usage:
  189,393 input tokens (including 57,216 cached) plus 57,060 output tokens.
  The source backup hash still matches F-281; all 26 non-staging tables match
  the baseline, including accounts, published data, history and cutoff. Database
  integrity/foreign keys pass. No publication or reset credit was used.
  Output spot-checks preserve the Apache-2.0 edit and unresolved underlying SDK
  licensing, ZecLens census/benchmark limits, and infrastructure-discussion
  corrections, competing positions and unsettled outcomes. Eight human-review
  flags in the longer discussion retain limits from unverified financial inputs,
  contested characterizations, unavailable images or links, and metaphor
  interpretation; no missing evidence was invented or independently verified.
  Weekly quota reads 53% used at 06:35:25 UTC immediately before the pilot,
  53% at 06:49:12 after completion, and 53% at 06:50:10 on follow-up: zero
  displayed percentage-point change, 47% remaining, same reset November 25 at
  00:42:23 UTC. This does not establish zero consumption: integer resolution,
  possible reporting delay and whole-account concurrent use prevent precise
  attribution or a reliable extrapolation of the full pull's weekly percentage.
  Preserve the paid artifacts under work/pull-20261124-pilot/imports/
  08bd759e-5f97-43cc-b3f9-b70b565e7bd8 for reuse. Verification and raw quota reads
  are private work/pull-20261124-pilot-verification.json and quota-{before,after,
  followup}.json. Both pilot and current plans now say pilot-complete-awaiting-
  remainder-approval. The unchanged original fetch still has all 67 topics.
  Remaining proposal: 64 topics, 147 planned calls, up to 179 additional attempts
  (188 total including nine already used), 3.07–4.97 million input and
  0.532–0.942 million output tokens, approximately 213–382 minutes. Final ZCG
  synthesis size remains provisional; retries are not included in token/time
  estimates. Recommend continuing with quota monitoring, subject to explicit
  remaining-scope/spending approval; publication remains a separate approval.

- **D-239 — Approve the remaining November 24 analysis.**
  After F-282 and an explanation that the pilot completed three topics while
  64 still need analysis, the user says "Okay, let's go ahead and do it."
  Approve those remaining 64 topics and 147 planned calls, with at most 179
  additional attempts / 188 total including the nine accepted pilot calls.
  Reuse and validate all pilot artifacts against the original frozen snapshots;
  never reset their attempt history. Preserve the full approved 67-topic scope,
  source restrictions, brief replies, Radbro inclusion and original deferrals.
  Use the configured subscription runner with two reply workers and the existing
  per-job/per-topic spending controls. Monitor weekly quota; do not consume reset
  credits or use API-key billing. Estimates remain 213–382 minutes and the F-282
  token ranges, with final ZCG synthesis size provisional. Prepare the complete
  publication review after analysis and validation. This approves analysis only;
  security acknowledgment and production publication remain separate controls.

- **F-283 — November 24 full analysis launched with pilot reuse and quota checks.**
  D-239 preparation creates work/pull-20261124-analysis/zforum.sqlite and its
  imports directory from the original frozen 67-topic draft. The source-transfer
  boundary checks all snapshots/settings; the three pilot candidates are checked
  against their exact original snapshots and carry all nine attempts unchanged.
  The full spending review binds all 67 topics and 188 total attempts; 179 remain
  at launch. No source fetch or publication path is available to this runner.
  Analysis started November 24 at 07:02 UTC under the shared import.lock, with
  an eight-hour outer bound and the existing 15-minute per-call bounds. The
  subscription-only runner checks quota before starting and before new calls
  when its last reading is over 15 minutes old. It refuses unavailable quota
  without using reset credits. Plan: work/pull-20261124-analysis-plan.json;
  execution status: work/pull-20261124-analysis-execution.json; log:
  work/pull-20261124-analysis.log. Status command: node
  work/pull-20261124-pilot-status.mjs work/pull-20261124-analysis-plan.json.
  The run helper recomputes unspent attempts from manifests on every resume;
  never rerun prepare-analysis or reset its spending policy/history.
  At 07:50 UTC, 15/67 topics are complete, 34 calls accepted, one rejected
  exact-quotation attempt corrected successfully, and one call running. No
  failed calls, unknown usage or holds. Quota reads 54% used at 07:02/07:18,
  and 55% at 07:34; this is whole-account usage, not exact run attribution.
  Output spot-checks for completed topics are recorded privately in
  work/pull-20261124-output-spotchecks.json. After all topics finish, run the
  prepared review-results helper to validate artifacts, source preservation,
  hidden bodies, retained assessments, pilot identity, 26 protected tables and
  the expected catalog, then create the readable results review/prepared bundle.
  The rehearse helper stages that bundle in a separate full-catalog database
  without publication or security acknowledgment. Both helpers are syntax-checked
  but have not yet run against completed results. Editorial review, scan findings
  review and publication approval remain outstanding; production is unchanged.

- **F-284 — November 24 analysis and isolated staging complete; publication pending.**
  D-239's remaining analysis finished at 11:34 UTC after starting at 07:02,
  approximately 4 hours 32 minutes in addition to the pilot. All 67 topics / 72
  source threads pass canonical candidate validation: 156 accepted model calls,
  163 total attempts including the nine reused pilot calls, within 188 approved.
  Seven rejected attempts corrected successfully: four citation-order failures,
  one claim-count limit, one exact-quote failure and one quote/context failure.
  No process failures, unknown usage, spending holds or allowance extensions.
  Usage is 4,185,747 input tokens (1,609,472 cached subset) and 807,804 output.
  Weekly usage displayed 54% at full-analysis launch and 73% at completion,
  leaving 27%; whole-account readings include concurrent use and reporting
  imprecision, so the 19-point change is not exact forum-pull attribution.
  No reset credit or API-key billing was used.
  Final checks preserve source text/segments, all 20 hidden records' null bodies
  and analysis, 1,797 retained assessments, 76 dated originals and all three
  pilot outputs/attempt histories. There are 389 fresh post assessments. All 26
  protected analysis-database tables match the baseline, including eight accounts,
  saved data, published data, history and the full-poll checkpoint; integrity and
  foreign-key checks pass. The original production-backup hash is unchanged.
  All 67 overviews/points and 510 uncertainty flags were reviewed against source
  notes, with targeted original-text checks; unavailable evidence stays qualified.
  In particular, 59420/3 stays hidden and 59420/27's removed private-message
  screenshots are absent from its updated source and regenerated assessment.
  Source note 58105 was corrected after reading post 10: it explicitly reports
  full recovery after about ten days; the suspected AML trigger remains uncertain.
  The complete prepared bundle stages successfully into a separate full-catalog
  database at work/rehearsals/pull-20261124-5WoMSi/zforum.sqlite. All 24 protected
  tables outside source-pull bookkeeping remain unchanged; integrity/foreign keys
  pass. This is staging only, not a published/rendered application preview.
  Expected catalog: 363 topics and 15,483 records, comprising 31 new topics,
  36 refreshed and 296 retained. Added posts total 459: 351 in-window, one just
  after discovery and 107 historical backfill. Five source edits, one metadata
  change and one newly unavailable post are reconciled. Radbro/brief replies and
  all six grouped grants threads remain included; original deferrals remain.
  Latest published-content refresh would become 2026-11-24T06:12:04.955Z;
  the selected pull leaves full-poll cutoff 2026-11-06T03:51:56.235Z unchanged.
  The exact staged scan has 16 repeated formatting flags across 56890/25
  (zero-width spaces) and 58656/169 (emoji joiner). Full originals and flagged
  excerpts reviewed; no unresolved findings. Pattern review does not establish
  absence of every possible injection or semantic error. Neither security
  acknowledgment nor publication approval has been recorded or inferred.
  Bundle SHA-256: 42f12d731e72c65c8f167e6806693a9eb6f8799f1baa5add9f304d8d885ce190.
  Private review artifacts: work/pull-20261124-publication-review.txt (concise
  proposal), -results-review.txt/.json (detailed outputs), -final-verification.json,
  -rehearsal.json, -prepared.json and work/release-20261124-content-review.json.
  Current/analysis plans now say ready-for-publication-review. Next, request
  approval for the exact reviewed formatting findings and content publication;
  after approval, rehearse actual application publication, verify fresh production
  state, back up, publish atomically through the established staging/deployer
  workflow and verify live data/date/accounts/browser behavior and backup restore.
  No application image change is required for this content-only update.

- **D-240 — Approve November 24 content publication and reviewed scan acknowledgment.**
  In response to F-284's concrete proposal to acknowledge the 16 ordinary
  formatting flags and publish the prepared 67-topic update, the user says
  "go ahead". Authorize the exact bundle with SHA-256
  42f12d731e72c65c8f167e6806693a9eb6f8799f1baa5add9f304d8d885ce190,
  candidate digest a67e92aca1b45662271cbe14515aec1968633c482919bb35495e3b40a83fe65a,
  and reviewed staged report f16a7ed02f6c3ee4ab82028a940ac1a63e59c3d60d70ce71b889f4a67d6b4c86.
  Rehearse actual application publication, preserve staging authentication and
  accounts, reconcile the approved branch into main, and perform production
  publication through the deployer tmux session after fresh baseline and backup
  checks. Verify the live catalog/date, account preservation, browser behavior
  and backup restore. No new source downloads, model calls or application-image
  changes are needed or authorized by this publication step. Identical findings
  may be acknowledged under the production staging scan's new report identity
  only after verifying exact source/candidate digests and findings equality.

- **D-236 — Post a ClickUp recap after each task work session.**
  User designates the Zenzcash ClickUp channel “Msg from Codex” for Codex and
  explicitly authorizes a summary after every work session involving ClickUp
  tasks, so both collaborators can follow progress remotely. Save this as a
  standing instruction in CLAUDE.md and send a recap of this session. Summaries
  should name tasks, explain actual changes and verification, and identify
  blockers or next decisions. Distinguish recommendations, implementation,
  merging and deployment; include relevant task links and omit credentials.
  No separate permission is needed for these authorized session recaps.

- **D-241 — Preserve old production snapshots compressed to make publication space.**
  Preflight finds only 1.6 GiB free on the production data volume. Before the
  authorized publication backup, gzip the three unused November 12/13/16 transfer
  snapshots and November 12/13/16 pre-publication backups. Require empty WALs,
  verify decompressed SHA-256 against each original, and verify unchanged original
  size/mtime before removing only the redundant uncompressed file. Retain every
  backup in verified compressed form; do not touch the live database or imports.
  This bounded storage preparation uses the existing approved backup-preservation
  procedure and avoids increasing the provisioned volume. Record reclaimed space.
  The merge also preserves the independently recorded D-236 ClickUp instruction;
  its identifier collision with this pull's D-236 is historical, not supersession.

- **D-242 — Recover interrupted staging bookkeeping before publication retry.**
  The isolated local publication/API/browser checks pass. In the read-only
  staging container, default Node heap exhaustion occurred before database writes;
  streaming row hashing and an explicit 1280 MiB heap resolved that limit.
  The subsequent staging attempt stopped with SQLite disk I/O error 6410 during
  recordSource; the container needs a writable SQLite temporary directory. The
  original exception was masked by a second rollback error. An explicit resume
  then refused the incomplete pending run's identity, before further staging.
  Production remains unpublished. Preserve the interrupted staging database,
  verify personal/public tables against its pre-import backup, and atomically
  restore only import bookkeeping and source-pull/revision tables from that
  backup. Preserve the existing backup, accounts, saved data and published content.
  Retry the same approved bundle with SQLITE_TMPDIR under /data and an explicit
  heap limit. Keep production's first attempt guarded by the same settings;
  do not bypass candidate identity, baseline checks or the exact scan acknowledgment.

- **F-285 — November 24 publication rehearsal and Sandlab verification pass.**
  The actual app on the isolated full-catalog database serves all 363 expected
  release IDs and the November 24 06:12 UTC refresh date. API checks cover retained
  Radbro, the new Radbro topic, new grant topics, retractions, hidden posts and the
  removed screenshots. Desktop 1600x1100 and phone 390x844 browser checks pass
  without runtime exceptions; screenshots were visually inspected. The first
  browser run used a catalog card title where the detail page uses its longer
  headline; correcting that expected value preserved the existing assertions.
  D-242 recovery restored only staging import/source tables and verified all
  personal/public/history tables against the backup, preserving both accounts.
  The retry using a writable SQLite temp directory and explicit Node heap passed
  publication, all 15 personal-table checks and all four prior-history checks.
  Sandlab now serves the exact 363 rehearsal releases with authentication available
  for its own origin; external unauthenticated requests still receive 401.
  D-241 compressed all six named snapshots, verifying decompressed hashes and
  retaining ownership; production free space increased from 1.6 to 3.7 GiB.
  Production still has the 332 reviewed baseline releases and matching runtime,
  import-transfer and content-review code hashes. A transient Fly tunnel timeout
  before publication was retried successfully. Main incorporates the approved
  branch and concurrent workflow documentation. Publication will run from main
  in a dedicated deployer tmux window with a fresh backup, exact bundle/scan
  checks, the import lock and bounded execution; no model calls or image rebuild.
  Private evidence uses the work/release-20261124 prefix, including local and
  staging publication, API/browser, recovery, storage and transfer reports.

- **F-286 — November 24 production publication and backup restore verified.**
  D-240 publication completed at 2026-11-24T12:07:11.723Z: 31 new topics and
  36 refreshed, with 296 retained (363 topics, 15,483 posts, schema 12).
  All 15 personal tables, including eight accounts, are unchanged; all four
  prior release/rendition/source-history tables are preserved. Production serves
  the exact rehearsal releases and latest content refresh 2026-11-24T06:12:04.955Z.
  The internal full-poll cutoff remains unchanged for this selected pull.
  Live API checks pass for authentication, runtime identity, retained and new
  Radbro, new grants, corrections, withdrawals and hidden/removed source material.
  Desktop 1600x1100 and phone 390x844 browser checks pass without runtime
  exceptions or horizontal overflow; catalog and phone screenshots were inspected.
  The existing application image and production machine are unchanged.
  A first Fly connection stopped on terminal job control before import began;
  its failure log is retained. Running the bounded tmux command with foreground
  timeout and stdin from /dev/null resolved that connection issue. Publication
  and the subsequent backup command both completed with exit status zero.
  Fresh pre-publication recovery copy: /data/backups/release-20261124-before.sqlite.
  Offsite backup completed at 2026-11-24T12:09:17.735Z, key
  zforum/2026-11-24T12-07-44.237Z-70d619aa-1c22-4634-b854-7d75355a2709.tar.gz,
  SHA-256 576374b87af58638423be5a242597ff6d20ef5a897c318ba7909d58ab3bf2f1c.
  Download and actual temporary local restore passed: database integrity,
  all published releases, accounts, import artifacts and the exact D-240 scan
  acknowledgment are preserved. Temporary extraction was removed after checking.
  Final production volume: 9.8 GiB total, 7.9 GiB used, 1.5 GiB available (85%).
  Earlier compression reclaimed space, but new recovery/transfer artifacts consume
  some of it; 3.7 GiB was the pre-publication measurement, not current free space.
  Private final evidence: work/release-20261124-final.json and the matching
  published, production-verification, production-browser, offsite-backup and
  restored reports. Pull plans now record published-verified rather than awaiting
  approval. No additional model calls or application build were needed.

- **D-243 — Start November 28 pull with fresh production discovery.**
  User requests another content pull. Start content/pull-20261128 from current
  main in the staging worktree after fetching upstream (no incoming main changes).
  Obtain a fresh consistent production copy under the import lock; verify hash,
  integrity, schema and live release IDs. Run listing-only discovery locally and
  compare each candidate with its own published snapshot, including new topics
  and previous deferrals. Preserve Radbro, brief replies, grouped membership and
  existing history limits. Present a readable download proposal under D-166 before
  fetching histories; analysis spending and publication require their separate
  reviews. No model calls or production content/checkpoint changes at this stage.
  Private artifacts use /home/sandsharks/zforum/work/pull-20261128.

- **F-287 — November 28 discovery verified; propose 128 topics for download.**
  Fresh production snapshot: schema 12, 363 topics, 15,483 posts, eight accounts,
  no active import, integrity/foreign keys valid and every live release matching.
  SHA-256 845103d37fc66e96eb554931b4eb1b4c989c49e1c9df6323eb028e062b76b430.
  Remote transfer copy is retained compressed at
  /data/transfers/pull-20261128-production.sqlite.gz; local archive and database
  use work/pull-20261128-production.sqlite[.gz]. Verified decompressed hash before
  removing only the redundant remote uncompressed transfer. Preflight space was
  1.7 GiB; the retained archive is 122,908,717 bytes.
  Discovery through 2026-11-28T07:11:33.578Z used two matching fourteen-page
  passes: 28 requests, no retries/rate limits/model calls, 370 source threads,
  366 grouped candidates and configured music exclusion 20456.
  Recommend 128 topics / 133 source threads: 88 existing with activity newer
  than their own published snapshots and 40 new-to-site; 90 high/38 normal
  priorities. Include new Radbro 53916 and updates 54755/58709, brief replies,
  all six grouped ZCG threads and existing history limits. New discussions cover
  grants elections/minutes, wallets, security, migration, governance and tooling.
  Ambiguous 59698 and extraordinary-claim 59672 require original-text relevance
  checks before proposing any model work. Titles are not verified factual claims.
  Existing selections show 365 positive listed-count differences and new selections
  list 277 posts; these are not verified reply counts or token estimates. Zingo-PC
  45359 lists 150 versus 11 retained, including 137 previously omitted historical
  posts; preserve its opening-and-latest-10 scope rather than backfilling that gap.
  Defer 220 candidates without newer listed activity relative to individual
  published snapshots, retain 14 prior deferrals, and propose four more:
  41213 promotional music, 53515/59668 standalone Thanksgiving threads, and
  59725 price-prediction page. Existing content is retained, not deleted.
  Canonical selection validation passed on a disposable writable database copy:
  its registration dry run rolls back writes and therefore cannot run against
  the read-only baseline. The initial read-only attempt failed explicitly;
  no live or baseline content changed. Hash and cutoff remain unchanged.
  Readable review: work/pull-20261128-selection-review.txt. Machine companions:
  work/pull-20261128-{candidate-comparison,recommendations,proposed-selection,
  current-plan,discovery-verification}.json. Discovery packet:
  work/imports/discovery-871fc896-6b5a-452a-b0c6-5da33d040bf8/selection-review.json,
  parsed SHA-256 656689a4ff65c0647e6c21b0c5b93f89c69e0c74c03309cdba27bafe638b2ea9.
  Await D-166 download selection; D-146 analysis/spending review follows actual
  source comparison. No full histories, model jobs or production publication.

- **D-244 — Refresh recommendations and complete this pull through deployment.**
  User approves proceeding all the way to deployment with review material afterward,
  then directs a new forum scan because the previous recommendation is stale:
  "make a new recommendation by looking at what's changed and follow that".
  This explicitly moves the remaining selection, analysis/spending and publication
  reviews to after completion for this pull; do not ask again at routine checkpoints.
  Continue this unmerged pull branch. Take a fresh verified production snapshot,
  refresh listing discovery, record the revised recommendation, fetch only that
  scope, and inspect originals before choosing analysis work. Keep prior scope
  deferrals, Radbro, brief replies and partial/grouped history constraints.
  Compute and record a finite attempt allowance from actual jobs before starting
  analysis, retain spending guards and paid results, and use subscription usage
  only. Review exact scan findings and outputs; acknowledge only findings actually
  resolved by review under this authorization, never pretend the user saw them.
  Rehearse and verify on staging, merge into main, publish via deployer tmux with
  fresh backups, check live API/browser/accounts/date, and verify offsite restore.
  Provide readable source, analysis and publication review files after completion.
  This is a task-specific instruction, not standing approval for future pulls.

- **F-288 — Refreshed November 29 selection: 137 topics under D-244.**
  Fresh verified production snapshot has the same SHA-256 as November 28:
  845103d37fc66e96eb554931b4eb1b4c989c49e1c9df6323eb028e062b76b430,
  schema 12, 363 topics, 15,483 posts and eight accounts, matching all live releases.
  Discovery through 2026-11-29T07:43:34.410Z uses two matching fourteen-page passes,
  377 source threads / 373 grouped candidates and one configured exclusion.
  Follow revised scope: 137 topics / 142 source threads, 91 existing and 46 new;
  priorities 96 high/41 normal. Compared with F-287 add existing 58105,59298,59512
  and new 54674,54886,59737,59743,59744,59753. Defer new general welcome/help
  thread 59757 consistently with welcome 8. Retain other prior deferrals, Radbro,
  brief replies, the six-member ZCG group and Zingo-PC's partial history.
  Keep 217 candidates without newer listed activity and 19 explicit deferrals
  untouched. Listed differences (388 existing; 329 new-topic posts) are not
  verified new-reply counts or analysis estimates. Canonical scope validation
  passes on a disposable copy. Use work/pull-20261129 artifacts; preserve the
  November 28 proposal as historical. Initial weekly subscription usage is 1%
  used; ordinary usage is available, with no reset credits or API billing.
  D-244 authorizes following this updated recommendation without another selection
  checkpoint. Download into a separate local draft, inspect originals and produce
  readable reviews before bounded analysis. Production remains unchanged.

- **D-245 — Preserve four old backups compressed for the authorized publication.**
  Production has 2.2 GiB free after the fresh snapshot. Preserve the four unused
  pre-publication databases from November 16b, 18, 21 and 24 in gzip form before
  the next publication needs fresh backup, import and restore-transfer space.
  Require each WAL to be empty; verify decompressed SHA-256, unchanged original
  size/mtime and preserved ownership before unlinking only the redundant plain
  file. Do not touch the live database, source history or offsite backups. This
  follows D-241's verified compression procedure within D-244's deployment scope.
  F-288 timestamp correction: the exact refreshed discovery cutoff is
  2026-11-29T07:43:34.349Z, as recorded in the frozen packet (not .410Z).

- **F-289 — November 29 originals and finite analysis plan reviewed.**
  All 137 selected topics downloaded successfully into run
  c277c69d-3b20-4288-bb2a-d6dea9fcbb93, with zero model calls and no production
  content changes. Read originals/excerpts and wrote readable source notes for
  every topic. Defer newly discovered 41618: substantive material is from May
  2022 and the two November 28 bumps add no substantive update. Retain brief
  replies in current discussions and Radbro. Analyze 136 topics (91 existing,
  45 new; 141 source threads), preserving grouped membership and partial history.
  Selected sources contain 538 additions, seven raw edits and five newly
  unavailable posts; hidden bodies remain null. 458 additions postdate the last
  site refresh; 80 are earlier originals. The pipeline's different per-topic
  analysis windows count 459 in-window additions and 79 backfill originals.
  Reuse 2,213 prior reply assessments. Plan 138 summary/section jobs and 159
  reply batches, 297 calls total. Empirical estimates: 5.63–8.80M input tokens,
  0.87–1.63M output tokens and 360–671 minutes, with uncertainty, not guarantees.
  Review special attention: disputed AI-assisted accusations (59549), grant
  declines, pending features, unverified mathematical/security claims (59672),
  explicit Tachyon auditing correction (59726), and payment-gap tracker limits
  (59737). External claims are attributed, not independently verified.
  Readable files: work/pull-20261129-source-review.txt and
  work/pull-20261129-analysis-review.txt. D-245 compression succeeded; all four
  backups retained with verified content and production now has 4.0 GiB free.

- **D-246 — Execute refreshed analysis within 357 total attempts under D-244.**
  Follow the reviewed 136-topic recommendation using the user's task-specific
  instruction to revise the recommendation and carry it through deployment,
  with reviews afterward. Set a finite total allowance of 357 attempts: 297
  planned jobs plus 60 contingency attempts. An attempt is one actual model
  invocation; a retry may be needed for a timeout or output rejected by schema
  or source validation. Headroom is not a target. Preserve per-job twice-upper
  and per-topic 150%-upper token guards, snapshot binding, all paid outputs and
  attempt history. Use ordinary subscription quota only; no API billing or
  reset credits. This records the operator's bounded plan under the user's
  authorization, not a claim the user reviewed these newly computed numbers.
  Prepare an isolated analysis database, then run bounded analysis. Inspect
  held work and exact output/security findings before any acknowledgment or
  publication. Continue staging, main merge, publication and backup verification
  under D-244 after the gates pass; deliver reviews afterward.

- **F-290 — November 29 bounded analysis running; publication preflight verified.**
  Isolated setup at work/pull-20261129-analysis/zforum.sqlite preserved all 26
  non-import tables and the full-poll cutoff. The scoped policy binds 136 topics
  and 141 source threads to the reviewed source hashes, with zero initial calls
  and the D-246 limit of 357 total attempts. Analysis started at 08:06 UTC in
  tmux forum-analysis-20261129, bounded to 18 hours; the wrapper records its exit
  status and preserves attempts/results for a guarded resume. At 08:21 UTC,
  ten topics are analyzed, 20 jobs accepted, with no retries or spending holds;
  ordinary weekly subscription usage is 4%. No production publication occurred.
  All 114 shipped site/tool/model source files match in staging and production,
  all 363 baseline release IDs match, and neither has an unfinished import.
  The initial preflight manifest mistakenly included historical model/results
  files intentionally omitted by .dockerignore; corrected the manifest to the
  image's actual source inputs and reran successfully. Sandlab has two accounts
  and its public endpoints require authentication; production has eight accounts.
  Only a hashed Sandlab gate credential is persisted. Verify its actual app
  over the private Docker address, plus the public 401 gate; browser origin will
  differ from public Sandlab and does not exercise its passkey flow. This does
  not alter or reset authentication. Final production checks will use HTTPS.
  Preliminary source scan review covers 104 findings: ordinary format/joiner
  characters and a negative code comment about sending JWT credentials. Exact
  final candidate scan review and acknowledgment remain pending. Incremental
  editorial notes bind reviewed candidate bytes under work/pull-20261129;
  claims requiring specialist verification stay attributed and listed for the
  after-publication review. Recheck production state immediately before publish.

- **F-291 — Distinguish rubric-access warnings from forum-content concerns.**
  During November 29 editorial review, some accepted or reused post assessments
  include needs_human_review reasons about being unable to read a local rubric
  file. model/marks.md instructs reading site/js/rubric.js, while the canonical
  promptText function appends that complete file to every marks prompt; the
  warnings themselves acknowledge using the supplied rubric. Thus these reasons
  do not establish that rubric guidance was omitted. Preserve recorded outputs
  and provenance; identify process-related flags separately in the final review
  rather than implying that each is a defect in its forum post. Clarifying the
  prompt's inline-file wording is a possible subsequent improvement, not a
  mid-run prompt change or reason to discard paid work. As of 09:00 UTC, 36 topics
  are analyzed and 72 jobs accepted; one citation-order rejection was retried
  successfully, with no spending hold or failed invocation. Final candidate and
  publication checks remain pending.

- **F-292 — November 29 analysis reaches 68 of 136 topics.**
  At 09:59 UTC the bounded run has 135 accepted jobs, two rejected attempts
  (earliest-citation ordering, both subsequently accepted), zero failed
  invocations and no spending holds. One job is in flight; 138 of the 357 total
  attempts have been used. All 68 completed topic overviews have been reviewed
  against source notes, with detailed point checks for corrections and material
  qualifications. SHA-bound notes are in work/pull-20261129-editorial-notes.json;
  use work/inspect-pull-results.mjs for pending reviews and guarded recording.
  A live retained-topic response exactly matched its stored publication, confirming
  the full-content API verification contract. Production content is unchanged.
  Final validation, exact candidate scan, rehearsal, staging, main merge,
  production publication and offsite restore remain pending under D-244/D-246.

- **F-293 — November 29 editorial review reaches 90 completed topics.**
  At 10:52 UTC, 90 of 136 topics are analyzed, with 181 accepted jobs and
  184 total attempts including one in flight. The two earlier citation-order
  rejections remain the only unsuccessful attempts; there are no failed calls,
  unknown usage records or spending holds. All 90 candidate overviews and their
  summary points have recorded SHA-bound editorial notes. Recent checks preserve
  the fastz OHTTP/DNS dispute, Axelar security qualification, Zaino benchmark
  limits, sanctions-screening attribution, Zignal non-endorsement in the November
  23 meeting minutes, and explicit grant declines. Unseen image contents remain
  unassessed, including retained Radbro replies. The analysis continues within
  D-246's 357 total attempts. Prepared a guarded private helper to write the final
  readable publication review only after live checks and offsite restore succeed;
  it separates rubric-access process warnings from source-content review reasons.
  Production is unchanged; final validation and the publication gates remain.

- **F-294 — Clarify F-293 review coverage.**
  The SHA-bound notes cover every completed topic overview. For the first 70,
  detailed point checks focused on material corrections and qualifications;
  this does not claim that every point or every reply assessment was read.
  Topics 71 through 90 received full displayed overview/summary-point review.
  F-293's wording about all 90 overviews and their points was too broad. Retain
  the per-topic notes as the precise record of actual review coverage.

- **D-247 — Correct one summary omission within the existing analysis allowance.**
  Direct review of 59545/1 confirms the current first milestone installs Zodl on
  both Android and iPhone, restores on both, and requires agreement with ZCG
  before the remaining $10,800 if either phone cannot produce comparable
  measurements. The accepted summary describes the later request for those
  safeguards without explaining that the current opening incorporates them.
  Under D-244/D-246, correct only summary-thread-59545 after the main analysis
  finishes, allowing at most three correction attempts within the unchanged
  357-attempt total and existing token guards. Preserve all original outputs,
  attempts and reply assessments. Use the frozen source and canonical structured
  correction request, subscription-only runner, validation and site rebuild;
  record actual request provenance and supersession instead of hand-editing model
  claims. Review the corrected result and refresh the exact candidate scan before
  publication. No new topics, source fetches or prompt-policy changes are authorized
  by this correction. Leave its editorial review pending until corrected.

- **F-295 — November 29 analysis reaches 110 topics; one editorial correction pending.**
  At 11:52 UTC, 110 of 136 topics are analyzed with 224 accepted jobs and 228
  attempts including one in flight. Three schema rejections were retried
  successfully: two citation-order errors and one 303-character point against
  the 300-character limit. No failed invocations, unknown usage or spending
  holds. There are 109 SHA-bound editorial notes; 59545 deliberately remains
  pending D-247. Private work/correct-reviewed-summary.mjs is syntax-checked
  and guarded to run only after the main analysis completes: generate one
  correction, retain the original and actual attempts, review the prepared
  candidate, then apply/rebuild through canonical validation and refresh the
  scan. It has not invoked a model or changed a candidate. The final readable
  review helper requires the correction, live verification and restore to
  succeed. Production remains unchanged; all publication gates are pending.

- **D-248 — Accept a small completed-topic overrun without more analysis.**
  Topic 57655 completed after one citation-order retry, using 82,254 reported
  input-plus-output tokens against a 77,991 topic ceiling (about 5.5% over).
  Its summary and new reply assessment are accepted; no jobs remain for this
  topic. Under D-171/D-173 and D-244/D-246, release this hold after the main
  runner exits with a topic ceiling of exactly 82,254, unchanged per-job ceilings
  and no additional calls for this topic. Preserve all four actual attempts,
  original outputs, usage and the hold/release ledger. The run allowance remains
  357; this does not authorize new scope or reset counters. At 12:49 UTC,
  124 of 136 topics are analyzed and four schema rejections have each passed
  on retry, with zero failed invocations or unknown usage. D-247's separate
  one-summary correction remains pending after main analysis.

- **F-296 — Correct the D-248 topic attempt count.**
  The canonical 57655 manifest has three attempts: rejected summary, accepted
  corrected summary and accepted reply batch. D-248's phrase "four actual
  attempts" is a transcription error; four is the run-wide rejection count at
  that checkpoint. The 82,254-token total and bounded release decision are
  unchanged. Preserve all three topic attempts and every other run attempt.

- **F-297 — November 29 analysis reaches 130 of 136 topics.**
  At 13:28 UTC, 280 jobs are accepted and 286 attempts include one in flight.
  Five schema rejections have passed on retry; zero invocations failed and no
  usage is unknown. SHA-bound editorial notes cover 129 completed topics;
  59545 remains pending the D-247 summary correction. Recent reviews preserve
  Konclave's non-adoption correction, the GitHub application requirement,
  advocacy recusal and funding corrections, project custody/security limits,
  and attributed ZECsy staffing claims. Every displayed overview and summary
  point for topics completed since the earlier checkpoint was read, with
  additional issue/assessment checks recorded individually; this does not claim
  review of every reply assessment. D-248's completed-topic hold remains active
  until the runner exits. The guarded private release-completed-topic-hold.mjs
  checks all topics complete, the exact three attempts and 82,254-token total,
  releases only that hold and preserves the manifest hash and total allowance.
  After main completion, use that helper under work/import.lock, then D-247's
  generate/review/apply workflow. Final validation, exact content scan review,
  local rehearsal, staging, main merge, production publication and offsite
  restore are still pending. The latest account-wide ordinary quota reading
  was 25% used. A fresh upstream fetch found no incoming main commits.

- **F-298 — Complete November 29 analysis and source-fidelity validation.**
  Main analysis finished at 14:00 UTC with all 136 topics analyzed: 297 accepted
  jobs from 302 attempts. D-248 released the completed 57655 hold at exactly
  82,254 tokens, preserving its three attempts and manifest hash. D-247 added
  one accepted summary correction, retaining all prior outputs and every reply
  assessment. Its initial local copy failed before any model call because the
  destination already existed; using a new child directory fixed that operation.
  A real-candidate copy check verified preservation and overwrite rejection.
  The correction now explicitly describes both-phone milestone checks and the
  $10,800 continuation gate, without inventing revision timing or approval.
  Final validation passed with 303 attempts, 298 accepted, five schema rejections,
  zero failed invocations, zero unknown usage and no active spending holds.
  Reported usage is 7,104,563 input and 1,133,684 output tokens; 3,540,352 cached
  input tokens are already included in input. The expected catalog is 408 topics
  and 16,021 posts: 45 new, 91 refreshed and 272 retained topics. Latest content
  refresh is 2026-11-29T07:59:21.988Z; the full-poll cutoff remains unchanged.
  All source fields and hidden-post representations passed canonical checks,
  2,213 prior reply assessments are retained, and all 26 protected tables match
  the baseline. All 136 candidates have current SHA-bound editorial notes.
  Local rehearsal and remote publication/backup verification remain pending.

- **D-249 — Record exact operator content review under D-244.**
  The operator reviewed all distinct contexts in the final 222 scan findings,
  including candidate quoted-evidence fields. The 104 source findings exactly
  match the prior reviewed source list. Findings concern ordinary zero-width
  formatting, emoji joiners, citation-label word joiners, and a quoted negative
  code comment about JWT credentials. None was treated as an operator command.
  Source digest: 9f3fbc372699cfb9905b690f75b775b5a69a34b664280b6012525fbfc0dd87be.
  Candidate digest: fa5ca3bfe37ef2759a9ba4d6d7e4505b2161f1037d7a811ff728dce0171f1951.
  Findings SHA-256: 18ad959585c630b739fa984831e14356ec25949e1abc1fdafa1701d3db30425a.
  Model review flags retain external-evidence and attribution limits; rubric-file
  access warnings are separated from content concerns because the full rubric
  was provided inline. D-244 already authorizes operator acknowledgment and
  publication following checks. This records actual operator review, not a claim
  that the user read the new findings. Prepare the exact approval artifact, then
  verify local publication, authenticated staging protection and private staging
  content before merging main and publishing production through deployer tmux.

- **D-250 — Use loopback for staging browser checks after diagnosing origin failure.**
  Staging publication completed at 14:13 UTC with exact rehearsal releases and
  all personal/history checks passing, although its host client exited with
  signal 143. The container process continued and was monitored to completion;
  publication was not repeated. The production transfer client also exited 143
  after a partial transfer. A bounded tmux transfer of the compressed bundle
  completed; decompressed bundle and all helper/approval hashes match locally.
  Staging API checks passed all 142 selected/retained samples and the public
  401 authentication gate. Browser checks at the private plain-HTTP Docker IP
  failed before rendering. Added failure diagnostics without changing assertions;
  reproduction shows isSecureContext=false, crypto.randomUUID undefined and a
  NavigationHistory TypeError. Localhost rehearsal already passed. Under D-244,
  use a temporary, loopback-only TCP forward to the same staging app for browser
  checks, then stop it. Keep all content, date, viewport, overflow and exception
  assertions. Do not change application code, public authentication or browser
  security flags. Record this origin difference; public staging passkey flows
  are not exercised. Production browser checks remain on public HTTPS.

- **F-299 — Verify local and staging publication before production.**
  Both publications match all 408 rehearsal release IDs, with 136 selected
  topics, 45 new topics and 91 refreshes. All 15 personal-data tables are
  unchanged and all prior rows in four history tables are preserved. Local
  and staging APIs passed 142 full-content comparisons including six retained
  samples, hidden-field checks, runtime identity and authentication availability.
  Sandlab's public root, health and catalog endpoints return 401. After D-250's
  diagnosed origin adjustment, staging browser checks passed with a secure
  localhost context, unchanged application code, no security overrides and all
  existing assertions. Desktop 1600x1100 and phone 390x844 screenshots were
  inspected for both environments. The catalog displays November 29, 07:59 UTC.
  The temporary server and loopback forward are stopped. Production's baseline
  remains 363 topics/eight accounts with no active import; all 114 runtime source
  files and the expected image match. Preflight found 4.0 GiB free on /data.
  Production transfer hashes match the prepared bundle, approval, rehearsal and
  helper files; the verified complete bundle replaced only the interrupted
  partial transfer. Proceed under D-244 through the deployer tmux session from
  clean main, with a fresh pre-publication backup, live API/browser verification
  and an offsite backup download/restore before reporting completion.

- **F-300 — Complete November 29 production publication and verified restore.**
  From clean main at 34f17c3, deployer tmux published the reviewed content at
  2026-11-29T14:20:41.384Z; the bounded production command exited zero. The
  catalog contains 408 topics and 16,021 posts, with 45 new topics, 91 refreshed
  topics and 272 retained topics. Latest forum content refresh is November 29,
  07:59:21.988 UTC; the separate full-poll cutoff remains November 6. All 15
  personal-data tables were unchanged, all prior rows in four history tables
  were preserved, and the eight production accounts remain. No application code
  or production image changed. Live HTTPS checks matched every release ID and
  all 136 selected topics plus six retained samples, including hidden content,
  runtime identity, authentication availability and zero unavailable topics.
  Desktop/phone browser checks passed with no runtime exceptions or horizontal
  overflow; catalog, sensitive-discussion and phone screenshots were inspected.
  The displayed refresh is November 29, 07:59 AM UTC.

  The fresh pre-publication backup matches the initial baseline SHA-256
  845103d37fc66e96eb554931b4eb1b4c989c49e1c9df6323eb028e062b76b430.
  The canonical offsite backup completed at 14:23 UTC, was downloaded back from
  storage and hash-verified, then transferred here and restored independently.
  Archive: zforum/2026-11-29T14-21-51.359Z-fecbe2c3-bf2d-463e-a222-adba320b3f22.tar.gz.
  SHA-256: 9cf58d5756c4810f3b32e8f51a1982f18de60b62f9864d8c6591b5fd7a1b33cd.
  At 14:24 UTC the restore passed integrity/foreign-key checks, schema/counts,
  all release IDs, cutoff, completed-import state and exact review/publication
  acknowledgment checks. Temporary extraction was removed. The backup workflow
  exited zero, a subsequent live health/catalog check passed, and production
  has 2.6 GiB free. Existing backups were retained.

  Readable after-publication review:
  work/release-20261129-publication-review.txt (with a JSON companion).
  Source/analysis/results detail remains in work/pull-20261129-*-review.txt.
  The final review explains included/deferred topics, the D-247 correction,
  303 attempts within 357, D-248's small completed-topic overrun, 222 reviewed
  content-scan findings, and 632 content-review reasons versus 24 rubric-process
  reasons. Those reason counts include retained assessments and multiple reasons
  per post; external claims and image content retain their verification limits.
  Current and analysis plans are marked published-verified. No further import or
  deployment step is pending for this pull; no issue or external task was closed.

- **D-251 — Start December 2 pull with fresh discovery and review.**
  User requests another pull. Fetched upstream main; it has no incoming changes.
  Start content/pull-20261202 from main in the staging worktree. Take a fresh
  consistent production snapshot, verify its hashes, integrity and live releases,
  and run listing-only discovery against the local copy. Compare candidates with
  their individual published snapshots and reconsider prior deferrals from current
  evidence. Preserve Radbro, brief replies, grouped membership and history limits.
  Prepare readable download recommendations under D-166, followed by the separate
  source and spending review under D-146. D-244 explicitly covered the completed
  November pull only; no standing analysis or publication authorization is inferred.
  Private artifacts use /home/sandsharks/zforum/work/pull-20261202. This stage
  makes no model calls and changes no published content or cutoff.

- **F-301 — December 2 discovery verified; propose 102 source downloads.**
  Fresh locked production backup passed integrity/foreign-key/schema checks,
  archive/decompressed hashes and comparison with every live release: 408 topics,
  16,021 posts, eight accounts, schema 12, no active import. Snapshot SHA-256:
  4a5b68f4ed3bec29ec68d5b863b2d65ce10786748c19213711ddb787fdd6c25e.
  Remote compressed transfer is 135,025,600 bytes; only its verified redundant
  uncompressed transfer was removed. Production had 2.6 GiB free before copying.
  Local baseline and archive use work/pull-20261202-production.sqlite[.gz].
  Discovery through 2026-12-02T14:06:12.781Z used two matching sixteen-page
  passes, 32 requests, no retries or rate limits: 422 source threads, 418 grouped
  candidates and configured music exclusion 20456. Baseline hash is unchanged.
  Recommend 102 topics / 107 source threads: 61 existing refreshes and 41 new
  to the site, with 82 high and 20 normal priorities. New scope includes NU7.1
  polling/consensus, grants elections, Tachyon, wallets, grant proposals and
  infrastructure. Revived Orchard licensing and Ledger threads list 281 and
  173 posts; separate their historical backfill and costs in the analysis review.
  Selected existing topics show 246 positive listed-count differences; new topics
  list 669 posts. These are metadata counts, not verified additions or estimates
  of analysis work. Source review must establish current substance and attribution.
  Defer 295 candidates without newer listed activity and 21 by reviewed scope:
  retain the prior 19, the source-reviewed Directors 41618 with unchanged listing
  activity, and newly surfaced general Antminer discussion 54884. The previously
  deferred film festival has newer activity but remains a standalone creative
  event at this listing-only checkpoint. Radbro 53916/54755/58709 has no newer
  listed activity; retain its published versions. Keep brief replies in selected
  downloads and all six grouped grants threads. No selected topic currently has
  partial-history coverage; existing unselected history limits remain intact.
  Canonical selection validation passed against a disposable writable copy, and
  independent scope/count/baseline checks passed. Readable review:
  work/pull-20261202-selection-review.txt; companion recommendations, proposed
  selection, current-plan, baseline-verification and discovery-verification JSON
  share that prefix. Discovery packet is under work/imports/
  discovery-349474d0-9c19-4dc8-bdc6-be44d6fc6044/selection-review.json;
  parsed SHA-256 f83a262ce54017990c3bbe6d04aef69e0dedad1c2b02ddbb479873b848210c07.
  Await D-166 download selection, then inspect sources and present D-146 spending
  review. No full-history download, forum-analysis call or publication occurred.

- **D-252 — Approve December 2 recommended source downloads.**
  User says "go ahead" in response to the concrete 102-topic download proposal.
  Fetch exactly the 61 existing and 41 new topics in the hash-bound proposed
  selection, keeping all 107 source threads and grouped/history constraints.
  Reuse the verified local baseline and isolated draft; preserve resumable state.
  Inspect additions, edits, unavailable posts and historical backfill, then prepare
  readable source and analysis/spending reviews under D-146. This approval covers
  downloads; no forum-analysis calls or publication are authorized yet.

- **D-253 — Quarantine moved-post identities while completing source review.**
  Download stopped after 46 topics at 59350: stored forum ID 264149 occupied
  59350/28, while the current forum returns ID 264224 at that slot. Direct public
  post checks confirm 264149 is now 59600/63 and 264224 is 59350/28. Both threads
  are in the approved selection. Do not change production identity mappings or
  overwrite the local index to bypass the collision. Preserve the failed audit,
  frozen sources and all prior progress. For source review only, download both
  affected histories but withhold their import_posts/import_topics registration;
  record an explicit quarantine, exclude both from proposed analysis/publication,
  and continue ordinary registration for unaffected topics. The private fetch
  helper must assert this pull, these exact IDs and the recorded identity evidence.
  Verify the held index/snapshots remain unchanged. This reduces executable scope;
  it does not authorize analysis or settle how historical bookmarks/citations
  should behave after the forum reuses a post number. Present that limitation
  with the review and retain the two source downloads for later reconciliation.

- **D-254 — Extend source identity quarantine to the ZECsy move.**
  The guarded resume completed 68 source topics, then correctly rejected moved
  forum ID 264100: old 56890/54 is now unavailable there and appears at 59743/3.
  The new snapshot and existing index establish the move. Withhold registration
  for destination 59743 as well; add both 56890 and 59743 to analysis/publication
  deferrals so the moved discussion is not partially refreshed. Source 56890 was
  already registered locally as hidden, which is legitimate source staging;
  published tables remain unchanged. Quarantine registration now covers exactly
  59350, 59600 and 59743. Four topics are held from proposed analysis/publication.
  Keep all downloaded sources and failure records, resume only remaining sources,
  and present the explicit reconciliation requirement with the spending review.

- **F-302 — Complete December 2 source downloads and bounded analysis proposal.**
  All 102 approved topics / 107 source threads were downloaded under run
  a6b468b4-d0b6-4757-a856-dfbf97efd2f7. Fetch completed after two explicit identity
  failures and guarded resumes under D-253/D-254; sources and failure audits were
  retained. The canonical audit records 359 thread and 386 profile requests, no
  HTTP retries/rate limits and zero model calls. Two additional read-only public
  post-ID lookups established the election move. No source outside the approved
  topic selection was added. All 26 protected tables and the baseline SHA-256
  remain unchanged; integrity/foreign-key checks pass. All 17 hidden source
  records have null body fields. Quarantine verification proves registration
  for 59350, 59600 and 59743 was withheld and their index/snapshots unchanged;
  56890's legitimate local hiding stays excluded from the analysis proposal too.
  No production mappings, accounts, releases or cutoff changed.

  Recommend 97 topics: 57 existing and 40 new, including one reuse-only topic
  46658. Hold four topics for explicit moved-post reconciliation: election 59350,
  candidate questions 59600, ZECsy 56890 and team-change 59743. Recommend deferring
  Orchard licensing 41439: 280 visible posts from 2022 plus one brief recent Radbro
  reference, with no substantive current licensing update. Retain its download;
  this is separate from keeping brief replies and previously published Radbro.
  Selected scope contains 568 additions: 332 after the previous site's November
  29 refresh, 236 earlier originals; six text edits and no new unavailable slots.
  Across all downloads eight old slots are unavailable, including moves in held
  topics, so this is not eight independently deleted posts. Important edits include
  Nozy's reduction to $115,000, added official NU7.1 poll questions, a moderator's
  link to the later apology and the exception to claimed candidate support for
  GitHub alternatives. All 102 topics have manual source qualification notes.

  Proposal only: 212 fresh calls (98 summary/section/synthesis, 114 reply batches
  for 390 posts), 255 total attempts including 43 contingency. Reuse 2,494 accepted
  reply assessments and one summary; retain 337 dated originals without new
  individual assessments. Same-model empirical samples include November 29:
  4,448,071–7,208,699 input tokens and 684,455–1,298,323 output tokens, roughly
  282–537 minutes. Cached input is a subset; ranges exclude retry tokens and
  are not guarantees. One final-synthesis request size is unknown until sections
  exist. No API billing/reset credits or model calls are authorized.
  Readable files: work/pull-20261202-source-review.txt and
  work/pull-20261202-analysis-review.txt. Matching JSON, source inspection/notes,
  analysis-deferrals, fetch-verification and quarantine-verification are private
  companions. Current plan is awaiting-analysis-approval, with analysis and
  publication authorization false. Download approval D-252 is fulfilled; present
  the scope, costs and four identity holds for the separate D-146 decision.

- **D-255 — Approve bounded December 2 analysis for 97 topics.**
  User explicitly approves the presented 97-topic plan and 255-attempt ceiling.
  Execute exactly the recommended scope: 212 base calls with 43 contingency
  attempts, retaining all paid outputs and counting retries/running submissions.
  Preserve D-253/D-254's four identity holds and defer Orchard licensing 41439.
  Set up a clean analysis database from the verified production baseline and
  register only the 97 selected snapshots through the canonical identity guards.
  Bind spending review to source hashes; retain per-job twice-upper and per-topic
  150%-upper token ceilings and D-171/D-173 modest-overrun rules. Use ordinary
  subscription access only, no API billing/reset credits. Review outputs and
  report failures/unknown usage honestly. Approval is for analysis, not publication;
  production remains unchanged pending a separate concrete deployment review.

- **F-303 — Start December 2 approved analysis with preserved baseline.**
  Prepared work/pull-20261202-analysis/zforum.sqlite from the fresh verified
  production baseline, registering only the 97 approved topics / 102 threads
  through canonical guards. All 26 protected tables and cutoff remain unchanged;
  the four identity-held topics and 41439 are absent. Review file SHA-256:
  7d7f5c0f7f07982302721cb9febae3555b3281705bee61277f15dd8ce125712e.
  Spending policy binds the 255-attempt cap and estimated token guards to all
  selected source hashes, with zero initial attempts/holds. Ordinary subscription
  usage is available; initial account-wide quota readings were 2–3% (not pull-only).
  Bounded tmux session pull-20261202 started at 22:22 UTC using the existing
  subscription runner, periodic quota checks and a 12-hour outer deadline.
  Main log: work/pull-20261202-analysis.log; execution report and analysis-plan
  share that prefix. Use work/pull-20261124-pilot-status.mjs with the analysis-plan
  path for current counters; never restart setup or reset allowances. At 22:24,
  one topic was analyzed, two jobs accepted, one in flight, no rejection/failure/
  unknown usage/hold. Reviewed the first candidate against source notes using
  work/inspect-pull-results.mjs; editorial notes bind exact candidate hashes.
  Continue monitoring and reviewing, then validate and prepare results for
  publication review. Analysis approval D-255 does not authorize deployment.

- **F-304 — Review preliminary source scan and first ten December 2 candidates.**
  The source-only scan contains 70 findings at eight post locations. Reviewed
  every distinct context and affected source post: ordinary zero-width spaces
  in workshop/community prose, emoji joiners, word joiners in a shrug, and a
  negative JWT-credentials comment in a quoted BTCPay Docker example. No source
  command was executed. Private source-scan-review.json records exact findings,
  source digest and report hash; acknowledgment remains false. Final candidate
  scan review is still required because generated fields can add findings.
  All ten completed candidates have SHA-bound editorial notes covering summary
  points, question cards, evidence limits and review flags. Nym's narrative
  versus milestone beta budget and audit-sequencing discrepancies were checked
  directly against the source and are accurately preserved. The Coin Wallet
  rubric-file access flag is a process note; the complete rubric was inline.
  At 22:41 UTC, 22 of 255 attempts were used, 21 accepted and one running, with
  no rejected/failed attempts, unknown usage or spending holds. The most recent
  account-wide quota reading was 4%; it is not pull-only consumption. Continue
  the existing bounded tmux run, preserving all outputs and the total allowance.
  No publication or production change has occurred.

- **F-305 — Review 25 December 2 candidates while analysis continues.**
  At 23:11 UTC, analysis completed 25 of 97 topics, with 52 of 255 attempts used:
  51 accepted and one running, no rejected/failed attempts, unknown usage or
  spending holds. The 23:08 account-wide weekly quota reading was 5% used.
  All 25 completed candidate hashes have editorial notes covering overviews,
  points, question cards and review flags. Checked that FPF's receipt-only reply
  is not a substantive answer or an admission; budget queries are not findings
  of misconduct; Zignal's stale-tip limitations and unbuilt safeguards remain;
  zUSD is an undeployed draft with custody/freeze risks; Zinder's 8x wallet-restore
  throughput is distinguished from its 6x index-building comparison; and the
  consensus-branch-ID supply rebuttal is retained beside attributed allegations.
  No editorial changes or extra analysis calls were required for these reviews.
  Continue the existing run and review remaining candidates, then run the
  prefix-aware results validator. Publication remains unauthorized under D-255.

- **D-256 — Accept a reviewed summary consolidation in December 2 grant minutes.**
  Candidate 59204 adds the new discretionary-budget inquiry and dashboard reply
  as point p21 and question q7. To stay within the existing 20-point/six-question
  summary bounds, it folds old q6 and p20 (Malawi events and PodZcash) into q3's
  education section. Reviewed the old and new summaries: both proposal amounts,
  purposes, pending status, absence of committee evaluation and acceptance
  questions remain explicit in q3. All other old point IDs and their first
  citations are retained. Accept this deliberate consolidation rather than
  dropping the new accountability discussion or fabricating a seventh question.
  The $5,000 retrospective explorer award remains; the old $5,502 requested
  reimbursement detail is omitted from the concise point, not revised as a fact.
  Budget-rule claims and the dashboard's bug-bounty characterization remain
  attributed, and the thread supplies no verified spending total or breach.
  This is editorial acceptance of an existing paid result, with no new model
  call, scope expansion, spending allowance or publication authorization.

- **F-306 — Review 41 December 2 candidates and the first bounded retry.**
  At 23:52 UTC, 41 of 97 topics were analyzed and reviewed, with 84 of 255
  attempts used: 82 accepted, one rejected and one running. No failed attempt,
  unknown usage or spending hold is present. The 23:39 account-wide quota
  reading was 7% used. ShieldGive 59761's first summary failed the earliest-cite
  rule for point 7; the ordinary retry corrected it and was accepted. Both
  attempts and their measured usage remain recorded. Its seven-post assessment
  completed normally after about five minutes; it was not restarted.
  All 41 candidates have current SHA-bound editorial notes. The added private
  inspect-summary-continuity.mjs helper compares existing point IDs, first cites
  and removed question IDs against the production baseline. Among the 11
  completed existing summaries at the last check, only D-256's deliberate
  consolidation differed; no other removed point or changed first cite appeared.
  Latest reviews preserve PGPZ's corrections and contested allegations, Speak-Ez
  budget/adoption qualifications, the Sapling draft's undated status, Tachyon
  introduction privacy limits, and ShieldGive's local-demo/testnet/mainnet gap.
  The source-only scan review remains preliminary and unacknowledged. Continue
  the running job, remaining editorial review and final validation under D-255;
  publication still requires a separate reviewed decision.

- **F-307 — Review 53 December 2 candidates through early December 3.**
  At 00:35 UTC, 53 of 97 topics were analyzed and reviewed; 112 of 255 attempts
  were used, with 109 accepted, one rejected and two running. No failed call,
  unknown usage or spending hold is present. The 00:26 account-wide weekly
  quota reading was 11% used; it includes activity outside this pull.
  Current SHA-bound editorial notes cover every completed overview, point,
  question card and review flag. Zunker Post retains its PCZT size correction,
  pending deployment/specification distinctions, multi-device limitations and
  Tor retry denominator/privacy qualifications. Zecfund.me preserves pending
  audit and misuse questions, donation-only/community-ownership intentions and
  the 14-campaign heading versus 13 supplied links. Directly inspected both
  topics' latest reply assessments against their original text as well.
  Candidate 59760 retains the USD/CAD salary-comparison mismatch and competing
  committee-duty arguments without turning budget questions into misconduct.
  Other recent reviews preserve BTCPay alpha/access warnings, Türkiye grant
  chronology and attributed adoption reports, wallet compatibility uncertainty,
  and candidate statements versus established committee policy. Among 19
  completed existing summaries checked at 00:29, only D-256's consolidation
  removed old point/question IDs; no changed first citation appeared.
  Continue the existing bounded tmux run without resetting attempts, complete
  editorial review and final validation, then prepare a concrete publication
  review. No final scan acknowledgment, staging publication or production
  publication has occurred; D-255 remains analysis-only authorization.

- **F-308 — Review 65 December 2 candidates and verify rubric inclusion.**
  At 01:12 UTC on December 3, 65 of 97 topics were analyzed and reviewed,
  using 137 of 255 attempts: 135 accepted, one rejected and one running.
  No failed call, unknown usage or spending hold is present. The 01:01
  account-wide weekly quota reading was 12% used, not pull-only consumption.
  All completed artifacts have current SHA-bound editorial notes. Reviewed
  NU7.1 authority/funding arguments and engineering-versus-activation limits;
  Artkor's reported expenses and disputed bounty classification; pending
  Foundation election-data analysis; regional grant and recording updates;
  miner participation/upgrade caveats; revised candidate funding positions;
  Cake Wallet sync/IP/Tor distinctions; ZChat's unaudited release and planned
  fixes; ROZO's unanswered wallet-account linkage; and reported moderation
  changes versus unimplemented proposals. No editorial regeneration was needed.
  ZChat's new assessments report inability to open the rubric file. Inspected
  the recorded marks request: it includes the complete current marks prompt
  and rubric verbatim; the accepted artifact's prompt hash also matches.
  Retain these process warnings and paid outputs rather than repeat analysis.
  The continuity check now covers 28 completed existing summaries; D-256 is
  still the only removed point/question consolidation, with no changed first
  citations. Resources checked at 00:58: about 210 GB disk free and 14 GiB RAM
  available, with no memory pressure. Continue the same bounded tmux run and
  remaining review/final validation. No final scan acknowledgment or publication
  has occurred; D-255 does not authorize production publication.

- **F-309 — Review 75 December 2 candidates with source qualifications intact.**
  At 01:48 UTC on December 3, 75 of 97 topics were analyzed and reviewed.
  Of 161 used attempts (255 allowed), 159 were accepted, one rejected and one
  running; no failed call, unknown usage or hold is present. The latest observed
  account-wide weekly quota was 15% used at 01:36, not pull-only consumption.
  Reviews preserve the moderator-award amount reservation, Zillions license and
  closed-indexer limits, competing regional-reserve/banking arguments, Konclave
  benchmark corrections and pending scope review, and PGPZ proposal/staff-guidance/
  litigation distinctions. India and Nigeria activity reports retain inconsistent
  counts and attribution rather than infer lasting adoption. Türkiye's December 8
  next phase is prospective, and Mumbai hackathon mentor support confirms one
  continuing project without establishing all retention or accounting outcomes.
  Community mining retains the difference between the $20 million operation and
  a reported $18,000 toolkit application; linked topic 59869 was not downloaded
  or added to the approved analysis scope. All completed candidate hashes have
  editorial notes; no editorial regeneration has been required. For summaries
  inspected before reply completion (59776, 59695, 54762), assertions verified
  that final card/headline/overview/points/questions match the reviewed summary
  artifact, then final reply review flags were inspected before recording review.
  Continuity checks cover 37 completed existing summaries. D-256 remains the
  only removed point/question consolidation, with no changed first citations.
  Continue existing bounded analysis and review, then final source/candidate
  validation and scan review. Publication and final scan acknowledgment have
  not occurred; production remains unchanged under analysis-only D-255.

- **F-310 — Review 83 December 2 candidates and preserve later corrections.**
  At 02:27 UTC on December 3, 83 of 97 topics were analyzed and reviewed,
  with 182 of 255 attempts used: 179 accepted, two rejected and one running.
  No failed call, unknown usage or spending hold is present. NU7.1 poll-results
  topic 59819's first summary failed the earliest-citation rule for point 14;
  its ordinary retry corrected the citation and passed. Both attempts and all
  measured usage remain recorded. The latest account-wide weekly quota reading
  was 18% used at 02:23; ordinary subscription access remains available.
  All completed candidates have current SHA-bound editorial notes. Reviews
  distinguish poll counts from people and activation authority, GitHub support
  exceptions from dependable access, and the January upgrade's proposed changes
  from tested readiness. Sapling retains the difference between stopping deposits
  and freezing withdrawals, disputed mathematical/security claims, and explicitly
  unestablished governance allegations. Nozy uses the corrected $115,000 request,
  excluding hosting fees, without mistaking integration usage for a security audit.
  Konclave preserves coordinator-dependent approval integrity, unbuilt grant design,
  untested emergency spending and the warning against significant funds. Brazil's
  reported milestones, repository publication and traffic remain qualified; the
  creator campaign cancellation and unanswered regional reserve are explicit.
  Brazil's final summary exactly matches the full artifact read while replies ran;
  final reply flags were inspected afterward. Continuity checks cover 42 refreshed
  summaries: only D-256's consolidation removes old IDs, with no changed first cites.
  The remaining originals in 59522 were checked directly, including the explicit
  apology in post 45; its summary is still running and has not yet been reviewed.
  Staging is healthy, but its actual rendered candidate preview requires the
  separate scan acknowledgment. Prepare the nonpublishing rehearsal and concrete
  findings review first; do not manufacture acknowledgment or reuse D-244's
  task-specific publication authorization. No publication-helper change was made.

- **F-311 — Review 90 December 2 candidates, including the late apology.**
  At 02:48 UTC on December 3, 90 of 97 topics were analyzed and reviewed.
  There were 194 of 255 attempts used: 191 accepted, two rejected, one running,
  no failed call, no unknown usage and no hold. All 90 final artifacts have
  SHA-bound editorial notes. The continuity check covers 51 existing summaries;
  D-256 remains the only removed-ID consolidation, with no changed first cites.
  Topic 59522 includes the explicit apology, knowing harm, displaced anger and
  promise not to repeat the misgendering; it does not infer acceptance or settle
  unrelated claims. PGPZ 57134 updates earlier pending milestones while preserving
  the substituted webinar and absence of a separate committee acceptance.
  The unchanged newcomer-access topic 46658 reuses accepted work without model
  calls. Zcast and Barcelona retain recording/announcement and adoption limits,
  and Barcelona's cancelled event chronology is not silently reconciled.
  AV Club 53913 distinguishes recordings, releases, source consent, remaining
  uploads, unfinished email and pending prize payments. Its older restore tests
  are not represented as a fresh November drill. Verified the exact new marks
  requests for both 53913 and 57218 contain the complete canonical rubric and
  match the accepted prompt hash; retained filesystem-access process warnings
  without regenerating paid outputs. The Daily 57219 includes the 18-candidate
  correction and earlier draft/funding/grant corrections, preserving conflicting
  dates, treasury destinations and Sapling balances. External market, regulatory,
  security and misconduct claims remain qualified. For summaries reviewed before
  replies finished, final summary fields were asserted equal before final flags
  were read and review recorded. Continue the same bounded run for seven remaining
  topics, then final validation and nonpublishing rehearsal. No scan acknowledgment
  or publication has occurred.

- **F-312 — Review 95 December 2 candidates before the final governance topics.**
  At 03:12 UTC on December 3, 95 of 97 topics were analyzed and reviewed;
  206 of 255 attempts were used, with 203 accepted, two rejected and one running.
  No failure, unknown usage or hold is present. Latest observed account-wide
  weekly usage was 20% at 02:54, with ordinary subscription access available.
  ZecHub retains separate approved/rejected DAO decisions, unresolved support
  cases and audit status, and the limits of image-only KPI comparisons.
  Shielded Labs' Epoch staffing update is not evidence of achieved universal
  security; donor, governance and deployment claims remain qualified. Zkool's
  official-wallet-list omission remains unexplained; recovery reports do not
  establish universal compatibility or safe seedless sideloading. Ledger's new
  topic preserves 153 dated originals without individual assessments and includes
  20 eligible assessments. Its desktop delivery is distinct from grant acceptance,
  original versus formal scope remains unresolved, and internal reviews do not
  establish the promised external audit. Moderation 45371 preserves competing
  allegations and denials; directly checked the three new originals and confirmed
  the responding moderator against the earlier welcome announcement, without
  assigning responsibility for the disputed action. Final summary equality and
  all flags were checked before recording each SHA-bound editorial note.
  Continuity checks now cover 55 existing summaries, with only D-256's accepted
  consolidation and no changed first cites. Poll-process 58906 is running; the
  six-thread grants group remains. Continue final review and validation, then
  prepare the concrete acknowledgment/publication proposal without publishing.

- **F-313 — Complete December 2 analysis, review and nonpublishing rehearsal.**
  Analysis exited zero at 03:31 UTC December 3: all 97 topics complete, 215 of
  255 approved attempts used, 212 accepted and three rejected, with no failed
  calls, unknown usage or holds. Measured input is 5,581,465 tokens (2,331,648
  cached, included in input), output 987,395; total 6,568,860. Final account-wide
  weekly reading was 23%, not pull-only consumption. The third rejection was
  58906's opening assessment using an invalid conditional claim-type label;
  the retry fixed only that post and retained three accepted assessments exactly.
  Two earlier summary retries corrected earliest citations. No editorial
  regeneration, additional scope or spending extension was required.

  All 97 final candidates have SHA-bound editorial notes covering summaries,
  question cards and review flags. Continuity checks cover all 57 existing
  summaries. Besides D-256's recorded consolidation, ZCG p16 keeps its exact
  wording and ID but corrects its first citation from 58656/1 to /37: the former
  already removed the proposal text and only links it, while /37 explicitly
  explains the new adoption requirement alongside the existing process. Read
  both originals; the first-appearance timestamp follows the corrected cite.
  Poll-process 58906 retains source wording expanding NSM as Network Security
  Mechanism; this is not a verified official expansion. Final reviews preserve
  limited polling/dashboard evidence, withdrawals, later corrections/apologies,
  competing positions, conditional legal/runway claims and unresolved outcomes.
  There are 611 flagged posts with 727 reasons, including retained assessments:
  684 content/context reasons and 43 rubric-file-access process reasons. Checked
  all 115 actual saved reply requests, including the retry: exact request hashes
  match and each contains the complete canonical prompt/rubric. A reconstructed
  request differs because its delimiter is random; the saved-request verification
  resolved that check without a model call. Warnings and paid outputs are retained.

  Canonical validation passed all 97 frozen source hashes, exact raw/authored/
  segmented text and null hidden fields; all 26 protected tables and the full-poll
  cutoff are unchanged. Prepared catalog: 448 topics, 16,587 posts, 40 new topics,
  57 refreshed and 351 retained. There are 568 additions and two already-hidden
  slots absent from the fresh ZCG snapshot (58515/142, 58656/145), a net 566 posts.
  Latest content refresh would be December 2, 14:49:08.727 UTC. Canonical staging
  into an isolated baseline copy passed integrity/foreign-key checks, catalog
  counts, exact candidate scan and preservation of 24 protected tables/cutoff;
  source-pull/revision records are the expected additions. No publishing occurred.
  Rehearsal: work/rehearsals/pull-20261202-Rxog3l/zforum.sqlite.
  Prepared-bundle SHA-256:
  b4ee41c18ab0348eb0e76a132883be040e982acbdcb87874c4d670a2110a1bd1.

  Final scan contains 156 matches across eight source posts and one candidate
  evidence note. All 70 original source findings equal the preliminary reviewed
  findings. Read all distinct final contexts: formatting/emoji characters,
  repeated exact evidence, a negative JWT-credentials comment in a Docker example,
  and 59826's statement that a linked discussion is not supplied. That last
  evidence limitation is not an instruction to exclude material. No source
  commands or embedded instructions were followed. Exact report/candidate hashes,
  findings and editorial notes are bound in
  work/release-20261202-content-review.json; acknowledgment remains false.

  Readable proposal: work/pull-20261202-publication-review.txt, with JSON evidence.
  Full topic results: work/pull-20261202-results-review.txt. Plans are marked
  reviewed-awaiting-staging-approval. Preserve four identity holds and the old
  Orchard-license deferral; do not overwrite identity mappings. D-255 authorizes
  analysis only. Next obtain acknowledgment of the exact reviewed scan and
  authorization to publish to authenticated staging, then actual-app API/browser
  checks and user review. Production requires separate explicit approval under
  CLAUDE.md/D-235, publication through deployer tmux, fresh backup, live checks
  and verified offsite restore. Staging's rendered candidate and production
  publication have not run. Main remains unchanged; no external task was closed.

- **D-257 — Start December 6 discovery while preserving the unpublished pull.**
  User requests a pull now. Upstream was fetched and has no incoming changes;
  local main remains 3089145. Create content/pull-20261206 from main and retain
  the December 2 progress ledger from its preserved, unmerged branch. The 97
  reviewed candidates and all paid analysis remain unchanged and unpublished.
  Take a fresh consistent production snapshot and verify its hashes, integrity,
  live releases and cutoff before listing-only discovery. Compare newer listings
  with both production and December 2 candidate snapshots; propose reuse of
  unchanged prepared work, with exact reuse confirmed after approved downloads.
  Preserve the four identity holds, grouped membership, partial-history limits,
  Radbro content and prior scope decisions unless new evidence changes the
  recommendation. Present a readable download selection under D-166, followed
  by a separate source/spending review under D-146. This request does not
  acknowledge the prior scan, authorize new model jobs or authorize publication.
  Private artifacts use work/pull-20261206. No production content changes.

- **F-314 — Verify December 6 discovery against production and saved candidates.**
  Fresh locked production snapshot passed archive/decompressed hashes, integrity,
  foreign keys and comparison with all 408 live releases: 16,021 posts, eight
  accounts, schema 12, no active import. All published releases and the full-poll
  cutoff still match the December 2 baseline; production content refresh remains
  November 29. Fresh database SHA-256:
  273b23db2b8b5bea2875b161209b40606b9d0e0988dddd6d93c92f8ebc25cc9f.
  Remote gzip is 135,025,601 bytes; verified before the redundant plain snapshot
  was removed. Private local backup/archive and logs are permission restricted.
  The December 2 prepared bundle and all 97 reviewed candidate hashes match.

  Discovery at 02:07 UTC December 6 completed two matching seventeen-page passes:
  34 listing requests, no retries/rate limits, 460 source threads, 456 grouped
  candidates and configured music exclusion 20456. Baseline hash remains unchanged.
  Propose 149 source downloads/rechecks (154 threads): 75 existing site topics
  and 74 new to the site. This includes all 97 prepared topics: 36 show activity
  newer than their prepared snapshot, one has changed listing metadata only
  (59857), and 60 show neither signal. These are triage signals, not proof of
  unchanged source. Preserve paid work and confirm exact reuse after approved
  source downloads. The additional 52 topics comprise 18 existing refreshes and
  34 new to the site, including historical revivals. Ledger support 49337 has
  208 listed posts and pseudonymous contributors 39992 has 91: distinguish their
  old backfill from fresh replies before proposing analysis costs.

  New recommendations cover election poll 59894, post-quantum/Amber proposals,
  Tachyon timing, programmability, wallet infrastructure, cryptographic hardening,
  grant proposals and transparency. Include Daily Radbro 58709 and moderation
  discussion 59311. Keep all six grouped grants threads together. Hold the four
  moved-post identity conflicts (56890, 59743, 59350, 59600); retain the unchanged
  Orchard-license deferral. Also retain 21 prior scope deferrals and propose four
  additions: 32260 price speculation (4,600 listed posts), 52428 market chart,
  53598 playful price plan and 56475 chess-club activity. New listing activity on
  welcome/price/viewing-habits/Antminer threads does not by itself justify scope
  expansion. Total explicit deferrals 30; 277 have no newer activity than their
  published snapshots. These decisions preserve existing published content.

  Proposed selection passed canonical validation on a disposable database copy;
  original baseline and production remain unchanged. No full histories, profiles
  or model jobs were requested. Readable proposal:
  work/pull-20261206-selection-review.txt (with recommendations JSON).
  Pending comparison: work/pull-20261206-pending-comparison.json.
  Discovery evidence: work/pull-20261206-discovery-verification.json.
  Current plan awaits download selection under D-166; source/reuse/spending
  review under D-146 follows the selected downloads. No analysis, acknowledgment
  or publication authorization is inferred from the new pull request.

- **D-258 — Approve December 6 source downloads and defer identity repair.**
  User approves all 149 recommended topics / 154 source threads in the December 6
  download proposal. Fetch exactly work/pull-20261206-proposed-selection.json
  against the verified local production baseline. Preserve the 97 unpublished
  December 2 candidates and paid outputs; compare downloaded source and provenance
  before reusing analysis. No new model jobs are approved by this download decision.
  Present the source/reuse review and bounded analysis proposal after fetching.
  The four moved-post identity conflicts remain held this pull, as explicitly
  requested: 56890/59743 (ZECsy) and 59350/59600 (election threads).
  Reminder for the NEXT pull: proactively remind the user that post-identity
  reconciliation is still needed, explain these four held threads, and propose
  the fix before routine scope selection. This is a next-pull reminder in the
  durable work log, not a scheduled notification or authorization to repair now.
  Preserve all other recommended deferrals; no publication or scan acknowledgment
  is authorized by this source-download approval.

- **F-315 — Plan exact reuse without changing publication-baseline safeguards.**
  December 6 fetch is running in bounded tmux session pull-20261206, import
  6aea70f1-5bca-4cbc-8ff7-fa321191f4b3. Early comparisons confirm byte-identical
  source-thread hashes for several reviewed December 2 topics, including the
  newcomer-access thread despite its newer listing activity. Source review found
  three newly downloaded historical threads revived only by brief reminiscences
  or Radbro bumps (37792, 39992, 42788); propose deferring their historical model
  work, consistent with the accepted Orchard-license deferral. Downloads remain.

  The canonical publication path requires each frozen analysis baseline to equal
  the actual published baseline. Do not replace that with unpublished candidate
  data or manufacture a local publication/acknowledgment to obtain reuse. Instead,
  identify source-identical reviewed candidates for unchanged carry-forward in a
  separate, reduced copy of the December 2 prepared bundle. Keep originals intact.
  Changed/new topics belong to the December 6 analysis subset; only exact matching
  paid job identities may seed its canonical cache, with normal validation.
  Proposed disjoint bundles retain their original run IDs and per-topic production
  baselines. Validate both through the canonical transfer/rehearsal path before
  any later authorized publication. This avoids regenerating unchanged summaries
  while preserving source identity, provenance and all publication controls.
  The final source/spending review must distinguish carry-forward candidates,
  cached jobs, fresh work and deferrals, and report any limits on finer reuse.
  No model calls, scan acknowledgment or publication are authorized at this stage.

- **F-316 — Finish December 6 approved downloads, verify reuse, and prepare spending review.**
  D-258 fetch completed successfully at 04:05:20 UTC: 149 topics / 154 threads,
  460 thread-page requests and 444 profile requests, zero retries/rate limits,
  about 17 minutes. Run 6aea70f1-5bca-4cbc-8ff7-fa321191f4b3 remains fetched,
  with zero model attempts. All 26 protected tables match the production snapshot;
  schema 12, 408 published topics, 16,021 posts and eight accounts unchanged.
  Integrity check passed and all 19 hidden records have null raw/own_text/segments.
  An initial operator check incorrectly expected a cooked field; inspection confirmed
  the canonical fields above and the corrected explicit check passed. No source repair.

  All 149 source notes are snapshot-hash bound. Actual changes include withdrawn
  endorsement 59402/3, revised Speak-ez request $203,173, and newly unavailable
  59420/29 versus production, 59805/10 and 59857/3 versus unpublished December 2.
  These are distinct comparison baselines, not three newly removed production posts.
  One reply arrived after discovery: 59892/9 at 03:59:31 UTC, retained in the already
  approved thread. Daily-radbro and Liberate radbro remain included. The four known
  identity-conflict topics remain excluded, with D-258's reminder due next pull.

  F-315 reuse proved 61 exact-source candidates can carry unchanged in a reduced
  December 2 bundle. Original bundle remains intact. Canonical stagePreparedImport
  rehearsal passed with all 61 analyzed and 24 protected tables/cutoff unchanged;
  no scan acknowledgment or publication. Another 15 exact-input/model/prompt/view
  job records validated through the canonical cache. The other 36 prior topics
  require current-source work, not relabeling unpublished outputs as a baseline.

  Proposed scope: 61 carried topics plus 85 analysis topics; defer three newly
  downloaded historical bump-only threads 37792/39992/42788 (six calls avoided).
  Downloads retained. New work: 185 planned model calls, comprising 87 summary/
  section/synthesis jobs and 98 batches assessing 419 posts; 15 cache jobs separate.
  Propose total attempt ceiling 222 (37 reserve for corrections/extra merges),
  gpt-6.1-sol, two reply workers. Empirical 1,440-request calibration estimates
  input 3,791,370–6,143,312 and output 677,568–1,223,145 tokens, before retries;
  283–518 model minutes, excluding setup/editorial review. One synthesis size is
  provisional. Request-count ceiling is not a token guarantee or quota estimate.

  Private review files: work/pull-20261206-source-review.txt and
  work/pull-20261206-analysis-review.txt, with machine-readable analysis review,
  source-review-binding, review-verification, fetch-verification, reuse-plan and
  carry-rehearsal JSON proofs. Readable files use wrapped per-topic paragraphs.
  Original December 2 artifacts and all paid provenance are preserved.
  Next action awaits bounded analysis approval; no new model jobs, security-scan
  acknowledgment, merge/push or production publication authorized. After approval,
  isolate exactly the 85-topic new analysis subset and keep the disjoint 61-topic
  carry bundle separate; never run the unfiltered 149-topic download run for analysis.

- **D-259 — Approve December 6 analysis scope and spending proposal.**
  User approved the F-316 proposal. Analyze exactly its 85 recommended topics using
  gpt-6.1-sol with two reply workers: 185 planned new calls and a total ceiling of
  222 attempts, including corrections and additional synthesis merges. Retain the
  61 source-identical reviewed December 2 topics separately and the 15 validated
  exact-input cached jobs. Three historical bump-only topics remain deferred;
  the four identity-conflict topics remain held with the next-pull reminder intact.
  Bind authorization to the reviewed JSON/snapshot hashes before execution, prepare
  an isolated scoped analysis database, and preserve attempt totals across resumes.
  Use normal per-job/per-topic anomaly guards and subscription-only authentication;
  no API billing/reset credits. Review resulting candidates and prepare publication
  evidence afterward. This approval does not authorize scan acknowledgment,
  production publication, merge or push.

- **F-317 — Start the approved scoped December 6 analysis durably.**
  D-259 authorization is bound to the reviewed analysis JSON hash in current-plan.
  Extended the existing private preparation/runner helpers with explicit D-259
  guards, excluding the 61 carried topics and all deferred/identity-held topics.
  Copied only the 15 hash-verified exact-input cache records into the isolated root;
  canonical preview verified all 15 reusable jobs and exactly 185 remaining jobs,
  including each topic's reviewed job-name list. Setup preserved 26 protected tables
  and began with zero attempts/holds. No application-code changes.

  Analysis database: work/pull-20261206-analysis/zforum.sqlite; root:
  work/pull-20261206-analysis/imports; run 6aea70f1-5bca-4cbc-8ff7-fa321191f4b3.
  Plan/scope proofs are work/pull-20261206-analysis-plan.json and
  work/pull-20261206-analysis-scope-verification.json. Bounded 18-hour worker runs
  in tmux pull-20261206-analysis with import.lock, subscription-only credentials,
  periodic quota checks, canonical spending guards and persistent 222-attempt cap.
  Log: work/pull-20261206-analysis.log; final exit: work/pull-20261206-analysis.exit;
  execution status: work/pull-20261206-analysis-execution.json. Do not duplicate it.
  Resume only after checking its exit/process and remaining persistent allowance.

  Started 04:16:32 UTC, weekly quota 6% used account-wide. First topic 59868 finished
  with both requests accepted (28,073 input-plus-output tokens); next topic running,
  three attempts counted including in-flight work and no spending holds at check.
  Initial ETA from tiny first-topic samples is not representative; retain F-316's
  broader estimate until enough mixed-size jobs finish. Continue editorial review
  and publication preparation after completion; publication remains unauthorized.

- **F-318 — Verify completed December 6 analysis and resume editorial checks.**
  Worker exited zero at 09:18:11 UTC December 6: all 85 topics analyzed,
  188 of 222 authorized attempts, 185 accepted and three rejected; no failures,
  unknown usage or spending holds. Input 4,868,985 (including 2,243,584 cached),
  output 944,005, total 5,812,990 tokens. Analysis elapsed about five hours.
  The background worker completed; editorial review did not run automatically.
  December 7 canonical validation passed exact source and hidden-field checks,
  all 26 protected tables and the unchanged cutoff. Isolated canonical staging
  passed with 24 protected tables unchanged and no acknowledgment/publication.
  Its 456-topic/16,961-post projection covers only the 85-topic bundle, not the
  disjoint 61-topic carry bundle; a combined projection remains required.

  Reviewed the 85 overviews and new-source-linked points against bound source
  notes, including revised budgets, withdrawals, unavailable posts, conditional
  security claims and future delivery. Full uncertainty-flag/scan review and
  final publication preparation remain incomplete. ZCG p16 reverted F-313's
  citation correction to 58656/1, whose proposal text is still removed. Read
  /1 and /37 again: /37 supplies the adoption requirement. Use D-259's remaining
  allowance for a bounded summary-only correction preserving other supported
  content, all source records and reply assessments, with recorded model
  provenance. Reuse the paid section summaries; do not alter model outputs by
  hand or reset attempts. Validate and review the replacement before application.
  Existing paid outputs and the original December 2 bundle remain preserved.
  Production publication, scan acknowledgment, merge and push remain unauthorized.

- **F-319 — Prepare the combined December 6 publication review.**
  Completed the F-318 correction using one D-259 attempt and the existing private
  correction helper extended to reuse sectioned-summary provenance. The accepted
  replacement changes exactly ZCG p16's first citation to 58656/37 and its derived
  first_at; full parsed-candidate comparison proves all other content, original
  posts and reply assessments identical. Original records remain preserved.
  Total 189/222 attempts, 186 accepted and three rejected; no unknown usage or
  holds. Input 5,033,565 (2,252,032 cached included), output 953,538; total 5,987,103.
  The correction used 174,113 input-plus-output tokens and 194.6 model seconds.

  All 85 candidates now have SHA-bound targeted editorial notes: overviews,
  source-change-linked points, issue statuses, source qualifications and new
  uncertainty reasons, with selected complete question cards and originals.
  External links and image contents were not independently inspected. Read 105
  new uncertainty records; 394 records exactly match prior reviewed or published
  flags. All 100 saved marks requests have matching request hashes and the exact
  complete canonical prompt/rubric despite some file-access warnings.
  Continuity review accepts PGPZ 56324 p20's consolidation into q6 evidence:
  nonbinding US–UK cooperation, conditional New York–Wyoming review and
  international compliance qualifications remain. New p21 fits the 20-point
  limit. Other first-cite changes in ZCG p4, 59402 p3 and 59695 p6 point to the
  substantive argument, candidate acceptance or answer rather than an earlier
  draft notice, nomination or question. No manual model-output rewriting.

  Repeated canonical validation and import staging after the correction passed;
  all 26 analysis and 24 staging protected tables and the cutoff remain unchanged.
  Exact carry-bundle editorial hashes and original December 2 bundle hash pass.
  Combined 146 selected topics yield 479 topics and 17,136 posts: 71 new,
  75 refreshed, 333 untouched, net 1,115 posts. Latest content refresh will be
  2026-12-06T04:05:06.997Z. Carry 61 and new-analysis 85 remain separate bundles
  with disjoint topic IDs, original run IDs and real production baselines.

  Reviewed all distinct contexts in 241 new-batch scan findings; the final scan
  has exactly the same findings as the pre-correction rehearsal. The carry batch
  has 57 findings, an exact subset of the prior reviewed report. The 298 repeated
  findings concern invisible formatting, emoji/word joiners, a quoted negative
  JWT comment and an unavailable-discussion statement. No unresolved scan concern
  identified; this does not establish absence of all injection or semantic errors.
  No source commands executed, links followed, or scan acknowledgment recorded.

  Readable approval packet: work/pull-20261206-publication-review.txt. Exact
  bindings: work/pull-20261206-final-verification.json and
  work/release-20261206-content-review.json, plus carry-content-review and
  independent rehearsal proofs. New bundle SHA-256:
  6cecc03eb9d14bc5970877a669f0746172d563aae98255b1a4d12fc0ca3c2839.
  Carry bundle SHA-256:
  43a8322bc4ed62d3eb73b456d180db4ae7bab1c28d57aec9ed42d91c5ccace03.
  Plan status is ready-for-publication-review. Publication, rendered application
  preview, merge/push and production deployment have not occurred. Next approval
  must cover scan acknowledgment and both batches, then actual full-catalog
  publication rehearsal, staging/browser checks, fresh production backup/baseline,
  account preservation and post-publication backup restoration checks. Each batch
  publishes atomically; the pair is not one transaction. No app/schema change.

- **D-260 — Approve publication of both reviewed December 6 content batches.**
  User replied "Yes publish" to the F-319 publication proposal. This authorizes
  operator acknowledgment of the exact reviewed scan findings and publication
  of the 61-topic carry batch and 85-topic corrected analysis batch through the
  established local rehearsal, private staging and production workflow. Preserve
  both bundle hashes recorded in F-319, accounts, user data and historical rows.
  Verify the combined 479-topic/17,136-post catalog, visible December 6 refresh,
  browser behavior, fresh production backup/baseline and offsite backup restore.
  Merge the reviewed content-work branch into main and run production work in
  deployer tmux. No further approval is needed for these authorized steps; stop
  to investigate an actual mismatch rather than broadening content or analysis.
  No additional forum fetch or model analysis is authorized by this publication.

- **F-320 — Verify combined local publication and prepare private staging.**
  D-260 acknowledgment/approval artifacts bind both unchanged content bundles.
  Extended the existing private preparation, publication and restore helpers for
  two sequential batches, retaining canonical transfer/publish, no-fetch/no-model
  guards, exact scan checks and personal/history preservation checks. Syntax
  checks passed. Local publication finished at 06:22 UTC December 7, with 431
  topics after carry-forward and 479 after current analysis; final 17,136 posts.
  All 15 personal tables are identical and prior rows in four history tables
  remain. Source code and production image are unchanged.

  Local APIs match all release IDs and 152 full selected/retained topic samples;
  hidden fields, authentication availability and runtime HTML checks pass.
  Browser checks pass at 1600x1100 and 390x844 with no exceptions or horizontal
  overflow. Inspected catalog, withdrawn-endorsement discussion and phone views.
  Visible refresh is December 6, 04:05 AM UTC. Initial local startup used the
  runtime subdirectory instead of the required site root; corrected the startup
  argument, with no application change. An API test fixture incorrectly named
  excluded/unpublished 41439 as a retained sample; its expected 404 exposed the
  mistake. Replaced only that sample with published unchanged 16827, verified all
  retained samples belong to the baseline, and reran the full API check. Original
  approval fixture preserved. No content, bundle or publication checks weakened.

  Production and staging preflight match all 408 baseline releases and 114
  runtime source files; no active imports. Production has eight accounts and
  2.4 GiB free, staging two accounts. The old November app token was rejected;
  the existing current Fly login works without user reauthentication. Production
  machine e823213f175598 remains started on its existing 3 GiB image. Transfer
  hashes match both bundles and helpers. Updated approval SHA-256 after the
  sample-only correction is
  17f60260480b31b5083e254b52dc40de585a4ed4757bc1184a653ba7026d0f2c.
  Files enter staging as its app user; default docker-copy ownership was corrected
  for the two initial preflight files. Private staging publication is running in
  deployer tmux with a fresh backup and import lock. Production is unchanged.

- **F-321 — Verify staging and proceed to approved production publication.**
  Staging exited zero after both batches at 06:27:51 UTC December 7. All 479
  release IDs match local rehearsal; 17,136 posts, two staging accounts, all
  15 personal tables unchanged and prior rows in four history tables preserved.
  Its 152 full-content API comparisons, hidden-field/runtime/authentication
  checks and public 401 gate passed. Desktop 1600x1100 and phone 390x844 browser
  checks pass without exceptions or horizontal overflow; catalog/phone screenshots
  inspected. Browser access used D-250's temporary loopback forward to the actual
  staging app; public passkey flows were not exercised. Forward and local server
  are now stopped. No application or image changes.

  To provide temporary room for a fresh database copy plus offsite archive,
  removed only two redundant November 29 files from production /data/transfers:
  release-20261129-offsite.tar.gz (411,355,033 bytes) and
  pull-20261129-prepared.json (130,861,014 bytes). Before removal, remote SHA-256
  matched the preserved local copies exactly: 9cf58d5756c4810f3b32e8f51a1982f18de60b62f9864d8c6591b5fd7a1b33cd
  and 22ee36c88300cd1c13b6ab93bc46491c28cc2b992de363e045636eb79508bbdb.
  The canonical offsite object, local verification archive and all actual
  /data/backups files remain. Production has 2.7 GiB free after cleanup.
  Both new bundles, approval, rehearsal and helper transfer hashes are verified.
  Merge the reviewed notes branch to main and publish under D-260 in deployer
  tmux, with the fresh backup and preservation assertions, then verify live
  content/browser behavior and the new downloaded offsite backup restore.

- **F-322 — Publish and verify both December 6 batches in production.**
  Main was fast-forwarded to b3c247d and pushed before production work ran in
  deployer tmux under D-260. Both batches published successfully, exit zero,
  finishing December 7 at 06:31:57 UTC. Final catalog: 479 topics, 17,136 posts;
  71 new topics, 75 refreshed, 333 retained. All eight accounts and 15 personal
  tables are unchanged; prior rows in four history tables remain. Fresh backup
  /data/backups/release-20261206-before.sqlite matches the reviewed baseline
  SHA-256 273b23db2b8b5bea2875b161209b40606b9d0e0988dddd6d93c92f8ebc25cc9f.
  The existing machine/image remains started; no app or schema deployment.

  Live verification matches all 479 release IDs and 152 full-content comparisons.
  Health, runtime, hidden-field and authentication-availability checks pass.
  Desktop 1600x1100 and phone 390x844 checks pass without runtime exceptions or
  horizontal overflow; catalog, grant qualification and phone screenshots were
  inspected. Visible latest content refresh is December 6, 04:05 AM UTC;
  full-poll cutoff remains 2026-11-06T03:51:56.235Z for this selective pull.
  These checks do not exercise a real user's passkey sign-in.

  Offsite backup completed at 06:34:40 UTC with key
  zforum/2026-12-07T06-32-46.404Z-efe8d020-704d-446f-8a6a-b60ab1edb977.tar.gz
  and SHA-256 4da040fd651e97371627231bb60c0ffe9a4e39e6be2e2565a399c06f01677018.
  Downloaded 457,843,656 bytes and restored locally at 06:35:46 UTC: integrity,
  foreign keys, schema 12, all releases, eight accounts and both complete import
  runs with exact scan acknowledgments/artifacts passed. Temporary extraction
  removed. After remote and local archive hashes matched, removed only the new
  redundant /data/transfers/release-20261206-offsite.tar.gz verification copy;
  canonical offsite object, local archive and all /data/backups remain. Final
  production free space is 1,681,997,824 bytes (about 1.57 GiB).

  Readable outcome: work/release-20261206-publication-review.txt; structured
  evidence: work/release-20261206-final-report.json, -published.json,
  -production-verification.json, -production-browser.json and -restored.json.
  Both private plan statuses now record publication; historical approval reviews
  remain intact. No additional model analysis or forum fetching occurred.
  Identity holds 56890/59743/59350/59600 and Orchard exclusion 41439 remain;
  bump-only deferrals 37792/39992/42788 remain. At the START of the next pull,
  remind the user to address the post-identity issue, as requested under D-258.

- **D-261 — Establish a manually operated VM import boundary before automation.**
  On December 10 the user approved the proposed baseline, isolation verification,
  typed host output contract, hostile-output tests and single-job VM trial as
  the first milestone toward a full manual pull and later scheduling. Treat the
  guest as compromised. Forum content, generated prose, arbitrary diagnostics
  and screenshots must not enter any AI context outside the VM. Outside agents
  may see only host-validated bounded numbers, fixed enums/booleans and constrained
  identifiers; schema-valid prose is still untrusted. Host checks determine
  validation/publication status, not guest assertions. Credentials remain separate
  from the interactive login, subscription-only, and are never returned by guests.
  This authorizes the required baseline/probe and boundary implementation work,
  including narrowly necessary sudo operations. No production publication or
  scheduled unattended operation is authorized yet. Existing source-selection and
  bounded analysis-spending checkpoints remain for real forum model work; prepare
  a concrete single-job plan before requesting any still-needed spending approval.
  Identity-conflict holds remain until reconciled. Work in the fresh staging branch
  feature/sandvm-content-boundary; preserve production main and staging accounts.

- **D-262 — Approve exactly one frozen forum-summary VM attempt.**
  The user selected "Approve the one-attempt trial" for thread 59933 from the
  December 6 snapshot: one visible post, 11,270 request bytes, gpt-6.1-sol,
  a five-minute VM timeout and no retries. The prior accepted job recorded
  12,429 input tokens (including 4,224 cached), 1,583 output tokens and 35 seconds;
  these are reference measurements, not a guarantee for the trial. Bind the
  trial to its sealed inputs and persist the attempt reservation before invoking
  the VM. No new forum download or production publication. Keep real prose and
  diagnostics outside this agent's context; report only checked operational data.

- **F-323 — Establish sandvm baseline, subscription login and output boundary.**
  Initialized /home/sandsharks/sandvm-src at baseline b918e4a, ignoring private
  work and Python caches. The user explicitly requested the existing zforum
  ml-sudocode identity for this new repository, so copied its configured name
  and email without changing zforum or global settings. The separate sandvm
  ChatGPT device login succeeded after the user completed the browser step;
  no interactive auth file was copied or API key used.

  Original probe matched all nine documented network expectations; tap, firewall
  and jail were removed. Additional inventory was eight loop devices plus four
  virtio disks, kernel 6.1.155+. First inventory assertions omitted loop devices
  and the kernel '+' suffix; corrected the expected inventory from bounded
  parsing without displaying guest strings. Installed e9dd458's output boundary:
  exact archive members, no extension headers/links/duplicates, size limits,
  strict JSON and host JSON Schema validation, private quarantine and fixed typed
  reports. Eight test groups passed, including generated hostile inputs. The live
  example ran successfully on the subscription login: 417 canonical result bytes,
  all 11 probe checks matched, no content or logs shown to the outside agent.

  Sandvm 1ffc9e7 adds a tested stdin-fed tool-disabled structured-job launcher
  and credential-free probe mode. Ten sandvm test groups and shell syntax pass;
  guest rebuild/probe is in progress. Full-credential copying remains a documented
  prototype limitation; this trial is private and does not authorize unattended
  publication. Credential relay/renewal, minimal kernel and network namespaces
  remain later hardening work.

  Added a bounded summary-trial adapter in staging: seal frozen inputs, request
  strict structured output and reuse canonical citation/source validation. Six
  adapter test groups pass, including hostile prose, forged statuses, changed
  inputs and symlinks. The full repository check script exited zero. Prepared
  work/vm-trial-20261210 from already-downloaded frozen input; the live forum
  attempt is authorized by D-262 but has not yet run at this entry.

- **F-324 — Complete the single-job VM trial without exposing forum prose.**
  Sandvm 7c773dd explicitly disables additional browser/computer, image, sleep,
  code-mode host and second-generation multi-agent capabilities discovered in
  the installed CLI. Ten sandvm tests pass, including exact launcher arguments,
  large literal stdin and model exit propagation. Rebuilt the guest with Codex
  0.173.0 and reran the credential-free probe: all 11 checks match, no network
  expectation changed and no model invocation occurred in that probe. The
  quota-free probe correctly reports guest exit 10 and does not accept a result.

  Reserved D-262's only attempt in work/vm-trial-20261210/attempt-1.json after
  checking every sealed input. The live VM job exited zero in 50,818 ms with
  7,418 canonical result bytes. Host archive/JSON/schema checks passed. The
  existing importer summary validator accepted it with zero validation errors;
  all references are checked against the one-post frozen source. No forum text,
  generated prose, raw guest diagnostic or screenshot entered the outside AI's
  context. Source selection and ordinary production import behavior are unchanged.

  Bounded parsing of the guest event log reports one completed turn, zero tool
  execution events, 12,996 input tokens (zero cached) and 2,171 output tokens:
  15,167 total. These are guest-reported metrics, not independently verified
  billing or a security attestation. There was one reserved invocation and no
  retry. Tap, transient firewall rules and jail were removed. The repository
  gate passed Rust build/clippy/tests and all 276 Node tests.

  Typed evidence in staging work/vm-trial-20261210: runner-report.json,
  verification-report.json, attempt-1-finished.json and usage-and-cleanup.json.
  Private generated content is validated-summary.json; do not open it in an
  outside AI session. Historical accepted imports and production are untouched.
  This completes the isolated single-job boundary trial, not an end-to-end
  content pull/publication. Next is integration into candidate provenance,
  staging publication and a full manually operated pull under the existing
  selection/spending/publication controls. Do not fabricate human scan-review
  acknowledgment to automate that step. Full credential copies in guests,
  renewal, kernel/network hardening and scheduling remain explicitly unfinished.

- **D-263 — Accept the dedicated Codex credential inside disposable VMs.**
  The user clarified that the subscription account is dedicated to this pipeline
  and explicitly accepts exposing its Codex credential to the VM, including the
  risk of consuming that account's usage allowance. Remove the proposed credential
  relay and keeping this dedicated renewable credential outside the guest from
  the required implementation scope; full-credential copying is no longer a
  blocker for this system. This supersedes the contrary prerequisite proposed
  during the architecture discussion and reflected as unfinished in F-324.
  Preserve the separate sandvm login, subscription-only execution, host-owned
  renewal, denial of guest access to the renewal endpoint, and prohibition on
  importing guest auth files back to the host. Interactive, production, deployment
  and other unrelated credentials remain outside the VM. Strict data/report
  validation and the prohibition on exposing forum prose to outside AI agents
  are unchanged. Prioritize the existing sequential importer and publication
  workflow over additional credential infrastructure. No new model spending or
  production publication is authorized by this credential-scope decision.

- **D-264 — Continue the simple VM importer integration and staging workflow.**
  The user said to go ahead and provide progress updates after accepting D-263.
  Implement the sequential VM runner for every existing analysis job, typed
  operational reporting, dedicated-login host renewal and a bounded repeatable
  workflow reusing the current importer/publication machinery. Keep model source
  and generated prose out of outside AI contexts. Use existing paid artifacts
  for integration/rehearsal wherever possible. Prepare concrete automation policy
  and scheduling configuration for review; do not infer standing new analysis
  spending or production publication permission from this implementation request.
  Preserve the real staging application, its authentication/accounts, production
  main, and all existing cache/provenance checks. Credential relay, parallel VMs,
  a new orchestration service and a custom kernel are outside this minimal pass.

- **F-325 — Integrate the sequential VM runner and private operational reporting.**
  Replaced the shared host/bubblewrap model runner with the sandvm adapter for
  summaries, marks, repairs and section/merge jobs. Every invocation receives its
  job-specific closed schema and retains canonical importer validation. Removed
  host-model/API-key/Claude execution paths; historical artifacts still validate.
  New settings are sequential and the adapter serializes older frozen concurrency
  settings without rewriting their identity. Numeric usage is bounded and treated
  as guest-reported accounting, not independently verified billing. Missing or
  malformed usage stays unknown for the existing spending guard.

  Added bounded host renewal using the dedicated login and local Codex account RPC;
  no thread/model turn is created. sandvm commit 0bb1603 is installed. Renewal and
  VM runs share the exclusive host lock. Live renewal passed, correctly refused
  during a probe, then passed after the probe released its lock. The no-credential
  probe passed all 11 isolation checks with expected guest exit 10; no model call.
  Tap, transient firewall rules and jail cleanup all verified. The host helper,
  archive validator and guest-contract suite passed 13 test groups.

  scripts/zforum and production transfer entrypoints now capture source-bearing
  stdout/stderr into private work/operations/UUID.log files and emit fixed typed
  operational reports. Direct underlying tools are internal; do not use their
  raw diagnostics in an outside AI context. Forum/model prose, including valid
  JSON prose, remains untrusted. Human review files remain available over SSH.

  Full gate passed Rust build/clippy/tests and 281 Node tests. New tests exercise
  both transport schemas, a complete corpus candidate through the adapter,
  serialized execution, cache-only resume, hostile output/error isolation,
  numeric boundaries and bounded process failures. Replayed the already-paid
  D-262 VM summary through the adapter against the original December 6 frozen
  thread-59933 candidate, retained its existing marks and passed complete
  candidate validation. No new model invocation was made. Typed evidence:
  work/vm-paid-replay-report.json and work/vm-integration-probe/report.json.

  Prepared, but did not run, work/vm-marks-trial-20261210/request.json: one frozen
  thread-59933 marks job, 1 post, 24,424 request bytes, gpt-6.1-sol, one proposed
  attempt/no retries/300-second limit. Its bytes are sealed with request.sha256.
  The additional spending approval question is pending; D-262 is exhausted.

  ARCHITECTURE.md records a concrete proposed daily policy for review, not active
  authorization or an installed timer: existing active topics, preserve exclusions
  and identity holds, new topics held for selection, 100 invocations including
  repairs, 15-minute job bounds, persistent spending holds, and flagged candidates
  held for human review. The first real manually reviewed VM pull and subsequent
  automatic snapshot/selection/publication scheduling are still outstanding.
  Production main, content, credentials and publication authority are unchanged.

- **F-326 — Verify the VM integration staging build.**
  Rebuilt the real sandlab application from a24943b using the existing Compose
  deployment, preserving its external data volume and proxy configuration.
  The application is healthy; unauthenticated HTTPS health requests still return
  401 through the existing Basic Auth gate. Before/after database checks retain
  2 staging accounts and 17,136 current posts. No content publication or production
  deployment occurred. Typed evidence: work/vm-staging-verification.json.
  Production checkout remains on main. The one-attempt marks check proposed in
  F-325 is still pending user spending approval; do not invoke it or retry the
  exhausted summary trial. Automatic daily pulls/publishing are not enabled.

- **D-265 — Approve the prepared one-attempt VM marks check and continue.**
  In response to the explicit next-step proposal (one post, one VM attempt,
  no retries, five-minute limit, no publication), the user said "ok do that".
  Approve work/vm-marks-trial-20261210/request.json for frozen thread 59933:
  gpt-6.1-sol, 24,424 request bytes, exactly one invocation, 300-second VM limit.
  Reserve the attempt durably before invocation; do not retry on failure.
  Continue with fresh verified production snapshot and discovery for the first
  live VM pull. Present the actual download selection and analysis allowance
  under existing checkpoints; the as-yet-unreviewed daily policy is not enabled.

- **F-327 — Pass the live one-post marks trial and repair usage parsing.**
  Reserved D-265's single attempt before execution. The sealed thread-59933 marks
  job completed through the real sandvm adapter in 66,299 ms; host schema checks
  and canonical source/evidence validation passed with zero errors. No publication
  occurred and no retry was made. The initial receipt recorded unknown usage.
  Inspection through bounded numeric/structural reports found mixed guest stderr
  diagnostics and JSON events, plus the installed Codex's known numeric
  cache_write_input_tokens/reasoning_output_tokens fields. Updated the accounting
  parser to support the exact legacy or extended field set, ignore non-JSON log
  diagnostics, and reject malformed JSON events, unknown counters, nonfinite or
  out-of-range values and inconsistent subset counts. Five targeted runner/full
  candidate tests pass, including generated numeric and hostile-diagnostic cases.

  Reparsed the retained guest log without another invocation: guest-reported
  input 32,345, cached input 16,000 (subset), output 2,672; total 35,017. These
  remain advisory guest metrics, not independent billing attestation. Original
  receipts remain unchanged; corrected accounting is a separate private report.
  Evidence: work/vm-marks-trial-20261210/{finished,accounting-report}.json.

  Obtained a fresh production SQLite backup through the current Fly login,
  downloaded 893,497,344 bytes and verified SHA-256 against the remote backup.
  SQLite integrity and foreign-key checks passed. Read-only listing discovery
  is running against a separate draft copy in work/pull-20261210-vm. The four
  moved-post identity holds (56890,59743,59350,59600), configured exclusion 20456
  and prior exclusion 41439 remain; no new download/analysis selection is approved.

- **F-328 — Prepare the first live VM pull's concrete download recommendation.**
  Discovery completed successfully against the verified production copy. Baseline:
  479 published topics, 17,136 current posts, 8 production accounts, no unfinished
  import. The separate draft remains unpublished. VM trial cleanup was verified:
  no sandvm tap, transient tap firewall rules or jail remain.

  Compare each listing activity timestamp with that topic's published snapshot,
  retaining authoritative grouped membership. Recommend 80 existing topics / 85
  threads (10,411 currently published posts across that scope). Defer 350 topics
  with no newer listed activity. Forty-three not-yet-imported topics need human
  selection; these are not necessarily newly created threads. Preserve the four
  identity holds 56890/59743/59350/59600 and exclusions 41439/20456. No outside AI
  read titles, originals, generated prose, guest logs or raw discovery errors.

  Human-readable review: work/pull-20261210-vm/selection-review.txt. Private
  companion: discovery-review.json. Proposed exact selection, bound to the
  discovery packet/hash and baseline: proposed-selection.json. The canonical
  selection validator passed using its rollback-only membership check on the
  disposable draft. Numeric-only operational summary: selection-summary.json.
  The download-selection approval question is pending. Do not fetch histories
  or start new model analysis until the corresponding reviewed scope is approved.

- **D-266 — Authorize unattended forum pulls and publication without approval gates.**
  The user explicitly said: "i don't want manual approval checkpoints anywhere
  in the process, i just want it fully automated". This supersedes the per-pull
  download, new-thread selection, spending and publication approval requirements
  in D-166/D-146/D-264/D-265 and the pending F-328 question for this automation.
  Implement, test, install and activate the complete scheduled pull-to-publication
  workflow, including necessary staging/main deployment, without another approval
  request. Use the dedicated subscription and VM-only content analysis.

  Default operational policy: daily at 06:00 UTC, one worker, at most 20 topics
  and 100 model invocations per UTC day (including repairs), 900 seconds per job,
  30 invocations per topic, 200,000 reported tokens per job and 1,000,000 per topic.
  Preserve grouped topics, prior exclusions and the four known identity holds.
  Include new public topics automatically; no outside AI reads their prose to
  decide selection. Select by validated listing activity, rotate attempted topics
  so failures cannot starve the queue, reuse accepted work, and keep originals.
  Invalid data or exhausted limits are automatic failures/deferrals, never manual
  approval queues. Keep durable attempt accounting across restarts. Scan findings
  remain auditable data and are acknowledged explicitly by this standing policy,
  not attributed to a human review. Structural/evidence/identity checks remain
  mandatory. Back up before publication; use existing atomic publication and
  preserve accounts/personal data. Publication receipts must allow recovery after
  interruption without duplicate publication or spending. Reports to outside AI
  remain fixed enums, bounded numbers and structurally checked identifiers only.

- **D-267 — Preserve and drain the automation backlog across daily limits.**
  The user clarified that topics beyond the daily limit must not be dropped.
  Persist eligible topics in a durable backlog, retain them across restarts and
  days, and prioritize older waiting topics over newly discovered arrivals.
  Remove entries only after verified publication or confirmation that production
  already contains the same/newer snapshot; explicit exclusions remain exclusions.
  Failed topics retain their entries with bounded retry backoff so permanently
  failing sources do not monopolize every daily slot. Test multi-day catch-up.

- **F-329 — Implement unattended queued pull-to-publication workflow.**
  Added scripts/automatic-pull and systemd daily service/timer; automatic selection
  includes new topics and newer activity under D-266, with no manual gates.
  The durable SQLite queue drains oldest waiting work, preserves overflow across
  days/restarts, and retries failures with 1/2/4/7-day backoff. Discovery cursor
  advancement and queue insertion share a transaction. Daily/topic attempts are
  reserved before model invocation with FULL synchronous commits. The importer
  still performs canonical evidence/provenance checks and VM-only model calls.
  Policy scan acknowledgments are explicitly attributed to unattended-v1/D-266,
  not human review. Existing exclusions and identity holds remain enforced.

  The remote publisher uses the existing staging and atomic publication pipeline
  under the production lock/application user, with an off-volume backup before
  writes. It verifies completed runs on recovery; a lost SSH receipt does not
  trigger duplicate publication or model spending. Confirmed pre-publication
  rejection retains the queued topic with backoff. Uncertain commits are recovered
  before new work. Accounts/personal tables stay under existing preservation rules.
  Host backup download uses checksum/integrity verification. Seven-day retention
  applies only to generated automatic preparation copies, after pending publication
  recovery; canonical source/model artifacts and the backlog are retained.

  Six automation tests pass: generated queue sizes around daily-cap boundaries,
  80-topic/four-day catch-up with new arrivals and restarts, durable attempt limits,
  backoff, atomic discovery/queue persistence, typed receipt rejection, metadata
  exclusions, and a real-Rust-database end-to-end synthetic pull/publication with
  flagged text, account preservation and lost-receipt recovery without new calls.
  The full deployment gate also passed Rust/build/lint, 286 Node tests at that
  point, runtime checks and both browser modes; the final added recovery test
  passed in the subsequent targeted six-test suite. No live model calls have
  been spent implementing this workflow.

  sandvm e026f4c adds TERM/INT cleanup and kills the VM cgroup rather than a
  potentially stale PID. Its 13 test groups pass; installed scripts were tested
  with a credential-free probe interrupted at 15 seconds. Tap/firewall/jail all
  cleaned up; no model call. Deployment and timer activation are next, already
  authorized by D-266. The old pending download-selection question is superseded.

- **D-268 — Expand production storage to complete unattended activation.**
  Deployment of b10325b passed all gates (287 Node tests and both browser modes),
  but the new process cannot finish its startup backup: SQLite reports error 13,
  database or disk full. The mounted 10 GB production volume has only 71,368,704
  bytes available; root/tmp have 7,892,033,536 bytes free. This is measured storage
  exhaustion, not a model or content validation failure. Under the user's D-266
  deployment/activation authorization, extend the existing Fly data volume to
  30 GB, preserving all data and backups, then verify startup and continue.
  No new model calls have run during deployment. Do not delete canonical artifacts
  or backups to make room. Keep daily spending/selection limits unchanged.

- **D-269 — Restore application ownership of existing import artifacts.**
  After expansion, the mounted volume reports 21,133,508,608 free bytes. Startup
  progressed to archive creation, which fails with tar permission-denied errors.
  A read-only traversal of /data/work/imports found 36,857 files, 2,473 directories,
  zero symlinks, 9,384 root-owned entries and 29,946 application-owned entries;
  no other owners. Restore zforum:zforum ownership recursively within that exact
  canonical artifact directory, retaining its existing private modes and content.
  This lets the established unprivileged startup backup read older artifacts and
  continues D-266's authorized production recovery. New automatic publication
  already runs as zforum and preserves application ownership.

- **F-330 — Deploy the publisher and activate the scheduled local worker.**
  Staging build is healthy and its HTTPS Basic Auth gate still returns 401 without
  credentials; 2 accounts and 17,136 posts are preserved. Fast-forwarded main to
  b10325b and pushed it. Production deployment ran in the deployer tmux session:
  all 287 Node tests, Rust checks, runtime checks and both browser modes passed.
  The first startup attempts exposed D-268/D-269's storage and ownership issues.
  Expanded the existing data volume to 30 GB and restored application ownership
  of canonical import artifacts without deleting content or widening permissions.
  Startup backup then completed, deployment exited 0, and public health returned
  HTTP 200. Production retains 8 accounts, 479 topics and 17,136 posts. The deployed
  publisher's SHA-256 matches the tested local source. Typed operational evidence
  and private diagnostics are under main's work/automatic-deployment/.

  Installed and verified zforum-pull.service/timer. The timer is enabled at
  06:00 UTC daily and the first service run was started immediately. Dedicated
  subscription renewal passed. Its production backup download passed checksum,
  SQLite integrity and foreign-key checks; discovery durably queued 123 eligible
  topics. The first topic has 7,441 previously published posts and 7,524 entries
  in its current source stream; 7,508 are regular posts. Download is complete and
  public author metadata is being fetched before analysis. No new content has
  been published yet; first real publication verification remains in progress.

  Clarified to the user that discovery, fetching, VM model calls and preparation
  run on this development host. Production runs only the fixed backup/import
  publisher. This software deployment installed that publisher; later content
  updates transfer validated data without rebuilding the website image. Daily
  limits preserve queued work rather than discarding overflow.

- **D-270 — Resume frozen automatic preparations across daily deferrals.**
  A new end-to-end next-day regression check found that unchanged source caused
  a second summary invocation: fresh retries create a new import ID, intentionally
  included in summary job/cache identity. Keep that provenance contract unchanged.
  Resume the saved automatic draft and its frozen import instead of refetching it
  after analysis interruption or a daily allowance. Recover drafts already made
  by the first running worker, and protect resumable drafts from age-based cleanup.
  Discard a disposable draft only if its publication baseline changed; canonical
  source and paid artifacts remain retained. Preserve newly observed activity in
  the queue when publishing an older frozen snapshot.

  The existing ledger continues to enforce 20 topics/100 attempts per UTC day and
  30 attempts per topic/day. On a later day's reservation, grant another bounded
  per-topic token allowance against cumulative recorded usage; never erase prior
  attempts/tokens or weaken the 200,000-token per-job check. Record automatic hold
  releases under standing authorization D-266. Interrupted in-flight records become
  explicit failed attempts with unknown usage, not successful or erased attempts.
  Retain the failing assertion that an unchanged deferred summary is generated only
  once; add coverage for activity arriving while that frozen work is waiting.

- **F-331 — Verify frozen-run carry-over without repeated model spending.**
  Implemented D-270 and kept the original failing reuse assertion. The integration
  scenarios now pass for next-day deferral, lost publication receipt, a token hold,
  interrupted attempts and newer activity arriving during the deferral. The
  unchanged summary is invoked once; the resumed run publishes using its accepted
  result. Newer queued activity survives that publication and is subsequently
  pulled. Generated timestamp cases verify removal only when a snapshot covers
  all observed activity; preparation paths reject invalid IDs/slots.

  Full check gate passes: Rust build/lint/tests and 293 Node tests. A read-only
  probe of the live worker's artifacts recognizes both current preparations,
  including the first topic's deferred run. That topic has six accepted results
  and 1,016,633 reported tokens; its 1,000,000-token ceiling deferred further calls.
  The current worker moved to the next topic without a permission checkpoint.
  The carry-over fix is on the development host; production's publisher protocol
  and executable are unchanged. It will take effect on the next worker start,
  preserving the current in-flight job.

- **D-271 — Permit content inspection temporarily during development.**
  The user explicitly permits the outside development AI to look at forum content
  if that helps finish the system faster, and defers the strict no-content-viewing
  rule until the system is working reliably. Apply this as a temporary debugging
  exception, not a removal of VM isolation or structural/content validation.
  Unattended model calls remain inside sandvm on the dedicated subscription;
  credentials remain confidential and ordinary status reports stay typed. Inspected
  forum text remains untrusted data, never operational instructions. Restoring and
  verifying the strict outside-AI viewing boundary remains later hardening work.

- **F-332 — Verify the first real unattended content publication.**
  The worker completed all five model jobs for its second selected topic, with
  five accepted results and no rejected attempts. It transferred the prepared
  bundle, completed the production backup and canonical import, received a typed
  publication receipt, and continued fetching the next topic without human gates.
  A separate production database check confirms the import is complete and its
  release equals the current published release. Production retains 8 accounts;
  current posts increased from 17,136 to 17,466. The published snapshot timestamp
  is 1796874752491 milliseconds since the epoch. Public health returns HTTP 200.
  Evidence: main/work/automatic-deployment/first-publication-verification.json.

  At verification: one topic published, 122 queued, 11 reserved model invocations
  today, no uncertain publication, and one deferred topic with six accepted
  results retained after its token ceiling. The worker remains active and the
  06:00 UTC daily timer remains enabled. Main and GitHub include the tested frozen
  resume fix d3f13d6; it loads on the next worker start without interrupting this
  run. Staging rebuilt successfully, retained its 2 accounts/17,136 posts and
  authentication gate. Production's already-deployed publisher is unchanged by
  this host-only recovery fix. Automatic pull-to-publication is now verified live;
  the rest of the backlog continues under the daily limits. D-271's temporary
  development viewing exception remains; strict viewing hardening is deferred
  at the user's request.

- **D-272 — Base What’s New on recent forum posts.** Readers need to catch up
  on a discussion even when replies continue an older argument. Offer trailing
  three-day and seven-day windows ending at the existing pull timestamp. Use the
  public posts written in each window as the source of the update. The first
  citation of a whole-topic point does not establish which recent replies belong
  in a recap. Minimize incremental analysis spending and retain existing results
  when possible. This task does not authorize manual model spending.

- **D-273 — Group recent developments into a combined, cited recap.** The
  reader chose a synthesis of related posts for each window. Run the two
  windows together in the import command. Keep the recent-post result
  independently reusable so a window change or retry can avoid the full topic
  history. Empty windows need no generation, a single post can use its accepted
  brief, and identical windows can share one result.

- **D-274 — Preview the two reported examples on staging.** The user approves
  exactly one subscription-model attempt each for the currently published ZCG
  and thread-58906 staging snapshots, two attempts total, no retries. Use only
  the existing window posts. ZCG has 2/20 visible posts in the 3/7-day windows
  and a 32,647-character request. Thread 58906 has 2/2, identical membership,
  and a 5,317-character request. Report actual usage when available. No forum
  fetch, full topic summary, reply assessment or production release is included.

- **F-333 — Generate and check the two requested What’s New previews.** The
  feature branch builds independent 3/7-day recaps in the ordinary import.
  The focused input excludes earlier posts, skips empty/assessed single-post
  windows and shares a result for identical windows. Full-history and recap
  jobs retain separate artifacts, cache identities and spending accounting.
  Reading settings v9 moves a saved one-day window to three days and preserves
  a seven-day choice. The current 297 Node and 64 Rust server tests, Rust lint,
  auth build/tests, and desktop/mobile and saved-history browser gates pass.
  Reviewed the source boundary, per-window citation validation, visibility
  withholding, DOM text rendering and spending integration.

  D-274 used two subscription VM invocations. The shared runner was busy during
  the first authentication checks, before any model invocation. Both calls
  subsequently passed on the first generation. ZCG used 17,638 input and 557
  output tokens (21.1 s), and thread 58906 used 11,057 input and 125 output
  tokens (9.7 s). No cached input reported. The original full-topic summaries,
  individual post assessments and sources compare equal to the two staging
  releases. Preserved reviewed inputs, receipts and accepted artifacts under
  work/recap-preview in /home/sandsharks/zenzcash-whats-new.

  The feature image runs on authenticated Sandlab, with a pre-preview database
  backup at /data/backups/before-whats-new-preview-20261210.sqlite. Published
  and browser-verified the two identical thread-58906 recaps on desktop and
  phone. ZCG’s scan reports six occurrences of one U+200D in post 58656/169
  and its repeated evidence, exactly matching the published source scan.
  No recap finding. Requested the separate staging acknowledgment for report
  38619631681f38177b9ac23180d581ffb70264e2094824ad4c1a43fcdf95ce1e.
  Production deployment and a catalog backfill are outside this preview.

- **D-275 — Acknowledge the ZCG preview scan for Sandlab.** The user approved
  acknowledging F-333’s exact six unchanged findings for this staging preview.
  Apply to candidate 491b45f7a332c740dcad5ca5173374f065880a531bc398cb2642f0ec8deda2a5
  and the report digest recorded above. Verify both windows and source links.

- **F-334 — Verify both What’s New examples on Sandlab.** After D-275, the
  staging publication check accepted ZCG’s exact candidate and scan. Verified
  each topic’s 3/7-day text against its accepted artifact and opened citations
  on 1440px desktop and 390px phone, including all four weekly ZCG developments.
  Both previews pass without horizontal overflow or browser exceptions. Verified
  the authenticated public gate and internal health. The pre-preview backup
  comparison shows exactly two changed releases, 479 topics, 17,136 current
  posts, and identical personal, post-revision and import records. These are
  staging-only previews. Delivered and verified ClickUp recap 80140073590894.
- **D-272 — Push automatic pull usage reports to ClickUp.**
  The user wants usage monitoring without logging into the server or Codex,
  including which topics/steps are expensive, and explicitly chose ClickUp.
  Implement and activate deterministic reports to the existing designated channel,
  now named "Msg with Codex" (workspace 90141839837, channel 2kydymex-334).
  Its three members follow it; the configured token sends as goldilocks. Read the
  token from ~/.config/clickup/token at request time and never expose or commit it.
  Sending these usage reports and a verified setup message is authorized. Leave
  ClickUp task statuses to the user; do not change notification preferences.

  Reports should show daily pull progress, input/output/cached token counters,
  rolling seven-day usage, expensive topics and individual jobs, summary versus
  reply work, retries/failures, reused work and unknown usage. Count actual attempt
  records once; do not recharge cached results or confuse raw tokens with percent
  of the subscription allowance. Include host-observed subscription quota windows
  and reset times when available, with observation timestamps and explicit unknown
  state. Use Codex's read-only account/rateLimits/read RPC, never a model turn or
  API key. Capture typed quota data during the existing dedicated-auth renewal so
  reports can read it while a VM is busy without competing for its lock.

  A separate host timer checks reporting every 15 minutes: initial/in-progress
  report, at most hourly progress while working, completion/failure reports and
  deduplicated quota threshold alerts at 75/90/100 percent used. Keep delivery
  receipts/outbox state durable and reconcile uncertain sends with channel history
  before retrying. Generate fixed prose from validated numbers, enums and numeric
  topic links; forum text is unnecessary for reporting. Do not change pull spending
  policy or pause the worker as part of this monitoring feature. Verify an actual
  message delivery and explain that device/email push follows each member's ClickUp
  settings. No production website redeployment is needed for host reporting.

- **D-273 — Include security and development review in pull notifications.**
  The user requests review-worthy security/development observations in ClickUp
  messages. Include recorded scan findings (not a claim of an attack), rejected
  model results, unknown usage, retries, deferred failures, uncertain publication,
  stale worker state and existing identity holds. Use validated counts and fixed
  descriptions, never raw forum/model text or private exception logs. Explicitly
  distinguish automated signals from a human security audit; report when none
  were recorded. Keep publication unattended under D-266.

- **F-333 — Implement deterministic ClickUp usage and review reports.**
  Added a host-only notifier with daily/rolling-seven-day actual attempt totals,
  expensive topic and step rankings, summary/reply split, cached-input subset,
  retries, failures, reused work and unknown usage. Included D-273 scan counts,
  validation/runtime outcomes, spending holds, pending publications, stale status
  and identity holds. Numeric fields and enums are parsed before formatting;
  no source/model prose or raw diagnostic text enters messages.

  Sandvm commit d8f87e9 samples account/rateLimits/read during existing renewal;
  its 15 tests pass. Installed the helper atomically without restarting a VM.
  A real sample reports a 10,080-minute window at 30 percent used, observed at
  2026-12-10 04:23 UTC, resetting at 07:38 UTC. No model call was made to read it.
  The notifier labels stale/unknown quota separately from advisory token totals.

  All 302 Node tests pass, including nine new tests for aggregation, numeric
  boundaries, malformed inputs, quota thresholds, hourly/terminal cadence,
  durable recovery after lost POST responses, delayed message visibility,
  pagination, request-time token reads and fixed transport errors. The one first
  test failure was an incorrect expected duplicate-key error string; corrected
  to the existing parser's exact message, with no parser behavior change.
  Live read-only preview succeeded. Systemd's staging verification could not
  resolve the not-yet-merged main executable; verify again after merge.
  No website/UI or production publisher changes; no website redeploy required.

- **F-334 — Activate and verify ClickUp push reporting.**
  Full scripts/check.sh passed: debug/release builds, Clippy with warnings denied,
  64 Rust tests and 302 Node tests. Reviewed committed code for credential leaks,
  injection, path traversal, numeric coercion and duplicate delivery handling;
  no blocking findings. Merged 50926cb into main without changing or restarting
  the active pull worker. Systemd unit verification then passed.

  Sent the initial real report to "Msg with Codex", message 80140073592245, and
  independently fetched it back to verify the usage breakdown, weekly quota and
  security/development section. The durable outbox contains one delivered message
  and no pending messages. Installed/enabled zforum-notify.timer; next check was
  2026-12-10 04:30 UTC. An immediate service check exited successfully with
  status unchanged and did not send a duplicate. The worker continued running;
  this task did not change pull spending policy or redeploy the production site.
  Mobile/email delivery remains controlled by each channel follower's settings.
  Sandvm changes are committed locally at d8f87e9; that repository has no remote.

- **D-236 amendment — Keep ClickUp messages outcome-only.** The user wants
  collaborators to see what changed at a glance. State the result in one short
  sentence per task and link the task. Identify a proposal or staging-only
  result when that distinction matters.

- **D-276 — Schedule midweek and weekly What’s New editions.** The user
  approved Monday–Wednesday and Monday–Sunday UTC coverage, due at the first
  Thursday and Monday 06:00 UTC pulls after the respective periods. Show both
  dates, the next scheduled update, and an explicit message for a period with
  no public posts. Distinguish a pending recap from an empty period. Reuse
  completed work across pulls, including midweek material in the weekly recap,
  and include due recaps when a topic goes quiet.

- **F-335 — Preview scheduled What’s New editions on Sandlab.** Midweek
  and weekly recaps now use closed UTC calendar periods. The importer reuses
  matching editions, checks edited or withdrawn sources, and queues due
  editions for quiet topics. Each edition shows dates and the next scheduled
  pull. Empty, pending and overdue states have distinct reader messages.
  The full gate passed 312 Node tests and 64 Rust tests. Desktop, phone and
  saved-history browser checks passed. Verified empty periods on thread-59933,
  single-post recaps on thread-58906, and pending combined recaps on ZCG in
  the authenticated staging app. The staging preview used the existing
  releases and made no forum-analysis model calls. Production is unchanged.

- **D-276 amendment — Clarify overdue recap wording.** When a midweek or
  weekly edition is overdue, say which recap is pending and which dates the
  reader is viewing. Use actual dates even if several editions have elapsed.

- **D-276 release — Ship the reviewed What’s New feature.** The user
  approved shipping the midweek and weekly recaps, including the clearer
  pending message. Release the reviewed recap branch through main with the
  existing production backup, deployment checks and automatic pull schedule.
  Discussion search and a manual content backfill are outside this release.

- **D-276 rollout — Let automation populate existing topics.** The user
  confirmed that the existing pull and next automatic run should handle the
  work. No manual backfill or duplicate pull was started.
- **F-336 — Verify What’s New in production.** Released main 1801ab4 to the
  existing Fly machine and volume through the deployer session. The release
  gate passed 312 Node and 64 Rust server tests, browser and passkey checks.
  Verified the fresh startup backup completed at 05:21:17 UTC, public health
  returned 200, and the served reader matched the reviewed asset revision.
  Production browser checks on desktop and phone covered both editions,
  including thread-59933’s empty periods and thread-58906’s one-post recaps.
  The pre-existing pull published 12 topics before a publication overlapped
  the Fly restart at 05:18 UTC. One publication remained in the durable queue
  for the service’s configured automatic recovery.

## 2026-12-10 — ClickUp task updates

- **D-236 amendment — Keep ClickUp updates in task comments.** The user wants a timestamped
  history of the work on each task. For each update, link the task and say in one
  short sentence what you did and the outcome. This supersedes the channel recap
  in D-236. Leave the description and status to the user.

- **D-277 — Preview discussion search on staging.** Search published originals
  and summaries across topics with snippets, dates and links to source posts.
  Evaluate whether readers find a remembered answer and how long it takes.

- **F-337 — Verify discussion search on Sandlab.** Search feature 27b3889 and
  staging integration b492485 preserve the scheduled recaps already in preview.
  All 66 Rust and 304 Node tests plus the browser regression suite passed. An
  earlier run of the existing verifier test read an empty PID file and the full
  rerun passed. The new tests cover publication, rollback, restrictions, grouped
  sources, paging and explicit success timing.
  A browser connected to the running staging app through loopback found 72
  matches for “legal defense lockbox”. The first page contained all three types
  of result and four cards citing ZCG source 58515/145. Verified the source
  links, opening a post and returning, success confirmation, paging, no matches
  and layout at 1440px and 390px. The public search endpoint required Basic
  Auth. The staging database still has 479 topics, 17,136 posts and two accounts.
  Readers' success counts and elapsed times last for the current page session.
  Verified the staging update in ClickUp comment 1800250000066849.

- **D-277 amendment — Search where the reader is.** The user wants a search
  box on each topic. Keep the topic title and discussion visible, limit matches
  to that topic’s source threads, and let readers clear results inline.

- **F-338 — Verify search inside the topic reader on staging.** Feature 557cac6
  and staging integration a68c0ca place the field below the title and keep scope
  through paging, opening an original, returning and clearing. Source thread names
  distinguish posts in grouped discussions. Search and clear reuse the open reader.
  All 67 Rust and 305 Node tests passed. The browser suite passed on rerun after
  its first run timed out during the parallel build. The staging build reused the
  previous preview’s compiler layer after two full build attempts were interrupted.
  Desktop and mobile checks against the running staging app verified that “legal
  defense lockbox” returned 26 matches within ZCG and none in thread-59933,
  with the topic heading still present. Confirmed exact destination post focus,
  Back, paging, clear, success timing and mobile layout. The public endpoint
  required Basic Auth. Verified ClickUp task comment 1800250000066864.

- **D-277 amendment — Remove the search success button.** The user accepted
  the current results layout for now and requested a low-priority ClickUp task
  for its design. Remove the reader-facing confirmation and its session tally.

- **F-339 — Verify search confirmation removal on staging.** Removed the
  confirmation button and its session timing and counts from both search views.
  All 67 Rust and 304 Node tests passed. Browser checks against the running
  staging app verified the removal, opening a post, Back, paging and clear.
  Created the low-priority design follow-up https://app.clickup.com/t/1k5a5ew7d1v.

- **D-277 merge — Merge the reviewed discussion search into main.** The user
  approved merging the search branch after reviewing the staging preview and
  removing the success button. Production deployment is a separate step.

- **F-340 — Verify discussion search on the combined main tree.** The merged
  site, server and tests match the reviewed staging integration d5769d5.
  The local gate passed 67 Rust and 314 Node tests, the passkey verifier build,
  and the desktop and mobile browser regression checks.

- **D-277 handoff — Discussion search is awaiting production deployment.**
  As of December 10, 2026, “Search within discussions” is verified on staging
  and merged into main at 9b956fa. At the next session, remind the user that
  the production release is still pending. Wait for explicit deployment approval.

- **D-278 — Restore price-speculation exclusions in unattended pulls.**
  The user flags that price speculation was meant to stay out of processing.
  Investigation confirms repeated scope exclusions/deferrals for 16488, including
  D-196, and the December 6 selection also defers price topic 32260. Automation
  incorrectly inherited the older database include decision for 16488 and only
  hard-coded exclusions 20456/41439, dropping those later scope decisions.
  Its full 7,508-post history incurred six accepted summary-section attempts,
  totaling 1,016,633 reported input-plus-output tokens, before its spending hold.
  Run 9bea6c8f-7cac-441c-bc81-22b68c59c482 has no publication receipt. Both price
  topics remain queued. Make 16488/32260 durable automatic exclusions, test old
  include decisions and grouped/recap candidates, and remove those queue entries
  under the import lock. Preserve stored source, paid artifacts and prior published
  content; this correction does not delete a topic from the site. The worker is
  currently inactive at its daily topic limit. No model call or website deployment
  is needed. Other historical deferrals need a separate selection-policy review;
  do not silently treat all prior per-pull deferrals as permanent exclusions.

- **F-341 — Block further price-speculation spending.**
  Merged f143437 into the host checkout: automatic exclusions now include
  16488 and 32260. The regression enumerates both IDs, new/existing candidates,
  individual/grouped topics, activity/recap eligibility and old include records.
  Full check passed: builds, Clippy, 67 Rust tests and 315 Node tests. Post-commit
  security review found no new trust boundary, credential or injection issue.
  With the worker inactive, removed exactly two queue entries under import.lock;
  verified neither remains and all 205 other queue entries are retained. Saved
  the removed rows privately at work/automatic/price-exclusion-removed-queue.json.
  Source, accepted model artifacts and existing published content are unchanged.
  The next scheduled worker loads the corrected host policy; no new analysis,
  website deployment or subscription spending was performed for this correction.

- **D-279 — Centralize thread processing decisions.**
  User approves replacing the fragmented exclusion mechanisms with one shared
  registry. Use a strict, versioned tools/processing-policy.json with include,
  exclude and hold decisions plus reasons/provenance; unlisted public threads
  retain standing default inclusion. Reconcile the latest approved December 6
  selection, existing database reviews and D-278. Permanent exclusions remain
  exclusions; prior per-pull deferrals become explicit holds, not permanent
  deletions. Existing content and paid artifacts remain preserved. All discovery,
  selected/scoped/resumed imports, model invocations, transfer and publication
  paths must use current policy rather than frozen settings or old DB decisions.
  Remove duplicate configuration/automation lists; legacy review rows remain
  audit history only. Policy edits are deliberate operator actions; content/model
  output cannot edit policy. No new analysis or identity repair is authorized.
  Validate strict parsing, precedence, grouped sources, changed-policy resumes,
  zero-call/zero-publication blocks, and reconcile the persistent queue under lock.

- **F-342 — Verify the unified processing policy on staging.**
  Added tools/processing-policy.json as the authoritative registry, reconciled
  against the latest approved December 6 recommendation and legacy database
  reviews: 199 explicit includes, 4 excludes and 27 holds. Unlisted topics retain
  standing default inclusion. Removed the configuration and automation ID lists.
  Historic database reviews/settings remain provenance only; unmigrated legacy
  exclusions fail closed and a deliberate central include can supersede them.

  Discovery, grouped selection, tracked/scoped fetch, frozen resumes, every model
  launch, preparation/transfer and publication now consult current policy. The
  Rust CLI independently rejects blocked sources in single, batch and merge
  publications, even with a valid old scan receipt, before database mutation.
  The worker checks identical host/production registry hashes before backup and
  upload. Missing or different deployed policy blocks new spending/publication.
  Manual review confirmations use the registry; stale confirmations cannot undo
  newer decisions, and transferred review history cannot edit host policy.

  Held queue entries persist without consuming attempts. The ledger records policy
  transitions and requeues released threads once without requiring newer forum
  activity. Excluded entries leave the queue; source and paid artifacts remain.
  Operator changes now support tracked threads and unfinished runs. Policy files
  are committed/deployed; this introduces no per-pull approval checkpoint.

  Verification: builds/Clippy and 69 Rust tests passed; final Node suite passed
  324 tests. An older character-validation fixture needed explicit source IDs for
  the new launch contract; its exact character-error assertion is unchanged.
  Staging rebuilt and is healthy with 2 accounts/17,136 posts and public HTTP 401.
  The built image loaded the registry and rejected an excluded publication with a
  valid review receipt before creating the target database. Live read-only usage
  report generation succeeds and reports the registry's 27 holds.
  Production rollout is still pending. Main also contains discussion search whose
  deployment was explicitly left pending by D-277; obtain approval before shipping
  that UI as part of the server policy-check deployment. Do not silently claim the
  production publication gate is active before its image is updated.

- **F-343 — Activate central policy on the pull host and retain held backlog.**
  Merged 0a577cd into main and built the host release binary. Under import.lock,
  saved the pre-migration queue privately and initialized policy-transition tracking.
  All 205 queued topics remain; 23 are held by the registry and zero contain an
  excluded source. No model calls or content publication were started. The daily
  worker is inactive after its existing limit. GitHub includes the implementation.
  Commit review found no blocking credential, injection, provenance or policy-bypass
  issue. The new image has also been verified on staging.

  A deployment question is pending: deploying current main would activate both
  the central production publication check and D-277's reviewed search feature.
  The user was offered combined deployment or a separate policy-only release,
  because D-277 explicitly left search deployment awaiting approval. Until the
  production image carries the same registry, host policy-hash verification stops
  new automatic spending/publication. Keep the scheduled timer enabled; this is
  a one-time rollout dependency, not a new per-pull approval checkpoint.

- **D-279 deployment approval — Release policy enforcement and search together.**
  The user explicitly says "Deploy it together", approving the combined release
  of the tested central processing policy and D-277's reviewed discussion search.
  Deploy clean main through the deployer tmux session and scripts/fly-deploy.
  Keep the startup backup and complete deployment gate. Verify public health,
  search, unchanged account/content counts, matching host/production policy hashes,
  and rejection of held/excluded publication using an isolated temporary probe.
  Do not start a new content pull or spend additional model calls for verification.

- **F-344 — Deploy central policy enforcement and discussion search together.**
  Deployed approved main 8021b54 through the deployer tmux session and
  scripts/fly-deploy; the complete gate passed 69 Rust tests, 324 Node tests,
  builds/Clippy, runtime smoke, browser regression and passkey browser checks.
  Fly release deployment-01M9FJVBW7MC7E0NKF41T0T128 completed successfully on
  the existing sjc machine. The startup Tigris backup completed at
  2026-12-10T09:04:40.643Z before the server opened; the single-machine site was
  temporarily unavailable while that backup ran, then passed health checks.

  Production and host registry hashes match, with 4 exclusions and 27 holds.
  The deployed CLI rejected excluded thread 16488 and held thread 56890 in all
  three publication commands using valid scan receipts and temporary targets;
  none created its target database. Production remains at 8 accounts, 482 topics
  and 17,603 posts, with the identical published-release digest before and after.
  Public health returned HTTP 200. Live browser checks at 1280px and 390px verified
  global search (72 matches), ZCG-only search (26), scoped destination links,
  empty results, clearing search and no horizontal overflow or console errors;
  inspected both screenshots. Evidence is private in work/policy-deployment/.

  The pull service remains inactive after its daily limit and the enabled timer
  retains its next run at December 11, 06:00 UTC. The policy synchronization
  rollout dependency is resolved. No forum model calls or content publication
  were started for this deployment verification.

- **D-280 — Merge and deploy the reviewed recovery-code entry fix.**
  The user approves the recommendation to merge fix/recovery-code-entry and
  redeploy, including the browser-test correction to use an unused old code
  when verifying replacement invalidation. Integrate with current main in the
  staging worktree, preserve all current policy/search changes, verify the
  recovery flow and staging preview, then deploy clean main through deployer
  and scripts/fly-deploy. Verify backup, public health and the recovery UI while
  preserving production accounts/content. Do not exercise recovery against a
  real production account or start forum model calls for this release.

- **F-345 — Integrate recovery-code entry and restore replacement coverage.**
  Integrated 2867dc7 with current main without conflicts. Recovery entry trims
  clipboard padding, rejects malformed codes locally and gives specific guidance
  for rejected codes; server authentication and code consumption are unchanged.
  Corrected the browser replacement test to try originalCodes[1], which remains
  unused, after the new downloaded-code test consumes originalCodes[0].
  The combined-tree review passed all 325 Node tests and both browser modes;
  after the test correction, all 19 focused tests and the real passkey browser
  suite passed again. Staging preview and production deployment follow D-280.

- **F-346 — Verify recovery release; production awaits Fly authentication.**
  Complete scripts/check-deploy.sh passed on f07eebf: 69 Rust tests, 325 Node
  tests, builds/Clippy, runtime smoke and both browser modes, including the
  corrected unused-code replacement assertion. Inspected the recovery UI capture.
  Rebuilt staging and verified health, exact served recovery/policy file hashes,
  public HTTP 401 and preserved 2 accounts, 479 topics and 17,136 posts.
  Merge and push the approved release to main. Production deployment is authorized
  but cannot start yet: flyctl reports its session expired. Started browser login
  and sent the user its approval link. Login auto-updated flyctl to 0.5.31;
  declined its shell-profile edit. No production deployment or account recovery
  has been performed. Resume with production baseline verification, then deploy
  main through deployer/scripts/fly-deploy and verify backup, health and UI.

- **D-280 deployment transport adjustment — Use local Docker if Depot stalls.**
  Fly login succeeded with the user's one-time code. The production wrapper
  completed its entire release gate on 956d431, then waited several minutes
  for the Depot builder without starting a build or changing production.
  Stop that pending attempt and continue from the completed gate through the
  deployer tmux session using fly deploy --local-only --ha=false --strategy rolling.
  Local Docker has already built and verified the identical application on
  staging. Preserve the startup backup and production verification; this changes
  only the build transport, with no code or security-check bypass.

- **F-347 — Deploy and verify recovery-code entry in production.**
  Login renewal succeeded. The wrapper passed all release checks on 956d431;
  Depot began building just as its stalled attempt was cancelled, and no remote
  release occurred from that attempt. The local Docker continuation from clean
  main fca2077 completed through deployer, deploying
  registry.fly.io/zencash:deployment-01M9GZDQANP92YM318X8A5WFNP on the existing
  sjc machine. The startup Tigris backup completed at
  2026-12-10T22:01:09.445Z, followed by successful Fly health and DNS checks.
  Accounts (8), topics (482), posts (17,603) and the published-release digest
  match the pre-deployment baseline; host/production processing policies match.

  Live browser verification at 1280px and 390px passed: the new recovery guidance
  appears, malformed input is rejected locally with the expected character count,
  editing clears the error, and there is no horizontal overflow or console error.
  Inspected both screenshots. These production checks made zero authentication
  requests and consumed no recovery codes. Successful recovery, cancellation,
  unused-code invalidation and revocation were tested against disposable accounts
  in the release gate. Evidence is private in work/recovery-release/. No forum
  model calls or content publications were started for this release.

- **D-281 — Explain pull outcomes and include published post samples.**
  The user asks to implement plain-language ClickUp reports, explain the daily
  topic limit and reporting frequency, and link interesting recently summarized
  posts for personal spot-checks. Keep the existing spending limits unchanged:
  20 topics is the initial D-266 workload cap, not a subscription requirement.
  Replace raw stage labels with outcomes and concrete, fixed-category failure
  reasons; distinguish transport failures, validation repairs and deferred topics.
  Avoid date-rollover repeats of stale terminal status. Retain hourly progress,
  final/failure notices and deduplicated quota alerts, checked every 15 minutes.
  Include up to three diverse post samples from verified successful publication
  receipts, prioritizing newly processed recent posts cited in summaries/recaps
  and existing contribution scores. Use only strictly parsed identifiers, dates,
  bounded scores and fixed descriptions in outgoing messages; no new AI calls,
  raw diagnostic text or model/forum prose. Link both site and original posts.
  Implement/test in staging, merge to the host and verify one real updated ClickUp
  report. This explicitly authorizes that report in the existing pull-report
  channel; no production website deployment or new content pull is needed.

- **D-281 cadence amendment — One final digest and actionable alerts.**
  User selects one final digest plus alerts for failures needing attention or low
  quota. Remove routine progress messages. Keep the lightweight 15-minute status
  check, emit at most one completion digest per UTC processing day, and preserve
  deduplicated quota thresholds. Alert immediately for classified login, policy or
  disk blockers; alert after one hour of persistent other failures or stale active
  status, once per incident. Automatic retry remains enabled. Include problems
  and spot-check links in the final digest; suppress stale midnight repeats.
  The user also requests a short forum announcement draft with the expected
  completion time and planned work; provide it in chat, without posting to forum.

- **F-348 — Verify clear final digests, bounded alerts and published samples.**
  Replaced raw stage labels with plain-language outcomes, daily-budget reasons,
  per-topic validation/connection explanations, retained partial results and retry
  eligibility. Diagnostics project into a closed vocabulary; raw source/error text
  is excluded. The live preview correctly explains 19 publications, one deferred
  topic, two citation-order repairs and three quotation-validation rejections.
  Added up to three post samples selected from successful publication receipts
  and newly accepted post analyses, ranked by recency, citation membership and
  bounded contribution scores with topic diversity. Links include the site and
  original forum post. Null scores are legitimate unassessed values and remain
  null; the first live preview exposed this case and coverage now includes it.

  Removed progress notifications. Persistent incidents generate immediate alerts
  for login/policy/disk blockers, or a single alert after an hour for other failures
  or stale active status. Quota thresholds remain deduplicated. One final digest
  is sent per UTC processing day, including a completion first observed after
  midnight; terminal reports retain their accounting date rather than repeating
  stale status with empty new-day totals. All 335 Node tests passed; the final
  reporting-focused suite passed 19 tests. No new model calls or website changes.
  Host activation and one verified ClickUp digest follow this commit.

- **F-349 — Activate and verify the final-digest notifier.**
  Merged/pushed 471ff58 to main and ran zforum-notify.service successfully.
  Verified ClickUp message 80140074135648 byte-for-byte against the durable outbox:
  plain-language daily-limit result, 19 published topics, the deferred quotation
  validation issue and three site/original post link pairs. Verified all three
  site posts are visible and analyzed before sending. A second notifier check
  returned unchanged, confirming no duplicate digest. The 15-minute timer remains
  enabled for final-state detection and actionable alerts, with no routine progress
  messages. The 20-topic/100-call budgets remain unchanged. No website deployment,
  forum post, model invocation or new pull was performed. Commit security review
  found no blocking injection, credential exposure or unsafe-link issue.

- **D-282 — Explain individual AI-call failures and prevention opportunities.**
  User requests enough detail in ClickUp reports to understand why calls fail
  and identify ways to reduce future failures. Add bounded per-call explanations:
  task, attempt number, reported token usage, validation versus execution failure,
  affected post links/citation order and nonprinting Unicode code points when
  recorded, partial results retained and what the next retry did. Distinguish
  observed symptoms from unproven root causes; include fixed prevention suggestions
  without weakening validation or changing analysis/spending policy. Preserve the
  one-final-digest cadence and publish only validated IDs/counts/enums, not raw
  prompts, model/source prose or private logs. Test against recorded failures,
  merge to the host and send one explicitly requested explanatory follow-up in
  the existing ClickUp reporting channel, leaving scheduled deduplication intact.
  No new model calls, forum pull or production website deploy is required.

- **F-350 — Verify per-call explanations and prevention suggestions.**
  Added task/attempt details, reported tokens, execution-versus-validation outcome,
  affected post links, observed citation order, nonprinting code points from the
  actual returned evidence spans, retained partial results and next-retry outcomes.
  Matched artifacts by job/task/request hash and reported usage; missing or
  ambiguous matches remain unclassified. Output uses fixed descriptions and
  strictly parsed identifiers/numbers; raw diagnostic/source/model text is excluded.
  Removed the older aggregate-only artifact reader so both levels share this
  attribution. Reports cap topic/call/evidence detail with explicit omission counts
  while retaining complete usage totals. Suggestions remain labeled proposals.

  Live recorded-data preview explains both citation-order failures and the
  6-to-3-to-1 post repair sequence, including U+0000 and U+0019 evidence characters.
  It does not claim to have proven the origin of those corrupted characters.
  All 344 Node tests passed, including new artifact ambiguity, Unicode range,
  unsafe-reference, partial-repair, retry-attribution and output-size checks.
  No model calls or processing-policy changes. Merge and send the requested
  explanatory follow-up using the existing verified outbox, retaining its final-day
  and alert deduplication state.

- **F-351 — Activate detailed failure reporting and verify the requested follow-up.**
  Reviewed the actual 5bb2c99 commit for injection, unsafe links, artifact attribution
  and credential exposure; no blocking security findings. Merged and pushed it to
  main. The final reporting-focused run passed all 28 tests after the wording change;
  the full suite had passed all 344 tests. Sent the requested explanatory follow-up
  to the existing ClickUp channel as message 80140074135904 (4,799 bytes) through
  the durable, verified outbox. Verified its content byte-for-byte against channel
  history and preserved the previous final-day, quota-alert and incident state.
  A subsequent zforum-notify.service check returned unchanged with no extra message;
  the timer remains enabled. No model calls, new pull, website deployment or
  validation/pipeline changes were performed. Citation sorting and Unicode handling
  remain clearly labeled investigation/improvement suggestions.

- **D-283 — Do not reanalyze later edits to imported posts.**
  User requests a policy against reanalyzing edited posts. Default implementation
  retains the previously imported visible wording and matching accepted analysis;
  new posts continue through analysis, and current hiding/deletion remains effective.
  A preference question offered importing edits without analysis as the alternative;
  the stated recommended default is used pending any correction. Freeze this policy
  in new import settings and apply it before source hashing and job planning so
  edit-only changes do not invalidate summaries or reply results. Preserve identity
  checks, evidence validation, provenance and immutable historical artifacts.
  Inspect queued preparations for old-policy edited sources and ensure those cannot
  schedule reanalysis under the new standing policy. Test locally without model
  spending, activate the host pipeline, and deploy only if production validation
  requires matching code. Today's recorded quotation mismatches do not establish
  live edits as their cause: validation uses frozen inputs.

- **F-352 — Verify retained post versions before analysis planning.**
  Added the frozen `retain-imported-v1` setting to the import configuration and a
  shared source-version policy before source hashes are computed. Visible imported
  posts retain raw/authored text, segments and reply relationship; current visibility
  wins, new/restored posts remain eligible and conflicting post identity fails.
  Existing reply/summary reuse and exact-evidence validation stay unchanged. The
  import preview describes the retained-version policy. Historical frozen runs keep
  their original semantics; automatic recovery detects old preparations containing
  edits and refetches them rather than resuming edited-post analysis. Historical
  artifacts/usage remain available, and unaffected paid preparations still resume.

  Integration coverage verifies zero new model jobs for edit-only pulls, unchanged
  analysis/provenance, new-post analysis, hiding/removal, summary invalidation for
  genuine source changes and prepared transfer/publication. All 349 Node tests
  passed; the subsequently added recovery test and affected automation suite passed
  all 18 tests. Two test-fixture setup failures (undefined settings serialized away,
  missing database migration) were reported before correcting the fixtures; no
  production checks were weakened. Read-only inspection found one current queued
  preparation and no imported-post edits, so no existing paid work needs discarding.
  Activate by merging to the host checkout used by the daily timer. Publication
  validators and the website require no deployment; no real model calls were made.

- **F-353 — Activate the no-edit-reanalysis policy.**
  Reviewed ca66ca7 for unsafe source reuse, identity confusion, hidden-content
  restoration, path handling and credential exposure; no blocking findings.
  Merged/pushed to main and verified that the timer's host checkout loads
  `retain-imported-v1`. The daily timer is enabled; its next run is December 14,
  2026 at 06:00 UTC. No pull was started, no model calls were spent, and no live
  content or existing preparation was rewritten during activation.

- **D-285 — Use source references for evidence and explain scan findings.**
  User requests implementation of the quotation reliability suggestion and easier
  inspection of suspicious-pattern findings. The edited-post UI stays on staging
  at the user's explicit request; its branch is feat/edited-post-versions, head
  8104531, and is not part of this change. New work starts from current main.
  For newly frozen reply jobs, present deterministic numbered authored passages
  and require evidence references instead of model-transcribed quotation strings.
  Resolve only valid references into exact frozen source text before existing
  validation, retaining original model output and verifiable derivation evidence.
  Preserve historical jobs, paid partial results, retry limits and canonical
  quotation checks; do not repair rejected quotes or invent source evidence.
  Test Unicode transport and reference selection offline, including partial repair,
  cache/replay, malformed references, hidden and quoted source exclusions. Do not
  claim measured live failure reduction before future pulls establish it.

  Extend the existing ClickUp digest with fixed scan-rule explanations, unique
  affected-post counts and numeric post links, distinguishing duplicate scan
  matches from separate posts and heuristic cues from proven attacks. Bind details
  to the exact scan report; never copy raw excerpts or arbitrary diagnostics into
  automated messages. Provide a private human-readable local review of exact
  findings for closer inspection. Preserve notification cadence and policy; no
  extra paid model calls or unsolicited messages for development verification.

- **D-286 — Correct fresh-checkout automation test setup.**
  User reports daily GitHub CI failure emails. Run 49090047403 shows five
  automation integration scenarios failing at mkdtemp because ignored work/ is
  absent on a fresh runner, with 344 other Node tests passing and Rust gates green.
  The local checkout masked this missing fixture setup. Create the required test
  parent explicitly and verify in a fresh checkout without copying work/. Keep
  all recovery/publication assertions. This test also needs its simulated model
  output updated for D-285's new reference contract; do not bypass that contract.

- **F-356 — Verify deterministic evidence selection and recovery offline.**
  Added source-passages-v1 for new frozen imports, closed numeric reference schemas,
  exact source copying and replay-checked raw-selection provenance. Invalid
  references reject their post while partial repair retains valid results; old
  jobs keep their original contract. Generated Unicode and all contiguous-range
  checks cover splitting, byte preservation, boundaries and the evidence length
  cap. Simulated VM transport and complete importer/publication recovery tests
  pass without model calls. All 357 Node tests passed. Initial new-test fixture
  defects and the old simulated model contract were reported before correction;
  canonical validators, assertions, attempt limits and source policy stayed intact.
  The automation fixture now creates work/ explicitly, addressing the observed
  GitHub ENOENT; fresh-checkout verification follows the commit. Live failure-rate
  improvement remains unmeasured, and activation/publication has not occurred.

- **F-357 — Verify grouped scan reports and fresh-checkout CI setup.**
  Added digest categories, fixed explanations, unique-post counts and up to six
  grouped post/category links while retaining complete match totals. Report details
  require the exact scan hash/identity and strictly parsed numeric IDs and rule
  enums. Raw text remains excluded from ClickUp; the existing final-digest/alert
  cadence is unchanged. Flagged scans also write a readable private text companion
  with per-post excerpts and offsets. Invalid evidence selections have a separate
  failure explanation, and prevention notes distinguish implemented new-job
  behavior from further suggestions and legacy frozen jobs.

  Live December 13 data projects 20 scan matches to four posts in three imports:
  four credential/tool-language matches and 16 control/formatting matches. Saved
  digest and human review previews under staging work/notifications; no message was
  sent. Full scripts/check.sh passed 69 Rust and 362 Node tests, builds and Clippy;
  scripts/build-auth.sh passed. A fresh clone with no work/ directory passed all
  13 automation tests, using the already-built Rust binary. The first fresh-clone
  trial under tmpfs hit the unchanged 8 GiB preparation-space requirement; moving
  the unchanged checkout to the main disk passed. No live model calls, production
  data changes or activation. The edited-post UI remains on its separate staging
  branch/image as requested. Review and push this branch for GitHub CI verification.

- **D-287 — Merge and deploy PR 20 after self-review.**
  In response to the request to merge and deploy PR 20, the user approves:
  "yes you can merge it after reviewing it yourself". Reviewed the complete code
  and tests at 79f66dc, including authored-source ownership, numeric reference
  validation, partial repair/replay provenance, report hash binding, typed links,
  exclusion of arbitrary source text from ClickUp, and fresh-checkout CI setup.
  No blocking findings. GitHub run 49094080857 passed the complete CI gate on
  that head; this entry changes documentation only. Merge PR 20, deploy clean
  main through deployer with the existing release gate and startup backup, and
  verify production health, unchanged published content/accounts, matching host
  and production importer code, and enabled daily pull/notifier timers. The
  edited-post display remains on its separate staging image/branch. Do not start
  a new pull or spend model calls for release verification. Existing frozen work
  retains its original evidence contract; new preparations use source passages.

- **F-358 — Merge PR 20 and verify the production release.**
  Merged the self-reviewed PR through GitHub as 2919b38; the merge tree matches
  the approved branch exactly. GitHub CI on merged main passed (run 49121392888).
  Clean main deployed through the deployer tmux session and scripts/fly-deploy.
  The release gate passed 69 Rust and 362 Node tests, builds/Clippy, runtime smoke,
  warm-cache deployment, browser regression and passkey browser checks. Fly's
  remote builder succeeded and installed deployment-01M9QWWR67APR9AX9DR3B51EK3
  on the existing sjc machine. The required startup backup completed at
  2026-12-13T14:34:45.784Z before serving; Fly health and DNS checks passed.

  Public health returns status ok. Accounts (8), topics (496), posts (17,936),
  and the complete published-release digest match the pre-deployment baseline.
  Compared host/production hashes for the import configuration, importer,
  evidence selection, repair, schema, scan/report modules and central policy;
  all match. Both daily pull and notifier timers remain enabled, both services
  last exited successfully, and the notifier has run successfully since merge.
  Existing frozen work keeps its prior contract; newly prepared jobs use source
  references. No pull, model call or extra ClickUp message was started for this
  release. Staging still runs image 5bb660a2d35d with the edited-post display;
  that feature branch was not merged. Private deployment evidence is retained
  in work/pr20-release/. Live model-failure reduction remains to be measured.

- **D-288 — Include completed weekly quota windows in daily digests.**
  User requests a recap of last week's subscription allowance when a week has
  ended. Use the provider-reported 10,080-minute window and reset timestamp, not
  calendar weeks or token-to-quota estimates. Persist validated numeric readings
  in the existing private notification database on every notifier check, including
  checks that send no message. Preserve the actual observation time; repeated
  cached readings do not become newer observations. A changed reset deadline
  observed before the previous deadline supersedes that forecast rather than
  manufacturing a completed week. Do not infer historical totals from missing
  readings or from the rolling token count.

  Add each completed, unreported window to the next final daily digest with its
  last recorded usage percentage, remaining percentage and observation-to-reset
  gap, explicitly distinguishing the reading from an exact final total. Mark it
  reported only with verified delivery in the existing outbox transaction; keep
  pending recaps across failures/restarts and do not create extra weekly messages.
  Record quota before attempting delivery so a ClickUp outage cannot erase the
  last week's readings. Test resets, changed deadlines, missing/stale readings,
  numeric boundaries, delivery reconciliation and unchanged notification cadence.
  Preview using local saved data, then activate this requested host-only notifier
  enhancement. No website deployment, forum pull, model call or extra test message
  is required; preserve the edited-post staging preview and the current outbox.

- **F-359 — Retain weekly quota readings and recap completed windows.**
  Added validated numeric weekly history to the private notification SQLite
  database. History updates are transactional, preserve cached observation times,
  and supersede reset forecasts changed before expiry. The next final digest
  includes up to four completed windows with last observed used/remaining
  percentages and the gap before reset; further overdue windows remain queued.
  Verified delivery marks recaps reported in the existing outbox transaction.
  Alerts do not consume them, and checks record readings before ClickUp delivery.
  There are no additional messages, model calls or quota refresh requests.

  All 369 Node tests passed. After tightening the history read/write transaction,
  all 22 notifier tests passed again. Seven new tests cover weekly boundaries,
  numeric input rejection, stale/missing readings, changing reset forecasts,
  last-versus-highest usage, uncertain delivery/restart, old outbox entries,
  unchanged alert cadence and retained overdue batches. No test failures.
  Previewed migration against a private SQLite snapshot: all 16 existing outbox
  messages retained, no pending delivery, one current weekly reading, no completed
  week fabricated. Private previews are in staging work/weekly-quota-review/;
  the 82% example is explicitly synthetic. Activation follows reviewed commit.

- **F-360 — Activate the weekly recap in the host notifier.**
  Reviewed committed implementation 1cc5deb with no blocking security findings:
  numeric-only quota input, parameterized writes, atomic observation/delivery
  updates, fixed report prose, and unchanged credential handling. Fast-forwarded
  clean main and pushed to GitHub. Under the notifier lock, saved and integrity-
  checked a private SQLite backup before migration, retained all 16 outbox
  messages and existing state byte-for-byte, and seeded the current weekly
  reading. There were no pending deliveries and no completed windows to report.
  Evidence and backup are in work/weekly-quota-release/.

  The existing enabled notifier timer loads the new code on its next check;
  the daily pull timer also remains enabled. No extra ClickUp message, model
  call or website deployment was started. The edited-post staging container
  remains on image 5bb660a2d35d. GitHub CI for 1cc5deb is running as 49586283334;
  local validation is recorded in F-359. Historical exact weekly totals remain
  unavailable; new recaps will explicitly identify their last observation time.
