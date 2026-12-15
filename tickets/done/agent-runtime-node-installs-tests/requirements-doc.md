# Round 13 · The node-installs tests stop reading the machine's installed agent runtimes

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer within the user's standing "urgent first" rule (DEC-001); the user is informed and may say no.
- Task **autobyteus-108** (part of autobyteus-98). Base origin/personal `e6a31694c9`.
- Evidence: investigation-notes.md E1–E5.

## Problem And Desired Outcome

The node-installs test harness puts the machine's `/usr/bin` and `/bin` on the start PATH the store searches for image copies. On a machine that has real agent runtimes there (every AutoByteus image, including the build container), 14 cases see copies they never created and fail (E1, E2).

Desired: the harness's start PATH holds only test-owned folders; the cases pass in the build container and on an ordinary machine; the real lookup keeps its tests; no src change.

## Stakeholders, Actors And Outcomes

- Every role running the server unit suite.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | Unit suite in an AutoByteus image / build container | 14 of 26 fail (E1) | 26 pass | Supported Normal Scenario · 108 done-when |
| UC-002 | Test · Preserved | Unit suite on a machine without agent runtimes on its system folders | Pass | Pass | Supported Normal Scenario · E2 |
| UC-003 | Test · Preserved | Real image-copy lookup | node-installs-files `findCommandOnPath` tests; gated container e2e (E4) | Unchanged | Supported Normal Scenario · E4 |

### Rejected Or Unclear Scenarios

- Hiding or renaming the machine's runtimes during tests: touches the machine.
- Changing `AgentRuntimeNodeInstalls`: a src change (excluded).

## Scope Guardrail (Mandatory)

### In Scope

- `tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (the harness the file uses): start PATH of test-owned folders only.

### Out Of Scope

- Any src file; `agent-runtime-node-policy.test.ts` (its `/usr/bin` strings are values compared, not searched); other Tasks' tests (109–112); rule files.

### Non-Goals

- Changing how production builds the start PATH.

### Preserved Behavior Boundary

- Every case's intent and assertions unchanged; the other user of the fixtures (`node-installs-files.test.ts`) unchanged in result.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | The harness's `startPath` lists only folders the test creates (its image folder first, then an empty test-owned folder standing in for the system folders). No src file changes; no case's assertions change. | E2, E3, E5 · DEC-002 |
| REQ-002 | UC-003 | The real lookup keeps its own tests (E4), unchanged. | E4 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Here (real runtimes in `/usr/bin` and `/bin`, recorded): `agent-runtime-node-installs.test.ts` 26/26; base 14 failed | 12 passed (recorded). Putting `/usr/bin` back on the harness PATH makes the same 14 fail again here (mutation, recorded). | Unit run; base; mutation |
| AC-002 | REQ-001 · UC-002 | With no agent runtime on any harness PATH folder (shown by a probe that the harness PATH contains only folders under the test's temporary root, or by a run where the machine's runtimes are absent), the file passes 26/26. Record the method. | Probe or run |
| AC-003 | REQ-002 · UC-003 | `node-installs-files.test.ts` (12/12) and `agent-runtime-node-policy.test.ts` pass unchanged; the `findCommandOnPath` cases still assert the multi-folder lookup. | Unit run |
| AC-004 | REQ-001 | `git diff --stat` against the base lists only the fixtures file (and, if needed, the test file) plus ticket records; 0 src paths. The server unit suite's results equal the base's apart from the 14 fixed cases (other known reds recorded by name). Module-cycle check: 0 new pairs. | Diff, unit suite, graph check |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The harness reads nothing of the machine's PATH folders.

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
| DEC-001 | Standing user rule "urgent first": a test red on the base. Task autobyteus-108's done-when and constraints adopted verbatim; the user was told and may say no. | User; Task 108 · Decided |
| DEC-002 | Fix at the harness's start PATH, the one place the machine fact enters; an empty test-owned second folder keeps the PATH's multi-folder shape. | Solution Designer · Decided |
| DEC-003 | No added case for the real lookup: `findCommandOnPath`'s own tests and the gated container e2e cover it (done-when (2) "existing or added"). | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 108: re-fetch before the merge; tell the Project Task Manager the merge commit, so autobyteus-16 can be updated. | User; Task 108 · Applies |

## Traceability

UC-001/002 → REQ-001 → AC-001, AC-002, AC-004; UC-003 → REQ-002 → AC-003.

## Architecture Phase Input

- DEC-002, DEC-003, E5.

## Readiness Check

### Content Ready For Approval

- Cause found and confirmed by a feasibility run (E2, E5).

### Approved Basis Ready For Design

- Yes. SR-001.
