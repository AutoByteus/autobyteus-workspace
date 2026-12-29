# Requirements Document — autobyteus-998

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003` (replaces the answer's shape of SR-001/SR-002)
- Package identifier: `delegated-failure-status-998`
- Request / ticket: autobyteus-998 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: the founder for the answer's shape, in the Solution Designer's conversation, 2026-12-29: "I still want to state a stop to just give it a reason field." The rest: Solution Designer within the direction, user informed
- Exact approved requirements baseline: this document at SR-003 (UC-001…UC-006, REQ-001, REQ-002, REQ-005, REQ-006, AC-001…AC-009, DEC-001…DEC-006; REQ-003 and REQ-004 withdrawn)
- Behavior-defining supplements: none
- Release: not requested. The ticket ends with the merge into `personal`.

## Problem And Desired Outcome

- Problem: five delegated team members failed at the Codex usage limit. `get_agent_status` answered only "stopped" for the team and each member, so the managing agent did not notice until the founder pointed it out.
- Affected actors: an agent that delegates work, and the founder, who relies on it to notice.
- Desired outcome: `get_agent_status` keeps its status words and adds a reason: a stopped or failed agent whose last turn failed says why, also after a server restart.
- Success: in the reported situation the five members read `stopped`, each with the runtime's own message as its `reason`; members that stopped normally have no reason.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Delegating agent | Know where its workers stand | Sees a failure and its reason in one read | Must still see that a worker is stopped: a message would start it |
| Founder | Hear of a failure from the manager, not find it himself | The manager can tell him who failed and why | One clean field, no second status |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A delegating agent asks for the status of an agent whose last turn failed and which is stopped (by a person, by itself after idling, or by a server restart) | Status -> `stopped`, with the reason | As today | Changed | `stopped`, no reason (reproduced, INV-05) | As in the steps | Supported Normal Scenario; the reported case |
| UC-002 | User | The same for a stopped team with one or more failed members | Status -> the team `stopped`; each member `stopped`; each failed member with its own reason, the others without | As today | Changed | The same without reasons | As in the steps | Supported Normal Scenario; the reported case |
| UC-003 | User | The same for an agent or member that failed and is still live | Status -> `error`, with the reason | As today | Changed | `error`, no reason | The reason is added | Supported Normal Scenario; any failure before the stop |
| UC-004 | User | A live team in which a failed member is stopped while others are idle | Status -> the team as today; that member `stopped`, with its reason | As today | Changed | The same without the reason | The reason is added | Supported Normal Scenario; members shut down one by one when idle |
| UC-005 | User | An agent or member that failed earlier and has worked again since, then went idle or was stopped | Status -> `running`, `idle` or `stopped`, no reason | As today | Passing through | Same | Same as current | Supported Normal Scenario; all 73 stored failures on this Mac (INV-04) |
| UC-006 | User | An agent, member or team that never failed; and the refusals (not your run, a run on another node, a member's own ID, both or no ID) | Status -> `running`, `idle` or `stopped`; refusals unchanged | Unchanged | Passing through | Tested in `delegated-agent-tools.test.ts` | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A status asked in the milliseconds between the failure and its record being written | Technically Possible but Unsupported/Contrived | Nobody asks in that moment. The next read has the reason | The record is queued in the same event dispatch (`agent-run-memory-recorder.ts:74-79`) |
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

- A separate retry time, failure time or failure kind (DEC-003).

### Preserved Behavior Boundary

UC-005 and UC-006, and every status word: `running`, `idle`, `error` and `stopped` mean what they mean today, for agents, members and teams. Reading a status starts nothing and changes nothing.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, migration or contract is a `Requirement Gap` and needs renewed approval.
- An adjacent concern is a follow-up, not a required correction.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An agent or member that is `stopped` or in `error` after its last turn failed, and that has not started a new turn since, carries a `reason`, also after a server restart | UC-001…UC-004 | Must | The core of the report | The failure is stored and readable without a live run (INV-03…INV-05) | The founder, 2026-12-29 |
| REQ-002 | The reason is the runtime's own message, unchanged | UC-001…UC-004 | Must | "why" in the Task's Done when | INV-04 | Task; DEC-003 |
| REQ-003 | Withdrawn (SR-003): `status` stays `stopped`, so nothing hides that the agent is stopped | — | — | — | — | DEC-001 |
| REQ-004 | Withdrawn (SR-003): a team's status stays as it is today | — | — | — | — | DEC-004 |
| REQ-005 | After the failed agent starts a new turn, its old reason is no longer shown, whatever happens next; an agent that stopped normally has no reason | UC-005, UC-006 | Must | An old failure must not look current | INV-04: 73 of 73 | Task |
| REQ-006 | The tool's description says what `reason` means | UC-001…UC-004 | Must | The agent reads nothing else about the tool | N/A | Solution Designer |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | A delegated agent's turn fails at a usage limit; the agent is stopped; its delegator asks | `status: "stopped"` and `reason` with the message unchanged; no other new field | — | Unit; built isolated server, scripted runtime |
| AC-002 | REQ-001, REQ-005 | UC-002 | A delegated team, one member failed, one worked normally; the team is stopped | Team and members `stopped`; only the failed member has a `reason`; the team itself has none | — | Unit; built server |
| AC-003 | REQ-001 | UC-001, UC-002 | AC-001 and AC-002 after a restart of the isolated server, nothing started since | The same answers | — | Built server |
| AC-004 | REQ-001 | UC-003 | The failed agent, or member, is still live | `error` with the `reason` | — | Unit; built server |
| AC-005 | REQ-001 | UC-004 | A live team: the failed member is not live, the others idle | Team `idle` as today; the member `stopped` with its `reason` | Another member running: the team `running`, as today | Unit |
| AC-006 | REQ-005 | UC-005 | The failed agent works again and its turn ends normally; then it is stopped | `idle`, then `stopped`, no `reason` | — | Built server |
| AC-007 | REQ-002 | UC-001 | A failure that is not a usage limit | `reason` holds its message | — | Unit |
| AC-008 | REQ-005 | UC-006 | Existing cases of `delegated-agent-tools.test.ts` | Same answers and refusals as before; a read starts nothing | — | Existing unit tests stay green |
| AC-009 | REQ-006 | UC-001 | The tool list an agent receives, native and MCP | The description explains `reason` | — | Read in review |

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
| DEC-001 | "Error" or "stopped" for a failed agent that has stopped? | It is the word the manager reads first | (a) `error` with `stopped: true` and a failure object (SR-001); (b) `stopped` with a `reason` | (b), the founder's choice: "you didn't make it clean enough … I still want to state a stop to just give it a reason field" | Founder, 2026-12-29 | Decided |
| DEC-002 | A field that says "also stopped" | The manager must ask before it wakes a stopped team (INV-06) | — | Not needed: the status itself stays `stopped` | Follows from DEC-001 | Decided |
| DEC-003 | More fields than the reason: time, kind, retry time? | Proposed by the other PM and in SR-001 | Every stored usage-limit failure names the limit and its reset time in the message (INV-04) | None. He asked for one field, and the message already says it | Solution Designer, from the founder's words | Decided |
| DEC-004 | Does a team's own line show that a member failed? | The team's line is read first | (a) today's status only; (b) a reason copied to the team | (a): the reason stands at the member it belongs to, in the same answer | Solution Designer, from the founder's words | Decided |
| DEC-005 | Does a stop on purpose remove the reason? | A person can stop a failed agent | — | No: the last turn still failed and the work is unfinished | Solution Designer | Decided |
| DEC-006 | Change the tool's description? | Agents that have this tool read it | The tool is opted into per agent; no system prompt changes | Yes, one short sentence | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001…UC-004 | AC-001…AC-005 |
| REQ-002 | UC-001…UC-004 | AC-001, AC-007 |
| REQ-005 | UC-005, UC-006 | AC-002, AC-006, AC-008 |
| REQ-006 | UC-001…UC-004 | AC-009 |

## Architecture Phase Input

- Constraint: tests run on an isolated instance; the founder's running server is not touched.
- Feasibility risk: none open.

## Readiness Check

- Content ready for approval: `Yes`
- Approval recorded: `Yes` (the founder for the answer's shape; the rest within the direction)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
