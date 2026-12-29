# API/E2E Test Progress

Your own progress log while tests run. Read it first when picking the run back up. Only add rows.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases (same case IDs)

| Time (UTC) | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note |
| --- | --- | --- | --- | --- |
| 2026-12-29 08:28:17 | API-01 | Started |  | fresh clone /private/tmp/api1001.eMXzql/clone at b0404a0b01; log logs/API-01-fresh-build.log (started 09:23 CET) |
| 2026-12-29 08:28:17 | REU-01 | Completed | Pass | reused; basis evidence/REU-reuse-basis.txt |
| 2026-12-29 08:28:17 | REU-02 | Completed | Pass | reused; basis evidence/REU-reuse-basis.txt |
| 2026-12-29 08:28:17 | REU-03 | Completed | Pass | reused; basis evidence/REU-reuse-basis.txt |
| 2026-12-29 08:28:17 | REU-04 | Completed | Pass | reused; basis evidence/REU-reuse-basis.txt |
| 2026-12-29 08:28:17 | REU-05 | Completed | Pass | reused; basis evidence/REU-reuse-basis.txt |
| 2026-12-29 08:30:15 | API-01 | Completed | Pass | evidence/API-01-fresh-build.txt |
| 2026-12-29 08:32:57 | NL-01..NL-14 | Started |  | desktop probe run 1 in the clone; output /private/tmp/api1001.eMXzql/out/NL-run1; log /private/tmp/api1001.eMXzql/logs/NL-run1.log |
| 2026-12-29 08:43:52 | NL-01..NL-14 | Completed | Fail | run 1: 10 pass; NL-02, NL-03, NL-06, NL-14 failed on my probe's steps or expectation (see report); output /private/tmp/api1001.eMXzql/out/NL-run1 |
| 2026-12-29 08:43:52 | NL-01..NL-14 | Started |  | run 2; output /private/tmp/api1001.eMXzql/out/NL-run2; log /private/tmp/api1001.eMXzql/logs/NL-run2.log |
| 2026-12-29 08:46:32 | NL-01..NL-14 | Completed | Fail | run 2: 13 pass; NL-03 failed on my menu assertion (the row menu shows actions only); output /private/tmp/api1001.eMXzql/out/NL-run2 |
| 2026-12-29 08:46:32 | NL-01..NL-14 | Started |  | run 3; output /private/tmp/api1001.eMXzql/out/NL-run3; log /private/tmp/api1001.eMXzql/logs/NL-run3.log |
| 2026-12-29 08:51:07 | NL-01..NL-14 | Completed | Fail | run 3: 13 pass; NL-03 failed reopening the collapsed sidebar (wrong control in my probe); output /private/tmp/api1001.eMXzql/out/NL-run3 |
| 2026-12-29 08:51:07 | NL-01..NL-14 | Started |  | run 4; output /private/tmp/api1001.eMXzql/out/NL-run4; log /private/tmp/api1001.eMXzql/logs/NL-run4.log |
| 2026-12-29 08:53:45 | NL-01..NL-14 | Completed | Pass | run 4: all 14 pass; evidence/NL-run4-summary.txt, NL-run4-result.json, NL-*.png |
| 2026-12-29 08:56:26 | DOC-01 | Completed | Pass | evidence/DOC-01-developer-commands.txt |
| 2026-12-29 08:56:38 | MSP-1001-1 | Started |  | phone bundle build then the case; output /private/tmp/api1001.eMXzql/out/MSP-run1; logs /private/tmp/api1001.eMXzql/logs/MSP-build.log, MSP-run1.log |
| 2026-12-29 08:59:01 | MSP-1001-1 | Completed | Pass | run 1: list in Chinese and English rows as required |
| 2026-12-29 08:59:01 | MSP-1001-1 | Started | - | run 2: tighter header assertions, Configure loaded before its screenshot |
| 2026-12-29 09:00:00 | MSP-1001-1 | Completed | Pass | run 2: list and Configure header in Chinese, English list unchanged |
| 2026-12-29 09:03:05 | COMP-01 | Started | - | temporary probe, stand-in engine and docker |
| 2026-12-29 09:04:00 | COMP-01 | Completed | Pass | list and restart question name the application in Chinese and English; no real docker call |
| 2026-12-29 09:04:21 | REG-01 | Started | - | test:e2e:application-full-mode |
| 2026-12-29 09:08:04 | REG-01 | Completed | Fail | exit 1 |
| 2026-12-29 09:08:04 | REG-02 | Started | - | test:e2e:application-header-and-links |
| 2026-12-29 09:09:39 | REG-02 | Completed | Pass | exit 0 |
| 2026-12-29 09:09:39 | REG-03 | Started | - | test:e2e:application-listing |
| 2026-12-29 09:13:33 | REG-03 | Completed | Fail | exit 1 |
| 2026-12-29 09:13:33 | REG-04 | Started | - | test:e2e:application-configuration |
| 2026-12-29 09:14:01 | REG-04 | Completed | Pass | exit 0 |
| 2026-12-29 09:30:02 | NL-01..NL-15 | Started | - | desktop probe run 5 (adds NL-15) |
| 2026-12-29 09:32:32 | NL-01..NL-15 | Completed | Pass | run 5: all 15 pass |
| 2026-12-29 09:34:47 | NL-01..NL-15 | Started | - | run 6: probe fixed (screenshots wait for dialog fade-ins; newer-version case now waits for the Agents page itself before reading it) |
| 2026-12-29 09:37:39 | NL-01..NL-15 | Completed | Pass | run 6: 15 of 15, but the stop-question pictures were taken before the dialog appeared |
| 2026-12-29 09:37:39 | NL-01..NL-15 | Started | - | run 7: screenshots wait until no transition is running |
| 2026-12-29 09:40:19 | NL-01..NL-15 | Completed | Pass | run 7: 15 of 15, stop question pictured |
| 2026-12-29 09:40:19 | NL-01..NL-15 | Started | - | run 8: final run, newer-version case scrolls to the renamed group |
| 2026-12-29 09:43:06 | NL-01..NL-15 | Completed | Fail | run 8: 14 of 15; the Agents page case read the page before it loaded (the probe's wait was satisfied by the sidebar) |
| 2026-12-29 09:43:06 | NL-01..NL-15 | Started | - | run 9: waits are on the page's own content in the Agents, Agent Teams and unreadable-list cases |
| 2026-12-29 09:45:56 | NL-01..NL-15 | Completed | Pass | run 9: 15 of 15; all 36 pictures looked at |
| 2026-12-29 09:46:28 | NL-run10 | Started | - | desktop language probe once more, to check it is stable |
| 2026-12-29 09:48:46 | NL-run10 | Completed | Pass | exit 0 |
| 2026-12-29 09:48:46 | REG-05 | Started | - | existing phone application cases |
| 2026-12-29 09:53:21 | REG-05 | Completed | Fail | exit 1 |
| 2026-12-29 09:53:21 | REG-01 | Started | - | test:e2e:application-full-mode, third run (unpatched) |
| 2026-12-29 09:54:52 | REG-01 | Completed | Pass | exit 0 |
| 2026-12-29 09:54:52 | REPO-01 | Started | - | server end-to-end folders for applications |
| 2026-12-29 10:05:22 | REPO-01 | Completed | Fail | exit 1 |
| 2026-12-29 10:06:55 | REPO-01 | Started | - | rerun of the 4 files that lacked the Brief Studio package |
| 2026-12-29 10:07:47 | REPO-01 | Completed | Pass | exit 0 |
| 2026-12-29 10:07:47 | REG-05 | Started | - | rerun of the Computer Desk phone cases (devkit command now linked) |
| 2026-12-29 10:09:41 | REG-05 | Completed | Fail | exit 1 |
| 2026-12-29 10:10:47 | REG-05 | Started | - | MSP-986-9 alone, repeat 1 |
| 2026-12-29 10:11:34 | REG-05 | Completed | Pass | MSP-986-9 repeat 1: exit 0 |
| 2026-12-29 10:11:34 | REG-05 | Started | - | MSP-986-9 alone, repeat 2 |
| 2026-12-29 10:12:55 | REG-05 | Completed | Pass | MSP-986-9 repeat 2: exit 0 |
| 2026-12-29 10:12:55 | REG-05 | Started | - | MSP-986-9 alone, repeat 3 |
| 2026-12-29 10:14:21 | REG-05 | Completed | Pass | MSP-986-9 repeat 3: exit 0 |
| 2026-12-29 10:26:40 | NL-01..NL-15 | Started | - | round 2, run 11: searches by Garden Planner from the full list; removed application's run asserted |
| 2026-12-29 10:29:09 | NL-01..NL-15 | Completed | Pass | run 11: exit 0 |
| 2026-12-29 10:29:09 | CTRL-01 | Started | - | control in the scratch clone: manifest name removed from both searches; NL-06 and NL-07 must fail |
| 2026-12-29 10:31:23 | CTRL-01 | Completed | Pass | probe exit 1; failed cases: NL-06,NL-07 |
