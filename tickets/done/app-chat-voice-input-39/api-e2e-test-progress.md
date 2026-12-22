# API/E2E Test Progress: autobyteus-39

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch (outside the repository): `/home/ryan-ai/hdd_drive/ab39-e2e` (`clone/`, `scripts/`, `logs/`, `audio/`)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-22 19:20 | API-00 | Started | | container build in the background, log `ab39-e2e/logs/desktop-build.log` |
| 2026-12-22 19:23 | (setup) | Checkpoint | | private PipeWire server running (`scripts/audio-stack.sh`), virtual mic `ab39mic` carries the synthesized sentence |
| 2026-12-22 19:40 | API-00 | Completed | Pass | container build exit 0 at a33b82c655; log ab39-e2e/logs/desktop-build.log |
| 2026-12-22 19:40 | API-01..03 | Started | | browser probe (updated file), output ab39-e2e/logs/browser-probe-1 |
| 2026-12-22 19:45 | API-04 | Started | | isolated desktop instance from ab39-e2e/app (scripts/app.sh), display :99 |
| 2026-12-22 19:52 | API-01..03 | Completed | Pass | VI-01..VI-15 pass, unexpectedBrowserErrors []; VI-15 fails when the late-stream release is broken (negative control) |
| 2026-12-22 20:08 | API-04 | Completed | Pass | run 3, ab39-e2e/logs/journey-lr (runs 1-2 failed on the test script: narrow window, then typing before the chat switched) |
| 2026-12-22 20:09 | API-05 | Started | | D-03..D-07 of run 3 passed; next refusals, isolation, AC-003 toggle, log search |
| 2026-12-22 20:25 | API-05 | Completed | Pass | ab39-e2e/logs/refusals (R-01..R-08; run1 failed only on my expected error name), logs/toggle (AC-003), app-data search: only sent text |
| 2026-12-22 20:25 | API-06 | Started | | links probe at base e19bc82c07, ab39-e2e/base |
| 2026-12-22 20:35 | API-06 | Completed | Pass | base fails identically: HL-01..HL-15 recorded, closing count 2 (pre-existing, FU-004) |
| 2026-12-22 20:35 | API-07 | Started | | |
| 2026-12-22 20:35 | API-07 | Completed | Pass | evidence/API-07-gates.log |
| 2026-12-22 20:40 | API-08 | Not run | Not Tested | not needed, see investigation |
| 2026-12-22 20:40 | API-09 | Completed | Pass | evidence/API-09-docs-excerpt.txt |
| 2026-12-22 20:29 | (note) | Correction | | the times on the rows from 19:45 to the one above were estimated, not read from the clock, and some run ahead of it; the result files carry the real start and finish times |
| 2026-12-22 20:50 | API-R3 (merged tree) | Completed | Fail (outside this change) | architecture folder: 80 pass, only the NAS-86 guard fails; time is the run start, row added after |
| 2026-12-22 20:52 | API-R3 (base control) | Completed | Fail | the same [NAS-86] with server and scripts as at base 6303ae9239; time is the run start, row added after |
| 2026-12-22 20:53 | round 2 | Completed | Pass | API-REV-002 |
