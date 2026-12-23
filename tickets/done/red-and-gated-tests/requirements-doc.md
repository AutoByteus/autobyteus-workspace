# The tests that still fail on `personal` pass, and say why when they cannot

## Document Status

- Status: **Approved** (SR-001, 2026-12-23) by the Solution Designer, within the direction of Task autobyteus-153. No decision needs the user.
- Task **autobyteus-153** of umbrella Task autobyteus-98, requested by /project_task_manager. Base origin/personal `d8efb41f67` (the failures were measured on `0b243f0d3e`).
- Evidence: investigation-notes.md E1–E19. The items are the follow-ups of autobyteus-151 (`tickets/done/e2e-test-setup-hygiene/follow-ups.md`).

## Problem And Desired Outcome

- **The problem:** some tests fail on `personal`. One is in the ordinary integration run, so that run is red for everybody. Three fail in the unit and architecture runs on this container. The others sit behind a gate (`RUN_…=1`), so no ordinary run shows them. While they fail, nobody can tell a new fault from an old one.
- **Desired:** each of them passes, or its cause is stated with evidence. A test whose expectation is out of date expects what the product does today, and checks as much as before. A fault of the product is repaired or reported.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test run · Changed | A person or agent runs `pnpm test:integration` | One case fails (E1) | Passes | Task, "fix first" |
| UC-002 | Test run · Changed | The same with a scripted gate set | 9 named tests fail (E2), and 26 more behind the Antigravity gate (E3, E4) | Pass | Task A; same-cause tests taken in, Project Task Manager informed |
| UC-003 | Test run · Changed | Unit, architecture and gated e2e tests run in a container as root, with the server package built | 3 unit and architecture files and two e2e files fail (E5, E6, E15); two e2e cases cannot run as root at all (E17) | Pass, on every computer | Task B |
| UC-004 | Test run · Changed | A suite starts a built server on an AutoByteus image host | The server acts as an image node: it uses and installs the node's own agent runtimes (E7) | It acts as an ordinary computer's node, on every computer | Task C, FU-003 |
| UC-005 | Test run · Changed | Any server test run, and any suite that starts a built server | Prisma asks `checkpoint.prisma.io` for its version (E8) | It does not | Task C, FU-012 (part) |
| UC-007 | Test run · Changed | The token meter probe without a server; the shutdown suite with its gate | The probe fails (E16); the shutdown suite fails now and then (E18) | Pass | Found by this Task's own acceptance runs |
| UC-006 | Test run · Preserved | A live suite with its gate and vault | Reaches its provider | Unchanged | Task: no test weakened |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why |
| --- | --- | --- |
| A provider sends one 543,000-token part to a model with a 65,536-token window (the `read_file` case, E2) | Contrived | It is only the test's sizes. The product ends such a turn with a clear message, as autobyteus-90 decided. The test's model now has room |
| The scripted `agy` treats an unknown command as a run (E2) | Contrived | Only the test's stand-in does this. The real CLI answers `login --status` |

## Scope Guardrail (Mandatory)

### In Scope

- Test files, test helpers, fixtures and shared test setup of the server package; `test-support/`; one web probe; two statements in module documents that a check here showed to be wrong.

### Out Of Scope

- Production code: no fault was found in it.
- `context-file-storage-runtime` (4 failures, autobyteus-708).
- Gates that need a real provider, an account or a download.
- What the started programs still ask of the internet besides Prisma's version (FU-001), and network clients the guard of autobyteus-151 does not see (FU-013 of that ticket; E9).
- Rule files. The proposed TESTING.md text of autobyteus-151 still waits for the user's answer.

### Preserved Behavior Boundary

- Every guarantee a repaired test checked stays checked. No case is removed, skipped or given a longer limit.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | The integration run passes. Every other stand-in for an agent backend that would meet the same call has it. | Task, FU-009 |
| REQ-002 | UC-002 | The nine tests of FU-008 and the multi-artifact test of FU-007 pass, each repaired at its own cause. | Task A, B |
| REQ-003 | UC-002 | Every other test behind the Antigravity gate that fails for one of these causes passes. | Task ("find each cause first"); same cause, same repair |
| REQ-004 | UC-003 | The server package contents test passes with a built package, and the root-only cases pass as root and as an ordinary user, with the same failure really happening. | Task B |
| REQ-009 | UC-003, UC-007 | The failures that the acceptance runs of this Task found are repaired when the cause is small and clear; otherwise they are explained with evidence. | Task |
| REQ-005 | UC-004 | A built server that a suite starts through a shared starter is an ordinary computer's node on every computer. A suite's own Node options are kept. | Task C, FU-003 |
| REQ-006 | UC-005 | The test setup and those servers do not ask Prisma's version service. | Task C, FU-012 |
| REQ-007 | – | FU-006 and FU-011 are cleaned up. FU-013 and the rest of FU-012 are explained and recorded. | Task C |
| REQ-008 | UC-006, all | No production file changes. No assertion is weakened. | Task |

## Acceptance Criteria

| ID | Requirements | Trigger | Expected |
| --- | --- | --- | --- |
| AC-001 | REQ-001 | `pnpm test:integration` | 0 failures; `processAccount is not a function` appears nowhere |
| AC-002 | REQ-002, REQ-003 | All files behind `RUN_AGY_FAILURE_E2E`, the two timing gates, and the gates of FU-008 | 0 failures |
| AC-003 | REQ-002 | `token-meter-tps-transport` with Chromium, and the probe's own default mode | Pass |
| AC-004 | REQ-004 | The three files, as root, with the server built | Pass |
| AC-005 | REQ-005 | Every suite that starts a built server and needs no live gate, on this image host | Pass, except the two root-only cases of E17; `runtime-account-switch-restart-built-server` passes without its own preload |
| AC-006 | REQ-006 | A lookup record of two built-server suites, before and after | No `checkpoint.prisma.io` after |
| AC-007 | REQ-008 | The diff; the server typecheck | No file under `src/`; no new type error |
| AC-008 | REQ-009 | `node-vocabulary-stored-names-startup` without `sqlite3`; `busy-run-stop-now` five times | Pass each time |

## Data Continuity

- No stored or exchanged data changes.

## Decisions

| ID | Question | Reasoning and decision | Status |
| --- | --- | --- | --- |
| DEC-001 | Are the 25 further failures behind the Antigravity gate part of this Task? | They were found by running every file behind that gate on base. All have a cause this Task already repairs. Leaving them would leave the gate red. Taken in; the Project Task Manager was told | Decided |
| DEC-002 | FU-012: how far? | Prisma's version check is one variable, so it goes. The listings and the runtimes' own calls need a decision per started server and touch suites that test those listings. The Task says not to force it: own Task (FU-001) | Decided |
| DEC-003 | FU-013: widen the guard to other network clients? | No suite goes out that way today (autobyteus-151, API-02). A guard at another layer would be machinery without a case. Left, with the reason | Decided |
| DEC-004 | E17: skip these two cases for root, or make the removal fail artificially? | The Task forbids a skip and allows an environment limit with evidence. An artificial failure would replace the real one on every computer. They stay red as root and are named in evidence/SD-04. The limit is only root's: the Architecture Reviewer ran the file on this computer as `nobody`, 4 of 4 passed (design-review-report.md, Suggestion 2, with the command) | Decided |
| DEC-005 | E19: change the starter so that it shows why a server ended? | It hides the output on purpose, so that no key reaches a log; what may be shown is its own decision. FU-003 | Decided |

## Traceability

- REQ-001 → AC-001; REQ-002 → AC-002, AC-003; REQ-003 → AC-002; REQ-004 → AC-004; REQ-005 → AC-005; REQ-006 → AC-006; REQ-007 → design-spec.md §5, follow-ups.md; REQ-008 → AC-007; REQ-009 → AC-003, AC-008.

## Readiness Check

- Use cases, scope, requirements, evidence and decisions are complete: `Yes`. Approval recorded: `Yes` (within the direction). Ready for design: `Yes`.
