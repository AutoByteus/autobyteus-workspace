# API/E2E Test Progress: configure-switches-running-98

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-27 00:04 | plan | Completed | | Investigation written and committed next; no case has run yet. Next: reused results, then the server build and API-09. |
| 2026-12-27 00:05 | API-14 | Started | | SV-07 alone first (-t), then the whole switch file; build 30f745dc2f |
| 2026-12-27 00:09 | API-14 | Checkpoint | | SV-07 alone passed; now the whole switch file in batch A |
| 2026-12-27 00:09 | API-09 | Started | | batch A: one vitest run, 2 file workers, log /home/ryan-ai/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-09b | Started | | batch A: one vitest run, 2 file workers, log /home/ryan-ai/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-10 | Started | | batch A: one vitest run, 2 file workers, log /home/ryan-ai/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:33 | API-09 | Completed | Pass | batch A: the five Configure-saving files and the conversation file passed (CONV-03 passed) |
| 2026-12-27 00:33 | API-09b | Completed | Pass | batch A: CONV-C01 passed on the real Codex program |
| 2026-12-27 00:33 | API-10 | Checkpoint | | batch A: EIS 2 passed; 4 start-up timeouts with two files at a time; rerunning alone in batch B |
| 2026-12-27 00:33 | API-14 | Checkpoint | | batch A: SV-07 passed in the whole file; SV-06 failed on my fixture change (leaves[0]); corrected, rerunning in batch B |
| 2026-12-27 00:33 | API-10 | Started | | batch B: the three start-up and shutdown files alone, one at a time |
| 2026-12-27 00:33 | API-14 | Started | | batch B: the whole switch file with the corrected SV-06 |
| 2026-12-27 00:47 | API-14 | Completed | Pass | batch B: the whole switch file 19 of 19, SV-07 and the corrected SV-06 included |
| 2026-12-27 00:47 | API-10 | Checkpoint | | batch B (alone): the busy-run server case passed; three start-up limits still exceeded; timing start-up on this and base builds |
| 2026-12-27 01:11 | API-10 | Completed | Pass | start-up limits exceeded on this host also on base (first start 85-120 s; FU-004); with lengthened limits 4 of 4 pass |
| 2026-12-27 01:21 | API-26 | Started | | MSP-98-1 through test:e2e:mobile-shell (started 01:12) |
| 2026-12-27 01:21 | API-26 | Checkpoint | | that run failed: no mobile-application-menu-button within 30 s after opening the application; cause not yet known, reproducing the case alone with a screenshot |
| 2026-12-27 01:32 | API-26 | Completed | Pass | MSP-98-1 through test:e2e:mobile-shell; the first attempt failed on my case's static page |
