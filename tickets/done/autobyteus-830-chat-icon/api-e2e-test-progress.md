# API/E2E Test Progress — autobyteus-830

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases. Times are CET.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-13 20:25 | API-04 | Started | — | ui e2e; load 29.98 32.11 33.20 |
| 2026-12-13 20:27 | API-04 | Checkpoint | rc=1 | API-04-ui log written; review before recording the result. |
| 2026-12-13 20:29 | API-04 | Started | — | diagnosis of UI-80-02 alone, cold Vite cache; load 14.87 29.34 32.41 |
| 2026-12-13 20:31 | API-04 | Checkpoint | rc=1 | API-04-diag-cold (diagnosis) |
| 2026-12-13 20:31 | API-04 | Started | — | diagnosis of UI-80-02 alone, warm Vite cache; load 8.05 22.06 29.11 |
| 2026-12-13 20:31 | API-04 | Checkpoint | rc=0 | API-04-diag-warm (diagnosis) |
| 2026-12-13 20:33 | API-04 | Started | — | ui e2e; load 17.37 20.31 27.62 |
| 2026-12-13 20:34 | API-04 | Checkpoint | rc=1 | API-04-ui-r2 log written; review before recording the result. |
| 2026-12-13 20:35 | API-04 | Started | — | diagnosis of the dot in UI-789-01 alone; load 42.46 31.18 31.09 |
| 2026-12-13 20:36 | API-04 | Checkpoint | rc=1 | API-04-diag-dot-1 (diagnosis) |
| 2026-12-13 20:36 | API-04 | Started | — | diagnosis of the dot in UI-789-01 alone; load 30.31 31.66 31.39 |
| 2026-12-13 20:37 | API-04 | Checkpoint | rc=0 | API-04-diag-dot-2 (diagnosis) |
| 2026-12-13 20:37 | API-04 | Started | — | ui e2e; load 38.29 33.65 32.15 |
| 2026-12-13 20:38 | API-04 | Checkpoint | rc=0 | API-04-ui-r3 log written; review before recording the result. |
| 2026-12-13 20:39 | API-04 | Started | — | ui e2e; load 57.71 42.51 35.82 |
| 2026-12-13 20:40 | API-04 | Checkpoint | rc=1 | API-04-ui-r4 log written; review before recording the result. |
| 2026-12-13 20:40 | API-04 | Started | — | diagnosis run of the UI suite; load 57.42 47.66 38.50 |
| 2026-12-13 20:41 | API-04 | Checkpoint | rc=1 | API-04-diag-hover (diagnosis) |
| 2026-12-13 20:41 | API-04 | Started | — | diagnosis of the dot in UI-789-01 alone; load 51.47 47.78 39.22 |
| 2026-12-13 20:42 | API-04 | Checkpoint | rc=1 | API-04-diag-colour (diagnosis) |
| 2026-12-13 20:43 | API-04 | Started | — | diagnosis of the dot in the abort probe; load 31.36 42.96 38.20 |
| 2026-12-13 20:43 | API-04 | Checkpoint | rc=0 | API-04-diag-abort (diagnosis) |
| 2026-12-13 20:44 | API-04 | Started | — | ui e2e; load 32.52 41.93 38.15 |
| 2026-12-13 20:45 | API-04 | Checkpoint | rc=1 | API-04-ui-r5 log written; review before recording the result. |
| 2026-12-13 20:45 | API-04 | Started | — | diagnosis of the dot in UI-789-01 alone; load 44.22 42.77 38.72 |
| 2026-12-13 20:45 | API-04 | Checkpoint | rc=1 | API-04-diag-colour2 (diagnosis) |
| 2026-12-13 20:46 | API-04 | Started | — | diagnosis of the dot in UI-789-01 alone; load 51.13 45.10 39.85 |
| 2026-12-13 20:46 | API-04 | Checkpoint | rc=1 | API-04-diag-mouse (diagnosis) |
| 2026-12-13 20:47 | API-04 | Started | — | ui e2e; load 65.10 50.29 42.18 |
| 2026-12-13 20:48 | API-04 | Checkpoint | rc=0 | API-04-ui-r6 log written; review before recording the result. |
| 2026-12-13 20:48 | API-05 | Started | — | phone e2e; load 72.63 55.59 44.85 |
| 2026-12-13 20:48 | API-05 | Checkpoint | rc=0 | API-05-phone log written; review before recording the result. |
| 2026-12-13 20:49 | API-03 | Started | — | fresh clone; load 46.30 51.31 43.85 |
| 2026-12-13 20:49 | API-03 | Checkpoint | exit 0 | log written; review before recording. |
| 2026-12-13 20:49 | API-06 | Started | — | iOS Simulator Safari; load 38.41 48.60 43.15 |
| 2026-12-13 21:05 | API-06 | Started | — | iOS Simulator Safari; load 242.87 282.48 242.51 |
| 2026-12-13 21:05 | API-06 | Checkpoint | script ended | facts and screenshots written; review before recording. |
| 2026-12-13 21:07 | API-07 | Started | — | Android emulator Chrome; load 226.33 271.76 242.66 |
| 2026-12-13 21:07 | API-03 | Completed | Pass | 255 passed | 42 skipped, package valid, no secrets, checksum OK (published SDK 0.4.1) |
| 2026-12-13 21:07 | API-04 | Completed | Pass | 9/9 from a cold cache (run r6) after four causes proven and fixed |
| 2026-12-13 21:07 | API-05 | Completed | Pass | 1/1 |
| 2026-12-13 21:07 | API-06 | Completed | Pass | iOS Safari, six states |
| 2026-12-13 21:08 | API-07 | Checkpoint | script ended | facts and screenshots written; review before recording. |
| 2026-12-13 21:09 | API-07 | Completed | Pass | Android Chrome 124, six states; cleanup done |
| 2026-12-14 04:23 | API-08 | Started | — | round 2; fresh clone of 78c7186c83, the SDK workflow's verify steps; load 53.46 33.58 28.57 at the test step |
| 2026-12-14 04:24 | API-08 | Completed | Fail | runner failure reproduced: devkit 114/116, the same two cases; cause probe passes with the old minimum (rows for round 2 written from the log headers) |
| 2026-12-14 04:28 | API-09 | Completed | Pass | guard alone fails exactly the two cases on the pre-release tree; catches a fixed version in a spawned CLI in both files |
| 2026-12-14 04:34 | API-10 | Started | — | fresh clone of 8387649a94 (8 GB repository, clone first) |
| 2026-12-14 04:40 | API-10 | Completed | Pass | all seven steps green on 8387649a94; step 6 rerun with a real pnpm 10.28.2 after the corepack shim failure (cause reproduced) |
| 2026-12-14 04:42 | API-11 | Completed | Pass | version step 9.9.9 in the scratch clone: 15, 48, 117, 13 and verify green |
| 2026-12-14 04:42 | API-12 | Completed | Pass | hygiene and licensing on 8bb5f3ead7; scratch folder and temp folders removed |
| 2026-12-14 04:44 | API-12 | Checkpoint | exit 0 | the tag run's verify --tag application-sdk-v0.4.2 also passes; no tag created |
| 2026-12-14 05:20 | API-13 | Started | — | round 3; own v1.5.17-beta.1 node and phone bundle, delivery's release file; load 19.64 29.50 29.73 |
| 2026-12-14 05:20 | API-13 | Completed | Fail | unchanged suite passed once; with the last reply delayed 5 s it fails as delivery's did |
| 2026-12-14 05:20 | API-14 | Started | — | fixed phone suite, three runs; load 44.31 34.87 31.71 |
| 2026-12-14 05:21 | API-14 | Completed | Pass | 3 of 3, load 44 to 52 |
| 2026-12-14 08:24 | API-17 | Completed | Pass | round 4 (rows written after the runs; times are each log's last write); delivered test fails with a 3 s late scroll, fixed test passes; load 67 to 70 |
| 2026-12-14 08:26 | API-18 | Completed | Pass | phone 1/1, ui 9/9 on stable 1.5.16; load 38 to 52 |
| 2026-12-14 08:26 | API-15 | Completed | Pass | typecheck; 254 passed, 42 skipped |
| 2026-12-14 08:28 | API-19 | Completed | Pass | 72 px mutant and published 1.2.1 fail as expected |
| 2026-12-14 08:32 | API-16 | Completed | Pass | Proofline ci and release blocks on Linux; a first try with pipefail (not the runner's shell) ended 141 and was discarded |
| 2026-12-14 08:37 | API-20 | Completed | Pass | "Show" on desktop, narrow, Full screen, 360x640 |
| 2026-12-14 08:45 | API-21 | Completed | Pass | Android 15 emulator |
| 2026-12-14 08:48 | API-22 | Checkpoint | rc=1 | my probe counted a fixed or invisible element as first content; corrected, whole case rerun |
| 2026-12-14 08:49 | API-22 | Completed | Pass | 0.3.0 against 0.3.1 on four surfaces |
