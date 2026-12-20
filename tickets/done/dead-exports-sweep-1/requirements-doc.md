# Round 31 · Dead-exports sweep part 1: the confirmed lists of Rounds 27–29

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 and Task autobyteus-141's saved text. No decision needs the user.
- Task **autobyteus-141** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `4452aedf72`.
- Evidence: investigation-notes.md E1–E12.

## Problem And Desired Outcome

- **The problem:** three earlier rounds recorded dead code in files they did not touch (E2–E4): exports nothing outside their file imports, a whole file nothing imports, and test-reset functions nothing calls. The dead file is also memory-sync's only import of agent-memory, a module cycle (E6).
- **Desired:** every item of the three lists removed (export keywords dropped, dead functions and the dead file deleted), plus the 3 methods that only the deleted functions called (E5); nothing any part of the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the module's interface; the module-cycle check | Dead exports, a dead file, dead functions; pair at d1–d3 (E2–E6) | None of them; `agent-memory <-> memory-sync` gone; 0 new pairs | Task text |
| UC-002 | Behaviour · Passing through | Node access, the MCP gateway, memory-sync hub info, compositions at runtime | As today | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from the 13 declarations of E2, the 2 of E3 (`MemoryHubConnectionInfo`, `MemoryHubConnectionInfoService`), the 13 of E4 (9 mcp-gateway, 4 compositions).
- Delete `S/src/memory-sync/hub/imported-memory-explorer-adapter.ts` (E3).
- Delete the 3 `reset…ForTests` functions of E4 and the 3 `static resetInstance()` methods of E5.

### Out Of Scope

- Any behaviour or value; the production constants tests import (E9); `resetMemoryHubConnectionInfoServiceForTests` and every other `…ForTests` hook (Round 27 FU-002, autobyteus-135); Round 30 FU-001's 73 unconfirmed flags (sweep part 2); Round 28 FU-001 and Round 29 FU-002 (duplications); the web's own declarations; the container behaviour of node-access tests (FU-001) and the stale doc comment (FU-002); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other module pairs; a dead-exports tool.

### Preserved Behavior Boundary

- Emitted JavaScript as E8 states, file by file.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of E2–E5 is removed as In Scope says; nothing else in the touched files changes. | E2–E5 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of AC-003 pass. | E8, E10 |
| REQ-003 | All | Totals 76/220/254, 0 new pairs, no review finding; typecheck at its baseline; declaration emit clean; the touched files keep no export without an outside user (E9's kept exports named). | E6, E7, E9 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | For each of the 28 names of E2–E4: `git grep -nE "^export (declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` is empty (the declaration form only; exported signatures that use a name are not matched) and the declaration remains in its file (`git grep -nE "^(declare )?(const|function|class|type|interface|enum) <name>\b"` finds it once); `S/src/memory-sync/hub/imported-memory-explorer-adapter.ts` does not exist; `git grep -nw -e resetMcpGatewayMethodDispatcherForTests -e resetMcpGatewayToolCatalogForTests -e resetMcpGatewayToolExecutorForTests -e resetInstance -- S/src/mcp-gateway` is empty. `check.mjs --ticket`: totals 76/220/254, gone `agent-memory <-> memory-sync` (d1) and `agent-memory/services <-> memory-sync/hub` (d2, d3), 0 new pairs, review: no finding. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed), unified diff per modified file against the base: identical for the type-only files; otherwise only the `export` keyword of the 6 constants and `MemoryHubConnectionInfoService`, and the removed 3 functions and 3 methods (E8). Declaration emit with no error. | Emitted-JS comparison |
| AC-003 | REQ-002, REQ-003 · UC-002 | Typecheck at its baseline (production 0; tests 845 in 274). The 26 test files listed in E10 (22 unit/integration plus 4 e2e) pass, apart from `node-access-model.e2e`'s NAS-07/NAS-11 and NAS-29 when run on a container host, which must then fail identically on the base (E11); on a host that is not a container they pass. | Typecheck, suites |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, CLI or file contract changes; `NODE_ACCESS_CLI_USAGE`'s text is unchanged.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round. This round is the sweep the Project Task Manager recorded, part 1, taking the three confirmed lists only (E1). | User · Applies |
| DEC-002 | Remove the 3 `resetInstance()` methods with the functions that were their only callers (E5): keeping them would leave dead code in a touched file (principle 17). The classes keep `instance` and `getInstance()`. | Solution Designer · Decided |
| DEC-003 | Keep exports tests import when the value is production's (E9); `…ForTests` hooks stay for Round 27 FU-002's pattern decision. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E12). | Solution Designer · Decided |
| DEC-005 | The container-host failures (E11) are environment; FU-001 and FU-002 record the test gap and the stale comment, not fixed here (TESTING.md wording needs the user's yes). | Solution Designer · Decided |
| DEC-006 | Standing user rules: architecture review, code review, finalization without asking, no release or tag. Tell the Project Task Manager the merge commit and send the follow-ups file. NAS-80 (827 B) and the seven app-data-migration order tests (827 C) are recorded as predating if seen. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–005, E1–E12.

## Readiness Check

- Content ready for approval: yes. Approved basis ready for design: yes, SR-001.
