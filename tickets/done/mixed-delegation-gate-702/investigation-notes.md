# Investigation Notes

## Investigation Meta

- Package identifier: `mixed-delegation-gate-702`
- Request / ticket: Project Task `autobyteus-702` (urgent FU-001 of autobyteus-701; FU-005 of 701 in its comment)
- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/mixed-delegation-gate-702`, branch `codex/mixed-delegation-gate-702`
- Base: `origin/personal` @ `f50a80e57e` (fetched 2026-12-02); finalization target `origin/personal`
- Bootstrap: worktree and ticket folder created; no blocker
- Current solution revision ID: `SR-001`
- Authorities read (in this conversation, 2026-12-02): `references/requirements-engineering.md`, `references/ticket-scope.md` (latest), `references/finding-the-cause.md`, `references/handoff.md` (latest), `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md`, `docs/design/collaboration_model.md` §2
- Status: complete for design; ASM-001/ASM-002 checked by the run

## Source Log

| Date | Type | Source | Why | Finding | How |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Code | `tests/e2e/runtime/mixed-task-delegation.e2e.test.ts` (935 lines; LIVE-001/004 at 470, LIVE-002 at 586, LIVE-003 at 778, LIVE-005 at 878) | The suite | Team root with `/${runtime}_worker` members (316-325) delegated to (494-496): refused by CM-1; waits for `TASK_EXECUTION_STARTED` (503-505); asserts `persisted.tree.rootTeam.taskExecutions` and no task-record files (526-533; contrary to CM-8); reads replies as `TEAM_COMMUNICATION_MESSAGE`; cross-root code `TARGET_AGENT_RUN_NOT_ACTIVE` (561); gate needs `RUN_LMSTUDIO_E2E`, `RUN_CODEX_E2E`, `RUN_CLAUDE_E2E` all at once (33-41); AutoByteus child on LM Studio `qwen3.6-35b-a3b` (48) | Read |
| 2026-12-02 | Doc | `tickets/done/task-delegation-resource-lifecycle/` (requirements AC-001..AC-014; API/E2E ledger LIVE-001..LIVE-005) | Origin of the cases | LIVE-001 → AC-001..004, 007, 015, 016; LIVE-002 → AC-006; LIVE-003 → AC-009, 010; LIVE-004 → AC-012; LIVE-005 → AC-013, 014 (root stop shuts down all children; reopen) — written 2026-09-29, before autobyteus-461 | Read |
| 2026-12-02 | Doc | `autobyteus-server-ts/docs/design/collaboration_model.md` §2.3 | Current authority | CM-1 (no delegation inside own Team), CM-2 (catalog targets), CM-5 (related runs wake each other; run ID only), CM-7 (stopping the delegating run stops nothing it delegated to; each delegated run idles out and wakes like any run), CM-8 (delegating run stores nothing about its delegated runs), CM-13 (unrelated message to a stopped run: refused "not running", never wakes) | Read |
| 2026-12-02 | Code | `tests/e2e/helpers/delegated-copy-live-gate.ts` (701, merged `cfb4b74b04`, 220 lines) | Reuse | One standalone delegator (runtime configurable) delegates once to one catalog worker with a default launch; copy from the run tree; own stream; `/ws/run-status`; `until`; `close` | Read |
| 2026-12-02 | Code | `tests/e2e/projects/delegated-run-outlives-delegator-live.e2e.test.ts` | Precedent | AutoByteus runtime copy on DeepSeek from the test vault; scripted AGY delegator; proves CM-7 delegator stop (461 AC-001) | Read |
| 2026-12-02 | Code | `tests/e2e/projects/task-copy-idle-lifetime.e2e.test.ts` header | Root kinds | Scripted AGY: Agent, Team, Org roots for idle shutdown and wake | Read |
| 2026-12-02 | Runtime | `curl 127.0.0.1:1234/api/v0/models` (read-only) | LM Studio state | Running; `qwen/qwen3.6-35b-a3b` and others `not-loaded` | Measured |
| 2026-12-02 | Doc | `autobyteus-server-ts/docs/modules/codex_integration.md` 734-743 | FU-005 | Presents the suite as the working live proof with LM Studio, Codex, Claude | Read |
| 2026-12-02 | Command | `uptime` 22:51 | Load | 31.46 / 40.80 / 39.59 | Measured |

## Relevant Existing Behavior

See requirements BEH-001..BEH-006; all read from code and the Collaboration Model; live behavior unproven (the purpose of the ticket).

## Structural And Payload Surfaces

- Test code: the suite (rewrite, split under 500 lines per file), 701's helper (small extensions), one doc section. No product source.

## Supplement Inventory

| Artifact | Purpose | IDs | Status |
| --- | --- | --- | --- |
| Task context `follow-ups.md` (701) | FU-001 evidence | REQ-001 | Evidence |
| Collaboration Model §2.3 | Behavior authority | BEH-001..006 | Current |

## Unknowns

- ASM-001 (manual approval inherited from the delegator's launch), ASM-002 (Team copy's coordinator delegates a grandchild with its own default launch): checked by the runs.
- Exact refusal code for an unrelated message to a stopped run today (the old suite expected `TARGET_AGENT_RUN_NOT_ACTIVE`): the implementer reads it from the code that owns CM-13.
