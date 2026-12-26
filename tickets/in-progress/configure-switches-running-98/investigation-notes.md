# Investigation Notes

## Investigation Meta

- Package identifier: `configure-switches-running-98`; Task autobyteus-98
- Workspace root: the ticket worktree; repository mode `Git`
- Task branch: `codex/autobyteus-98-configure-switches-running`; base `origin/personal` at `a7fef927d4`; finalization target `origin/personal`
- Bootstrap result: passed; `Blocker: None`
- Current solution revision ID: `SR-001`
- Authorities read, 2026-12-26: `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `handoff.md`
- Status: requirements phase complete; architecture phase not started

## Initial Request And Clarifications

- The user, dictated, 2026-12-26 (Task): after changing runtime or model in Configure, the running agents and agent teams should do a runtime switch, as for other agents and teams; earlier that day: it switches automatically.
- Project Task Manager, 2026-12-26: the Mac's autobyteus-959 (not merged) changes `agent-memory/services/runtime-handover-reader.ts`, `runtime-handover-notices/services/runtime-handover-notice-{builder,service}.ts`, moves the wake logic into `restart-resume/run-waker.ts` and changes `backends/shared/conversation-account.ts`. Check before the merge. No pushed branch was found.

## Findings (all `Read` unless said otherwise; paths under `autobyteus-server-ts/src`)

| Source | Finding |
| --- | --- |
| `api/rest/application-execution-resources.ts`, `application-platform/launch-configuration/application-launch-configuration-service.ts` | Save is `PUT …/execution-resource-configurations/:slotKey`, Reset is `DELETE`. Both only write the override and answer the view, whose `effectiveConfiguration.leaves` holds each agent's or member's runtime, model and settings. The effect of a Save is the difference of these before and after. |
| `application-orchestration/domain/models.ts` | A binding keeps `executionResourceRef`, not the slot. Which slot it belongs to follows from the slot's `defaultExecutionResourceRef`. Two slots with the same agent are to be looked at in the design. |
| `application-orchestration/services/application-run-binding-continuation-service.ts`, `switchModel` | One conversation's switch exists, in the binding's queue; it answers `SWITCHED`, `WORKING`, `REFUSED`, `ALREADY_SWITCHED`. An agent's switch ends the binding (TERMINATED, the app is told `RUN_TERMINATED`) and expects the application to reopen it. That does not fit a Save (REQ-009). A team's member is switched while the team runs on, but an ended team is started for it. |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `stopForAccountChange` | An application's live run is already replaced in its lane without its binding ending: the followers go on with the new run. The way for REQ-009. |
| `agent-execution/services/standalone-in-place-runtime-switch.ts` | A run that never started refuses another runtime. A live run has started, also with no message, so UC-008 is expected to work; to be proved. |
| `agent-team-execution/services/agent-team-run-manager.ts`, `updateSelections` | A stopped team's members can be saved without starting the team. |
| `agent-execution/runtime/application-conversation-runs.ts`, `factsOf` | What a conversation runs on now, live or not. |
| `run-history/domain/runtime-selection-rule.ts` | Launches record who chose them. Not needed with DEC-002 A. |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` | The header's model is read with the stored page: at load, at a turn's end and when the connection closes. An open chat learns of a switch only then (REQ-007). |
| `agent-runtime-model-management` skill, `mayStop` | Elsewhere a person is asked whether running work may be stopped; the default changes nothing while an agent runs. In Settings a running agent cannot be changed. An account change interrupts a turn. |

Reproduced in autobyteus-86 (`tickets/done/app-agent-model-change-86`): a Save reaches new conversations only (C2, C3), a switch in the chat works (C4). Its probes are the start for this ticket's.

## Persisted Data And State Facts

- Overrides: `__autobyteus_resource_configurations`; bindings: `__autobyteus_run_bindings`, both in the application's platform database.
- No record of a switch that waits for a working agent exists today.

## Supplemental Artifact Inventory

`None`
