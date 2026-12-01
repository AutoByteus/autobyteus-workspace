# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 15:38 | API-01 | Started |  | contracts, backend-sdk, devkit tests on 107f98e8b2 |
| 15:38 | API-01 | Completed | Pass | contracts 11/0, backend-sdk 10, devkit 24/0 |
| 15:38 | API-02/03 | Started |  | server then web typecheck, background -> evidence/API-02*.log, API-03*.log |
| 15:44 | API-02 | Completed | Pass | server typecheck: production 0, tests 972 = baseline |
| 15:44 | API-03 | Completed | Pass | web typecheck: production 0, tests 85 = baseline |
| 15:44 | API-20..26 | Started |  | first run of the new built-server E2E file (exploratory; fixing the test) |
| 15:49 | API-20..27 | Checkpoint | Pass | new files written and green (11+1 tests); mutation check (redactor remember() disabled in dist) makes API-22/API-24 fail and API-21 pass; dist restored. Final evidence run to repeat on the committed code |
| 15:49 | API-30 | Started |  | writing the browser probe |
| 15:50 | API-30 | Checkpoint |  | probe written; first run |
| 15:56 | API-30 | Completed | Pass | probe green twice (/tmp/api-probe1, /tmp/api-probe2); final evidence run to repeat |
| 15:56 | API-04 | Started |  | whole server test:unit, background, evidence/API-04-server-unit-suite.log |
| 17:18 | API-04 | Completed | Fail (env/load) | 17 files / 26 tests failed; causes to be isolated by rerunning the failing files with a long timeout after the integration suite; API-05 running |
| 17:32 | API-05 | Completed | Pass | test:integration 95 files passed, 21 skipped (gated), 545 tests passed |
| 17:36 | API-04r | Completed | 12 of 17 files pass with 120 s timeout (load); remaining 5 files env-caused: Socratic x2 jsdom 'No such built-in module: node:' (same at base, IMP-11), folder-watcher, unreadable root, app-config read-only (root ignores chmod) |
| 17:36 | API-28 | Started |  | locked vault case |
| 17:49 | API-28 | Completed | Pass | locked vault (alone, 29 s); a parallel-load run timed out starting the server (shared host load) -> start limits raised |
| 17:49 | API-06 | Started |  | whole server E2E in a clean environment, background; evidence/API-06-server-e2e-suite.log |
| 18:45 | API-06 | Completed | Fail (5 env/pre-existing) | test:e2e 127 passed, 5 failed, 178 skipped (581 passed, 6 failed, 851 skipped). Both new files passed: standalone-application-configuration (1/1), application-configuration (12/12). The 5 failures are pre-existing/container-env: sqlite3 ENOENT, root chmod ignored, ENXIO on local-control.sock (x2), runsInContainer in node-access-model |
| 18:46 | API-30 | Started |  | committing updated probe (with API-30c-kinds) and running final evidence pass |
| 18:48 | API-30 | Completed | Pass | final probe run on 844e43f8fa passed (API-30a..f + API-30c-kinds, 1868 responses/0 leaks, 105 data files/0 leaks, 75 log files/0 leaks, 0 browser errors) |
| 18:48 | API-20..28 | Started |  | final evidence run of tests/e2e/applications on 844e43f8fa with APP_CONFIG_E2E_EVIDENCE_DIR |
| 18:49 | API-20..28 | Completed | Pass | 2 files / 13 tests passed on 844e43f8fa (API-20a..e, API-21, API-22, API-23, API-24, API-25, API-26, API-27, API-28); receipt saved |
| 18:49 | API-07 | Started |  | web application specs and guards on 844e43f8fa |
| 18:50 | API-07 | Completed | Pass | web application specs and guards on 844e43f8fa |
| 18:50 | API-02 | Started |  | server typecheck on 844e43f8fa (verifying new E2E test files against typecheck-baseline.json) |
| 18:52 | API-02 | Completed | Pass | server typecheck on 844e43f8fa: production 0, test-file errors 972 = baseline |
| 18:52 | API-40 | Started |  | fresh-start build proof: git clone --no-local of 844e43f8fa, pnpm install --frozen-lockfile, build:electron:linux:arm64 |
| 19:07 | API-40 | Completed | Pass (build + packaged server startup; native Go/AppImage runner-limited) | fresh clone of 844e43f8fa: pnpm install --frozen-lockfile, guards, web typecheck (0 prod, 85 baseline), prepare-server, generate:electron, transpile-electron, build scripts, linux-arm64-unpacked, Prisma ARM64 engines, verify-packaged-server-startup passed; afterPack build-native stopped on host go1.22.2 vs pinned go1.27.4 |
