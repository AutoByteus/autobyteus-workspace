# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch folder (own, outside the repository): `/root/.autobyteus-e2e/a55/`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-06T22:28:28Z | API-05 | Started | - | adding SU-04 and SI-04 to the two ticket e2e files |
| 2026-12-06T22:37:15Z | API-05 | Completed | Pass | 8/8; negative control red; typecheck pass; committed 40a09f814e |
| 2026-12-06T22:38:14Z | API-06 | Started | - | whole server E2E suite in the background; log /root/.autobyteus-e2e/a55/logs/API-06-whole-server-e2e.log; HOME /root/.autobyteus-e2e/a55/e2e-home; commit 40a09f814e |
| 2026-12-06T23:33:42Z | API-06 | Completed | Pass | 657 passed, 4 failed + 1 setup failure, all three causes host conditions (container, root, no sqlite3), each file whole-green in its control; rows FU-012..FU-014 added (urgent) |
