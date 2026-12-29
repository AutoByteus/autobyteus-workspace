# Requirements Document — autobyteus-998

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (requirements baseline: `SR-001`)
- Package identifier: `delegated-failure-status-998`
- Request / ticket: autobyteus-998 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: Solution Designer within the direction (user informed); reference: the Solution Designer's message in its own conversation, 2026-12-29
- Exact approved requirements baseline: this document at SR-001 (UC-001…UC-006, REQ-001…REQ-006, AC-001…AC-009, DEC-001…DEC-006)
- Behavior-defining supplements: none
- Release: not requested. The ticket ends with the merge into `personal`.

## Problem And Desired Outcome

- Problem: five delegated team members failed at the Codex usage limit. `get_agent_status` answered only "stopped" for the team and each member, so the managing agent did not notice until the founder pointed it out.
- Affected actors: an agent that delegates work, and the founder, who relies on it to notice.
- Desired outcome: `get_agent_status` says that an agent or a member failed, why and when, also after it stopped or the server restarted.
- Success: in the reported situation the answer reads `error` for the team and for the five members, each with the runtime's own message and the time.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Delegating agent | Know where its workers stand | Sees a failure and its reason in one read | Must still see that a worker is stopped: a message would start it |
| Founder | Hear of a failure from the manager, not find it himself | The manager can tell him who failed and why | The answer agrees with the Error he sees in the app |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A delegating agent asks for the status of an agent whose last turn failed and which is stopped (by a person, by itself after idling, or by a server restart) | Status -> `error`, that it is stopped, the reason and the time | As today | Changed | `stopped`, nothing else (reproduced, INV-05) | As in the steps | Supported Normal Scenario; the reported case |
| UC-002 | User | The same for a team with one or more failed members | Status -> the team reads `error`; each failed member reads `error` with its own reason; the others read their own status | As today | Changed | Team and every member `stopped` | As in the steps | Supported Normal Scenario; the reported case |
| UC-003 | User | The same for an agent or member that failed and is still live | Status -> `error` with the reason and the time | As today | Changed | `error` without a reason | The reason is added | Supported Normal Scenario; any failure before the stop |
| UC-004 | User | A live team in which a failed member is stopped while others are idle or stopped | Status -> the team `error`; that member `error` and stopped, with its reason | As today | Changed | Team `idle`, member `stopped` | As in the steps | Supported Normal Scenario; members shut down one by one when idle |
| UC-005 | User | An agent or member that failed earlier and has worked again since, then went idle or was stopped | Status -> `running`, `idle` or `stopped`, no failure | As today | Passing through | Same | Same as current | Supported Normal Scenario; all 73 stored failures on this Mac (INV-04) |
| UC-006 | User | An agent, member or team that never failed; and the refusals (not your run, a run on another node, a member's own ID, both or no ID) | Status -> `running`, `idle` or `stopped`; refusals unchanged | Unchanged | Passing through | Tested in `delegated-agent-tools.test.ts` | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A status asked in the milliseconds between the failure and its record being written | Technically Possible but Unsupported/Contrived | Nobody asks in that moment. The answer is still `error`, only without the reason, and the next read has it | The record is queued in the same event dispatch (`agent-run-memory-recorder.ts:74-79`) |
| A run on another node | Not in scope | The tool refuses it today with its own message | `delegated-run-resolver.ts:55` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-004: the answer of `get_agent_status`, its description text and its documentation.

### Out Of Scope

- Telling the delegator by itself that a worker failed, and any wider "where does it stand" view (autobyteus-60).
- The app's own status displays, the Task page included (FU-001).
- The managing agent's instructions, which live in another repository (FU-002).
- Runs on another node.
- Which failures a runtime classifies as a usage limit.
- Retrying, continuing or switching a failed agent.

### Non-Goals

- A separate, machine-readable retry time (DEC-003).

### Preserved Behavior Boundary

UC-005 and UC-006. Reading a status starts nothing and changes nothing. `running` still wins over a failure while there is work, background work included.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, migration or contract is a `Requirement Gap` and needs renewed approval.
- An adjacent concern is a follow-up, not a required correction.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An agent or member whose last turn failed, and which has not started a new turn since, reads `error`, whether it is live or stopped, also after a server restart | UC-001…UC-004 | Must | The core of the report | The failure is stored and readable without a live run (INV-03…INV-05) | Task; DEC-001 |
| REQ-002 | Such an `error` carries the reason: the runtime's own message unchanged, the time it failed, and that it was a usage limit when the runtime classified it so | UC-001…UC-004 | Must | "why" in the Task's Done when | INV-04 | Task; DEC-003 |
| REQ-003 | An `error` of something that is not live says that it is also stopped; an `error` of something live does not | UC-001, UC-002, UC-004 | Must | A manager asks the founder before it wakes a stopped team; losing "stopped" would skip that | INV-06 | DEC-002 |
| REQ-004 | A team reads `error` when a member does and no member is running | UC-002, UC-004 | Must | One look at the first line shows it | The app's team rule (INV-02) | Task; DEC-004 |
| REQ-005 | After the failed agent starts a new turn, the failure is no longer shown, whatever happens next | UC-005 | Must | An old failure must not look current | INV-04: 73 of 73 | Task |
| REQ-006 | The tool's description says what `error`, the reason and "stopped" beside it mean | UC-001…UC-004 | Must | The agent reads nothing else about the tool | N/A | Solution Designer |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002, REQ-003 | UC-001 | A delegated agent's turn fails at a usage limit; the agent is stopped; its delegator asks | `error`, `stopped: true`, and the failure with `usage_limit`, the message unchanged and the time | — | Unit; built isolated server, scripted runtime |
| AC-002 | REQ-001, REQ-004 | UC-002 | A delegated team, one member failed, one worked normally; the team is stopped | Team `error` and `stopped: true`; the failed member `error`, `stopped: true` with its failure; the other `stopped` without one | — | Unit; built server |
| AC-003 | REQ-001 | UC-001, UC-002 | AC-001 and AC-002 after a restart of the isolated server, nothing started since | The same answers | — | Built server |
| AC-004 | REQ-002, REQ-003 | UC-003 | The failed agent, or member, is still live | `error` with the failure, no `stopped` | — | Unit; built server |
| AC-005 | REQ-003, REQ-004 | UC-004 | A live team: the failed member is not live, the others idle | Team `error` without `stopped`; the member `error`, `stopped: true` with its failure | Another member running: the team reads `running`, the failed member still `error` | Unit |
| AC-006 | REQ-005 | UC-005 | The failed agent works again and its turn ends normally; then it is stopped | `idle`, then `stopped`, no failure | — | Built server |
| AC-007 | REQ-002 | UC-001 | A failure that is not a usage limit | The failure has its message and time and names no kind | — | Unit |
| AC-008 | — | UC-006 | Existing cases of `delegated-agent-tools.test.ts` | Same answers and refusals as before; a read starts nothing | — | Existing unit tests stay green |
| AC-009 | REQ-006 | UC-001 | The tool list an agent receives, native and MCP | The description explains `error`, `failure` and `stopped: true` | — | Read in review |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. No screen changes. Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | AC-001, AC-002 | Performance | No noticeable wait: the traces are read only for agents that are in error or stopped | Measured over 728 stored teams: median 0.8 ms, p95 4.2 ms, one outlier of 0.8 s | Done in INV-04 |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. The records are read as they are; nothing is written.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| The runtime's error message | Passed on unchanged | INV-04 | Its wording, and the time zone of a reset time in it, are the runtime's |

## Supplemental Artifacts

| Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/stopped-failure-status.repro.test.ts`, `evidence/repro-base.txt` | Reproduction, red on the base | AC-001 | Current | N/A |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | "Error" or "stopped" for a failed agent that has stopped? The founder left it open | It is the word the manager reads first | (a) `error`; (b) `stopped` plus a reason | (a). The app already shows Error for such a run until it works again, so tool and app agree; and "stopped" is exactly the word that was overlooked | Solution Designer | Decided |
| DEC-002 | Does `error` hide that the agent is stopped? | The manager's instructions say: if a team is stopped, ask the founder before a message starts it | (a) only `error`; (b) `error` with `stopped: true` beside it | (b). With (a) the manager would skip the founder's own rule. The field is left out when the agent is live, because then there is nothing to say | Solution Designer | Decided |
| DEC-003 | A separate retry time? | Proposed by the other PM | (a) parse one out of the message; (b) pass the message on | (b). Every stored usage-limit failure names its reset time in the message (INV-04), in four different wordings; parsing them adds code and errors. `list_available_agent_runtimes` gives current limits in structured form | Solution Designer | Decided |
| DEC-004 | When does a team read `error`? | A team can have failed and working members | The app's rule: running, then error, then idle, then stopped | Use the app's rule | Solution Designer | Decided |
| DEC-005 | Does a stop on purpose clear the failure? | The other PM proposed "stopped means stopped normally or on purpose" | The app keeps Error after a person's Stop until the agent works again | Keep Error, as the app does: the work is still unfinished, and `stopped: true` says the rest | Solution Designer | Decided |
| DEC-006 | Change the tool's description? | Agents that have this tool read it | The tool is opted into per agent; no system prompt changes | Yes, briefly: without it an agent cannot know the new fields | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001…UC-004 | AC-001…AC-005 |
| REQ-002 | UC-001…UC-004 | AC-001, AC-004, AC-007 |
| REQ-003 | UC-001, UC-002, UC-004 | AC-001…AC-005 |
| REQ-004 | UC-002, UC-004 | AC-002, AC-005 |
| REQ-005 | UC-005 | AC-006 |
| REQ-006 | UC-001…UC-004 | AC-009 |

## Architecture Phase Input

- Constraint: tests run on an isolated instance; the founder's running server is not touched.
- Feasibility risk: none open.

## Readiness Check

- Content ready for approval: `Yes`
- Approval recorded: `Yes` (within the direction, user informed)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
