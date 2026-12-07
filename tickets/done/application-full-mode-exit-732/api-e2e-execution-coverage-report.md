# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/application-full-mode-exit-732/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-004`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 4, API/E2E-owned Local Fixes AT-01 and AT-02 from the test-code review CRR-007 (`api-e2e-test-review-report.md`); round 3 was after code review CRR-006 pass of IR-004 (the AF-002 fix, SR-011)
- Prior round reviewed: round 3 (`API-REV-003`, Pass; its test code then failed review on AT-01, AT-02); round 2 (`API-REV-002`, Fail AF-002); round 1 (`API-REV-001`, Fail AF-001)
- Base merged since the prior round: No (`6ab4874af1` merges my round-2 branch `cd6eb53918`; the fix `aef781e599` changes only application startup recovery and reconciliation, `git diff --stat cd6eb53918 27b41af294`)
- Deviations from the investigation's plan, and why: API-20 ran only where the fix reaches (application startup, recovery and reconciliation: the 11 application E2E files, the 3 AF-002 files, API-12), as the reviewer asked and TESTING.md allows for a later round; round-2 results of code the fix does not touch are reused (API-02, F-02, API-30…33, ARC). Added a second AF-002 probe variant (an app that was opened, then its package removed). The host restarted for an update during API-40; the interrupted journey was rerun from a clean instance.
- Evidence folder: `tickets/in-progress/application-full-mode-exit-732/evidence/api-e2e/round-4/` (the two fixed tests' reruns); `round-3/` holds this result's other cases (earlier rounds: `round-1/`, `round-2/`)
- Round 4 scope: only the two durable tests CRR-007 named. Both were fixed and rerun once on the round-3 code (`aef781e599`; nothing outside these two test files changed). Every other round-3 case and result stands

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (this round passes)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1) | `df2572c0b9` (code `69b27699f2`), own clone `/private/tmp/api732/wt` | macOS 26 (Darwin 25.5.0), arm64 | built Studio server via `startBuiltTestServer`; scripted AGY CLI | `env -i` PATH, resolved HOME, USER, TMPDIR; test data only |
| ENV-2 (rounds 1–2) | base `b441ecbb5c`, `/private/tmp/api732/base` then `/private/tmp/api732r2/base` | same | built base server, `test:integration:prepare` | comparisons only (AF-001, API-12 base data, API-20 reds, AF-002) |
| ENV-4 (round 3) | `47ec00244b` (code `aef781e599`), own clone `/private/tmp/api732r3/wt`, branch `codex/autobyteus-732-api-e2e-r3`; base clone `b441ecbb5c` | same; Node 22.23.1 | as ENV-3; phone bundle `build:mobile-web` served by the probe's nodes | as ENV-3 (`probes/envrun.sh`); load average 8–13 from other work on the machine |
| ENV-5 (round 3) | F-01 fresh clone `/private/tmp/api732r3/f01` at `47ec00244b` | same | packaged `AutoByteus.app` 1.5.15-beta.10 (personal, arm64, unsigned) from `build:electron:mac -- --arm64`; `isolated-app start --from-worktree --data-root /private/tmp/api732r3/desk-root` | `env -i` with the session's own HOME (`probes/deskenv.sh`), own data root and ports; window 1200×768; no node added, no credential stored |
| ENV-6 (round 4) | `8c3ff0bfca` (code `aef781e599`) + the two test fixes, own clone `/private/tmp/api732r4/wt`, branch `codex/autobyteus-732-api-e2e-r4`; base clone `b441ecbb5c` | same; Node 22.23.1 | as ENV-4 | as ENV-4 |
| ENV-3 (round 2) | `d4e9a525c8` (code `5e296b8dbf`), own clone `/private/tmp/api732r2/wt`, branch `codex/autobyteus-732-api-e2e-r2` | same; Node 22.23.1 | built server `dist/app.js`; Nuxt dev (`pnpm dev`) with `AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL`; Chromium (Playwright `chromium-1208`, `PLAYWRIGHT_BROWSERS_PATH=~/Library/Caches/ms-playwright`) | `env -i` PATH (pnpm 10.28.2 wrapper first: a fresh HOME makes corepack fetch pnpm 12, see FU-732-05), resolved temp HOME, USER, TMPDIR; fixture package `configuration-probe` (`job`, `agent` options); en and zh-CN; 1280×800, 700×700, 390 px |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | units, guards, typechecks, codegen, render check | Reused IMP-01…IMP-35 | — | Pass | — | — | IMP-31…35 ran on `5e296b8dbf`, the code tested; IMP-01…30 per the IR-003 handoff's rerun plan |
| API-10/11/13 (ARC-01…06) | AC-009, AC-003, AC-005, REQ-007, REQ-011, AC-011 | built server: storage, feed, activity, REST stop, restart, run history | `cd autobyteus-server-ts && env -i … APPLICATION_RUN_CONTROL_EVIDENCE_DIR=… pnpm exec vitest run tests/e2e/applications/application-run-control.e2e.test.ts tests/e2e/applications/application-run-request.e2e.test.ts --no-watch` | ENV-3 | Pass | `round-2/arc/ARC.log`, `arc/application-run-control-receipt.json` | `Tests 7 passed (7)`; `"ARC-03.activity"` working row `"request"` contains `HOLD_TURN` | ARC-03's request check is now a hard `expect` (AF-001 fixed); round-1 rows for ARC-01/02/04/05/06 hold and pass again |
| API-12 (UP-01, UP-02) | AC-010, REQ-012, REQ-013 | upgrade of data the base build wrote, both builds' `dist/app.js` | `APPLICATION_FOLDERS_UPGRADE_BASE_APP=/private/tmp/api732r2/base/autobyteus-server-ts/dist/app.js APPLICATION_FOLDERS_UPGRADE_EVIDENCE_DIR=… env -i … pnpm exec vitest run tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts --no-watch` | ENV-3 + ENV-2 | Pass | `round-2/api12/API-12.log`, `api12/application-short-folders-upgrade-receipt.json` | `Tests 2 passed (2)`; receipt `base.folders` three `bundle-app__…` → A rows `configuration-probe`, `configuration-probe-2`; ledger `SUCCEEDED_WITH_WARNINGS`, `attempts: 1` | UP-01: names, A rows, ledger, bytes outside `db/`, `workspace/`, references rewritten (memory files, `workspaces.json`, launch override), settings kept, activity DONE, Enter, a new run in the rewritten custom folder, second start unchanged. UP-02: a folder locked by `chflags uchg` keeps its long name with the warning "kept its old name…", the other moves, both enter and run. The never-started folder is left as it is (C-08) |
| API-02 | REQ-009 (record L) | server integration | `env -i … pnpm exec vitest run tests/integration/application-backend tests/integration/application-configuration tests/integration/run-history --no-watch` | ENV-3 | Pass | `round-2/api02/API-02.log` | `Test Files 21 passed (21)`, `Tests 71 passed (71)` | |
| F-02 | build (SDK workflow) | `release-application-sdk.yml` verify steps from the clone | the workflow's verify steps in order: SDK builds, package tests, `application-sdk:release` test, versions verify, `application-sdk:verify-packed --installed-pnpm-only`, `npm publish --dry-run` ×4 | ENV-3 | Pass with base reds | `round-2/f02/F-02*.log`, `f02/base-devkit-test.log` | 4 builds ok; devkit `97 passed`, 2 failed (also on base: FU-732-04); release test 13/13; verify-packed npm + pnpm 10 pass | pnpm latest through corepack not run: local corepack 0.34 cannot run pnpm 12 (`F-02c.log`, FU-732-05; GitHub's last run did) |
| API-20 (round 2) | all server | whole server E2E | root `env -i … pnpm test:e2e` (background), then each red file alone: `round-2/probes/rerun-failed.sh <clone> <summary> <list>` on the branch and on base | ENV-3, ENV-2 | **Fail (AF-002)** | `round-2/api20/API-20-whole-run-summary.txt`, `rerun-wt-summary.txt`, `rerun-base-summary.txt`, `rerun-*.log`, `R-reload-repair.log`, `B-reload-repair.log` | whole run `Test Files 16 failed \| 126 passed \| 189 skipped`; alone after the setup fix 13 of 16 pass; base 3/3 for the last 3; `Error: Startup presence 'PERSISTED_ONLY' for 'bundle-app__…' cannot produce NO_PERSISTED_STATE.` in `rerun-…remove-built-in-project-task-manager-startup….wt.log` and `rerun-…projects-startup-migration….wt.log` | The 16 reds were three causes: (1) test setup this ticket made stale: in-process servers never got the `application_storage` capability ready (`application-reload-repair` 0/5 here, 5/5 on base; also the configuration, codex-import and runtimes files): fixed in `tests/setup/prisma-env.ts`; (2) RA-04's stale "not found" assertion (SR-007): updated, 4/4 pass; (3) AF-002, the Studio exits at startup: E-004 of `remove-built-in-project-task-manager-startup` and the 2 standalone cases of `projects-startup-migration`. The other reds passed alone (load) |
| AF-002 probe (round 2) | REQ-013, preserved node start | built server started twice on the same data | `round-2/probes/removed-never-started.mjs <clone root> <out>` under `env -i`, on both builds | ENV-3, ENV-2 | Fail (product) | `round-2/af002/branch/result.json`, `branch/second-start.log`, `base/result.json` | branch `"restart": {"healthy": false, "exitCode": 1}` and `secondStartError` "Startup presence 'PERSISTED_ONLY'…"; base `"healthy": true` | import → never enter → remove the package → restart; `applicationsAfterRemove: ["_global","configuration-probe"]` |
| API-22 (round 2) | REQ-013, preserved node start | same, as a repository test | `cd autobyteus-server-ts && env -i … pnpm exec vitest run tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts --no-watch` | ENV-3 | **Fail (AF-002)** | `round-2/api20/rerun-tests_e2e_applications_application-removed-never-started-restart.e2e.test.ts.wt.log` | `AssertionError: the node starts again after the removal; it exited with: Error: Startup presence 'PERSISTED_ONLY' …: expected 1 to be null` | new durable test; turns green with the fix |
| API-30 (FM-01…FM-11) | AC-001…AC-007, AC-011, REQ-009 | browser journey: built node + Nuxt dev + Chromium | `pnpm -C autobyteus-web test:e2e:application-full-mode` (new probe) under `env -i` with `PLAYWRIGHT_BROWSERS_PATH` | ENV-3 | Pass | `round-2/api30-fm/result.json`, `FM-*.png` | `"result": "Pass"`, cases FM-01…FM-11 | page wording, default folder, unsaved reason; Enter, bar "1 agent working", activity rows; leave and return to the same page and worker; Settings round trips; Full screen Back to AutoByteus and browser Back; Reload page (new load, same worker); window reload; second window chip; zh-CN; 390 px; Stop dialog, marks, 409, STOPPED/DONE, new worker, setting kept. Round 2 also logged 4 `localStorage` page errors, which the probe did not fail on. Their cause was the probe's own locale init script running in the sandboxed app iframe. Fixed and rerun in round 4 (API-30 r4 below) |
| API-31 | REQ-009 (settings) | browser: configuration journey | `node tests/e2e/application-configuration-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api31-cfg/result.json`, `API-30-*.png` | `"result": "Pass"` | page Enter and the entry reason; Configure from the bar ⋯ menu; one secret field (placeholder "Not set" / "Saved. Type to change it."); no Remove for a required secret |
| API-32 | preserved isolation | browser: page isolation | `node tests/e2e/application-page-isolation-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api32-iso/result.json` | `"result": "Pass"` | entry through the page Enter; every isolation check kept |
| API-33 | preserved listing | browser: listing | `node tests/e2e/application-listing-probe.mjs …` (updated) | ENV-3 | Pass | `round-2/api33-list/result.json`, `BRW-*`, `LST-*.png` | `"result": "Pass"` | the card opens through its "Open <name>" button (the card overlay takes the click) |
| API-30 (round 4, AT-01) | AC-001…AC-007, AC-011 | browser journey (same as round 2) | `pnpm -C autobyteus-web test:e2e:application-full-mode -- --output-dir=<new>` under `env -i` | ENV-6 | Pass | `round-4/at01-run2/result.json`, `FM-*.png`; `round-4/at01-run1-fail/result.json` | run 2 `"result": "Pass"`, cases FM-01…FM-11, `"warmupBrowserErrors": []`, `"browserErrors": []`, `"unexpectedBrowserErrors": []` | Fix: the locale init scripts run in the top window only; every window (main, second, zh-CN) reports console and page errors; the probe fails on any error without a stated cause (allowed: the 409 after Stop, favicon). Warm-up errors are kept apart and only the cold dev server's re-optimization signature is accepted there. Run 1 failed on exactly that signature (504 "Outdated Optimize Dep" and the failed dynamic import), so the check works. It had no `localStorage` errors |
| API-12 (round 4, AT-02) | AC-010, REQ-012, REQ-013 | upgrade E2E (same as round 3) | same command as round 3, base `dist/app.js` from `/private/tmp/api732r4/base` | ENV-6 + ENV-2 | Pass | `round-4/at02/API-12.log`, `application-short-folders-upgrade-receipt.json`, `API-12-status-wait-attempt.txt`; `round-4/typecheck/server-typecheck-tail.log` | `✓ UP-01 …`, `✓ UP-02 …`, `Tests 2 passed (2)`; receipt `"base.answeredTracesAtStop": [1, 1]`, `"UP-01.secondStartSame": true` | Fix: the 3 s sleep before stopping the base node is now a bounded, labelled wait (120 s) on the base node's own record that each first turn ended: an `assistant` trace in the run's `raw_traces_active.jsonl`. The base run history cannot show it, because an application's run reads `offline` there (first attempt, `API-12-status-wait-attempt.txt`). The test's two other sleeps are now waits too: before the stop in UP-01, the new run reads Done in Agent activity; on the second start, the applications are listed after recovery. UP-02 is `it.skipIf(process.platform !== "darwin")`, and the header says why (`chflags uchg`). Server typecheck: production 0 errors, test errors equal to the baseline (924) |
| API-22 (round 3) | REQ-013, preserved node start | built server started twice on the same data | `round-3/probes/run-files.sh <clone> <summary> <list>` (one `vitest run <file> --no-watch` per file under `env -i`) | ENV-4 | Pass | `round-3/af002/af002-summary.txt`, `run-tests_e2e_applications_application-removed-never-started-restart.e2e.test.ts.wt.log` | `0 tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts Tests 1 passed (1)` | AF-002 resolved |
| AF-002 files (round 3) | preserved startup (standalone host, then Studio) | built Studio and standalone host on the same data | same script | ENV-4 | Pass | `round-3/af002/af002-summary.txt`, `run-…remove-built-in-project-task-manager-startup….wt.log`, `run-…projects-startup-migration….wt.log` | `Tests 4 passed (4)` (E-004 included); `Tests 6 passed (6)` | red in round 2, green now |
| AF-002 probe (round 3, 2 variants) | REQ-013, preserved node start | built server started twice on the same data, both builds | `round-3/probes/removed-never-started.mjs <clone root> <out> [entered]` under `env -i` | ENV-4, ENV-2 | Pass | `round-3/af002/probe-{never,entered}-{wt,base}/result.json` | all four `"result": "node started"`, `"aliveAfter8s": true`, `"listedAfterRestart": 0`; branch `entered` `"dbAfterEnter": true` | import → never enter, or Enter once → remove the package → restart; the node stays up past recovery and the removed app is not listed, as on base |
| API-20 (round 3, scoped) | all server reached by SR-011 | 11 application E2E files on the built server or in-process servers | `round-3/probes/run-files.sh` with `round-3/api20/api20-scoped.txt` | ENV-4 | Pass | `round-3/api20/api20-scoped-summary.txt`, `run-*.wt.log` | 10 files `0 …` with all tests passed (run-control 6, run-request 1, configuration 14, listing-lifecycle 10, listing 9, page-isolation 8, standalone configuration 1, codex-import 3, reload-repair 5, agent-runtimes 4); `native-application-tool-search` 4 skipped | the skipped file is gated on a live provider (its own header); the change does not reach it |
| API-12 (round 3) | AC-010, REQ-012, REQ-013 | upgrade of base-written data; startup recovery after it | same command as round 2, base `dist/app.js` from `/private/tmp/api732r3/base` | ENV-4 + ENV-2 | Pass | `round-3/api12/API-12.log`, `application-short-folders-upgrade-receipt.json` | `✓ UP-01 …`, `✓ UP-02 …`, `Tests 2 passed (2)` | recovery now reads the apps with platform state; the upgraded apps still recover and enter |
| API-03 | REQ-012, SR-006 | devkit `config` and engine | `pnpm -C autobyteus-application-devkit test`; `pnpm -C autobyteus-application-devkit test:engine-config` (after building the 3 SDK packages) | ENV-4 | Pass with known reds | `round-3/api03/API-03-test.log`, `API-03-engine.log` | `# pass 97`, `# fail 2` (`not ok 38`, `not ok 81`); `# pass 32`, `# fail 1` (`not ok 31 - a bare Escape key…`, `OSError: [Errno 5] Input/output error`) | the 2 test reds are FU-732-04 (they read `/Applications/AutoByteus.app`; also on base); the engine red is FU-732-03 (same pty error) |
| API-21 | regression (phone bundle) | whole phone probe, production phone bundle on probe-owned nodes | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<fresh>`; then `--cases=MSP-108,…,MSP-115` | ENV-4 | Pass | `round-3/api21/API-21.log`, `mobile-shell-probe.json`, `API-21-rerun.log`, `mobile-shell-probe-rerun.json`, `MSP-1*.png` | whole run: 112 of 119 Pass, MSP-108…112, 114, 115 `Fail: locator.waitFor: Timeout …` (Monaco editor or a Team row not shown); alone: `MSP-108 Pass` … `MSP-115 Pass`, `mobile-shell probe: Pass` | the phone bundle includes changed renderer code (icon bundle, demo GraphQL, layout, workspace history), so the whole probe ran. The 7 reds came late in a 60-minute run at load 10–12; the file viewer and the cases' Team rows are not changed by this ticket, and all 8 pass alone |
| API-34 | AC-001 at 700×700, preserved responsive shell | browser: responsive probe | `round-3/probes/run-responsive.mjs <clone> <out> <Chrome for Testing>` | ENV-4 | Pass | `round-3/api34/workspace-responsive-probe-summary.json`, `workspace-responsive-probe-results.json`, `probe-run3.log`; `probe-run1-stale-step.log`, `probe-debug.log`, `probe-run2-timeout.log` | run 3 `"ok": "Pass"`, `application-entered-route-700x700` `"failures": []` | run 1: my round-2 step clicked the strip's Applications icon to leave; at 700 px the strip is `open-drawer` (an icon only opens the drawer, as before this ticket; `probe-debug.log`: URL unchanged, bar shown). Fixed: leave through the drawer's Applications row. Run 2 timed out at its very first `/workspace` load (load 12) and passed on retry |
| F-01 | build (fresh start) | release-desktop.yml macOS arm64 job | fresh `git clone --no-local` at `47ec00244b`; `pnpm install --frozen-lockfile`; `cd autobyteus-web && NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64`; the job's "Verify bundled Prisma ARM64 engine target" and "Verify packaged terminal runtime ARM64" steps (`round-3/f01/verify-*.sh`, extracted from the workflow) | ENV-5 | Pass | `round-3/f01/F-01-install.log`, `F-01-build-tail.log`, `F-01-verify-prisma.log`, `F-01-verify-terminal.log` | `Done in 51.8s using pnpm v10.28.2`; `AutoByteus_personal_macos-arm64-1.5.15-beta.10.dmg`, `exit 0`; `Prisma engines dir: …@prisma/engines`; `[terminal-runtime] ok: node-pty spawn probe` | signing, notarization and the other OS jobs need the runner: not tested |
| API-40 | AC-008 / ASM-001, AC-002, AC-003, AC-005 in Electron | isolated instance of the F-01 build, driven over CDP like a user | `pnpm --silent isolated-app start --from-worktree --data-root <own>`; `node round-3/probes/electron-journey.mjs <clone> <controlEndpoint> <out> main`; `isolated-app restart <id>`; `… after-restart <appId>`; `isolated-app stop <id>` | ENV-5 | Pass | `round-3/api40/main-result.json`, `after-restart-result.json`, `main-*.png`, `after-restart-*.png`, `API-40-start.json`, `API-40-restart.json` | `main-result.json` `"result": "Pass"`: `returnedAfter65s` `"sameFrame": true`, `"secondsCountedWhileHidden": 65`, same `loadId`, note `"typed in Electron"`, `scrollTop` 300, same worker pid with more ticks; `settingsFromLeftPanel` and `settingsFromStrip` `attachedOnSettings: true`, `sameLoad: true`; `reloadPage` `newLoad: true`, same pid; `stopped` `"state": "stopped"`, `frameGone: true`. `after-restart-result.json` `"result": "Pass"`: `"before": "stopped"`, marks `runningRow: false, chip: false`, a new worker pid | the user turns Applications on in Settings first (a fresh node has it off). At 1200×768 with the panel collapsed the strip is `open-drawer`: Settings and the running row are reached through the drawer. The packaged renderer's own requests carry the node credential (main process); the driver never reads it. Every `isolated-app stop` reported `"forced": true` (the harness's graceful close did not finish in time; no process was left: `ps` 0, `list` 0) |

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
- **Resolved (round 3):** SR-011 (`aef781e599`): startup recovery, `resumeBindings`, catalog reconciliation and dispatch read `listApplicationIdsWithPlatformState()` (A rows whose `db/platform.sqlite` exists). API-22, the AF-002 files and both probe variants pass.
- **Preliminary classification (round 2):** `Design Impact`. Three design decisions combine into this failure, and the implementation follows all of them: "The known apps are the A rows" (design-spec, removal table, line 585: `listKnownApplicationIds` → `ApplicationFolderStore.listApplicationIds()`); "Install, catalog transitions and startup preparation allocate it" (line 395, also line 244); and "Reads without an A row: `getExistingStatePresence` → `ABSENT`" (line 393). The design does not say what an A row without a platform database means to startup recovery, whose rule (`application-availability-service.ts`) is that a known app outside the catalog has persisted state. The fix needs that decision: either known applications are A rows with a platform database, or an A row without one is treated as having no persisted state. If failure-origin review finds the presence rule to be an implementation choice, this is a `Local Fix` for the Implementation Engineer.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | FM-01…FM-10, API-34, API-40 | Proven (browser, 700×700, Electron) | the entered app beside the navigation, the bar, the menu fitting the window |
| AC-002 | Yes | FM-03, FM-05, API-40 | Proven (browser, Electron) | leaving to Agents for 65 s keeps the backend `startedAt` and worker; the job kept counting; Back to AutoByteus and browser Back in the browser |
| AC-003 | Yes | ARC-02, FM-04, FM-08, API-40 | Proven (server, browser, Electron) | the running row in the packaged app; no marks after Stop and after the restart |
| AC-004, AC-006, AC-007 | Yes | API-30 (FM-02, FM-06, FM-07, FM-09, FM-10), API-31 | Proven in the browser | web-equivalent renderer behaviour; API-40 exercised the same bar and menu in Electron |
| AC-005 | Yes | ARC-04, ARC-05, FM-11, API-40 | Proven (server, browser, Electron with `isolated-app restart`) | |
| AC-008 / ASM-001 | Yes | API-40 | Proven in Electron | the hidden page's timer counted all 65 s; same frame, load, text, scroll and worker; Settings round trips keep it attached |
| AC-009 | Yes | ARC-01, API-12 | Proven | |
| AC-010 / REQ-012, REQ-013 | Yes | API-12, API-22, AF-002 files, AF-002 probe (2 variants) | Proven | AF-002 resolved |
| AC-011 / REQ-011 | Yes | ARC-03, ARC-06, FM-02 | Proven | AF-001 resolved in round 2 |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 96% | every AC proven by at least one direct case; AF-001 and AF-002 resolved with durable tests | Lead Radar / Proofline on the founder's node not exercised (constraint) | the founder's own use after release |
| Changed-boundary execution directness | 92% | 96% | built server, real browser, packaged Electron from a fresh clone, upgrade from base-written data | the model is scripted | — |
| Cross-boundary integration realism and mock gap | 90% | 92% | real worker, WebSocket feed, restarts on server and desktop, two builds | scripted AGY CLI stands in for a model | a live-provider run is not needed for this change |
| Environment, configuration, identity, and fixture fidelity | 92% | 96% | fresh-start build (F-01), isolated homes and data roots, base-written data | signing/notarization need the runner | release workflow |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | UP-02, ARC-04/05, FM-11, AF-002 variants, Electron restart | — | — |
| User-surface, browser, and desktop-shell confidence | 90% | 96% | API-30…34, API-21, API-40 | phone probe timeouts under load (passed alone) | — |
| Durable regression coverage quality and relevance | 92% | 92% | ARC, upgrade E2E (gated), API-22, full-mode probe, updated probes | the Electron journey is a ticket-only driver (no repository harness for app journeys in Electron) | a durable Electron app journey (out of scope) |

- Overall post-repository confidence: 91%
- Overall final confidence: 95%
- Calculation method: judgement over the categories, weighted to requirement proof and boundary directness
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: signing/notarization and other OS builds (runner only); Lead Radar and Proofline themselves not exercised (constraint); phone-probe timeouts late in a long run under machine load (all affected cases pass alone)

## Broader Validation Decision (Mandatory)

- Decision: `Required` and done
- Execution mode: `Browser` (API-30…34, API-21) and `Project Desktop Validation` (F-01 build, API-40 isolated instance)
- Confidence gap closed: ASM-001 (a hidden page in Electron keeps its timers and state for more than a minute), the packaged renderer's feed, Stop and restart
- Browser validation needed: yes; done

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: migration `20261204_application_short_folders` at startup
- Cases proving it: API-12 UP-01/UP-02 (Pass, rounds 2 and 3). The related startup failure AF-002 (an A row without a platform database) is resolved by SR-011 and covered by API-22 and both probe variants.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed in this ticket's API/E2E rounds: `Yes` (round 3 changed only `workspace-responsive-probe.mjs`; the rest are rounds 1–2, all awaiting test-code review)

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | Updated | ARC-03 | `request` check hard (round 1 added the file) |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` | Added (r2), updated (r4) | API-12 | gated by `APPLICATION_FOLDERS_UPGRADE_BASE_APP` (a base build's `dist/app.js`); optional `…_EVIDENCE_DIR`, `…_KEEP`; r4: bounded waits on records, UP-02 macOS only (AT-02) |
| `autobyteus-server-ts/tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` | Added | API-22 | red on the round-2 build, green on `aef781e599` (AF-002) |
| `autobyteus-server-ts/tests/setup/prisma-env.ts` | Updated | API-20 | sets `configureApplicationStorageCapability(true)` for in-process servers and stores; the held-back state's own unit tests set it themselves |
| `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-running-agents.e2e.test.ts` | Updated | API-20 (RA-04) | stale "Agent team run not found." replaced by SR-007 at the end of RA-04: the studio's terminate succeeds through the app's host, count → 0 |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs`, `autobyteus-web/package.json` (`test:e2e:application-full-mode`) | Added (r2), updated (r4) | API-30 | replaces the ticket-only render-check probe; r4: fails on browser errors, init scripts top-window only (AT-01) |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Updated | API-31 | page Enter, bar ⋯ Configure, one-field secret |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` | Updated | API-32 | page Enter |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated | API-33 | card's "Open <name>" button |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` | Updated | API-34 | application part `validateApplicationEnteredBoundary` (round 2); round 3: it leaves through the drawer's Applications row when the strip is `open-drawer` (700 px), else the strip icon or the panel row |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs`, script `test:e2e:application-setup-header` | Removed | — | its subject (DEC-006 pill, heading, kind texts, entry gate title, "Enter application") was removed by REQ-009; `applicationSetupHeader.ts` is gone. Replacement: API-30 asserts the new header in en and zh-CN; `ApplicationShell.spec.ts` covers its states |

- Round 4 (CRR-007 recheck): `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` (AT-01) and `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` (AT-02)
- Added or updated paths attached for proportional test-code review: every path in the table above, plus `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` and `build-package.d.mts` (round 1: the opt-in `job` worker). Not durable (ticket evidence only): `evidence/api-e2e/round-3/probes/electron-journey.mjs` (API-40 driver), `removed-never-started.mjs`, `run-files.sh`, `run-responsive.mjs`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime (Antigravity CLI) | scripted `agy-failure-cli.mjs` (`HOLD_TURN` keeps a turn working) | deterministic working/done states, no provider cost | model output not exercised (not under test) |
| Codex / Claude runtimes in API-20 files | `agent-runtimes-fake-cli.mjs` (existing tests) | existing test design | — |
| Phone probe's runtimes | scripted AGY CLI and the recorded Grok ACP replay (existing probe) | existing probe design | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api732r4` (round 4: own clone, base clone, homes, logs) | Yes | removed by exact name after the branch was fetched into the ticket repo | see handoff |
| `/private/tmp/api732r3` (own clone, base clone, F-01 clone, homes, data root, logs, probes) | Yes | removed by exact name after the evidence branch was fetched into the ticket repo | see handoff |
| isolated instances `iso-64906-a28a`, `iso-65095-6c3e`, `iso-54354-5bf0`, `iso-56398-4ee7`, `iso-56960-06c3` (mine, one at a time) | Yes | `isolated-app stop <id>` each; `isolated-app list` shows none; `ps` shows no process from the F-01 app | stopped; the founder's `/Applications/AutoByteus.app` was not touched |
| test servers, Nuxt dev servers, phone-probe nodes, runtime roots | Yes | stopped/removed by the tests' and probes' `finally` blocks | none left running |
| probes and runners in `round-3/probes/` | Yes | kept as evidence | — |

## Preliminary Classification (On `Fail`)

- None this round. AF-002 (round 2) is resolved.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: None
- Known reds outside this ticket: FU-732-04 (devkit tests that read `/Applications/AutoByteus.app`) and FU-732-05 (pnpm latest through corepack), sent as autobyteus-725 D10 and D11; FU-732-03 (devkit pty Escape test, failed again here with the same `OSError: [Errno 5]`), recorded in `follow-ups.md`, not urgent, sent when the ticket leaves the team
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review, Large/High)
- Notes: confidence 95%. Round 4 fixed CRR-007's AT-01 and AT-02 in the tests only, and each was rerun once (Pass). Recheck requested for AT-01 and AT-02 only.
