# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: autobyteus-1029
- Request / ticket: "The application SDK's ready-made parts (agent chat, computer viewer, startup screen) show in English or Chinese", Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: Project Task Manager (`/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: `Solution Designer within the direction (user informed)`: the Task and the user's words below; contract and decisions told in the conversation of 2026-12-29
- Exact approved requirements baseline: SR-002 (SR-001 with two clarifications, AC-001 and AC-004; intended behavior unchanged)
- Behavior-defining supplements: none (the Chinese wording is in the design spec)
- Release: **not part of this ticket** ("No release without his word")

## Problem And Desired Outcome

- User, 2026-12-29: "I want to support multi-language for different applications"; languages: "English and Chinese"; on doing this part before the next application SDK release: "Yes, I agree".
- Problem: an application's page can follow the user's language since autobyteus-1003, but the SDK's agent chat, computer viewer and startup screen inside that page have English texts only.
- Affected actors: users of applications; application developers.
- Desired outcome: these parts show in the page's language and change with it.
- Observable success: AutoByteus in Chinese: the chat, the computer viewer and the startup screen of an application rebuilt with this SDK are Chinese. Switch to English in Settings: the open chat and viewer are English, and what the user typed is still there.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user opens an application's page and uses the agent chat | All the chat's own words are in the page's language, in every state it has | Errors, refusals and the failed-turn card too | New | English only (`src/agent-chat/`) | As the steps | Supported Normal Scenario: Task |
| UC-002 | User | The user uses the computer viewer in the page | Its state, buttons and end messages are in the page's language | "This computer can't be shown" and the others too | New | English only (`computer-viewer.ts`) | As the steps | Supported Normal Scenario: Task |
| UC-003 | User | The page starts, or fails to start | The startup screen is in the page's language | "Application failed to start" too | New | English only (`default-application-startup-screen.ts`) | As the steps | Supported Normal Scenario: Task |
| UC-004 | User | The user switches the language in Settings while a chat or viewer is in the page | Both change in place | — | New | They stay English | As the steps | Supported Normal Scenario: Task, "and its changes" |
| UC-005 | Contract | An application has its own language setting, or shows one language only | It gives the chat and the viewer that language | It gives none: they follow AutoByteus | New | No way | As the steps | Supported Normal Scenario: the user on 1003, "internationalization itself belong to individual application itself" (1003 DEC-007) |
| UC-006 | Contract | The application changes its own chat texts (name, placeholder, suggestions, step words) on a switch | The mounted chat shows the new ones | — | New | Only the subtitle can change (`setSubtitle`) | As the steps | Supported Normal Scenario: every application passes such texts at mount |
| UC-007 | User | The same page runs standalone | The parts are in the browser's language | A language they lack: English | New | English only | As the steps | Supported Normal Scenario: `autobyteus-app dev` |
| UC-008 | User | English page: chat, dictation, model switch, Continue, viewer | As today | As today | Passing through | All of `src/agent-chat/`, `src/computer-viewer/` | Same as current | Regression boundary |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The language is switched while the startup screen shows | Technically possible | It shows for a moment; nobody is in Settings then. Drawing it again could wipe what the application already drew | `application-startup-coordinator.ts` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007: the three parts of the frontend SDK, how an application gives them a language and changed texts, and the documents.

### Out Of Scope

- Text the node, a runtime, a model or the agent sends: replies, reasons, model and runtime names, and the sentence under "Agent runtime changed" (FU-001).
- Texts of any one application, the samples and the starter template included.
- Traditional Chinese and further languages.
- Any release; SDK version numbers and the version table (written at the SDK release).

### Non-Goals

- A translation library for applications.

### Preserved Behavior Boundary

UC-008. English wording does not change. A language switch never loads the page again (1003).

### Prerequisites

None; autobyteus-1003 is merged.

### Review Authority

As the template: a blocking finding cites an approved requirement, criterion or use case; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use-Case IDs | Priority | Rationale | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | The agent chat, the computer viewer and the startup screen have all their own words in English and Simplified Chinese, names read by a screen reader included | UC-001 to UC-003 | High | No English word left inside a Chinese page | Task |
| REQ-002 | Without anything from the application, they show in the page's language, and in the browser's when AutoByteus has told none | UC-001 to UC-003, UC-007 | High | "Applications get it by rebuilding" | Task |
| REQ-003 | A mounted chat and viewer change at each switch, in place: unsent text, conversation, reading position, open picker, dictation, the viewer's mode and connection stay | UC-004 | High | The page is not loaded again; the user keeps the work | Task |
| REQ-004 | An application can give the chat and the viewer a language of its own | UC-005 | High | The application owns its language | User, 1003 |
| REQ-005 | An application can change its own texts in the mounted chat; its step and error words are asked again | UC-006 | High | Otherwise a switch leaves the chat half in the old language | Investigation |
| REQ-006 | Dates and times in the chat fit the language shown | UC-001, UC-004 | Medium | "December 19" in a Chinese chat | Investigation |
| REQ-007 | Documented for application developers | UC-005, UC-006 | High | Work on applications follows | Task |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Page language `zh-CN`; the chat in each of its states: closed (idle, working, new reply), empty, loading, not loaded, conversation with steps, notices, queued message, stopped, both error kinds, failed-turn card with each refusal, picker, dictation's phases, each phone size | No English word of the SDK's own, visible or as an accessible name or tooltip | Names and reasons that were sent stay as sent. A sentence the SDK writes itself, as when the node cannot be reached, is one of its own. An error of the application's own backend call is the application's | Test that reads all texts of each state; rendered page |
| AC-002 | REQ-001, REQ-002 | UC-002 | `zh-CN`; the viewer connecting, viewing, in control, maximized, and at each end | 〃 | — | 〃 |
| AC-003 | REQ-001, REQ-002 | UC-003 | `zh-CN`; the page starts; a start that fails | The screen drawn after AutoByteus told its language is Chinese, the failure too | Nothing told yet: the browser's language | SDK test |
| AC-004 | REQ-003 | UC-004 | Built node: a text typed in the chat's box, a conversation shown, scrolled up; switch to the other language in Settings and come back | The chat's words changed; typed text and conversation are the same, and the entry the user was reading is where it was, also when texts above it take more or fewer lines; the page was not loaded again | Also with the picker open with a choice made, and with dictation running (SDK or browser probe) | Rendered page |
| AC-005 | REQ-003 | UC-004 | The viewer in control and connected; the language changes | Words changed; same connection, still in control | An ended screen's message changes too | Browser probe |
| AC-006 | REQ-004 | UC-005 | The application gives a language of its own | The part shows that and follows only that; AutoByteus's switches change nothing | A fixed one never changes | SDK test |
| AC-007 | REQ-005 | UC-006 | `setTexts` on a mounted chat | Name, placeholder, launcher name, empty state and suggestions change; shown steps and errors get the words `describeStep` / `describeError` give now; the rest is as in AC-004 | Keys not given stay | SDK test |
| AC-008 | REQ-002 | UC-007 | No AutoByteus; browser `zh-CN`, `en-GB`, `fr` | Chinese, English, English | `zh-TW`: English, as AutoByteus | SDK test |
| AC-009 | REQ-006 | UC-001, UC-004 | Chinese chat, browser in English; and English chat, browser `en-GB` | Chinese date and time; the browser's own format (24-hour) | — | SDK test |
| AC-010 | REQ-001 | UC-008 | English | Every text and behavior as before | — | Existing SDK tests, message-box and viewer probes |
| AC-011 | REQ-007 | UC-005, UC-006 | — | The guide says that the three parts follow the language, how to give another one, how to change the chat's texts, and what stays as sent | — | Doc read |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, wording only; no layout change. Product design: `N/A — not applicable`. The Chinese words are AutoByteus's own where it has the same text. A Chinese label must fit its button at 320 px.
- Product decisions that need the user: none.

## Quality And Non-Functional Requirements

None beyond the criteria.

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Application SDK on npm | Grows by addition: one option on two parts, one method on the chat's handle | `AgentChatOptions`, `ComputerViewerOptions`, `AgentChatHandle` | None |
| `describeStep`, `describeError` | They are now called at each drawing, so they must only compute words | Their purpose today | Documented |

## Supplemental Artifacts

None.

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What do the parts show when the application says nothing? | An application with English texts only, in a Chinese AutoByteus, gets Chinese chat controls | Follow AutoByteus, or English until asked | Follow. The Task: "Applications get it by rebuilding". The user reads the language he chose; the application can fix one (UC-005) | Solution Designer | Decided |
| DEC-002 | How does an application with its own setting tell them? | The application owns its language | The `language` it has from startup, or a "set language" method on each part | It passes an object of the same shape as startup's `language`. One way for start and change, the same for both parts | Solution Designer | Decided |
| DEC-003 | Who changes the application's own texts in the chat? | They are given once at mount; removing and mounting the chat again loses the unsent text | A method, or functions in place of texts | A method, `setTexts`, as `setSubtitle` today. Functions would need every application to change its call | Solution Designer | Decided |
| DEC-004 | Which Chinese? | Same words for the same things | New wording, or AutoByteus's own | AutoByteus's own, and its rule for tags: `zh-TW` and other Traditional tags get English | Solution Designer | Decided |
| DEC-005 | The sentence under "Agent runtime changed" is written by the node, in English | One English sentence in a Chinese chat | Here, or a follow-up | A follow-up (FU-001): the page gets only a finished sentence, so the node's contract has to carry the facts first. It is rare and stays readable | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 to UC-003, UC-008 | AC-001, AC-002, AC-003, AC-010 |
| REQ-002 | UC-001 to UC-003, UC-007 | AC-001, AC-002, AC-003, AC-008 |
| REQ-003 | UC-004 | AC-004, AC-005 |
| REQ-004 | UC-005 | AC-006 |
| REQ-005 | UC-006 | AC-007 |
| REQ-006 | UC-001, UC-004 | AC-009 |
| REQ-007 | UC-005, UC-006 | AC-011 |

## Readiness Check

- All content checks: `Yes` (Product design: `N/A`). Approval recorded: `Yes`. Remaining blocker: none.
