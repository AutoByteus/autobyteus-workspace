# Handoff: Architecture Design Complete (SR-001), direct implementation

- Package: `tool-array-argument-json-text`, Project Task `autobyteus-88` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), requested by `/project_task_manager` from FU-003 of autobyteus-83; the user asked on 2026-12-10 to fix it at once ("It has much more higher priority").
- Classification: `Architecture Design Complete`; `task_size` Small; `architectural_risk` Low; route: direct implementation (handoff rule for Small/Medium with Low).
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text`, branch `codex/tool-array-argument-json-text` at `0019e44965`; base `origin/personal` `0d5ff8db68`; finalization target `origin/personal`. The branch has `pushRemote no_push`. The worktree has no `node_modules` yet: install per TESTING.md.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/`

## Request

On the native AutoByteus runtime, an array/object tool argument the model writes as JSON text is refused before the tool runs, so `send_message_to` attachments are lost (two recorded calls of the autobyteus-83 Product designer, claude-sonnet-5-5, called directly; corrected in SR-002). Done when: such text is accepted as the value; other values unchanged; a real type error fails clearly; a unit test replays the recorded call; a built server shows `send_message_to` with `reference_files` as JSON text delivering the files, also to another node; the other runtimes' path checked (recorded: FU-001); merged on personal, docs synced, cleaned up. A release needs the user's yes.

## Approval

Requirements SR-001 approved by the Solution Designer within the direction; user informed 2026-12-10. No user approval of the design required.

## What to build

`design-spec.md`: in `autobyteus-ts/src/tools/base-tool.ts`, `coerceValueRecursively` parses a string for an array/object parameter when it is JSON of that type, then coerces the parsed value recursively; the refusal message adds the received type; the unreachable `try/catch` around the number/boolean coercion goes. Tests in `autobyteus-ts/tests/unit/tools/base-tool.test.ts` for AC-001..AC-004; built-server check AC-005.

## Start from

PRB-001: `probes/prb-001-json-text-array.test.ts`; it fails on base with the designer's exact error (command in the investigation notes).

## Open risks

R-001 (shared `BaseTool`): bounded, only values refused today change. Escalation trigger in the design spec.

## Follow-ups

FU-001 (Agent Tools MCP surface), not sent yet.

## Route record

- 2026-12-10: to `/implementation_engineer`.
