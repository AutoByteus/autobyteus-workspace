# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved, SR-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-009; it includes SR-008)
- Supplemental Task Artifacts: `framework-evaluation.md`, `framework-task-proposal-app-configuration.md`, `framework-task-proposals-application-distribution.md`, `follow-ups.md`, `prototype/`
- Design Review Report: `design-review-report.md` (ARCH-REV-006, Pass; ARCH-REV-005 before it)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-006 is the one that counts for round 3: design SR-007/008/009, application `bd9f1b7`; IMP-11 counted for rounds 1 and 2)
- Code Review Report: `code-review-report.md` (CRR-002 Pass; failure-origin review CRR-003; CRR-005 targeted delta review Pass, the trigger of round 2; CRR-006 full re-audit Pass, the trigger of round 3)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-003`
- Current Investigation Round: 3
- Trigger: the code reviewer's full re-audit CRR-006 (Pass) of IR-006 (requirements SR-007, design SR-008/SR-009: Tavily key required, hack-day behavior restored, runtime search mode removed, `read_page` renamed `read_web_page`; application `bd9f1b7`); classification Large / High. The AutoByteus node code is unchanged since `239c1ef6a8` (only ticket documents changed), so the built server of round 2 is still the node under test
- Prior Investigation Reviewed: round 1 (`API-REV-001`, result `Fail`: F1 API-31/32, F2 API-27, F3 API-24); round 2 (`API-REV-002`, result `Pass`, final confidence 90%)
- Latest Authoritative Investigation: this file
- Addendum 2 to round 3 (2026-12-04, `API-REV-003`; the code reviewer's CRR-008 / IR-007): page-only fix at application head `4346d7c` (header right padding, the pill wraps at 560 px and narrower). Added case **API-41**: rebuild the release in a fresh clone, compare its contents with the API-40 release, install it from a file on the beta.10 node, measure the header pill against Studio's real configure button at 1440, 1024, 560 and 390 px (and with a search result shown), with a control run on the old release so the measurement can fail
- Addendum 3 to round 3 (2026-12-04, `API-REV-003`; the code reviewer's CRR-010 / IR-007 search-box delta): `.search input { flex: none; }` at application head `b573e86`. Added case **API-42**: rebuild the release in a fresh clone, compare its contents with the `4346d7c` release, install it from a file on the beta.10 node, measure `#target`'s height (52 px), the reachability of Find leads and the page's horizontal overflow at 1440, 1024, 560 and 390 px and on a 1024 px window with Studio's Configure panel open (canvas 480 px), keep API-41's header checks, with a control run on the `4346d7c` release
- Addendum to round 3 (2026-12-04, `API-REV-003`; from the Solution Designer under DEC-021 and AC-015; no requirement or design change): v1.5.15-beta.10 is published (carries P-1, install-from-file, the catalog, the Docker fix; never beta.9). Added case **API-40**: the release file built from the app's current head `2775fb2`, installed through Settings → Applications → Install it yourself → From a file on a node of my own on the released beta.10 server package (no Docker here); the setup page and entry blocked until the key; one Codex search with the local Tavily stand-in, proving the installed package (not the dev host) runs end to end. The web UI is the ticket worktree's frontend (version 1.5.15-beta.10), because the shipped phone web refuses desktop settings and the packaged desktop cannot be given the Tavily preload. Ryan's nodes (beta.8) are not touched; real-Tavily parts stay pending DEC-021

## Current Requirement And Design Basis

Lead Radar is a separate application repository (`AutoByteus/autobyteus-lead-radar`, branch `codex/lead-radar-application`; round 3 builds `bd9f1b7`, the durable tests are at `66b3b37`) that AutoByteus imports as a package. A user gives a website or product name; one agent (`lead-radar`, one `leadFinder` slot) reads the product, searches public posts, and returns a profile, scored leads (each with a kind and a quote check), up to five target companies and drafts. Nothing is posted. Since design SR-008/SR-009 the Tavily key is required (there is no runtime-search mode), the agent has seven tools (`submit_profile`, `read_web_page`, `search_tavily`, `submit_leads`, `submit_companies`, `submit_drafts`, `report_search_failure`), and the page shows whether the key is set.

What must be proven, in the order the risk lies:

1. **The secret never leaves the vault (AC-003, REQ-003, QR-001).** The Tavily key is a vault-backed `configurationFields` secret. It must be 0 occurrences anywhere but Tavily's request header, and removing the package removes it. `scripts/check_secrets.sh` plus `tests/secret-gate.test.ts` are the repository half; the byte search over a real run is the other half.
2. **The application works on a real AutoByteus node, not only against a fake context** (AC-001, AC-002, AC-013, AC-015): import of the release file, the five settings with defaults, entry blocked until the Tavily key is set, settings saved and applied to the run, the worker that runs the backend, the native runtime that calls the seven tools through `call_tool`.
3. **The Tavily path end to end** (AC-013, AC-014, AC-017, AC-008 a, d): `resolveSecret` inside a real tool handler, the exact requests Tavily gets (a posts search is two parallel requests; `site`, `news`, `web`; `extract` for a page), quote check labels and lead kinds, 401/432/433 failures as readable messages, a key that vanished mid-search. With no real Tavily key, the service is a local stand-in (DEC-021: the real-service parts stay `Not Proven` until a key is assigned).
4. **The run lifecycle after `startSearch` returns** (AC-007, AC-008 b, AC-009): monitor callbacks over a long run, stop, restart of AutoByteus with a search running, the run freed afterwards.
5. **Each failure ends with its own reason and fix** (AC-008, AC-014): seven failure kinds (`launch_failed`, `agent_reported`, `incomplete`, `run_failed`, `stopped`, `interrupted`, `tavily_failed`; `no_web_search` is gone with the runtime-search mode).
6. **Real runtimes** (AC-004, AC-005, AC-010): Codex, Claude, and the native runtime with a real model (DEC-009 for Nebius).
7. **The page and the Studio setup screens** (AC-002, AC-006, AC-009, AC-014 UI): in round 3 also the start button that is off without a key or a site, the kind pill, the key-state line (`Tavily key set / not set / cannot be read`) and the two problem lines.
8. **CI and release** (AC-015 a): a fresh clone of the commit builds, tests, validates and packs; the GitHub Actions workflow passes.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 install, SCN-002 configure, SCN-003 find leads, SCN-004 judge leads, SCN-005 prepare replies, SCN-006 come back later, SCN-007 failure, SCN-009 discover and install. SCN-008 (framework evaluation) is a document check owned by delivery, not an executable case.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A user who removes the Tavily key while a search is running (trigger: Configure panel `CLEAR`) — the next Tavily call must fail with the "could not read your Tavily key" message (API-14).
  - A user who changes settings while a search runs (trigger: Configure panel) — the running search keeps its snapshot (API-19).
  - AutoByteus restarting, gracefully or by a crash, with a search running (trigger: process stop / kill) — the search is failed as `interrupted`, the run binding is terminated (API-20).
  - A search that takes minutes, so the monitor callbacks outlive the `startSearch` call (API-21).
  - A user who removes the application package (trigger: `removeApplicationPackage`) — the vault secret goes with it and a re-import shows `NOT_SET` (API-22).
  - A node with no Codex login while the package default is Codex (trigger: import) — observed during setup; recorded as a candidate finding (API-24).
  - Round 3: a user who opens Lead Radar before saving a Tavily key (trigger: Enter application; `startSearch` from the page or a standalone host) — entry is blocked in Studio, the start button is off with the problem line, and `startSearch` is refused naming the key (API-10, 11, 16, 33, 37, 39).
  - Round 3: a user who clears the key, or empties the site list, in the Configure panel while the results page is open (trigger: Configure panel, then the window gets focus again) — the page re-reads the settings and turns the start button off with the matching line (API-39).
  - Round 3: an agent that reads the product's own page first (`read_web_page` on the target) and then searches by scope (`site`, `posts`, `news`, `web`) (API-12, 14, 15; live: API-25, API-38).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): None recorded in the requirements or design.

## Changed Behavior Summary

All behavior is new (a new application). The platform behavior it relies on is `Preserved`.

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 package builds, validates, imports | Added | REQ-001, REQ-013, AC-001, AC-015 | Fresh-clone CI job (API-01), Actions run (API-02), import into a built node (API-10) |
| BEH-002 settings and the Tavily key | Added | REQ-002, REQ-003, REQ-012, AC-002, AC-003, AC-013 | Configuration view and refusals (API-10, API-11), custom-settings journey (API-12), byte search (API-13), UI (API-33) |
| BEH-003 one search: profile, leads, companies, drafts | Added | REQ-004..006, REQ-008, REQ-014, REQ-015, AC-004..005, AC-008, AC-014, AC-016, AC-017 | Scripted journey (API-12, 15, 16, 17), failures (API-14), live runs (API-25..28) |
| BEH-004 draft decisions | Added | REQ-007, AC-006 | API-20 (decisions), UI (API-34) |
| BEH-005 results persist across restart | Added | REQ-009, AC-007 | API-20 |
| BEH-006 framework evaluation | Added | REQ-010, AC-011 | Document check by delivery, not an executable case |
| Platform run lifecycle used by the app (monitor, bindings, recovery on worker start) | Preserved | design-spec "run lifecycle" | API-18, API-20, API-21 observe it from the application's side |
| Tavily key required; runtime search mode and the `no_web_search` failure removed (SR-008) | Changed (round 3) | REQ-002, REQ-003, AC-002, AC-003, AC-008 | API-10, 11, 16, 17 reshaped; API-27 obsolete; API-33 (entry blocked), API-37, API-39 |
| Seven tools, `read_web_page` (Tavily extract), search scopes `posts`/`site`/`news`/`web`, lead `kind`, `queriesRun`, `report_search_failure` (SR-008/SR-009) | Changed (round 3) | REQ-004..006, REQ-014, REQ-015, AC-004, AC-014, AC-016, AC-017 | API-12, 14, 15 rewritten; live API-25, API-38 |
| Page: key-state line, problem lines, start button off without key or site, kind pill, settings re-read on focus (SR-008) | Changed (round 3) | AC-002, AC-013 | API-33..36 updated; API-39 new |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | services, repositories, rules in `src/backend` | 181 unit tests in 10 files with a fake context (round 3; 129 in round 1) | The real worker, the real vault, real tool boundary | Built-node E2E (API-10..22) |
| API / transport / contract | Yes | page-path backend routes, tools through `call_tool`, configuration REST | `manifest.test.ts` | Real route behavior, status codes | Built-node E2E |
| Frontend component / state | Yes | `src/frontend/{app.ts,index.html}`, `lead-radar-renderer` | renderer tests in `read-and-decision.test.ts` | Real page in the Studio frame | Browser journey (API-33..36) |
| Browser integration / user journey | Yes | setup page, Configure panel, results page | None | Whole journey | Browser journey (API-33..36) |
| Authentication / session / permissions | Yes | owner credential, page tokens | None | Launch credential flow | Built-node E2E (the node requires the credential) |
| Desktop renderer / web-equivalent UI | Yes | Studio web frontend | None | The Studio setup and Configure panel | Browser journey against a built node with `nuxt dev` |
| Desktop shell / Electron-specific integration | No | none (the application adds no shell code) | N/A | A web run does not prove Electron shell behavior; none is claimed | N/A |
| Process / lifecycle | Yes | worker, monitor, stop, restart | `search-lifecycle-service.test.ts` with fakes | Real restart and recovery | API-18, 20, 21 |
| Persisted-data transition | No | `Not Affected` (one migration `001`, new data) | Migration runs in every E2E case | None | N/A |
| Worker / queue / distributed coordination | Yes | application worker process, run bindings | Fakes | Real worker, real bindings | API-12..21 |
| External integration | Yes | Tavily, Codex, Claude, native model providers | Stubs in unit tests | Real services | Tavily stand-in (API-12..21); live runs (API-25..28) |

## Project Execution Discovery

- Assigned task worktree / workspace: ticket `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/tickets/in-progress/lead-radar-application/` in the AutoByteus worktree (branch `codex/lead-radar-application`); the application repo clone is `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar`; fresh clones and the durable-test working clone are under `/root/.autobyteus-e2e/a36/`.
- Project type and runtime stack: TypeScript on Node 22 (`node:sqlite`), vitest, esbuild-style `autobyteus-app` build; application framework manifest v5.
- Project testing guideline path(s): `None found` in the application repo. The AutoByteus repository's `TESTING.md` was read for the server-side E2E pattern. Created: `TESTING.md` at the application repo root (path recorded in the execution report).
- Conflicting, missing, or unclear project instructions: the application had no `TESTING.md` (its README covers use, not testing); `TESTING.md` was created at the application repository root in commit `73875c9` from what this round established. The package's default runtime is Codex, so a node cannot run the app's slot without a Codex login (API-24; classified as a design impact in the execution report).
- Changed build-input paths: all (new repository). Fresh-start build case: API-01, run on the commit under test with the CI job's own commands from `.github/workflows/check.yml`.
- Required environment variables or secrets available: Codex login `Yes` (read only for readiness; the Codex run itself waits for the quota reset about 20:25Z); Claude login not assigned (API-26, DEC-017); Nebius key not assigned (API-28, DEC-018); no real Tavily key is assigned (round 3: a synthetic key and a local stand-in only, plus one real Tavily 401 for a synthetic key in API-37; evidence decision DEC-021: the real-service parts stay `Not Proven` until a key is assigned).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `package.json`, `.github/workflows/check.yml` | CI job | `npm ci --include=dev`, typecheck, `npm test`, `npm run build`, validate, `npm run package:release`, gate, `scripts/check_secrets.sh` |
| `scripts/package-release.mjs` | release file | `release/lead-radar-<version>.tar.gz` holds only `applications/lead-radar/` |
| AutoByteus `TESTING.md` | server E2E pattern | built server with a clean env, owner credential, `.env` `APP_ENV=test`, a test vault, never the production node |
| AutoByteus `docs/custom-application-development.md` | application framework | import, configuration routes, worker, run bindings |
| `vitest.config.ts`, `tsconfig.json` | runner | `tests/**/*.ts` is type-checked; e2e files are gated by `RUN_LEAD_RADAR_E2E=1` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built AutoByteus server | `AUTOBYTEUS_SERVER_DIR` (the ticket worktree's `autobyteus-server-ts`) | `pnpm -C autobyteus-server-ts build` once; the suite spawns `dist/app.js` | own port, own data folder in a temp dir, `APP_ENV=test`, owner credential from the launch | the "listening" line, then GraphQL `{ listApplications }` | the suite stops it (graceful) and removes the folder |
| Scripted model (OpenAI-compatible, LM Studio shaped) | in-process in the test | `startScriptedModel` | free and deterministic; model id `lr-fixture:lmstudio@127.0.0.1:<port>`, chosen on the slot through the native runtime | model catalog lists it after `reloadProviderModelCatalog` | `stop()` |
| Tavily stand-in | in-process | `startTavilyStub` plus a worker-only fetch redirect (`NODE_OPTIONS` preload) from `https://api.tavily.com/search` and (round 3) `https://api.tavily.com/extract` | records `path`, `Authorization`, the original URL and the body; answers `/extract` for a corpus page (with or without a closing slash since the round-3 stand-in fix) | first call | `stop()` |
| Codex login | `~/.codex/auth.json` | linked into a throwaway `CODEX_HOME` | only the readiness check reads it in the scripted suite | node reports the app `READY` | folder removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Synthetic Tavily key | random `tvly-dev-e2e-<hex>` per run, set through the configuration route | never a real key; evidence files contain no key value | the vault is in the temp folder |
| Posts corpus for Tavily answers | `tests/e2e/support/corpus.ts` | synthetic public-looking posts | in the repository |
| Owner credential | the launch credential flow of the built node | test node only | temp folder |
| Production node (port 8000), `~/.autobyteus` | not touched | never started, stopped or read | N/A |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (a new application; one migration `001` with the final schema).
- Design-spec and implementation-handoff references: `design-spec.md` "Persisted Data / State Transition Decision"; `implementation-handoff.md` "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: every case runs on a fresh data folder. The restart cases (API-20) reopen the same database and check that finished searches, leads, drafts and decisions are unchanged.
- Evidence planned: API-20.
- Migration-specific completion/recovery scenarios, only when `Migration Required`: N/A
- Upstream ambiguity or reroute required: None.

## Existing Durable Coverage Inventory

Reuse basis (round 3): the implementation's own unit tests were changed for SR-008/SR-009 in `IR-006` (`git diff --stat 54c3ee1 bd9f1b7`: 42 files, 1,306 insertions and 550 deletions in the application repository). They run again in API-01 on the commit under test, so nothing of the unit layer is reused from an earlier commit. The implementation's check IDs of IR-006 are not reused either: they ran on `bd9f1b7`, and the real-node files below needed rewriting first.

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/manifest.test.ts` | manifest v5, five fields, `tavilyApiKey` required, platform list equals the manifest options | REQ-001, REQ-002, AC-001, AC-002 | `Still Valid` (updated by the implementation) | API-01 round 3 (181 unit tests pass at `66b3b37`) | none |
| `tests/quote-matcher.test.ts` | verified / unverified rule (no `unchecked` label any more) | REQ-015, AC-017 | `Still Valid` (updated) | API-01 | none |
| `tests/read-and-decision.test.ts` | read model, stage derivation, draft decisions, renderer, kind pill, key-state line | REQ-007, REQ-008, AC-006, AC-009 | `Still Valid` (updated) | API-01 | none; the real page is API-33..39 |
| `tests/result-rules.test.ts` | lead (kind, platform, URL, product-domain, names-the-product), company and draft rules, exact refusal texts | REQ-005, REQ-006, REQ-012, REQ-014, AC-004, AC-014, AC-016, AC-017 | `Still Valid` (rewritten by the implementation) | API-01 | none; real boundary is API-15 |
| `tests/search-lifecycle-service.test.ts` | start, stop, failure kinds (seven), recovery with fakes | REQ-008, REQ-009, AC-007, AC-008 | `Still Valid` (updated) | API-01 | none; real behavior is API-17, 18, 20, 21 |
| `tests/search-result-service.test.ts` | result submission against a fake context | REQ-004..006, AC-014 | `Still Valid` (updated) | API-01 | none; real boundary is API-15 |
| `tests/search-settings.test.ts` | settings snapshot, `platforms: []` refusal, `tavilyKey` state in `getSettings`, `startSearch` refusal order | REQ-002, REQ-012, AC-002, AC-013 | `Still Valid` (rewritten) | API-01 | none; real boundary is API-11, 16, 19 |
| `tests/secret-gate.test.ts` | the gate's patterns (legacy Tavily and Nebius token formats) | REQ-003, AC-003 | `Still Valid` | API-01 | none; the repository half of AC-003 |
| `tests/tavily.test.ts` | request shapes per scope (two posts requests, `site`, `news`, `web`), `extract`, status mapping (401, 432/433, 400, other), timeout | REQ-003, REQ-015, AC-008 a, d, AC-013 | `Still Valid` (rewritten) | API-01 | none; the real calls are API-12, 14 (against the stand-in) |
| `tests/busy-database.test.ts` (implementation's) | the busy timeout and `BEGIN IMMEDIATE` | AC-007, AC-008, AC-009 | `Still Valid` | API-01 | none |
| `tests/e2e/lead-radar.e2e.test.ts` (mine, round 1/2) | real-node cases of SR-006: runtime-search mode, `no_web_search`, six tools, `read_page` absent | AC-001..014 | `Needs Update` | the file does not match SR-008/SR-009 (no key required, `read_page`, `unchecked`) | rewritten in round 3 (commit `66b3b37`); 15 cases |
| `tests/e2e/lead-radar.ui.e2e.test.ts` (mine) | page cases of SR-006 | AC-002, AC-006, AC-008, AC-009, AC-013, AC-014 | `Needs Update` | the page now shows the key state, kind pills and the problem lines | updated in round 3; 5 cases (API-39 new) |
| `tests/e2e/live/live-run.mjs` (mine) | a live run with no key through the runtime's own search | AC-004, AC-008 a (SR-006) | `Stale / Remove` | the mode and `no_web_search` no longer exist (SR-008); `live-full-run.ts` covers both runtimes | removed in round 3; replaced by `live-full-run.ts` (`stub` or `real` Tavily; `codex-default` or a model id) |

Findings: no unit test of the implementation is stale; the real-node and live scripts of rounds 1 and 2 were made untrue by SR-008/SR-009 and are this ticket's work (rewritten or removed, listed above).

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-015 a, AC-001 | fresh clone, CI job | `Journey` | `scripts/api-01-fresh-clone.sh` (clone, `npm ci --include=dev`, typecheck, test, build, validate, package, gate, checksum, tarball content); round 3: on `66b3b37` | the runner starts with nothing |
| API-02 | AC-015 a | GitHub Actions; release file | `Journey` | `gh run` on `7f07190` (round 1), `d84d105`, `54c3ee1` (round 2), `bd9f1b7`, `66b3b37` (round 3); two builds of the release compared by content | the workflow itself must pass; the release tarball's sha256 is not reproducible, so content is compared |
| API-03 | REQ-001..015 | repository unit coverage | `Reused` | round 3: nothing reused; the 181 unit tests ran again in API-01 on the commit under test | the implementation changed 42 files for SR-008/SR-009 |
| API-10 | AC-001, AC-002, AC-015 a | import of the extracted release file, configuration view | `Durable` | `lead-radar.e2e.test.ts` `API-10` | the node installs only Lead Radar and shows the five settings; round 3: readiness is `INCOMPLETE` / `SECRET_NOT_SET` without the key and `READY` after |
| API-11 | AC-002, AC-008, AC-013 | settings refusals, `platforms: []`, `startSearch` refusal order | `Durable` | `API-11` | invalid values change nothing; no row on a refused start; round 3: the order is target, then no site, then no key |
| API-12 | AC-003, AC-013, AC-016, AC-017 | Tavily journey with custom settings | `Durable` | `API-12` | settings reach the run and the output; round 3: `read_web_page`, a `site` search, two posts searches (discussion group and article group, in parallel) and a `web` search make 7 Tavily calls with the designed shapes; kinds and an article lead; a company; drafts |
| API-13 | AC-003, QR-001 | byte search | `Durable` | `API-13` (after the runs) | the key is in no file, response, log, model request, or package; round 3: the Tavily endpoints include `/extract` |
| API-14 | AC-008 a, d, AC-003 | Tavily failures | `Durable` | `API-14` | round 3: 401, 432, 433, 401 beating 432, one posts request of two failing, a key removed mid-search, a page read that fails (empty, 400), the 7,000-character cut, a service that does not answer (31 s) |
| API-15 | AC-014, AC-017 | real tool refusals and empty-list guard | `Durable` | `API-15` | the order and exact texts of refusals at the real boundary (a 36-step plan: product-domain, names-the-product, not from the posts searches, kinds, drafts, companies) |
| API-16 | AC-002, AC-013 | no key, no search | `Durable` (reshaped in round 3; was the runtime search mode) | `API-16` | without the key no search starts: the refusal names the key; no row, no run, no Tavily call |
| API-17 | AC-008 b | failure kinds | `Durable` (reshaped in round 3; `no_web_search` removed) | `API-17` | `agent_reported`, `incomplete`, `run_failed` (provider failures) each end with their own reason |
| API-18 | AC-008 b | stopSearch | `Durable` | `API-18` | stop ends at once, frees the run, late call changes nothing |
| API-19 | AC-013 | settings snapshot | `Durable` | `API-19` | settings changes do not touch a running search |
| API-20 | AC-006, AC-007 | decisions and restart with a search running | `Durable` | `API-20` (graceful and kill) | `interrupted`, finished search unchanged |
| API-21 | AC-009 | a run of about three minutes | `Durable` | `API-21` | monitor callbacks after `startSearch` returned |
| API-22 | AC-003 | remove package, re-import | `Durable` | `API-22` | the vault secret goes with the package |
| API-31 | AC-007, AC-008, AC-009 | database contention: a tool-call write and the monitor's status write while the node reads | `Durable` | `API-31` (a 400 ms reader held while tools write) | the application's writes wait for a reader instead of failing; found by API-14 |
| API-32 | AC-009 | six searches while the page and the node read | `Durable` | `API-32` (page-read storm over 6 searches) | every search ends in its real outcome; counts the node's own refusals (FU-005) |
| API-33 | AC-002, AC-013 | Studio setup page and Configure panel in Chromium | `Durable` | `lead-radar.ui.e2e.test.ts` `API-33` (built node plus Studio web frontend) | the slot and five settings with defaults, refusals, saved edits, the key |
| API-34 | AC-006, AC-009, AC-014, AC-016 | results page in Chromium | `Durable` | `API-34` | progress, checked leads, company, drafts that follow the settings, decisions saved |
| API-35 | AC-008 d, AC-014 | failure and empty-result presentation in Chromium | `Durable` | `API-35` | queries tried and Run again; a Tavily failure and Stop show cause and fix |
| API-36 | AC-003 | the browser's own requests, storage and errors | `Durable` | `API-36` | no key in anything the browser saw or stored; the application's own browser errors are none |
| API-39 | AC-002, AC-013 | the page without the Tavily key or without a site, in Chromium (new in round 3) | `Durable` | `lead-radar.ui.e2e.test.ts` `API-39` | the start button is off, the problem line and the key-state line say why, and both come back with the setting; the key cleared by REST plus a `focus` event is noticed; `platforms: []` shows the site problem line and the refusal appears in `#form-error` |
| API-40 | AC-015 a, AC-015 b (from a file), AC-002, AC-003, AC-004 (flow), AC-013 | the release file installed on a released beta.10 node through Install it yourself → From a file; setup page; entry blocked until the key; one Codex search from the installed package (addendum) | `Journey` | `npx vite-node ../beta10/addendum-beta10.ts cal.com 900` (temporary driver: stand-in, beta.10 node, the worktree's web frontend, Chromium with the owner credential); checks the release checksum, the warning, the install request, the installed copy byte for byte, the five fields, the blocked entry, the key, the search and the Tavily calls | the file install is a new beta.10 path that the release's first user takes; the application must run from the installed copy |
| API-41 | AC-015 b (from a file), IR-007 (header clears the configure button; the pill wraps on narrow widths) | the release of `4346d7c` installed from a file on a released beta.10 node; bounding boxes of Studio's `application-immersive-trigger` and the application's `.topbar .pill-muted` at four widths, before and after a search; control run on the release of `2775fb2` | `Journey` | `RELEASE=<fresh5 release> EXPECT_NO_OVERLAP=1 npx vite-node ../beta10/addendum-beta10.ts cal.com 900`; control: `RELEASE=<fresh4 release> SKIP_SEARCH=1 EXPECT_OVERLAP=1 ...` | the implementer measured a stand-in button in the standalone host; the real Studio window is unproven until this re-shoot; `tests/topbar-style.test.ts` only reads CSS text |
| API-42 | AC-015 b (from a file), IR-007 search-box delta | the release of `b573e86` installed from a file on a released beta.10 node; `#target` and `#start-button` boxes, a trial click, horizontal overflow at four widths and with the Configure panel open on a 1024 px window; control run on the release of `4346d7c` | `Journey` | `RELEASE=<fresh6 release> EXPECT_NO_OVERLAP=1 EXPECT_SEARCHBOX=1 npx vite-node ../beta10/addendum-beta10.ts cal.com 900`; control: `RELEASE=<fresh5 release> SKIP_SEARCH=1 EXPECT_SEARCHBOX_DEFECT=1 ...` | the implementer measured the box in the standalone host only; the real Studio window and the Configure panel's narrowed canvas (480 px at the narrowest) are unproven until this re-shoot; `tests/topbar-style.test.ts` only reads CSS text |
| API-24 | REQ-002 | node with no Codex login | `Temporary Probe` | `probes/explore2.mjs` and the Studio page probe, on the `bd9f1b7` release | the quarantine observation; why not durable: it needs a node without a login and the behavior belongs to the platform; expected to fail until P-2 |
| API-25 | AC-004, AC-005 | live Codex run, the package default | `Journey` | `live-full-run.ts - codex-default cal.com <wait> stub` (round 3: the runtime's own search no longer exists, so every live run uses Tavily: a stand-in with a synthetic key; `real` needs a key assigned for testing, DEC-021) | needs the real model |
| API-26 | AC-010 | live Claude run | `Journey` | real run, or an Evidence Decision | needs a Claude login |
| API-27 | AC-008 a | native runtime with a real model and no web search | `Journey` | **retired in round 3**: the runtime-search mode and `no_web_search` were removed by SR-008 | its replacement is API-16 (no key, no search) and the real-model search of API-38 |
| API-28 | DEC-009 | Nebius on the native runtime | `Journey` | real key or an Evidence Decision | the decision rests on a real provider |
| API-29 | AC-003 | mutation checks | `Temporary Probe` | round 3: four mutants, each the `bd9f1b7` source plus one key leak (beside the database in the search path, a direct write to fd 2, a database row, beside the database in the page-read path (`read_web_page`)); the whole real-node file on each. The `console.error` and tool-result leaks were masked by the node's `WorkerOutputRedactor` in round 1 and are not repeated | proves the byte search can fail, now including the new page-read path |
| API-30 | AC-003, AC-015 | secret gate on a planted key | `Temporary Probe` | reused: `git diff 7f07190 66b3b37 -- scripts/check_secrets.sh` is empty and the gate passes in API-01 round 3 | proves the repository half can fail |
| API-37 | AC-002 (standalone host), AC-003, AC-008 a | the devkit's standalone host runs the application with its declared defaults, `tavilyApiKey` reads `NOT_SET`, `startSearch` is refused in order (key, target, no site), the key set through the devkit, and a search with a synthetic key meets the real Tavily's 401 | `Journey` | `autobyteus-app start --autobyteus <server folder>` against the `bd9f1b7` package, then `getSettings`, `startSearch` and `autobyteus-app config` (scratch build of the devkit source) | the criterion names a standalone host check; round 3 adds the real 401 for a synthetic key, the only real Tavily answer available |
| API-38 | AC-004 (native path), AC-008 a, AC-013, AC-014, AC-016, AC-017, DEC-009, DEC-018 (revised) | a full search on the native runtime with a real model: synthetic key in the vault, the Tavily stand-in over the corpus | `Journey` (live; manual script `tests/e2e/live/live-full-run.ts`) | `npx vite-node tests/e2e/live/live-full-run.ts <host> <model> cal.com <wait> stub` for qwen and gemma; round 3 runs each twice if the first attempt does not end `done` | DEC-018 (revised) asks for the full native search with the local models |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`)
- Case set in round 3: API-26 and API-28 stay `Not Tested` (DEC-017, DEC-018); API-27 is retired; API-39 is new; the others keep their IDs

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10..22, 31, 32 | `tests/e2e/lead-radar.e2e.test.ts`; API-33..36 in `tests/e2e/lead-radar.ui.e2e.test.ts`; both with `tests/e2e/support/{scripted-model,tavily-stub,tavily-redirect,corpus,studio-node,studio-web,harness}` in `AutoByteus/autobyteus-lead-radar` | the repository has no test that runs the application on a real node; these are gated by `RUN_LEAD_RADAR_E2E=1` so `npm test` and CI stay fast |
| TESTING.md | `TESTING.md` at the application repo root | the repository has no testing guideline |

## Durable Coverage To Update

| Case ID | Path | What changes and why |
| --- | --- | --- |
| API-10..22, 31, 32 | `tests/e2e/lead-radar.e2e.test.ts` | round 3: rewritten for SR-008/SR-009 (key required, seven tools, `read_web_page`, search scopes, lead kind, `queriesRun`, `report_search_failure`, seven failure kinds); API-16 and API-17 reshaped; 15 cases |
| API-33..36, 39 | `tests/e2e/lead-radar.ui.e2e.test.ts` | round 3: entry blocked until the key is set, the settings line with the key state, the kind pill, the exact fix text, and the new API-39 (no key / no site); API-36 counts the one intended refusal |
| all | `tests/e2e/support/{corpus,harness,tavily-stub}.ts`, `tavily-redirect.mjs` | round 3: the corpus adds a post that names the product and the product's own pricing page; the harness has nine sites; the stand-in records `path` and answers `/extract` (and, after a live run found the gap, treats `https://cal.com` and `https://cal.com/` as the same page); the redirect handles both endpoints |
| API-25, API-38 | `tests/e2e/live/live-full-run.ts` | round 3: one live script for both runtimes (`codex-default` or a model id; Tavily `stub` or `real`); prints each lead with kind, quote check and draft, and each Tavily call |
| API-25, API-38 | `tests/e2e/live/lm-proxy.mjs` | header only |
| API-31, API-32 and the live runs | `TESTING.md` | round 3: seven tools, the key is required, `search` and `extract` redirect, the live section with `stub` and `real`, `LEAD_RADAR_TAVILY_KEY`, about 20-30 credits per search |

Existing durable tests checked for validity this round: the implementation's unit tests (`Still Valid`, 181 pass at `66b3b37`); my real-node and browser files were `Needs Update` (made untrue by SR-008/SR-009) and are rewritten; `tests/busy-database.test.ts` is `Still Valid`.

## Durable Coverage To Remove

| Path | Obsolete assertion | Upstream evidence | Replacement |
| --- | --- | --- | --- |
| `tests/e2e/live/live-run.mjs` | a live run with no Tavily key through the runtime's own search; `no_web_search` | SR-008 removes the mode and the failure kind | `live-full-run.ts` (both runtimes, Tavily stand-in or real key); API-16 for the no-key case |
| API-27's no-key `no_web_search` real-model run | same | same | none: the behavior is gone |

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: AutoByteus Studio is an Electron app over a web frontend. Lead Radar adds no shell behavior.
- Testing guideline, README, or development instructions used: AutoByteus `TESTING.md`, `docs/custom-application-development.md`; the `autobyteus-isolated-app` skill.
- Web-equivalent behavior: the setup page, the Configure panel and the results page run in the Studio web frontend. The browser journey proves those.
- Shell-specific or lifecycle behavior: none in Lead Radar. A web run does not prove Electron behavior and none is claimed.
- Chosen validation approach and why it fits the project: built node plus `nuxt dev` in Chromium; an isolated desktop instance only if the web run leaves a gap.
- Server/frontend setup when browser validation is used: the built server on its own port and data folder, the Studio frontend from `nuxt dev` pointed at it.
- How the run avoids disturbing an already-running desktop application: own ports and data folders; the production node on port 8000 and `~/.autobyteus` are never touched.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: scripted suite (`RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<path> npx vitest run tests/e2e --no-watch` from the application clone); browser and live runs use the same node starter.
- Environment choices that materially affect the run: a Codex login is needed for the node to treat the app as runnable (default runtime Codex). Slot override to the native `autobyteus` runtime with the scripted model.
- Health / readiness checks: the configuration view reports `READY`.
- Seed data / fixtures: none beyond the corpus.
- Test identities, authentication, permissions, or session state: the node's owner credential for the launch; Codex login for live Codex runs.
- Requirement-linked journeys or scenarios: see Planned Cases.
- DOM, screenshot, log, API, process, or other evidence to capture: test output with headers, worker logs, screenshots for the browser journey, the byte-search report (file names only, never the key).
- Owned processes and temporary state to clean up: node, scripted model, Tavily stand-in, browser, temp folders; checked after each run.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Live Codex run (API-25) | ran in rounds 2 and 3 | none | No | none |
| Anything that needs a REAL Tavily key: AC-004's 8-lead count, AC-005, AC-008 a/d beyond the 401, AC-016/AC-017 on real results | no key is assigned for testing; the stand-in's corpus holds 7 eligible posts | the real service's shapes, snippets and lead counts | Yes (the key is Ryan's to assign) | Evidence decision DEC-021 (2026-12-04): `Not Proven, pending DEC-021` this round; a real run (`live-full-run.ts ... real` on Codex and one local model, or Ryan's own run) is a gate before the first release; no README or release-note claim about lead counts until then |
| Claude run (API-26) | no Claude login assigned to the task | AC-010 | Possibly | Evidence Decision asked 2026-12-03; decided `DEC-017`: accepted as unverified for this round |
| Nebius on native (API-28) | no key assigned; the native path itself is now proven with two local models (API-27, API-38) | DEC-009 (the provider-specific run) | Possibly | Evidence Decision asked 2026-12-03; decided `DEC-018` (revised): the local-model native run is the proof; the Nebius-specific run stays unverified until a key is assigned through the test vault |
| API-24 pass condition (no Codex login) | prerequisite P-2 (`autobyteus-55`) is open; the case still fails as the code reviewer expected | AC-002 for users without Codex; AC-010 | No | rerun API-24 when `autobyteus-55` lands |
| AC-015 b, installing from the list | beta.10's list holds no application (`AutoByteus has no applications to offer yet.`); the file path is proven by API-40 | none for this ticket | No | after the release is published and listed: delivery tries the list path |
| Docker image, packaged desktop, the shipped phone web for Install it yourself | `docker` is not installed here; the AppImage's embedded server cannot take the Tavily preload and needs a non-root X session; `/mobile` refuses desktop settings | the image's packaging and the desktop shell are not exercised (no shell behavior changed) | No | none (API-40 ran the released server package directly with the ticket worktree's web frontend) |
| Electron shell behavior | not changed by this ticket | none | No | none |
| The native runtime's reliability with small local models | model behavior, not application behavior: round 3 live runs reached `done` for qwen 1 of 2 and gemma 0 of 2 | users on a small local model may see `incomplete` or a long run | No | observation for the Solution Designer (no search time limit) |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| An app whose default runtime is not runnable is quarantined (503 on the slot routes and every query and command; Studio: "Unable to load application setup"), so a user with no Codex login cannot open the setup page to choose another runtime | round 1 `Design Impact` (preliminary); reviewed in CRR-003 as a pre-existing platform defect and prerequisite P-2 (`autobyteus-55`, open); round 2 reran API-24 with the same result | API-24: `evidence/api-e2e/API-24-round2-no-codex-login-quarantine.log`, two screenshots (round 1: `API-24-no-codex-login-quarantine.log`) | `/solution_designer` (P-2) |
| `database is locked`: the application's connections have no busy timeout; the node's storage check does not wait either | `Local Fix` (application) plus follow-up FU-005 (platform); resolved in the application by `73d78aa` (round 2: API-31 and API-32 pass on the delivered release) | API-31, API-32, the SQLite trace (round 1) and the round-2 log | closed for the application; FU-005 stays open |
| On the native runtime a real model cannot find the application's tools (`search_tools` answers "No searchable tool matches"; no schema on a mismatch) | round 1 `Unclear`; reviewed in CRR-003 as prerequisite P-1 (`autobyteus-54`, merged); resolved: round 2 API-27 and API-38 | API-27, API-38 | closed |
| The empty-state text was "No public posts found for this target."; AC-014 quotes "No matching public posts found" | wording drift; resolved in `d84d105` (the page now uses AC-014's text; API-35 asserts it) | API-35 round 2 and its screenshot | closed |
| The released devkit (0.1.1) and the worktree's built devkit `dist` lack the `config` command that the devkit source describes; the release tarball's sha256 is not reproducible across builds | observations for the Solution Designer, not Lead Radar defects | API-37, API-02 | `/solution_designer` (informational) |
| The stand-in answered `/extract` by exact URL, so a model's read of `https://cal.com` (the corpus page is `https://cal.com/`) came back `Tavily could not read this page.` in the first round-3 live runs | my own stand-in gap, a `Local Fix` in the durable test support; the real service reads both | `API-38-round3-model-exchange-*.log` (qwen attempt 1 ended `incomplete` after exactly this answer) | fixed in the test support and the live runs repeated (report API-25, API-38) |
| AC-004 asks for at least 8 leads; the stand-in's corpus holds 7 eligible posts, so no stand-in run can show the count | evidence limit, not a defect; decided by DEC-021: `Not Proven, pending DEC-021` | the report's Acceptance-Criteria Proof | `/solution_designer` (DEC-021, decided) |
| A search that the agent never finishes has no time limit: gemma ran 15 minutes (156 requests, 0 Tavily calls) until the script stopped waiting; the page shows it as running and Stop works | observation, outside this ticket's requirements (not a defect of an approved behavior) | `API-38-round3-model-exchange-gemma-attempt2.log` | `/solution_designer` (informational) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added only)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: the plan is updated in place as results change a decision. Round 1 ended `Fail`; round 2 ended `Pass` (API-24 fails as expected on the open prerequisite P-2); round 3 (`API-REV-003`) moves every durable and live script to SR-008/SR-009 and ended `Pass` with the real-Tavily parts `Not Proven, pending DEC-021`; see the execution report.
