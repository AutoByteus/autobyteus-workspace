# Requirements: updated instructions reach the agents without a restart of AutoByteus

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: SR-001
- Package identifier: updated-team-instructions-87
- Request / ticket: autobyteus-87 (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: open. DEC-001 to DEC-003 are the user's (the Task: "Changing what is documented as intended needs his yes"); asked in the Solution Designer's conversation, 2026-12-26
- Exact approved requirements baseline: none yet
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem.** AutoByteus reads a team's instructions once and keeps them until the server restarts. After an application is updated, or a team is edited, every conversation, a new one too, works with the old team instructions. Stopping the application, or removing and installing it, does not help. Conversations that already exist also keep the old members, and one that is open keeps its old agent instructions.
- **Affected:** people who update an application or edit a team; the application's agents.
- **Desired outcome.** Whatever runs next after an update uses the updated version. Nobody restarts AutoByteus.
- **Success:** in one running server, an application is replaced (stopped, and while running) and a team is edited; the next message of a new and of an existing conversation is answered with the new instructions.

### The user's questions, answered

1. **"When you restart the application, does it use the existing agent team run or create a new one?"** Both can happen; the application decides. A conversation the user continues goes on in its **existing** team run: same history, same agents. A conversation he starts is a **new** team run. (`agentExecution.reopen` and `startAgentTeam`; reproduced, R2 and R3.)
2. **Which instructions does each get today?**

| After installing a newer version | Agent instructions | Team instructions | Members |
| --- | --- | --- | --- |
| New conversation | new | **old** until AutoByteus restarts | new |
| Existing conversation, continued after Stop and Enter | new | **old** until AutoByteus restarts | **old** |
| Existing conversation, application not stopped | **old** if its agent has already worked, until its run ends | **old** | **old** |

3. **What does replacing do today while the application runs?** Only the application's own program is stopped and starts again with the new version. Its agents are not stopped: they keep running with the old instructions.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| A person who installs a newer version | The new version works at once | New instructions everywhere from the next message | No restart, no work lost |
| A person who edits a team or agent | The edit counts | The same | — |
| An application's author | Ships new instructions, members | They reach the users' conversations | The application keeps its conversations and their ids |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | After an application was replaced by a newer version, a **new conversation** starts | Its team works with the new team and agent instructions and members | — | Changed | Old team instructions (R1 `T2_new`, R3 `T3_new`) | All new | Supported Normal Scenario: install over an installed application |
| UC-002 | User | Stop, install the newer version, Enter; he **continues an existing conversation** | Same conversation, history kept; new instructions and members | UC-008 | Changed | Agent instructions new, team instructions and members old (R3 `T1`) | All new | Supported Normal Scenario; the user's own example |
| UC-003 | User | He installs the newer version **while the application runs**; conversations are open and idle | The application goes on with the new version by itself; the next message in an open conversation is answered with the new version | — | Changed | Old instructions of both kinds, old members (R1 `T1`, `A1`) | All new from the next message | Supported Normal Scenario; the user's "even better experience" |
| UC-004 | System | As UC-003, an agent **is working** at that moment | It finishes what it is doing as it began; its next message is answered with the new version | — | Changed | It finishes, and stays old | DEC-002 | Supported Normal Scenario: applications' agents work in the background |
| UC-005 | User | The new version **changes the team's members** or their handoff rules; an existing conversation goes on | A new member can be reached, a removed one leaves, the others are told, as in a team of the user's own today | UC-008 | Changed | Old members stay; one that had not worked yet cannot start at all: "AgentDefinition … not found" (R1 `T1_oldMember`); a new one is refused (R1 `T1_newMember`) | DEC-001 | Supported Normal Scenario: autobyteus-58 FU-002 |
| UC-006 | User | He **edits a team** in AutoByteus (its instructions); then starts a new run, continues a stopped one, or writes in an open one | The new text is used | — | Changed | Old in all three until a restart (E1) | New in all three (the open one: DEC-003) | Supported Normal Scenario: the team editor |
| UC-007 | User | He **edits an agent** and writes in an open conversation of it (alone, in a team, in an Agent Org) | The new text is used from that message | — | Changed | An open conversation keeps the old text until its run ends (E1 `openRunAfterEdit`) | DEC-003 | Supported Normal Scenario: the agent editor |
| UC-008 | System | The updated team or agent **cannot be used**: the team is gone from the new version, its file cannot be read, or a new lead cannot be started | The conversation goes on as it was where it can; otherwise the message is answered with the reason | The existing texts | Passing through | Own teams: keep members, warning (`TEAM_RUN_DEFINITION_NOT_FOLLOWED`) | Same as current, now for applications too | Supported Explicit Edge Scenario: `agent_team_execution.md`, Membership Follows The Definition |
| UC-009 | User | An **older version** is installed again | The same as an update: the older text and members count; a member that returns has its history | — | Changed | As UC-001 to UC-005 | As UC-001 to UC-005 | Supported Normal Scenario: installing any version over another |
| UC-010 | User | The application was **stopped** when it is replaced | It stays stopped until Enter; nothing starts by itself | — | Passing through | So today (autobyteus-732) | Same as current | Supported Normal Scenario |
| UC-011 | System | Installing the new version **fails** and the old one is put back | Conversations go on with the old version | The install's error | Passing through | So today | Same as current | Supported Explicit Edge Scenario: rollback in the package transition |
| UC-012 | User | Nothing about an agent's instructions changed (another team was edited, the same version installed again) | Its open conversation goes on without being started again | — | Passing through | Goes on | Same as current | Supported Normal Scenario |
| UC-013 | User | An existing conversation on **Grok Build or Antigravity** goes on after an update | It keeps the instructions it began with; its members are updated | — | Passing through | These two programs take the instructions only when a conversation begins | Same as current; follow-up FU-001 | Supported Normal Scenario; `prompt_engineering.md`, `agy-agent-run-backend-factory.ts` |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| An agent takes the new instructions in the middle of an answer | Technically Possible but Unsupported | No runtime offers it; half an answer under each version helps nobody | — |
| Package files edited by hand in the server's data folder | Unsupported | Not a supported way to update | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007 and UC-009.

### Out Of Scope

- Changing the runtime or model of existing conversations: autobyteus-98 (Configure), autobyteus-844 (by hand). An update that brings another default model does not change an existing conversation's model.
- New instructions for a continued Grok Build or Antigravity conversation (FU-001).
- Skill changes for an application's running agents: an agent that starts again reads its skills as it does today.
- What an application stores about its conversations, and when it continues one.

### Non-Goals

- A list or message saying which conversations took the update.

### Preserved Behavior Boundary

UC-008, UC-010 to UC-013. An application is not told that a run ended when its agent only takes the new version. A run copied from one configured place in an Org keeps its members, as today.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

Written with the recommended answers to DEC-001 to DEC-003.

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An agent that starts, in a new or a continued conversation, gets the team's and its own instructions as they are at that moment. No restart of AutoByteus is ever needed for this. | UC-001, UC-002, UC-006, UC-009 | Must | "of course it's definitely the bug" | Agent instructions do this today (R2, R3) | The user |
| REQ-002 | An agent that is running and idle when its own or its team's instructions changed answers its next message with the new ones, in the same conversation with its history. Nobody stops anything, and an application is not told that a run ended. | UC-003, UC-006, UC-007 | Must | "Even better experience"; one rule for applications and own teams | The account change already starts an idle agent again in this way (autobyteus-498) | DEC-001, DEC-003 |
| REQ-003 | An agent that is working when the update arrives finishes its work, its background commands included, and only then takes the new version. | UC-004 | Must | No work is lost; same rule as autobyteus-98 | The quiet check exists | DEC-002 |
| REQ-004 | An existing conversation of an application's team follows the updated team: new members can be reached by its agents and by the application, removed ones leave (a working one finishes first), changed handoff rules count, and the remaining agents are told, all as in a team of the user's own today. | UC-005, UC-009 | Must | Without it a conversation cannot use a member the update dropped, or the new one | Own teams do this today | DEC-001 |
| REQ-005 | The application sees the conversation's current members in its binding, under the same binding and team run. | UC-005 | Must | It writes to members by address | — | DEC-001 |
| REQ-006 | An agent whose instructions did not change is not started again. | UC-012 | Must | A restart costs time and the provider's cache | — | Solution Designer |
| REQ-007 | A definition that cannot be used leaves the conversation as it is, as for own teams today. | UC-008, UC-011 | Must | Preserved | — | Solution Designer |

## Acceptance Criteria

"Text given" is the system prompt a recording model endpoint receives. The probe `probes/updated-instructions.mjs` shows each on the current release.

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, UC-002, UC-009 | Application stopped, replaced by a newer version, entered; one conversation reopened, one started | Both: new team text and new agent text; the reopened one has its earlier messages | Installing the older version again gives the older texts | Built server, recorded endpoint |
| AC-002 | REQ-002 | UC-003 | Replaced while running; a message to an open idle team conversation and to a single agent's | New texts, earlier messages kept, same binding and run ids, the application gets no run-ended event | — | Built server, recorded endpoint |
| AC-003 | REQ-003 | UC-004 | Replaced while an agent's turn is held open | The turn ends with its answer; the next message has the new text. Same with a background command running | — | Built server or integration test with a held turn |
| AC-004 | REQ-004, REQ-005 | UC-005, UC-009 | The new version drops one member, adds one, changes a rule; the conversation goes on, running and after Stop and Enter | The application can write to the new member and it answers; the dropped one is refused with the existing reason; the binding lists the current members; the lead is told | The dropped member's return brings its history | Built server |
| AC-005 | REQ-001, REQ-002 | UC-006, UC-007 | A team's and an agent's instructions are edited in the running server | New texts in a new run, in the open run and in the stopped and continued run; also for an agent alone and in an Agent Org | — | Built server, recorded endpoint |
| AC-006 | REQ-006 | UC-012 | Another team is edited; the same version is installed again | The open agent's program is not started again | — | Integration test |
| AC-007 | REQ-007 | UC-008, UC-010, UC-011 | The new version no longer has the team; the install fails; the application is stopped | As the use cases say | — | Existing tests plus the first case |

## UI, Interaction, And Experience Requirements

- Applicable: No screen changes. An agent that starts again shows its ordinary starting status.

## Quality And Non-Functional Requirements

None beyond REQ-003 and REQ-006.

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes: the members stored with a team run and with the application's binding change as REQ-004 and REQ-005 say. No format change is required by the requirements.
- Must be preserved: conversations, histories, folders, ids; a removed member's history.
- Acceptable loss: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Codex, Claude, DeepSeek, AutoByteus runtimes | A continued conversation takes the instructions it is given at that start | Code of each backend; `prompt_engineering.md`; AutoByteus runtime reproduced | Low |
| Grok Build, Antigravity | They do not | Same | UC-013, FU-001 |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What does an existing conversation of an application use after an update, members included? | Documented today: it keeps its members | A: it goes on with the new version, members included. B: new instructions, old members. C: the application asks for it | **A.** With B the new instructions can name a member that is not there, and a dropped member fails already today. Own teams follow already. C leaves each application to solve it. | User | `Needs user` |
| DEC-002 | He installs while the application runs: stop it, or not? | The user thought of "stop it and replace it" | A: an idle agent takes the new version at its next message, a working one finishes first. B: stop everything, then start again | **A.** Same result as stopping, without cutting off work, and nothing to press afterwards. | User | `Needs user` |
| DEC-003 | He edits a team or agent of his own while its conversation is open | Documented today: the open conversation keeps the old text until it is stopped and continued | A: new text from the next message. B: as today | **A.** One rule everywhere. | User | `Needs user` |
| DEC-004 | An update brings another default model | — | — | Existing conversations keep their model; that is autobyteus-98's subject. | Solution Designer | Decided |
| DEC-005 | Grok Build and Antigravity conversations | They ignore new instructions in a continued conversation | Include / follow-up | Follow-up: the fault is older and of another kind (the text would have to be sent as a message). New conversations are right there too. | Solution Designer | Decided, user informed |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, 002, 006, 009 | AC-001, AC-005 |
| REQ-002 | UC-003, 006, 007 | AC-002, AC-005 |
| REQ-003 | UC-004 | AC-003 |
| REQ-004, REQ-005 | UC-005, 009 | AC-004 |
| REQ-006 | UC-012 | AC-006 |
| REQ-007 | UC-008, 010, 011 | AC-007 |

## Delivery Conditions (from the Task)

- AC-001 to AC-005 proved in one running built server, replacing the package while stopped and while running, and editing a team.
- Before merging: newest `origin/personal` merged in, and the overlap with autobyteus-98 checked (it changes the same start and stop paths of application runs).
- Merged to `origin/personal`, an AutoByteus **beta** released, worktree and branches cleaned up, `docs/design/collaboration_model.md` and the module docs changed to the new rule, follow-ups sent, `/project_task_manager` told.
- The repository is public: invented applications and texts only. The user's running AutoByteus is not touched.

## Architecture Phase Input

- Paths to map: start of an agent (new, restored, started again), a message to an idle and to a working agent, replacement of a package, a definition edit.
- Technical facts to verify: what an agent's start takes from its definition besides the instructions; how the binding's members are written; the effect on Agent Orgs' agents.
- Known risk: autobyteus-98 works on the same paths.

## Readiness Check

- Content ready for approval: Yes
- Approval recorded: No
- Remaining blocker: the user's answers to DEC-001, DEC-002, DEC-003
