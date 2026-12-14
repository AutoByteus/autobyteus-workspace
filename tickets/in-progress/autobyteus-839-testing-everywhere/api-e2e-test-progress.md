# API/E2E Test Progress — autobyteus-839 (times UTC)

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-14 09:56:47 | SETUP | Started |  | scratch clones under /private/tmp/api839.6Qy2FV/work |
| 2026-12-14 09:57:05 | SETUP | Completed | Pass | three clones at bba0c63, 8197053, 5705a4f |
| 2026-12-14 09:57:44 | E-01 | Started |  | catalog oracle |
| 2026-12-14 09:58:36 | E-05 | Started |  | TESTING.md text |
| 2026-12-14 09:59:16 | E-05 | Completed | Pass | sections word for word with marked changes; removals are renames or listed replacements |
| 2026-12-14 09:59:31 | E-02 | Started |  | runner selection |
| 2026-12-14 09:59:59 | E-02 | Completed | Pass | every test file selected by its layer command; none twice |
| 2026-12-14 09:59:59 | E-06 | Started |  | moves only |
| 2026-12-14 10:00:25 | E-06 | Completed | Pass | PROBLEMS 0 |
| 2026-12-14 10:00:25 | E-08 | Started |  | public history scan |
| 2026-12-14 10:00:46 | E-08 | Completed | Pass | no private content; 2 matches are the public repo's own ticket folder |
| 2026-12-14 10:00:59 | E-07 | Started |  | trial merge of website origin/main 6346051 |
| 2026-12-14 10:02:40 | E-07 | Completed | Fail | merged tree: yarn test fails, 5 Apps-page tests in no folder line; doc conflicts in DESIGN/README/TESTING |
| 2026-12-14 10:02:56 | E-03 | Started |  | differential readers |
| 2026-12-14 10:03:41 | E-03 | Completed | Pass | 26 cases, readers equal the main tool |
| 2026-12-14 10:03:41 | E-04 | Started |  | refusals in three clones |
| 2026-12-14 10:09:34 | E-04 | Completed | Pass | 27 of 27 cases as expected (LR 9, PL 9, WEB 9) |
| 2026-12-14 10:09:34 | E-10 | Started |  | yarn build then browser folders; log /private/tmp/api839.6Qy2FV/logs/e10-browser.log |
| 2026-12-14 10:36:13 | E-10 | Completed | Pass | exit 0 |
| 2026-12-14 10:36:37 | E-09 | Started |  | building scratch AutoByteus at 1471c10a08 in /private/tmp/api839.6Qy2FV/work/ab |
| 2026-12-14 10:37:40 | E-09 | Checkpoint |  | tests/e2e/deletion/ running; log /private/tmp/api839.6Qy2FV/logs/e09-deletion.log |
| 2026-12-14 10:38:04 | E-09 | Checkpoint |  | tests/e2e/database/ running; log /private/tmp/api839.6Qy2FV/logs/e09-database.log |
| 2026-12-14 10:38:05 | E-09 | Checkpoint |  | tests/e2e/real-node/ running; log /private/tmp/api839.6Qy2FV/logs/e09-real-node.log |
| 2026-12-14 10:42:26 | E-09 | Checkpoint |  | tests/e2e/page/ running; log /private/tmp/api839.6Qy2FV/logs/e09-page.log |
| 2026-12-14 10:44:17 | E-09 | Checkpoint |  | tests/e2e/page/ running; log /private/tmp/api839.6Qy2FV/logs/e09-page.log |
| 2026-12-14 10:45:31 | E-09 | Completed | Pass | deletion 7/7, real-node 24/24, page 9+1skip (documented env) then 10/10 with mobile bundle; database 1 SKIPPED under documented command (finding) |
| 2026-12-14 10:45:31 | E-13 | Started |  | base AutoByteus c76435dee5 and LR 1.1.0 release build |
| 2026-12-14 10:45:40 | E-14 | Completed | Fail | documented database command: 1 skipped, exit 0; documented page command: phone skipped, exit 0 |
| 2026-12-14 10:47:52 | E-13 | Completed | Pass | 1 of 1 after rebuilding release files without macOS ._ entries |
| 2026-12-14 10:48:08 | E-11 | Started |  | Lima VM pl839; guest script guest_proofline.sh (also E-12) |
| 2026-12-14 10:51:44 | E-11 | Completed | Pass | Linux: 138/138, 0 skipped, Node 22.24; secrets scan and build pass |
| 2026-12-14 10:51:44 | E-12 | Completed | Pass | Node 22.0.0, 22.24, 24.24: 138/138 each |
| 2026-12-14 10:52:15 | E-15 | Started |  | reuse check, and E-16 LR check.yml steps |
| 2026-12-14 10:53:25 | E-15 | Completed | Pass | reused results hold: 0 files differ outside tickets/ |
| 2026-12-14 10:53:25 | E-16 | Completed | Pass | 5 check.yml steps exit 0 at bba0c63 |
