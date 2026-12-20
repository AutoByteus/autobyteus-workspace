# autobyteus-137 · The tracked-imports architecture test gets a bound for its repository scan

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within Task autobyteus-137's saved direction (Project Task Manager, from Round 28's FU-003) and the user's standing Task 98 direction ("you decide, same approach, slowly and steady"). No decision needs the user: TESTING.md already allows a heavy test its own timeout (E5), so no rule file changes.
- Task **autobyteus-137** (part of autobyteus-98, base-red tests group (e)). Requested by: /project_task_manager. Base origin/personal `b2d014b1be`.
- Evidence: investigation-notes.md E1–E9.

## Problem And Desired Outcome

- **The problem:** `S/tests/architecture/others/tracked-imports.test.ts:25` runs the repository-wide tracked-import scan synchronously under vitest's default 5000 ms. The scan passes (zero unresolved imports) but takes about 3–11 s depending on the machine and its load, so the case fails on time, not on what it checks (E1–E4). It was first reported on 2026-11-18 and recurred in Round 28.
- **Desired:** the case has an explicit, named bound sized to the scan, with its reason, as the repository's existing whole-source scans have (E5); it passes reliably alone and in the whole unit suite; what it asserts, and its untracked-file control case, stay exactly as they are.

## Stakeholders, Actors And Outcomes

- Every agent and CI-like local run of `test:unit`: no false red. Maintainers: the guarantee (tracked code imports only tracked files) keeps running on every suite run.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | `test:unit` (or the file alone) runs the repository case | Fails "Test timed out in 5000ms" while the scan passes (E2, E3) | Passes; a scan that finishes after the bound still fails (vitest reports the timeout once the synchronous scan returns; a scan that never returns is not stopped, SR-003) | Task text |
| UC-002 | Test · Passing through | The control case builds a temporary repository with an ignored import | Fails then passes as designed (E1) | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- `S/tests/architecture/others/tracked-imports.test.ts`: a named timeout constant with its reason, applied to the repository case.

### Out Of Scope

- `scripts/check_repository_artifact_hygiene.py` (the checker; a speed-up is DEC-002's rejected option and a build input, E6); the control case's body; any other test; `vitest.config.ts`'s global timeout; rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Making the scan faster; changing what the scan covers.

### Preserved Behavior Boundary

- The two cases' assertions, the spawned command and its arguments are byte-identical; only the repository case's vitest timeout changes.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | The repository case runs with an explicit timeout from a named module constant (`REPOSITORY_SCAN_TIMEOUT_MS`), with a comment stating why (a synchronous whole-checkout scan; its duration grows with the repository and the machine's load) and that the bound is the work's, not a timing assertion; the value follows DEC-003. | E1–E5, E7 · DEC-001, DEC-003 |
| REQ-002 | UC-001, UC-002 | Nothing else in the file changes; the control case keeps the default timeout (E8). | E1, E8 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 · UC-001, UC-002 | `git diff` of the ticket touches only the test file: the constant and its comment, and the timeout argument of the repository case; the assertions and the spawned command are unchanged. | Diff |
| AC-002 | REQ-001 · UC-001 | The file passes alone three times in a row, each run's repository-case duration recorded. | Run |
| AC-003 | REQ-001 · UC-001, UC-002 | The whole unit suite (`pnpm test:unit` from `S`, its own settings) runs with the file passing; the repository case's duration in that run is recorded and below the bound. Failures of other files are recorded with their base status (the NAS-80 case, `node-access-boundaries.test.ts:90`, fails on the base). | Run |
| AC-004 | REQ-001 · UC-001 | Negative control: with the bound temporarily set below the measured duration (e.g. 1 ms), the case fails with vitest's timeout; restored afterwards (not committed). | Run |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- A passing run is not slowed: vitest's timeout only fails a case whose run took longer than the bound.

## Data Continuity And Acceptable Loss

- Nothing stored.

## External Contracts And Dependencies

- None.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The Task's direction: a bound sized to the scan with its reason stated, or a faster scan; keep the assertions and the control case; no rule-file change (TESTING.md already allows a heavy test its own timeout, E5). | Project Task Manager (Task text) · Applies |
| DEC-002 | **Bound, not a faster scan.** The scan's time is about one third reading 7,533 files (54 MB) and two thirds regular expressions (E4); a faster checker would edit `scripts/**`, a build input that also runs in the desktop release's metadata job (E6), so it needs the fresh-start build proof, while the failure is the test's bound against its own CPU-bound work, the case TESTING.md assigns to the test (E5). The repository fixed the same failure the same way in autobyteus-426 (E7). A faster checker remains possible later; nothing here prevents it. | Solution Designer · Decided |
| DEC-003 | **The value: 60 s.** Observed alone: 2.7–4.9 s here, 8.7 s and 11.0 s in earlier runs (E3); in the whole unit suite on the base: 2.4 s on a quiet machine (E9); the slow figures come with other agents' load. The repository's scan grows with every tracked file (126,539 tracked, 7,533 scanned now). 60 s is more than five times the slowest observation; it fails a scan that finishes later than that, and does not stop one that never finishes (SR-003: no hang of the checker has been seen, and adding `spawnSync`'s own `timeout` for one would be defensive machinery for an unobserved case, DESIGN.md "Speculative defensive machinery"); the whole-source scans' 30 s (E7) covers a 2 s scan, this one is up to 11 s. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: only a server test file changes (no item of TESTING.md "Fresh-start build" "When" list). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold also stands). Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001 → AC-001–AC-004
- UC-002 → REQ-002 → AC-001, AC-003

## Architecture Phase Input

- DEC-002, DEC-003, E1–E9.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
