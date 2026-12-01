# API/E2E Test Progress

Own progress log; read it first when picking the run back up. Rows are only added.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases

| Time (UTC) | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-01T08:40 | setup | Checkpoint | | dist rebuilt at 7d4e6d0af1 (source d42eee50cb): /root/.autobyteus-e2e/ae43/build.log build-exit=0 |
| 2026-12-01T08:40 | AE-01 | Started | | four unit files |
| 2026-12-01T08:41 | AE-01 | Completed | Pass | Test Files 4 passed, Tests 35 passed; evidence/api-e2e/AE-01-units.log |
| 2026-12-01T08:41 | AE-02 | Started | | client integration, RUN_CODEX_E2E=1 |
| 2026-12-01T08:43 | AE-02 | Completed | Pass | 8 passed, 4 skipped (other gate); evidence/api-e2e/AE-02-client-integration.log |
| 2026-12-01T08:43 | AE-03 | Started | | live LP-01 (execve) iteration 1 |
| 2026-12-01T08:44 | AE-03 | Checkpoint | | LP-01 iteration 1 passed (50.7 s); evidence /root/.autobyteus-e2e/ae43/ev1. AE-04 LP-02 iteration 1 starting |
| 2026-12-01T08:46 | AE-04 | Checkpoint | | iteration 1 failed in the test's own expectation: real codex native self-exits ~150 ms after its wrapper dies (probe /root/.autobyteus-e2e/ae43/probe); LP-02 rewritten to the real behavior; iteration 2 |
| 2026-12-01T08:47 | AE-04 | Checkpoint | | LP-02 iteration 2 passed (25.8 s). Final full-file run (LP-01 + LP-02) started, evidence dir /root/.autobyteus-e2e/ae43/final |
| 2026-12-01T08:50 | AE-04 | Completed | Pass | final full-file run 2/2 (LP-01 34.6 s, LP-02 26.9 s); /root/.autobyteus-e2e/ae43/final-run.log |
| 2026-12-01T08:50 | AE-06 | Started | | regression check: LP-01 on base-patched dist (7 base modules transpiled into a dist copy), dist swapped back in trap |
| 2026-12-01T08:51 | AE-06 | Checkpoint | | attempt 1: base modules transpiled as CommonJS, server did not start (harness); attempt 2 ESM |
| 2026-12-01T08:52 | AE-06 | Checkpoint | | attempt 2 stopped at the own-group leader lookup (base spawns undetached); test restructured: recovery asserted before log/group checks; attempt 3 |
| 2026-12-01T08:55 | AE-06 | Checkpoint | | attempt 3 on base: LP-01 recovered on base too (crash mid-turn clears the active turn); failed only at the new log line. Added LP-03 (input in flight, fault-injecting launch command) to reach the incident path |
| 2026-12-01T08:55 | AE-05 | Started | | LP-03 on ticket dist |
| 2026-12-01T08:55 | AE-05 | Completed | Pass | LP-03 iteration 1 passed (18.1 s); ERROR CODEX_APP_SERVER_CLOSED on the marked input; exit logged |
| 2026-12-01T08:55 | AE-06 | Checkpoint | | attempt 4: LP-03 and LP-01 on base-patched dist |
| 2026-12-01T08:56 | AE-06 | Completed | Pass | base reproduces the incident in LP-03: 'has unresolved cleanup' on A's next message; LP-01 on base fails only at the new log line; dist restored (generation-exited present) |
| 2026-12-01T08:56 | AE-03..05 | Started | | final full-file run LP-01..LP-03 on ticket dist, evidence /root/.autobyteus-e2e/ae43/final |
| 2026-12-01T08:58 | AE-03..05 | Checkpoint | | final run aborted at server start: ran concurrently with the server typecheck, which rebuilds autobyteus-ts/shared packages the built server loads (own harness error). Typecheck PASS separately. Rerunning alone |
| 2026-12-01T09:02 | AE-03..05 | Completed | Pass | final full-file run alone: 3/3 (LP-01 18.6 s, LP-02 36.5 s, LP-03 24.4 s); evidence/api-e2e/AE-03-05-* and summaries |
| 2026-12-01T09:02 | AE-07 | Completed | Pass | server typecheck PASS (971 = baseline); evidence/api-e2e/AE-07-server-typecheck.log |
| 2026-12-01T09:02 | cleanup | Completed | | no codex-lost-process-* in tests/.tmp or db; no owned Codex processes; dist restored |
| 2026-12-01T09:08 | round 2 | Started | | CRR-003: TR-001 option (b) comments; TR-002 busyCommands limited to the suite's workspace folder; typecheck then full live run (serial) |
| 2026-12-01T09:20 | round 2 | Completed | Pass | typecheck PASS; full file 3/3; AE-08 foreign sleep 127 survives; evidence AE-03-05-live-suite-round2-run.log, AE-08-* |
