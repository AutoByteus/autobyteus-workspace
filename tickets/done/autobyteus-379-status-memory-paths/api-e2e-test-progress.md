# API/E2E Test Progress — autobyteus-379

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time (UTC) | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 05:49:23 | API-001, 002, 003 | Completed | Pass | Reused implementation checks; nothing run |
| 05:49:23 | API-004 | Started | | server build in the worktree |
| 05:49:48 | API-004 | Completed | Pass | evidence/API-04-server-build.log |
| 05:50:02 | API-005 | Started | | four vitest files, in autobyteus-server-ts |
| 05:50:20 | API-005 | Completed | Pass | evidence/API-05-search-hit-tests.log |
| 05:52:19 | DSR-E2E-012 | Completed | Pass | passes alone on the real build; fails on a deliberately broken one (evidence/DSR-E2E-012-broken-build.log) |
| 05:52:19 | DSR-E2E-001..012 | Started | | whole suite file on the restored build |
| 05:54:53 | DSR-E2E-001..012 | Completed | Pass | evidence/DSR-E2E-built-server-suite.log, DSR-E2E-status-answers.json |
| 05:55:20 | API-006 | Started | | server typecheck, test catalog check |
| 05:56:16 | API-006 | Completed | Pass | evidence/API-06-typecheck-catalog.log |
