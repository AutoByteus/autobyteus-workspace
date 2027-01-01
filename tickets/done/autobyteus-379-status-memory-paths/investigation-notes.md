# Investigation Notes: autobyteus-379

- Authorities read (2027-01-01): `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `reality-check.md`, `handoff.md`; project `DESIGN.md`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-379-status-memory-paths`, branch `codex/autobyteus-379-status-memory-paths`, created from `origin/personal` at `ab1bd81e796be4b37a146669301f733964d2ff11`. Finalization target: `personal`.
- Supplements: none.

Paths are under `autobyteus-server-ts/`.

## What the code does today (Read)

| Fact | Where |
| --- | --- |
| The tool's description and call; native and MCP share it | `src/agent-tools/delegated-agents/agent-status-contract.ts` |
| The answer: single agent, or Team with members; `reason` and `waiting_for_user` added per agent | `src/agent-collaboration/execution/task/delegated-agent-status.ts` |
| It looks up memory folders only when an agent is stopped or in error, through `listRootAgentMemoryDirs` | same file, `withStatusDetails` |
| Who may ask, and the refusal for another node | `delegated-run-resolver.ts`, `ownRun`, which runs before anything is read |
| A Team member's location holds its folder and its stored node, which has `agentDefinitionId` | `src/agent-memory/services/agent-memory-location-service.ts` (`toMemoryLocation`), `src/run-history/domain/run-execution-tree-shared-records.ts:10` |
| A live single run's `config` has `agentDefinitionId` and `memoryDir`; a stopped one's saved metadata has both too | `src/agent-execution/domain/agent-run.ts:151`, `agent-run-config.ts:7-11`, `src/run-history/store/agent-run-metadata-types.ts` |
| A run's home, and an agent's folders in it | `src/agent-memory/store/memory-homes.ts` (`ofPath`, `agentSemanticDir`) |
| The catalog of a run, or null when there is none; other failures are logged | `src/agent-episodic-catalog/services/run-episodic-catalog.ts` (autobyteus-926) |
| The semantic folder is created when a run is prepared, so older agents may have none | `src/agent-memory/services/agent-semantic-memory.ts`, `prepareForRun` |
| A live run's journal is updated after each turn and each compaction, so its path is useful without rendering it first | `docs/modules/agent_work_journal.md`, "Keeping It Current" |
| The status service is made in one place | `src/compositions/build-studio-server.ts:375` (the file has 505 lines: do not grow it) |
| `agent-memory` already imports `agent-episodic-catalog` and `agent-work-journal`; `agent-collaboration` already imports `agent-memory` | `agent-memory-explorer-service.ts:15`, `memory-run-summary-builder.ts:6` |

## Measured on a real node (read-only, paths and presence only)

A script took the agent definition IDs from 966 stored Team trees and 626 single runs, built the three paths and checked that they exist.

| Runs | Agents | Catalog | Semantic folder | Journal |
| --- | --- | --- | --- | --- |
| Team members, last 30 days | 449 | 449 | 449 | 448 |
| Team members, older | 3,265 | 3,263 | 2,645 | 3,190 |
| Single runs, last 30 days | 36 | 36 | 36 | 36 |
| Single runs, older | 590 | 589 | 111 | 578 |

The contract holds for the stored data, and missing places are real. The fields add a median of 2,007 characters to a Team's answer, at most 3,003 (127 recent Team runs).

## Tests that compare whole answers

They need the new fields: `tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` (failed-turn cases, and the case that asserts an idle agent's folder is not looked up) and the gated `tests/e2e/agent-collaboration/delegated-agent-failure-reason-built-server.e2e.test.ts` (`crewAnswer`, `plain` and the single-agent comparisons).

## Unknowns

None that block the design.
