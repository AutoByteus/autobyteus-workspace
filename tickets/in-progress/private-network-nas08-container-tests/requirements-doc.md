# Round 12 · The two NAS-08 private-network tests stop depending on the machine

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's standing "urgent first" rule (DEC-001); the user is informed and may say no.
- Task **autobyteus-107** (part of autobyteus-98). Base origin/personal `81bc988980`.
- Evidence: investigation-notes.md E1–E6.

## Problem And Desired Outcome

Two resolver tests compose the real private network, whose VPN overview asks the real machine whether it runs in a container (`/.dockerenv`). In a container they read `container` instead of the expected `notRouted` and fail on the base (E1, E2). They have been reported by several tickets since 2026-12-10.

Desired: the tests stand in for the container detection, so they pass in a container and on an ordinary machine; the `container` state keeps its own test; no src change.

## Stakeholders, Actors And Outcomes

- Every role running the server unit suite: no known-red pair to explain away.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | A role runs the server unit tests in a container | :65 and :76 fail (`container` ≠ `notRouted`) (E1, E2) | Both pass | Supported Normal Scenario · 107 done-when |
| UC-002 | Test · Preserved | A role runs them on an ordinary machine | Pass | Pass | Supported Normal Scenario · E2 |
| UC-003 | Test · Preserved | The container state is checked | role test :93–95 (E4) | Unchanged | Supported Normal Scenario · E4 |

### Rejected Or Unclear Scenarios

- Making `composePrivateNetwork` take an injectable `runsInContainer`: a src change, excluded by the Task.
- Spying `composed.role.vpnOverview` in the two tests: hides the composition's real VPN path, which these tests exercise.

## Scope Guardrail (Mandatory)

### In Scope

- `tests/unit/private-network/private-network-resolver.test.ts`: a stand-in for `src/server-addressing/runs-in-container.js` returning `false`.

### Out Of Scope

- Any src file; other test files (E5); TESTING.md wording (autobyteus-83 FU-014; needs the user's yes); the wider container family (98 FU-009).

### Non-Goals

- Changing how the server detects a container.

### Preserved Behavior Boundary

- All other cases in the file, and every other test file, unchanged.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | The resolver test file stands in for `runsInContainer` (returning `false`), so the two NAS-08 tests do not read the machine. No src file changes. | E1–E3, E6 · DEC-002 |
| REQ-002 | UC-003 | The `container` VPN state keeps its own test (the existing role test :93–95). | E4 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | In this container (`/.dockerenv` present, recorded), `private-network-resolver.test.ts` passes all its cases; on the base the two NAS-08 cases fail (recorded). Removing the stand-in makes exactly those two fail again here (mutation, recorded). | Unit run; base run; mutation |
| AC-002 | REQ-001 · UC-002 | With the container marker absent (for example a run where `/.dockerenv` is hidden through a private mount namespace, or the stand-in shown to be the only source of the answer by a probe that the real `runsInContainer` is not called), the file passes too. Record which method was used. | Unit run or probe |
| AC-003 | REQ-002 · UC-003 | `private-network-role.test.ts` passes unchanged and still asserts `state: "container"` (:95). | Unit run |
| AC-004 | REQ-001 | `git diff --stat` against the base lists only the resolver test file (plus ticket records); no src path. `tests/unit/private-network` passes; the server unit suite's results equal the base's apart from the two fixed cases (or a recorded known-red list). Module-cycle check unchanged (no new pair). | Diff, unit suite, graph check |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The stand-in is local to the one test file.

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
| DEC-001 | Standing user rule "urgent first": a test red on the base. Task autobyteus-107's done-when and constraints adopted verbatim; the user is told and may say no. | User; Task 107 · Decided |
| DEC-002 | Stand in the one machine fact with a module mock in the test file, keeping the composition's real wiring under test; rely on the existing role test for the container state (done-when (2) "existing, or one added"). | Solution Designer · Decided |
| DEC-003 | No new resolver-level container case: the role test covers the state, and the Task limits scope to these two tests and their support. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 107: re-fetch before the merge; tell the Project Task Manager the merge commit, so autobyteus-16 can mark the item done. | User; Task 107 · Applies |

## Traceability

UC-001/002 → REQ-001 → AC-001, AC-002, AC-004; UC-003 → REQ-002 → AC-003.

## Architecture Phase Input

- DEC-002, DEC-003.

## Readiness Check

### Content Ready For Approval

- Cause found and confirmed (E2); the container state's own test located (E4).

### Approved Basis Ready For Design

- Yes. SR-001.
