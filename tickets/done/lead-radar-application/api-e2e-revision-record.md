# API/E2E Revision Record

The history of the API/E2E validation rounds of this ticket. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative; this file records only the baseline or the delta of each round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, `code-review-report.md` CRR-002 (implementation-review pass), round 1 | requirements SR-004, design SR-006, ARCH-REV-004, IMP-11, CRR-002 | N/A | `Fail`; overall final confidence 82% (post-repository 35%) |
| API-REV-002 | code reviewer, `code-review-report.md` CRR-005 (targeted delta review Pass), round 2 | API-REV-001, CRR-003, P-1 `autobyteus-54`, IR-005, CR-004 fix `73d78aa`, `d84d105` | `Fail`; 82% (post-repository 35%) | `Pass`; overall final confidence 90% (post-repository 36%) |
| API-REV-003 | code reviewer, `code-review-report.md` CRR-006 (full re-audit Pass), round 3 | API-REV-002, requirements SR-007, design SR-008/SR-009, IR-006, ARCH-REV-005/006, DEC-021 | `Pass`; 90% (post-repository 36%) | `Pass`; overall final confidence 85% (post-repository 36%); real-Tavily parts `Not Proven, pending DEC-021`; addendum 2026-12-04 (beta.10, API-40): `Pass`, confidence unchanged |

## Revision Entries

### API-REV-001 — Baseline: real-node, browser and live validation of Lead Radar `7f07190`

- Triggering role, report path, and round: code reviewer, implementation-review pass `CRR-002` (`code-review-report.md`), round 1; classification Large / High
- Triggering finding or case IDs: none (first round); the round's own findings are API-31, API-32 (F1), API-27 (F2) and API-24 (F3)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: design SR-006, requirements SR-004, ARCH-REV-004 (Pass), IMP-11 (supersedes IMP-01/02/04/05; reused as API-03), CRR-002 (Pass); DEC-017 and DEC-018 recorded by the Solution Designer in response to this round's evidence-decision request
- Why this baseline or coverage/execution revision was recorded: the repository had unit tests only and no `TESTING.md`; nothing ran the application on a real AutoByteus node, so the vault, the application's own worker, run bindings, the event stream, restarts, the owner credential and the page's token path were unproven
- Coverage decisions or durable test paths changed: added `tests/e2e/lead-radar.e2e.test.ts` (API-10..22, 31, 32), `tests/e2e/lead-radar.ui.e2e.test.ts` (API-33..36), `tests/e2e/support/*`, `tests/e2e/live/{live-run,lm-proxy}.mjs` and `TESTING.md` in `AutoByteus/autobyteus-lead-radar` (commit `73875c9`, CI green); no existing test was updated or removed (none was stale)
- Cases added, changed, removed, or rechecked: API-01, 02, 03 (reused `IMP-11`), 10..22, 24, 25, 26 (Not Tested, DEC-017), 27, 28 (Not Tested, DEC-018), 29, 30, 31, 32, 33..36. API-37 (standalone host) planned for the next round. The plan's API-23 became API-33..36
- Commands, environment, fixture, or broader-validation delta: built node per case (`APP_ENV=test`, own port and data folder), scripted model and local Tavily stand-in, Studio web frontend and Chromium, five key-leak mutants, a login-less node, a real Codex run and real local models on the native runtime; see the report's Tested Builds And Environments

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (planned cases and decisions, Not Tested, ambiguities), `api-e2e-execution-coverage-report.md` (whole), `api-e2e-test-progress.md` (rows added), `follow-ups.md` (FU-005, FU-006), `evidence/api-e2e/`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`; overall final confidence 82% (no category above its evidence; five categories below 90%)
- New or remaining failure IDs: F1 (API-31, API-32), F2 (API-27), F3 (API-24 observation)
- Recommended owner: F1 implementation engineer (`Local Fix`); F2 failure-origin review (`Unclear`, leaning `Design Impact`); F3 Solution Designer (`Design Impact`), all through the code reviewer's failure-origin review
- Remaining risks, blocked evidence, or untested scope: Codex live run (provider usage limit until about 8:25 PM by the provider's message); AC-010 and the Nebius full run accepted as unverified (DEC-017, DEC-018); the standalone-host part of AC-002; AC-015 b (`autobyteus-46`); Electron shell behavior (not changed by this ticket)

### API-REV-002 — Round 2: rerun on the fixes and P-1; real models on both runtimes; standalone host

- Triggering role, report path, and round: code reviewer, targeted delta review `CRR-005` (`code-review-report.md`), round 2; classification Large / High
- Triggering finding or case IDs: round 1's F1 (API-31, API-32), F2 (API-27) and F3 (API-24); the code reviewer's list: rebuild the release from `d84d105`, build the node from `1e70dac1ff`, API-27 and the full native search, API-35, API-31/32, API-24
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: CRR-003 (failure-origin review: P-1 `autobyteus-54`, P-2 `autobyteus-55`), IR-005, the implementation's `73d78aa` (busy timeout, `BEGIN IMMEDIATE`, `tests/busy-database.test.ts`), `f49c9bc` (`DESIGN.md` rule), `d84d105` (AC-014 wording), CRR-005 (Pass); DEC-017, DEC-018 (revised), DEC-019
- Why this baseline or coverage/execution revision was recorded: the defects of round 1 were fixed (F1 in the application, F2 by the platform prerequisite P-1) and the base was merged (`1e70dac1ff`, ticket-branch head `239c1ef6a8`), so the failed and blocked cases were rerun, the live runs that waited for a quota reset or a fix were made, and the standalone check planned in round 1 was run
- Coverage decisions or durable test paths changed: application repo commit `54c3ee1` adds `tests/e2e/live/live-full-run.ts`, fixes `live-run.mjs` (drafts were counted from the wrong field) and updates `TESTING.md` (names `tests/busy-database.test.ts` as the CI half of API-31/32; describes both live scripts); existing durable tests unchanged and `Still Valid` (19 of 19 pass; API-35 asserts the AC-014 text since `d84d105`); CI green on `d84d105` and `54c3ee1`
- Cases added, changed, removed, or rechecked: rerun on the new build: API-01, 02, 03, 10..22, 31, 32, 33..36 (whole files, plus the browser file three more times), 24, 25, 27; new: API-37 (standalone host), API-38 (full native run with a real model); reused: API-29, API-30 (unchanged code paths); not tested: API-26 (DEC-017), API-28 (DEC-018)
- Commands, environment, fixture, or broader-validation delta: ENV-8 (application `d84d105`, AutoByteus `239c1ef6a8`); real models qwen and gemma on the LM Studio host through a logging proxy; live Codex run with the package default; `autobyteus-app start` against the built server; a synthetic key and the Tavily stand-in for API-38

#### Prior Failure Resolution

| Prior failure | Prior case | Resolution | Evidence |
| --- | --- | --- | --- |
| F1: `database is locked` stalls a search | API-31, API-32 | resolved by `73d78aa`; both pass on the delivered release with no mutant | `API-10-36-round2-d84d105-vitest.log` |
| F2: a real model cannot find the application's tools on the native runtime | API-27 | resolved by prerequisite P-1; qwen and gemma find `submit_profile` and `search_web` with `search_tools`, report `no_web_search` (API-27) and complete a full search (API-38) | `API-27-round2-*`, `API-38-*` |
| F3: no Codex login quarantines the application, so the setup page cannot be reached | API-24 | not resolved; expected to stay failing until prerequisite P-2 (`autobyteus-55`) lands; recorded out of scope per the code reviewer's classification | `API-24-round2-no-codex-login-quarantine.log` |
| API-25 blocked by the provider's usage limit | API-25 | the quota had reset; the live Codex run ended `done` with 11 leads and 5 drafts | `API-25-round2-live-codex.log` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (meta, planned cases API-37/38, durable coverage to update, Not Tested, ambiguities), `api-e2e-execution-coverage-report.md` (whole, in place), `api-e2e-test-progress.md` (rows added), `evidence/api-e2e/` (round-2 files, named `*-round2-*` or `API-37`, `API-38`)
- Prior result and confidence: `Fail`; overall final confidence 82% (post-repository 35%)
- Current result and confidence: `Pass`; overall final confidence 90% (post-repository 36%); no category above its evidence; three categories below 90% (integration realism 85%, environment fidelity 88%, user surface 87%; requirement proof is at 90%)
- New or remaining failure IDs: API-24 (expected, out of scope: prerequisite P-2, `autobyteus-55`)
- Recommended owner: none for a `Fail`; P-2's owner is the Solution Designer (prerequisite Task)
- Remaining risks, blocked evidence, or untested scope: API-24 until P-2 lands (then rerun); AC-010 (DEC-017) and the Nebius-specific run (DEC-018) unverified; no real Tavily key; AC-015 b (`autobyteus-46`); Electron shell behavior (not changed by this ticket); the release tarball checksum is not reproducible (content identical); the released devkit lacks the `config` command

### API-REV-003 — Round 3: scripts follow SR-008/SR-009; the rendered page; live runs on both runtimes; real Tavily is DEC-021

- Triggering role, report path, and round: code reviewer, full re-audit `CRR-006` (`code-review-report.md`, round 6), round 3; classification Large / High
- Triggering finding or case IDs: none (a Pass); the code reviewer's list: move the e2e and live scripts to SR-008/SR-009, rebuild from `bd9f1b7`, check the rendered page (start button off without a key, kind pill, key-state lines), run Tavily paths only with a key assigned for testing (none is), the native-runtime search with real local models and Codex; API-24 still waits for P-2
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: requirements SR-007, design SR-008/SR-009, ARCH-REV-005 and ARCH-REV-006 (Pass; AR-013..AR-015 resolved), IR-006 (application `bd9f1b7`), CRR-006 (Pass); DEC-017, DEC-018 (revised), DEC-019, **DEC-021** (real Tavily is a release gate; recorded in `requirements-doc.md`, commit `6479e13fdc`)
- Why this baseline or coverage/execution revision was recorded: SR-008 made the Tavily key required and removed the runtime-search mode and `no_web_search`; SR-009 renamed `read_page`; the implementation changed 42 files, so my real-node, browser and live scripts of rounds 1 and 2 described the old design and had to be rewritten, and the new page behavior had to be shown rendered
- Coverage decisions or durable test paths changed: application repo commit `66b3b37` (`lead-radar.e2e.test.ts` rewritten, 15 cases; `lead-radar.ui.e2e.test.ts` updated, API-39 added; support files; `live-full-run.ts` for both runtimes with `stub` or `real` Tavily; `live-run.mjs` removed; `TESTING.md`) and `f401f16` (the stand-in treats `https://cal.com` and `https://cal.com/` as one page, found by the first live runs); CI green on `bd9f1b7`, `66b3b37` and `f401f16` (run 47294874711)
- Cases added, changed, removed, or rechecked: rerun on the new build: API-01, 02, 03, 10..22, 31, 32, 33..36 (whole files, and again after the stand-in fix), 24 (REST and Studio), 25 (Codex, also with a product name only), 29 (four new mutants, including the page-read path), 37, 38 (qwen three runs, gemma three runs); new: API-39; reshaped: API-16, API-17; retired: API-27 (the mode is gone); reused: API-30 (the gate script is unchanged since `7f07190`); not tested: API-26 (DEC-017), API-28 (DEC-018)
- Commands, environment, fixture, or broader-validation delta: ENV-9 (application `bd9f1b7`, AutoByteus `239c1ef6a8`, which no later commit changed outside `tickets/`); real models qwen and gemma on the LM Studio host through a logging proxy and the package default Codex; the standalone host with a scratch build of the devkit source; a synthetic key and the Tavily stand-in for `/search` and `/extract` everywhere, plus one real `api.tavily.com` 401 for a synthetic key

#### Prior Failure Resolution

| Prior failure | Prior case | Resolution | Evidence |
| --- | --- | --- | --- |
| F3: no Codex login quarantines the application, so the setup page cannot be reached | API-24 | not resolved; expected to stay failing until prerequisite P-2 (`autobyteus-55`) lands; recorded out of scope per the code reviewer's classification | `API-24-round3-no-codex-login-quarantine.log` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (meta, design basis, scenarios, behavior summary, inventory, planned cases, durable coverage to update and remove, Not Tested, ambiguities), `api-e2e-execution-coverage-report.md` (whole, in place), `api-e2e-test-progress.md` (rows added), `evidence/api-e2e/` (round-3 files, named `*-round3-*`)
- Prior result and confidence: `Pass`; overall final confidence 90% (post-repository 36%)
- Current result and confidence: `Pass`; overall final confidence 85% (post-repository 36%); lower than round 2 because every search now needs Tavily (SR-008) and only a local stand-in and one real 401 stand for it; four categories below 90% (requirement proof 80%, integration realism 68%, environment fidelity 85%, user surface 88%)
- New or remaining failure IDs: API-24 (expected, out of scope: prerequisite P-2, `autobyteus-55`)
- Recommended owner: none for a `Fail`; P-2's owner is the Solution Designer (prerequisite Task); the real Tavily run is Ryan's to enable (DEC-021)
- Remaining risks, blocked evidence, or untested scope: `Not Proven, pending DEC-021` (AC-004's 8-lead count, AC-005, AC-008 a/d beyond the 401, AC-016/AC-017 on real results: a gate before the first release); API-24 until P-2 lands; AC-010 (DEC-017) and the Nebius-specific run (DEC-018) unverified; AC-015 b (`autobyteus-46`); Electron shell behavior (not changed by this ticket); the native runtime with small local models is unreliable (qwen reached `done` in 2 of 3 runs and gemma in 0 of 3) and a search has no time limit; the release tarball checksum is not reproducible (content identical); the released devkit lacks the `config` command

#### Addendum to API-REV-003 (2026-12-04): v1.5.15-beta.10, install from a file

- Trigger: the Solution Designer's assignment (no requirement or design change; recorded under DEC-021 and AC-015): beta.10 is published; use beta.10, never beta.9; Ryan's nodes stay on beta.8; no Grok; the merge freeze on `origin/personal` holds
- Case added: **API-40** (ENV-10): the release file built in a fresh clone of the app's current head `2775fb2` (CI job's steps; sha256 `e974c182...092e`), installed through Settings → Applications → Install it yourself → From a file on a node of my own on the released beta.10 server package; setup page with the five fields and the Tavily key `Required` / `Not set`; `Enter application` off until the key is set; one Codex search with the local stand-in, `done` in 48 s with 7 leads and 5 drafts from the installed copy (worker and Codex app server paths recorded; the 10 installed files byte-identical to the release file)
- Result: `Pass`, 29 of 29 checks (run 4; run 3, the first full pass, 28 of 28; runs 1 and 2 only showed that a fresh node has Applications off, which the driver now switches on through Server Settings as a user does). Acceptance criteria: AC-015 b (from a file) `Proven` with the stand-in and a synthetic key; AC-015 b (from the list) stays `Not Proven` (beta.10's list is empty); AC-002, AC-003, AC-004 (flow) gain API-40 as proof
- Deviations: no Docker (not installed), the released server package's `dist/app.js` run directly; the web UI is the ticket worktree's frontend (version 1.5.15-beta.10) because the shipped phone web (`/mobile`) answers `Unsupported on phone` for Settings and the packaged desktop cannot take the Tavily preload; the stand-in and a synthetic key, so DEC-021's real-Tavily parts stay pending
- Durable tests: unchanged (no commit); the temporary driver is `evidence/api-e2e/scripts/api-40-addendum-beta10.ts`; evidence `evidence/api-e2e/API-40-addendum-beta10-*` and `screenshots/API-40-addendum-beta10-*.png`
- Confidence: unchanged at 85% (post-repository 36%): API-40 closes no limiting gap (DEC-021, P-2, DEC-017/DEC-018, the stand-in)
- Recommended recipient: `/delivery_engineer` (verifies the evidence), copy `/solution_designer`; the ticket documents and evidence are not committed (waiting for the user's go-ahead)

#### Addendum 2 to API-REV-003 (2026-12-04): the re-shoot after IR-007

- Trigger: the code reviewer's CRR-008 (round 8, targeted delta review, Pass, `code-review-report.md`, commit `d0d33d5e28`) of IR-007, the page-only fix for my API-40 screenshot (application head `4346d7c`, from `49ace5c`); it asked for the release rebuilt from `4346d7c` (contents compared with the implementer's) and a re-shoot of API-40's real Studio screens at 1440 px and a narrow width. The release gates are unchanged (DEC-021, P-2, DEC-016, DEC-019)
- Case added: **API-41** (ENV-11): fresh clone of `4346d7c` with the CI job's steps (183 tests passed, gate clean, `lead-radar-1.0.0.tar.gz` sha256 `d9b51b41...95b3`); contents compared with the API-40 release (only `ui/styles.css` and one generated line of `README.md` differ; the backend entry is byte-identical); installed from a file on the beta.10 node; the header pill measured against Studio's real configure button at 1440, 1024, 560 and 390 px, before and after one Codex search (`done`, 7 leads, 5 drafts); a control run on the old release shows the overlap the measurement must catch (723 px² at 1440 px)
- Result: `Pass`, 35 of 35 checks (control run 22 of 22). Zero overlap at every width on the new release. The implementer's own tarball was not available here, so the comparison is against the API-40 release; the sha256 differs by build as expected
- Observation (not an IR-007 finding; no acceptance criterion): at 560 px and narrower the search box collapses to a thin strip in both releases (`.search { flex-direction: column }` with `.search input { flex: 1; height: 52px }`); reported to the code reviewer and the Solution Designer for a decision
- Durable tests: unchanged (no commit); the driver `evidence/api-e2e/scripts/api-40-addendum-beta10.ts` gained the flags `RELEASE`, `SHOTS`, `SKIP_SEARCH`, `EXPECT_NO_OVERLAP`, `EXPECT_OVERLAP`; evidence `evidence/api-e2e/API-41-ir007-*` and `screenshots/API-41-ir007-*.png`
- Confidence: unchanged at 85% (post-repository 36%); the open gaps are DEC-021, P-2, DEC-017/DEC-018 and the stand-in
- Recommended recipient: `/code_reviewer` (the sender of the request), copy `/solution_designer`; the ticket documents and evidence are not committed (waiting for the user's go-ahead)

#### Addendum 3 to API-REV-003 (2026-12-04): the narrow-width re-shoot after the search-box delta

- Trigger: the code reviewer's CRR-010 (round 10, targeted delta review, Pass, `code-review-report.md`, commit `c64263c587`; CRR-009 in `api-e2e-test-review-report.md` round 2 is Not Applicable because my addenda changed no durable test) of the search-box delta of IR-007 for my API-41 observation (application head `b573e86`, on top of `4346d7c`: `.search input { flex: none; }` in the 560 px rule; a third CSS-text guard). The code reviewer counts the observation as part of this ticket: Studio's Configure panel can narrow the app canvas to 480 px, so the narrow layout is part of the normal journey. Release gates unchanged (DEC-021, P-2, DEC-016, DEC-019)
- Case added: **API-42** (ENV-12): fresh clone of `b573e86` with the CI job's steps (184 tests passed, gate clean, `lead-radar-1.0.0.tar.gz` sha256 `a8485d8f...86a8`); contents compared with the `4346d7c` release (only `ui/styles.css` and one generated line of `README.md` differ); installed from a file on the beta.10 node; in Studio's real window `#target` is 52 px tall and Find leads is 52 px tall and reachable at 560 and 390 px (also at 1440 and 1024 px, and with a result shown) and on a 1024 px window with the Configure panel open (a 480 px canvas); the header overlap checks of API-41 repeated (0 px²); one Codex search `done` (7 leads, 5 drafts); a control run on the `4346d7c` release shows `#target` collapsed to 21 px at 560 px, 390 px and the 480 px canvas
- Result: `Pass`, 56 of 56 checks (control run 25 of 25). The observation of Addendum 2 is resolved on the new release
- Durable tests: unchanged (no commit); the driver `evidence/api-e2e/scripts/api-40-addendum-beta10.ts` gained `EXPECT_SEARCHBOX`, `EXPECT_SEARCHBOX_DEFECT` and the Configure-panel measurement; evidence `evidence/api-e2e/API-42-ir007b-*` and `screenshots/API-42-ir007b-*.png`
- Confidence: unchanged at 85% (post-repository 36%); the open gaps are DEC-021, P-2, DEC-017/DEC-018 and the stand-in
- Recommended recipient: `/code_reviewer` (the sender of the request: test-code review next, then delivery), copy `/solution_designer`; the ticket documents and evidence are not committed (waiting for the user's go-ahead)
