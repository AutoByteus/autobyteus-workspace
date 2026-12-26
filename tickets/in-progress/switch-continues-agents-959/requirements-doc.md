# Requirements — after an account switch, working agents continue by themselves (autobyteus-959)

## Document Status

- Status: `Approved` (SR-001)
- Current solution revision ID: SR-006 (REQ-005 and AC-006 now also name the restart and the Stop inside a Team or Org, clarifications of SR-005 and SR-006; SR-004: evidence decision DEC-006; SR-003: wording and one edge case, DEC-005; intended behavior as approved in SR-001)
- Package identifier: `switch-continues-agents-959`
- Request / ticket: Task `autobyteus-959`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: `User`, 2026-12-26, in the Solution Designer's conversation. DEC-001: "Should a switch also continue the agent that had already stopped because ... the account reached its usage limits, that would be really good if we can also do that." (after the Solution Designer had said that a yes approves the whole). Confirmed by him on 2026-12-26: working agents continue without his message, told by a notice much like the one after an update, whose reason is the account switch (REQ-001, REQ-002)
- Exact approved requirements baseline: SR-001 with DEC-001 = yes
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: an account switch stops every agent of that runtime. Agents that were working stay stopped until the user messages each one. The user, 2026-12-26: "when our software restarts ... our system actually automatically retriggered the individual agent itself, which earlier are running and just send the corresponding message ... But can we do it in the same way? Because otherwise I have to manually send a message."
- Affected: the user with more than one account on a runtime (Claude, Codex, and the other runtimes with accounts), and his agents, Team members and delegated runs.
- Desired outcome: the agents the switch stopped in the middle of work continue on the new account by themselves, told by a message what happened.
- Success: after a switch the user sends no message to continue work.

## Use Cases

"Working" means: in a turn, starting, or waiting for a background task it started (the meaning used after an update). "Switch" below means every case in which AutoByteus stops agents because the account they run on is no longer the one in use.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Presses Switch (desktop or phone) while an agent is in a turn | Stopped at once -> continues by itself on the new account, from its work journal, after a notice that says what happened | It cannot start or its turn fails on the new account: shown as any failed turn; its next message then continues it with the hand-over. It is not repeated in a loop | Changed | Stopped until its next message (E-1, E-3) | As in the steps | Supported Normal Scenario; the user's report, E-3 |
| UC-002 | User | The same, while an idle agent waits for a background task it started | Stopped with its task -> continues by itself; the notice says the task was stopped | As UC-001 | Changed | As UC-001 | As in the steps | Supported Normal Scenario; Task |
| UC-003 | User | The same, with Team or Org members and delegated runs working | Each one that worked continues, in its own Team or delegated run. One that delegated work learns which of its delegated runs continue | One that cannot continue does not hold up the others for good | Changed | As UC-001 | As in the steps | Supported Normal Scenario; Task |
| UC-004 | User | The same, while an agent is idle and waits for nothing | Stopped, not woken; its next message continues it | None | Passing through | E-1 | Same as current | Supported Normal Scenario; Task |
| UC-005 | User | Switches because agents stopped at the usage limit of the account he leaves | They continue on the new account by themselves, as if he had pressed Continue on each | The new account is at its limit too: the card shows it, as today | Changed | They wait for Continue or a message (E-4) | As in the steps | Supported Normal Scenario; the limit is the usual reason to switch |
| UC-006 | User | A message (his or another agent's) reaches a stopped agent before the automatic one | The message continues it; the hand-over it carries tells the facts; the agent gets no second, automatic one | None | Changed | The message continues it (E-1) | As in the steps | Supported Normal Scenario; same rule as after an update |
| UC-007 | System | AutoByteus stops agents because the account's sign-in now belongs to somebody else (signed in again, also outside AutoByteus), or because an account they still ran on is removed | As UC-001 to UC-006 | As UC-001 | Changed | Same stop as at a switch (E-1) | As in the steps | Supported Normal Scenario; one stop for all (498 SR-016) |
| UC-008 | User | Closes the Task, stops or archives the run right after the switch | The agent is not started again | None | Passing through | No automatic start exists | Same as after an update: not woken | Supported Normal Scenario |
| UC-009 | System | AutoByteus restarts after an update | As today | As today | Passing through | `restart_resume.md` | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Switch to a second account and back within seconds, before the agents have started | Contrived | He switched because he wants the new account. The next stop simply treats them as working again | Reality check |
| AutoByteus is quit in the seconds between the stop and the automatic message | Contrived as its own case | Two rare events. The next message still continues the agent and hands over, as today | E-1 |
| The same person signs in again on the account in use while an agent on it still waits for a task, and a message reaches that agent in the moments between its stop and its automatic message | Contrived | Two coincidences: an agent still at work on a sign-in that had ended, and a message in that very moment. The agent goes on in its own session (DEC-005) | Reality check; investigation E-21 |
| Continue agents that failed for another reason (network, provider error, ended sign-in) | Unsupported | The switch does not repair them; Continue stays on their card | Task names the usage limit only |

## Scope Guardrail

### In Scope
UC-001, 002, 003, 006, 007, and UC-005 (DEC-001: yes). The texts at the switch, desktop and phone, English and Chinese.

### Out Of Scope
- Switching accounts by itself, or proposing a switch.
- Changing what a switch stops, or how the work journal is handed over.
- Agents of an application (AutoByteus applications continue their own agents, as after an update).
- Runs on other nodes: a switch belongs to one node.
- Messages that still waited in a stopped agent's queue (existing behavior of every stop, E-6).

### Non-Goals
A setting to turn it off. Showing progress of the continuing agents on the accounts page.

### Preserved Behavior Boundary
UC-004, 008, 009. The switch still stops at once (498 D-8). No email address or account folder appears in any text an agent sees (498 REQ-010).

### Prerequisites
None.

### Review Authority
As in the team's template: a blocking finding cites an ID of this document; new behavior needs the user.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Every agent that was working when a switch stopped it continues by itself on the account in use, without a message from anybody. This holds for Agents, Team and Org members and delegated runs, on every runtime with accounts. | UC-001, 002, 003, 007 | Must | The request | The same wake runs after updates today (E-2) | User; replaces 498 UC-005 "not continued by itself" |
| REQ-002 | The agent is told once: the account of its runtime was switched or signed in again and it was stopped; its turn was interrupted, if it was; background tasks it started were stopped; which delegated runs continue. No email, name or folder of an account. | UC-001, 002, 003, 006 | Must | It must check what was cut off before repeating it | E-2 | User, 2026-12-26: "that message is very much not so much different from the system ... automatic upgrade ... It's just that it's due to a [account] switch. So that the agent can pick up its work again"; 498 REQ-010 |
| REQ-003 | An agent that waited for nothing is not started, and one whose run or Task was closed meanwhile is not either. | UC-004, 008 | Must | Cost, and the user's own stop | E-2 | Task |
| REQ-004 | If another message comes first, that one continues the agent and tells it the facts of REQ-002 with its hand-over; there is never a second automatic message for the same switch. Exception: DEC-005. | UC-006 | Must | No doubled work | E-2 | As after an update |
| REQ-005 | An agent whose last turn failed on the usage limit of the runtime's account that was left, and that nobody has continued since, continues too. This includes one that is not loaded: a delegated one unloaded meanwhile, and after a restart of AutoByteus any single agent, Team or Org member. Not one that somebody stopped (alone, or with its Team or Org, also when these are used again later), archived or deleted. His own message or Continue still starts it. Once per failure. | UC-005 | Must | The usual reason to switch | E-4, E-5 | DEC-001 |
| REQ-006 | The texts at the switch say that working agents continue by themselves, on desktop and phone, and no longer ask for a message. An agent that could not be stopped is named as today. | UC-001 to 005 | Must | The text must match | E-7 | Task |

## Acceptance Criteria

| AC ID | Requirement | Use Cases | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | Real runtime, two accounts; an agent in a turn; Switch | It is stopped, then a turn starts on the new account with no message from the user. Its conversation shows the notice once, live and after reload | Start fails: shown as today, no loop | Real runtime, the executable product; test accounts only |
| AC-002 | REQ-001, 002 | UC-002 | The same, idle with a running background task, for each runtime that reports such tasks (Codex included) | As AC-001; the notice says its background tasks were stopped | — | Real runtime |
| AC-003 | REQ-001, 002 | UC-003 | A Team with a working and an idle member; a delegated run and its delegator both working | The working ones continue, the idle one stays stopped; the delegator's notice names the delegated run that continues. A delegator that was idle is not woken; it hears from its delegated run as usual | A failed one does not stop the others | Built server |
| AC-004 | REQ-003 | UC-004, 008 | Idle agent; run archived or Task closed before the wake | No turn starts, no cost | Next message continues the idle agent, without this notice | Built server |
| AC-005 | REQ-004 | UC-006 | A message arrives before the wake | One turn on the new account. The hand-over that this message carries says that the interrupted step was cut off and that earlier background tasks are no longer tracked; no automatic message follows. Exception: DEC-005 | — | Component level |
| AC-006 | REQ-005 | UC-005 | Agents whose last turn failed at the old account's limit: one still loaded, one delegated and unloaded; Switch. The same after a restart of AutoByteus, with an Org's agent and a member of its Team | Each continues once, and an Org shows its agents' work. One the user stopped, one he already continued, or that failed for another reason, does not | New account at its limit too: its card shows it, no loop | Built server; the failure may be scripted, since a real limit cannot be produced on demand |
| AC-007 | REQ-001 | UC-007 | The sign-in of the account in use changes identity while an agent works | As AC-001. When the same person signs in again: it continues in its own session, and the notice is true for that too | — | Component level |
| AC-008 | REQ-006 | UC-001 to 005 | Switch on desktop and phone, with and without working agents | The texts of the section below, in both languages | An agent could not be stopped: the present sentence | Web tests and one look at each page |
| AC-009 | REQ-003 | UC-009 | An update restart | As before this change | — | Existing restart suites pass |

## UI, Interaction, And Experience Requirements

- Applicable: Yes, words only; places and look stay (Product Design: `N/A — not applicable`).
- Desktop and phone, after a switch, always: "Agents now use {email}. Those that were working or had reached the usage limit continue by themselves." (Shortened in design from two sentences; one that is always true.)
- Phone question before a switch: "{n} running agents will stop. Those that are working or reached the usage limit continue by themselves." One: "1 running agent will stop. If it is working or reached the usage limit, it continues by itself."
- Could not be stopped: unchanged.
- The notice row in the conversation uses the present look of the restart notice.
- Exact wording may be shortened in design without new approval as long as it says the same.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Performance | The switch answers as fast as today; continuing runs in the background, at most 3 starts at once (the limit used after an update). Asking a Codex agent about background tasks adds at most 1 s | Any number of agents | Test of the answer's order |
| QR-002 | REQ-002 | Privacy | No account email, organization or folder in the notice, the traces or the log | All runtimes | Test on the text |

## Data Continuity And Acceptable Loss

- Persisted data affected: no stored shape changes (design spec, Data Contract). The conversation trace gets one new kind of notice row. An agent's folder can get one small new file that says which failed turn a Stop ended (SR-006). Pending notices of an earlier release are still delivered.
- Acceptable loss: none beyond 498 D-8 (the rest of a stopped reply or background task).

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| The runtimes' own CLIs | A new conversation starts on the new account | 498, already in use; E-3 | None new |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The wake after an update can be used for runs that stopped while their root stays loaded | REQ-001 | Prototype on the built server with stand-in vendor programs, 2026-12-26 (investigation notes E-14) | Confirmed |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Should a switch also continue the agents that had already stopped at the old account's usage limit? | Otherwise he still has to press Continue or send a message to each | No: they wait, as today. Yes: they continue once (E-4: their state is stored precisely, and Continue already works after a switch) | Reaching the limit is the usual reason to switch, so without it the feature misses its most common moment. Only limit stops, not other errors; not one he stopped, archived or closed. The cost is work on the new account that he would otherwise start by hand. **Recommendation: yes**. The user: yes, 2026-12-26 | User | Decided |
| DEC-002 | Only at the Switch button, or at every stop for a changed account? | One rule or two | Three things use the same stop (E-1) | The agent's situation is the same. One rule: every such stop | Solution Designer | Decided |
| DEC-003 | Which agents count as working? | Codex tells about background tasks only when asked | The meaning used after an update, Codex asked included | Same way as after an update, the user's words | Solution Designer | Decided |
| DEC-005 | What tells the facts when the same person signs in again and another message comes first? | There the old session goes on, so no hand-over exists | Keep a pending notice; or nothing | Two coincidences (Rejected Scenarios), and the session still holds the interrupted step; only the line about background tasks is missing. A pending notice would be new state for it. Nothing is built. The user was told, 2026-12-26 | Solution Designer | Decided |
| DEC-006 | Evidence for AC-001 and AC-002 on Antigravity: API/E2E found no way to run the real program without the user's sign-in | A decision about proof, not behavior | Accept the stand-in proof; the user tries it; the live test with his sign-in; or the real program on a local model | The real `agy` can use a local model since 1.6 (probed with 1.6.4: fake key, throwaway home, local server, one full reply; E-24), so none of the user's accounts or quota is needed. **Arrange that environment** (details: E-24). If the product's account launch cannot be tested that way in a reasonable effort, the stand-in proof is accepted for Antigravity as a low, bounded risk: an agent stays stopped as today, nothing is lost; the hand-over itself was checked with two real accounts in 498. No second question needed; the report says which of the two it was | Solution Designer | Decided |
| DEC-004 | A setting to turn it off? | More to learn | — | No: after an update there is none either, and the user can stop an agent | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | 001, 002, 003, 007 | AC-001, 002, 003, 007 |
| REQ-002 | 001, 002, 003, 006 | AC-001, 002, 003 |
| REQ-003 | 004, 008, 009 | AC-004, 009 |
| REQ-004 | 006 | AC-005 |
| REQ-005 | 005 | AC-006 |
| REQ-006 | 001 to 005 | AC-008 |

## Architecture Phase Input

- Questions: how the stopper hands the working runs to the wake; whether the restart reminder is extended or generalized; how unloaded limit-stopped runs are found; the pending notice's stored shape and its earlier readers.
- Constraints: one owner for "tell a run once and wake it"; `build-studio-server.ts` is near the 500-line limit.
- Evidence for the real-runtime criteria: test accounts only. The user's own accounts are not switched without him.

## Readiness Check

- Use cases, scope, requirements, criteria, scenario basis, assumptions and decisions complete: Yes
- Product design: N/A
- Content ready for approval: Yes
- Approval recorded: Yes (Document Status). Ready for architecture design: Yes. Remaining blocker: none
