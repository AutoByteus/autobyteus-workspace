# Code Review Report — lead-radar-application (Task autobyteus-36)

## Round 10 — Targeted Delta Review of the IR-007 search-box delta (CRR-010, latest)

- Review Entry Point: `Implementation Review`; Review Round `10`; Current Code Review Revision ID `CRR-010`. Round 9 (CRR-009) was the test-code review of the API-41 re-shoot.
- Trigger: `/implementation_engineer`, IR-007 extended with API-41. Documents commit `a10e4af271`.
- Code: application `4346d7c..b573e86`.
- Review Scope: `Targeted Delta Review`. It covers one CSS line and one more guard test. No backend, spine, interface or data change.

### The fix

- `src/frontend/styles.css`: inside the 560 px rule, `.search input { flex: none; }`, with a comment giving the reason.
  - In the column layout, the input's `flex: 1` (basis 0) overrode its 52 px height. With `flex: none`, the height applies.
  - The default `align-items: stretch` keeps the full width.
  - The rule is scoped to 560 px and narrower, so the wide row layout is unchanged.
- `tests/topbar-style.test.ts`: a third CSS-text guard against someone removing the rule. Like round 8's two tests, it proves no layout; the rendered proof is API/E2E's re-shoot.
- Evidence (`evidence/implementation/ir007-search-box-measure.txt`, standalone host, headless Chromium): at 560 px and 390 px, the input and the Find leads button are each 52 px tall, full width, and the button is reachable.
  - Clean clone at `b573e86`: 184 passed, 20 skipped, build, validate, package, gate on 93 files.
  - I did not rerun it, because its code is this delta.
- Supported scenario: Studio's Configure panel narrows the application canvas to as little as 480 px (CRR-009). That makes the narrow layout part of the normal SCN-002 → SCN-003 journey.
- Candidates: none.

### Result (round 10)

- Decision: `Pass`. No findings. Scores are unchanged from round 6 (average 9.52, every category ≥ 9.4).
- Recipient: `/api_e2e_engineer`. Re-shoot at 560 px and 390 px in Studio's real window, measuring `#target`'s height. Keep the header checks of API-41. Use a release built from `b573e86`.
- Informational note to `/implementation_engineer`.


## Round 8 — Targeted Delta Review of the IR-007 page-only Local Fix (CRR-008)

- Review Entry Point: `Implementation Review`; Review Round `8`; Current Code Review Revision ID `CRR-008`. Round 7 (CRR-007) was the test-code review in `api-e2e-test-review-report.md`.
- Trigger: `/implementation_engineer`, IR-007. API/E2E's API-40 beta.10 addendum: at 1440 px, Studio's floating configure button partly covered the header pill.
- Code: application `49ace5c..4346d7c`. The commits since `f401f16` before that (`2775fb2`, `49ace5c`) are delivery's `README.md` and `RELEASE.md` only, with no code.
- Review Scope: `Targeted Delta Review`. One CSS file and one new test. No backend, spine, interface or data change.

### The fix

- `src/frontend/styles.css`:
  - `.topbar` right padding is now 88 px (the host's button is about 48 px wide and 24 px from the edge, so 72 px plus a 16 px gap). A comment states why.
  - At 560 px and narrower, `.topbar .pill` wraps its text.
  - The rest of the page is unaffected: the padding is inside the sticky header only.
  - In the standalone host, which has no floating button, the extra space is harmless.
- `tests/topbar-style.test.ts`: two tests that read the stylesheet's text, so removing either rule fails CI.
  - They check the CSS text, not the rendered layout, and a reformatting of the rule would break them.
  - That is acceptable for a guard against removal. The real proof of no overlap is API/E2E's re-shoot of the real Studio screens, which the handoff names as not yet proven.
- Evidence: `evidence/implementation/ir007-topbar-measure.txt` with screenshots. At 1440 px and at 390 px, the pill and a stand-in 48×48 button at the host's geometry do not overlap. Clean clone IMP at `4346d7c` (183 passed, 20 skipped, build, validate, package, gate on 93 files). I did not rerun it: its code is this delta.
- Candidates: none promoted. The CSS-text test is noted above, not a finding.

### Result (round 8)

- Decision: `Pass`. No findings. Scores are unchanged from round 6 (average 9.52, every category ≥ 9.4).
- Recipient: `/api_e2e_engineer`, to re-shoot API-40's real Studio screens at 1440 px and at a narrow width on a release built from `4346d7c`. Informational note to `/implementation_engineer`.


## Round 6 — Full Re-Audit of IR-006 (SR-007 / SR-008 / SR-009) (CRR-006)

- Review Entry Point: `Implementation Review`; Review Round `6`; Current Code Review Revision ID `CRR-006`
- Trigger: `/implementation_engineer`, IR-006
  - requirements SR-007; design SR-008 plus the SR-009 tool-rename delta;
  - ARCH-REV-005 and ARCH-REV-006 passed;
  - classified Large / High.
- Code: application `54c3ee1..bd9f1b7` (`5af8891`, `3e992aa`, `bd9f1b7`); 43 files. Documents: AutoByteus `45dfd9b8c1`.
- Review Scope: `Full Re-Audit`. This round changes:
  - the spines: a new tool, `read_web_page`; the runtime search mode removed; new scopes;
  - data shapes: migration `001`, the lead `kind`, the company signals, the quote check;
  - shared interfaces: the tool schemas and `getSettings`.

  So every structural check and the full scorecard were redone against SR-008/009. `54c3ee1` itself is API/E2E's test commit; it goes to the later test-code review.

### Basis and production paths traced

Each was read in code against design §3 (the tool table, the Tavily requests and outcomes), §4 (`startSearch` refusals) and the failure rules:
- **SCN-002:** `getSettings`; the key-state line; the start button off until the key is `set`; the standalone refusal.
- **SCN-003:** `startSearch` (refusal order: target → incomplete settings → platforms → `NOT_SET` → `UNAVAILABLE` → `requireRunnable`; `target_domain` from a URL target), then `read_web_page`, `search_tavily` (`site`, `posts`, `news`, `web`), `submit_profile` (`target_domain` set by `COALESCE` while null), `submit_leads`, `submit_companies` and `submit_drafts`.
- **SCN-004:** kind and quote label on the page.
- **SCN-007:** `tavily_failed` for key missing or unreadable, 401, 432 and 433 (either `posts` request; 401 wins); 400 and the other statuses are retryable and write nothing; `report_search_failure {message}` → `agent_reported`; the empty-list guard.
- Supported Product Scenario Gate: `Pass`. Every behavior relied on maps to SR-007's REQ/AC and SCN rows. No scenario came from the code.

### Structural checks (re-audited)

| Check | Result | Evidence |
| --- | --- | --- |
| Single owners | Pass | `git grep`: `configuration.read()` only in SearchSettingsService; `resolveSecret` only in TavilySearchService; status writes only in the two conditional repository statements |
| Tool contract | Pass | `application.json` `agentTools` and `configurationFields` equal `prototype/sr009/*.json` (compared as parsed JSON); `agent-config.json` lists exactly the 7 app tools (no `search_web` / `read_url`); `manifest.test.ts` ties the tools to the handlers and to the reserved platform names (FW-023) |
| Result rules in the design's order | Pass | `submit_leads`: running → profile → limit → unique normalized URLs → posts source → own domain (skipped while null) → names-product (refused only when every recorded result names it) → empty-list guard; `quote_check` over the eligible results' title + content. `submit_companies`: running → profile → ≤ 5 → recorded source, any scope → own-domain source refused (AR-015) |
| Tavily mapping | Pass | `requestsFor` matches the request table (`posts` grouped 8 / 4, advanced, year, discussion first, an empty group skipped; `site` 5 basic; `news`; `web`); `decisiveFailure` gives a key refusal precedence over no credits; partial answers are recorded; only answered calls are recorded, and only while running; extract: basic, 7,000 characters, not recorded |
| Secret handling | Pass | The key lives only between `resolveSecret` and `fetch`; every failure maps to fixed text (`tavily-client.ts` keeps no body); the AC-003 test covers all outcomes |
| Removal Plan | Pass | `git grep` over src, tests (excluding e2e), the manifest, README and DESIGN.md for `searchMode`, `search_mode`, `no_web_search`, `unchecked`, `search_web`, `read_url`, `launch`, "runtime's own" and `read_page`: the only hit is the reserved-name list in `manifest.test.ts`. The e2e and live scripts belong to API/E2E under the Removal Plan, and each carries a header saying so |
| Persisted data | Pass | Decision `Not Affected` (never released). One `001` holds the final schema, with CHECKs for kind, quote check, signal, scope and the 7 failure kinds |
| Size (changed source files) | Pass | Largest by effective lines: `lead-radar-renderer.ts` 204, `search-result-service.ts` 177. All are under 220 |
| Docs | Pass | README: key required, credits per search, no fallback. `DESIGN.md` vocabulary updated (platform group, target domain, page read, lead kind) |

### Candidates

| ID | Observation | Basis | Disposition |
| --- | --- | --- | --- |
| C-12 | `tavily-search-service.ts`: `search.targetDomain ?? ""` in `requestsFor` and `?? refuse(MESSAGE_UNAVAILABLE)` after `stopForFailure` are unreachable. The `site` guard runs first, and `decisiveFailure` only returns the two kinds `stopForFailure` handles | Principle 7 | **Reject as a finding; recorded as a nit.** Both are type-narrowing artifacts inside one call path, guarded a few lines above. Unlike CR-002, no outside data decides them. Optional: pass the narrowed domain to `requestsFor` and have `stopForFailure` take the decisive kinds only |
| C-13 | `isUrlTarget("Node.js")` is a website target | SR-009 AR-013 rule (bare `name.tld`) | **Reject.** The approved rule says exactly this. The implementer disclosed it and a test pins it. Effect: a `site` search on a non-site, then the agent uses `web` |
| C-14 | Migration `001` has a `searches.website` column that the design's `searches` table does not list | Design §4 `getSearch` returns `profile.website`; §3 `submit_profile` accepts `website` | **Reject as a code finding.** The code needs the column to serve the declared read. The design table omits it: documentation drift, sent to the Solution Designer |
| C-15 | The e2e and live suites still have the SR-006 shape | Design Removal Plan: "API/E2E updates its e2e and live scripts" | **Reject.** Assigned to API/E2E by design, and disclosed |
| C-16 | Codex and Claude have built-in web search that `toolNames` cannot remove | REQ-004 ("only through Lead Radar's Tavily search") | **Reject.** The backend enforces it anyway: leads must be recorded `posts` results and companies recorded results. The launch message and `agent.md` say so too |

- Material-Premise Gate: `Pass`. No promoted candidate.

### Scorecard (round 6, full)

| Priority | Category | Score | Why | Weak / holding it down |
| --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.6 | Every spine follows SR-008/009 call order, including the new page read and the grouped `posts` call | — |
| 2 | Ownership / Encapsulation | 9.6 | One configuration reader, one secret resolver, two conditional status writers (grep) | — |
| 3 | API / Interface clarity | 9.5 | The manifest equals the parsed prototype declarations; closed enums; binding-scoped tools | — |
| 4 | Separation of concerns / placement | 9.5 | URL and domain helpers in `quote-matcher.ts`, as the design places them; companies split out; files under 220 | — |
| 5 | Data model tightness | 9.5 | One `001` with CHECKs for every closed value; `RecordedResult` carries the scope for the source rule | The design table omits `website` (docs, C-14) |
| 6 | Naming / readability | 9.5 | Vocabulary matches `DESIGN.md`; each rule's reason is commented | — |
| 7 | API/E2E Readiness | 9.5 | 181 unit tests cover every rule, its order and the AC-003 outcomes; the handoff's not-proven list is honest | The rendered page and live runs are not yet checked (API/E2E's work) |
| 8 | Runtime Correctness | 9.5 | Rules, outcome mapping and the conditional writes are correct against the contracts; partial `posts` answers behave as AR-014 says | — |
| 9 | No legacy retention | 9.6 | Removal Plan grep clean outside API/E2E's scripts | — |
| 10 | Cleanup completeness | 9.4 | Runtime mode fully removed | Two unreachable fallbacks (C-12, nit) |

- Simple average 9.52. Every category ≥ 9.4, so the bar is met.

### Result and routing (round 6)

- Decision: `Pass`. No findings.
- Recipient: `/api_e2e_engineer`. Its round:
  - update the e2e and live scripts to SR-008/009 (Removal Plan);
  - rebuild from `bd9f1b7`;
  - check the rendered page: the start button off without a key, the kind pill and the key-state lines;
  - run the Tavily paths with a test key assigned for testing (never an owner key);
  - run the native-runtime search;
  - API-24 still waits for P-2.
- Informational note to `/implementation_engineer`, with the optional C-12 nit.
- For the Solution Designer, sent through API/E2E's flow or at the next design touch: add `website` to the design's `searches` table (C-14).


## Round 5 — Targeted Delta Review of the resume round IR-005 (CRR-005)

- Review Entry Point: `Implementation Review`; Review Round `5`; Current Code Review Revision ID `CRR-005`
- Trigger: `/implementation_engineer`, IR-005: the resume after P-1 (`autobyteus-54`), with SR-004 and SR-006 unchanged
- Documents:
  - `752e9b6530` (implementation);
  - `c6471fa0e6` (the Solution Designer's resume note; the git hold is lifted with commits made `--only`).
- Review Scope: `Targeted Delta Review`.
  - Application `f49c9bc..d84d105`: one display string and its gated UI assertion.
  - AutoByteus branch: the base merge `1e70dac1ff`.
  - No spine, interface or data shape changed.

### Application delta

- `src/frontend/results-renderer.ts:66` now shows "No matching public posts found". This is AC-014's approved wording, and design row 22 now says the same.
- `tests/e2e/lead-radar.ui.e2e.test.ts:275` asserts the same text.
- `git grep` finds no other copy of the old string in the application.
- The unit suites never asserted this text, so IMP-16 (clean clone at `d84d105`: 131 passed, 19 gated skipped, build, validate, package, gate on 90 files) is the right check. I did not rerun it.
- The gated UI case is for API/E2E (API-35) on a real node.

### Base merge (`reusing-test-results.md`, "After a merge")

- I confirmed `git diff --stat 1fd5d41883 1e70dac1ff -- . ':!tickets'` is empty: the branch equals `origin/personal` outside `tickets/`.
- The four places the two sides meet:
  1. Whole-tree checks: IMP-15 (fresh clone, `pnpm install --frozen-lockfile --offline`) passes on the merge.
  2. Files resolved by hand: none (a clean merge).
  3. This ticket's tests whose code the base changed: the application is a separate repository that imports no platform code, so its unit results stand. Its real-node suites run against the server, which P-1 changed (`application-agent-tool.ts`, `agent-tool-search.ts`, `tool-phase.ts`). API/E2E reruns them on a node built from `1e70dac1ff`, as planned.
  4. Incoming tests that exercise this ticket's code: none. The AutoByteus branch carries no Lead Radar code.
- The plan recorded in the handoff's Checks Run matches this.

### Result (round 5)

- Decision: `Pass`. No new finding.
- Scores are unchanged from round 4: every category ≥ 9.5, simple average 9.53.
- Recipient: `/api_e2e_engineer`. Its next steps:
  - rebuild the release from `d84d105`, and the node from `1e70dac1ff`;
  - rerun API-24 (expected to fail until P-2, `autobyteus-55`), API-27, API-35, and the full native-runtime search (DEC-018 revised);
  - rerun API-31/32 on the CR-004 fix if they have not run since.
- Informational note to `/implementation_engineer`.


## Round 4 — Targeted Delta Review of the CR-004 Local Fix (CRR-004)

- Review Entry Point: `Implementation Review` (return after a failure-origin Local Fix); Review Round `4`; Current Code Review Revision ID `CRR-004`
- Trigger: `/implementation_engineer`, IR-004, `implementation-revision-record.md` and handoff; the AutoByteus documents commit is `dc3117979e`
- Review Scope: `Targeted Delta Review`.
  - The delta `73875c9..73d78aa` touches `app-database.ts` (the CR-004 file) and adds one new test.
  - No spine, shared interface or data shape changed. Every caller keeps the same signature.
  - `f49c9bc` adds the `DESIGN.md` rule the Solution Designer owns; I checked its text against the code.

### CR-004 verification

- **The fix:**
  - `withAppDatabase` opens every connection with `{ timeout: BUSY_TIMEOUT_MS }`, a named constant of 5000 whose comment gives the reason.
  - `git grep DatabaseSync src` shows it is the only opener in `src`. The migration runner and every repository receive their connection from it.
  - The lifecycle's single-statement `UPDATE`s run on the same connections, so they wait too.
- **`BEGIN IMMEDIATE`:**
  - All five `withTransaction` callers write: `company-result-service:24`, `search-result-service:43/61/114`, `tavily-search-service:80`. Taking the write lock first costs nothing.
  - The new test does not exercise it. This is not a gap: the node only reads, so the read-then-upgrade race needs a second writer, which no supported path produces. It is a one-word, correct hardening, not new machinery.
- **The test** (`tests/busy-database.test.ts`):
  - It enters through the real service calls: `submitProfile` (the tool write) and `reportAgentFailure` (the lifecycle failure write).
  - The holder is a separate process, as the node's is. This is needed because SQLite's busy wait blocks the calling thread.
  - The first case asserts a measured wait of at least half the hold time, which shows real contention. Both cases assert the stored result.
  - If the holder cannot start, the test fails by timeout, with its stderr shown; it never passes silently.
- **Checks I ran:**
  - the new test 3 times in a row: 2/2 each time;
  - an independent mutation, removing the timeout: both cases fail with `database is locked`; the file was then restored and the tree is clean.
- **Not rerun:** IMP-13 (clean clone: 131 passed, 19 gated suites skipped, build, validate, package, gate on 90 files). Its code is exactly this delta.
- **`DESIGN.md` rule** ("A busy database waits"): matches the code (the timeout plus write-lock-first transactions).
- CR-004: **Resolved**.

### Scores (round 4)

- Category 8, Runtime Correctness: 9.0 → **9.5**. CR-004 is fixed, and the busy-database case now has a CI unit test.
- Category 7, API/E2E Readiness: stays 9.5. The new test runs in CI.
- Every category is ≥ 9.5, so the 9.4 bar is met. Simple average 9.53.

### Result and routing (round 4)

- Decision: `Pass`. Recipient: `/api_e2e_engineer`.
  - Rebuild from `73d78aa`, or from `f49c9bc`, which adds only `DESIGN.md`. The release SHA-256 is in IR-004.
  - Rerun API-31/32 and the rest of the next-round plan.
- Informational note to `/implementation_engineer`.
- F2 and F3 are unchanged by this round. They are with the Solution Designer as prerequisites P-1 and P-2 (`77fe6c1f48`).
- The proportional test-code review of the API/E2E tests (`73875c9` and later) follows after a successful API/E2E run.


## Round 3 — API/E2E Failure-Origin Review (CRR-003)

This round classifies the failures of API/E2E round 1 (API-REV-001). It does not repeat the source audit. The implementation review below (rounds 1–2, CRR-001/002) stays as recorded, except for the score rationale this round corrects (category 8).

### Review Round Meta (round 3)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-003`; Current Review Round: `3`; Review Scope: `N/A` (failure-origin round)
- Trigger: `/api_e2e_engineer`, API-REV-001, result Fail (2026-12-03)
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (Cases; Preliminary Classification)
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`; Relevant API/E2E Revision IDs: API-REV-001
- Failing Scenario IDs:
  - API-31, API-32 (F1);
  - API-27 (F2);
  - API-24 (F3, an observation raised as a finding).
- Exact Failing Commands / Execution Mode:
  - real-node suite: `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… AUTOBYTEUS_WEB_DIR=… npx vitest run tests/e2e --no-watch --no-file-parallelism` (application `7f07190`, tests at `73875c9`, server built from AutoByteus `642a5a9ffc`);
  - live native run: `node tests/e2e/live/live-run.mjs <release> http://127.0.0.1:18234 qwen/qwen3.6-35b-a3b cal.com 600`, and the same with `google/gemma-4-26b-a4b`;
  - login-less node probe: `probes/explore2.mjs`.
- Failure Evidence Paths (`evidence/api-e2e/`):
  - F1: `API-10-36-unfixed-final-vitest.log`, `API-31-32-unfixed-vitest.log`, `API-31-sqlite-lock-trace-unfixed.log`, `API-31-busy-timeout-mutant.diff`, `API-10-36-fixed-build-final-vitest.log`;
  - F2: `API-27-live-native-real-model.log`, `API-27-model-exchange-qwen.log`, `API-27-model-exchange-gemma.log`;
  - F3: `API-24-no-codex-login-quarantine.log`, `screenshots/API-24-*`.
- Testing guideline: the application's new `TESTING.md` (`73875c9`). The real-node suites are gated by `RUN_LEAD_RADAR_E2E=1` and skipped in CI.

### Failing scenarios still represent approved behavior

| Case | Approved Behavior | Supported Scenario Basis | Still Approved? |
| --- | --- | --- | --- |
| API-31, API-32 | AC-009 / QR-002: a search ends `done` or `failed`, never stuck `running`. AC-007, AC-008 | SCN-003: the agent writes through its tools while the page re-reads after each `search-changed` notification (`app.ts:162-169`). Every page query and every tool call passes the node's `ApplicationEngineLauncher.ensureReady`, which opens `app.sqlite` from the server process (`application-engine-launcher.ts:48-58` → `application-engine-storage-health.ts:13`). A second connection on the file is therefore part of normal use, not test-only setup. API-31 holds a reader for 400 ms, which confirms an established path | Yes (Supported Normal Scenario) |
| API-27 | REQ-002, REQ-008 / AC-008 a; DEC-009 (a supported path on the native runtime with an API-key model) | SCN-003 / SCN-007 on the native runtime: a user's own provider model runs the bundled agent | Yes (Supported Normal Scenario; DEC-009, README setup row) |
| API-24 | REQ-002 / AC-002; SCN-002 (choose runtime and model on the setup page); AC-010 and DEC-009 users (Claude, API-key) | A user without a Codex login imports Lead Radar and opens it to choose another runtime | Yes (Supported Normal Scenario; requirements "Desired outcome", README setup table) |

### F1 — API-31, API-32: an implementation defect (new finding CR-004)

- Origin: **Implementation defect**, and **an earlier review gap**.
- Evidence:
  - `src/backend/repositories/app-database.ts:4` opens every connection with `new DatabaseSync(appDatabasePath)`. That is node:sqlite's default busy timeout of 0, and it is the application's only opener (`grep DatabaseSync src`).
  - The application's `COMMIT` needs an exclusive lock. When the node's storage check holds a shared lock, the commit fails at once with `database is locked`. The trace shows this for `submitProfile` and for the lifecycle's `fail` `UPDATE`, both in the application worker.
  - The lifecycle's `failRunning` throws inside the monitor's `forward`, which logs the error and swallows it. The search therefore stays `running` (API-31) or ends `incomplete` because a tool write was lost (API-32).
  - The verified one-line change (`{ timeout: 5000 }`) makes all 19 cases pass (`API-10-36-fixed-build-final-vitest.log`).
- Why the platform is not the owner: the application opens and owns its own connections. The node's half, a storage check that does not wait and returns HTTP 500, is FU-005. The sample the helper was copied from has the same defect: FU-007, added by this review.
- Review gap: this was reasonably detectable in source review. In round 1 I judged the in-transaction status checks safe because the worker's SQLite calls are synchronous. That holds only inside the worker process. I did not check which other processes open `app.sqlite`, and `grep appDatabasePath autobyteus-server-ts/src` shows the storage check. Category 8's score rationale is corrected below.
- Required action (implementation, Local Fix):
  1. Give every application connection a busy timeout, e.g. `new DatabaseSync(appDatabasePath, { timeout: 5000 })` in `withAppDatabase`.
  2. Recommended, not required: start write transactions with `BEGIN IMMEDIATE` in `withTransaction`. Every transaction there reads, then writes, and a deferred transaction that must upgrade to a write lock gets `SQLITE_BUSY` without waiting when another connection already holds one.
  3. A durable check at the earliest stage that reproduces the failure (`project-documents.md`, "When a later stage catches a problem"). The real-node API-31/32 cases are gated and skipped in CI, so add a unit test in the application repository: hold a read transaction on a second connection to the test database, release it after ~200 ms, and expect a service write (e.g. `submitProfile` or `failRunning`) to succeed.
- Project-document rule: the convention "every connection to `app.sqlite` waits for a busy database: the node reads it on every backend call" belongs in the application's `DESIGN.md` Conventions. `DESIGN.md` is the Solution Designer's document, so I am sending the rule to it with F2/F3. API/E2E's `TESTING.md` should name the new unit test next to API-31/32.

### F2 — API-27: a platform defect that blocks an in-scope path (prerequisite)

- Origin: **a pre-existing platform defect unrelated to this change**, which keeps in-scope criteria from passing. Per `ticket-scope.md` this is a **prerequisite**, routed to the Solution Designer as a `Requirement Gap`.
- Evidence:
  - `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts`:
    - the `search_tools` description is built from the agent's tool names (l.44-50), so it lists the Lead Radar tools;
    - `search()` (l.79-83) resolves each searchable name through `defaultToolRegistry.getToolDefinition(name)` and drops names with no registry entry.
  - Application tools are per-run `BaseTool` instances (`autobyteus-server-ts/src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.ts`, `…-composer.ts`) and are never registered in `defaultToolRegistry`. So every query for them answers `No searchable tool matches … Searchable tools: search_web, read_url, search_memory`.
  - `call_tool` can still run them by name. qwen's final `report_search_failure` succeeded. But a model never sees their schemas, and a wrong shape returns no schema.
  - Effect: on the native runtime, no application's agent can discover its own tools.
- Why not the application: `agent.md` naming `call_tool` and argument shapes would be an application workaround for a framework blocker. The design rules that out explicitly. Its escalation trigger names this exact case: "a framework behavior that blocks a main journey is a prerequisite: its own Task first, not an app workaround. Examples: app tools not reaching a native-runtime run".
- Why not the design: the design assumed tools reach a native run (DEC-009's single-call probes listed the tools directly) and named the escalation if they did not. It did not decide the problem away.
- Affected criteria: AC-008 a with a real agent, and the DEC-009 native path (DEC-018 already accepts the Nebius run as unverified and forbids claiming native support).
- Required action (Solution Designer): treat it as a prerequisite framework Task, to be requested from the delegating agent, or decide with the user that the native path stays unverified for this release (extending DEC-018 to AC-008 a). No change to Lead Radar.

### F3 — API-24: a platform defect that blocks setup without a Codex login (prerequisite)

- Origin: **a pre-existing platform defect unrelated to this change**, which keeps in-scope criteria from passing: a **prerequisite**, routed to the Solution Designer as a `Requirement Gap`.
- Evidence:
  - `autobyteus-server-ts/src/application-platform/runtime/application-definition-runtime-readiness.ts:67-72` adds every launch-readiness issue of a slot that is not runnable as a "setup required" diagnostic. Here the bundled default's runtime has no login: "Codex App Server authentication is unavailable".
  - `application-platform-lifecycle.ts:111-117` then quarantines the application.
  - In quarantine the node answers 503 on the slot GET and PUT, the very routes that would fix the setup, as well as on `getSettings` and `startSearch`. Studio shows "Unable to load application setup", with Enter disabled.
  - The quarantine with a setup-required reason dates from `6950a24e1b` (autobyteus-296), long before this ticket. Any application with a bundled default behaves the same.
- Why not the application: REQ-002 requires a complete bundled default, and whichever runtime it names, a user without that runtime's login is locked out the same way.
- Why not the design: it relied on the platform's setup-first flow, which exists to fix exactly this state.
- Affected: AC-002 and SCN-002 for users without a Codex login, the Claude path (AC-010) and the API-key path (DEC-009).
- Required action (Solution Designer): a prerequisite framework Task, e.g. "a slot that is not runnable must leave the setup routes and page usable", requested from the delegating agent. Alternatively, a user decision on what the release says about users without Codex. No change to Lead Radar.

### Not failures

- I agree with the API/E2E engineer that these are not failures:
  - API-29: two key-leak mutants are masked by the node's `WorkerOutputRedactor`, a platform layer under the application's rule;
  - FU-005 and FU-006;
  - the AC-014 wording: the requirements quote "No matching public posts found", while the design (row 22) and the page say "No public posts found for this target.".
- The AC-014 wording drift between two upstream documents is for the Solution Designer to settle. It is not an implementation defect.

### Corrected score rationale (category 8)

- `Runtime Correctness And Behavioral Fidelity`: 9.5 → **9.0** (round 3). CR-004: under normal concurrent use, a search can stay `running` forever or lose a tool write (QR-002, AC-009). Round 2's score missed this.
- Restored by: CR-004 fixed with its unit check.

### Classification and routing (round 3)

| Failure | Classification | Owner | Recipient (`get_handoff_rules`) |
| --- | --- | --- | --- |
| F1 (API-31, API-32) | `Local Fix` (implementation defect; CR-004) | Implementation engineer | `/implementation_engineer` |
| F2 (API-27) | `Requirement Gap`, prerequisite (pre-existing platform defect blocking an in-scope criterion) | Solution Designer | `/solution_designer` |
| F3 (API-24) | `Requirement Gap`, prerequisite (pre-existing platform defect blocking an in-scope criterion) | Solution Designer | `/solution_designer` |

- Each owner is told about the other's part. After CR-004:
  - a targeted source review of the fix;
  - then API/E2E reruns API-31/32 and the rest of its next-round plan;
  - then the proportional test-code review of `73875c9` and later test changes.
- Follow-ups added: FU-007 (not urgent).


## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` SR-004 (Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (FW findings, as referenced by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004, SR-006)
- Design Spec Reviewed As Context: `design-spec.md` SR-006, read in full
- Supplemental Task Artifacts Reviewed As Context: `prototype/sr005/agent-tools.json`, `prototype/sr005/configuration-fields.json` (compared byte-for-byte with `application.json`: equal), `framework-evaluation.md`, `follow-ups.md` FU-001..FU-004, `evidence/implementation/`
- Relevant Solution Revision IDs: SR-004 (requirements), SR-006 (design)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004 Pass; the reviewer's copy is uncommitted in the worktree)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003 rework note, IMP-11, IMP-12)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review` (round 2); round 1 was a `Full Review`
- Review Scope Evidence (round >1): the delta is one commit, `221d909..7f07190`. It touches `scripts/check_secrets.sh`, `search-settings-service.ts`, `search-repository.ts` and two tests, which are exactly the files of CR-001..CR-003. No data-flow spine, shared interface or data shape changed. The three repository writers' return type changed to `void`, and no caller read it
- Trigger: implementation engineer's IR-003 handoff (2026-12-03)
- Prior Review Round Reviewed: round 1 (CRR-001, commit `85777f8114`)
- Latest Authoritative Round: 2
- Failure-origin fields: N/A

Code reviewed:
- Application repository `AutoByteus/autobyteus-lead-radar`, branch `codex/lead-radar-application` (local clone `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar`):
  - round 1: all of `09de317..221d909`;
  - round 2: `221d909..7f07190` (head `7f07190`, pushed).
- AutoByteus branch `codex/lead-radar-application` (`/home/autobyteus/workspace/.codex/worktrees/lead-radar-application`): head `495d4b1878`, which adds documents only; the diff against `origin/personal` is still `tickets/` only.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. A new repository, persisted store, a vault secret sent to an external service, an asynchronous run lifecycle, and a release artifact. No correction.

## Review Scope

- Changed implementation and behavior reviewed: the whole new application (backend services, repositories, tools, event handler, migration, page, agent instructions, manifest), its scripts (`package-release.mjs`, `check_secrets.sh`), CI workflow, README and `DESIGN.md`. I also reviewed the AutoByteus branch delta against `origin/personal`.
- Files / areas reviewed: every tracked file of the application repository except `package-lock.json`; on the AutoByteus branch, `git diff --name-status origin/personal HEAD` (only `tickets/` differs).
- Explicit exclusions: live behavior that needs a model run, Tavily, Claude, or GitHub Actions (left to API/E2E, as the handoff states). Framework source was read only to confirm the contracts the app relies on.

Checks reused, not rerun (head `221d909` unchanged since they ran): IMP-01 typecheck, IMP-02 121 tests, IMP-04 secret gate, IMP-05 clean-clone build/validate/package, IMP-10 frozen lockfile. I ran three things myself:
- a masked history scan of both repositories for key-like values;
- the secret gate against synthetic values in the real key formats (CR-001);
- the size audit.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes (REQ-001..REQ-015, AC-001..AC-017, QR-001..QR-004).
- Design-spec behavior map verified against the implementation: Yes, spine by spine (below).
- Design review report and round confirmed: ARCH-REV-004 Pass on SR-006.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None.
- Remaining material ambiguity: None.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `application.json` (manifest v5, slot `leadFinder`, 6 tools and 5 fields equal to `prototype/sr005/*.json`), `scripts/package-release.mjs` (tar of `dist/importable-package`, entries outside `applications/lead-radar/` or root files refused, `.sha256` written), `.github/workflows/check.yml`; the AutoByteus branch no longer holds `applications/lead-radar/**` (diff vs `origin/personal` is `tickets/` only) | — |
| BEH-002 | Confirmed | `search-settings-service.ts` is the only `configuration.read()` caller. `getSettings` returns tone, name, platforms, limit, `tavilyKey` and `searchMode`, never the key. The page re-reads on load, focus, `visibilitychange` and before start (`app.ts:54-57,109,171-174`) | — |
| BEH-003 | Confirmed | DS-001 `search-launch-service.ts:45-87` (target → `forNewSearch` → `requireRunnable` → `insertRunning` → `startAgent(launchRequestId=searchId)` → `findByLaunchRequestId` on throw → `watchSearchRun` → notify). DS-002 `search-result-service.ts`, `company-result-service.ts`. DS-008 `tavily-search-service.ts` → `tavily-client.ts`. DS-003 `search-lifecycle-service.ts`, `search-run-monitor.ts`, `on-run-ended.ts`. Tool input is schema-validated by the platform before the handlers' casts (`application-agent-tool-payload-validator.ts` `validateInput`, Ajv strict) | — |
| BEH-004 | Confirmed | `draft-decision-service.ts` → `draft-repository.ts`; `results-renderer.ts` draft actions; copy uses `editedText ?? text` | — |
| BEH-005 | Confirmed | Migration `001` (final schema); `recoverOnStart` fails every `running` search as `interrupted` and terminates `ATTACHED` bindings; `listSearches`/`getSearch` read the SQLite file | — |
| BEH-006 | Confirmed | `framework-evaluation.md`; `follow-ups.md` FU-001..FU-004 for the Solution Designer to send | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-003 | BEH-003, REQ-004/005/014/015 | User | User | Find leads | "Find leads" form | Normal | DS-001 → agent → DS-008 / DS-002 → `submit_drafts` → done → turn end → terminate | Results under the stored settings | Requirements, design walks 2–28 | Supported Normal Scenario | Use |
| SCN-007 | REQ-008, AC-008, AC-014 | System | Runtime / Tavily | Failure | Run events, stream, `search_tavily` outcomes | Normal | Failure-rules table, one conditional writer | Readable reason; no key | Design failure rules | Supported Normal Scenario | Use |
| SCN-006 | REQ-009, AC-007 | User | User | Reopen after restart | App start | Normal | `onStart` → DS-006 | Searches kept; interrupted ones failed | Design DS-006, MP-001 | Supported Normal Scenario | Use |
| C-REQ-003 | REQ-003, AC-003, QR-001 | Contract | Repository / CI / delivery | No owner key or other secret in repository or package | `scripts/check_secrets.sh` (CI step, release gate; AC-003 names it as the verification) | Normal | A commit or a built package passes through the gate on every push and before release | A key-like value fails the gate | `check.yml:23`; AC-003 "Verification Intent"; QR-001 | Supported Normal Scenario (governing contract) | Use |
| C-P7 | Principle 7 (no dead code in touched files) | Contract | — | Engineering contract | New source files | — | — | — | design-principles.md | Governing contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The secret gate's patterns miss the owner's two real key formats: a legacy-format Tavily key `tvly-<alnum>` (the pattern requires `tvly-dev-`/`tvly-prod-`), and a Nebius Token Factory token `v1.<…>.<…>` (the pattern requires the literal lower-case `nebius` before the value). | C-REQ-003 | A key reaches a tracked file or the package. Lead Radar is ported from the hack-day app, whose `.env` holds exactly these two keys. CI runs the gate on every push | The gate prints "No secret-like value" and exits 0, so CI and the release pass with a key inside. AC-003/QR-001 rely on this gate, and IMP-04's "No secret-like value in 76 files" overstates what it proves | Reproduced: temp clone with a synthetic 32-character legacy Tavily key and a synthetic `v1.`-prefixed 230-character token committed → `No secret-like value in 66 files.`, exit 0. The owner's real `.env` values match none of the patterns (tested by count only; no value printed) | Promote | This ticket | Local Fix: patterns for both real formats, plus a durable check that each format is caught (CR-001) |
| C-02 | `search-settings-service.ts:32`: `snapshot.secrets[TAVILY_KEY_FIELD] ?? "UNAVAILABLE"` and `TAVILY_KEY_STATES[…] ?? "unavailable"` | C-P7, Principle 13 (behavior by absence) | — | Unreachable branches. The server writes a state for every declared secret field (`application-configuration-service.ts:118-120`). The state type is the closed union `"SET" \| "NOT_SET" \| "UNAVAILABLE"` (contracts `application-configuration.d.ts:56`) | Code + contract | Promote | This ticket | Low: index a `Record<ApplicationConfigurationSecretState, TavilyKeyState>` directly; a missing entry (manifest lost the field) should fail loudly, not read as "unavailable" (CR-002) |
| C-03 | `search-repository.ts` `setProfile`, `markLeadsSubmitted` and `complete` return `boolean`. No caller reads it (`search-result-service.ts:48,98,152`). The repository's doc says callers "notify only on a change" | C-P7 | — | Dead outputs plus a doc that misdescribes three of four writers. `submitDrafts` notifies on `outcome.accepted`, not on `complete`'s result. Correct today only because the service checks status in the same synchronous transaction | Code | Promote | This ticket | Low: drop the unused returns and say so in the doc, or use them (CR-003) |
| C-04 | Subscription leak if a stream signal arrives before `subscribeEventStream` resolves (the entry is unwatched while `subscription` is still null) | SCN-003 | — | Needs a turn end or error delivered inside the subscribe call. The leaked subscription closes when the run ends anyway | Code | Reject | — | Artificial timing, and harmless: the run's end closes the stream |
| C-05 | Our own `terminate` may make `onClosed` arrive before `unwatch`, so `endRun` runs twice | SCN-003 | — | `failRunning` is a no-op on a terminal search. A second terminate error, if any, is caught and logged by `forward` | Code | Reject | — | No state change; no user-visible effect |
| C-06 | A stream `onError` marked `recoverable` (e.g. `BACKPRESSURE_LIMIT`) fails the search | SCN-007 | — | — | Design WIP decision 6 ("A stream `onError` is terminal") accepted by ARCH-REV-002/004 | Reject | — | A prior ruling holds; no new evidence |
| C-07 | Lifecycle imports `unwatchSearchRun` directly. The design text says lifecycle reaches `unwatch` "only through the callback the monitor passes in" | Principle 9/16 | — | No import cycle: the monitor imports no service and takes its receiver as a parameter. `stop()` needs `unwatch` outside any stream callback | Code | Reject | — | Wording drift only. The problem the rule exists to prevent (a cycle) is absent, and the Principle-16 conditions of the accepted deviation hold |
| C-08 | `queriesRun` items have no `\S` pattern, so `[""]` passes the guard | AC-014 | — | A model would have to send a blank query string to dodge the guard | Schema | Reject | — | Contrived; the guard targets an agent that skipped searching (probe run 2), which sends `[]` |
| C-09 | `submit_drafts` checks unknown, score and duplicate per draft, not rule by rule as the design lists them | Design decision 2 | — | Only the first refusal text differs when one call breaks two rules; both are actionable | Code | Reject | — | No behavioral consequence |
| C-10 | `package-release.mjs:8` uses `new URL("..", import.meta.url).pathname`, which is percent-encoded for paths with spaces | DS-007 | — | The release runs in CI and in delivery's clean clone, neither in such a path | Code | Reject | — | Not an established scenario; suggestion only: `fileURLToPath` |
| C-11 | `check_secrets.sh` treats a `grep` error (exit 2, e.g. a deleted but tracked file) as "no match" | C-REQ-003 | — | CI runs on a clean checkout, where every tracked file exists | Code | Reject | — | Not reachable in the gate's real runs |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved | Pass | Handoff "Task Design Health Assessment"; owners as the design names them | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | `application.json` `agentTools` and `configurationFields` equal `prototype/sr005/*.json` (diff empty) | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-001..DS-008 traced in code in call order (Behavior table). The launch-failure rule, the stream and run-event return spines and DS-006 match the design | — |
| Ownership boundary preservation and clarity | Pass | `configuration.read` has one caller (settings service) and `resolveSecret` one (Tavily service). Status writers are `complete` and `fail`, each `… WHERE status = 'running'`. Handlers, the event handler and `index.ts` import no repository | — |
| Off-spine concern clarity | Pass | `quote-matcher.ts` (pure; a faithful port of hack-day `src/quote.js`), `tavily-client.ts` (the I/O boundary, `fetch` passed in), `platforms.ts`, `app-database.ts` | — |
| Existing capability/subsystem reuse | Pass | `context.configuration` and the vault, `requireRunnable`, `buildEffectiveAgentRunLaunch`, devkit `pack`/`validate`; no app-made settings store | — |
| Reusable owned structures | Pass | One platform list (`platforms.ts`) read by the settings service, the Tavily service, the launch message and the renderer, with a manifest test. The page uses the backend's types (`view-model.ts`) | — |
| Shared-structure / data-model tightness | Pass | One `quote_check` value, a stored `search_mode`, settings columns per search. `SettingsSummary` and `SearchDetail.settings` are distinct subjects (a new search vs this search) | — |
| Repeated coordination ownership | Pass | Settings interpretation in one owner. Terminal-state rules in `failRunning` / `failureForSignal` | — |
| Empty indirection check | Pass | Tool handlers parse and map to a tool result (transport entry). `tool-result.ts` translates `ToolOutcome` to the framework shape. `tavily-client` is a real I/O boundary | — |
| Separation of concerns and file responsibility | Pass | Companies split out of results; result cards split out of the page renderer | — |
| Ownership-driven dependency check | Pass | index → services → repositories → app-database. Launch → settings, lifecycle, monitor. Tavily → client, repository, lifecycle. No cycle (C-07) | — |
| Visible dependencies (Principle 16) | Pass — deviation recorded, reason holds | Module-level `watches` map (design "Deliberate deviations", ARCH-REV-002). Only `watchSearchRun` fills it. An absent entry is a normal no-op. No cycle. Everything else is created per call from the handler context. `createTavilySearchService(context, client = createTavilyClient())` defaults to the real client: production passes none and tests pass a fake, the design's stated shape | — |
| Authoritative Boundary Rule | Pass | No caller uses both a service and its repository | — |
| File placement | Pass | Devkit canonical layout; folders per concern | — |
| Flat-vs-over-split layout | Pass | — | — |
| Interface / query / command boundary clarity | Pass | Queries and commands per subject; tools resolve the search by `caller.bindingId`; `scope` is a closed enum | — |
| Naming and vocabulary (Principle 15) | Pass | `DESIGN.md` Terminology used consistently: search mode, quote check, failure kind, platform as a site to search | — |
| No unjustified duplication | Pass | Minor: `SEARCH_CHANGED_TOPIC` is repeated as a literal in `app.ts:5` (the page could import the backend constant, as it already imports `PLATFORMS`). Not a finding | — |
| Patch-on-patch complexity control | Pass | Clean port plus additions; no layered fixes | — |
| Dead code removed in the touched files (Principle 7) | Pass | Round 2: CR-002 fixed. The map is typed over `ApplicationConfigurationSecretState` and indexed directly; a missing state throws, with a new test. CR-003 fixed: the three writers return `void`, and the doc names `fail` as the only writer that reports a change | — |
| Test scenarios and assertions are clear and requirement-aligned | Pass | 121 tests named by rule and AC. Mutation evidence IMP-03. The AC-003 test injects the key into Tavily error bodies and network errors and asserts it in no output, notification, row or log | — |
| Test fixtures/helpers reusable and coherent | Pass | `tests/support/fake-app-context.ts`, `sample-results.ts` | — |
| No stale, duplicated, or compatibility-only tests | Pass | — | — |
| API/E2E readiness | Pass | Round 2: CR-001 fixed and verified independently (see Findings). IMP-11: a clean clone at `7f07190` passes typecheck, 129 tests, build, validate, packaging and the gate on 77 files | — |

## Source File Size And Structure Audit

All files are new (base: none). Effective non-empty lines; no file is over 220 effective lines.

| Source File | Before | After (eff / raw) | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `src/frontend/lead-radar-renderer.ts` | — | 212 / 229 | Pass | Under 220 effective (229 raw): one renderer for settings line, history, progress, failure and the detail frame | Pass | Pass | OK | — |
| `src/backend/repositories/search-repository.ts` | — | 179 / 190 | Pass | Pass | Pass | Pass | OK | — |
| `src/frontend/app.ts` | — | 170 / 190 | Pass | Pass | Pass | Pass | OK | — |
| `src/frontend/results-renderer.ts` | — | 168 / 178 | Pass | Pass | Pass | Pass | OK | — |
| `src/backend/services/search-result-service.ts` | — | 163 / 169 | Pass | Pass | Pass | Pass | OK | — |
| Every other source file | — | ≤ 148 | Pass | Pass | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention | Pass | WIP removed from the AutoByteus branch; no `LICENSE`, `frontend-src`, `tsconfig.backend.json`; `"license": "UNLICENSED"` |
| Dead code removed in the touched files (Principle 7) | Pass | Round 2: CR-002 and CR-003 resolved |
| Approved persisted-data transition decision followed | Pass | `Not Affected`: one migration `001` with the final schema |
| No version-specific dual reads/writes or old-shape fallback | Pass | — |
| Transition mechanics match the reviewed design | Pass | N/A beyond `001` |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `src/backend/services/search-settings-service.ts:15-19,32`: `?? "UNAVAILABLE"` and `?? "unavailable"` | LegacyBranch (unreachable fallback) | The server sets a state for every declared secret (`application-configuration-service.ts:118-120`); the state type is closed | An unreachable branch, and behavior decided by absence: a lost field would read as "unavailable" instead of failing | Type the map over `ApplicationConfigurationSecretState` and index it; throw when the field's state is missing. **Resolved in round 2** |
| `src/backend/repositories/search-repository.ts:140-178`: return values of `setProfile`, `markLeadsSubmitted`, `complete`; the doc at l.69-72 | DeadCode | No caller reads them (`search-result-service.ts:48,98,152`) | Dead outputs, and the doc misdescribes how notification is decided | Return `void` and correct the doc (or use the result where the doc says). **Resolved in round 2** |

## Docs-Impact Verdict

- Docs impact: `Yes` (small)
- Why: if CR-001 changes the gate, the README's Develop section and `DESIGN.md` need no change. API/E2E's future `TESTING.md` should name the gate's own check.
- Files or areas likely affected: none required by this round beyond the fix itself.

## Additional Material Premise Validation

None. The candidates above carry their own scenario basis; no architecture-review premise is reclassified.

## Review Scorecard (Mandatory)

- Overall score: 9.53 / 10 (simple average; not the decision rule). Round 1: 9.38.
- Pass bar applied: every category ≥ 9.4 (the user's standing rule, 2026-11-22). Met in every category.
- Round 2 rescored categories 7, 8 and 10. The other categories carry round 1's evidence; the delta did not touch what they judge.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | Every spine implemented in the design's call order, including the launch-failure rule and both return spines | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | Single owners hold, shown by grep (one configuration reader, one secret resolver, two conditional status writers) | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | Subject-owned queries, commands and tools; binding-scoped tools; closed enums | — | — |
| 4 | Separation of Concerns and File Placement | 9.5 | Canonical layout, files split by real concern, all under 220 effective lines | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.5 | One platform list; stored quote check and mode; the page uses backend types | The `search-changed` literal is repeated on the page (not a finding) | Optional: import the constant |
| 6 | Naming Quality and Local Readability | 9.5 | `DESIGN.md` vocabulary held throughout; readable comments | — | — |
| 7 | API/E2E Readiness | 9.5 | 129 unit tests, mutation-checked (IMP-03, IMP-12). The secret gate now catches the real key formats and has its own test that runs in CI. The handoff's "not run" list is honest | The live checks remain, which is API/E2E's work | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 (round 4; round 3: 9.0) | Runtime rules are correct against the contracts. REQ-003's gate now fails on the owner's actual keys (verified on the real `.env`, file names printed only) | Round 3: CR-004 (no busy timeout). Resolved in round 4, with a CI unit test | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Clean move; WIP removed; no compatibility paths | — | — |
| 10 | Cleanup Completeness | 9.5 | Removal plan done; CR-002 and CR-003 removed; no `dist/` committed | — | — |

## Findings

### CR-004 — Application SQLite connections do not wait for a busy database (Medium, Local Fix, implementation) — **Resolved (round 4)**

- Source: API/E2E F1 (API-31, API-32). Full origin analysis is in "Round 3 → F1" above.
- Location: `src/backend/repositories/app-database.ts:4` (`withAppDatabase`), plus `withTransaction` for the optional hardening.
- Problem: `new DatabaseSync(appDatabasePath)` waits 0 ms for a lock. The node opens `app.sqlite` from the server process on every backend call (`ensureReady` → `applicationEngineStorageNeedsRepair`). So in normal use a `COMMIT`, or a lifecycle `UPDATE … WHERE status='running'`, fails with `database is locked`. The search stays `running` or ends `incomplete`.
- Required action:
  1. Set `{ timeout: 5000 }` (or similar) on every connection.
  2. Optional: `BEGIN IMMEDIATE` for write transactions.
  3. A unit test in the application repository: a held read on a second connection, then a service write that succeeds.
- Round 4: fixed at `73d78aa`. The connections have `{ timeout: 5000 }` and transactions start with `BEGIN IMMEDIATE`. `tests/busy-database.test.ts` holds a reader in another process. I mutated the fix away myself, and both cases then fail.
- Review gap: missed in rounds 1–2. I did not check the other processes that open `app.sqlite`.

### CR-001 — The secret gate misses the real Tavily and Nebius key formats (Medium, Local Fix, implementation) — **Resolved (round 2)**

- Round 2 verification, at `7f07190`:
  - Patterns: `tvly-[A-Za-z0-9_-]{20,}`; `v1\.<20+>\.<20+>`; a `nebius…[=:]` assignment with an optional quote. All run case-insensitive (`grep -liE`).
  - With file arguments the gate scans only those files. Without arguments it scans tracked files and the package, as before.
  - Independently re-run by me:
    - against the owner's real `.env` the gate exits 1 on all three patterns, naming only the file;
    - my round-1 reproduction (synthetic legacy Tavily key and `v1.` token committed in a temp clone) exits 1;
    - the clean tree exits 0.
  - `tests/secret-gate.test.ts` builds a sample of each format at run time (the file holds none), expects exit 1 with the file named and no value printed, and expects exit 0 for the tests' synthetic key and `v1.2.3` text. It runs in CI through `npm test`.
  - IMP-12 shows that weakening the patterns fails two tests.


- Protects: REQ-003 ("bundles no owner key … exported packages"), AC-003 (verification: `scripts/check_secrets.sh` + E2E byte search), QR-001.
- Candidate: C-01.
- Problem:
  - `scripts/check_secrets.sh` looks for `tvly-(dev|prod)-…` and `nebius…[=:] <value>`. The owner's Tavily key is in the legacy `tvly-<alnum>` format, and the owner's Nebius Token Factory key is a `v1.<…>.<…>` token in `NEBIUS_API_KEY=` (upper-case name). Neither matches any pattern.
  - Lead Radar was ported from the hack-day app, whose `.env` holds exactly these keys. A key copied into a tracked file or the package would pass CI (`check.yml` last step) and the release.
  - IMP-04's pass therefore does not show what AC-003 relies on it to show.
- Evidence: in a temp clone, a synthetic 32-character legacy Tavily key and a synthetic 230-character `v1.` token were committed in `src/backend/leak-probe.ts`; `scripts/check_secrets.sh` printed `No secret-like value in 66 files.` and exited 0. A masked count against the owner's `.env` gives 0 matches for every pattern. No value was printed or stored.
- Current repository and history: clean. A masked scan of both repositories' full history with broader patterns found only the tests' synthetic `tvly-synthetic-key-000` and the word "task-proposal".
- Required action:
  - Patterns that catch both real formats, for example `tvly-[A-Za-z0-9_-]{20,}` (legacy and `dev`/`prod` forms) and `v1\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}` (or a case-insensitive `NEBIUS[A-Z_]*=` assignment).
  - A durable check that runs the gate on synthetic samples of each format and expects a failure, so a future pattern edit cannot silently weaken it.
  - Keep the tests' synthetic key from tripping the new pattern. `tvly-synthetic-key-000` has 17 characters after `tvly-`, under `{20,}`. If you rename it, update the AC-003 test's `not.toContain("tvly")` assertion to match.

### CR-002 — Unreachable fallbacks for the Tavily key state (Low, Local Fix, implementation) — **Resolved (round 2)**

- Round 2: `TAVILY_KEY_STATES: Record<ApplicationConfigurationSecretState, TavilyKeyState>` (the type is exported by the backend SDK), indexed directly. A missing state throws `The configuration snapshot has no state for tavilyApiKey.`, and a new test in `search-settings.test.ts` covers it.


- Candidate: C-02. Contract: Principle 7 (no dead code in touched files), Principle 13 (no behavior decided by absence).
- Location: `src/backend/services/search-settings-service.ts:15-19,32`.
- Problem: `?? "UNAVAILABLE"` and `?? "unavailable"` handle a missing or unknown secret state. That cannot happen: the server reports a state for every declared secret field, and the type is closed. If it ever did happen (the manifest lost `tavilyApiKey`), the app would quietly say "Tavily key unreadable" instead of failing loudly.
- Required action: `const TAVILY_KEY_STATES: Record<ApplicationConfigurationSecretState, TavilyKeyState>` and index it directly. If the field's state is absent, throw.

### CR-003 — Unread return values and a misleading doc in the search repository (Low, Local Fix, implementation) — **Resolved (round 2)**

- Round 2: `setProfile`, `markLeadsSubmitted` and `complete` return `void`. The conditional `WHERE` clauses are kept. The doc now says only `fail` reports a change.


- Candidate: C-03. Contract: Principle 7.
- Location: `src/backend/repositories/search-repository.ts:69-72` (doc), `140-178` (`setProfile`, `markLeadsSubmitted`, `complete`).
- Problem: the three writers return `changes > 0`, but no caller reads the value. The doc says callers notify only on a change. That is true of `fail` alone: `submitDrafts` notifies on `outcome.accepted`.
- Required action: return `void` from the three and say in the doc that only `fail` reports a change. Alternatively, use the results. Keep the conditional `WHERE` clauses.

## Follow-ups

- Round 3 added FU-007: the Brief Studio sample's `app-database.ts` has the same connection without a busy timeout. Not urgent; it goes with FU-005.
- Earlier rounds added none. FU-001..FU-004 (framework Tasks) were checked: each concerns platform code or documentation outside the Scope Guardrail, and deferring them does not weaken the delivered app.

## Classification

- Round 1: `Local Fix` (implementation-owned): CR-001, CR-002, CR-003.
- Round 2: all resolved. No open classification.
- Round 3:
  - F1 / CR-004 is a `Local Fix` (implementation-owned).
  - F2 and F3 are each a `Requirement Gap`, a prerequisite: a pre-existing platform defect blocking an in-scope criterion. They go to the Solution Designer.
- Round 4: CR-004 is resolved. No open classification for implementation. F2 and F3 stay with the Solution Designer as P-1 and P-2.

## Recommended Recipient

- Round 10 (Pass): `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.
- Round 8 (Pass): `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.
- Round 6 (Pass): `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.
- Round 5 (Pass): `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.
- Round 4 (Pass, superseded by the resume round): `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.
- Round 3 (Fail): `/implementation_engineer` (F1 / CR-004); `/solution_designer` (F2, F3).
- Round 2 (Pass): `/api_e2e_engineer` (rule: "implementation review passes and the cumulative package is ready for API, end-to-end, and executable coverage work"). Then an informational note to `/implementation_engineer`.

## Residual Risks

These are unchanged from the handoff and are API/E2E's to run, not review findings:
- a full live run on Codex;
- Tavily end to end with `resolveSecret` inside a real tool handler;
- Claude (AC-010);
- restart and stop live;
- a long run for the monitor's callbacks after `startSearch` returns;
- the GitHub Actions workflow;
- the Studio setup page;
- a Nebius model on the native runtime.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 10, Targeted Delta Review of the IR-007 search-box delta; CRR-010)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: average 9.52; every category ≥ 9.4 (bar 9.4); unchanged from round 6.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - Application head `b573e86`.
  - API/E2E re-shoots the narrow widths, measuring the input's height.
  - The test-code review of record is in `api-e2e-test-review-report.md` (CRR-007 Pass; CRR-009 Not Applicable).
