# Requirements: updated instructions reach the agents without a restart of AutoByteus

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-008
- Package identifier: updated-team-instructions-87
- Request / ticket: autobyteus-87 (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: User, in the Solution Designer's conversation, 2026-12-26: DEC-002 ("when you install a new version, you basically just stop the application") and DEC-001 ("our platform support like the team structure already changed [...] it will automatically use the new handoff [...] And I think this applies to the agent teams for applications as well"; "I want to make it as simple"). The rest by the Solution Designer within the direction, user informed
- Exact approved requirements baseline: SR-003, with DEC-006 and DEC-007 of SR-005 UC-014 of SR-006 and DEC-008 of SR-007 (Solution Designer, within the direction, user informed 2026-12-26)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem.** AutoByteus reads a team's instructions once and keeps them until the server restarts. After an application is updated, or a team is edited, every conversation, a new one too, works with the old team instructions. Stopping the application, or removing and installing it, does not help. Conversations that already exist also keep the old members, and one that is open keeps its old agent instructions.
- **Affected:** people who update an application or edit a team; the application's agents.
- **Desired outcome.** Whatever runs next after an update uses the updated version. Nobody restarts AutoByteus.
- **Success:** in one running server, an application is replaced (stopped, and while running) and a team is edited; the next message of a new and of a continued conversation is answered with the new instructions.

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
| A person who installs a newer version | The new version works at once | After he starts the application again, every conversation works with the new version | No restart of AutoByteus; conversations and data kept |
| A person who edits a team or agent | The edit counts | The same | — |
| An application's author | Ships new instructions, members | They reach the users' conversations | The application keeps its conversations and their ids |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | After an application was replaced by a newer version, a **new conversation** starts | Its team works with the new team and agent instructions and members | — | Changed | Old team instructions (R1 `T2_new`, R3 `T3_new`) | All new | Supported Normal Scenario: install over an installed application |
| UC-002 | User | Stop, install the newer version, Enter; he **continues an existing conversation** | Same conversation, history kept; new instructions and members | UC-008 | Changed | Agent instructions new, team instructions and members old (R3 `T1`) | All new | Supported Normal Scenario; the user's own example |
| UC-003 | User | He installs a newer version (a file, Update or Reinstall from the list, Reload of a folder) **while the application runs** | AutoByteus stops the application with its agents and teams, as Stop does, and installs. The application stays stopped until he enters it. He then continues a conversation or starts one, on the new version | The stop or the install fails: UC-011 | Changed | Only the application's program is stopped; its agents run on with the old instructions and members (R1 `T1`, `A1`) | As the steps say | Supported Normal Scenario; the user's decision (DEC-002) |
| UC-004 | User | As UC-003, an agent **is working** at that moment | It is stopped, as Stop does; what it saved is kept. He continues the conversation afterwards. Where the install asks to confirm a replacement, it says beforehand that the application and its agents stop | — | Changed | It works on with the old instructions | As the steps say | Supported Normal Scenario; DEC-002 |
| UC-005 | User | The new version **changes the team's members** or their handoff rules; an existing conversation goes on | A new member can be reached, a removed one leaves, the others are told, as in a team of the user's own today | UC-008 | Changed | Old members stay; one that had not worked yet cannot start at all: "AgentDefinition … not found" (R1 `T1_oldMember`); a new one is refused (R1 `T1_newMember`) | DEC-001 | Supported Normal Scenario: autobyteus-58 FU-002 |
| UC-006 | User | He **edits a team** in AutoByteus (its instructions); then starts a new run, or continues a stopped one | The new text is used | — | Changed | Old in both until AutoByteus restarts (E1) | New in both | Supported Normal Scenario: the team editor |
| UC-007 | User | He edits a team or agent and writes in a conversation of it that is **still open** | The conversation keeps the text it was started with until it is stopped and continued | — | Passing through | So today (E1 `openRunAfterEdit`) | Same as current (DEC-003) | Supported Normal Scenario: the editors |
| UC-008 | System | The updated team or agent **cannot be used**: the team is gone from the new version, its file cannot be read, or a new lead cannot be started | The conversation goes on as it was where it can; otherwise the message is answered with the reason | The existing texts | Passing through | Own teams: keep members, warning (`TEAM_RUN_DEFINITION_NOT_FOLLOWED`) | Same as current, now for applications too | Supported Explicit Edge Scenario: `agent_team_execution.md`, Membership Follows The Definition |
| UC-009 | User | An **older version** is installed again | The same as an update: the older text and members count; a member that returns has its history | — | Changed | As UC-001 to UC-005 | As UC-001 to UC-005 | Supported Normal Scenario: installing any version over another |
| UC-010 | User | The application was **not running** when it is replaced | It is not stopped, not marked stopped and not started; its open conversations stay open. One at rest goes on with the new version (DEC-006) | — | Changed | So today (autobyteus-732), but with the old texts | As the steps say | Supported Normal Scenario |
| UC-011 | System | Installing the new version **fails** and the old one is put back | The application stays stopped, with the old version; he enters it and goes on | The install's error; an agent that could not be stopped: the install fails with that reason and nothing is replaced. A folder's Reload has no old version to put back: the application is unavailable with the reason, as today (DEC-007) | Changed | The old version goes on running | As the steps say | Supported Explicit Edge Scenario: rollback in the package transition |
| UC-012 | User | Another application is running while one is replaced | The other one runs on | — | Passing through | So today | Same as current | Supported Normal Scenario |
| UC-013 | User | An existing conversation on **Grok Build or Antigravity** goes on after an update | It keeps the instructions it began with; its members are updated | — | Passing through | These two programs take the instructions only when a conversation begins | Same as current; follow-up FU-001 | Supported Normal Scenario; `prompt_engineering.md`, `agy-agent-run-backend-factory.ts` |
| UC-014 | User | The new version **renamed or removed an agent, or moved a skill** to another folder | The new version's agents start, in a new conversation and in an earlier one whose agent still exists | A conversation whose agent is gone cannot be continued: the existing reason is shown. It continues when a version with that agent is installed again | Changed | Agents of the old version run on and hold the workspace's skill folders; the new agent cannot start ("Workspace skill path collision") and the chat stays unavailable | As the steps say | Supported Normal Scenario: reported from a real update of an application, 2026-12-26 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| An agent takes the new instructions in the middle of an answer | Technically Possible but Unsupported | No runtime offers it; half an answer under each version helps nobody | — |
| Package files edited by hand in the server's data folder | Unsupported | Not a supported way to update | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-006, UC-009, UC-010, UC-011 and UC-014.

### Out Of Scope

- Changing the runtime or model of existing conversations: autobyteus-98 (Configure), autobyteus-844 (by hand). An update that brings another default model does not change an existing conversation's model.
- New instructions for a continued Grok Build or Antigravity conversation (FU-001).
- Skill changes for an application's running agents: an agent that starts again reads its skills as it does today.
- What an application stores about its conversations, and when it continues one.

### Non-Goals

- A list or message saying which conversations took the update.
- Starting the application again after the install, or finishing an agent's work before it: the user starts and continues by himself (DEC-002).

### Preserved Behavior Boundary

UC-007, UC-008, UC-012, UC-013. A run copied from one configured place in an Org keeps its members, as today.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An agent that starts, in a new or a continued conversation, or again after it was stopped inside an open team, gets the team's and its own instructions as they are at that moment. No restart of AutoByteus is ever needed for this. | UC-001, UC-002, UC-006, UC-009 | Must | "if the agent will restart, why don't we read the new team instruction?" | Agent instructions do this today (R2, R3) | The user |
| REQ-002 | Installing over a running application first stops it exactly as Stop does: its program, its agents and its teams. It then stays stopped until the user enters it. A replaced application that was not running is not marked stopped. | UC-003, UC-004, UC-010, UC-012, UC-014 | Must | The user's decision | Stop exists (autobyteus-732) | DEC-002 |
| REQ-003 | Where the install asks before replacing, it says that the application and its agents stop and that he starts it again by entering it, when the application is running. | UC-004 | Must | Work under way is cut off | The question exists ("Replace {{name}}?") | DEC-002, wording Solution Designer |
| REQ-004 | An existing conversation of an application's team follows the updated team: new members can be reached by its agents and by the application, removed ones leave, changed handoff rules count, and the remaining agents are told, all as in a team of the user's own today. | UC-005, UC-009 | Must | Without it a conversation cannot use a member the update dropped, or the new one | Own teams do this today | DEC-001 |
| REQ-005 | The application sees the conversation's current members in its binding, under the same binding and team run. It also sees who left, so that it can take the work such a member finishes. | UC-005 | Must | It writes to members by address | — | DEC-001 |
| REQ-006 | When the stop fails, nothing is replaced and the reason is shown. When the install fails after it, the old version is back and the application stays stopped (a folder's Reload: DEC-007). | UC-011 | Must | No mix of versions | The rollback exists | Solution Designer |
| REQ-007 | A definition that cannot be used leaves the conversation as it is, as for own teams today. | UC-008 | Must | Preserved | — | Solution Designer |

## Acceptance Criteria

"Text given" is the system prompt a recording model endpoint receives. The probe `probes/updated-instructions.mjs` shows each on the current release.

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, UC-002, UC-009 | Application stopped, replaced by a newer version, entered; one conversation reopened, one started | Both: new team text and new agent text; the reopened one has its earlier messages | Installing the older version again gives the older texts | Built server, recorded endpoint |
| AC-002 | REQ-002 | UC-003, UC-010, UC-014 | Replaced while running, with an open team conversation and a single agent's | The application and its runs are stopped, and it stays stopped; after Enter both conversations are continued with the new texts and their history. An application that was not running is not stopped by the install; its open conversation, a single agent's and a team's, is then continued with the new texts. In both cases, when the new version keeps a skill of the same name in another folder, two open conversations that use it both go on, and with a renamed agent a new conversation starts | — | Built server, recorded endpoint |
| AC-003 | REQ-002, REQ-003 | UC-004, UC-012 | Replaced while an agent's turn is held open; another application runs | The turn is stopped, no old agent process is left, the conversation continues after Enter; the other application is untouched. The question names the stop, in English and Chinese, only when the application runs | — | Built server; component test |
| AC-004 | REQ-004, REQ-005 | UC-005, UC-009 | The new version drops one member, adds one, changes a rule; the conversation goes on, running and after Stop and Enter | The application can write to the new member and it answers; a page connected to the whole team shows the new member's answers; the dropped one is refused with the existing reason; the binding lists the current members; the lead is told; a member removed or replaced while it works finishes its turn, and the file it publishes then appears in the application. (Seen by a user only with a team of his own that the application works with: an application's own team, such as Brief Studio's, cannot be edited.) | The dropped member's return brings its history | Built server |
| AC-005 | REQ-001 | UC-006, UC-007 | A team's and an agent's instructions are edited in the running server | New texts in a new run and in the stopped and continued run; also for a team member stopped alone inside its open team | The open run keeps its text until then | Built server, recorded endpoint |
| AC-006 | REQ-006 | UC-011 | A run cannot be stopped; the new package is broken | As the requirement says | — | Integration test |
| AC-007 | REQ-007 | UC-008 | The new version no longer has the team | As the use case says | — | Integration test |

## UI, Interaction, And Experience Requirements

- Applicable: one sentence in the existing "Replace {{name}}?" question, English and Chinese. No other screen changes.

## Quality And Non-Functional Requirements

None beyond REQ-006.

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
| DEC-001 | After an update, does a continued conversation of an application also get the new version's team **members**? | Documented today: it keeps its members | A: yes. B: new instructions, old members | **A.** With B the new instructions can name a member that is not there, and a dropped member already fails today. Own teams follow already. The user, 2026-12-26: the platform's existing following of a changed team "applies to the agent teams for applications as well", as simple as possible. | User | Decided by the user: A |
| DEC-002 | He installs while the application runs | Agents would run on with old instructions beside the new program and tools | A: stop it with its agents, install, he starts it again. B: stop and start again by itself. C: working agents finish first | **A**, the user's own decision, 2026-12-26: "when you install a new version, you basically just stop the application [...] we should stop the agent or agent team which is running. And then after installing [...] the user will start the application again [...] continue the previously run agent or agent team". | User | Decided by the user |
| DEC-003 | He edits a team or agent of his own while its conversation is open | Documented today: the open conversation keeps its text until stopped and continued | A: new text from the next message. B: as today | **B.** The proposal A is withdrawn: the user's rule is that an agent reads the instructions when it starts, and one rule for both is simplest. | Solution Designer | Decided, user informed |
| DEC-004 | An update brings another default model | — | — | Existing conversations keep their model; that is autobyteus-98's subject. | Solution Designer | Decided |
| DEC-005 | Grok Build and Antigravity conversations | They ignore new instructions in a continued conversation | Include / follow-up | Follow-up: the fault is older and of another kind (the text would have to be sent as a message). New conversations are right there too. | Solution Designer | Decided, user informed |
| DEC-006 | An application is not running, but has open conversations (so after every start of AutoByteus) | Their agents may hold the old text | A: stop and mark it. B: leave them. C: take those at rest up again on the new version, unseen | **C.** A stops something he did not see running. B is the fault he reported. An agent that works just then is not cut off; it takes the new text when it next starts. | Solution Designer | Decided, user informed |
| DEC-007 | Reload of a broken folder | AutoByteus keeps no copy of a folder it does not own | Check first / as today | As today: the reason is shown, and the application works again once the folder is repaired. The Task does not ask for more. | Solution Designer | Decided, user informed |
| DEC-008 | A member is removed or replaced while it works; it finishes its turn and publishes a file | The application must know which member it was | A: the binding also lists who left. B: the event names the member's address. C: each application remembers. D: the application drops the file | **A.** One fact in one place, for files, for a missed event and for computers. B leaves the last two. C copies the fact into every application. D loses the user's work. | Solution Designer | Decided, user informed |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, 002, 006, 009 | AC-001, AC-005 |
| REQ-002 | UC-003, 004, 010, 012, 014 | AC-002, AC-003 |
| REQ-003 | UC-004 | AC-003 |
| REQ-004, REQ-005 | UC-005, 009 | AC-004 |
| REQ-006 | UC-011 | AC-006 |
| REQ-007 | UC-008 | AC-007 |

## Delivery Conditions (from the Task)

- **Release: required, asked for by the user on 2026-12-27: "we need to do release for this ticket."** The ticket is not finished before it.
  - Kind: an AutoByteus **beta**, as the Task says. He named no stable release, so none is cut.
  - The released version contains this ticket's merge `802029f87b`, its release notes tell what changed (`release-notes.md`), and the checks of `RELEASE.md` pass.
  - `/project_task_manager` holds releases from `origin/personal` since 2026-12-26 (they are coordinated with other work): its answer comes first.
- AC-001 to AC-005 proved in one running built server, replacing the package while stopped and while running, and editing a team.
- Before merging: newest `origin/personal` merged in, and the overlap with autobyteus-98 checked (it changes the same start and stop paths of application runs).
- Merged to `origin/personal`, an AutoByteus **beta** released, worktree and branches cleaned up, `docs/design/collaboration_model.md` and the module docs changed to the new rule, follow-ups sent, `/project_task_manager` told.
- The repository is public: invented applications and texts only. The user's running AutoByteus is not touched.

## Architecture Phase Input

- Paths to map: start of an agent (new, restored, started again), replacement of a package while running and not, Enter, a continued conversation, a definition edit.
- Technical facts to verify: when an application counts as running; how the binding's members are written; whether the stop holds while the application is entered at the same moment.
- Known risk: autobyteus-98 works on the same paths.

## Readiness Check

- Content ready for approval: Yes
- Approval recorded: Yes
- Remaining blocker: none
