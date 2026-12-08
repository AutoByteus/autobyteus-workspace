# API/E2E Test Progress — autobyteus-101

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 11:10 | API-01 | Started | | whole server E2E in the background (`/tmp/api101/logs/server-e2e.log`) |
| 11:17 | API-02 | Started | | guards and audit |
| 11:17 | API-02 | Completed | Pass | |
| ~12:10 | API-01 | Completed | Not Tested | stopped at the founder's decision FDR-101-1 (this ticket only); no process left |
| 12:12 | API-03 | Started | | boundary probe run 1 (interrupted by the user mid-run; it finished: 80/82 and a probe crash) |
| 13:01 | API-03 | Checkpoint | | run interrupted before cleanup; root `/private/tmp/api101/p1` removed by exact name |
| 13:01 | API-03 | Checkpoint | | run 2: 107/113, failures in the probe's own checks (C parse, E check stricter than the design) |
| 13:03 | API-03 | Completed | Pass | run 3: 113/113, root removed |
| 13:04 | API-06 | Started | | 87 import-selected web spec files |
| 13:06 | API-06 | Completed | Pass | 802 tests |
| 13:06 | API-07 | Started | | 79 import-selected server spec files |
| 13:08 | API-07 | Completed | Pass | 804 passed, 11 skipped by gates |
| 13:08 | API-04 | Checkpoint | | `build:mobile-web` (13:08:50–13:09:17, exit 0) |
| 13:09 | API-04 | Started | | MSP-101-1..4 run 1 |
| 13:10 | API-04 | Checkpoint | | all four cases Pass; probe Fail on cold `nuxt dev` lines while MSP-101-4 warmed it; case fixed to know them only while warming |
| 13:11 | API-04 | Started | | run 2 |
| 13:12 | API-04 | Completed | Pass | `mobile-shell probe: Pass`, cleanup clean |
| — | API-05 | Completed | Not Tested | founder's decision FDR-101-1 |
| — | API-08 | Completed | Pass | stale-test search, every layer |
