# API/E2E Test Progress — compaction-card-placement-60

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-06T23:25:48Z | API-05 | Started | - | writing the compaction suite for test:conversation-order |
| 2026-12-06T23:36:29Z | API-06 | Started | - | negative control: four production files at db4d07c775 |
| 2026-12-06T23:41:00Z | API-05 | Completed | Pass | 76/76 under env -i (24 new); README updated; evidence/API-05-conversation-order.log |
| 2026-12-06T23:41:00Z | API-06 | Completed | Pass | 24/24 fail with base production files, files restored; evidence/API-06-compaction-suite-on-base.log |
| 2026-12-06T23:45:14Z | API-07 | Started | - | desktop journeys probe, first run with API-07 only |
| 2026-12-06T23:55:10Z | API-07 | Completed | Pass | live, reload, stopped reopen; succeeded and failed compactions (journeys-3) |
| 2026-12-06T23:55:10Z | API-08 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-09 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-10 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-11 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-12 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-14 | Completed | Pass | real-node journey (journeys-3/4), equal-ms probe for API-14 |
| 2026-12-06T23:55:10Z | API-13 | Started | - | journeys with base web files |
| 2026-12-06T23:57:44Z | API-13 | Completed | Pass | base web files reproduce the defect on the real node; restored; evidence/API-13-journeys-on-base.log |
| 2026-12-07T00:00:57Z | API-15 | Started | - | MSP-60-1 alone |
| 2026-12-07T00:06:04Z | API-15 | Completed | Pass | MSP-60-1 passes; fails with the base bundle; HEAD bundle rebuilt |
| 2026-12-07T00:10:38Z | API-16 | Started | - | whole phone probe at HEAD bundle, background |
| 2026-12-07T01:14:33Z | API-16 | Checkpoint | - | whole probe exit 1: 122 pass, 6 fail (MSP-08, MSP-80..84); MSP-60-1 pass. Rerunning the six alone at HEAD |
| 2026-12-07T01:18:38Z | API-16 | Checkpoint | - | alone at HEAD: MSP-08 pass, MSP-80..84 fail the same way. Control: the five on a phone bundle built from the base production files |
| 2026-12-07T01:43:54Z | API-16 | Checkpoint | - | base control (bundle verified) fails MSP-80..84 too; TESTING.md Rule 9 needs the cause. Recorder now samples on every button change; running MSP-80..84 twice at HEAD |
| 2026-12-07T02:16:34Z | API-16 | Completed | Pass | no failure from this change: 122 pass. MSP-80..84 = test recorder timing (fixed, ce3a8c3963; 10/10 pass, desktop stop probe 8/8). MSP-08 = phone Files race in unchanged code, reproduced (FU-005, urgent) |
| 2026-12-07T02:16:49Z | API-17 | Started | - | web and server typecheck, server architecture tests |
| 2026-12-07T02:22:10Z | API-17 | Completed | Pass | web + server typecheck at baseline, architecture 77/77, secret gate, licensing |
| 2026-12-07T02:22:48Z | API-18 | Started | - | origin/personal moved to e649c44e69; merged as 89a7a07962 (no conflicts); rerun plan checks, then the AC-008 set |
| 2026-12-07T03:01:30Z | API-18 | Completed | Pass | on 89a7a07962: web 6716 pass/1 known; architecture 77/77; scripts 278 run/1 known root-user; typechecks, guards, contract dist pass |
| 2026-12-07T03:06:20Z | Result | Completed | Pass | API-REV-001: Pass, 95%; committing evidence and handing off to code review |
| 2026-12-07T03:11:16Z | API-15 | Started | - | round 2, TR-001: server rebuilt on the current commit, then MSP-60-1 with the turn end held 15 s, three wait variants |
| 2026-12-07T03:18:10Z | API-15 | Completed | Pass | round 2: MSP-60-1 passes; with the turn end held 15 s the old sleep and the history-query wait both fail, the snapshot wait passes |
| 2026-12-07T03:18:49Z | Result | Completed | Pass | API-REV-002: TR-001 resolved; returning to test-code review |
