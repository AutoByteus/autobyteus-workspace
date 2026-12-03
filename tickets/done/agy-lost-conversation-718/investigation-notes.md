# Investigation Notes

- Package `agy-lost-conversation-718` · Task autobyteus-718 · Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-lost-conversation-718`, branch `codex/agy-lost-conversation-718`, base: autobyteus-706's held branch `codex/agy-live-model-706` @ `156d677c8e` (itself on `origin/personal` @ `ca6f2adb64`); target `origin/personal`, after 706 merges and the release freeze ends
- Authorities read (this conversation): requirements-engineering, ticket-scope, finding-the-cause, handoff, architecture-design, design-principles, `DESIGN.md`, `TESTING.md` · SR-001

## Source Log

| Date | Type | Source | Finding | How |
| --- | --- | --- | --- | --- |
| 2026-12-03 | Runtime | `evidence/IMP-agy-unknown-conversation-probe-706.txt` (706 implementation) | agy 1.5.22 with the restore's argv and an unknown ID: stdout `{"event":"result","result":{"conversation_id":…,"status":"ERROR","response":"","error":"conversation \"…\" not found",…}}`, stderr `error: conversation "…" not found`, exit 1, no inference | Measured |
| 2026-12-03 | Code | `src/agent-execution/backends/antigravity/stream/agy-stream-process.ts:55-81, 176-199` | `start` resolves on `init`; any other event before `init` → `AGY_STREAM_BEFORE_INIT` via `fail` (rejects the start once); exit → "AGY process exited (…): <stderr>"; 60 s startup timeout | Read |
| 2026-12-03 | Code | `stream/agy-stream-message.ts:4, 25-28` | `result` events parse to `{ event: "result", result }` | Read |
| 2026-12-03 | Code | `backend/agy-agent-run-backend-factory.ts:105-124` | `launch` → `process.start`; for a restore, a different `conversation_id` with stderr `conversation "<id>" not found` → `SavedRuntimeSessionMissingError` (599, PRB-004, agy 1.5.14); otherwise `AGY_CONVERSATION_ID_CONFLICT` | Read |
| 2026-12-03 | Code | `src/agent-execution/services/standalone-agent-run-lifecycle-service.ts:293-295, 378`; `src/agent-collaboration/execution/backends/configured-agent-session-renewal.ts` | Standalone and member renewals start only on `SavedRuntimeSessionMissingError` for the restored ID | Read |
| 2026-12-03 | Code | `src/runtime-management/antigravity-cli-capability.ts:126-131` | No minimum agy version; features detected by version (compaction) | Read |
| 2026-12-03 | Code | `tests/fixtures/agy-failure-cli.mjs:41-48` | `AGY_FAKE_LOST_CONVERSATIONS_FILE`: lines `<id>` (1.5.14 shape: warning + new conversation) and `silent:<id>` (conflict) | Read |
| 2026-12-03 | Code | `tests/e2e/runtime/lost-session-renewal-built-server.e2e.test.ts` header | LS-01 standalone, LS-02 member, LS-03 conflict, all on the 1.5.14 shape; the notice: "The saved Antigravity CLI session of this run was no longer available, so a new session continues from the work journal." | Read |
| 2026-12-03 | Code | `tests/e2e/runtime/lost-session-renewal-live.e2e.test.ts` header | LC-01..LC-03: Claude and Codex live; no AGY case | Read |
| 2026-12-03 | Code | `tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts:97-99` (706 branch) | Last step restores `00000000-…` and expects `AGY_CONVERSATION_ID_CONFLICT|AGY_STARTUP_TIMEOUT`; comment "Red on agy >= 1.5.22 until autobyteus-718" | Read |
| 2026-12-03 | Code | `tests/unit/agent-execution/backends/antigravity/agy-agent-run-backend-factory.test.ts:279-290` | Unit cases for the conflict and the 1.5.14 lost session | Read |

## Unknowns

- Other startup refusals that agy 1.5.22 reports before `init` (retired model, signed out, a bad `--add-dir`, an unknown `--agent`): the implementer probes cheaply, without inference, and lists them (REQ-007).
