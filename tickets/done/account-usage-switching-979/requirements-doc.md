# Requirements Document: account-usage-switching-979

## Document Status

- Status: **Approved**
- Current solution revision ID: SR-009
- Package identifier: `account-usage-switching-979`; Project Task `autobyteus-979`
- Requested by: `/project_task_manager` for the user
- Requirements owner: Solution Designer; 2026-12-27
- Approved by and reference: the user, 2026-12-27, in the Solution Designer's conversation: "mostly we need to enable the Project Task Manager to use the tools to do the switch and also Project Task Manager able to use the tool to get the usage limit for different accounts"; then, told that it switches when he asks or agrees: "Yeah, basically just two tools." Details within that direction: Solution Designer, user informed. SR-005: limits belong inside their account (the user, 2026-12-27: "should be inside the account itself"); DEC-004 and the other changes: Solution Designer, user informed
- Approved baseline: this document at SR-005
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: with several accounts for a runtime, the manager agent sees the limits of the account in use only and can't switch. The user has to do both by hand. His example: account A reset earlier than B, he stayed on B, and about 30% of A's week expired unused.
- Desired outcome: he asks the manager. It sees what every account has left and when it resets, proposes the order (what resets soonest is used first), and makes the switch he asked for or agreed to.
- Success: in one conversation, without opening Settings, the manager names both accounts' limits, switches, answers, and works on on the new account.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user asks an agent that has both tools what his accounts have left | `list_available_agent_runtimes` -> each runtime that runs on an account names the one in use and every other one, each with its own limits and resets inside it | Another account is signed out, or its limits can't be read: it says so; the rest of the answer stands | New | The account in use only (E-02) | As the steps | Supported Normal Scenario; his words |
| UC-002 | User | The user asks an agent to switch, or agrees to its proposal | `switch_agent_runtime_account` -> as the Switch button: the runtime's agents are stopped, those working or stopped at the limit continue on the new account; the agent gets the result | UC-004 | New | No tool (E-05) | As the steps | Supported Normal Scenario; his words |
| UC-003 | User | UC-002, and the agent itself runs on the runtime it switches | The switch stands at once and the other agents are stopped at once. The agent gets the result and finishes its answer, then restarts on the new account; its next message works there | It is still in that turn after one minute: it is stopped and continues with the account change notice. Its turn fails, as at the old account's usage limit: it is stopped and continues the same way | New | A Switch from the page interrupts every agent at once (E-04) | As the steps | Supported Normal Scenario: his manager runs on the runtime whose accounts he switches (Claude) |
| UC-004 | User | A switch that can't be made | Nothing changes, no agent is stopped, and the agent gets the reason in words it can pass on | Unknown runtime or account; signed out; sign-in can't be read; accounts can't be read; runtime missing; another account change in progress | New | The page's refusals (E-07) | Same refusals, as words | Supported Normal Scenario |
| UC-005 | User | Switch, Remove or a new sign-in from the page or phone | Same as current | Same as current | Passing through | E-04 | Same as current | autobyteus-498, 902, 959 |
| UC-006 | System | Settings, Model Routing's checks and its built-in Model Router agent, launches, a peer node, and any agent that has the list tool but not the switch tool read what can run | Same as current; no other account is read or named | Same as current | Passing through | E-02, E-08 | Same as current | |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | What Would Settle It |
| --- | --- | --- | --- |
| AutoByteus, a schedule or an agent on its own switches when a limit is reached | Not approved | No provider permits it (`evidence/terms-2026-12-27.md`); the user chose switching on his word | A provider's written yes and his decision |
| Agents of one runtime on two accounts at the same time | Unclear | Not asked for; closest to pooling | A request |
| The account in use is signed out, another one is signed in | Not covered here | The runtime is then left out of the list, as today; the user repairs that in Settings | A request |
| Switching accounts of another node through its name | Not asked | "for this node" | A request |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-004 on this node, for the four runtimes that can have several accounts.

Also, at the Project Task Manager's request (2026-12-27, FU-002): the outdated test `application-account-switch.e2e.test.ts`. Its two expectations after `continueTurn` follow autobyteus-97's rule (`ATTACHED`), and each case removes its added account also when it fails. Test code only, in a commit of its own; the delivery report mentions it.

### Out Of Scope

- Automatic switching; a button that offers another account; Model Routing after a switch (autobyteus-906).
- The Project Task Manager's own definition and skill (another repository): follow-up FU-001.
- Burn-rate forecasts, a queue for heavy runs, pausing teams (the other Mac's note).
- Showing usage on the Settings or phone page (498 D-7).

### Non-Goals

- Proving in code that the user agreed. The tool's text says when it may be used, as for other tools that act for him.

### Preserved Behavior Boundary

- UC-005, UC-006. AutoByteus never reads, stores or shows a credential (498 REQ-009). 498 REQ-005 now reads: the account changes only on the user's word, by his own action or by an agent he asked.

### Prerequisites

None. The merge hold ended with the v1.5.21 tag (`d6fab8c979`, 2026-12-27).

### Review Authority

- Every blocking finding cites an approved REQ, AC or UC ID it protects. A finding that adds product behavior or policy is a `Requirement Gap`. An adjacent concern is a follow-up.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On this node, for an agent that also has `switch_agent_runtime_account`, `list_available_agent_runtimes` names for each runtime that runs on an account the one in use and every other one. Each account holds its own limits and resets. With `runtime` given or not. Nothing is switched and no tokens are spent. | UC-001 | Must | He plans with it | Measured on two real Claude accounts (E-03); other vendors through the same reader | User, 2026-12-27 |
| REQ-002 | An account is named by its ID and by the email its vendor reports, with the organization where the vendor reports one, so that the agent can match his words. No credential, plan or folder is shown. | UC-001, 002 | Must | He names his accounts by person | N/A | DEC-002 |
| REQ-003 | An opt-in tool `switch_agent_runtime_account` makes one named account the one in use, with exactly the effects of the page's Switch, whether or not anyone opened the page since the start, and answers which account is in use now and how many agents could not be stopped. | UC-002 | Must | | 498, 959 | User, 2026-12-27 |
| REQ-004 | The tool's text says it is used only when the user asked for this switch or agreed to it. | UC-002 | Must | Provider terms | N/A | User, 2026-12-27; DEC-001 |
| REQ-005 | An agent that switches its own runtime gets the tool's result and finishes its turn, at most one minute, before it is stopped. If its work isn't finished then (still working, a background task, or its turn failed), it continues on the new account; otherwise its next message starts it there. The tool's text says so. | UC-003 | Must | Otherwise his manager is cut off in the middle of answering him | Existing stop and notice (E-04) | DEC-003 |
| REQ-006 | A refused switch changes nothing and gives the reason in words. | UC-004 | Must | | E-07 | Solution Designer |
| REQ-007 | Every other reader of the report, and every other way to change an account, works as before. | UC-005, 006 | Must | | E-08 | Solution Designer |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | A runtime with two signed-in accounts whose limits differ; an agent with both tools calls the list, once without and once with `runtime` | `accountInUse` and `otherAccounts` each hold their own limits and reset, ID and email; the entry itself has no limits; the account in use is unchanged | One account: the same shape without `otherAccounts`. No account (AutoByteus, API key, relay): as before | Built server with stand-in programs, all four runtimes; the two real Claude accounts, read only |
| AC-002 | REQ-001 | UC-001 | The other account is signed out; its limits fail or time out | Only that account says so; the rest of the answer is there | | Built server or service test |
| AC-003 | REQ-003 | UC-002 | On a freshly started server whose page was never opened, an agent on another runtime switches; one agent works, one is idle, one stopped at the limit | Same end state as the page's Switch: account in use, stopped agents, continued agents; the answer counts agents that couldn't be stopped | | Built server |
| AC-004 | REQ-005 | UC-003 | An agent on the switched runtime calls the tool | It receives the result; its turn ends normally with its answer; its next message runs on the new account; no notice | | Built server, over Agent Tools MCP |
| AC-005 | REQ-005 | UC-003 | As AC-004, but its turn goes on for more than one minute, or a background task of its own still runs when the turn ends, or its turn fails at the old account's usage limit, on a runtime that names the limit at once (Codex) and on one that names it only later (Claude, Grok, Antigravity) | It is stopped and continues with the account change notice | | Test with a controlled clock |
| AC-006 | REQ-006 | UC-004 | Each refusal | The account in use is unchanged, no agent is stopped, and the answer names the reason | | Tool test per refusal; one on a built server |
| AC-007 | REQ-004 | UC-002 | The tool's definition on every runtime | The text says when it may be used; only agents whose definition lists it have it | | Unit |
| AC-008 | REQ-007 | UC-005, 006 | The page's Switch; the page's report; a peer's report; Model Routing's check; the list tool called by the Model Router and by an agent without the switch tool | As before; no account's email and no other account's limits in these answers, and none is read for them | | Existing suites, plus one check each |

## UI, Interaction, And Experience Requirements

- Applicable: `No`: the tool picker lists registered tools already. N/A for Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Performance | Other accounts are read in parallel, after the report, each within the existing caps for sign-in (6 s) and limits (8 s) | Measured: about 0.5 s per Claude account | Test of a hung program |
| QR-002 | REQ-002 | Privacy | Emails appear only in the answers of these two tools to an agent that may switch, and in the records of its conversation: its history and its work journal, which this node's agents can search. Never in logs, a peer's answer or a committed file | | Search of logs and answers in AC-001, AC-008 |
| QR-003 | REQ-004 | Compliance | Provider terms read again before a release | All four | Delivery |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. `accounts.json` is written as by the page's Switch.

## External Contracts And Dependencies

| Contract | Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Vendor programs' usage requests | Answer for the account whose environment they get | E-03 | Real second accounts of Codex, Grok and Antigravity not measured |
| Provider terms | `evidence/terms-2026-12-27.md` | Read | Switching by hand at a limit isn't approved by all; the user knows |

## Assumptions

None.

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Who makes the switch? | Provider terms | Terms evidence; his answer | A tool the manager uses when he asks or agrees. The user keeps the choice; no agent switches on its own | User, 2026-12-27 | Decided |
| DEC-002 | May an agent see the account's email? The report left account data out until now | Privacy | He calls his accounts by name; an ID says nothing to him | Yes, only in these two tools on this node (who gets them: DEC-004). The agent's model provider sees it in that conversation. The work journal keeps it: it is the record of that conversation on the user's own node, and after a switch it is the agent's hand-over | Solution Designer, user informed | Decided |
| DEC-003 | What happens to an agent that switches its own account? | His manager runs on Claude | Interrupt at once, as the page does; or let it finish | Finish first, at most one minute: he gets a complete answer and no needless continuation. The minute keeps a long turn from staying on the old account | Solution Designer, user informed | Decided |
| DEC-004 | Which agents see the accounts? | The built-in Model Router and every agent that picks a runtime call the same list tool. They can only run on the account in use | Everybody with the list tool; an exception for the router; those who can switch | An agent that has the switch tool. Only it can act on the other accounts. No exception is needed for the router, fewer agents see the emails, and nobody else's call gets slower | Solution Designer, user informed | Decided |
| DEC-005 | Where do an account's limits stand? | One meaning per place | At the runtime for the account in use and inside the others; or inside every account | Inside every account, also when a runtime has one: a limit is the account's. A runtime without an account keeps its own. The server's own model follows the same ownership; what apps and peers receive keeps its format | User, 2026-12-27: "make the data modeling clean and have good ownership" | Decided |
| DEC-006 | Is the asking agent continued only after a usage limit, or after any failed turn? | Claude, Grok and Antigravity say only "error"; that it was the limit is found out up to 18 s later | Wait for that answer, with a new signal or a time limit; or count every failed turn of this one agent | Every failed turn: he asked it for something, its turn did not finish, and it has a new account to finish it on. It happens once per switch. Other agents are continued after a usage limit only, as today. Low priority: the agent that schedules checks the limits before it switches; no further work on this case | Solution Designer; the user, 2026-12-27, through the Code Reviewer: it may stay if it is reasonable | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria | Evidence |
| --- | --- | --- | --- |
| REQ-001, 002 | UC-001 | AC-001, AC-002 | E-02, E-03 |
| REQ-003, 004 | UC-002 | AC-003, AC-007 | E-04, E-05 |
| REQ-005 | UC-003 | AC-004, AC-005 | E-04 |
| REQ-006 | UC-004 | AC-006 | E-07 |
| REQ-007 | UC-005, 006 | AC-008 | E-08 |

## Readiness Check

- Content ready for approval: `Yes`. Approval recorded: `Yes`. Ready for architecture design: `Yes`. Remaining blocker: none
