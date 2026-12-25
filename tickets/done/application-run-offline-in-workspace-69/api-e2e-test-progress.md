# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-25 18:33 | UOR-001..006 | Started | | First run of the new probe on f1fa395666 + my probe/fixture changes; output in scratch (outside the repo): scratch-69-api/run1 |
| 2026-12-25 19:05 | UOR-001..006 | Completed | Pass | Full run on the change, 6/6; evidence/UOR-head-run.log. Earlier attempts in scratch: run1 no bundled browser under scratch HOME, run2/run3 dev server EMFILE (host inotify instances exhausted), run4 6/6 cases pass but the error filter lacked the app log line of the refused socket (fixed). Next: commit the test code, API-10 on base. |
| 2026-12-25 19:05 | UOR-001..006 | Completed | Pass | Full run on the change, 6/6; evidence/UOR-head-run.log. Earlier attempts in scratch: run1 no bundled browser under scratch HOME, run2/run3 dev server EMFILE (host inotify instances exhausted), run4 6/6 cases pass but the error filter lacked the app log line of the refused socket (fixed). Next: commit the test code, API-10 on base. |
| 2026-12-25 19:05 | API-10 | Started | | The probe on the base versions of the three changed store files (6a569d8bd7); output scratch-69-api/run-base. Afterwards: git checkout of those files must leave the tree clean. |
| 2026-12-25 19:11 | API-10 | Completed | Pass | On the pre-fix store files 5 of 6 cases fail with Offline after 1 list read, UOR-004 (unchanged behavior) passes; files restored, tree clean. evidence/API-10-base-run.log |
| 2026-12-25 19:16 | API-11 | Started | | Measurement: node killed 90 s under an open unlisted run; probes/app-run-status-outage.mjs; output scratch-69-api/api11 |
| 2026-12-25 19:26 | API-11 | Completed | Pass | Unlisted: view shows the node state 27.6 s after the node is healthy (stream 30 s step); listed: 2.7 s. Interrupted tool card keeps spinning on both (pre-existing, to follow-ups). evidence/API-11-outage.log. Next: API-13 phone regression. |
| 2026-12-25 19:27 | API-13 | Started | | build:mobile-web, then mobile-shell --cases=MSP-02,MSP-12,MSP-20; output scratch-69-api/msp (build log msp-build.log) |
| 2026-12-25 19:35 | API-13 | Completed | Pass | mobile-shell MSP-02, MSP-12, MSP-20 Pass (second start; the first stopped at node health after 120 s with a too long temp path on a busy host). |
| 2026-12-25 19:35 | API-16 | Started | | Two server E2E files that build the changed fixture application; log scratch-69-api/server-fixture-e2e.log |
| 2026-12-25 19:43 | API-16 | Completed | Pass | 10/10. Next: API-14 gates, confirmation run of the final probe, report. |
| 2026-12-25 19:43 | UOR-001..006 | Started | | Confirmation run of the committed probe (a538da59b5); output scratch-69-api/run6 |
| 2026-12-25 19:52 | UOR-001..006 | Completed | Pass | Confirmation run 6/6, evidence/UOR-confirm-run.log. |
| 2026-12-25 19:53 | API-14 | Completed | Pass | All five gates on 4ef312673a; report and revision record written. Next: commit, rerun secret gate, clean up scratch, hand off. |
