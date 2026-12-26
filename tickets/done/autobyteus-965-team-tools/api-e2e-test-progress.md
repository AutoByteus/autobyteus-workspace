# API/E2E Test Progress: autobyteus-965

- Execution coverage report: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/api-e2e-execution-coverage-report.md
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Times are UTC.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-26 14:42:27 | BLD-01 | Completed | Pass | fresh clone /private/tmp/api965/fresh at 556c2ff1e1; exit 0; evidence/API-BLD-01-fresh-build.log |
| 2026-12-26 14:42:27 | TT-run | Started |  | team-tools-in-runs + package-personal-settings + application-team-tools in the clone |
| 2026-12-26 15:06:50 | TT-run | Completed | Fail (test side) | run 1: 18 passed, 3 failed on wrong test assumptions (teammate delegation; app Team not writable; app refused at admission); evidence/API-TT-run1-first-failures.log |
| 2026-12-26 15:06:50 | TT-01..TT-09 | Completed | Pass | 10/10 in run 2; evidence/API-TT-final-runs.log, API-TT-team-runs-receipt.json |
| 2026-12-26 15:06:50 | PK-01..02 | Completed | Pass | 8/8 in run 1; evidence/API-TT-final-runs.log, API-PK-package-settings-receipt.json |
| 2026-12-26 15:06:50 | APP-01..04 | Completed | Pass | 4/4 in run 8 after correcting the plan (app-started runs never follow tool changes; app Team writable only when also an agent package); evidence/API-TT-final-runs.log, API-APP-application-receipt.json |
| 2026-12-26 15:06:50 | PRB-01 | Completed | Pass | parity: app-started run misses the agent's own tool change too; next run has it; evidence/API-PRB-01-application-run-tool-changes.log |
| 2026-12-26 15:07:08 | RT-01..RT-06 (RTT-01..03) | Started |  | real claude, codex, grok, dsh, native, agy on the real server with a scripted local model |
| 2026-12-26 15:58:53 | RT-01..RT-06 (RTT-01..03) | Completed | Pass | 18/18 in run 6 (claude, codex, grok, deepseek, native, antigravity); runs 1-5 were test-script faults (see investigation); evidence/API-RTT-real-runtimes.log, API-RTT-real-runtimes-receipt.json |
| 2026-12-26 15:58:53 | PRB-02 | Completed | Pass | Claude Code keeps an agent's own removed tool listed too and refuses the call; evidence/API-PRB-02-claude-removed-tool.log |
| 2026-12-26 15:59:24 | REPO-01..02 | Started |  | server unit (642 files) and integration (82 files) of the picked groups, after test:integration:prepare |
| 2026-12-26 16:11:28 | REPO-01..02 | Completed | Pass: 707 files passed, 17 skipped; 6372 tests passed, 60 skipped; exit 0 (evidence/API-REPO-unit-integration.log) |  |
| 2026-12-26 16:12:13 | REPO-03 | Started |  | server E2E files of the picked groups (179) with free scripted gates, in the fresh clone |
| 2026-12-26 17:32:16 | REPO-03 | Completed | Pass: run 1 of 179 files had 1 stale expectation (fixed) and 5 files stopped by SECRET_VAULT_LOCKED; all 6 pass one at a time; 63 files skipped by paid-provider gates (evidence/API-REPO-e2e.log) |  |
| 2026-12-26 17:32:16 | GATE-01 | Started |  | server typecheck, test catalog, licensing, hygiene, module cycles |
| 2026-12-26 17:35:36 | J-01 | Started |  | isolated instance of the fresh build (BLD-01), driven through its control port |
| 2026-12-26 17:37:50 | J-01 | Completed | Pass: 24 journey checks ok, no browser errors, 8 screenshots opened; instance iso-60373-db89 stopped (evidence/J-01-desktop-journey.log) |  |
| 2026-12-26 17:38:42 | GATE-01 | Completed | Pass: server typecheck at baseline, catalog, licensing, hygiene, module cycles (evidence/API-GATE-01-repository-gates.log) |  |
