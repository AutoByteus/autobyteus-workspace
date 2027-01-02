# Validation — App Builder 1083

API-REV-001, Large / High, after CRR-003, no merge. See api-e2e-coverage-investigation.md,
api-e2e-test-progress.md. Mac arm64 Node 22.23.1 pnpm 10.28.2, cef1d331be.
## Cases
| ID | Scope | Result | Evidence |
|---|---|---|---|
| R | IR-004 Checks Run, same commands & reuse; later changes docs only | Pass in scope | IMP-01..16 files: 96 server, 607 Nuxt initial, corrected schema, updated rows, menu and guards. FU-004 independently red on base. |
| API-01 | Built server, both records in both history reads after restart and corruption isolation, app backend | Pass | evidence/API-01-server.txt: 5+47 passed including previously red fixtures. |
| API-02 | Actual CSS, Task answers and scripted run-tree snapshots/removals + Enter | Pass | evidence/API-02-motion.txt: 37 actions, negative control fails as expected. Not whole-window proof. |
| API-03 | application-listing | Pass | evidence/API-03-listing2.txt: 14 cases: ready opens directly, Settings alone for readers, update, replace, saved data and Chinese. |
| API-03c | application-configuration | Pass | evidence/API-03c-config2.txt: Open disabled, save, reload, settings panel, replace and redaction. |
| API-03e | application-required-extensions | Pass | evidence/API-03e-ext.txt: Required extensions, status and return via Settings; EN and zh-CN. |
| API-03a | agent-builder | Pass | evidence/API-03a-agent.txt: Agent Builder launch, keep choices, ordinary conversations and deletion. |
| API-03b1 | application-name-language | Pass | evidence/API-03b1-names.txt: Localized names and ready app opened from its card across two windows. |
| API-03b2 | application-full-mode | Pass | evidence/API-03b2-full.txt: Running applications, Chinese Settings menu and full mode. |
| API-04g | catalog + module cycles, server test types, demo operation coverage | Pass | evidence/API-04g-gates.txt: no growth beyond 711 baseline; same 6 notices and IR-004 dispositions; demo 10 passed. |
| API-04o | Other gates, incremental to IMP-07/08 | Pass | evidence/API-04o-global.txt: 4 core, 3 server, 116 script checks. |

## Post-repository confidence (before live work, packaging deferred by DEC-017)
| Category | % | Proof and remaining question |
|---|---:|---|
| Requirements | 68 | Contract, history, rendering and card probes; open production journeys 05/06. |
| Directness | 73 | Real server + Chrome, builder fixture not whole shell. |
| Integration | 66 | SDK workers proven; own app, actual team and files still needed. |
| Environment | 75 | Isolated local node, fresh install; desktop and device shell not shown. |
| Failure/recovery | 76 | Corruption, replacement refusal; need live stop and broken version. |
| UI | 72 | Two languages, actual frames; need full menu, links and phone. |
| Durable | 92 | Both records and motion now guarded; no automated full App Builder journey. |

Mean 74.6%. **Required**: 05/06 as in investigation and DEC-017, then desktop walk
and mobile/demo. Private disposable HOME and CODEX_HOME, Node 22.23.1, Chrome 159,
development renderer and built dist/app.js with own data and ports. No secrets in
artifacts. Collect DOM, timing and state; stop own processes and remove owned files.
## Broader cases
| ID | Scope | Result | Evidence |
|---|---|---|---|
| API-05F | Click after bad reload on real node; repeated, with prior valid open | Fail | evidence/API-05-refusal.txt, API-05-bad-open.png. AC-015: no refusal reason, page incorrectly says app not found. |
| API-05M | Compare old versus fresh owner menu for same terminal install | Fail | evidence/API-05-refusal.txt and API-05-menu-*.png. Owner actions and source unavailable until refresh. |
| API-06 | File handoff, working team, raised hand, narrow drawer, Back, stop/delete and finished part | Pass | evidence/API-06-team.txt and API-06-*.png. Real node and UI; scripted CLI and two explicit faults. |
| API-05 | Browser and CLI, live App Builder and New chat | Fail | evidence/API-05-live.txt, API-05-{twins,real-link,en870,zh1100}.png, API-05-refusal.txt. Only west changed. New chat opened east. Fails via 05F and 05M. |
| API-04d | Desktop package and walk | Next Round | evidence/API-04d-prep.txt: frozen install only. DEC-017 recheck on corrected source. |
| API-04m | Production demo build and paired phone | Next Round | API-05-live.txt step 6 and DEC-017. Connect only; API-04g not proof of the build. |

## Round and scope
First round, API-REV-001 in api-e2e-revision-record.md. Base 6db0e7a26c.
Reviewed Large / High, IR-004 → CRR-003. Successful output would require
proportional test-code review. **Not applicable now: failure-origin review first.**
Evidence folder from worktree root: tickets/in-progress/autobyteus-1083-app-builder-page/evidence/
(worktree absolute path in handoff; avoid local user names in the public report).
2027-01-02. R uses the commands, environments and evidence in implementation-handoff.md
Checks Run; only final, non-superseded results reused. API-01 through 03, 05 and
06 use source 7584353503 at cef1d331be plus test changes now at 975cb3ad53.
API-04 uses the same source; fresh desktop checkout at 975cb3ad53. Commands
and journey steps in the named case files; screenshots use their case's environment.
Numbers within probe results can refer to their original tickets. Below, plain
numbers refer to this ticket, e.g. 05F = API-05F, R07 = IMP-07 reused via R.

## Acceptance-Criteria Proof

| AC | Critical | Cases | Result | Observation / gap |
|---|---|---|---|---|
| AC-001 | Yes | 05, R06/08, 04m | Not Proven | Menu order on desktop web. No paired phone surface yet to verify absence. |
| AC-002 | Yes | 05 | Proven | Missing vs old package, existing chat field replaced, reinstated with current package. |
| AC-003 | Yes | 01, 05, 06 | Proven | Titles and history before/after process restart, marks in both reads. |
| AC-004 | Yes | 05, 06, R02 | Proven | Two destination traces vs rendered text, new and existing. |
| AC-005 | Yes | 05 | Proven | Two Reading Rooms. Real instruction added only to west. |
| AC-006 | Yes | 05, R01/07 | Proven | Nine sorted, eight without search, nested/unmatched excluded. File/list null projectFolder in unavailable service tests; exact-match store in R02. |
| AC-007 | Yes | 05, 06, R02 | Not Proven | New, Building, Stopped, unread and refused directly seen. Ready after DONE covered by builtAppState, not observed live on a Project app. |
| AC-008 | Yes | 05, 05F | Proven | Agent's own Open and duplicate-id fallback; inline, button and removal with scripted text. Broken target is 015. |
| AC-009 | Yes | 05, R02, 04m | Not Proven | New chat works. Opening.spec phone route only. Needs paired UI on corrected source. |
| AC-010 | Yes | 06, R02 | Proven | Failed Task read leaves both files; retry sends both into original chat and preserves draft. |
| AC-011 | Yes | 06, R02 | Proven | Deleted sender replaced; builtAppState excludes other sender, AppBuilderSend starts when destination null. Non-builder variant at unit level. |
| AC-012 | Yes | 06 | Proven | Two observed deletes with working teams; stop refused then retry; app and TODO still there. |
| AC-013 | Yes | 06, R10/14 | Proven | Real team rows and stop, hand, Messages and running status. |
| AC-014 | Yes | 05, 05M | Not Proven | Fail: content followed within budget but not the complete owner's card even after 7 s. |
| AC-015 | Yes | 03/03c/03e, 05F, 06 | Not Proven | Fail: refusal reason missing after broken install, despite working happy path. |
| AC-016 | Yes | 03/03b2, 05, 05M | Not Proven | Fail: bottom placement and reader menu OK; owner loses actions until refresh. |
| AC-017 | Yes | 03/03c/03e/03b1/03b2, R06/08 | Proven | English and Chinese actions; saved data kept across updates. |
| AC-018 | Yes | 01, 03a, 05, R06 | Proven | Earlier records, draft/panel independence each way, choices and deletion. |
| AC-019 | Yes | 06, R14/15 | Proven | 12 Back paths including Projects; own scroll retained. R15 also checks first row below. |
| AC-020 | Yes | 05, R04/12 | Proven | Both languages at three requested sizes in browser. Shell walk still required. |
| AC-021 | Yes | 02, 06, R11 | Proven | REM-01..09, both builders, frame stability and 200 ms fade including real DONE beside folded team. |
| AC-022 | Yes | 02, 06, R10 | Proven | Real Enter and click, team/parent arrows; opening before first delegation. Already open without children follows design's separate rule. |
| AC-023 | Yes | 06, R10/14 | Proven | Page changes, initial fold, further delegations, drawer retained vs dismissed. Fresh-state reset at component level. |
| AC-024 | Yes | 06, R10/14/15 | Proven | aria-current and aria-expanded while navigating and folding. DOM accessibility semantics, not audio capture. |

## Validation confidence and broader validation
Required: browser, live API, CLI, team workers, lifecycle, packaged desktop
and paired mobile UI. Browser alone missed neither defect but cannot prove
packaged server assets, production operations or paired navigation.

| Category | Repository % | Final % | Support / limit and next proof |
|---|---:|---:|---|
| Requirements | 68 | 74 | 05/06 real journeys; close unproven rows, especially 014–016. |
| Directness | 73 | 93 | 01/03/05/06 real entry points; add paired phone. |
| Integration | 66 | 91 | 01/05/06 CLI, workers, feeds, traces. Add packaged node. |
| Environment | 75 | 83 | 04d setup only, 05 real local node. Run both production builds. |
| Failure/recovery | 76 | 81 | 01/06 negatives plus 05F/05M; repair and repeat controls. |
| UI | 72 | 82 | 02/03/05/06 geometry/menu; paired phone and desktop missing. |
| Durable | 92 | 91 | 01/02/03 updates. Add regression tests for two escapes. |

Equal-weight arithmetic mean: 74.6% → 85.0%. Below 95%; requirements,
environment, recovery and UI below 90%. Not every critical criterion proven.
On 2027-01-02 requested a safe alternative, then a quiet window under DEC-017.
One browser with private node first. No confirmed end of call; load as high
as 35.90 with other work. Designer explicitly moved desktop package, walk,
demo production build and paired phone to corrected source before merge,
not waived. Keep DEC-017 start/stop limits. Include Project Task DONE → Ready
and phone menu absence then. No user-only criterion or risk acceptance.

## Data, dependencies and cleanup
Directly Usable — No Migration: 01 retained original agent-builder/agent_builder_runs.json
records across adding app-builder/app_builder_runs.json and restart, continued old chat,
isolated a corrupt first file. Normal readers; no transition shim, legacy scope,
dual path or compatibility-only test. Not a migration test of private histories.

01/03 use probe-owned fixtures and test providers; 02 controls tree and Task
answers for frame repeatability. 05 used GPT-6.1 Terra, Codex App Server, two
turns on current App Builder (accepted DEC-017); no claim about Claude here.
06 scripted CLI behavior to keep work visible without paid team calls, real
server tools; abort Task read and refuse stop only in indicated negative controls.
No inference about provider reliability. No temporary computer used.
Private browser, backend, frontend and test providers stopped, data root removed;
test authentication link and owned scratch clones, temporary drivers, profiles and generated fixtures removed. No effect on any running desktop application.

## Durable coverage changed
Tests only, no production changes and no file removals. Code review after a pass.

| Commit | Cases | Path and change |
|---|---|---|
| b860e85422 | 01 | Updated autobyteus-server-ts/tests/e2e/agent-builder/agent-builder-runs-built-server.e2e.test.ts: independent records. |
| b860e85422 | 02 | Updated TEST-CATALOG.md and autobyteus-web/tests/e2e/run-list/run-expand-motion-probe.mjs; added autobyteus-web/tests/e2e/fixtures/builder-rows-motion.mjs and builder-rows.page.vue there, REM-09. |
| 975cb3ad53 | 03 | Updated autobyteus-web/tests/e2e/app-catalog/application-listing-probe.mjs for direct host and Settings with reader rights. |
| 975cb3ad53 | 03e | Updated autobyteus-web/tests/e2e/app-config/application-required-extensions-probe.mjs for Settings. |
| 975cb3ad53 | 03b1/2 | Updated autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs and application-full-mode-probe.mjs for single Open and Chinese Settings. |

## Preliminary classification
Both **Local Fix**, recommended owner implementation_engineer, pending
independent origin review. See investigation Reality checks and API-05-refusal.txt.
No request held, reordered or delayed in either reproduction. Only scripted
material was text of the earlier message for 05F; no model needed for 05M.

* API-05F (AC-015): the message resolves the ID, but the shell's ordinary
  application query returns null for a still-installed refusal. The unavailable
  list has the precise reason, not shown to the person following the link.
* API-05M (AC-014, AC-016): the refresh reaches the catalog but the card
  depends also on package data. Same owner, same package in two windows;
  fresh one immediately permits Reload and Remove. No in-window install or
  permission switch needed. Compare against source and approved behavior
  before assigning final origin; these are not assertions about the base.

## Latest authoritative result
**Fail, 85.0%, API-REV-001.** Request focused failure-origin review by
code_reviewer. Start the next validation round with 05F and 05M. Not Proven:
001, 007, 009, 014, 015, 016. DEC-017 changes order only. No accepted risk.
FU-004 (TaskWorkerTaskSummaryRow.spec.ts:83) independently reproduced on
the base upstream, out of scope. Do not merge on this evidence.
