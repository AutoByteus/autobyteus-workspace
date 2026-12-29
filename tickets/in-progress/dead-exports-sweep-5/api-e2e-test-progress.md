# API/E2E Test Progress · autobyteus-159 `dead-exports-sweep-5`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-29T22:45:15Z | API-01 | Started |  | head build, then base control dist |
| 2026-12-29T22:47:00Z | API-01 | Completed | Pass | 22 emitted files differ, all touched ones; 2 touched type-only files emit the same JS; base marker present |
| 2026-12-29T22:47:00Z | API-02 | Started |  | baseline of the fault suites, then M01-M16 and N01-N03 |
| 2026-12-29T22:51:47Z | API-02 | Completed | Pass | baseline 254 passed; M01-M16 and N01-N03 all caught, each by the same tests as recorded in SD-05; sources restored |
| 2026-12-29T22:52:27Z | API-03 | Started |  | stubbed GitHub journey, head and base |
| 2026-12-29T22:54:53Z | API-03 | Completed | Pass | head and base identical (80 lines): 13 steps incl. capture, backup, clash rollback, broken and non-package revisions |
| 2026-12-29T22:54:53Z | API-04 | Started |  | real public GitHub import on head and base |
| 2026-12-29T22:56:42Z | API-04 | Completed | Pass | real import of AutoByteus/autobyteus-agents identical on head and base: rev fd0a42d53e, 12 agents, 17 teams, 801 files, same hash |
| 2026-12-29T22:56:42Z | API-05 | Completed | Pass | head and base identical: _ folders hidden, first package wins a shared id, renamed template listed |
| 2026-12-29T22:56:42Z | API-06 | Started |  | autobyteus-158 probe parts passthrough, broken, leftovers on head and base |
| 2026-12-29T23:01:47Z | API-06 | Completed | Pass | 158 probe on head and base: 162 checks held on both sides; only watcher timings and timing-dependent feed counts differ (rerun twice, both sides vary) |
| 2026-12-29T23:03:58Z | API-07 | Started | - | notice probe written: nine steps including an edit during a running turn |
| 2026-12-29T23:06:34Z | API-07 | Completed | Pass | nine steps incl. busy edit, stop and continue: notices 0,1,1,2,2,3,3,4,4 on both sides; requests, frames, traces, seen versions and history identical (61 lines, 0 differences) |
| 2026-12-29T23:07:00Z | API-08 | Started | - | tar probe: 2 platforms x 5 tar setups x 4 installer operations, head and base |
| 2026-12-29T23:08:34Z | API-08 | Completed | Pass | 40 combinations: command choice, order, arguments, errors, install and staging state identical head and base; one base-side probe read error (ENOENT on the install folder) once in 36 base runs, not reproduced, cause not established; not a Windows run |
| 2026-12-29T23:13:13Z | API-09 | Completed | Pass | secret gate, artifact hygiene, licensing and test catalog over my commit |
