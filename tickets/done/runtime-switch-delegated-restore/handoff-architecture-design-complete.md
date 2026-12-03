# Handoff — Architecture Design Complete (runtime-switch-delegated-restore)

- Classification: `Architecture Design Complete`, `task_size = Medium`, `architectural_risk = Low` → direct implementation route (rule: Small/Medium and Low → `/implementation_engineer`).
- Package: `runtime-switch-delegated-restore`, Project Task `autobyteus-workspace-11` (Project `project_3165230d-b602-4efc-ac42-fb61a03f1ed5`), requested by `/project_task_manager` (run `project_task_manager_b9bdef7e859e4da781c68d8fa4a79061`).
- Current solution revision: `SR-002`.
- Workspace: worktree `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore`, branch `codex/runtime-switch-delegated-restore`, base `origin/personal` @ `4a8c53c0f4ecf2e0f7a03700c53d4c568640ecde`, finalization target `origin/personal` (RELEASE.md). Dependencies installed; `autobyteus-server-ts` prebuild done. Untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are install outputs: do not commit them.
- Ticket folder: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore/tickets/in-progress/runtime-switch-delegated-restore/`

## Original request (summary)

The user typed "Continue" on a stopped delegated `/data_engineer` run, which showed its Task in the chat, and got "The delegated Agent at '/data_engineer' cannot be restored: it has no saved conversation to continue. Start a new delegation for this work." The run's runtime had been switched from Codex to Claude. The Task: find the root cause, then either make continuity survive a switch (with regression coverage for switch-then-restore) or make the message accurate; merged and verified on the base branch with a result summary and limitations. Constraint: never mutate the user's real run data; follow DESIGN.md / TESTING.md / package AGENTS.md.

## Root cause (evidence in investigation-notes.md)

- Nothing was lost in the switch. Both switched runs' Codex sessions failed their first turn with `usage_limit_exceeded` and never replied. What the chat shows is the work packet (the Task as the "New task" notice).
- autobyteus-677 (2026-11-30) re-kinded the work packet from a `user` record to a `system_task_notification` from `system.task_delegation`, live and by a startup migration. `AgentConversationActivityInspector` still counts only `user`/`assistant`. So since then every delegated run that stopped before its first reply is refused, switched or not (9 of 241 local runs). The Work Journal renders the packet as `Notice:` (not work), so a runtime hand-over gives no read instruction for the Task.
- Reproduced: PRB-01 (real inspector + real refusal on a copy of the user's run → the user's exact text).

## Approval basis

Requirements SR-001 approved by the Solution Designer within the direction (the Task leaves the outcome open; no `Needs user` decision); user informed 2026-12-03. Design approval not required by the Task.

## What to build (design-spec.md D-1…D-4)

1. Inspector: a record is conversation when `user`, `assistant`, or `system_task_notification` with `sender_id === TASK_DELEGATION_NOTICE_SENDER_ID`.
2. Work Journal: the packet renders as `New task:`; the reader maps `New task:` to `request`; `WORK_JOURNAL_RENDERER_REVISION` 5 → 6.
3. Docs: `agent_memory.md`, `agent_work_journal.md`, `GLOSSARY.md` ("Work packet"). `docs/design-cases.md` is already done (Case 35 extended).
4. Tests per the design's mapping, including the built-server E2E case (switch then continue, and continue on the same runtime) with a scripted-CLI "fail before any reply" case.

## Expected output

Implementation and implementation-scoped checks per TESTING.md, `implementation-handoff.md`, then the configured route onward.

## Open risks

- R-1 renderer revision rebuild (documented, background re-embedding of changed cards).
- R-2 `fresh`-mode activation after a packet: read as unreachable (escalation trigger in the design).
- No accepted evidence decisions (`DEC-*` with untested scope): none.

## Route record

- `get_handoff_rules` applied 2026-12-03: matching rule "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" → `/implementation_engineer`. No other rule matches.
