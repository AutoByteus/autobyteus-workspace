# Handoff: Solution Designer → Implementation Engineer

- Result: `Architecture Design Complete`, `task_size=Small`, `architectural_risk=Low`. Direct route.
- Task: Project Task `autobyteus-622` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool`
- Branch: `codex/claude-monitor-tool`. It tracks `origin/personal`; push it by name.
- Base: `origin/personal` @ `0c7f18de9d`, which includes autobyteus-546 Round B. That round removed the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`; tests restore runs through `autobyteus-server-ts/tests/e2e/helpers/restore-agent-run.ts`.
- Finalization target: `origin/personal`.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool/tickets/in-progress/claude-monitor-tool/`

## The change

The founder decided: if Monitor is useful, unblock it. It is (investigation-notes).

1. `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts` L95-97: add `"Monitor", "TaskStop"` to `CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS`, and say why in its comment. Leave `disallowedTools` as it is.
2. Unit test `tests/unit/runtime-management/claude/client/claude-sdk-client.test.ts`: the new list (AC-001).
3. Live e2e next to `tests/e2e/runtime/claude-agent-background-task.e2e.test.ts`, behind the Claude live gate (TESTING.md), real Claude through the machine's CLI login (the server's default auth). It covers:
   - Monitor on a short script: the call succeeds, the task is running with its command, then completed, and the event turns show (AC-002);
   - TaskStop on an endless monitor: `stopped` (AC-003);
   - the running count while a monitor runs (AC-004).

   If Monitor is missing from the session's tools (Anthropic's flag is off), the test must say so, not pass (RSK-001).
4. `autobyteus-server-ts/docs/modules/agent_execution.md` L1043: the tools are offered; a monitor is a `local_bash` background task; its events are turns the CLI starts itself.

No registry or lifecycle code change: the live probes (`evidence/probe-*.jsonl`) show the frames the registry already handles. If the e2e shows otherwise, return a `Design Impact`.

## Read

`requirements-doc.md`, `design-spec.md` (Data Contract, Final File Responsibility Mapping), `investigation-notes.md` (Live probe section), `solution-revision-record.md`.

No release without the founder's word.
