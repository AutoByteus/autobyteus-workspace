# Round 21 · The launch check owns its unusable reasons (agent-collaboration <-> launch-preferences)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15; SR-003 adds REQ-004/DEC-006 and adjusts AC-003's proof, approved by the Solution Designer within the same direction: no intended behaviour changes). Approved by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-118's saved direction.
- Task **autobyteus-118** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `95ab764bdb`.
- Evidence: investigation-notes.md E1–E11.

## Problem And Desired Outcome

- **The problem:** `agent-collaboration` and `launch-preferences` depend on each other. launch-preferences' direction is one type import, for a reason type that lives in agent-collaboration although launch-preferences decides six of its eight values (E1–E3).
- **Desired:** launch-preferences owns the six reasons it decides; agent-collaboration composes them with the router's two. The pair disappears at depth 1 (depths 2 and 3 unaffected, E6), the file-level cycle does not grow, and behaviour and stored data are unchanged.

## Stakeholders, Actors And Outcomes

- Maintainers: one owner per reason; a clearer dependency direction (agent-collaboration → launch-preferences).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone at d1; d2/d3 unchanged; 0 new; file-level group not enlarged; the one new folder edge recorded | Task done-when (1) |
| UC-002 | Behaviour · Passing through | A launch candidate is checked ("can run now") for a delegated or launched agent | An unusable candidate gets one of six reasons (E2, E10) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Passing through | A configured layer or the Model Router is skipped before a launch; the launch note shows why | The skipped layer records one of eight reasons (E2, E10) | Unchanged | Task done-when (2) |
| UC-004 | Behaviour · Passing through | Run history reads stored launch sources | `fallbacks[].reason` checked against the stored list (E3) | Unchanged; list and schema untouched | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **Exporting the six from `launch-usability-check.ts`** (variant A): enlarges the file-level cycle 403→537 (E6).
- **A local six-value union in launch-preferences with agent-collaboration's eight-value list kept separate:** two owners of the same six values (DEC-002).
- **Moving the whole eight-value type into launch-preferences:** the router's two reasons and the stored contract belong to agent-collaboration (E2, E3).

## Scope Guardrail (Mandatory)

### In Scope

- New `S/src/launch-preferences/launch-unusable-reason.ts` (import-free, type-only).
- `S/src/launch-preferences/launch-usability-check.ts` (the import and the verdict's reason type).
- `S/src/agent-collaboration/domain/launch-configuration-source.ts` (the union's definition).
- Optional one clause in `S/docs/modules/model_routing.md` near :75.

### Out Of Scope

- Any behaviour (the dead `CONFIGURED_LAUNCH_LAYERS` removal, REQ-004, changes none); `LAUNCH_CONFIGURATION_FALLBACK_REASONS`; the run-history schema; the frozen copies under `app-data-migrations/frozen/` (Task constraint); every user of `LaunchConfigurationFallbackReason`; tests; rule files.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- `LaunchConfigurationFallbackReason`'s name, file and eight values (E9); the verdict shapes; the emitted JavaScript of both modified files (E8).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | launch-preferences imports nothing from agent-collaboration. `launch-preferences/launch-unusable-reason.ts` imports nothing and exports `LaunchUnusableReason`, the six reasons the usability check decides, with a doc comment. `launch-usability-check.ts` types its unusable verdict's `reason` with it. `LaunchConfigurationFallbackReason` becomes `LaunchUnusableReason \| "router_not_active" \| "router_failed"`, with a doc comment, in the same file. | E1–E4, E6 · DEC-002 |
| REQ-002 | UC-002–004 | No behaviour change: the union keeps exactly its eight values; every reason a verdict or a skipped layer carries is unchanged; the stored list, the run-history schema and the frozen copies are untouched. | E3, E5, E8–E10 |
| REQ-004 | UC-004 | The dead current constant `CONFIGURED_LAUNCH_LAYERS` (`launch-configuration-source.ts:72` at base) is removed, in its own commit after the type-only commit. Nothing current reads it; the frozen readers import their own frozen copy, which stays. `ConfiguredLaunchLayer` (a used type) stays. | E12 · DEC-006 |
| REQ-003 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258; the file-level cyclic group is not enlarged; the new folder edge has its disposition (DEC-003). The typecheck is at its baseline, and the affected suites pass. | E6, E7 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rn agent-collaboration src/launch-preferences` is empty; `launch-unusable-reason.ts` has no import. `check.mjs --ticket` reports `agent-collaboration <-> launch-preferences` gone at d1, totals 86/224/258, 0 new pairs; its review block lists no enlarged or merged file-level group, and only the edge `agent-collaboration/domain → launch-preferences` inside the existing d2/d3 folder groups. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002, UC-003 | The existing tests that pin each reason pass unchanged (E10), including `launch-usability-check.test.ts`, `collaborator-launch-resolver*.test.ts`, `launch-configuration-notes.test.ts`, `submit-launch-choices-and-records.test.ts`. | Run |
| AC-003 | REQ-002, REQ-004 · UC-003, UC-004 | A type-level check shows the new `LaunchConfigurationFallbackReason` equals the eight-value union, with a negative control (SD-02 method). Emitted JavaScript (comments removed): `launch-usability-check.ts` identical before and after; `launch-configuration-source.ts` identical after the type-only commit, and after the separate dead-code commit equal to the base output with exactly the one statement `export const CONFIGURED_LAUNCH_LAYERS = ["agent_default", "team_default"];` removed (SR-003). The diff touches no file under `app-data-migrations/frozen/`, nor `launch-configuration-source-schema.ts`, nor the line of `LAUNCH_CONFIGURATION_FALLBACK_REASONS`, nor `ConfiguredLaunchLayer`. | Probe, emitted-JS comparison, diff |
| AC-004 | REQ-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The test files naming the launch check or the launch configuration source pass (a file skipped by its own gate stays skipped). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- Each new or changed type carries a doc comment (what it means, who decides it).

## Data Continuity And Acceptable Loss

- Stored launch sources are read as before; nothing is lost (E3, E9).

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01, SD-02.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The six reasons move to their owner, the usability check, which decides them (E2); agent-collaboration's union composes them with the two the router decides, so each value has one owner and the union's users are unaffected. A separate local six-value union would be a second copy of six values that must change together (design principle 10). | Solution Designer · Decided |
| DEC-003 | The new folder edge `agent-collaboration/domain → launch-preferences` is accepted: it points the same way as the existing agent-collaboration → launch-preferences dependency (E4), it is type-only, and its target file imports nothing, so it cannot close a cycle; the d2/d3 folder groups keep their membership (E6). Variant A, which grew the file-level cycle, was rejected (E6). | Solution Designer · Decided |
| DEC-004 | No new test: each reason is pinned by an existing test (E10), the emitted JavaScript is identical (E8), and the union's equality is proven at the type level (E9). | Solution Designer · Decided |
| DEC-006 | DI-001 (implementation, IMP-10): `CONFIGURED_LAUNCH_LAYERS` in the touched file has no current reader since d384968700 moved the current schema to `SKIPPABLE_LAUNCH_LAYERS`. Design principle 17 removes dead code in touched files, and the user's standing rule is to fix such things along the way. Removing it changes no behaviour (nothing reaches it), so the Task's "no behaviour change" holds; only AC-003's exact-JS proof is adjusted to "base JS minus exactly that statement". A separate commit keeps the type-only commit's identical-JS proof intact. | Solution Designer · Decided (SR-003) |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-004
- UC-002 → REQ-002 → AC-002
- UC-003 → REQ-002 → AC-002, AC-003
- UC-004 → REQ-002, REQ-004 → AC-003

## Architecture Phase Input

- DEC-002, DEC-003, DEC-004, E6, E8, E9.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
