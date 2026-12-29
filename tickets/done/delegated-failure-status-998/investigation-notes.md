# Investigation Notes — autobyteus-998

## Investigation Meta

- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/delegated-failure-status-998`
- Branch: `codex/delegated-failure-status-998`; base `origin/personal` at `aae0b37b50`; finalization target `origin/personal`
- Bootstrap result: created 2026-12-29; `pnpm install --frozen-lockfile --offline` and `prepare:source` ran there
- Current solution revision ID: `SR-003`
- Authorities read (2026-12-29): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, the project's `DESIGN.md`
- Investigation status: complete

## Initial Request And Clarifications

- The Task's text (autobyteus-998). The founder: "do you think it should be error state or it should be stopped state? But it should at least ... [give you] a better status so that you know."
- The founder, 2026-12-29, after seeing SR-002's answer: "It could also be shown as stopped but it should have a reason." Then: "you didn't make it clean enough. No, I still want to state a stop to just give it a reason field."
- The reported node's own files could not be read from here.

## Findings

Paths are under `autobyteus-server-ts/src/` unless another package is named.

| ID | Finding | Evidence | Established |
| --- | --- | --- | --- |
| INV-01 | The tool takes a status from the live run only. A run that is not live reads `stopped`, for each member too; nothing of its failure is returned. A live team's member that is not live also reads `stopped` | `agent-collaboration/execution/task/delegated-agent-status.ts:11-29`, `agent-collaboration/running/running-agent-entry.ts:37-41`, `agent-collaboration/execution/task/task-run-control.ts:50-65` | Read; reproduced in INV-05 |
| INV-02 | The app already shows Error for a stopped run whose last turn failed, until it works again; a team shows it when any member does and none is running | `autobyteus-web/utils/runStatusDisplay.ts:9-15`, `autobyteus-web/utils/workspaceTeamAggregateStatus.ts:38-40`, `agent-collaboration/execution/run-status-service.ts:161-171`; `GLOSSARY.md` "Failed turn" | Read. It explains why the founder saw Error and the manager read "stopped" |
| INV-03 | One reader owns the fact "this run's failure is open": `openTurnFailureOf(memoryDir)`. It returns message, time, kind, runtime and model from the run's own records, needs no live run, and answers null once a newer turn has a record. The live `error` after a restart is restored from the same reader | `agent-execution/turn-failures/turn-failure-records.ts` (`openTurnFailureOf`), `agent-execution/services/agent-run-resource-manager.ts:91-95` | Read; existing tests `turn-failure-records.test.ts`, `status-carriers.test.ts` |
| INV-04 | Read-only over this Mac's stored runs: 73 failure records, all later continued (42) or closed by a newer turn (31), none open, so the reader gives no false error. All 728 teams' member folders resolve through `listRootAgentMemoryDirs`: median 0.8 ms, p95 4.2 ms, one 0.8 s outlier. The 16 usage-limit records, and 2 limit failures the runtime did not classify, all name the reset time in the message. Longest message: 255 characters | Temporary probe, removed; numbers here | Measured |
| INV-05 | Reproduction: a stored usage-limit failure of a run that is not live is readable, and the tool answers `{status: "stopped"}` | `evidence/stopped-failure-status.repro.test.ts`, output `evidence/repro-base.txt` | Reproduced |
| INV-06 | The managing agent's instructions depend on the word: "check it with `get_agent_status`. If it is stopped, your message or Task would start it: … get the user's yes first" | Repository `autobyteus-agents`, `agents/project-task-manager/agent.md:16`, `skills/agent-runtime-model-management/SKILL.md:23-32` | Read. Keeping the status `stopped` keeps this rule working |
| INV-07 | Where members keep their records: `AgentMemoryLocationService.listRootAgentMemoryDirs({kind, runId})`, one read of the stored tree per run; used the same way by three other readers | `agent-memory/services/agent-memory-location-service.ts:68-75`; `compositions/runtime-account-restart-composition.ts:50`, `compositions/run-status-agents.ts:19`, `agent-execution/runtime/process-run-supervisor.ts:222` | Read |
| INV-08 | Readers of the tool's answer: the agent; the work journal, which prints the answer as it is and takes only `name` from it. No other code. `delegatedRunStatusOf` has two more callers that ask only for "running" and stay unchanged | `agent-work-journal/rendering/platform/discovery-tool-converters.ts:67-74`, `agent-team-execution/services/team-launch-save.ts:18`, `agent-execution/services/change-run-selection.ts:33` | Read (search of the whole repository and of `autobyteus-agents`) |
| INV-09 | A live `error` can also come from something other than a failed turn: a command the runtime refused, or a blocked compaction. It has no failure record; the app shows Offline for it once stopped | `agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.ts` (`failCommand`, `reconcileRuntimeSnapshot`) | Read |
| INV-10 | Some runtimes classify a usage limit some seconds after the failure, in a second record; the reader takes the latest | `agent-memory/services/runtime-memory-event-accumulator.ts` (`recordTurnFailure`) | Read |
| INV-11 | Provider errors are redacted before they are stored | `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`, case TFC-11 | Read |

- Whether the reported runs were stopped by a person, by idling or by a restart is unknown; all three take the same path (not live).
- Temporary diagnostics: one probe test file in the worktree, removed. No running AutoByteus was touched; the stored runs were only read.

## Verification Material That Exists

- `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`: built server on its own data folder, scripted Codex app-server whose turns fail at the usage limit on demand, server restart.
- `tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts`: a manager agent that calls `get_agent_status` on a delegated team over real MCP.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | IDs | Status |
| --- | --- | --- | --- | --- |
| `evidence/stopped-failure-status.repro.test.ts`, `evidence/repro-base.txt` | Solution Designer | Reproduction | AC-001 | Current |
| `follow-ups.md` | Team | Follow-ups | — | Open |
