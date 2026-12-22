# API/E2E Test Progress — autobyteus-912

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, "Planned Cases"

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-22 13:06:06 | API-01 | Started |  | KeyVault.spec.ts with 2 new cases |
| 2026-12-22 13:07:22 | API-01 | Completed | Pass | 22/22; mutation check: both new cases fail under their mutation |
| 2026-12-22 13:07:22 | API-06 | Started |  | web typecheck in background |
| 2026-12-22 13:08:56 | API-06 | Completed |  | see log |
| 2026-12-22 13:09:33 | API-06 | Completed | Pass | production 0, test-file errors 85 = baseline |
| 2026-12-22 13:10:08 | E2E-01 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:10:29 | E2E-01 | Completed | Fail | 96 checks, 6 failed |
| 2026-12-22 13:10:29 | E2E-02 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:10:45 | E2E-02 | Completed | Pass | 19 checks, 0 failed |
| 2026-12-22 13:10:45 | E2E-03 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:10:52 | E2E-03 | Completed | Pass | 15 checks, 0 failed |
| 2026-12-22 13:10:52 | E2E-04 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:10:55 | E2E-04 | Completed | Pass | 8 checks, 0 failed |
| 2026-12-22 13:10:55 | E2E-05 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:10:59 | E2E-05 | Completed | Pass | 6 checks, 0 failed |
| 2026-12-22 13:10:59 | E2E-06 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:11:22 | E2E-06 | Completed | Pass | 11 checks, 0 failed |
| 2026-12-22 13:12:20 | E2E-01 | Checkpoint |  | first run failed on a probe measurement (li vs inner box) at phone width; measure fixed, rerunning with E2E-07 |
| 2026-12-22 13:12:56 | E2E-01 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:13:21 | E2E-01 | Completed | Pass | 96 checks, 0 failed |
| 2026-12-22 13:13:21 | E2E-07 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:13:45 | E2E-07 | Completed | Pass | 6 checks, 0 failed |
| 2026-12-22 13:14:27 | E2E-07 | Started |  | addkey-probe.mjs |
| 2026-12-22 13:14:50 | E2E-07 | Completed | Pass | 6 checks, 0 failed |
| 2026-12-22 13:15:25 | E2E-07 | Checkpoint |  | the second E2E-07 entry pair ran on the base components (29e970cd9c), then restored |
| 2026-12-22 13:15:25 | E2E-01 | Checkpoint |  | rerun passed 96/96 |
| 2026-12-22 13:15:37 | DESK-01 | Started |  | fresh clone, install, desktop build in /private/tmp/ab912-7k3q/desk (log desk-build.log) |
| 2026-12-22 13:24:43 | DESK-01 | Checkpoint |  | build exit 0 at 13:23; instance iso-58529-c336 running; driving it now |
| 2026-12-22 13:25:14 | DESK-01 | Completed | Pass | 6/6 in the isolated app; instance stopped, data root removed |
| 2026-12-22 13:26:18 | API-08 | Started |  | gates on 352462510d |
| 2026-12-22 13:26:36 | API-08 | Completed | Pass | guards, catalog, licensing, hygiene, module cycles all rc=0 |
