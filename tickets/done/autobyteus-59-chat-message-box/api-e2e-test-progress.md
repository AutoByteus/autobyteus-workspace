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
| 2026-12-24 10:18 | API-04 | Completed | Pass | round 2, unchanged probe at fefad63c3e: 97 of 97, MB-06 54 of 54 |
| 2026-12-24 10:18 | API-07 | Started | | real-scale sweep of text shapes, fix with SR-001 and base as controls |
| 2026-12-24 10:29 | API-07 | Completed | Pass | 27 real scales, 12636 measurements per source: fix 0 faults, SR-001 3991, base 12015 |
| 2026-12-24 10:29 | API-04 | Completed | Pass | MB-06 with a long wrapping text added: fix 97 of 97; SR-001 32 fail; base 46 fail |
| 2026-12-24 10:29 | DESK-01 | Completed | Pass | released desktop 1.5.21-beta.2 at 100 %, both page kinds; base control shows the original fault |
| 2026-12-24 10:29 | DESK-02 | Completed | Pass | ten zoom levels typed fresh and zooming with a draft: fix no scrollbar; SR-001 control has it at 0.761, 0.833, 0.913, 1.095, 1.577 |
| 2026-12-24 10:42 | PHONE-01 | Completed | Pass | phone web app, Chrome at scale 2.625, 390 and 320 wide: every step fits; base control shows the original fault. One sequence outside the criteria (a send refused while the user is out of the application) leaves one row and a scrollbar, the same on SR-001 and base: follow-up |
| 2026-12-24 10:42 | PHONE-02 | Started | | phone web app in WebKit with the iPhone profile |
| 2026-12-24 11:03 | PHONE-02 | Completed | Pass | WebKit, iPhone profile, 390 wide at 3: 42 states below the limit, none with overflow; base control 21 |
| 2026-12-24 11:03 | API-03 | Completed | Pass | WebKit 14 factors: fix 0 of 6552. Firefox (headed, real device scale): fix 84, all one state, an application's long placeholder in the empty box, drawn the same on base: follow-up; every text state fits |
| 2026-12-24 11:03 | API-05 | Started | | voice-input probe with VI-16, released ref application-sdk-v0.5.0 |
| 2026-12-24 11:08 | API-05 | Completed | Pass | 16 of 16 with the v0.5.0 released ref; VI-16 heights 44, 130.75, 44 |
| 2026-12-24 11:08 | DESK-03 | Completed | Not Tested | outside the ticket by SR-002 (FU-004) |
| 2026-12-24 11:09 | API-06 | Completed | Pass | gates and secret gate at 2b5068aad7; cleanup done |
