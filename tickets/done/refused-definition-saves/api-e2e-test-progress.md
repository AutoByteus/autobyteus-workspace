# API/E2E Test Progress · autobyteus-158 `refused-definition-saves`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-29T18:47:22Z | build | Started |  | server build at HEAD, then the base-control dist |
| 2026-12-29T18:50:41Z | API-01 | Started |  | probe part leftovers, head and base side by side |
| 2026-12-29T18:55:12Z | API-01 | Completed | Pass | head 30/30 checks; base fails 22; feed and overlap parts explain the team change-feed messages (transient staging folder read during a save) |
| 2026-12-29T18:55:12Z | API-02 | Started |  | probe part broken, head and base |
| 2026-12-29T18:56:22Z | API-02 | Completed | Pass | head 118/118; base refuses the same saves with conflict, does-not-exist or ENOENT (38 checks not held) |
| 2026-12-29T18:56:26Z | API-03 | Started |  | probe part passthrough, head and base |
| 2026-12-29T18:57:08Z | API-03 | Completed | Pass | head and base output identical after the which-code line, 14/14 checks on each |
| 2026-12-29T18:58:17Z | API-04 | Started |  | web probe: explore run first, then the journey |
| 2026-12-29T19:01:45Z | API-04 | Completed | Pass | web journey 19/19 checks: Org banner keeps message and draft through list reload, Team toast shows path and reason (closes ~3.4 s, FU-003), repair then save works |
| 2026-12-29T19:04:32Z | API-05 | Completed | Pass | TDG-007/008 added; head 8/8; base-source control: TDG-007 and TDG-008 fail (leftover stage folders; DEFINITION_REVISION_CONFLICT), 6 pass; sources restored |
| 2026-12-29T19:13:59Z | API-06 | Started |  | typechecks done on the committed test content; now the gates on the committed head |
| 2026-12-29T19:16:00Z | API-06 | Completed | Pass | both typechecks at baseline; cycle check, test catalog, secrets, gitleaks, hygiene, licensing exit 0 on dfa67d2668 |
