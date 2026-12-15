# Round 20 · collaboration-definition-admission stops importing agent-package-definitions (type-only leaf)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-116's saved direction.
- Task **autobyteus-116** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `4e0cf3e49e`.
- Evidence: investigation-notes.md E1–E8.

## Problem And Desired Outcome

- **The problem:** `agent-package-definitions` and `collaboration-definition-admission` depend on each other. The admission direction is a single type import, used only to type one function's parameter (E1, E2).
- **Desired:** admission types that parameter with its own failure shape. The pair disappears at depth 1 (depths 2 and 3 are unaffected, E6), and behaviour is unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: a clearer dependency direction (agent-package-definitions → collaboration-definition-admission).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone at d1; d2/d3 unchanged; 0 new | Task done-when (1) |
| UC-002 | Behaviour · Passing through | Admission scan or `requireAvailable` (startup scan, new-work surfaces, Definition Problems) over a package Team or Org that fails to load | Unavailable with the load issue's code and reason (E4) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Passing through (defensive) | An entry with neither a definition nor a load issue | Default failure `DEFINITION_CONTRACT_INVALID` / "The definition could not be loaded." (E1); the store never produces such an entry (E5) | Unchanged, byte-identical | Task direction ("the null path must stay exactly as it is") |

### Rejected Or Unclear Scenarios

- **Moving `DefinitionLoadIssue` or a shared type into a common folder:** the plan forbids a generic common folder.
- **Removing the default branch as unreachable:** the Task requires it to stay; recorded as FU-001.

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/src/collaboration-definition-admission/services/definition-admission-service.ts` (types only).

### Out Of Scope

- Any behaviour; `agent-package-definitions/`; the Team and Org definition services; the default failure; tests; rule files.

### Non-Goals

- Other pairs, one per round. Tightening the admission entry type (FU-001).

### Preserved Behavior Boundary

- `failureOf`'s body, both branches and the default failure text are unchanged; the emitted JavaScript is identical (E7).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `definition-admission-service.ts` imports nothing from `agent-package-definitions/`. `failureOf`'s parameter is admission's own failure shape, `Readonly<{ code: DefinitionAdmissionDiagnosticCode; reason: string }> \| null`, with a doc comment saying what it receives (a definition service's load issue). | E1, E3 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change. The existing admission tests pass unchanged; `failureOf`'s body and default failure are untouched. | E4, E5, E7 |
| REQ-003 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258. The typecheck is at its baseline, and the affected suites pass. | E6 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rn agent-package-definitions src/collaboration-definition-admission` is empty. `check.mjs --ticket` reports `agent-package-definitions <-> collaboration-definition-admission` gone at d1, totals 87/224/258, 0 new pairs. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002 | `definition-admission-service.test.ts` (the cases at :71–81, :83–98, :100–115) passes unchanged. | Run |
| AC-003 | REQ-002 · UC-003 | The diff outside ticket records is only `definition-admission-service.ts`, and within it only the import line, the parameter type and a doc comment; the emitted JavaScript of that file is identical before and after (`ts.transpileModule`, comments removed). | Diff, emitted-JS comparison |
| AC-004 | REQ-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The test files naming `DefinitionAdmissionService` pass. | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The parameter carries a doc comment (what it receives, from whom).

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round; this is the next type-only leaf. | User · Applies |
| DEC-002 | The consumer types what it reads in its own vocabulary: admission's failure shape already exists (`AdmissionSource["failure"]`, :30), and the load-issue codes are a subset of admission's codes (E3), so no supplier record is re-declared and no new type name is needed. Writing it inline (rather than a named alias) keeps the change to one line; the implementer may name it if the code reads better, without changing the shape. | Solution Designer · Decided |
| DEC-003 | No new test. The issue path is pinned by three existing cases through the real store (E4). The default path has no test, but the store never produces it (E5), and the emitted JavaScript is identical (E7), so this round cannot change it; a test of a path production never takes would be test-only scaffolding (DESIGN.md rule 11). The unreachability is FU-001. | Solution Designer · Decided |
| DEC-004 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-004
- UC-002 → REQ-002 → AC-002
- UC-003 → REQ-002 → AC-003

## Architecture Phase Input

- DEC-002, DEC-003, E6, E7.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
