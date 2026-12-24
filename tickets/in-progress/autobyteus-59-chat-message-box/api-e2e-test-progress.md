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
| 2026-12-24 09:37 | DESK-01 | Completed | Pass | released desktop 1.5.21-beta.2, 100 %: fixed right in every state; old SDK shows the user's scrollbar |
| 2026-12-24 09:37 | DESK-02 | Completed | Fail | desktop zoom: scrollbar with the fix at 0.761, 0.833, 0.913, 1.095, 1.577 |
| 2026-12-24 09:37 | API-04 | Completed | Fail | withdraws the earlier Pass: emulated scaling does not round like a real scale. MB-06 with --force-device-scale-factor fails on the fix (1.5, 1.75, 2, 3) |
| 2026-12-24 09:37 | PHONE-01 | Completed | Not Tested | next round: waits for a new grow() |
| 2026-12-24 09:37 | PHONE-02 | Completed | Not Tested | next round: waits for a new grow() |
| 2026-12-24 09:37 | DESK-03 | Completed | Not Tested | next round: waits for a new grow() |
| 2026-12-24 09:39 | API-06 | Completed | Pass | gates and secret gate at dfb7a788d4; cleanup done |
