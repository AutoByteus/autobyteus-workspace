# Investigation Notes

## Investigation Meta

- Package identifier: `agy-background-gate-701`
- Request / ticket: Project Task `autobyteus-701`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-background-gate-701`
- Repository mode: `Git`
- Task worktree / branch: same folder / `codex/agy-background-gate-701`
- Resolved base remote / branch / revision: `origin/personal` @ `81e5c8139f` (fetched 2026-12-02)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created; ticket folder `tickets/in-progress/agy-background-gate-701/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-02): `references/requirements-engineering.md`, `references/ticket-scope.md` (updated skill), `references/finding-the-cause.md`; design phase: `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md`
- Investigation status: complete for design; ASM-001/ASM-002 are checked by the gate's own assertions

## Initial Request And Clarifications

- Original request: Task autobyteus-701 (see requirements doc; text read with `get_project_task` 2026-12-02).
- Clarifications: none needed; the Task sets the direction. The Task's "1-minute load under 40" and TESTING.md's start rule (above 20 on this machine: start something narrower) both apply; the stricter start rule governs when to start, 40 is the outer bound.

## Source Log

| Date | Type | Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Runtime | Task context `FU-agy-delegated-background-self-target.log` (688 API/E2E, `evidence/API-B3/`) | Red evidence | `delegate_task` → `TOOL_EXECUTION_FAILED` `COLLABORATION_SELF_TARGET_REJECTED` "/worker is in your own team"; case times out after 300 s waiting for the copy's tree row | Reproduced (by 688 API/E2E) |
| 2026-12-02 | Code | `autobyteus-server-ts/tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` (229 lines, base) | The gate | Team root: Claude `/coordinator` + AGY `/worker`; delegation `recipient_address: "/worker"`; waits for `TASK_EXECUTION_STARTED` on the Team stream; reads the child's `BACKGROUND_TASK_UPDATED`/`AGENT_STATUS` from the Team stream | Read |
| 2026-12-02 | Code | `.../runtime/claude-delegated-background-task.e2e.test.ts` (222 lines, base) | The Claude twin | Same pattern: delegates to `/worker` in its own Team; waits for `TASK_EXECUTION_STARTED`; detects the report as `TEAM_COMMUNICATION_MESSAGE` | Read: cannot pass for the same reason |
| 2026-12-02 | Code | `src/agent-collaboration/collaborators/catalog-delegation.ts:82-133` | Delegation placement | Step 1: self, teammate, own Team refused (`COLLABORATION_SELF_TARGET_REJECTED`); step 3: a listed catalog definition not in the run → fresh delegated run from its source | Read |
| 2026-12-02 | Code | `tests/e2e/helpers/collaboration-root-harness.ts:29` (`segment`); `message-sender-built-server.e2e.test.ts:188,237`; `episodic-catalog.e2e.test.ts:321-325` | How suites address a catalog agent | `recipient_address: "/" + segment(definition name)`; definitions created by GraphQL with `defaultLaunchConfig` | Read |
| 2026-12-02 | Code | `src/agent-collaboration/collaborators/collaborator-launch-resolver.ts:367-370`; `node-catalog-port.ts:16` | Copy's launch context | Workspace and `autoExecuteTools` come from the launch base (delegator's launch) | Read (ASM-002) |
| 2026-12-02 | Code | `src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts:44-56` | Rule half 2 | Status idle/offline/error arms the grace timer; running/initializing cancels; a `BACKGROUND_TASK_UPDATED` with status ≠ running re-arms (AGY: no turn follows an exit) | Read; mutation point M2 |
| 2026-12-02 | Code | `src/agent-execution/domain/agent-run-termination.ts:72-90` | Rule half 1 | `tryPrepareIfQuiescent` returns null while `runningBackgroundTaskCount(backend.backgroundTaskInspection) > 0` ("Idle shutdown only") | Read; mutation point M1 |
| 2026-12-02 | Code | `backends/antigravity/backend/agy-agent-run-backend.ts:47`, `backends/claude/backend/claude-agent-run-backend.ts:27` | Task inspection | Both report background tasks (`event-stream`) | Read |
| 2026-12-02 | Code | `src/agent-collaboration/execution/run-status-service.ts:370,396`; `tests/e2e/helpers/run-tree-delegated.ts` | Reads that exist on the base | `/ws/run-status` `RUN_STATUS_SNAPSHOT`/`RUN_STATUS_CHANGED`; `runTree(kind, runId)` GraphQL and `delegatedRunsTree` | Read |
| 2026-12-02 | Code | `tests/e2e/projects/task-copy-idle-lifetime.e2e.test.ts` header | Existing proof of the rule | Scripted AGY CLI (`BACKGROUND_STEP`) through the real server and real AGY backend: AC-002, AC-003, AC-004, AC-006, AC-007 for Agent, Team and Org roots | Read; autobyteus-546 Round C ran it under load (two loaded runs passed, REQ-012 evidence, DR-001) |
| 2026-12-02 | Code | `git diff origin/personal codex/conversation-order-688-api-e2e -- <AGY gate>` | Overlap with 688 | 688's unmerged API/E2E branch rewrote the AGY gate's reads (tree row, copy's own stream, `/ws/run-status`, test vault, `env -i`) but still delegates to `/worker`; 688 is not merged (41/43 commits ahead) | Read; merge-order risk |
| 2026-12-02 | Doc | 688 `requirements-doc.md` DEC-017 (corrected 2026-12-02) | Question 4 | The live AGY suite that passed in 688's quiet window is `agy-background-task-live` (SCN-001, SCN-002, Stop during a daemon turn), not the delegated gate | Read |
| 2026-12-02 | Doc | `TESTING.md` "Machine load", "Clean environment elsewhere", "Test-only runtime CLI settings", "Test vault", Rules 9, 12 | Constraints | `env -i` allowlist; AGY host login when no token file; Claude `api-key` + throwaway `CLAUDE_CONFIG_DIR` + `initializeLiveServerVault`; start heavy runs at load ≤ 20 | Read |
| 2026-12-02 | Command | `uptime` 14:02 | Load | 60.24 / 37.97 / 36.58 | Timed runs wait for a lower load (start rule, no wait loop) |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Trigger / Contract | Current Path / Lifecycle | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | `delegate_task` to own Team member | Placement step 1 refuses | No copy | catalog-delegation.ts; FU log | Reproduced |
| BEH-002 | System | Delegated copy idle with a running background task | Status idle arms the timer → fire → `tryPrepareIfQuiescent` null while tasks run → task end re-arms → fire → shutdown | Copy kept while working; released after | delegated-run-idle-shutdown.ts; agent-run-termination.ts; scripted suite | Read; scripted Reproduced (546); live: never run |
| BEH-003 | Contract | Reading a delegated copy | Copy is its own run (461 rule 2): tree row under its delegator; own `/ws/agent/<id>` stream; statuses on `/ws/run-status` | — | 461 SR-082/084 | Read |

## Relevant Codebase And Technical Facts

| Path | Responsibility | Requirement Implication | Design Implication |
| --- | --- | --- | --- |
| `tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` | AGY gate | Rewrite delegation and reads | Change |
| `tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts` | Claude gate | Same | Change |
| `tests/e2e/helpers/run-tree-delegated.ts` | Delegated runs from the tree | Reuse | Reuse |
| `tests/e2e/helpers/agent-stream-frames.ts` | Frame unpacking, `waitConnected` | Reuse | Reuse |
| `test-support/test-vault/live-server-vault.js` | `initializeLiveServerVault`, `requireLiveCapability` | Claude in api-key mode | Reuse |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- None (no fixtures or content).

### Structural Surfaces

- Test code only: two live E2E files and one new shared test helper (design spec). No runtime module, API, persistence, route or workflow.

## Supplement Inventory

| Artifact | Purpose | Owner | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| Task context `FU-agy-delegated-background-self-target.log` | Red evidence (AGY gate on 688's branch, same refusal as base) | 688 API/E2E | AC-006 | AC-006 | Evidence | N/A |

## Unknowns

- ASM-001 (copy runtime from `defaultLaunchConfig` with Model Routing off) and ASM-002 (launch context from the delegator) are asserted by the gate itself (AC-001).
- Whether the rule works on the real CLIs: the purpose of the green runs (REQ-006).
