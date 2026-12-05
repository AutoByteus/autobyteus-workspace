# Implementation Revision Record — lead-radar-application

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-002 (Pass); then a pause by `/solution_designer` | N/A | `Initial Baseline` (work in progress, paused) | SR-003, ARCH-REV-002 | Step 1 proved and recorded; steps 2 and 3 largely written ahead of the pause; ticket paused; nothing handed downstream |
| IR-002 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-004 (Pass) | N/A | `Initial` (full implementation of SR-006) | IR-001, SR-006, SR-004, ARCH-REV-004 | Steps 1–9 done; implementation-level checks pass; live agent runs not done; handed to Code Review |
| IR-003 | `/code_reviewer`, `code-review-report.md`, CRR-001 (Fail, Local Fix) | CR-001, CR-002, CR-003 | `Local Fix` | IR-002, CRR-001 | Secret gate patterns and its durable test; key-state mapping; repository writer returns; ready for Targeted Delta Review |
| IR-004 | `/code_reviewer`, `code-review-report.md`, CRR-003 (Fail, Local Fix; failure origin of API-REV-001) | CR-004 | `Local Fix` | IR-003, CRR-003, API-REV-001 | Busy timeout on every connection, `BEGIN IMMEDIATE`, durable busy-database test; ready for targeted review of CR-004, then API/E2E rerun |
| IR-005 | `/solution_designer`, `handoff.md` "Resume round (2026-12-04)" (after prerequisite P-1, autobyteus-54) | N/A | `Resume` (no design change) | IR-004, SR-006, CRR-004 | AutoByteus branch merged with `origin/personal` `1fd5d41883` and fresh-clone lockfile proof; nothing-found text set to AC-014's wording; ready for code review, then API/E2E |
| IR-006 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-005 (Pass; design SR-008, requirements SR-007); the design then moved to SR-009 (tool rename) | N/A (Lows AR-013, AR-014, AR-015 resolved) | `Initial` for SR-008 (a new design round on the SR-006 code), plus a `Design Impact` find (tool name) settled by SR-009 | IR-005, SR-008, SR-009, SR-007, ARCH-REV-005 | Tavily required, runtime mode removed, hack-day behavior restored; tool `read_web_page`; unit checks pass; the clean-clone proof and the node-start check are in the handoff; handed to Code Review |
| IR-007 | `/solution_designer`, `handoff.md` (API-40 beta.10 addendum finding; API-41 folded into the same round) | API-40 addendum, API-41 | `Local Fix` (page only; design SR-009 stands) | IR-006, SR-009, CRR-006 | Header keeps clear of the host's configure button at 1440 px, pill wraps on narrow widths; the search box keeps its 52 px height at 560 px and narrower; ready for code review, then API/E2E re-shoots the screens |

## Revision Entries

### IR-001 — Step-1 proof, and the backend and page written ahead of the pause

- Triggering role, report path, and round: `/architecture_reviewer`, `tickets/in-progress/lead-radar-application/design-review-report.md`, round 2 (Pass); the pause message from `/solution_designer` (2026-11-30)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: work in progress on branch `codex/lead-radar-application`; not ready for review
- Related solution revision IDs: SR-003 (the design implemented). The next SR will add settings from Task autobyteus-37; the code below is written to SR-003.
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the ticket is paused until autobyteus-37 is delivered; this records where the work stands so step 2 can resume from it after the requirements and design are revised.
- Approved behavior or requirement IDs affected: REQ-001..REQ-009, REQ-011 (code); REQ-010 and AC-012 not started
- Implementation delta: see `implementation-handoff.md` (Reviewed Behavior Implementation Trace and Key Files)
- Changed files or areas: `applications/lead-radar/**` (new), `pnpm-lock.yaml` (new importer), `tickets/.../evidence/step1-framework-probe/`, `tickets/.../evidence/wip-implementation/`
- Local validation and result: backend typecheck passes; 51 unit tests pass (mutation-checked); two real Codex searches completed; the page rendered in a browser (running state only)
- Next recipient or routing: none (paused). When resumed: the Solution Designer revises requirements and design (new SR, re-reviewed), then implementation continues from "What step 2 starts from"
- Remaining limitations or risks: see the handoff

### IR-002 — SR-006 implemented in the new repository

- Triggering role, report path, and round: `/architecture_reviewer`, `tickets/in-progress/lead-radar-application/design-review-report.md`, ARCH-REV-004 (Pass)
- Triggering finding IDs: N/A
- Classification: `Initial` (the first full implementation; IR-001 was a paused baseline)
- Prior authoritative result: IR-001 (SR-003 work in progress, paused)
- Current authoritative result: the application is implemented in `AutoByteus/autobyteus-lead-radar`, branch `codex/lead-radar-application`, head `221d909` (pushed); the AutoByteus branch carries the removal and the `origin/personal` merge (`5e856c05a3`, `2f414b9d49`) and the ticket documents
- Related solution revision IDs: SR-006, SR-004
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Approved behavior or requirement IDs affected: REQ-001..REQ-015 (REQ-010 through `framework-evaluation.md`; REQ-013 release and listing left to delivery)
- Implementation delta: see `implementation-handoff.md` ("Current Implementation Summary" and the behavior trace)
- Changed files or areas: the whole new repository; in the AutoByteus branch the deletion of `applications/lead-radar/**`, `pnpm-lock.yaml`, the merge, and the ticket folder (`implementation-handoff.md`, this record, `framework-evaluation.md`, `follow-ups.md`, `evidence/implementation/`)
- Local validation and result: typecheck, 121 tests, build, validate, release packaging and the secret gate pass in a clean clone; the release file imports into an isolated server; the page was checked in a browser on seeded data; a real launch reached the runtime and failed at the Codex usage limit; `pnpm install --frozen-lockfile --offline` passes on a fresh clone of the merged AutoByteus branch
- Next recipient or routing: Code Review (Large / High)
- Remaining limitations or risks: no full live agent run, no Tavily live run, no Claude run, no live restart or stop check; see the handoff's "Not run" and "Known Risks"

### IR-003 — Local Fix for CRR-001

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/lead-radar-application/code-review-report.md`, CRR-001
- Triggering finding IDs: CR-001 (Medium), CR-002 (Low), CR-003 (Low)
- Classification: `Local Fix`
- Prior authoritative result: IR-002 at application repo head `221d909`
- Current authoritative result: application repo head `7f07190` (pushed); the AutoByteus branch carries only these documents
- Related solution revision IDs: SR-006
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Approved behavior or requirement IDs affected: REQ-003, AC-003 (the gate); no behavior change
- Implementation delta:
  - CR-001: `scripts/check_secrets.sh` now matches `tvly-[A-Za-z0-9_-]{20,}`, `v1.<20+>.<20+>` and a `nebius…=` assignment with an optional quote, all case-insensitive; it accepts file arguments. New `tests/secret-gate.test.ts` feeds the gate a synthetic sample of each format (built at run time, so the file holds no key-like value) and expects exit 1 with the file named and no value printed, and expects exit 0 for the synthetic test key (`tvly-synthetic-key-000`, 17 characters after the prefix, below the pattern's length) and ordinary text. Mutation check: reverting the Tavily pattern and removing the `v1.` pattern makes two of the tests fail.
  - CR-002: the key-state map is `Record<ApplicationConfigurationSecretState, TavilyKeyState>`, indexed directly; a snapshot with no state for `tavilyApiKey` throws; one new test.
  - CR-003: `setProfile`, `markLeadsSubmitted` and `complete` return `void`; the repository doc now says only `fail` reports a change (its caller notifies on it).
- Changed files or areas: `scripts/check_secrets.sh`, `tests/secret-gate.test.ts` (new), `src/backend/services/search-settings-service.ts`, `src/backend/repositories/search-repository.ts`, `tests/search-settings.test.ts` (application repository)
- Local validation and result: clean clone at `7f07190`: typecheck, 129 tests (9 files), build, validate, release packaging, gate on 77 files all pass (`evidence/implementation/clean-clone-run-ir003.txt`)
- Next recipient or routing: `/code_reviewer` (Targeted Delta Review), then API/E2E
- Remaining limitations or risks: unchanged from IR-002

### IR-004 — Local Fix for CR-004 (database locked)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/lead-radar-application/code-review-report.md` (Round 3), CRR-003
- Triggering finding IDs: CR-004 (Medium); API/E2E cases API-31, API-32
- Classification: `Local Fix`
- Prior authoritative result: IR-003 at application repo head `7f07190` (API/E2E added its suites in `73875c9`)
- Current authoritative result: application repo head `73d78aa` (pushed)
- Related solution revision IDs: SR-006
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Approved behavior or requirement IDs affected: REQ-008, REQ-009 (QR-002, AC-009); no behavior change
- Implementation delta: `withAppDatabase` opens every connection with `{ timeout: 5000 }` (the server process opens `app.sqlite` on every backend call, so a write must wait for it); `withTransaction` uses `BEGIN IMMEDIATE` (the transactions read then write; a deferred one that must upgrade fails at once instead of waiting). New `tests/busy-database.test.ts`: a second process holds a read transaction for 300 ms; a tool write (`submitProfile`) and a failure write (`reportAgentFailure`) must succeed after waiting. The holder is a separate process because SQLite waits in the calling thread, so a timer in the test process could never release a holder there. Mutation: without the timeout both tests fail with "database is locked".
- Changed files or areas: `src/backend/repositories/app-database.ts`, `tests/busy-database.test.ts` (new)
- Local validation and result: clean clone at `73d78aa`: typecheck, 131 tests passed and 19 skipped (the gated real-node and browser suites that API/E2E added), build, validate, release packaging, gate on 90 files (`evidence/implementation/clean-clone-run-ir004.txt`). The release file's SHA-256 changes with each commit: now `6330641d7ea174008d72836913193a30bdd4b62579f964250648e032f7e6eabe`
- Next recipient or routing: `/code_reviewer` (targeted source review of CR-004), then the API/E2E rerun with a release file built from `73d78aa`
- Remaining limitations or risks: the fix was not rerun against a real node by me; API/E2E verified the same timeout change as a mutant (19/19) and reruns on the fixed build. `DESIGN.md`'s rule about busy databases is the Solution Designer's to write

### IR-005 — Resume after P-1: base merge and AC-014 wording

- Triggering role, report path, and round: `/solution_designer`, `tickets/in-progress/lead-radar-application/handoff.md`, section "Resume round (2026-12-04)"
- Triggering finding IDs: N/A (AC-014's approved wording, noted by API/E2E)
- Classification: `Resume` (requirements SR-004 and design SR-006 unchanged; ARCH-REV-004 and CRR-004 passed)
- Prior authoritative result: IR-004 at application repo head `f49c9bc` (the Solution Designer's DESIGN.md rule on top of `73d78aa`)
- Current authoritative result: application repo head `d84d105` (pushed); AutoByteus branch head: the merge commit below, plus this documents commit (not pushed: its remote branch was removed, DEC-019, `pushRemote` is `no_push`)
- Related solution revision IDs: SR-006, SR-004
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-004 (passed)
- Related API/E2E revision IDs: API-REV-001 (superseded by this round for the rerun)
- Related delivery revision IDs: N/A
- Approved behavior or requirement IDs affected: REQ-004 / AC-014 (display text only)
- Implementation delta:
  - AutoByteus branch: merged `origin/personal` `1fd5d41883` (a descendant of `b4f7acd316` and of the P-1 merge `02f76dacb0`, which is an ancestor of the branch now) as `1e70dac1ff`, a clean merge. The branch differs from `origin/personal` only in `tickets/`.
  - App repository: `src/frontend/results-renderer.ts` shows "No matching public posts found" (was "No public posts found for this target."); the check in `tests/e2e/lead-radar.ui.e2e.test.ts` is updated to the same text.
- Changed files or areas: `src/frontend/results-renderer.ts`, `tests/e2e/lead-radar.ui.e2e.test.ts` (application repository); the merge and the ticket documents (AutoByteus branch)
- Local validation and result: fresh clone of the merged AutoByteus branch: `pnpm install --frozen-lockfile --offline` passes (`evidence/implementation/autobyteus-branch-fresh-clone-frozen-lockfile-ir005.txt`); clean clone of the application at `d84d105`: typecheck, 131 tests passed and 19 skipped, build, validate, release packaging, gate on 90 files (`evidence/implementation/clean-clone-run-ir005.txt`). Release file SHA-256 now `c065f4565c606d1481566d56fc305368da95ef74d1691f5c8c000abbfde303b4`
- Next recipient or routing: code review, then API/E2E (API-24, API-27 reruns, and a full native-runtime search)
- Remaining limitations or risks: the gated UI e2e test containing the changed text was not run (it needs a real node and a browser); the text is one string in one renderer. Everything else is unchanged from IR-004

### IR-006 — Design SR-008 (Tavily required, hack-day behavior restored), then SR-009 (tool rename)

- Triggering role, report path, and round: `/architecture_reviewer`, `tickets/in-progress/lead-radar-application/design-review-report.md`, ARCH-REV-005 (Pass, 9.9/10). The Solution Designer's message of 2026-12-04 (the Tavily key is required, no runtime fallback) came first and said to finish the then-current merge round; ARCH-REV-005 gave the implementation order. A later Solution Designer message settled the tool name (SR-009).
- Triggering finding IDs: AR-013, AR-014, AR-015 (Lows, resolved as stated); my own find: the tool `read_page` collides with a platform tool (Design Impact, settled by SR-009)
- Classification: `Initial` for SR-008 on top of the SR-006 code; one `Design Impact` (the name), answered by the Solution Designer in one message before any code review
- Prior authoritative result: IR-005 at application repo head `d84d105`
- Current authoritative result: application repo head recorded in `implementation-handoff.md` (commits `5af8891` the SR-008 work, `3e992aa` the rename, `bd9f1b7` a test-list fix; pushed). The AutoByteus branch holds the ticket documents only (not pushed, DEC-019)
- Related solution revision IDs: SR-007 (requirements), SR-008, SR-009 (design)
- Related architecture-review revision IDs: ARCH-REV-005 (SR-008), ARCH-REV-006 (SR-009, Pass 10/10)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A (the gated e2e and live scripts are for API/E2E to rewrite)
- Related delivery revision IDs: N/A
- Approved behavior or requirement IDs affected: REQ-004, 005, 006, 008, 014, 015 and AC-003, 004, 005, 008, 009, 013, 014, 016, 017 (SR-007)
- Implementation delta:
  - Tavily is required: `startSearch` refuses a key that is not set or cannot be read; the page's start button is off until the key is set; the manifest declares `tavilyApiKey` `required`. The runtime search mode is removed: no `search_mode`, no `no_web_search`, no mode in the launch message, the agent config or the page. Seven failure kinds.
  - Seven app tools: `submit_profile`, `read_web_page`, `search_tavily`, `submit_leads`, `submit_companies`, `submit_drafts`, `report_search_failure {message}`. `agent-config.json` lists exactly these.
  - `search_tavily` scopes `posts` (the hack day's two grouped requests: discussion 8 results, article 4, advanced depth, last year, recorded as one query), `site` (needs `target_domain`), `news`, `web`. `read_web_page` is Tavily's extract (basic depth), at most 7,000 characters, not recorded.
  - Lead rules: kind (`asking|complaining|discussing|article|competitor`); the URL must be a recorded `posts` result; refused on the product's own domain or a subdomain; refused when the result names the product (whole word, at least 4 characters); `quote_check` is `verified|unverified` over title + content. Companies: signals `hiring|adopting|struggling|funding`, the source a recorded result and not on the product's domain.
  - Nine sites with groups (Quora added); migration `001` changed (fresh databases only): `searches.target_domain` and `website`, `leads.kind`, new check lists.
  - New owner functions in `quote-matcher.ts` (`isUrlTarget`, `domainOf`, `isOnDomain`, `namesProduct`; `normalizeUrl` keeps the query string and drops `www.`).
  - Rename to `read_web_page` after the node refused the application at start (FW-023, `evidence/implementation/node-start-read-page-collision-ir006.txt`); a manifest test lists the platform's reserved tool names.
  - README (Tavily required, free key, about 20 to 30 credits per search, no runtime search, nine sites, quote labels) and DESIGN.md terminology updated.
- Choices for the reviewer's Lows (full text in `implementation-handoff.md`, "Choices for the architecture reviewer's Lows"): AR-013 (a) a bare `name.tld` target is a website, anything with a space is a name; (b) a post is refused only when every recorded result for its URL names the product, and the quote check runs over the results that do not; (c) a null `target_domain` skips the own-site check and `site` refuses; AR-014 a `posts` call counts as answered when either request answered, a key or credit failure of either request fails the search (key refusal first); AR-015 a company source on the product's domain is refused.
- Changed files or areas: `application.json`, `src/**` (backend services, repositories, migration, agent tools, frontend, agent), `tests/**` (unit files updated or rewritten; `tests/e2e/**` only a header), `README.md`, `DESIGN.md` (app repository); `framework-evaluation.md` (FW-023, FW-022 count), this record and the handoff (AutoByteus branch)
- Local validation and result: see "Checks Run" IMP-17 to IMP-24 in `implementation-handoff.md`
- Next recipient or routing: `/code_reviewer`. API/E2E then rewrites the gated e2e and live scripts and runs the live checks
- Remaining limitations or risks: no live model run and no live Tavily call (a key assigned for testing is needed); X and LinkedIn excerpt length; the run monitor's context after `startSearch` returns; the gated e2e and live scripts still have the SR-006 shape and do not run until rewritten

### IR-007 — Local Fix: header pill covered by Studio's configure button (API-40 beta.10 addendum)

- Triggering role, report path, and round: `/solution_designer`, relaying API/E2E's addendum finding API-40 (screenshots `evidence/api-e2e/screenshots/API-40-addendum-beta10-*.png`)
- Triggering finding IDs: API-40 addendum
- Classification: `Local Fix` (no requirement or design change)
- Prior authoritative result: IR-006 at application repo head `bd9f1b7`, passed CRR-006; delivery's README commits and API/E2E's round 3 followed, base `49ace5c`
- Current authoritative result: application repo head `4346d7c` (pushed)
- Related solution revision IDs: SR-009 (unchanged)
- Related architecture-review revision IDs: ARCH-REV-006 (unchanged)
- Related code-review revision IDs: CRR-006 (the page change is new)
- Related API/E2E revision IDs: API-40 addendum
- Related delivery revision IDs: delivery's README and RELEASE.md commits are the base
- Approved behavior or requirement IDs affected: none
- Implementation delta: `src/frontend/styles.css`: the header has 88 px of right padding (the host's button is 48 px wide and 24 px from the edge), and at 560 px and narrower the header pill wraps its text, so it sits beside the button on its second line instead of under it. New `tests/topbar-style.test.ts` (2 tests) fails if either rule is removed.
- Changed files or areas: `src/frontend/styles.css`, `tests/topbar-style.test.ts` (new)
- Local validation and result: rendered in the devkit standalone host with a stand-in button at the host's geometry, at 1440 px and 390 px: no overlap (`evidence/implementation/ir007-topbar-measure.txt`, `screenshots/ir007-topbar-1440.png`, `ir007-topbar-390.png`). Clean clone at `4346d7c`: typecheck, 183 tests passed and 20 skipped, build, validate, release packaging (sha256 `853bd4217f3a3f413c61d94a240fa2320f2a2109d2d2e4beb2c024150270195f`), gate on 93 files (`evidence/implementation/clean-clone-run-ir007.txt`)
- Next recipient or routing: `/code_reviewer`, then API/E2E re-shoots the affected screens in real Studio
- Remaining limitations or risks: the check used a stand-in for Studio's button, not Studio. A host with a wider or lower control would need another value
- **Folded in (API-41, head `b573e86`, pushed):** at 560 px and narrower the search box collapsed to a strip about 20 px tall, because the column layout kept `.search input { flex: 1 }`. `.search input { flex: none; }` is now in the 560 px rule; a third test in `tests/topbar-style.test.ts` guards it. Rendered at 560 and 390 px: input and button 52 px tall, the button reachable (`evidence/implementation/ir007-search-box-measure.txt`, `screenshots/ir007-search-560.png`, `ir007-search-390.png`). Clean clone at `b573e86`: 184 tests passed and 20 skipped, build, validate, release packaging (sha256 `30d06b2c0d6d838270f8e7330467b74fccefe288ad15b435e6e8fb057332b234`), gate on 93 files (`evidence/implementation/clean-clone-run-ir007-search-box.txt`). The current authoritative application head is now `b573e86`. The first review (CRR-008) covered `4346d7c`; this delta needs a targeted review.
