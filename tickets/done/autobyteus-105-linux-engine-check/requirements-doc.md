# Requirements: the released Computer Engine 2.0.0 on Linux (autobyteus-105)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: autobyteus-105-linux-engine-check
- Request / ticket: autobyteus-105, the Linux half of autobyteus-961 (its AC-007, REQ-005; DEC-010)
- Requested by: `/project_task_manager`
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: Solution Designer within the direction (the Task fixes what to prove, and that a failure is fixed)
- Exact approved requirements baseline: `SR-001`

## Problem And Desired Outcome

- Problem: Computer Engine 2.0.0 was released after the update was proven on a Mac only. The release notes say it was not checked on Linux.
- Desired outcome: on Linux x86_64 a computer that is kept survives the update from 1.0.0 to 2.0.0, and agents can use the computer tools on 2.0.0.
- Observable definition of success: the acceptance criteria pass on the released tags.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Presses Update for Computer Engine 1.0.0 with a kept computer | The engine is 2.0.0; the computer is listed as before, starts, and has its file and login | None in the direction | Passing through | Passed on a Mac (961 IMP-20) | Same as current | Supported Normal Scenario: 961 UC-004 |
| UC-002 | User | An agent with Computer Engine ticked uses computers | Its five tools work | A destroyed computer: `COMPUTER_NOT_FOUND` | Passing through | Passed on a Mac (961 ENG-01) | Same as current | Supported Normal Scenario: 961 UC-001 |
| UC-003 | User | Uses an ordinary agent that still names the computer tools in `toolNames`, after the update | It starts and works without computer tools; with the tick it has all five | None: the old names are ignored | Passing through | 961 UC-010, DEC-003 | Same as current | Supported Normal Scenario: Agent Package Creator as installed |

### Rejected Or Unclear Scenarios

None.

## Scope Guardrail (Mandatory)

### In Scope

The three use cases on Linux x86_64 with KVM, and the fix of what fails in them.

### Out Of Scope

- The user's own node, engine and computers: never used or changed.
- The Computer Engine's catalog entry; a release; other platforms.
- An application's agent that names computer tools (961 decided that it does not start).

### Non-Goals

None.

### Preserved Behavior Boundary

UC-001 to UC-003.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a requirement, acceptance criterion or use case of this document; new behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The update keeps a kept computer's name, file and browser login on Linux | UC-001 | Critical | Linux users get this update | Same test passed on a Mac | Task |
| REQ-002 | An agent with the tick can use the five computer tools on 2.0.0 on Linux | UC-002 | High | The update moves the tools into the extension | As above | Task |
| REQ-003 | What an ordinary agent that names computer tools gets after the update is known and is what 961 decided | UC-003 | Medium | The user has such an agent installed | 961 APP-02 (Mac log) | Task comment |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Observable Expected Outcome | Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Update 1.0.0 to 2.0.0 with a kept computer | Same name, same file, still signed in | Tell the Project Task Manager at once | UPD-01, UPD-02 |
| AC-002 | REQ-002 | UC-002 | A ticked agent on 2.0.0 | create, run, list, stop and destroy answer; without the tick it has none | Fix | UPD-03, UPD-04, CEL-01 to CEL-13 |
| AC-003 | REQ-003 | UC-003 | Agent Package Creator as installed, without and with the tick | Starts and answers both times; no computer tools without the tick, all five with it | Fix | UPD-05 |
| AC-004 | REQ-001 | UC-001 | After all runs | No process, virtual machine or folder of the test is left; the user's engine and list are as before | - | Before and after comparison |

## Data Continuity And Acceptable Loss

- Data that must be preserved: a kept computer's files and browser login, and its entry in the list. No loss is acceptable.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Who runs the check | It measures current behavior, and only its result shows whether there is anything to design; so it is part of the investigation | Solution Designer | Decided |
| DEC-002 | Whether the brief's test is enough | It proves the tools are there but calls only `list` and `run` with success, and has no ordinary agent. UPD-04 and UPD-05 are added; UPD-01 to UPD-03 stay unchanged | Solution Designer | Decided |

## Readiness Check

- Content ready for approval: `Yes`
- Approval recorded: `Yes`
