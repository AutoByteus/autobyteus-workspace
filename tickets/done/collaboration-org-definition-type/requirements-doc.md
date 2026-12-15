# Round 22 · Collaboration declares what it reads of an Org definition (agent-collaboration <-> agent-org-definition)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15) by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-121's saved direction. No decision needs the user.
- Task **autobyteus-121** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `f291892fae`.
- Evidence: investigation-notes.md E1–E11.

## Problem And Desired Outcome

- **The problem:** `agent-collaboration` and `agent-org-definition` depend on each other. collaboration's direction is one type import of the Org definition class, to read two of its fields (E1, E3), although the Org definition is built on collaboration's own handoff contract (E2).
- **Desired:** collaboration declares only what it reads of an Org definition; the pair disappears at depth 1, depths 2 and 3 are unaffected, the file-level cycle does not grow, and behaviour is unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: one dependency direction (agent-org-definition → agent-collaboration); collaboration's resolved Org type says exactly what collaboration uses.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone at d1; d2/d3 unchanged; 0 new; file-level group not enlarged | Task done-when (1) |
| UC-002 | Behaviour · Passing through | An Org definition is saved or admitted (validation), or an Org is launched or its container planned: the Org's handoffs are compiled (`compileOrg`) | Each Org-level handoff becomes `{ from, to, rules }` with resolved addresses; an invalid rule is refused with `COLLABORATION_HANDOFF_*` and a message naming `AgentOrg '<name>'` (E3, E5, E9) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Passing through | The same flows read a resolved Org's members (endpoint catalog, launch configuration, container plan) | Read `members`/`definitionId` (E3) | Unchanged | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **`Pick<AgentOrgDefinition, "name" | "handoffs">`:** keeps the import, so the cycle stays.
- **Copying the handoffs into a new object in the resolver:** a behaviour change (a copy) the Task rules out; not needed, a mutable array fits the readonly type (E4).

## Scope Guardrail (Mandatory)

### In Scope

- `S/src/agent-collaboration/definition/resolved-collaboration-topology.ts` (the import, the `definition` field's type, and the two dead `export` keywords, E10).
- A new direct test of `compileOrg` (E9), under `S/tests/unit/agent-collaboration/collaboration/`.

### Out Of Scope

- Any behaviour; the resolver, the compiler and every other user of `ResolvedAgentOrgDefinition`; the Team side (`ResolvedFlatTeamDefinition`); the frozen copies under `app-data-migrations/frozen/`; rule files.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- `compileOrg`'s results and messages; the identity of the object the resolver passes (no copy); the emitted JavaScript of the changed file (E8); the names and file of every type that has an importer.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | agent-collaboration imports nothing from agent-org-definition. `ResolvedAgentOrgDefinition.definition` is typed `Readonly<{ name: string; handoffs: readonly CollaborationHandoff[] }>` with collaboration's own `CollaborationHandoff`, with a doc comment (what collaboration reads; the Org definition resolver supplies it). | E1–E4, E6 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change: the resolver keeps passing the same `AgentOrgDefinition` object; `compileOrg` gives the same result and messages; no other file changes. | E3–E5, E8 |
| REQ-003 | UC-002 | A direct test pins `compileOrg` for an Org built with the real `AgentOrgDefinition` class: its compiled Org-level handoff and its owner label in a refusal message. It passes before and after the type change. | E9 · DEC-003 |
| REQ-004 | All | The dead `export` of `ResolvedAgentOrgDefinitionAgent` and `ResolvedAgentOrgDefinitionTeam` (exported, imported nowhere; used only inside the file) is removed; the types stay. | E10 · DEC-004 |
| REQ-005 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258; the file-level cyclic group is not enlarged. Typecheck at its baseline; the affected suites pass. | E6, E7 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 · UC-001 | `grep -rn "agent-org-definition/" S/src/agent-collaboration` is empty. `check.mjs --ticket` reports `agent-collaboration <-> agent-org-definition` gone at d1, totals 85/224/258, 0 new pairs, review "no finding". | Grep, cycle check |
| AC-002 | REQ-002, REQ-004 · UC-002, UC-003 | Emitted JavaScript of `resolved-collaboration-topology.ts` (comments removed) identical before and after. The diff touches no other source file. | Emitted-JS comparison, diff |
| AC-003 | REQ-003 · UC-002 | The new test passes with the base `resolved-collaboration-topology.ts` and with the changed one (run it at both, or commit the test first). | Run |
| AC-004 | REQ-005 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The affected suites pass (E7's eight files plus the new test). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The changed field carries a doc comment.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-00, SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | Collaboration declares what it reads of the Org definition (name, handoffs), typed with its own `CollaborationHandoff`. The Org definition is built on that contract (E2), so the dependency runs agent-org-definition → agent-collaboration, and the back import was a piece in the wrong module (design principle 11). This is a narrowed type the consumer owns, as accepted in Rounds 11 and 18–20, not a second copy of the class: the class still owns its fields, and the compiler checks that it fits where the resolver assigns it (E4, E5), so drift fails at build time. | Solution Designer · Decided |
| DEC-003 | One direct test, because no existing test pins `compileOrg`'s result or label (E9), and the Task asks for one in that case. It builds the Org with the real class, so it also shows that the class fits the narrowed type. | Solution Designer · Decided |
| DEC-004 | Design principle 17 counts an export that nothing imports as dead, in a touched file. The two member-variant types are used inside the file and stay; only their `export` goes. The union `ResolvedAgentOrgDefinitionMember` remains the exported shape, which its readers narrow by `kind`. Emitted JS is unaffected (types). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-005 → AC-001, AC-004
- UC-002 → REQ-002, REQ-003 → AC-002, AC-003, AC-004
- UC-003 → REQ-002 → AC-002, AC-004
- All → REQ-004 → AC-002

## Architecture Phase Input

- DEC-002–004, E3–E10.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
