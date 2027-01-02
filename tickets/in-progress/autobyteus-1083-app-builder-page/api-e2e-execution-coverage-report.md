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

# API-REV-002 — corrective rerun
CRR-005, IR-005 source 91add45702, docs at 59e7838c8f, SR-010. No merge.
Prior rows above are the original evidence; these rows supersede reached
checks. macOS arm64, Node 22.23.1 pnpm 10.28.2, Chrome 159 local only.
## Cases
| ID | Steps | Result | Evidence / look for |
|---|---|---|---|
| R | Follow IR-005 Checks Run and selection in investigation | Reused | IMP-17..19: 241 tests, menu and refused panel, gates. CRR-005: 1376. No source changes afterwards. |

Repository confidence for this delta: requirements 80%, directness 82%,
integration 79%, environment 83%, failure/recovery 80%, UI 83%, durable 94%.
Mean 83.0%. Controlled regression tests and unchanged prior real proofs;
still need real feed timing, owner filtering, shell and phone. Broader
validation Required, first both previous failures, then affected probes
and serial DEC-017 builds. Same data discipline as above.
| API-05F | Terminal break and repair with prior chat, Settings open and reader | Pass | API-05F-fix.txt and API-05F-{owner,reader}.png: Its files are damaged. vs missing-writer detail owner only. True removal control. |
| API-05M | CLI install, second-window listed install and removal, reader and closed visit controls | Pass | API-05M-fix.txt and API-05M-fixed-menu.png: full menu +809 ms, signed app +90/+58 ms. Separate stale removed Settings URL noted. |
| API-05 | Project Task, changed states, earlier message and New chat | Pass | API-05M-fix.txt and API-05-ready.png; actual DONE to Ready +492 ms. Other 05 results reused. |
| API-04d | Fresh clone, release job macOS ARM64 build and verify steps; isolated packaged app walk | Pass | API-04d-package.txt: typecheck PASS, DMG built, `verify steps exit status: 0`, `.zip` cut off by my call watch. API-04d-walk.txt and API-04d-*.png: `Installed "Reading Room"`, open list shows `Reading Room Two` without a reload, app frame reads `What should the brief cover?`. |
| API-04m | Demo production build (release-ios.yml step) and the four demo browser probes | Pass | API-04m-demo.txt: 285 operations answered, 12 probe runs with 0 findings and 0 errors. The demo holds no applications. |
| API-04p | Production /mobile on a real node, paired phone: menu, builder address, link from a chat, refused app and repair, removal with the chat open | Pass | API-04p-build.txt, API-04p-walk.txt and API-04p-{menu,link,app,refused,link-gone}.png: AC-001 and AC-009 values, "Its files are damaged." without detail, link greys +66 ms. |
| API-03 | Rerun `test:e2e:application-listing` with P03 extended (second owner window) and new P15 (refused app's open page) | Pass | API-03-rerun.txt: P01–P15 pass; P15 owner gets name, reason and `missing-team` detail, reader name and reason only. |
| API-03c, 03e, 03b1, 03b2 | Rerun configuration, required-extensions, name-language and full-mode probes | Pass | API-03-rerun.txt. First start of the last two failed on my clone's unbuilt frontend SDK. |
| API-03 controls | The listing probe against the application page and stores as before IR-005 | Pass (controls fail as expected) | API-03-rerun.txt: A fails P03 (the second window keeps the offer); B, without that block, passes P01–P14 and fails P15 (no refusal shown). |
| API-04s | The 33 existing phone application cases of `test:e2e:mobile-shell` (39, 68, 72, 86, 98, 781, 789, 816, 986, 996-6, 1001, 1003, 1029) | Pass | API-04s-phone-cases.txt: 18 + 15 `Pass`. Nobody had run them on this ticket before. |
| API-04t | New `MSP-1083-1`: chat link opens the app on the phone; refused version named with reason; Try again after repair; removed, link to text | Pass | API-04s-phone-cases.txt and API-04t-{opened,refused}.png: `Its files are damaged.`, no detail, text 30 ms after removal. With the three phone-side files as before IR-005 it fails at the refused step. |
| API-04i | Catalog group `ios-app`: `DemoUITests` on the demo build and `ApplicationsRealNodeUITests` (pair, list, open, start and reload, outside link) on a real node of this source, own iOS 26.1 simulator | Pass | API-04i-ios.txt: 7 and 4 tests, 0 failures; load peaks 201 and 48. API-04i-{list,app-page}.png. The node script needed one import path corrected in a copy (FU-008). |

## Acceptance-Criteria Proof (API-REV-002, authoritative)

"1" marks a case from API-REV-001 reused: IR-005 did not touch the code it exercises. Every criterion is proven.

| AC | Critical | Cases | Result | What proves it / limit |
|---|---|---|---|---|
| AC-001 | Yes | 05¹, 04d, 04p, 04t | Proven | Menu order in the packaged window; paired phone has no item, `/mobile/app-builder` lands on home. |
| AC-002 | Yes | 05¹, 04d | Proven | Missing and old package; in the packaged app sentence, Settings link, import, composer. |
| AC-003 | Yes | 01¹, 05¹, 06¹ | Proven | Both records, titles and marks before and after a restart. |
| AC-004 | Yes | 05¹, 06¹, R | Proven | Sent text against shown text, new and existing conversation. |
| AC-005 | Yes | 05¹ | Proven | Live App Builder, two apps of one name, only the chosen one changed (Codex, accepted in DEC-017). |
| AC-006 | Yes | 05¹, 04d, R | Proven | Sorted list, search from nine, unmatched left out; `East branch` app listed in the packaged window. |
| AC-007 | Yes | 05¹, 06¹, 05 | Proven | New, Building, Stopped, refused, unread; now also Ready after DONE on a real Project (+492 ms). |
| AC-008 | Yes | 05¹, 05F | Proven | Agent's own link, both shapes, removal. |
| AC-009 | Yes | 05¹, 04p, 04t | Proven | New chat, and the paired phone: same link opens the app (248 ms). |
| AC-010 | Yes | 06¹ | Proven | Failed Task read keeps both files; retry sends both. |
| AC-011 | Yes | 06¹ | Proven | Deleted conversation replaced. |
| AC-012 | Yes | 06¹ | Proven | Delete with working team; refused stop then retry. |
| AC-013 | Yes | 06¹ | Proven | Team rows, stop, raised hand, Messages. |
| AC-014 | Yes | 05M, 05, 04d, 04p, 04t, 03 | Proven | Full card menu +809 ms; signed install/removal +90/+58 ms; packaged list -114 ms; phone link +66 ms. Prior failure resolved. |
| AC-015 | Yes | 05F, 04p, 04t, 03, 03c, 03e | Proven | Refused app shows name and reason, detail only for the owner, desktop and phone; follows repair. Prior failure resolved. |
| AC-016 | Yes | 05M, 03, 03b2, 04d | Proven | Owner keeps Settings, Reload, Remove… without refocus. Prior failure resolved. |
| AC-017 | Yes | 03, 03c, 03e, 03b1, 03b2, R | Proven | English and Chinese; saved setup kept over updates. |
| AC-018 | Yes | 01¹, 03a¹, 05¹, 04d | Proven | Earlier records; drafts independent both ways, again in the packaged window. |
| AC-019 | Yes | 06¹ | Proven | Back paths, own scroll. |
| AC-020 | Yes | 05¹, 04d, R | Proven | Both languages at three sizes in the browser; packaged window 870x738 and 1100x640 without cut-off (English). |
| AC-021 | Yes | 02¹, 06¹ | Proven | Per-frame row motion, REM-09. |
| AC-022 | Yes | 02¹, 06¹ | Proven | Open and unfold on real Enter and click. |
| AC-023 | Yes | 06¹ | Proven | Fold state across page changes. |
| AC-024 | Yes | 06¹ | Proven | `aria-current`, `aria-expanded`; no screen-reader audio run. |

## Validation confidence (API-REV-002)

| Category | Repository % | Final % | Cases | Residual uncertainty / what would improve it |
|---|---:|---:|---|---|
| Requirement and acceptance-criteria proof | 80 | 96 | all | Live-model behaviour was one run on Codex, not Claude (DEC-017). |
| Changed-boundary execution directness | 82 | 96 | 05F, 05M, 05, 04d, 04p, 04i | Several conversations' text is scripted; the entry points are real. |
| Cross-boundary integration realism and mock gap | 79 | 95 | 05, 05M, 04d, 04i, 06¹ | Signed list served locally; team work scripted. |
| Environment, configuration, identity, and fixture fidelity | 83 | 94 | 04d, 04m, 04p, 04i | macOS arm64 only, unsigned; iOS is a simulator, no physical phone; Windows and Linux packages not built (the change has no platform-specific code). |
| Failure, edge-case, lifecycle, and recovery evidence | 80 | 95 | 05F, 05M, 04p, 04t, 03, 06¹ | FU-007 (Settings tab of a removed app after reinstall) is outside the criteria. |
| User-surface, browser, and desktop-shell confidence | 83 | 95 | 04d, 04p, 04i, 03 family, 05¹ | The refused screen on the phone was seen in Chrome, not in the iOS web view; no screen reader. |
| Durable regression coverage quality and relevance | 94 | 95 | 01, 02, 03 family, 04t | Both IR-005 failures now have real-node checks that fail without the fix; the live-model criteria have none by nature. |

- Overall post-repository confidence: 83.0%
- Overall final confidence: 95.1%
- Calculation method: equal-weight mean of the seven categories.
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`

## Broader validation decision (API-REV-002)

`Required`, and run: Live API, CLI, Browser, project desktop validation (packaged, isolated), paired phone and the iOS wrapper. Repository tests mock the server's answer for a refused app and could not show feed timing, owner filtering, packaging, phone routing or the wrapper's web view. No material broader-validation risk remains.

## Desktop application validation

- Executed as planned under DEC-017; one deviation: my own call watch stopped the build after the DMG and .app were complete, cutting off the .zip (one UDP socket to :443, no call). The release job's two verify steps then ran on the .app with exit status 0.
- Web-equivalent: 05F, 05M, 05 (browser). Shell-specific and lifecycle: 04d. Phone wrapper: 04i (Android's device tests load their own fixture pages, so that group is not needed).
- Effect on the running desktop application: none (own data folder, ports, process group, mock keychain).
- Not proven: signed and notarized package, Windows and Linux packages. Delivery's release pipeline builds them.
- Machine load: recorded, not a stop condition outside DEC-017's builds. The simulator's start drove the 1-minute load to 201 at most; my first 04i attempt stopped at 76 by a limit I should not have applied.

## Persisted-data transition and compatibility

Unchanged from API-REV-001: `Directly Usable — No Migration`, proven by 01 and 06. IR-005 adds no persisted data, branch, dual path or compatibility wrapper.

## Durable coverage changed (all rounds, for test-code review)

| Commit | Cases | Path and change |
|---|---|---|
| b860e85422 | 01 | Updated `autobyteus-server-ts/tests/e2e/agent-builder/agent-builder-runs-built-server.e2e.test.ts`: independent records. |
| b860e85422 | 02 | Updated `TEST-CATALOG.md`, `autobyteus-web/tests/e2e/run-list/run-expand-motion-probe.mjs`; added `autobyteus-web/tests/e2e/fixtures/builder-rows-motion.mjs`, `builder-rows.page.vue` (REM-09). |
| 975cb3ad53 | 03 | Updated `autobyteus-web/tests/e2e/app-catalog/application-listing-probe.mjs`: direct host and Settings with reader rights. |
| 975cb3ad53 | 03e | Updated `autobyteus-web/tests/e2e/app-config/application-required-extensions-probe.mjs`: Settings. |
| 975cb3ad53 | 03b1, 03b2 | Updated `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs`, `application-full-mode-probe.mjs`: one Open, Chinese Settings. |
| 5b54ecb373 | 03 | Updated `autobyteus-web/tests/e2e/app-catalog/application-listing-probe.mjs`: P03 a second owner window follows an install without a reload; new P15, a refused folder app's open page (name, reason, owner-only detail) follows the repair. |
| 5b54ecb373 | 04t | Added `autobyteus-web/tests/e2e/phone/mobile-applications-1083-cases.mjs` (`MSP-1083-1`); updated `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (registers it). `check:test-catalog` OK, case-ID spec 5/5. |

No test removed. IR-005's own specs were reviewed in CRR-005.

## Mocked or emulated

| Dependency | Method | Why | Limit |
|---|---|---|---|
| Model replies and team work | Scripted Antigravity CLI fixture | Repeatable links and visible work, no paid calls | Says nothing about a real model's wording; 05¹ used a real one. |
| Signed application list | Local HTTPS publisher, self-signed | No publishing from a test | Not the real list host. |
| Phone | Chrome at 390x844, private address routed to loopback, paired by the real link; iOS 26.1 simulator for 04i | Never the user's phone | No physical device, no Android WebView. At device scale 2 Chrome draws the sandboxed app frame at half size; shown at scale 1. |
| iOS node | Finished ticket 781's stack script (one path corrected in a copy), own data, on this computer's LAN address while the four tests ran | A pairing link may not name loopback | Firewall off on this Mac, no prompt; node stopped afterwards. |

## Temporary methods and cleanup

| Item | Owned by this run | Cleanup | Result |
|---|---|---|---|
| Scratch folder (clones, builds, packaged app, data roots, disposable HOME and CODEX_HOME, harness scripts) | Yes | Removed after the evidence was saved | Done (7.7 GB removed) |
| Own iOS simulator `qa1083-iphone` | Yes | Shut down and deleted | Done |
| Harness nodes, dev server, headless Chrome, isolated desktop instance | Yes | Stopped | Done; no process or port of this run left |
| User's running AutoByteus, data, Docker node, call application | No | Not touched | — |

## Latest authoritative result (API-REV-002)

`Pass`, final confidence 95.1%. Both API-REV-001 failures (API-05F, AC-015; API-05M, AC-014 and AC-016) are resolved and every acceptance criterion is proven. Task size `Large`, architectural risk `High`: the durable test changes above go to proportional test-code review. Follow-ups: `follow-ups.md` (FU-007, FU-008 added by this stage). Nothing was merged, pushed or released; `origin/personal` was not merged into the ticket branch.

# API-REV-003 — CR-010, one older probe corrected

Test-code review CRR-006 failed on one stale probe; no product defect. Product 91add45702 unchanged; 40c10dbfc6 adds
review documents only. The correction is commit 4a5fbebae4. macOS arm64, Node 22.23.1, Chrome headless.

## Cases
| ID | Steps | Result | Evidence / look for |
|---|---|---|---|
| R | All API-REV-002 results: no source changed, and the reviewer asked for no other rerun | Reused | API-REV-002 Cases and Acceptance-Criteria Proof above |
| API-07 | `node autobyteus-web/tests/e2e/workspaces/workspace-responsive-probe.mjs --base-url <web> --output-dir <fresh>` on an isolated built node with one ready app and this source's web dev server: uncorrected file, corrected file, then the corrected file with the app changed to need setup | Pass | API-07-workspace-responsive.txt: uncorrected, no results file and `Timeout 20000ms exceeded` on the settings header (CR-010 seen live); corrected, `result Pass | entries 21 | failures 0`; app needing setup, `could not be entered: Operator name is required` |

Nothing else in the probe failed with the App Builder row in the left menu, so nothing was run on the base.

Limit of what the probe proves, old and unchanged (FU-009): its "no right tool strip or drawer" conditions read keys it
never sets. In this run neither element exists on the settings page, the entered app or after leaving (evidence, run 2).

## Confidence (API-REV-003)
Unchanged: 95.1% overall, no category below 90%. The change restores an existing check; no product code, criterion or
boundary changed. Broader validation: `Not Required` beyond API-07, which runs the corrected probe itself.

## Durable coverage changed since the test review
| Commit | Cases | Path and change |
|---|---|---|
| 4a5fbebae4 | 07 | Updated `autobyteus-web/tests/e2e/workspaces/workspace-responsive-probe.mjs`: settings page by the card menu's Settings, back by the navigation, app by the card; an app that needs setup is reported with its reason. |

No test added or removed.

## Temporary methods and cleanup (API-REV-003)
| Item | Owned by this run | Cleanup | Result |
|---|---|---|---|
| Scratch folder (clone, server build, node data, disposable HOME and CODEX_HOME, stack script) | Yes | Removed after the evidence was saved | Done |
| Isolated node, web dev server, headless Chrome | Yes | Stopped | Done; no process or port of this run left |
| User's running AutoByteus, data, Docker node | No | Not touched | — |

## Latest authoritative result (API-REV-003)

`Pass`, final confidence 95.1%. CR-010 is resolved. Task size `Large`, architectural risk `High`: the changed probe goes
back to test-code review. Follow-ups: `follow-ups.md` (FU-009 added). Nothing was merged, pushed or released.
