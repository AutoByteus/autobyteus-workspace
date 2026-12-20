# Gated suite project-task-index-status-load starts again, and its first-load check follows QR-001 per host

## Document Status

- Status: **Approved** (SR-001, 2026-12-20). The fixture fix is within the Task's direction (Solution Designer). The first-load assertion per host is option B, **decided by the Project Task Manager** 2026-12-20 as the encoding of QR-001's approved text (no new user decision; the Project Task Manager's reading of QR-001 and DEC-012).
- Task **autobyteus-146** (standalone, not part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `02ef7b30b0`.
- Evidence: investigation-notes.md E1–E11.

## Problem And Desired Outcome

- **The problem:** the gated load suite cannot start (E1): its reset asks for a process service that no longer exists before composition (E2). With that fixed, it runs, but on a container host it fails on a desktop-only budget the requirement does not set there (E5, E6).
- **Desired:** with the gate on, the suite starts and runs on any host; it checks QR-001 as approved: 1 s first load on a host that is not a container, no slower than the Projects list on a container host, every refresh within 300 ms everywhere.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Broken | A tester runs the suite with `RUN_PROJECT_INDEX_STATUS_LOAD=1` | `beforeAll` throws at `reset()`; `afterAll` adds a `fake.index` error (E1) | Starts, seeds, measures, asserts | Task text |
| UC-002 | Test · Changed | Same, on a container host | Fails only on the 1000 ms first-load budget (E5) | First load compared with the Projects list for the same backlog (E6, decision 1) | Project Task Manager decision B |
| UC-003 | Test · Passing through | Same, on a host that is not a container | 1000 ms budget (E6) | Unchanged | QR-001 |

### Rejected Or Unclear Scenarios

- Changing any budget number: rejected (Task constraint).

## Scope Guardrail (Mandatory)

### In Scope

- `S/tests/integration/projects/project-task-index-status-load.integration.test.ts` only: the reset through the existing helper, the `afterAll` guard, the per-host first-load check with its measurement and stated allowance, the header comment and the test name; and the two write-only seeding counters `seeded.projects`, `seeded.tasks` removed (dead code in the touched file, SR-003).

### Out Of Scope

- Any production code; any other test; budgets (1000 ms, 300 ms); the states assertion; TESTING.md or any rule file (the second question's wording goes to the Project Task Manager); other gated suites.

### Non-Goals

- Making the Project store faster (DEC-012's own follow-up).

### Preserved Behavior Boundary

- Production code untouched. On a host that is not a container every assertion is as before.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | With the gate on, `beforeAll` completes without a composition: the reset releases a process Task service only if one exists. | E1–E3 |
| REQ-002 | UC-001 | A failed `beforeAll` leaves only its own error: `afterAll` does not fail on resources `beforeAll` never made. | E4 |
| REQ-003 | UC-002 | On a container host (the product's `runsInContainer()`), the first load is compared with the Projects list (`ProjectService.listProjects()`, the GraphQL `projects` read) for the same backlog in the same run: 3 interleaved pairs (restart, Projects list read, first load), median first load ≤ max(median Projects list × 1.25, median Projects list + 50 ms). The allowance and floor are stated in the test and reported. | E6–E8, decision 1 |
| REQ-004 | UC-003 | On a host that is not a container, the first load stays within 1000 ms; refreshes within 300 ms and the states assertion stay on every host. The result JSON adds the host fact, the Projects list reads and the first loads. | E6, decision 1 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | On base, `RUN_PROJECT_INDEX_STATUS_LOAD=1 TEST_STATUS_LOAD_PROJECTS=4 TEST_STATUS_LOAD_TASKS=50` fails with the getter error (recorded); on the change the same run passes. `git grep -n "getProjectTaskService\|releaseProjectTaskServiceProcessInstance" -- <the suite>` is empty. | Run on base and change, grep |
| AC-002 | REQ-002 · UC-001 | Scratch mutation: the old getter call restored in `reset()` makes `beforeAll` fail; the output has no `fake.index` TypeError. Restored afterwards (file hash recorded). | Mutation run |
| AC-003 | REQ-003, REQ-004 · UC-002 | Full size (20 × 1,000), run alone with no other test job, `--maxWorkers=1`, with `TEST_STATUS_LOAD_OUT`: passes on this container host; the JSON shows `container: true`, 3 Projects list reads, 3 first loads, their medians, states 17 ready / 3 needsUpdate, refresh max < 300 ms. The measured times and host load are reported to the Project Task Manager. | Run |
| AC-004 | REQ-004 · UC-003 | The diff shows the non-container branch asserts `first.ms < 1000` as before, and the refresh and states assertions unchanged. On a host that is not a container: FU-001 (Mac team). | Diff review; FU-001 |
| AC-005 | All | Only the suite file changes; no production file; typecheck at baseline (production 0; tests 845 in 274). | Diff, typecheck |

## Data Continuity And Acceptable Loss

- Nothing stored.

## External Contracts And Dependencies

- None. The suite imports a product function (`runsInContainer`) and an existing test helper.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Reuse `releaseComposedProjectTaskService()`: the helper autobyteus-500 made for exactly this case and five suites use (E2). | Solution Designer · Decided |
| DEC-002 | Option B (decision 1): QR-001's text sets 1 s on the desktop host and "no slower than the Projects list" on a Docker node. | Project Task Manager · Decided |
| DEC-003 | Interleaved pairs and medians, 3 pairs: a single first load is noisy (E8). The order is a user's (Projects page, then Embedding). Only on a container host, so the non-container run is as before. | Solution Designer · Decided |
| DEC-004 | Allowance 1.25 (measured ratios 1.03–1.07, E8) and floor 50 ms (smoke size reads of 12–16 ms). Looser than a literal 1.0: the status read does more than the list read (fingerprints, index status). Reported to the Project Task Manager, who asked that any tolerance be stated and reported. | Solution Designer · Decided; reported |
| DEC-005 | The second question is answered in `q2-gated-suite-check.md`; its wording goes to the Project Task Manager; no rule file changes here. | Task text |
| DEC-006 | Standing user rules: architecture review, code review, finalization without asking, no release or tag. Tell the Project Task Manager the merge commit, send the follow-ups file and the second-question answer. NAS-80 (827 B) and the seven app-data-migration order tests (827 C) recorded as predating if seen. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-002 → AC-001, AC-002, AC-005
- UC-002 → REQ-003 → AC-003
- UC-003 → REQ-004 → AC-004

## Readiness Check

- Content ready for approval: yes. Approved basis ready for design: yes, SR-001.
