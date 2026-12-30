# API/E2E Test Progress · autobyteus-161 `dead-exports-sweep-6`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-30T04:27:14Z | API-01 | Started | - | build head, then the base control dist |
| 2026-12-30T04:30:27Z | API-01 | Completed | Pass | 31 of 2275 js differ; base-only markers present |
| 2026-12-30T04:30:27Z | REPO-01 | Started | - | five built standalone-host suites at head |
| 2026-12-30T04:33:01Z | REPO-01 | Completed | Pass | 5 files, 14 tests; fifth needed ANTIGRAVITY_CLI_COMMAND (my setup) |
| 2026-12-30T04:33:16Z | API-02 | Started | - | SD-05 faults on committed head; sources change while it runs |
| 2026-12-30T05:12:12Z | API-02 | Checkpoint | - | application restart at 05:08 UTC stopped the run at K03; skill-service.ts restored (was fault K03); K03 rerun |
| 2026-12-30T05:12:12Z | API-02 | Completed | Pass | 82 entries; base-caught faults all caught (head 46, base 42) |
| 2026-12-30T05:12:43Z | API-03 | Started | - | application packages journey, head then base |
| 2026-12-30T05:16:39Z | API-03 | Completed | Pass | 180 lines identical head/base, base proven by marker; first two runs replaced (wrong marker, then two probe mistakes) |
| 2026-12-30T05:16:39Z | API-09 | Started | - | folder installed twice |
| 2026-12-30T05:17:13Z | API-09 | Completed | Pass (same as base); pre-existing fault found | refused re-install unregisters the application; installing once more restores it with settings and data -> FU-010 |
| 2026-12-30T05:17:35Z | API-04 | Started | - | update pass on built server, head and base side by side; about 11 minutes |
| 2026-12-30T05:17:59Z | API-04 | Checkpoint | - | probe setup error (schema query one level short), fixed; restarted |
| 2026-12-30T05:26:04Z | API-04 | Completed | Pass | 53 lines; only a request counter differs |
| 2026-12-30T05:26:04Z | API-05 | Started | - | tool list notices, native run, head and base |
| 2026-12-30T05:31:21Z | API-05 | Checkpoint | - | first two runs did not test definition changes (baseline tools picked; S14 removed the MCP tool first); probe corrected |
| 2026-12-30T05:34:01Z | API-05 | Completed | Pass | 137 lines identical after trace-id normalisation; 8 notices, none where nothing changed |
| 2026-12-30T05:34:01Z | API-06 | Started | - | package update with edited agent, team and org |
| 2026-12-30T05:34:30Z | API-06 | Completed | Pass | 19 lines identical; all three definition kinds captured |
| 2026-12-30T05:34:30Z | API-07 | Started | - | skills, MCP server settings, media |
| 2026-12-30T05:35:07Z | API-07 | Checkpoint | - | probe query builder gave empty selections for MCP results (M2 M3 M7 M8 untested); fixed |
| 2026-12-30T05:36:05Z | API-07 | Completed | Pass | server probe 54 lines identical; 96 direct storage calls identical |
| 2026-12-30T05:38:32Z | REPO-02 | Started | - | MCP config service suite, fixture MCP server as the SQLite server |
| 2026-12-30T05:38:56Z | REPO-02 | Checkpoint | - | 3 cases could not connect: the fixture refuses the database path argument (my setup); wrapper added |
| 2026-12-30T05:39:17Z | REPO-02 | Completed | Pass | 3 passed, 1 skipped (Google) |
| 2026-12-30T05:42:28Z | API-08 | Started | - | gates on the evidence commit |
| 2026-12-30T05:42:54Z | API-08 | Completed | Pass | four gates exit 0; secret gate PASS on origin/personal..f5ef2dddd2 |
