# API/E2E Test Progress — autobyteus-732

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` → Planned Cases (same case IDs)
- Own clone: `/private/tmp/api732/wt` at `df2572c0b9`, branch `codex/autobyteus-732-api-e2e`

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-06 01:16 | setup | Completed | Pass | own clone + frozen install (shared pnpm store) |
| 2026-12-06 01:22 | API-10/11/13 | Started | | first run of new application-run-control.e2e.test.ts on own clone build |
| 2026-12-06 01:26 | API-10/11/13 | Checkpoint | | run 2: ARC-03 request "" for app team runs; ARC-02/05/06 test errors (gate closes 4401 after open; setting not deletable) |
| 2026-12-06 01:28 | AF-001 probe | Completed | Fail (product) | team-summary-probe: summary "" on this build and on base b441ecbb5c, also after restart |
| 2026-12-06 01:31 | API-10/11/13 | Completed | Fail | run 3 after test fixes: 5 passed, ARC-03 fails only on `request` (AF-001); round ends here |
| 2026-12-06 02:12 | round 2 setup | Completed | Pass | own clone /private/tmp/api732r2/wt at d4e9a525c8 (branch codex/autobyteus-732-api-e2e-r2), frozen install, server build + integration prepare |
| 2026-12-06 02:13 | API-10/11/13 (ARC-01…06) | Completed | Pass | request check hard now; with application-run-request.e2e: 7 passed |
| 2026-12-06 02:10 | API-20 | Started | | whole server E2E, root pnpm test:e2e, env -i, resolved temp HOME, background |
| 2026-12-06 02:23 | API-12 | Completed | Pass | gated upgrade E2E on base b441ecbb5c data: UP-01, UP-02 pass (3rd iteration; earlier runs were test setup errors) |
| 2026-12-06 02:27 | API-02 | Completed | Pass | integration application-backend, application-configuration, run-history: 21 files, 71 tests |
| 2026-12-06 02:27 | F-02 | Completed | Pass with base reds | SDK verify: 4 builds; contracts/frontend/backend tests pass; devkit 97/99 (2 base reds FU-732-04); release test 13/13; versions verify; verify-packed npm + pnpm 10 pass; pnpm 11/latest not run (FU-732-05); npm publish dry-run 4/4 |
| 2026-12-06 02:36 | API-30 | Completed | Pass | new application-full-mode-probe.mjs FM-01…FM-11 pass (run fm-4; fm-1..3 were probe setup/expectation fixes: browser path, rows loading, Back target) |
| 2026-12-06 02:47 | API-31 | Completed | Pass | application-configuration-probe updated (page Enter, bar ⋯ Configure, one-field secret); run cfg-3 |
| 2026-12-06 02:47 | API-32 | Completed | Pass | application-page-isolation-probe updated (page Enter); cases descriptor,a-f |
| 2026-12-06 02:50 | API-33 | Completed | Pass | application-listing-probe: card opened through its "Open <name>" button; run list-3 |
| 2026-12-06 02:52 | API-34 | Checkpoint | | workspace-responsive-probe application part rewritten for page Enter + bar (resp-1 found the stale setup header part); not rerun before the round ended |
| 2026-12-06 02:55 | API-20 | Checkpoint | | whole run: 16 failed files (heavy runs ran beside it); application-reload-repair 0/5 on branch, 5/5 on base: in-process servers never got application storage ready → tests/setup/prisma-env.ts sets it (test setup) |
| 2026-12-06 03:20 | API-20 | Checkpoint | | 16 files rerun alone after the fix: 13 pass; 3 still red |
| 2026-12-06 03:30 | API-20 | Checkpoint | | the 3 on base b441ecbb5c: 3/3 pass → branch-only. agent-runtimes-running-agents RA-04: stale (SR-007), check moved and inverted, 4/4 pass. remove-built-in-ptm-startup E-004 + projects-startup-migration standalone: Studio exits at startup "Startup presence 'PERSISTED_ONLY' … cannot produce NO_PERSISTED_STATE" |
| 2026-12-06 03:38 | AF-002 probe | Completed | Fail (product) | removed-never-started probe: import → never enter → remove package → restart: branch node exits 1, base starts |
| 2026-12-06 03:50 | API-22 | Completed | Fail (product) | new durable application-removed-never-started-restart.e2e.test.ts red on the branch with the startup error; round ends here (API-03, API-21, API-34 rerun, F-01, API-40 wait for the fix) |
| 2026-12-06 06:58 | round 3 setup | Completed | Pass | own clone /private/tmp/api732r3/wt at 47ec00244b (code aef781e599, branch codex/autobyteus-732-api-e2e-r3), base clone b441ecbb5c; frozen installs, server builds, integration prepare |
| 2026-12-06 07:00 | API-22 + AF-002 files | Started | | API-22, remove-built-in-ptm-startup, projects-startup-migration, each alone |
| 2026-12-06 07:12 | API-22 + AF-002 files | Completed | Pass | API-22 1/1, remove-built-in-ptm-startup 4/4 (E-004), projects-startup-migration 6/6: AF-002 resolved |
| 2026-12-06 07:13 | API-20 (scoped) | Started | | 11 application startup/recovery/reconciliation E2E files, each alone (run-files.sh) |
| 2026-12-06 07:40 | API-20 (scoped) | Completed | Pass | 11 files alone: 61 passed, native-application-tool-search 4 skipped (live gate) |
| 2026-12-06 07:47 | API-12 | Completed | Pass | UP-01, UP-02 on base-written data (startup recovery now reads apps with platform state) |
| 2026-12-06 07:55 | AF-002 probe (2 variants) | Completed | Pass | import → (never enter / enter) → remove package → restart: branch and base both start, stay up 8 s, app not listed |
| 2026-12-06 07:56 | API-03 | Started | | devkit test + test:engine-config |
| 2026-12-06 08:20 | API-03 | Completed | Pass with known reds | devkit test 97/99 (FU-732-04 ×2), test:engine-config 32/33 (FU-732-03, same OSError Errno 5) |
| 2026-12-06 08:30 | API-21 | Started | | build:mobile-web ok; whole phone probe alone (background) |
| 2026-12-06 09:40 | API-21 | Checkpoint | | whole phone probe: 112 Pass, MSP-108…112, 114, 115 Fail (timeouts waiting for Monaco / a Team row, late in the run, load 10-12) |
| 2026-12-06 10:10 | API-21 | Completed | Pass | MSP-108…115 rerun alone: 8/8 Pass, "mobile-shell probe: Pass" |
| 2026-12-06 10:11 | API-34 | Started | | responsive probe through run-responsive.mjs |
| 2026-12-06 10:30 | API-34 | Checkpoint | | run 1: probe step stale: at 700 px the strip is `open-drawer` (an icon opens the drawer, as before this ticket); fixed: leave through the drawer's Applications row |
| 2026-12-06 10:45 | API-34 | Completed | Pass | run 3 summary Pass, 0 failures, application-entered-route-700x700 no failures (run 2 timed out at its first /workspace load at load 12; passed on retry) |
| 2026-12-06 10:46 | F-01 | Started | | fresh clone /private/tmp/api732r3/f01 at 47ec00244b: frozen install, build:electron:mac --arm64, verify Prisma + terminal runtime |
| 2026-12-06 11:20 | F-01 | Completed | Pass | fresh clone: frozen install, build:electron:mac --arm64 (1.5.15-beta.10 dmg/zip), Verify bundled Prisma ARM64, Verify packaged terminal runtime ARM64 (spawn probe ok) |
| 2026-12-06 11:21 | API-40 | Started | | isolated instance --from-worktree of the F-01 build, own data root, CDP driver |
| 2026-12-06 11:40 | API-40 | Checkpoint | | driver fixes: a fresh node has Applications off (turned on in Settings as a user does); at 1200 px with the panel collapsed the strip is `open-drawer` (Settings and the running row through the drawer) |
| 2026-12-06 11:55 | API-40 | Checkpoint | | interrupted by the host's restart (update to v1.5.15-beta.11) mid-run; my instance stopped and restarted clean |
| 2026-12-06 12:20 | API-40 | Completed | Pass | main: hidden 65 s, timer counted 65 s, same frame/load/text/scroll/worker; Settings from panel and strip (drawer); Reload page new load same worker; Stop. `isolated-app restart`: still stopped, no marks; Enter → new worker. Instance stopped, no process left |
| 2026-12-06 12:40 | round 3 | Completed | Pass | report, investigation, API-REV-003, evidence round-3; next: test-code review |
| 2026-12-06 13:30 | round 4 setup | Completed | Pass | CRR-007 Local Fixes AT-01, AT-02; own clone /private/tmp/api732r4/wt from 8c3ff0bfca (branch codex/autobyteus-732-api-e2e-r4), base clone b441ecbb5c; installs and builds (base build retried after a DNS failure fetching a Prisma engine) |
| 2026-12-06 13:50 | API-30 (AT-01) | Checkpoint | | run fm: probe now Fails on browser errors: no localStorage errors (init scripts top-window only); 4 errors from the cold dev server's re-optimization during warm-up (504 Outdated Optimize Dep) → warm-up errors kept apart, only that signature accepted |
| 2026-12-06 14:05 | API-30 (AT-01) | Completed | Pass | run fm2: FM-01…FM-11 Pass, warmupBrowserErrors [], browserErrors [], unexpectedBrowserErrors [] |
| 2026-12-06 14:20 | API-12 (AT-02) | Checkpoint | | first try waited on base member statuses: an app's run reads `offline` in the base run history (not held by the Studio run manager); switched to the base node's own raw traces (an `assistant` trace per run) |
| 2026-12-06 14:35 | API-12 (AT-02) | Completed | Pass | UP-01, UP-02 2/2; base.answeredTracesAtStop [1,1]; the other two sleeps also replaced (new run Done in Agent activity; second start: applications listed after recovery); UP-02 skipIf not darwin; server typecheck PASS (test errors = baseline 924) |
| 2026-12-06 14:45 | round 4 | Completed | Pass | report, API-REV-004, evidence round-4; recheck AT-01, AT-02 |
