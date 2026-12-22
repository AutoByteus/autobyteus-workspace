# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch for raw probe output: `/private/tmp/ab896.iKkiYB` (removed at cleanup)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-22 06:45:13 | API-01..04 | Completed | Pass | reused IMP-02/03/04/05/06/08 on 90a1a027b9 |
| 2026-12-22 06:45:13 | MSP-896-2, MSP-896-3 | Started | | first run of the new cases, output /private/tmp/ab896.iKkiYB/run1 |
| 2026-12-22 07:01:45 | MSP-896-2 | Completed | Pass | run1 /private/tmp/ab896.iKkiYB/run1 (with the first MSP-896-3 version failing) |
| 2026-12-22 07:01:45 | MSP-896-3 | Checkpoint | | run1/run2: held Save released during member start -> node threw internally (API-08); run3 released after start: Pass |
| 2026-12-22 07:01:45 | API-05 | Started | | settings, New run and end-of-order cases together, output /private/tmp/ab896.iKkiYB/run4 |
| 2026-12-22 07:18:32 | MSP-896-2 | Completed | Pass | run4 |
| 2026-12-22 07:18:32 | MSP-896-3 | Completed | Pass | run4 |
| 2026-12-22 07:18:32 | API-05 | Completed | Pass | run4 all pass but MSP-83-1 (fixed wait, run6 6/6) and MSP-781-3 setup (SDK built, run5 pass) |
| 2026-12-22 07:18:32 | API-06 | Started | | Android: building debug APK (/private/tmp/ab896.iKkiYB/gradle.log) |
| 2026-12-22 07:21:28 | API-06 | Completed | Pass | Android app on own emulator; next: stop emulator and held stack, then API-07 gates |
| 2026-12-22 07:23:42 | API-07 | Completed | Pass | gates after the test edits |
| 2026-12-22 07:23:42 | API-08 | Completed | Pass | node race recorded, FU-896-05 |
| 2026-12-22 07:23:42 | API-09 | Completed | Pass | AC-007 docs review |
| 2026-12-22 07:23:42 | cleanup | Completed | | emulator, AVD, stacks, build outputs I made, scratch removed; next: commit documents and hand off |
