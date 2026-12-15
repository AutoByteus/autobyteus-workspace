# Round 18 · workspaces stops importing run-history (type-only leaf)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round").
- Task **autobyteus-114** (part of autobyteus-98). Base origin/personal `0c6fd3a63b`.
- Evidence: investigation-notes.md E1–E6.

## Problem And Desired Outcome

- **The problem:** `workspaces` and `run-history` depend on each other. One direction is a single type import, used only to name one method (E1, E2).
- **Desired:** `workspaces` declares the one-method shape it needs. The pair disappears at depths 1–3, and behaviour is unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: a clearer dependency direction (run-history → workspaces).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | `run-history <-> workspaces` at d1–d3 (E5) | Gone; 0 new | Task done-when (1) |
| UC-002 | Behaviour · Preserved | Workspaces list with "Show application runs" off or on | App folders hidden while off, listed while on (E4) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Preserved | Studio start | The composition passes the real `ApplicationRunVisibility` (E3) | Unchanged, now pinned by a test | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **Moving `ApplicationRunVisibility` or a shared type into a common folder:** the plan forbids a generic common folder (analysis.md).
- **A lazy lookup:** also forbidden.

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/src/workspaces/workspace-manager.ts`
- a new direct test of `createLateApplicationHost`'s wiring
- an optional one-clause doc touch in `docs/modules/workspaces.md`

### Out Of Scope

- Any behaviour; `run-history`; the composition's code; rule files.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- `useApplicationRunVisibility`'s name, its argument (structurally the same) and `listVisibleWorkspaces` are unchanged.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | `workspace-manager.ts` imports nothing from `run-history/`. A local, unexported type `{ isFolderListed(rootPath: string): Promise<boolean> }`, with a doc comment naming the rule and its supplier, replaces `Pick<ApplicationRunVisibility, "isFolderListed">` at the field and the parameter. | E1 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change. The existing autobyteus-732 case keeps pinning the injected rule. A new direct test pins that `createLateApplicationHost` hands the workspace manager its own `runVisibility` (the real `ApplicationRunVisibility`), and that the folder answer follows the bound owners. | E3, E4 |
| REQ-003 | All | The pair is gone at d1–d3 with 0 new pairs. The typecheck is at its baseline, and workspaces, application-run-visibility and standalone-application-host pass. | E5 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rn run-history src/workspaces` is empty. `check.mjs --ticket` reports `run-history <-> workspaces` gone at d1 and `run-history/services <-> workspaces` gone at d2 and d3, with 0 new pairs. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002 | `workspace-manager.test.ts` autobyteus-732 case passes unchanged. | Run |
| AC-003 | REQ-002 · UC-003 | New test: `createLateApplicationHost(stub)` calls `useApplicationRunVisibility` once, with the returned `runVisibility`. Its `isFolderListed` lists a folder before binding and while "show" is on, and hides an owned folder while off once bound (with stand-in owners). Reverting the wiring line makes it fail (mutation). | Run, mutation |
| AC-004 | REQ-003 | Typecheck at its baseline. `tests/unit/workspaces`, `tests/integration/run-history/application-run-visibility.integration.test.ts` and `tests/unit/standalone-application-host` pass. The diff lists only the in-scope files plus ticket records. | Typecheck, suites, diff |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The local type carries a doc comment (what it answers, who supplies it).

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round; this is the next rank-4 type-only leaf. | User · Applies |
| DEC-002 | The Round 11 pattern: the consumer declares the one method it needs, so it does not name the supplier's class. | Solution Designer · Decided |
| DEC-003 | Add a direct test of the studio wiring. Today only the standalone host's call is pinned (E3), and the new seam makes the wiring the single place both sides meet. | Solution Designer · Decided |
| DEC-004 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-004
- UC-002 → REQ-002 → AC-002
- UC-003 → REQ-002 → AC-003

## Architecture Phase Input

- DEC-002, DEC-003, E5.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
