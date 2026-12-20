# Design Spec · autobyteus-146 · project-index-load-suite-setup

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–004, AC-001–005, DEC-001–006). Task autobyteus-146.
- Evidence: investigation-notes.md E1–E11. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: `DESIGN.md`, `TESTING.md`, ticket-scope.md; QR-001 / DEC-012 (search-model-settings).

## Current-State Read

- The suite's `reset()` still uses the pre-autobyteus-500 call, so it throws before composition (E1, E2); its `afterAll` then masks that with a second error. Its first-load assertion is the desktop budget on every host (E6).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file, 42+/8− (`evidence/SD-12-final-trial.diff`) plus step 9 (−2 lines, 1 changed).
- **architectural_risk: Low.** No production code; one existing helper and one existing product function reused; the gated suite does not run in routine gates.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Data Contract

- None. Persisted data: **Not Affected**.

## Intended Change

File `S/tests/integration/projects/project-task-index-status-load.integration.test.ts` (S = `autobyteus-server-ts`). The exact change is `evidence/SD-12-final-trial.diff` plus step 9 (SR-003); implement it as written.

1. Imports: `ProjectTaskService` only from `project-task-service.js` (drop `getProjectTaskService`, `releaseProjectTaskServiceProcessInstance`); add `runsInContainer` from `../../../src/server-addressing/runs-in-container.js` and `releaseComposedProjectTaskService` from `../../helpers/explicit-host-collaborators.js`.
2. `reset()`: `releaseComposedProjectTaskService()` in place of `releaseProjectTaskServiceProcessInstance(getProjectTaskService())` (REQ-001, DEC-001).
3. `afterAll`: `if (fake) await fake.index.shutdown();` and `if (root) await fs.rm(…)`, with a one-line comment (REQ-002).
4. Constants beside the budgets, with their comment: `CONTAINER_RESTARTS = 3`, `CONTAINER_FIRST_LOAD_ALLOWANCE = 1.25`, `CONTAINER_NOISE_FLOOR_MS = 50`; and a `projectsListRead()` helper timing `getProjectService().listProjects()` (REQ-003).
5. In the test, after the existing restart (`fake.index.shutdown(); startSearch();`): one Projects list read, then the existing first poll and 10 refreshes; then `const container = runsInContainer()`; on a container host, 2 more pairs (shutdown, `startSearch()`, Projects list read, first poll) (DEC-003). `first` stays the first pair's poll (states, desktop budget).
6. Result JSON adds `container`, `projectsListMs`, `firstLoadsMs`, `medianProjectsListMs`, `medianFirstLoadMs`, `containerFirstLoadAllowance`, `containerNoiseFloorMs`.
7. Assertions: states unchanged; container: `median(firstLoads) <= max(median(list) * 1.25, median(list) + 50)`; otherwise `first.ms < FIRST_LOAD_BUDGET_MS` (unchanged); refresh max < 300 (unchanged) (REQ-003, REQ-004).
8. Header comment: QR-001 per host, as in the trial; the test name adds "(in a container: no slower than the Projects list)".
9. **SR-003 (DI-001):** `seeded` keeps only `ms`: `const seeded = { ms: 0 };`, and the two write-only updates `seeded.projects++;` and `seeded.tasks += TASKS;` in the seeding loop are deleted. Nothing reads them (the result JSON takes `PROJECTS` and `TASKS`; IMP-03), dead since the suite was added (`8469d4bcf5`); principle 17 removes dead code in a touched file. No output, assertion or backlog change.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| The suite | Steps 1–9 | REQ-001–004; step 9 principle 17 |

Keep: every production file; every other test; budgets; TESTING.md (second question: `q2-gated-suite-check.md`, wording to the Project Task Manager). Follow-ups: FU-001 (desktop budget on the Mac), FU-002 (the gated-suite run rule, pending its wording decision).

## Use Cases And Production Paths (Mandatory)

- UC-001: `beforeAll` → `reset()` → helper returns (no process instance) → seeding with the suite's own services. UC-002/003: the same reads production serves: `indexStatus()` + `modelsStatus()` (one Embedding poll) and `listProjects()` (GraphQL `projects`).

## Task Design Health Assessment (Mandatory)

- Change posture: test repair. Root cause: a product change updated the ungated suites but not this gated one (E2), and nothing ran it. The class behind it is the second question.

## Ownership Overlap Check · Reuse Check · Dependency Rules

- Reuses `releaseComposedProjectTaskService` (test helper) and `runsInContainer` (the node's own container fact, which NA-4 and the network facts use). No new helper, no production dependency.

## Interface Boundary Mapping / Check · Empty Indirection Check · Folder Boundary Check

- Not applicable: a test file; no src import edge changes.

## Legacy Removal Policy / Removal Plan (Mandatory)

- The old getter call is removed; no fallback.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Create the process instance with `freshProcessTaskService()` in `reset()` | The suite never uses it (E3); creating an unused process service adds state to release |
| Compare a single first load with the median list read | Ratios 0.95–1.18 on one host (E8): flaky |
| Allowance 1.0 (literal) | Median ratios 1.03–1.07: the status read does slightly more than the list read; would fail on every container host |
| Raise the 1000 ms budget | Task constraint; QR-001 sets 1 s on the desktop host |

## Change / Refactor Sequence

1. One commit with steps 1–9.
2. AC-001 (base and change at 4 × 50), AC-002 (mutation, restore, hash), AC-003 (full size alone, JSON), AC-005 (typecheck). One heavy job at a time.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input, no package, no fresh-start path.

## Key Tradeoffs / Risks

- The container check takes 2 more pairs (about 3 s at full size). The allowance is measured on one host (investigation "Assumptions").

## Design Walk (Mandatory)

- UC-001: trial at 4 × 50 passes; base fails with the getter error (measured).
- UC-002: trial at full size passes, ratio 1.07 (measured `SD-11`).
- UC-003: assertion unchanged (diff); measured by the Mac team (FU-001).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Run the gated suite alone, `--maxWorkers=1`, with `TEST_STATUS_LOAD_OUT=<file>` (console output is not captured by the reporter); full size seeds in 1–2.5 min.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`. Never commit `dist/` (stage by path).
