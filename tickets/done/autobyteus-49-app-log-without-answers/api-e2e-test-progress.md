# API/E2E Test Progress: autobyteus-49

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-23 06:40 | C-05 | Started | | app-pages server e2e in the background; log evidence/C-05-app-pages-e2e.log; scratch /tmp/aabl49-api-e2e-3Nm0oLfB |
| 2026-12-23 06:43 | C-06 | Completed | Pass | no new reciprocal folder pair; evidence/C-06-module-cycles.log |
| 2026-12-23 07:10 | C-05 | Completed | Pass | 14 files: folder run 55 passed, key-problem suite failed in its own setup (umask 0002), rerun alone under umask 022: 4/4; 2 live-gated files skipped |
| 2026-12-23 07:10 | API-01..04 | Started | | Studio real run, probe mode studio; log evidence/API-01-studio-run.log |
| 2026-12-23 07:12 | API-01..04 | Completed | Pass | 26 checks, 0 failed; evidence/API-01-studio-run.log |
| 2026-12-23 07:12 | API-05..06 | Started | | standalone host via devkit start; log evidence/API-05-standalone-run.log |
| 2026-12-23 07:13 | API-05..06 | Completed | Pass | 19 checks, 0 failed; Ctrl-C does not run onStop, same on base engine files (API-06-base-standalone-run.log); build restored |
| 2026-12-23 07:14 | API-07 | Started | | Studio journey with the server and workers on Electron 42.11.16's Node; log evidence/API-07-desktop-runtime-run.log |
| 2026-12-23 07:17 | API-07 | Completed | Pass | 27 checks, 0 failed; evidence/API-07-desktop-runtime-run.log |
