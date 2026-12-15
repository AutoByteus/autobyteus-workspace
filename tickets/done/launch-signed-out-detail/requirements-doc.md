# Round 24 · The launch check owns its signed-out detail (agent-execution <-> launch-preferences)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15) by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-124's saved direction. No decision needs the user.
- Task **autobyteus-124** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `f1128b47c5`.
- Evidence: investigation-notes.md E1–E13.

## Problem And Desired Outcome

- **The problem:** `agent-execution` and `launch-preferences` depend on each other. launch-preferences' direction is one import: the launch check's own signed-out detail text, which lives in agent-execution's error file (E1, E2).
- **Desired:** the text lives with its only user; the pair disappears at depth 1, depths 2 and 3 are unaffected, the file-level cycle does not grow, and every sentence stays character-identical.

## Stakeholders, Actors And Outcomes

- Users and agents: the same refusal and note texts. Maintainers: one dependency direction (agent-execution → launch-preferences).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone at d1; d2/d3 unchanged; 0 new; file-level group not enlarged | Task done-when (1) |
| UC-002 | Behaviour · Passing through | A delegation, collaborator add or launch checks a candidate whose external runtime is signed out (availability or the node's facts) | Verdict `{ usable: false, reason: "signed_out", detail: "<Runtime> isn't signed in on the node the agent would run on (sign in to <Runtime> in Settings → Agent Runtimes for that node)." }` (E2, E10, E11) | Unchanged, for each of the five external runtimes | Task done-when (2) |
| UC-003 | Behaviour · Passing through | A run fails or a start is refused because its runtime is not signed in | The run-time text and `RuntimeNotSignedInStartError` (E3) | Unchanged | Task done-when (2) |

### Rejected Or Unclear Scenarios

- **AutoByteus signed out:** no sign-in exists; the node's facts never list it (E11). Not a supported scenario.
- **Merging the two texts into one owner:** two sentences for two situations, decided apart (E5).

## Scope Guardrail (Mandatory)

### In Scope

- `S/src/agent-execution/domain/runtime-not-signed-in-error.ts` (the function removed).
- `S/src/launch-preferences/launch-usability-check.ts` (the import removed, the function added module-private, the two dead `export`s).
- One test case in `S/tests/unit/launch-preferences/launch-usability-check.test.ts`.

### Out Of Scope

- Any text or behaviour; the run-time text, the code constant and the start error; the settings hint elsewhere; docs (E13); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other pairs, one per round.

### Preserved Behavior Boundary

- Every sentence character for character; the verdicts' shapes; the emitted JavaScript apart from the moved statement and the dropped `export`s (E8).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | launch-preferences imports nothing from agent-execution. `runtimeSignedOutDetail` moves, with its doc comment and unchanged body, into `launch-usability-check.ts` as a module-private const. | E1, E2, E6 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change: every signed-out detail sentence is character-identical; the run-time text, the code constant and the start error stay in agent-execution, unchanged. | E3, E8 |
| REQ-003 | UC-002 | A test pins the launch detail sentence, written out literally, for each of the five external runtimes, through the launch check. It passes before and after the move. | E10, E11 · DEC-003 |
| REQ-004 | All | The dead `export` of `LaunchUsabilityResult` and `invalidModelMessage` is removed; both stay. | E12 · DEC-004 |
| REQ-005 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258; the file-level cyclic group is not enlarged. Typecheck at its baseline; declaration emit 0 errors; the affected suites pass. | E6, E7, E9 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 · UC-001 | `grep -rn "agent-execution/" S/src/launch-preferences` is empty. `check.mjs --ticket` reports `agent-execution <-> launch-preferences` gone at d1, totals 83/224/258, 0 new pairs, review "no finding". | Grep, cycle check |
| AC-002 | REQ-002, REQ-004 · UC-002, UC-003 | Emitted JavaScript (comments removed): the error file equals the base output minus exactly the moved statement; the launch check equals the base output with the import replaced by that statement without `export`, and `invalidModelMessage` without `export`. Declaration emit 0 errors. The diff touches no other source file. | Emitted-JS comparison, diff |
| AC-003 | REQ-003 · UC-002 | The new case passes with the base files and with the changed ones (commit it first, or run at both). | Run |
| AC-004 | REQ-005 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The 19 affected test files (E9) pass; three gated e2e files skip by their own gates, `grok-build-runtime-replay.e2e.test.ts` runs. | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None: the texts clients show are unchanged.

## Quality And Non-Functional Requirements

- The moved function keeps its doc comment.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- The texts reach clients and agents unchanged (REQ-002).

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The launch detail moves to its only user, the launch check, as a module-private const: its doc comment already names it the launch check's detail (E2), and nothing else uses it. In the check's own file rather than a new one: it is one small function with one caller; the file grows from 250 to about 259 lines. The run-time text stays: it is a different sentence for a different situation (E5; requirement-change test). | Solution Designer · Decided |
| DEC-003 | One literal-table test over the five external runtimes, because two of the five are pinned today (E10) and the Task asks for a direct check of the rest. Literal sentences, not a re-computation, so a change of one character fails. AutoByteus is left out: it cannot be signed out (E11). | Solution Designer · Decided |
| DEC-004 | Design principle 17: exports nothing imports, in a touched file, are dead (as in Rounds 22–23). Both are used in the file and stay; declaration emit has 0 errors without the `export`s (E7). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-005 → AC-001, AC-004
- UC-002 → REQ-002, REQ-003 → AC-002, AC-003, AC-004
- UC-003 → REQ-002 → AC-002, AC-004
- All → REQ-004 → AC-002

## Architecture Phase Input

- DEC-002–004, E2–E12.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
