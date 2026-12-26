# Requirements Document

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: `SR-001`
- Package identifier: `configure-switches-running-98`
- Request / ticket: autobyteus-98, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: open. DEC-001 to DEC-003 are the user's (the Task: "To settle with the user"); asked in the Solution Designer's conversation, 2026-12-26
- Exact approved requirements baseline: `None yet`
- Behavior-defining supplements: `None`

## Problem And Desired Outcome

- Problem: saving another runtime or model in an application's Configure changes only what new conversations start with. A conversation that already exists goes on with its old model until it is switched by hand in its chat, for a team one member at a time.
- Desired outcome (the user, 2026-12-26): after he saves, the application's existing agents and agent teams do a runtime switch to the saved runtime and model and continue their conversations, as a runtime switch does elsewhere in AutoByteus.
- Success: in a test AutoByteus, for a single agent and for a team, the next answer in an existing conversation comes from the newly saved runtime and model, in the same conversation, with what was said before known to it.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person saves another runtime, model or model setting for an application's agent; its conversations are not working | Save -> every existing conversation of that agent is switched -> its chat shows the new model -> the next message is answered by it, in the same conversation | UC-006 | Changed | Reaches new conversations only (autobyteus-86, C2, C3) | As in the steps | Supported Normal Scenario: the user's report |
| UC-002 | User | The same for a team: its shared runtime and model, or those of single members | Every member whose runtime, model or setting this Save changed is switched, in every existing conversation of that team; the others stay | UC-006 | Changed | As UC-001 | As in the steps | Supported Normal Scenario: the user names agent teams |
| UC-003 | User | He saves while an agent is working | DEC-001 | Nothing of the work is lost | New | The agent keeps its model for good | DEC-001 | Supported Normal Scenario: applications' agents work in the background |
| UC-004 | User | He saves; one conversation had been put on another model by hand in its chat | DEC-002 | — | New | The pick stays (autobyteus-844 REQ-010) | DEC-002 | Supported Normal Scenario: the picker is in the chat's header |
| UC-005 | User | "Reset to defaults" in Configure, while the saved choice differs from the application's own | As UC-001 to UC-004, to the application's own runtime and model | UC-006 | Changed | New conversations only | As in the steps | Supported Normal Scenario: the button is Configure's |
| UC-006 | User | A conversation cannot be switched (for example the new runtime refuses, or the write fails) | It goes on with its old model; Configure says how many could not be switched and why; the others are switched | — | New | — | As in the steps | Supported: a refused switch exists today (844 UC-006) |
| UC-007 | System | AutoByteus restarts while a switch waits for an agent to finish | The switch still happens | — | New | — | As in the steps | Supported Normal Scenario: updates restart AutoByteus |
| UC-008 | User | An existing conversation nobody has spoken in yet (the application opened it with its chat) | Its first message runs on the newly saved model | — | Changed | Stays on the old model (autobyteus-86, FU-002; read, not reproduced) | As in the steps | Supported Normal Scenario: open the chat, then Configure |
| UC-009 | User | He picks another model at the top of a chat | That conversation only; Configure is unchanged; the pick stays until the next Save that changes this agent's runtime or model | As 844 | Passing through | autobyteus-86, C4 | Same as current | Supported Normal Scenario |
| UC-010 | User | He saves only another folder | New conversations use it; existing ones keep theirs and are not switched | — | Passing through | autobyteus-86, API-10 | Same as current | Supported Normal Scenario |
| UC-011 | User | He saves the application's own Settings fields | As today | — | Passing through | autobyteus-86, UC-003 | Same as current | Supported Normal Scenario |
| UC-012 | Contract | An application that is already installed, built with an older SDK | Its conversations are switched too, and its chat goes on working; the application gets no end of a run it did not ask for | — | Preserved | — | As in the steps | autobyteus-844 QR-001 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| After the update, conversations that already differ from Configure are aligned without a Save | Technically possible | Nobody saved anything, and a pick by hand cannot be told from an old conversation | DEC-006 |
| An update of the application brings another default model | Unsupported here | No Save by the user | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-008: what saving an agent's or team's runtime, model and model settings in Configure does to the application's existing conversations, and what Configure says about it (computer and phone, English and Simplified Chinese).

### Out Of Scope

- The folder of existing conversations. The chat's model picker and how long it looks (autobyteus-86, FU-001). The run page's locked configuration (FU-003).
- Agents an application's agent has delegated work to. Runs that belong to no application.
- Any private application's code.

### Non-Goals

- A list of conversations to choose from. Choosing the model by itself.

### Preserved Behavior Boundary

UC-009 to UC-012. New conversations start on Configure's values. autobyteus-844 REQ-010 stays in its first half: a pick in a chat never changes Configure.

### Prerequisites

`None`

### Review Authority

- Every blocking finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior is a `Requirement Gap`; an adjacent concern is a follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

Written with the recommended answers to DEC-001 to DEC-003.

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A Save that changes the runtime, model or model settings of an application's agent switches every existing conversation of that agent to them, the ones at rest included. Nothing is sent to the agent; the conversation, its history and its folder stay, and the new model continues from what was done before. | UC-001, UC-005, UC-008 | Must | The user's request | The switch of one conversation exists (`switchModel`, 844) | Task, DEC-004 |
| REQ-002 | For a team this holds for each member whose runtime, model or settings the Save changed. Other members keep working and keep their model. | UC-002, UC-005 | Must | The user names teams | A member's switch in a live team exists (844) | Task, DEC-004 |
| REQ-003 | An agent that is working finishes what it is doing on its old model and is then switched, without anybody doing anything. In a team each member is switched when it has finished itself. | UC-003 | Must | No work is cut off | The switch already tells `WORKING` | DEC-001 |
| REQ-004 | The Save also switches a conversation whose model was picked by hand in its chat. A pick made after the Save stays, also when the Save's switch was still waiting. | UC-004, UC-009 | Must | The last choice counts | — | DEC-002 |
| REQ-005 | Save switches without a question. Above the agents and teams Configure always says: **"New conversations start with the runtime, model and folder set here. When you save another runtime or model, the conversations you already have switch to it and continue; an agent that is working finishes first. Their folder stays."** Chinese likewise. It replaces autobyteus-86's sentence. | UC-001 to UC-004, UC-010 | Must | autobyteus-86: he must be able to tell | — | DEC-003 |
| REQ-006 | After Save, Configure says what happened: how many conversations switched, how many will when their agent has finished, and how many could not, with the reason. With no existing conversation it says "Saved." as today. | UC-001 to UC-003, UC-006 | Must | A failure must not be silent | — | DEC-003, DEC-005 |
| REQ-007 | The chat's header shows the new model once the conversation is switched, also in a chat that is open at the time. | UC-001, UC-002, UC-012 | Must | "still shows the old model" was his report | The chat reads its page again when its connection closes | — |
| REQ-008 | A switch that waits survives a restart of AutoByteus. | UC-007 | Must | Updates restart it | — | — |
| REQ-009 | An installed application needs no update, and its backend is not told that a run ended. | UC-012 | Must | An application can take that for the end of its work | An account change replaces a live run without it (autobyteus-498) | — |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Failure Outcome Excluded | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-007 | UC-001 | Test AutoByteus, invented application, a conversation on runtime A; save runtime B; send a message | The open chat's header names B's model without a reload; the answer comes from B, in the same conversation, with the hand-over; "Agent runtime changed" is in the chat | A new conversation; the old model answers | Real node, web app and Chrome, two scripted runtimes |
| AC-002 | REQ-002 | UC-002 | A team of two; save another runtime for one member, then for the whole team | First only that member's next answer is on it, then both | The other member restarted or switched | As AC-001 |
| AC-003 | REQ-003 | UC-003 | Save while an agent works; in a team, while one member works | The running answer completes on the old model; the switch follows by itself; the next message is on the new model | A cut-off answer; a switch that never comes | As AC-001, with a turn held open |
| AC-004 | REQ-004 | UC-004, UC-009 | Pick C by hand, then save B; then pick C again | B after the Save; C after the later pick; Configure shows B throughout | — | As AC-001 |
| AC-005 | REQ-001, REQ-002 | UC-010 | Save only another folder | No conversation switches or restarts | — | As AC-001 |
| AC-006 | REQ-006 | UC-006 | One of two conversations cannot be switched | The other is switched; Configure names one failure with its reason; the failed one still answers on its old model | A silent failure; a lost conversation | Service test and one rendered page |
| AC-007 | REQ-008 | UC-007 | Restart while a switch waits | After the restart the conversation answers on the new model | — | Real node, restarted |
| AC-008 | REQ-001 | UC-008 | Open the chat, send nothing, save B, send the first message | B answers | — | As AC-001 |
| AC-009 | REQ-009 | UC-012 | An application built with the released SDK, whose backend records the run events it is told | It is told no end of the run; its chat sends and receives afterwards | — | As AC-001 |
| AC-010 | REQ-005, REQ-006 | UC-001 | Configure on the application page, in the entered application and on the phone, in both languages | The texts of REQ-005 and REQ-006 | autobyteus-86's sentence remains anywhere | Component tests and rendered pages |
| AC-011 | REQ-001 | UC-005 | "Reset to defaults" after AC-001 | The conversation answers on the application's own model | — | As AC-001 |

## Delivery Conditions (from the Task)

- Test-owned instances and invented data only; the user's running AutoByteus is not touched. The repository is public: no private application's name, text or picture in it.
- Merge into `origin/personal`: newest `origin/personal` first, then the overlap with the Mac's autobyteus-959 checked (hand-over notice files, `restart-resume/run-waker.ts`, `backends/shared/conversation-account.ts`).
- After the merge an AutoByteus **beta** is released as `RELEASE.md` says, and the application SDK too if it changed.
- Clean up; follow-ups recorded; the Project Task Manager told.

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, texts at the places autobyteus-86 used and at "Saved."; no new control.

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`. A waiting switch is stored (REQ-008). No conversation, history or folder is lost or rewritten.

## Assumptions

`None`

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | An agent is working when he saves | Its work can take long | A: it finishes, then it switches. B: it is stopped at once and goes on on the new model | **A.** Nothing half done is cut off, and an agent stopped by a usage limit is no longer working, so it switches at once. The price: a long job ends on the old model. | User | `Needs user` |
| DEC-002 | A conversation has a model picked by hand | It is overridden or stays behind | A: Save switches it too. B: it keeps the pick | **A.** One rule: the last choice counts. With B an old pick would look like the fault he reported. | User | `Needs user` |
| DEC-003 | Does it just switch, or say first what will be switched? | One more step at each Save | A: just switch; Configure says beforehand what Save does and afterwards what it did. B: a question with a list before each Save | **A.** He asked for "switches automatically"; nothing is lost by a switch, and saving the old model again undoes it. | User | `Needs user` |
| DEC-004 | Which conversations and which changes? | — | Only live ones / all | All, also those at rest: a person continuing one expects the saved model. Only agents and members whose runtime, model or model settings this Save changed; "Reset to defaults" counts as a Save. | Solution Designer | Decided |
| DEC-005 | A conversation that cannot be switched | — | Undo the Save / keep it | The Save stays and the conversation goes on with its old model; Configure says so. | Solution Designer | Decided |
| DEC-006 | Conversations that already differ when the update arrives | He has such a one | Align at the update / leave | Leave: nothing was saved, and picks by hand would be lost. He switches it in its chat, or saves another model and then this one. | Solution Designer | Decided, user informed |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001, UC-005, UC-008 | AC-001, AC-005, AC-008, AC-011 |
| REQ-002 | UC-002, UC-005 | AC-002, AC-005 |
| REQ-003 | UC-003 | AC-003 |
| REQ-004 | UC-004, UC-009 | AC-004 |
| REQ-005 | UC-001 to UC-004, UC-010 | AC-010 |
| REQ-006 | UC-001 to UC-003, UC-006 | AC-006, AC-010 |
| REQ-007 | UC-001, UC-002, UC-012 | AC-001 |
| REQ-008 | UC-007 | AC-007 |
| REQ-009 | UC-012 | AC-009 |

## Readiness Check

- Use cases, scope, traceability complete: `Yes`
- Remaining blocker: the user's answers to DEC-001, DEC-002, DEC-003
