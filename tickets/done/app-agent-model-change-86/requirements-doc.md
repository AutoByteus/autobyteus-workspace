# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `app-agent-model-change-86`
- Request / ticket: autobyteus-86, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-25
- Approved by and reference: `Solution Designer within the direction (user informed)`. The direction is the user's words of 2026-12-25, in the Task's comment ("if it's a bug, we need to fix it"), with the Project Task Manager's reading: fix a fault, or a page that misleads when the fix is small and plain, without waiting; leave a change to how Configure or existing conversations are meant to work for the user. The user is informed in this conversation.
- Exact approved requirements baseline: `SR-001`
- Behavior-defining supplements: `None`

## Problem And Desired Outcome

- Problem: the user changed the model of an application's agent in Configure and saved. The application's chat and the agent's run still showed the old model, and he could not tell whether that was a bug.
- What is true: the run is right. Configure sets what **new** conversations start with; a conversation that already exists keeps its own model until it is switched in its chat (approved in autobyteus-844, REQ-010 and REQ-012). The page does not say so. Its only hint reads "Changes apply to {app}'s new work. Agents working now keep their current settings.", appears only while something is unsaved and the application runs, and goes away on Save. For an application that keeps one conversation, the next message is "new work" to a person, yet it runs on the old model.
- Desired outcome: Configure says plainly which conversations its agent settings reach, and where to change the model of a conversation that already exists.
- Success: the sentence is there before a change, with a change, and after Save, on the application page, in the entered application and on the phone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person changes an application agent's or team's model in Configure on the computer (application page, or the panel in the entered application) and saves | Reads which conversations the settings reach -> saves -> still reads it | A refused save shows its reason as today; the sentence stays | Changed | The hint is wrong for this case and disappears on Save (`evidence/reproduction/C2-before-save.png`, `C2-after-save.png`) | One sentence at the top of the agents and teams, always there | Supported Normal Scenario: the user did this |
| UC-002 | User | The same in the phone's Configure | As UC-001 | As UC-001 | Changed | The same hint in the save bar while running (`MobileApplicationConfigure.vue:116`) | The same sentence above the agents and teams | Supported Normal Scenario: the phone's Configure has the same setting |
| UC-003 | User | A person changes the application's own Settings fields while it runs | Sees "Changes apply to {app}'s new work…" by Save | none new | Passing through | `ApplicationConfigurationSection.vue:51-57` | Same as current; on the phone the note now belongs to these fields only | Supported Normal Scenario |
| UC-004 | User | A person sends the next message in an existing conversation after changing Configure | The message runs on the conversation's own model; the chat's header shows it | none | Passing through | Reproduced, C3 | Same as current | Supported Normal Scenario |
| UC-005 | User | A person switches an existing conversation's model at the top of its chat | The next message runs on the picked model, same conversation; Configure is unchanged | As autobyteus-844 | Passing through | Reproduced, C4 | Same as current | Supported Normal Scenario |
| UC-006 | User | A person starts a new conversation after changing Configure | It starts on the new model | none | Passing through | Reproduced, C5 | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Configure lists or detects which conversations differ from it | Technically possible | Nobody asked; it is part of the options in DEC-004 | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 and UC-002: the text Configure shows about its agent and team settings, in English and Simplified Chinese.

### Out Of Scope

- What Configure saves, and what new or existing conversations run on.
- The chat's model picker, including how long it looks for models (FU-001), and autobyteus-68.
- When an application starts a conversation (FU-002). Any private application's code.
- The run page's locked Agent Configuration (FU-003).

### Non-Goals

- Telling whether a given application has a chat that shows its model: the sentence is conditional instead.

### Preserved Behavior Boundary

UC-003 to UC-006. autobyteus-844 REQ-010 and REQ-012. The Save, Cancel, Saved, refusal and Reset to defaults behavior of every Configure.

### Prerequisites

`None`

### Review Authority

- Every blocking finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior is a `Requirement Gap`; an adjacent concern is a follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Configure shows this sentence once, above the first agent or team (below the notice that the application cannot run, when there is one): **"New conversations start with the model and folder set here. Conversations you already have keep theirs. If a chat shows its model at the top, you can change it there."** It shows whether or not the application runs, and whether or not something is unsaved, being saved or saved. | UC-001, UC-002 | Must | It answers the user's question where he had it | N/A | DEC-001, DEC-002 |
| REQ-002 | Simplified Chinese: **"新对话使用此处设置的模型和文件夹。已有的对话保持各自的设置。如果聊天顶部显示了模型，可以在那里更改。"** | UC-001, UC-002 | Must | Both languages are kept complete | N/A | DEC-001 |
| REQ-003 | The note "Changes apply to {app}'s new work. Agents working now keep their current settings." no longer appears for a change to an agent or team. It still appears by Save when the application's own Settings fields changed while it runs. | UC-001, UC-002, UC-003 | Must | Two sentences about the same settings, one of them misleading | N/A | DEC-003 |
| REQ-004 | An application with no agent or team in Configure does not show the sentence. | UC-001, UC-002 | Must | It would speak about nothing | N/A | — |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Failure Outcome Excluded | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | The application page, application not running, nothing changed | The sentence once, above the first agent or team | Shown per agent; shown only when running | Component test and rendered page |
| AC-002 | REQ-001 | UC-001 | Configure in the entered, running application: untouched; a model changed; after Save | The same sentence, unmoved, in all three states | It disappears on Save | Component test and rendered page in a test AutoByteus |
| AC-003 | REQ-003 | UC-001, UC-003 | Running application: change an agent's model; then change a Settings field | No "new work" note for the agent; the note by the Settings' Save | The note lost for Settings | Component test |
| AC-004 | REQ-001, REQ-003 | UC-002, UC-003 | The phone's Configure: untouched; an agent changed while running; a Settings field changed while running | The sentence in each state; the save bar's note only with a changed Settings field | Two notes about the same change | Component test and rendered page at phone width |
| AC-005 | REQ-002 | UC-001, UC-002 | Simplified Chinese | The Chinese sentence | A missing key | Catalog check and one rendered page |
| AC-006 | REQ-004 | UC-001, UC-002 | Only Settings fields, no agent or team | No sentence | — | Component test |
| AC-007 | REQ-001 | UC-004 to UC-006 | A test-owned application in a test AutoByteus: talk, change Configure, talk on, switch in the chat, start a new conversation | What the sentence says is what happens: old model, then the picked one; the new conversation on Configure's model | Any change to these against the base | `probes/configure-existing-conversation.mjs` |

## Delivery Conditions (from the Task)

- Test-owned instances and invented data only; the user's running AutoByteus is not touched. The repository is public: no private application's name or picture in it, commit messages included.
- The team merges into `origin/personal` itself: newest `origin/personal` first, overlap checked, the Project Task Manager told afterwards.
- A **beta** is released after the merge, as `RELEASE.md` says (decided by the user's direction; no need to ask again).
- Clean up the worktree, branch and test data; follow-ups recorded.

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, text only; no Product design. Muted body text as the page's other notes, wrapping at phone width; plain text, read in order before the settings it describes.

## Quality And Non-Functional Requirements

`None` beyond the above.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`

## External Contracts And Dependencies

`None` changed.

## Supplemental Artifacts

`None`

## Assumptions

`None`

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What does the sentence say? | It must be true for every application | "New conversations start with these settings…; use the model shown at the top of its chat" / a conditional last part | A chat may show no model (an empty conversation, or an application's own chat), so the last part starts with "If". "Model and folder" names what is set, so it is not read as the application's own Settings. Existing conversations keep both: they are restored from their own run. | Solution Designer | Decided |
| DEC-002 | When and where does it show? | The user looked after Save | By Save only / after Save only / always, at the top | Always: the question comes up after Save, on the page and on the phone alike. Once, because several agents share it. | Solution Designer | Decided |
| DEC-003 | What becomes of the "new work" note? | It is autobyteus-732's REQ-009 | Keep both / remove for agents / remove everywhere | It is wrong for a conversation that goes on, so the sentence replaces it for agents and teams. The Settings fields are read by the application itself, for which the note was written: unchanged. This replaces that part of 732's REQ-009. | Solution Designer | Decided |
| DEC-004 | Should saving in Configure also change existing conversations? | It changes how Configure and conversations are meant to work | A: keep it (now). B: after Save, offer "Also switch this conversation". C: applications offer "New conversation". D: switch them by itself. | Recommended: A with this text now; B if the user wants one step. D would override models picked in a chat and change agents in the middle of their work, against 844's REQ-010. Not built here. | User | Put to the user, outside this ticket |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001, UC-002 | AC-001, AC-002, AC-004, AC-007 |
| REQ-002 | UC-001, UC-002 | AC-005 |
| REQ-003 | UC-001, UC-002, UC-003 | AC-003, AC-004 |
| REQ-004 | UC-001, UC-002 | AC-006 |

## Architecture Phase Input

- Three surfaces: application page and panel (one component), and the phone's Configure.
- To verify: who else renders or tests the note. Done, see the design.

## Readiness Check

- Every use case listed with status, evidence and desired behavior: `Yes`
- Scope and non-goals clear; requirements testable and traceable: `Yes`
- Supported scenario basis, rejected scenarios recorded: `Yes`
- Product design: `N/A`
- Decisions visible with reasoning: `Yes`
- Approval and exact basis recorded; ready for design: `Yes`
- Remaining blocker: `None`
