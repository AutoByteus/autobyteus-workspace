# Round 19 · run-history stops importing remote-collaboration (type-only leaf)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-115's saved direction.
- Task **autobyteus-115** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `074271268c`.
- Evidence: investigation-notes.md E1–E11.

## Problem And Desired Outcome

- **The problem:** `remote-collaboration` and `run-history` depend on each other. The run-history direction is a single type import, used only to name one method (E1, E2).
- **Desired:** run-history declares the one-method shape it asks for. The pair disappears at depth 1 (depths 2 and 3 are unaffected, E10), and behaviour is unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: a clearer dependency direction (remote-collaboration → run-history).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | `remote-collaboration <-> run-history` at d1 (E8) | Gone at d1; d2/d3 unchanged; 0 new | Task done-when (1) |
| UC-002 | Behaviour · Passing through | Desktop or phone lists workspace runs (and a folder's runs) on a node that took delegations from a peer | A run whose delegating node closed it is left out; listed again once reopened (E6) | Unchanged | Task done-when (2); autobyteus-591 DN-6 |
| UC-003 | Behaviour · Passing through | Studio start and standalone application host start | The studio passes the loaded `ClosedDelegations`; the standalone host passes `NO_CLOSED_DELEGATIONS` (E5) | Unchanged; no composition file changes | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **Moving `ClosedDelegations` or a shared type into a common folder:** the plan forbids a generic common folder (module-dependency-analysis).
- **Re-declaring the run reference `{ kind; runId }` locally (the Task's literal shape):** works equally (E7), but gives agent-collaboration's `RemoteStartedRunRef` a second copy (DEC-002).

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/src/run-history/services/workspace-run-history-service.ts` (types only).

### Out Of Scope

- Any behaviour; `remote-collaboration/`; the compositions and the standalone host; tests' construction of the service; rule files.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- `WorkspaceRunHistoryService`'s constructor option name `closedDelegations`, its structural type and `listed()` are unchanged; the emitted JavaScript is identical (E9).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `workspace-run-history-service.ts` imports nothing from `remote-collaboration/`. A local, unexported type `ClosedDelegationCheck = Readonly<{ has(run: RemoteStartedRunRef): boolean }>`, with a doc comment naming the rule (DN-6) and its supplier, replaces `Pick<ClosedDelegations, "has">` at the field and the option. `RemoteStartedRunRef` is imported as a type from its owner, `agent-collaboration/execution/remote/remote-run-channel.js`. | E1, E3, E4 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change. The existing DN-6 test keeps passing unchanged, and no composition or host file changes. | E5, E6, E9 |
| REQ-003 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258. The typecheck is at its baseline, and the affected suites pass. | E8 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rn remote-collaboration src/run-history` is empty. `check.mjs --ticket` reports `remote-collaboration <-> run-history` gone at d1, totals 88/224/258, 0 new pairs. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002 | `workspace-run-history-service.test.ts` (DN-6 case at :119 included) passes unchanged. | Run |
| AC-003 | REQ-002 · UC-003 | The diff outside ticket records is only `workspace-run-history-service.ts`; the emitted JavaScript of that file is identical before and after (`ts.transpileModule`, comments removed). | Diff, emitted-JS comparison |
| AC-004 | REQ-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The 11 test files naming `WorkspaceRunHistoryService`, `ClosedDelegations` or `NO_CLOSED_DELEGATIONS` pass. | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The local type carries a doc comment (what it answers, who supplies it).

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01, SD-02.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round; this is the next type-only leaf. | User · Applies |
| DEC-002 | The Round 11/18 pattern (the consumer declares the one method it asks), with one refinement the Task leaves to the worker ("checks and decides the exact shape"): the run reference is imported from its owner rather than re-declared. Measured identical in effect (E7, E8); it avoids a second copy of a contract (design principle 10) and adds no folder pair (E4). | Solution Designer · Decided |
| DEC-003 | No new test. The behaviour is pinned directly by the DN-6 test (E6), and the emitted JavaScript is identical (E9), so the composition wiring cannot change. Round 18 added a wiring test because its studio wiring had no test at all; here the rule's own test already covers what this round could affect. | Solution Designer · Decided |
| DEC-004 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-004
- UC-002 → REQ-002 → AC-002
- UC-003 → REQ-002 → AC-003

## Architecture Phase Input

- DEC-002, DEC-003, E8, E9.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
