# Round 15 · The app-config read-only test and the update-automation schema test stop depending on the machine

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer under the user's standing "urgent first" rule (DEC-001). The user has been told and may say no.
- Task **autobyteus-110** (part of autobyteus-98). Base origin/personal `243af4955b`.
- Evidence: investigation-notes.md E1–E6.

## Problem And Desired Outcome

Two test cases read facts about the machine:
- **Schema test:** the case reads whether the machine is an AutoByteus image. On an image node the agent-runtime switches default to on, by design (E1–E3).
- **App-config test:** the case assumes the process cannot write a `0o400` file, which root can (E4–E5).

Both fail in the build container.

Desired:
- Each test stands in its machine fact.
- Both pass in the build container and on an ordinary machine.
- The real behaviour keeps its own tests.
- No src change.

The schema cause was checked first, as the Task asks. It is designed behaviour (autobyteus-344), not a code defect.

## Stakeholders, Actors And Outcomes

- Every role running the server unit suite.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | Unit suite on an AutoByteus image (any uid) | Schema defaults case fails: `true`/`true` (E1, E2) | Passes. The case states an ordinary node, as it assumes. | Supported Normal Scenario · 110 done-when |
| UC-002 | Test · Changed | Unit suite as root | App-config read-only case fails: line removed (E4) | Passes, with an `EACCES` stand-in | Supported Normal Scenario · 110 done-when |
| UC-003 | Test · Preserved | Unit suite as an ordinary user, on an ordinary machine | Real chmod decides; ordinary node | Unchanged (the app-config stand-in is inactive) | Supported Normal Scenario · E4, E6 |
| UC-004 | Test · Preserved | Image-node defaults | Tested in the service and policy tests (E3) | Unchanged | Supported Normal Scenario · E3 |

### Rejected Or Unclear Scenarios

- **Reporting the schema case as a code defect.** Rejected: the rule is intended (E2).
- **Skipping either case on such machines.** Rejected: the done-when asks them to pass with a stand-in.
- **Adding a test-only setter to src.** Rejected: autobyteus-344 CR-001 removed one (E3), and src must not change.

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/tests/unit/config/app-config.test.ts`
- `autobyteus-server-ts/tests/unit/api/graphql/updates/update-notifications-schema.test.ts`
- Test support these two files use.

### Out Of Scope

- Any src file, other tests and rule files.

### Non-Goals

- Running the suite as a non-root user.

### Preserved Behavior Boundary

- Every existing `expect` in both files is unchanged. Only how the machine fact is provided changes.

### Prerequisites

- None. The schema file needs `pnpm prepare:shared` to load, as at the base.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-004 | The schema test runs as an ordinary node on every machine. The node policy's `installsAgentRuntimesByDefault` and `checksAgentRuntimes` are stood in as `false` for that file, and the policy's other exports stay real. A comment names the image-marker fact and the tests where image-node defaults are covered. | E1–E3 · DEC-002 |
| REQ-002 | UC-002, UC-003 | The app-config read-only case decides by a probe whether this process can write a `0o400` file. Only if it can, writing that case's `.env` through `fs.writeFileSync` fails with `EACCES` while `initialize` runs. Other writes are untouched, and the spy is lifted afterwards (and by the file's `afterEach` if the case fails). Otherwise the real `chmod` decides. | E4–E6 · DEC-003 |
| REQ-003 | UC-001–004 | No src change. Every existing assertion is unchanged. The real cases still run: the real read-only refusal for an unprivileged user, and the image-node defaults in their own tests. | E3, E6 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Here (an image, root): update-notifications-schema 5/5; base 1 failed (recorded). Removing the stand-in makes that case fail again here (mutation). | Run; base; mutation |
| AC-002 | REQ-002 · UC-002 | As root here: app-config 47/47; base 1 failed (recorded). Removing the stand-in makes the read-only case fail again (mutation). | Run; base; mutation |
| AC-003 | REQ-001–002 · UC-003 | As an unprivileged uid with no capabilities (for example `setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all`): both files pass, with the app-config probe recorded as off. | Run as non-root |
| AC-004 | REQ-003 · UC-004 | `git diff --stat` against the integrated base lists only the two test files (plus a helper, if added) and ticket records; 0 src paths. The diff removes or alters no existing `expect`. update-automation-settings-service and agent-runtime-node-policy tests pass. The server unit suite equals the base apart from the 2 fixed cases (other known reds listed by name). Module-cycle check: 0 new pairs. | Diff, suites, graph |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- Each stand-in has a comment naming the machine fact and where the real case runs.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None.

## Assumptions

- None beyond those in the investigation notes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Standing user rule "urgent first": these tests are red on the base. Task autobyteus-110's done-when and constraints are adopted verbatim. The schema cause was examined first and is designed behaviour (E2), so nothing is reported as a defect. | User; Task 110 · Decided |
| DEC-002 | Schema: a partial `vi.mock` of the node-policy module, always active. The case's premise is an ordinary node, which also rules out the desktop's own node. A stand-in for the marker file alone would leave `isDesktopEmbeddedNode` real and tie the test to the marker path. | Solution Designer · Decided |
| DEC-003 | App-config: a probe-gated `EACCES` spy on `fs.writeFileSync` (the shared `node:fs` object, E5). The probe tests behaviour, not `uid === 0`, so it also holds for a non-root process with `CAP_DAC_OVERRIDE` (Round 14 FU-001). | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 110: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated. | User; Task 110 · Applies |

## Traceability

- UC-001 → REQ-001 → AC-001
- UC-002 → REQ-002 → AC-002
- UC-003 → REQ-001, REQ-002 → AC-003
- UC-004 → REQ-003 → AC-004

## Architecture Phase Input

- DEC-002, DEC-003, E6.

## Readiness Check

### Content Ready For Approval

- Both causes found. The schema cause is shown to be designed behaviour, and both stand-ins are shown feasible (E6).

### Approved Basis Ready For Design

- Yes. SR-001.
