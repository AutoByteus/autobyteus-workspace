# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `application-run-offline-in-workspace-69` (autobyteus-69)
- Requested by: `/project_task_manager` (Task autobyteus-69; the user reported it 2026-12-24 and approved the start 2026-12-25)
- Requirements owner: Solution Designer
- Date: 2026-12-25
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Task's Outcome and Done When settle the behavior; SR-001; the user is told in the conversation on 2026-12-25
- Exact approved requirements baseline: SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: an application's agent, opened from the application's Agent activity, first reads Running in the workspace and after a few seconds Offline, while it still works. From then on the view also gets no new messages.
- Affected: every user of an application on AutoByteus, with the default settings; also the user's own older runs that keep working (R4 in the investigation notes).
- Desired outcome (Task): "A run that an application started shows its true status, working or not, for as long as it is open in the workspace, for single agents and teams."
- Definition of success: the shown status equals the run's real status past several list refreshes and after reopening, and new messages appear.

## Delivery Required By The Task

After testing passes: merged into `origin/personal` (the team's own merge: newest `origin/personal` first, overlap checked, the Project Task Manager told afterwards), **an AutoByteus beta released**, cleaned up, follow-ups recorded. A stable release is not part of this ticket; the user decides it. `RELEASE.md` applies.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens an application's working single agent from Agent activity and leaves it open | The view reads Running as long as it works; its messages and tool calls appear live; when it finishes its turn the view reads Idle | The run fails: the view shows the run's own error status | Changed | Offline after about 4 s, stream closed (R1) | True status and live updates throughout | Normal; the user's report |
| UC-002 | User | Same, with an idle agent; the application then gives it new input | Idle, then Running with the new message | - | Changed | Offline after about 4 s; the second input never appears (R3) | True status; the new input appears | Normal; an application sends follow-ups |
| UC-003 | User | The opened application run ends (the application stops it, the application is stopped, or the user stops it) | The view reads Offline and stays readable | - | Passing through | The run's stream reports the end | Same: Offline because the run ended | Normal |
| UC-004 | User | Leaves the opened application run and opens it again, or opens one that has already ended | Its true status at once and afterwards | - | Changed | Right at first, Offline again after the next refresh | True status and it stays | Normal; Task "after reopening" |
| UC-005 | User | Opens an application's working team, or one of its members | The team and each member read their true status, also when the list refreshes while the team's connection is being made or restored | - | Changed | Right while the connection stands (R2); written Offline when a refresh falls into a moment without connection (read in the code) | True status; a short loss of the connection never reads Offline | Normal; one coincidence (a connection loss) |
| UC-006 | User | Keeps his own working run open while more than six newer runs of the same agent start in the same folder, so the list no longer holds it | The run reads Running and stays live | - | Changed | Offline after about 6 s, stream closed (R4) | True status and live updates | Normal for scheduled or often delegated agents |
| UC-007 | System | The list refresh finds a listed run that is not active | The run reads Offline (an error stays an error) and its stream closes | - | Passing through | As stated | Unchanged | Normal: a run stopped in another window |
| UC-008 | System | The list refresh finds a listed active run | It is loaded and connected; a run whose first message is still being delivered is left alone | - | Passing through | As stated (R5, R6) | Unchanged | Normal |
| UC-009 | User | Opens a delegated run from its delegator's view; a new, not yet started run | Keep their own stream and state | - | Passing through | As stated (autobyteus-461) | Unchanged | Normal |

### Rejected Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| The server dies without a word and the view must turn Offline from the list | Unsupported | The list cannot be read then either; the stream's own reconnection shows an unreachable run (autobyteus-738) |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-004, UC-005, UC-006. They have one cause.

### Out Of Scope

- Which runs the list holds: the "Show application runs" setting, its default, and the window of six.
- Why the user's application run lost its saved Codex session (the notice in his screenshot): FU-001.
- The "+" beside an opened application run's agent in the Workspaces list: FU-002.
- The server, its streams and its run list.

### Non-Goals

None.

### Preserved Behavior Boundary

UC-003, UC-007, UC-008, UC-009. An application's run stays read-only as today: the application's notice instead of the message box, read-only settings, Stop available (autobyteus-80 REQ-007).

### Prerequisites

None.

### Review Authority

- A blocking finding cites a requirement, acceptance criterion or use case here.
- New behavior is a `Requirement Gap`; adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | A run open in the workspace shows its true status for as long as it is open, whether or not the run list holds it. A run that is only missing from the list is never shown as Offline for that. | UC-001, UC-002, UC-004, UC-005, UC-006 | Must | A missing entry says nothing about whether the run works | Task Outcome |
| REQ-002 | Such a run keeps receiving its live updates. | UC-001, UC-002, UC-005, UC-006 | Must | The status alone would hide a frozen view | Task "whether live updates also stop"; R3 |
| REQ-003 | It holds for single agents, teams and team members. | UC-001, UC-005 | Must | - | Task Outcome |
| REQ-004 | A run that really ended reads Offline, whether the list holds it or not. | UC-003, UC-007 | Must | True status in both directions | Task "working or not" |
| REQ-005 | The refresh treats listed runs, runs with a message being delivered, delegated runs and new runs as today. | UC-007, UC-008, UC-009 | Must | No regression | autobyteus-461, -541 |

## Acceptance Criteria

"Past the point" means at least 20 s with the Workspaces list on screen, which is four refreshes.

| AC ID | Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | "Show application runs" off; a test application's agent works; opened from Agent activity | Reads Running past the point; its stream stays open | Real node, web page and test application (the kept probe, R1) |
| AC-002 | REQ-001, REQ-002 | UC-002 | Same, idle agent; past the point the application sends a second input | Idle, then Running, and the second input appears without reopening | R3 |
| AC-003 | REQ-004 | UC-003 | The run opened in AC-001 ends while it is open and not listed | Reads Offline | Same setup; new check |
| AC-004 | REQ-001 | UC-004 | Leave the view, open it again while the agent works | Running, and still Running past the point | Same setup; new check |
| AC-005 | REQ-001, REQ-003 | UC-005 | An application's working team, opened | Team and member read Running past the point | R2 |
| AC-006 | REQ-001, REQ-003 | UC-005 | A list refresh while an unlisted team's stream is not connected | Team and members keep their status; once connected they show the stream's status | Web test; real setup if cheap |
| AC-007 | REQ-001, REQ-002 | UC-006 | The user's own working run, pushed out of the list by six newer runs | Reads Running past the point; its stream stays open | R4 |
| AC-008 | REQ-004, REQ-005 | UC-007 | A listed single run and a listed team turn inactive | Offline (Error stays Error); the single run's stream closes | Web tests |
| AC-009 | REQ-005 | UC-008, UC-009 | Listed active runs, a run with a message being delivered, a delegated run | As today | Existing web tests; R5, R6 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. No new screen, text or control; the existing status words become true. Product design fields: N/A.

## Quality And Non-Functional Requirements

None beyond the criteria above.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence |
| --- | --- | --- |
| Run streams `/ws/agent/<runId>` and `/ws/agent-team/<id>` | They send the run's status on connect and on each change, and Offline when it ends, for the user's and for applications' runs | Investigation notes, Technical Facts |

## Supplemental Artifacts

None that defines behavior. Evidence: the investigation notes' inventory.

## Assumptions

None open.

## Decisions

| Decision ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Fix only applications' runs, or every open run that the list does not hold? | R4 shows the user's own run fails the same way, from the same lines | One cause, one rule. Treating applications' runs specially would need an extra check and leave the user's own runs wrong. | Solution Designer | Decided |
| DEC-002 | Should the list hold an application's opened run instead? | "Show application runs" off is a product decision (autobyteus-732) | No: that decision stays. The view must be right without the list. | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001, 002, 004, 005, 006 | AC-001, 002, 004, 005, 006, 007 |
| REQ-002 | UC-001, 002, 005, 006 | AC-001, 002, 007 |
| REQ-003 | UC-001, 005 | AC-001, 005, 006 |
| REQ-004 | UC-003, 007 | AC-003, 008 |
| REQ-005 | UC-007, 008, 009 | AC-008, 009 |

## Architecture Phase Input

- Keep: the product decision about which runs the list holds, and the streams as the source of an open run's status (autobyteus-461 SR-045, autobyteus-541).
- Known risk: a run that is not listed keeps its connection after it ended (design spec, Risks).

## Readiness Check

- Use cases complete with evidence, scope clear, criteria testable, rejected scenarios recorded: `Yes`
- UI/UX approval: `N/A`
- Decisions carry their reasoning: `Yes`
- Approval recorded, baseline recorded, ready for design: `Yes`
- Remaining blocker: none
