# API/E2E Test Progress — autobyteus-935

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, "Planned Cases"

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-26 11:05:34 | API-01 | Started |  | Linux VM: probes/api-series.sh <clone> … head full 30 (npm test, 30 in a row) |
| 2026-12-26 11:05:34 | API-07 | Started |  | macOS: npm test, 10 in a row |
| 2026-12-26 11:06:37 | API-09,API-10 | Started |  | macOS probe: base then change, 120 rounds |
| 2026-12-26 11:09:17 | API-09,API-10 | Completed | Recorded | API-09-macos-cancel-survivors.txt |
| 2026-12-26 11:09:31 | API-11 | Started |  | macOS: ts CI steps |
| 2026-12-26 11:11:39 | API-11 | Checkpoint |  | macOS part exit 0; Linux part after the Linux lane |
| 2026-12-26 11:12:07 | API-02 | Started |  | Linux VM: fresh clone, release job pack step |
| 2026-12-26 11:12:07 | API-09 | Started |  | Linux VM: leftover-program probe, base then change, 120 rounds |
| 2026-12-26 11:12:07 | API-11 | Checkpoint |  | Linux VM: ts CI steps and the named test 30 times |
| 2026-12-26 11:12:08 | API-02 | Completed | Recorded | API-02-linux-release-pack.txt |
| 2026-12-26 11:13:18 | API-09 | Completed | Recorded | API-09-linux-cancel-survivors.txt |
| 2026-12-26 11:15:37 | API-07 | Completed | Pass 10 runs, 0 bad | API-07-macos-full-runs.txt |
| 2026-12-26 11:15:37 | API-08 | Started |  | macOS: small delays, 40 seeds |
| 2026-12-26 11:20:01 | API-01 | Completed | Pass 30 runs, 0 bad | API-01-linux-full-runs.txt |
| 2026-12-26 11:20:01 | API-03 | Started |  | Linux VM: probes/api-series.sh <clone> … jitter probes/jitter.mjs, seeds 1 2 3 4 5 6 7 8 9 10 101 102 103 104 105 106 107 108 109 110 |
| 2026-12-26 11:25:08 | API-11 | Completed | Recorded | API-11-linux-go.txt, API-11-macos-go.txt |
| 2026-12-26 11:57:20 | API-03 | Completed | Pass 20 runs, 0 bad | API-03-linux-small-delays.txt |
| 2026-12-26 11:57:20 | API-04 | Started |  | Linux VM: base ae4dba9, 15 full runs and the same 20 seeds |
| 2026-12-26 12:18:46 | API-04 | Completed | Recorded | API-04-linux-base-control.txt |
| 2026-12-26 12:19:04 | API-05 | Started |  | Linux VM: forced delays (base and change) and broken behaviours |
| 2026-12-26 12:19:04 | API-06 | Started |  | Linux VM: two computer-engine runs at once, 5 pairs change, 2 pairs base |
| 2026-12-26 12:22:48 | API-05 | Completed | Recorded | API-05-linux-forced-and-broken.txt |
| 2026-12-26 12:22:48 | API-06 | Completed | Recorded | API-06-linux-two-runs.txt |
| 2026-12-26 12:54:28 | API-08 | Completed | Pass 40 runs, 0 bad | API-08-macos-small-delays.txt |
| 2026-12-26 12:55:16 | API-12 | Completed | Pass | recorded after the run (a read-only listing made while the series ran); API-12-no-release.txt |
