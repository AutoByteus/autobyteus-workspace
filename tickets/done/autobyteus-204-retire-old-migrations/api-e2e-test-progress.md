# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 10:04 | E2E-01, E2E-02 | Started | | oldest-supported-version-upgrade E2E, base /private/tmp/api204/v1.5.14; data folders kept (OLDEST_SUPPORTED_KEEP=1) for WEB-01; log /private/tmp/api204/logs/e2e01.log |
| 10:08 | E2E-01, E2E-02 | Completed | Pass | 5/5 tests; evidence E2E-01-upgrade-from-v1.5.14.log, E2E-01-upgrade-receipt.json. Data folders kept: /private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/oldest-supported-upgrade-qrIJ9R (alpha 64504, beta 64533). Next: WEB-01 |
| 10:14 | WEB-01 | Completed | Pass | Web app on the upgraded node; evidence WEB-01-*.png, WEB-01-pages.txt. Next: stop web stack, E2E-03 (v1.5.12 -> v1.5.21 -> this build) |
| 10:17 | E2E-03 | Started | | temporary probe tests/e2e/zz-api204-scratch/older-data-via-1521.e2e.test.ts (v1.5.12 -> v1.5.21 -> this build); log /private/tmp/api204/logs/e2e03.log; delete the scratch folder afterwards |
| 10:20 | E2E-03 | Completed | Pass | v1.5.12 -> v1.5.21 -> this build; 1/1; evidence E2E-03-*. Scratch folder removed. Next: E2E-04 (standalone application host, new folder) |
| 10:20 | E2E-04 | Started | | probe tests/e2e/zz-api204-scratch/standalone-new-folder.e2e.test.ts; log /private/tmp/api204/logs/e2e04.log; delete the scratch folder afterwards |
| 10:21 | E2E-04 | Completed | Pass | standalone host new folder: ten SUCCEEDED, application run, second start unchanged; evidence E2E-04-*. Scratch removed. Next: E2E-05 |
| 10:22 | GATE-01 | Checkpoint | | test catalog, hygiene, licensing, server typecheck passed (logs /private/tmp/api204/logs/gate-*.log); module cycles after the commit. Next: E2E-05 when fewer heavy runs are going |
| 10:22 | E2E-05 | Started | | two-node and memory sync E2E files, one at a time via /private/tmp/api204-scripts/e2e05.sh; logs /private/tmp/api204/logs/e2e05-<file>.log; multiprocess (rebuilds dist) run last, alone |
| 10:41 | E2E-05 | Completed | Pass | all 11 files: remote-collaboration 7, memory-sync 3, projects-graphql; remote-delegation first stopped on a missing app package (built, rerun 68 passed, 2 Codex live cases gated off) |
| 10:41 | INT-01 | Started | | pnpm -C autobyteus-server-ts test:integration under env -i; log /private/tmp/api204/logs/int01.log |
| 10:45 | INT-01 | Completed | Pass | 106 files passed, 21 skipped (gated); 624 tests passed, 72 skipped. Next: report, commit, module cycles, cleanup, handoff |
| 10:48 | GATE-01 | Completed | Pass | catalog, hygiene, licensing, typecheck, module cycles (on commit 07eacb96eb). Report written, temporary data removed. Next: revision record, commit, secrets check, handoff |
