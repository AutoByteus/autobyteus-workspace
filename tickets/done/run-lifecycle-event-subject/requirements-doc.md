# Round 23 · The run lifecycle event states its own run subject (application-orchestration <-> runtime-management)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15) by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-122's saved direction. No decision needs the user.
- Task **autobyteus-122** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `bc38f3d7e6`.
- Evidence: investigation-notes.md E1–E14.

## Problem And Desired Outcome

- **The problem:** `application-orchestration` and `runtime-management` depend on each other. runtime-management's direction is one type import: the run lifecycle event takes its `runtimeSubject` type from the application binding record (E1, E3).
- **Desired:** the event states its own field; the pair disappears at depth 1, depths 2 and 3 are unaffected, the file-level cycle does not grow, and behaviour is unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: one dependency direction (application-orchestration → runtime-management); the runtime event no longer depends on an application record.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone at d1; d2/d3 unchanged; 0 new; file-level group not enlarged | Task done-when (1) |
| UC-002 | Behaviour · Passing through | An application's bound agent run starts working, waits, fails or ends; its observer receives lifecycle events | `agent-run-service` sends `{ runtimeSubject: "AGENT_RUN", runId, phase, … }` (E4) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Passing through | The same for a bound team run | `team-run-service` sends `{ runtimeSubject: "TEAM_RUN", … }` (E4) | Unchanged | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **Naming the AGENT_RUN / TEAM_RUN vocabulary in this round:** a separate job across ~21 files and the SDK (E13); the Task records it as a follow-up (FU-001).
- **Deriving the type from the SDK contract:** would make runtime-management depend on the application SDK; no better owner than the event itself.

## Scope Guardrail (Mandatory)

### In Scope

- `S/src/runtime-management/domain/observed-run-lifecycle-event.ts` (the import, the field's type with a doc comment, the dead `export` of `ObservedRunLifecyclePhase`).
- One assertion each in two existing lifecycle tests (E11).

### Out Of Scope

- Any behaviour; the producers and readers of the event; `models.ts`; the SDK contracts; the run-subject vocabulary (FU-001); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- The values the event carries and who receives them; the emitted JavaScript of the changed file (E9); `ObservedRunLifecycleEvent`'s name and file.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | runtime-management imports nothing from application-orchestration. `ObservedRunLifecycleEvent.runtimeSubject` is typed `"AGENT_RUN" \| "TEAM_RUN"`, with a doc comment. | E1–E3, E6 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change: the producers send the same values to the same observers; no other source file changes; the field type equals the old derived one. | E4, E8, E9 |
| REQ-003 | UC-002, UC-003 | The subject each producer sends is pinned by a test: the agent-run lifecycle test asserts `runtimeSubject: "AGENT_RUN"` on an observed event, the team-run test `runtimeSubject: "TEAM_RUN"`. Both pass before and after the type change. | E11 · DEC-003 |
| REQ-004 | All | The dead `export` of `ObservedRunLifecyclePhase` is removed; the type stays. | E12 · DEC-004 |
| REQ-005 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258; the file-level cyclic group is not enlarged. Typecheck at its baseline; the affected suites pass, the Brief Studio integration test on a built bundle. | E6, E7, E10 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 · UC-001 | `grep -rn "application-orchestration/" S/src/runtime-management` is empty. `check.mjs --ticket` reports `application-orchestration <-> runtime-management` gone at d1, totals 84/224/258, 0 new pairs, review "no finding". | Grep, cycle check |
| AC-002 | REQ-002, REQ-004 · UC-002, UC-003 | The type-equality probe (SD-01 method, scratch only) holds, with its negative control failing. Emitted JavaScript of the changed file (comments removed) identical before and after. The diff touches no other source file. | Probe, emitted-JS comparison, diff |
| AC-003 | REQ-003 · UC-002, UC-003 | The two added assertions pass with the base file and with the changed one (commit them first, or run at both). | Run |
| AC-004 | REQ-005 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The test files naming the event or its readers pass (E10's six, including `brief-studio-imported-package.integration.test.ts` on a built Brief Studio bundle, built as TESTING.md's in-repository applications row says), plus the two lifecycle test files. | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The changed field carries a doc comment.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The event states its own `runtimeSubject: "AGENT_RUN" \| "TEAM_RUN"`. The event belongs to runtime-management and is written by the run services (E4). Its subject and the binding record's are one vocabulary, the bindable run kinds, which has no owner today (E13; ARCH-REV-001 AR-001 corrected my first wording). Borrowing the field type from the binding record did not make it an owner; it made a runtime contract depend on an application record, a piece in the wrong module (design principle 11). The inline union is how the SDK's own event writes the field (E5); by the Task's scope this round adds that one inline copy and no named type, and the vocabulary's owner is FU-001. The probe proves the type is unchanged (E8), so drift fails at compile time. | Solution Designer · Decided |
| DEC-003 | Two assertions in existing tests, because no test pins the subject a producer sends (E11) and the Task asks for a direct check in that case. Added to the existing lifecycle tests rather than a new file: they already observe these events. | Solution Designer · Decided |
| DEC-004 | Design principle 17: an export nothing imports, in a touched file, is dead (as in Round 22, DEC-004). The type is used in the file and stays. | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-005 → AC-001, AC-004
- UC-002, UC-003 → REQ-002, REQ-003 → AC-002, AC-003, AC-004
- All → REQ-004 → AC-002

## Architecture Phase Input

- DEC-002–004, E4, E6–E12.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
