# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases
- Work folder: `/private/tmp/api687` (clone, logs, scripts)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-24 14:30 | API-40 | Started | | Background, log `/private/tmp/api687/logs/API-40-fresh-build.log` |
| 2026-12-24 14:39 | API-40 | Checkpoint | | Everything passed up to the disk image: `hdiutil resize` failed (35, busy); packaging step repeated |
| 2026-12-24 14:42 | API-40 | Completed | Pass | Second packaging run complete: app, dmg, zip; verify steps passed |
| 2026-12-24 14:37 | API-20 | Started | | Earlier runs made in 1.5.21-beta.3, then this build on the same data |
| 2026-12-24 14:43 | API-20 | Checkpoint | | Usage unchanged, new call counted, sort by cost right; Team and restart still open |
| 2026-12-24 14:44 | API-14 | Started | | New e2e; two mistakes of the test itself corrected |
| 2026-12-24 14:47 | API-14 | Completed | Pass | Fails with the notice broken on purpose |
| 2026-12-24 14:48 | API-13 | Completed | Pass | Extended probe; fails with the sort before `5932b76a2f` |
| 2026-12-24 14:50 | API-10, API-11, API-12 | Started | | One run, two workers |
| 2026-12-24 14:53 | API-10, API-11, API-12 | Completed | Pass | 22 files, 73 tests; then the two files behind a switch, 3 tests |
| 2026-12-24 14:54 | API-21, API-22 | Started | | Browser with German locale, own proxy; page reads recorded in a second run |
| 2026-12-24 14:58 | API-21, API-22 | Completed | Pass | My quiet check first began too early; corrected and run again |
| 2026-12-24 15:00 | API-23 | Completed | Pass | No key value found; control found |
| 2026-12-24 15:02 | API-20 | Completed | Fail | Update and sort pass; earlier Team: API-F-001 and API-F-002 |
| 2026-12-24 15:06 | API-14 | Checkpoint | | Consumer suite of the changed helper, typecheck and a last run of the final file: Pass |
| 2026-12-24 15:07 | API-20 | Checkpoint | | Stored tokens without a price recorded beside what the pages said |

## Round 2

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-24 16:29 | API-40 | Started | | Background, log `/private/tmp/api687/logs/API-40-fresh-build.log` |
| 2026-12-24 16:31 | API-20, API-24 | Started | | Earlier runs made in the released app 1.5.21-beta.3 while the build runs |
| 2026-12-24 16:37 | API-40 | Completed | Pass | First try; app, dmg, zip; verify steps passed |
| 2026-12-24 16:43 | API-20, API-24 | Completed | Pass | Counts in Token tab, Team table and Token Statistics equal the database; same after a restart |
| 2026-12-24 16:42 | API-11, API-12, API-14 | Started | | One run, two workers |
| 2026-12-24 16:48 | API-11, API-12, API-14 | Completed | Pass | 21 files, 71 tests, 4m18s |
| 2026-12-24 16:48 | API-15, API-16 | Started | | With and without the fix |
| 2026-12-24 16:50 | API-15, API-16 | Completed | Pass | Both fail without the fix |
| 2026-12-24 16:52 | API-13 | Completed | Pass | Two tries failed to start: my empty home has no browser; Chrome named by its option |

## Round 3

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-24 23:20 | API-41 | Started | | Unchanged tests on `94f71da139`, to see the failure; log `/private/tmp/api687r3/logs/before.log` |
| 2026-12-24 23:25 | API-41 | Checkpoint | | Failure reproduced: 21 failed, 32 passed |
| 2026-12-24 23:26 | API-42, API-43 | Checkpoint | | Unchanged tests: API-42 passes, API-43 fails twice |
| 2026-12-24 23:33 | API-41 | Completed | Pass | 54 passed with the corrected tests |
| 2026-12-24 23:34 | API-42, API-43 | Completed | Pass | |
| 2026-12-24 23:42 | - | Checkpoint | | Typecheck at its baseline, test catalog, long-turn case without a gate: Pass |
