# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-25 18:33 | UOR-001..006 | Started | | First run of the new probe on f1fa395666 + my probe/fixture changes; output in scratch (outside the repo): scratch-69-api/run1 |
| 2026-12-25 19:05 | UOR-001..006 | Completed | Pass | Full run on the change, 6/6; evidence/UOR-head-run.log. Earlier attempts in scratch: run1 no bundled browser under scratch HOME, run2/run3 dev server EMFILE (host inotify instances exhausted), run4 6/6 cases pass but the error filter lacked the app log line of the refused socket (fixed). Next: commit the test code, API-10 on base. |
| 2026-12-25 19:05 | UOR-001..006 | Completed | Pass | Full run on the change, 6/6; evidence/UOR-head-run.log. Earlier attempts in scratch: run1 no bundled browser under scratch HOME, run2/run3 dev server EMFILE (host inotify instances exhausted), run4 6/6 cases pass but the error filter lacked the app log line of the refused socket (fixed). Next: commit the test code, API-10 on base. |
