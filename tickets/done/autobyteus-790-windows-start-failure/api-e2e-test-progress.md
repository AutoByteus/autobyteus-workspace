# API/E2E Test Progress — autobyteus-790

- Execution coverage report: `api-e2e-execution-coverage-report.md` (this folder)
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Validation clone: `/private/tmp/api790/wt` (branch `codex/autobyteus-790-api-e2e`, from `aa15f2f287`); diag branch
  worktree `/private/tmp/api790/diag` (branch `diag/autobyteus-790-windows-start`)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-11 18:39 | WIN-00 | Started | | `pnpm release:test --ref codex/autobyteus-790-windows-start-failure` → run 48838638682 (aa15f2f287); waiting for Build Windows x64 |
| 2026-12-11 18:44 | API-01 | Started | | new E2E `tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` (EIS-1, EIS-2) in the clone, `env -i`, built dist |
| 2026-12-11 18:44 | API-01 | Completed | Pass | run 1 green (EIS-1, EIS-2); EIS-2 shown 3/3 stable (EPIPE line); red check with base module built: EIS-2 fails, EIS-1 passes; fixed module restored and rebuilt |
| 2026-12-11 18:45 | API-02 | Started | | three web guards |
| 2026-12-11 18:45 | API-02 | Completed | Pass | all three "Passed" |
| 2026-12-11 18:47 | API-06, API-03, API-04, API-05 | Started | | one background chain in the clone at 6dc0a3e379: server typecheck → unit → integration → whole E2E (env -i); logs /private/tmp/api790/logs/API-0*.log |
| 2026-12-11 18:47 | API-06 | Completed | Pass | `[typecheck] production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)` |
| 2026-12-11 18:58 | API-04, API-05 | Completed | Not Tested | Founder's decision in this conversation (2026-12-11): test what proves the Windows fix; the whole integration and server E2E suites check Mac/Linux paths this change does not reach (no IPC there; no other test constructs the owner). Chain shell killed before they started; API-03 (already running) left to finish |
| 2026-12-11 19:01 | API-03 | Completed | Pass | `Test Files  1099 passed \| 4 skipped (1103)`, `Tests  9243 passed \| 7 skipped (9250)` |
| 2026-12-11 19:01 | WIN-00 | Checkpoint | | Build Windows x64 success; installer AutoByteus_personal_windows-1.5.16-beta.4.exe sha256 51e6269f…aa34 (other targets still running) |
| 2026-12-11 19:03 | WIN-01, WIN-02, WIN-03 | Started | | diag branch commit 320e2712c9 pushed → run 48842821394 (jobs a-fresh, a-fresh-hook, b-upgrade) |
| 2026-12-11 19:10 | WIN-01, WIN-02, WIN-03 | Completed | Pass | run 48842821394 conclusion failure from a harness defect only (app.log rewritten at each app start, second-start offset wrong); logs show every start listening and healthy, every quit exit 0, no `Shutdown IPC` line; WIN-03 1.5.15 exited 1 then the fixed build started on its data. Not rerun (logs are direct proof). FU-003 recorded (health-check timeouts once in WIN-03) |
| 2026-12-11 19:12 | WIN-00 | Completed | Pass | run 48838638682 completed success, all five builds |
