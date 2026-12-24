# API/E2E Test Progress: autobyteus-59

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-24 09:10 | API-03 | Completed | Pass | run before this log was started: zoom sweep, Chrome and Firefox 0 of 1056 fail with the fix; WebKit 24, a real 1 px scroll only at 0.75 (follow-up); logs in scratch |
| 2026-12-24 09:10 | API-04 | Started | | MB-06 added to the message-box probe; run on the fix, then once on the base SDK source |
| 2026-12-24 09:11 | API-04 | Completed | Pass | fix 43 of 43; old source: MB-06 fails on the border-box page |
| 2026-12-24 09:12 | API-05 | Started | | voice-input probe with VI-16 |
| 2026-12-24 09:19 | API-05 | Completed | Pass | 16 of 16 with the v0.5.0 released ref; default ref fails at VI-13 (FU-003, pre-existing); VI-16 fails on the old SDK |
