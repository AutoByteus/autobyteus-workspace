# Investigation Notes · autobyteus-115 (Task 98 Round 19) · remote-collab-run-history-leaf

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/remote-collab-run-history-leaf`, branch `codex/remote-collab-run-history-leaf`, created right after `git fetch origin personal` from origin/personal `074271268c00e9fc9bfdae726da2e5b9be0adb8a` (includes Round 18, autobyteus-114).
- S = `autobyteus-server-ts`.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, design-principles.md (whole), repository `DESIGN.md` (whole), the Round 18 archive `tickets/done/workspaces-run-history-leaf/` as the precedent.

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time.
- **Task autobyteus-115** (part of 98), IN_PROGRESS. My run can read only autobyteus-113 (`TASK_READ_OUT_OF_SCOPE`), so the text below is as the Project Task Manager pasted it (message of 2026-12-15).
- **DIRECTION, as saved:** "a local unexported type `{ has(run: { kind: "agent" | "agent_team"; runId: string }): boolean }` in run-history, the Round 11 and Round 18 pattern (autobyteus-106, -114); the callers keep passing the real objects. The worker checks and decides the exact shape."
- **CONSTRAINTS, as saved:**
  - the Software Engineering Team, with the user's standing rules for 98: architecture and code review, then finalization without asking, no release;
  - as 101/103/105/106/114: re-fetch before the merge and tell the Project Task Manager the merge commit;
  - no rule-file change without the user's yes on exact wording; no publish, version or tag; no node touched; nothing against the user's node or real data;
  - bounded testing (one heavy job at a time, capped workers, no wait loops); nobody pauses for a quiet window without the founder's permission;
  - do not disturb autobyteus-113's branch `codex/user-file-stale-etag` or its worktree.
- **DONE WHEN, as saved:**
  1. run-history/ no longer imports remote-collaboration/ (type imports included), and the module-cycle check shows remote-collaboration <-> run-history removed at depth 1 with 0 new pairs (depths 2 and 3 stay as they are);
  2. behaviour unchanged: a run whose delegating node closed it stays out of the workspace run list, shown by the existing tests or a direct one if none pins it; the compositions keep passing the real objects (the studio's `ClosedDelegations`, the standalone host's `NO_CLOSED_DELEGATIONS`); no other file changes behaviour;
  3. server typecheck at its baseline and the affected suites pass;
  4. merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/src/run-history/services/workspace-run-history-service.ts:7` `import type { ClosedDelegations } from "../../remote-collaboration/inbound/closed-delegations.js"` is run-history's only import of remote-collaboration (`grep -rn remote-collaboration src/run-history` → this one line). It is used only as `Pick<ClosedDelegations, "has">` at :67 (field) and :78 (constructor option); `has` is called at :94 in `listed()`, which filters agent rows (:101) and team rows (:102) of `listWorkspaceRunHistory`, and the folder read. | grep, Read |
| E2 | remote-collaboration → run-history is real: 11 files (for example `closed-delegations.ts:3` imports `atomicWriteJsonFile` from `run-history/store`). | grep (Project Task Manager confirmed the count) |
| E3 | `ClosedDelegations.has(run: RemoteStartedRunRef): boolean`; `RemoteStartedRunRef = Readonly<{ kind: "agent" \| "agent_team"; runId: string }>` is owned by agent-collaboration (`S/src/agent-collaboration/execution/remote/remote-run-channel.ts:76`, "a run this node's delegation started on a peer"). `ClosedDelegations` itself keys its entries by it (`closed-delegations.ts:4, 12–14`). | Read |
| E4 | run-history already depends on agent-collaboration, including `agent-collaboration/execution/remote/` (`peer-runs.js`, 3 files) and `agent-collaboration/execution/task/task-execution-reference.js` (5 files). So importing `RemoteStartedRunRef` from its owner adds no new folder pair. | grep over `src/run-history` |
| E5 | Callers keep the real objects: `S/src/compositions/collaboration-composition.ts:204` (input `closedDelegations: Pick<ClosedDelegations, "has">`) and :386 (passes `input.closedDelegations` to `new WorkspaceRunHistoryService`); `S/src/compositions/build-studio-server.ts:226–227, 288` (creates and loads the real `ClosedDelegations`, passes it in); `S/src/standalone-application-host/start-standalone-application-host.ts:66, 282` (`NO_CLOSED_DELEGATIONS`, `closed-delegations.ts:23`). None of these files changes. | grep, Read |
| E6 | The behaviour is pinned directly: `S/tests/unit/run-history/services/workspace-run-history-service.test.ts:119` "autobyteus-591 DN-6: leaves out a peer-started run its delegating node closed, agent or team, by the record in memory" (agent and team rows, the folder read, and listing again after reopening). Tests construct the service with plain `{ has }` objects and with `NO_CLOSED_DELEGATIONS`. | Read |
| E7 | **Measured, variant A** (the Task's literal shape, run reference re-declared): throwaway worktree on this base, pairs d1 89→88 (`remote-collaboration <-> run-history` gone), d2 224 and d3 258 unchanged, 0 new; typecheck at its baseline; tests 81 passed. `evidence/SD-01-variant-a-throwaway.log`. | Run |
| E8 | **Measured, variant B** (chosen; `RemoteStartedRunRef` imported from its owner): throwaway commit on this worktree, undone. Base 89/224/258 → 88/224/258; gone only `remote-collaboration <-> run-history` at d1; 0 new. Typecheck: production 0, tests 848 in 275 files = baseline, PASS. The 11 test files naming `WorkspaceRunHistoryService`, `ClosedDelegations` or `NO_CLOSED_DELEGATIONS`: 11 passed, 81/81 tests. `evidence/SD-02-variant-b-measure.log`. | Run |
| E9 | **Emitted JavaScript identical**: `ts.transpileModule` of the file before and after variant B (comments removed) gives byte-identical output (7,542 bytes). The change cannot alter runtime behaviour or the composition wiring. | Run (SD-02 last line) |
| E10 | Depths 2 and 3 do not move because there the two directions already run between different subfolders: this edge is `run-history/services → remote-collaboration/inbound`, while remote-collaboration imports only `run-history/store` (11), `run-history/domain` (2) and `run-history/projection` (2), never `run-history/services`. So no reciprocal subfolder pair contained this edge. | grep `from ".../run-history/<sub>` over `src/remote-collaboration`; check.mjs (SD-02) |
| E11 | Docs: `S/docs/modules/remote_collaboration.md:419–424` says "The run list leaves out a run it holds (`WorkspaceRunHistoryService`, in memory …)". That stays true. `S/docs/modules/run_history.md` does not mention closed delegations. | grep |

## Persisted Data And State Facts

None. `closed-delegations.json` and its owner are untouched.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-variant-a-throwaway.log` | Measurement of the Task's literal shape | Evidence only |
| `evidence/SD-02-variant-b-measure.log` | Measurement of the chosen shape, typecheck, tests, emitted-JS comparison | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change, emitted JS identical (E9).

## Requirement Implications

- One type-only change in one file. No new test needed (E6 pins the behaviour; E9 shows the wiring cannot change).

## Notes For Architecture Design

- Same pattern as Round 11 and Round 18 (consumer-declared one-method type), refined: the method's argument type is imported from its owner (agent-collaboration) instead of re-declared, so no contract gets a second copy (Principle 10).
