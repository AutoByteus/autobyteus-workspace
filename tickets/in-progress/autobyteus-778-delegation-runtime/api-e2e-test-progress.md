# API/E2E test progress
Plan: api-e2e-coverage-investigation.md; record: api-e2e-execution-coverage-report.md

|Time|Case|Event|Result|Note|
|---|---|---|---|---|
| 2026-12-12 17:05:44 CET | API-01 | Started | - | Verify reused evidence and affected paths |
| 2026-12-12 17:05:56 CET | API-01 | Completed | Pass | No later changes in relevant paths |
| 2026-12-12 17:05:56 CET | API-02 | Started | - | Narrow scripted MCP case under load; model-routing fixture |
| 2026-12-12 17:07:44 CET | API-02 | Completed | Pass | MR-778 only. 1/1 scoped MCP + Grok first launch. |
| 2026-12-12 17:07:44 CET | API-05 | Started | - | Whole gates preflight |
| 2026-12-12 17:07:44 CET | API-05 | Completed | Not Tested | 1m load repeatedly above twice cores; focused cases only |
| 2026-12-12 17:08:07 CET | API-03 | Started | - | Scripted Codex fake CLI; no login |
| 2026-12-12 17:10:02 CET | API-03 | Checkpoint | - | Agent passed; team delayed wake used wrong stream because lazy member lacks memory dir. Address team directly. |
| 2026-12-12 17:10:42 CET | API-03 | Completed | Pass | Codex agent passed and team rerun passed via team view |
| 2026-12-12 17:11:12 CET | API-03N | Started | - | Native scripted Anthropic tool call to scripted Codex |
| 2026-12-12 17:11:42 CET | API-03N | Completed | Pass | Native tool to first session high |
| 2026-12-12 17:11:50 CET | API-07 | Started | - | Check local CLIs for offline protocol support |
| 2026-12-12 17:13:19 CET | API-07 | Completed | Pass | Both real binaries. Loopback provider for Claude; direct RPC Codex |
| 2026-12-12 17:13:54 CET | API-08S | Started | - | Skill-triggered actual scoped calls and stored results |
| 2026-12-12 17:14:23 CET | API-08S | Checkpoint | - | Stored AGY receipt is provider_state+output. Inspect actual browser projection before classifying. |
| 2026-12-12 17:15:30 CET | API-08S | Completed | Pass | AGY provider_state DONE output exactly equal live/stored |
| 2026-12-12 17:15:30 CET | API-08W | Started | - | Nuxt mount with AGY shape |
| 2026-12-12 17:16:02 CET | API-08W | Completed | Fail | AC-008 AGY successful result produces 0 rather than 3 launch rows |
| 2026-12-12 17:16:02 CET | API-10 | Started | - | TypeScript diagnostics of three edited tests, no builds |
| 2026-12-12 17:16:20 CET | API-10 | Completed | Pass | 3 changed files, zero diagnostics. Baseline grep no matches. |
| 2026-12-12 17:16:20 CET | API-09 | Started | - | Check descriptions against scenarios |
| 2026-12-12 17:16:32 CET | API-09 | Completed | Pass | Three forms, precedence, skill, correction and exclusions |
