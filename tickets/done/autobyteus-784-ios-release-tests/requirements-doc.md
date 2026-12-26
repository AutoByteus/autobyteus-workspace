# Requirements: iOS tests of the release workflow (autobyteus-784, part A)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-784-ios-release-tests`
- Request / ticket: Task autobyteus-784, part A (was autobyteus-955)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: Solution Designer within the direction (user informed); reference: SR-001 and the Solution Designer's message in its own conversation, 2026-12-26
- Exact approved baseline: this document at SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: tests in the iOS release workflow fail on GitHub's Macs although the app is right, and stop TestFlight builds. The causes are in [investigation-notes.md](investigation-notes.md), F-1 to F-6: a simulator in its first minutes, an overloaded 3-core machine, limits shorter than that machine needs, and one race in a test's own server.
- Affected: whoever cuts a release.
- Desired outcome: the tests pass on that machine when the app is right, and fail when it is not.
- Success: repeated release-workflow runs on the ticket branch pass, and each proof below still fails on a planted fault.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | A release tag or a manual run starts `release-ios.yml` | The app builds, the core and UI tests run and pass, the job goes on | UC-002, UC-003 | Changed | 10 of the 33 different jobs that ran tests failed although the app was right (F-1, F-3 to F-6) | A right app passes on a slow machine | Supported Normal Scenario; `release-ios.yml` |
| UC-002 | Operational | Same, with a real fault in the app | The test that proves the behavior fails, the job is red, nothing is uploaded | — | Passing through | Same | Same as current | Supported Normal Scenario |
| UC-003 | Operational | Same, and XCTest itself can't start the app for a UI test (F-4) | The test has no result; it runs once more in the same job | Fails again, or fails in any other way: the job is red | Changed | The job is red and a person starts it again | One more run of only those tests, visibly reported | Supported Explicit Edge Scenario; 4 of 10 recorded failures |
| UC-004 | User | The phone app's node list looks for the computer that has just added the phone (autobyteus-945) | It is offered when it answers within 3 s | Later answers count as not found | Passing through | Same | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Running every failed test again until it passes | Unsupported | It would hide real faults that show only sometimes | `TESTING.md` Rules 9 and 12 |
| A real phone needing longer than 3 s to find the computer | Unclear | No report of it. The 3 s is an approved product decision, not a test limit | autobyteus-945 |

## Scope Guardrail

### In Scope

UC-001 and UC-003, for the tests `build-ios` runs.

### Out Of Scope

- GitHub having no Mac for the job (FU-001).
- The behavior of the released app, the 3 s of UC-004 included.
- What the workflow builds, signs and uploads, and when.
- The UI tests that need a real node or an iPad, which the workflow does not run.

### Non-Goals

- Faster runs.
- A cure for F-6, seen once.

### Preserved Behavior Boundary

- UC-002 and UC-004. No assertion is removed or made weaker, and no test is skipped.
- A release build of the app contains no new switch.

### Prerequisites

None.

### Review Authority

As in the team's template: a blocking finding cites an ID of this document; new behavior is a Requirement Gap; adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The simulator has finished booting before the first test of the job runs. | UC-001 | Must | F-1, F-7 | Two measured jobs: the first network tests took at most 0.12 s | F-7 |
| REQ-002 | A test that waits for something that must happen allows at least 60 s for it. A test that expects nothing to happen keeps a short limit. | UC-001 | Must | F-1, F-5, F-9: stalls of up to 45 s | Stalls measured in 13 jobs | F-9 |
| REQ-003 | The tests' own HTTP server reads a request completely before it answers, and a server that did not start fails the test with that reason. | UC-001 | Must | F-2 | 0 of 4,800 failed with the body read first | F-2 |
| REQ-004 | The UI test of the added computer is not decided by the app's 3 s. The app's 3 s stay as they are and stay proven. | UC-001, UC-004 | Must | F-3 | The connection check already has such a switch in debug builds | F-3 |
| REQ-005 | A UI test whose only failure is that XCTest could not start the app runs once more in the same job. Any other failure, and a second failure of any kind, makes the job red. The job's summary names each test that ran again and why. | UC-003 | Must | F-4, F-8 | The two messages are XCTest's own and appear at `launch()` only | F-4 |
| REQ-006 | Every fault these tests caught before is still caught. | UC-002 | Must | The Task: "without weakening what they prove" | — | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 to REQ-005 | UC-001 | `release-ios.yml` started by hand on the ticket branch without upload | Five finished `build-ios` jobs in a row are green | A job GitHub never gave a Mac does not count. A test that ran again (REQ-005) is named in the report; a red job is investigated, not repeated | GitHub runs |
| AC-002 | REQ-001 | UC-001 | The same runs | The log shows the boot finished before the first core test | — | Log |
| AC-003 | REQ-002, REQ-003 | UC-001 | Core tests with the request body held back, and with an answer after 10 s | They pass; at the base they fail | — | Forced, local |
| AC-004 | REQ-004 | UC-001 | `AddedNodeUITests` with the fake node answering after 5 s | Passes; at the base it fails | — | Forced, local |
| AC-005 | REQ-004 | UC-004 | The app without the test switch, and a release build | An answer after 3 s counts as not found | — | `AddedNodeOfferTests`; a debug run without the switch and the 5 s fake node shows no offer |
| AC-006 | REQ-005 | UC-003 | Logs of: only launch failures; a launch failure beside an assertion failure; one test with both; an assertion failure; a crash; a run in which no test started | Only the first leads to another run, and only of those tests | All others: red at once | Automated check that runs in the workflow |
| AC-007 | REQ-005 | UC-003 | The other run fails, or a test in it is skipped or missing | The job is red | — | Same check |
| AC-008 | REQ-006 | UC-002 | One planted fault each: the link asked with GET; the found row left out; the demo page blocked from opening; the app crashing at launch | The test that proves it fails | — | Local, faults removed afterwards |

## UI, Interaction, And Experience Requirements

N/A — not applicable. No screen changes.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Operability | The job stays within its present time limit, the second run included | `build-ios` | AC-001 |

## Data Continuity And Acceptable Loss

No persisted data affected.

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| XCTest's two launch messages | The rule of REQ-005 reads them | Logs of 4 jobs, Xcode 27.2 | A new Xcode may word them differently. Then the job is red as today, never wrongly green |

## Supplemental Artifacts

None behavior-defining. Evidence: the inventory in `investigation-notes.md`.

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | May a test run again at all? | `TESTING.md` Rule 12: a failure only a slow machine causes is not one to rerun until it passes | (a) Stay red; (b) tolerate the failure in the test; (c) run again only what never started | (b) makes a test pass without checking anything (F-8). (a) leaves 4 of 10 failures. XCTest's limits can't be set, and in (c) the test never reached a result about the app, so no result is thrown away. It is one more run, only for these two messages, and it is reported. (c) | Solution Designer | Decided |
| DEC-002 | Make the app's 3 s longer? | It would also cure F-3 | — | It is approved product behavior and no user reported it. The debug switch the connection check already has fits. No | Solution Designer | Decided |
| DEC-003 | Stop recording the screen of every UI test? | Less load | F-7: no clear gain | No: it changes the evidence for nothing shown | Solution Designer | Decided |
| DEC-004 | How many runs show reliability? | "Shown by repeated runs" | About 1 in 3 jobs that run tests fails today | If nothing had changed, five green jobs in a row would come up by chance about 1 time in 6. That alone is weak, so each cause is also proven by force (AC-003, AC-004, AC-006). More runs cost hours of scarce Macs. Five | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 |
| REQ-002 | UC-001 | AC-001, AC-003 |
| REQ-003 | UC-001 | AC-003 |
| REQ-004 | UC-001, UC-004 | AC-004, AC-005 |
| REQ-005 | UC-003 | AC-006, AC-007 |
| REQ-006 | UC-002 | AC-008 |

## Architecture Phase Input

- Preserve: the contract check pins text of the workflow and the smoke script; release builds of the app stay without test switches.
- Deferred to design: where the boot and the second run live.

## Readiness Check

- Use cases, scope, requirements and criteria are complete, testable and traceable: `Yes`
- Rejected scenarios and decisions recorded: `Yes`
- Product design: `N/A`
- Approval recorded, package ready for architecture design: `Yes`
- Remaining blocker: none
