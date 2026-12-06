# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/application-full-mode-exit-732/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 2, after code review CRR-004 pass of IR-003 (the AF-001 fix, SR-010) from `/code_reviewer`
- Prior round reviewed: round 1 (`API-REV-001`, Fail AF-001)
- Base merged since the prior round: No
- Deviations from the investigation's plan, and why: the round ended at the product Fail AF-002 (found in API-20), so API-03, API-21, the API-34 rerun, F-01 and API-40 were not run; they are `Next Round`. Added API-22 (durable test for AF-002) and the AF-002 probe. API-20's first whole run ran beside other heavy runs (API-12, F-02, probes), which likely caused some of its timeouts; every red file was rerun alone.
- Evidence folder: `tickets/in-progress/application-full-mode-exit-732/evidence/api-e2e/round-2/` (round 1: `evidence/api-e2e/round-1/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (on a later pass; this round ends in Fail)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1) | `df2572c0b9` (code `69b27699f2`), own clone `/private/tmp/api732/wt` | macOS 26 (Darwin 25.5.0), arm64 | built Studio server via `startBuiltTestServer`; scripted AGY CLI | `env -i` PATH, resolved HOME, USER, TMPDIR; test data only |
| ENV-2 (rounds 1–2) | base `b441ecbb5c`, `/private/tmp/api732/base` then `/private/tmp/api732r2/base` | same | built base server, `test:integration:prepare` | comparisons only (AF-001, API-12 base data, API-20 reds, AF-002) |
| ENV-3 (round 2) | `d4e9a525c8` (code `5e296b8dbf`), own clone `/private/tmp/api732r2/wt`, branch `codex/autobyteus-732-api-e2e-r2` | same; Node 22.23.1 | built server `dist/app.js`; Nuxt dev (`pnpm dev`) with `AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL`; Chromium (Playwright `chromium-1208`, `PLAYWRIGHT_BROWSERS_PATH=~/Library/Caches/ms-playwright`) | `env -i` PATH (pnpm 10.28.2 wrapper first: a fresh HOME makes corepack fetch pnpm 12, see FU-732-05), resolved temp HOME, USER, TMPDIR; fixture package `configuration-probe` (`job`, `agent` options); en and zh-CN; 1280×800, 700×700, 390 px |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | units, guards, typechecks, codegen, render check | Reused IMP-01…IMP-35 | — | Pass | — | — | IMP-31…35 ran on `5e296b8dbf`, the code tested; IMP-01…30 per the IR-003 handoff's rerun plan |
| API-10/11/13 (ARC-01…06) | AC-009, AC-003, AC-005, REQ-007, REQ-011, AC-011 | built server: storage, feed, activity, REST stop, restart, run history | `cd autobyteus-server-ts && env -i … APPLICATION_RUN_CONTROL_EVIDENCE_DIR=… pnpm exec vitest run tests/e2e/applications/application-run-control.e2e.test.ts tests/e2e/applications/application-run-request.e2e.test.ts --no-watch` | ENV-3 | Pass | `round-2/arc/ARC.log`, `arc/application-run-control-receipt.json` | `Tests 7 passed (7)`; `"ARC-03.activity"` working row `"request"` contains `HOLD_TURN` | ARC-03's request check is now a hard `expect` (AF-001 fixed); round-1 rows for ARC-01/02/04/05/06 hold and pass again |
| API-12 (UP-01, UP-02) | AC-010, REQ-012, REQ-013 | upgrade of data the base build wrote, both builds' `dist/app.js` | `APPLICATION_FOLDERS_UPGRADE_BASE_APP=/private/tmp/api732r2/base/autobyteus-server-ts/dist/app.js APPLICATION_FOLDERS_UPGRADE_EVIDENCE_DIR=… env -i … pnpm exec vitest run tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts --no-watch` | ENV-3 + ENV-2 | Pass | `round-2/api12/API-12.log`, `api12/application-short-folders-upgrade-receipt.json` | `Tests 2 passed (2)`; receipt `base.folders` three `bundle-app__…` → A rows `configuration-probe`, `configuration-probe-2`; ledger `SUCCEEDED_WITH_WARNINGS`, `attempts: 1` | UP-01: names, A rows, ledger, bytes outside `db/`, `workspace/`, references rewritten (memory files, `workspaces.json`, launch override), settings kept, activity DONE, Enter, a new run in the rewritten custom folder, second start unchanged. UP-02: a folder locked by `chflags uchg` keeps its long name with the warning "kept its old name…", the other moves, both enter and run. The never-started folder is left as it is (C-08) |
| API-02 | REQ-009 (record L) | server integration | `env -i … pnpm exec vitest run tests/integration/application-backend tests/integration/application-configuration tests/integration/run-history --no-watch` | ENV-3 | Pass | `round-2/api02/API-02.log` | `Test Files 21 passed (21)`, `Tests 71 passed (71)` | |
| F-02 | build (SDK workflow) | `release-application-sdk.yml` verify steps from the clone | the workflow's verify steps in order: SDK builds, package tests, `application-sdk:release` test, versions verify, `application-sdk:verify-packed --installed-pnpm-only`, `npm publish --dry-run` ×4 | ENV-3 | Pass with base reds | `round-2/f02/F-02*.log`, `f02/base-devkit-test.log` | 4 builds ok; devkit `97 passed`, 2 failed (also on base: FU-732-04); release test 13/13; verify-packed npm + pnpm 10 pass | pnpm latest through corepack not run: local corepack 0.34 cannot run pnpm 12 (`F-02c.log`, FU-732-05; GitHub's last run did) |
| API-20 | all server | whole server E2E | root `env -i … pnpm test:e2e` (background), then each red file alone: `round-2/probes/rerun-failed.sh <clone> <summary> <list>` on the branch and on base | ENV-3, ENV-2 | **Fail (AF-002)** | `round-2/api20/API-20-whole-run-summary.txt`, `rerun-wt-summary.txt`, `rerun-base-summary.txt`, `rerun-*.log`, `R-reload-repair.log`, `B-reload-repair.log` | whole run `Test Files 16 failed \| 126 passed \| 189 skipped`; alone after the setup fix 13 of 16 pass; base 3/3 for the last 3; `Error: Startup presence 'PERSISTED_ONLY' for 'bundle-app__…' cannot produce NO_PERSISTED_STATE.` in `rerun-…remove-built-in-project-task-manager-startup….wt.log` and `rerun-…projects-startup-migration….wt.log` | The 16 reds were three causes: (1) test setup this ticket made stale: in-process servers never got the `application_storage` capability ready (`application-reload-repair` 0/5 here, 5/5 on base; also the configuration, codex-import and runtimes files): fixed in `tests/setup/prisma-env.ts`; (2) RA-04's stale "not found" assertion (SR-007): updated, 4/4 pass; (3) AF-002, the Studio exits at startup: E-004 of `remove-built-in-project-task-manager-startup` and the 2 standalone cases of `projects-startup-migration`. The other reds passed alone (load) |
| AF-002 probe | REQ-013, preserved node start | built server started twice on the same data | `round-2/probes/removed-never-started.mjs <clone root> <out>` under `env -i`, on both builds | ENV-3, ENV-2 | Fail (product) | `round-2/af002/branch/result.json`, `branch/second-start.log`, `base/result.json` | branch `"restart": {"healthy": false, "exitCode": 1}` and `secondStartError` "Startup presence 'PERSISTED_ONLY'…"; base `"healthy": true` | import → never enter → remove the package → restart; `applicationsAfterRemove: ["_global","configuration-probe"]` |
| API-22 | REQ-013, preserved node start | same, as a repository test | `cd autobyteus-server-ts && env -i … pnpm exec vitest run tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts --no-watch` | ENV-3 | **Fail (AF-002)** | `round-2/api20/rerun-tests_e2e_applications_application-removed-never-started-restart.e2e.test.ts.wt.log` | `AssertionError: the node starts again after the removal; it exited with: Error: Startup presence 'PERSISTED_ONLY' …: expected 1 to be null` | new durable test; turns green with the fix |
| API-30 (FM-01…FM-11) | AC-001…AC-007, AC-011, REQ-009 | browser journey: built node + Nuxt dev + Chromium | `pnpm -C autobyteus-web test:e2e:application-full-mode` (new probe) under `env -i` with `PLAYWRIGHT_BROWSERS_PATH` | ENV-3 | Pass | `round-2/api30-fm/result.json`, `FM-*.png` | `"result": "Pass"`, cases FM-01…FM-11 | page wording, default folder, unsaved reason; Enter, bar "1 agent working", activity rows; leave and return to the same page and worker; Settings round trips; Full screen Back to AutoByteus and browser Back; Reload page (new load, same worker); window reload; second window chip; zh-CN; 390 px; Stop dialog, marks, 409, STOPPED/DONE, new worker, setting kept. Browser errors seen: only the sandboxed iframe's `localStorage` page errors (the page has no storage, by design) |
| API-31 | REQ-009 (settings) | browser: configuration journey | `node tests/e2e/application-configuration-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api31-cfg/result.json`, `API-30-*.png` | `"result": "Pass"` | page Enter and the entry reason; Configure from the bar ⋯ menu; one secret field (placeholder "Not set" / "Saved. Type to change it."); no Remove for a required secret |
| API-32 | preserved isolation | browser: page isolation | `node tests/e2e/application-page-isolation-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api32-iso/result.json` | `"result": "Pass"` | entry through the page Enter; every isolation check kept |
| API-33 | preserved listing | browser: listing | `node tests/e2e/application-listing-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api33-list/result.json`, `BRW-*`, `LST-*.png` | `"result": "Pass"` | the card opens through its "Open <name>" button (the card overlay takes the click) |
| API-34 | AC-001 at 700×700 | browser: responsive probe | `round-2/probes/run-responsive.mjs` | ENV-3 | Next Round | `round-2/api34-resp-before-rewrite/probe.log` | the first run failed only in the stale application part (`application-setup-phase` gone) | rewritten (`validateApplicationEnteredBoundary`); its rerun did not happen before the round ended |
| API-03, API-21, F-01, API-40 | see plan | see plan | see plan | — | Next Round | `round-2/probes/electron-journey.mjs` (prepared for API-40, not run) | — | not run: round ended at a product Fail |

### AF-002: the node does not start after a never-opened app's package was removed

- **Seen:** on this build, the Studio server exits during startup with `Error: Startup presence 'PERSISTED_ONLY' for '<application id>' cannot produce NO_PERSISTED_STATE.` (`application-availability-service.ts:169`, from `ApplicationPlatformLifecycle.runRecovery`). Health answers first; the process then exits with code 1. On the desktop, AutoByteus would not open.
- **User path (reproduced 2 of 2: probe and API-22):** import an application package, never open the app, remove the package from Settings → Applications, restart AutoByteus. The base build `b441ecbb5c` starts normally on the same steps (`af002/base/result.json`).
- **Also reached by:** a standalone application host started on the same data before the Studio: E-004 of `remove-built-in-project-task-manager-startup.e2e.test.ts` and the 2 standalone cases of `projects-startup-migration.e2e.test.ts`. All 3 pass on base.
- **Cause (code):**
  - This build records an app's folder at import. `ensureWorkingDirectoriesPrepared`, called from `application-catalog-transition-service.ts:177` and `application-platform-lifecycle.ts:65`, allocates the A row and creates `runtime/` and `workspace/`. That happens before the app has a platform database (`db/`), which comes at first Enter.
  - Removing the package keeps the folder and its A row.
  - `ApplicationPlatformStateStore.listKnownApplicationIds()` now returns every A row (`storageLifecycleService.listApplicationIds()` → `folderStore.listApplicationIds()`). But `getExistingStatePresence()` still answers `ABSENT` when `db/` does not exist.
  - So startup classifies such an app as `PERSISTED_ONLY` (known, not in the catalog). Recovery then answers `NO_PERSISTED_STATE`, which `applyStartupRecoveryOutcome` treats as impossible and throws.
  - The base build's `listKnownApplicationIds()` listed only folders with a platform database, so a never-started folder was never "known".
- **Not reached by the upgrade test:** in API-12 the never-started app's package is still in the catalog (`CATALOG_ACTIVE`), so startup does not take this branch.
- **Preliminary classification:** `Design Impact`. Three design decisions combine into this failure, and the implementation follows all of them: "The known apps are the A rows" (design-spec, removal table, line 585: `listKnownApplicationIds` → `ApplicationFolderStore.listApplicationIds()`); "Install, catalog transitions and startup preparation allocate it" (line 395, also line 244); and "Reads without an A row: `getExistingStatePresence` → `ABSENT`" (line 393). The design does not say what an A row without a platform database means to startup recovery, whose rule (`application-availability-service.ts`) is that a known app outside the catalog has persisted state. The fix needs that decision: either known applications are A rows with a platform database, or an A row without one is treated as having no persisted state. If failure-origin review finds the presence rule to be an implementation choice, this is a `Local Fix` for the Implementation Engineer.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001, AC-002, AC-004, AC-006, AC-007 | Yes | API-30 (FM-01…FM-10), API-31 | Proven in the browser | AC-001 at 700×700 (API-34) next round |
| AC-003 | Yes | ARC-02, FM-04, FM-08 | Proven (server and browser) | Electron next round |
| AC-005 | Yes | ARC-04, ARC-05, FM-11 | Proven (server and browser) | Electron restart next round (API-40) |
| AC-008 / ASM-001 | Yes | — | Not Proven (Next Round) | API-40 in Electron |
| AC-009 | Yes | ARC-01, API-12 | Proven | |
| AC-010 / REQ-012, REQ-013 | Yes | API-12, AF-002 probe, API-22 | **Not Proven (Fail AF-002)** | the upgrade itself passes; a never-opened app removed before a restart keeps the node from starting |
| AC-011 / REQ-011 | Yes | ARC-03, ARC-06, FM-02 | Proven | AF-001 fixed: the request shows the first app input |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 70% | API-01, ARC, API-12, API-30…33 | AF-002; AC-008 not run | fix AF-002; API-40 |
| Changed-boundary execution directness | 80% | 80% | built server, real browser, real upgrade from base data | Electron not run | API-40 |
| Cross-boundary integration realism and mock gap | 80% | 80% | real worker, WebSocket feed, restarts, two builds | scripted AGY CLI stands in for the model | — |
| Environment, configuration, identity, and fixture fidelity | 85% | 85% | isolated homes and data roots, base-written data | fresh-start build not run | F-01 |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 60% | UP-02, ARC-04/05, FM-11 | AF-002 is a startup failure | fix and API-22 green |
| User-surface, browser, and desktop-shell confidence | 75% | 75% | API-30…33 | 700×700 rerun, phone bundle, Electron | API-34, API-21, API-40 |
| Durable regression coverage quality and relevance | 80% | 80% | ARC file, upgrade E2E, full-mode probe, updated probes, API-22 | web probes are opt-in scripts | — |

- Overall post-repository confidence: 70%
- Overall final confidence: 70% (broader validation partly reached; the round ended at a product Fail)
- Calculation method: judgement over the categories, weighted to requirement proof
- Every critical acceptance criterion directly proven: `No`
- Any final applicable category below `90%`: `Yes`: all
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: AF-002; AC-008/ASM-001 in Electron not run; fresh-start build not run

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser` (API-30…34, run) and `Project Desktop Validation` (API-40 with the F-01 build, next round)
- Confidence gap: ASM-001 hidden iframe in Electron; the packaged renderer's feed and Stop
- Browser validation needed: yes; done this round except the API-34 rerun

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: migration `20261204_application_short_folders` at startup
- Cases proving it: API-12 UP-01/UP-02 (Pass). AF-002 is a related startup failure in the new folder records (a record without a platform database). It is not in the migration itself.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | Updated | ARC-03 | `request` check hard (round 1 added the file) |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` | Added | API-12 | gated by `APPLICATION_FOLDERS_UPGRADE_BASE_APP` (a base build's `dist/app.js`); optional `…_EVIDENCE_DIR`, `…_KEEP` |
| `autobyteus-server-ts/tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` | Added | API-22 | red until AF-002 is fixed |
| `autobyteus-server-ts/tests/setup/prisma-env.ts` | Updated | API-20 | sets `configureApplicationStorageCapability(true)` for in-process servers and stores; the held-back state's own unit tests set it themselves |
| `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-running-agents.e2e.test.ts` | Updated | API-20 (RA-04) | stale "Agent team run not found." replaced by SR-007 at the end of RA-04: the studio's terminate succeeds through the app's host, count → 0 |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs`, `autobyteus-web/package.json` (`test:e2e:application-full-mode`) | Added | API-30 | replaces the ticket-only render-check probe |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Updated | API-31 | page Enter, bar ⋯ Configure, one-field secret |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` | Updated | API-32 | page Enter |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated | API-33 | card's "Open <name>" button |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` | Updated | API-34 | application part `validateApplicationEnteredBoundary` (rerun next round) |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs`, script `test:e2e:application-setup-header` | Removed | — | its subject (DEC-006 pill, heading, kind texts, entry gate title, "Enter application") was removed by REQ-009; `applicationSetupHeader.ts` is gone. Replacement: API-30 asserts the new header in en and zh-CN; `ApplicationShell.spec.ts` covers its states |

- Added or updated paths attached for proportional test-code review: on the next Pass

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime (Antigravity CLI) | scripted `agy-failure-cli.mjs` (`HOLD_TURN` keeps a turn working) | deterministic working/done states, no provider cost | model output not exercised (not under test) |
| Codex / Claude runtimes in API-20 files | `agent-runtimes-fake-cli.mjs` (existing tests) | existing test design | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api732r2` (own clone, base clone, homes, logs, probes) | Yes | removed by exact name after the evidence branch was fetched into the ticket repo | see handoff |
| test servers, Nuxt dev servers, runtime roots | Yes | stopped/removed by the tests' and probes' `finally` blocks; `ps` checked | none left running |
| `chflags uchg` lock in UP-02 | Yes | `chflags nouchg` in the test's `finally` and `afterAll` | removed with the runtime root |
| probes `removed-never-started.mjs`, `rerun-failed.sh`, `run-responsive.mjs`, `electron-journey.mjs` | Yes | kept as evidence in `round-2/probes/` | — |

## Preliminary Classification (On `Fail`)

- `Design Impact`: AF-002. The design makes every A row a known application and allocates A rows at install, but does not define startup recovery for an A row without a platform database. Recovery throws for such an app once its package is gone. Recommended owner: Solution Designer (failure-origin review to confirm; `Local Fix` for the Implementation Engineer if the presence rule is judged an implementation choice).

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-010/REQ-013 (AF-002); AC-008/ASM-001 not reached (API-40); API-34 rerun, API-21, API-03, F-01 not reached
- Evidence decisions requested: None
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer (or `Local Fix`, Implementation Engineer: see AF-002)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: round 3 starts on the fixed commit with API-22 and the 3 API-20 files red here, then API-34, API-21, API-03, F-01, API-40.
