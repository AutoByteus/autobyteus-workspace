# API/E2E Test Progress · autobyteus-150 `dead-exports-sweep-3`

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md), "Planned Cases"

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-22T17:30:17Z | API-01 | Started |  | Before/after journey on the built server. Row written at 17:36Z from the run times; this log did not exist yet when the case started. |
| 2026-12-22T17:33:45Z | API-01 | Completed | Pass | candidate = base (0 differing fields); mutant control differs in 3 fields as expected. Row written at 17:36Z. |
| 2026-12-22T17:34:29Z | API-02 | Started |  | vitest: 3 unit paths not run by the implementer, isolated env, from autobyteus-server-ts |
| 2026-12-22T17:34:39Z | API-02 | Completed | Pass | 3 files passed |
| 2026-12-22T17:34:39Z | API-03 | Started |  | org-follows-definition.e2e (built server, scripted AGY); log /tmp/api150/API-03.log |
| 2026-12-22T17:35:20Z | API-03 | Completed | Pass | 6 tests passed |
| 2026-12-22T17:35:20Z | API-04 | Started |  | agy-skill-update-notice-roots.e2e (about 3 min; scripted AGY, controlled GitHub); log /tmp/api150/API-04.log |
| 2026-12-22T17:37:04Z | API-04 | Completed | Pass | 3 tests passed |
| 2026-12-22T17:37:04Z | API-05 | Started |  | fetch origin/personal; search incoming commits and the tree for users of the removed names |
| 2026-12-22T17:37:16Z | API-05 | Completed | Pass | origin/personal 9e5503e2d7, only tickets/ changed; no user of a removed name on HEAD |
| 2026-12-22T17:38:24Z | API-06 | Started |  | commit the evidence, then cycle check, hygiene, licensing, catalog and secret gate on that commit |
| 2026-12-22T17:39:34Z | API-06 | Completed | Pass | cycle check, catalog, licensing, hygiene and secret gate exit 0 at 4d0913215e (secret gate rerun with gitleaks on PATH) |
| 2026-12-22T17:41:16Z | API-07 | Started |  | broken agent.md / team.md reported the same, base and candidate |
| 2026-12-22T17:42:40Z | API-07 | Completed | Pass | candidate = base |
