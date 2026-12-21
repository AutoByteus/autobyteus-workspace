# embeddings.md states the status-poll load budgets per host, as the merged load suite tests them

## Document Status

- Status: **Approved** (SR-001, 2026-12-21) by the Solution Designer, within Task autobyteus-147's direction ("align the doc with the test as merged; the team words the doc"). No decision needs the user. The 1.25 allowance stays, by the Task's default (autobyteus-146 FU-003 is still unanswered).
- Task **autobyteus-147**: standalone, not part of autobyteus-98. Requested by /project_task_manager. Base origin/personal `150b52b217`.
- Evidence: investigation-notes.md E1–E4.

## Problem And Desired Outcome

- **The problem:** `autobyteus-server-ts/docs/modules/embeddings.md:206–207` describes the gated load suite with "budget 1 s" only (E1). The merged suite holds 1 s only outside containers. In a container it compares the first load with the Projects list, and on every host it holds each refresh under 300 ms (E2), as QR-001 says (E3).
- **Desired:** the doc's entry says what the suite checks on each host.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Documentation · Changed | A reader of the module doc, or a tester about to run the suite | Reads one 1 s budget for every host (E1) | Reads the per-host first-load check and the 300 ms refresh limit (E2) | Task text |

## Scope Guardrail (Mandatory)

### In Scope

- The one bullet at `autobyteus-server-ts/docs/modules/embeddings.md:206–207`.

### Out Of Scope

- Any test or production change.
- Any other doc. No other doc names the suite or its budget (E4).
- Rule files.
- A change to the allowance (autobyteus-146 FU-003; the Project Task Manager comments on the Task if the user changes it).

### Preserved Behavior Boundary

- No code changes.

### Review Authority

- Standing user rule: architecture review, then code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | The bullet states every timing check of the merged suite (not the fixture's state check at `:139`): | E2 |
|  |  | its size (20 Projects × 1,000 Tasks) and gate; | |
|  |  | outside a container, the first poll after a restart takes under 1 s; | |
|  |  | in a container (`runsInContainer()`), three restarts each read the Projects list and then poll once, and the median poll takes at most the greater of 1.25 × the median list read and that median + 50 ms; | |
|  |  | every later refresh takes under 300 ms on every host. | |

## Acceptance Criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-001 | REQ-001 | Read the new bullet against the merged test (`FIRST_LOAD_BUDGET_MS`, `REFRESH_BUDGET_MS`, `CONTAINER_RESTARTS`, `CONTAINER_FIRST_LOAD_ALLOWANCE`, `CONTAINER_NOISE_FLOOR_MS`, and the timing assertions at `:140–145`). Every number and comparison matches: strict `<` for 1 s and 300 ms; `≤` for the container comparison. |
| AC-002 | — | `git diff` touches only that bullet in `embeddings.md`, plus ticket records. |
