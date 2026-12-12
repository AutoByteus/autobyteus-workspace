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
| 2026-12-12 17:26:07 CET | API-08W | Started | - | CR-005 rerun unchanged spec |
| 2026-12-12 17:26:35 CET | API-08W | Completed | Pass | AGY regression 1/1; 21 filtered; API-F01 resolved |
| 2026-12-12 17:26:35 CET | API-05 | Started | - | DEC-011 preflight + clean build if available |
| 2026-12-12 17:26:42 CET | API-05 | Checkpoint | - | 789 test:e2e running, DEC-011 prevents new build |
| 2026-12-12 17:26:42 CET | API-02 | Started | - | MR-778 after AGY fixture update |
| 2026-12-12 17:27:57 CET | API-02 | Completed | Pass | MR-778 1 pass, 9 filtered |
| 2026-12-12 17:27:57 CET | API-03 | Started | - | Whole only + named exception and actual tree |
| 2026-12-12 17:28:36 CET | API-03 | Completed | Pass | Both whole only and named exception passed |
| 2026-12-12 17:28:36 CET | API-03N | Started | - | Scripted native API usage unknown, Codex control |
| 2026-12-12 17:29:02 CET | API-03N | Completed | Pass | Native Codex and Sonnet with unknown usage |
| 2026-12-12 17:29:02 CET | API-02M | Started | - | Four-member matrix |
| 2026-12-12 17:29:14 CET | API-02M | Completed | Pass | 2 passed: four combinations |
| 2026-12-12 17:30:37 CET | API-04L | Started | - | Project task files + tree matrix |
| 2026-12-12 17:31:10 CET | API-04L | Completed | Pass | 5 refusals, held files/rows unchanged, start then assign succeeded |
| 2026-12-12 17:31:10 CET | API-04A | Started | - | EXC-E2E-001 new launch assertions |
| 2026-12-12 17:32:02 CET | API-04A | Completed | Pass | Standalone root exact new keys and unchanged assignment |
| 2026-12-12 17:32:02 CET | API-04T | Started | - | Same exact result check Team and Org roots |
| 2026-12-12 17:32:47 CET | API-04T | Checkpoint | - | Team running; implement phone and peer evidence checks pending build |
| 2026-12-12 17:32:47 CET | API-10 | Started | - | r2 TS diagnostics, phone case static guards |
| 2026-12-12 17:33:30 CET | API-04T | Completed | Pass | Team and Org EXC-E2E-002/003 pass |
| 2026-12-12 17:33:30 CET | API-10 | Completed | Pass | No new diagnostics; possible server baseline shrink; phone syntax passes |
| 2026-12-12 17:34:10 CET | API-10B | Started | - | Check stale baseline on 14 changed test files, exact CRR-004 inputs |
| 2026-12-12 17:34:30 CET | API-10B | Completed | Fail | 5 stale lower counts on exact 20b453b631, 12 fewer diagnostics; not the full gate |
| 2026-12-12 17:34:46 CET | API-10C | Started | - | Control vs base for five decreases |
| 2026-12-12 17:35:03 CET | API-10C | Checkpoint | - | Discarded empty base vs base selection. Fix set to 14 files for both. |
| 2026-12-12 17:35:29 CET | API-10C | Completed | Fail | Same 14 files: base matches, CRR-004 five lower (no increases) |
| 2026-12-12 17:35:29 CET | API-05 | Completed | Not Tested | 789 whole E2E ongoing at every checkpoint, 808 also testing. No heavy slot under DEC-011. |
