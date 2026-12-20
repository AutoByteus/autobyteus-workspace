# API/E2E Test Progress
See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md.
| Time | ID | Event | Result | Note |
|---|---|---|---|---|
| Sun Dec 20 22:08:28 CET 2026 | API-01 | Started | | inspect reusable evidence |
| Sun Dec 20 22:08:57 CET 2026 | API-01 | Completed | Pass | IMP-15–19 reuse (not live skips) |
| Sun Dec 20 22:08:57 CET 2026 | API-02 | Started | | C8 fixture, built-node lifecycle and script |
| Sun Dec 20 22:10:42 CET 2026 | API-02 | Checkpoint | | 02a built script/server 3 passed; 02b two-node lifecycle |
| Sun Dec 20 22:12:52 CET 2026 | API-02 | Completed | Pass | script/server selection 3; two-node 2; outage and real run separately (04/08) |
| Sun Dec 20 22:12:52 CET 2026 | API-03 | Started | | C13 provider and application callers |
| Sun Dec 20 22:14:19 CET 2026 | API-03 | Checkpoint | | 03a Qwen 1; 03b provider 6 passed; next applications |
| Sun Dec 20 22:16:33 CET 2026 | API-03 | Completed | Pass | 24 passed; MCP and live paths deferred to broader cases |
| Sun Dec 20 22:16:33 CET 2026 | API-04 | Started | | runtime fixtures and run lifetimes |
| Sun Dec 20 22:19:43 CET 2026 | API-04 | Checkpoint | | 04a 2 passed; 04b setup duplicate label on shared DB, isolating writers |
| Sun Dec 20 22:22:35 CET 2026 | API-04 | Checkpoint | | 04c isolated 12, 04d 2 passed; 04e settings and runtime listing |
| Sun Dec 20 22:24:32 CET 2026 | API-04 | Checkpoint | | 04e passed 19; 04f Anthropic Use + provider refusal through real ws |
| Sun Dec 20 22:26:12 CET 2026 | API-04 | Checkpoint | | 04f wrong idle expectation after failed turn (TFC-01 expects error); 04g correct state, check replay and guidance |
| Sun Dec 20 22:27:00 CET 2026 | API-04 | Checkpoint | | 04g C11 raw 401; 04h isolate local vs shared via second built server |
| Sun Dec 20 22:27:29 CET 2026 | API-04 | Completed | Fail | 04h own and connected: C11 raw SDK error in both live and history. API-F01. |
| Sun Dec 20 22:27:29 CET 2026 | API-05 | Started | | C8/C13 changed-test gates only before routing; not whole E2E |
| Sun Dec 20 22:28:31 CET 2026 | API-05 | Checkpoint | | 05a server script gate PASS at existing baseline (0 production); hygiene and catalog |
| Sun Dec 20 22:29:01 CET 2026 | API-05 | Completed | Pass | subset 05a+b: typegate, hygiene, catalog and licensing; remaining gates next round |
