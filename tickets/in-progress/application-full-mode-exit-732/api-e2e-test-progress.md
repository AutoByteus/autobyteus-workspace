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
