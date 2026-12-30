# Requirements: one `request_user_action` tool for every agent

## Document Status

- Status: `Approved` for behavior; the look (UI section) is with the Product Team and gets its own approval
- Current solution revision ID: SR-002
- Package identifier: `autobyteus-1016-request-user-action`
- Request / ticket: autobyteus-1016, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying the user's words of 2026-12-29
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: the user for the tool's input (Solution Designer's conversation, 2026-12-30: "this is actually quite nice", "you can send to the computer product designer"); the Solution Designer within the direction for the rest (user informed, 2026-12-29)
- Exact approved requirements baseline: SR-002
- Behavior-defining supplements: none yet; the Product Team's UI specification will be one

## Problem And Desired Outcome

- **Problem:** an agent that needs the user can only write it in its reply. He overlooks it, AutoByteus does not know that
  the agent waits, and every application builds its own tool for it.
- **Affected:** the user, every agent he talks with, and the agents working under those.
- **Desired outcome:** the agent calls one tool. The user sees in the chat what to do, answers in place, and sees from
  anywhere in the app which agent waits for him.
- **Success:** the Task's "Done when", covered by AC-001 to AC-015.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| User, on a computer or a phone | Notice that an agent needs him and answer with little effort | A card in the chat, a mark on the way to it | Few words, no control he did not ask for |
| Agent, on any runtime | Get an answer or an act only the user can give | Its answers come as the user's next message | It must use the tool without being told its name |
| Agent that delegated to another | Its task agent can be stuck on the user | The mark leads from its row to the one that waits | |
| Applications | Keep their own tools until autobyteus-1017 | Nothing changes for them | Same tool name in use there |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | An agent needs facts or a decision from the user and calls the tool with `answer_questions` | The chat shows a card, "Answer 2 questions", with the questions; the user picks a choice, or several where the agent allows it, or writes his own words; **Send** gives the agent all answers as his message; the agent goes on | A required question left empty: Send shows which, sends nothing. The message does not reach the node: the card keeps the answers and he can send again | New | No current supported behavior: the question is text in the reply | As described | Supported Normal Scenario; Task, "Done when" |
| UC-002 | User | An agent needs anything else only the user can do (sign in, confirm on his phone, try something out) and calls the tool with `other` | The card says what to do in the agent's words; if the agent named its computer, **Show** opens that screen; **Done** tells the agent | The computer is gone: he is told, as that view does today, and can still press Done or write | New | No current supported behavior | As described | Supported Normal Scenario; Task |
| UC-013 | User | An agent wants files checked and calls the tool with `review_files` | The card, "Review 1 file", lists the files; he opens them from it, and says that they are fine or what to change; the agent goes on | A file is gone: he is told, as the file viewer does today, and can still answer | New | No current supported behavior: a path in the reply | As described | Supported Normal Scenario; the user, 2026-12-30: "If you want to ask a user to review certain stuff, then the argument will be the files" |
| UC-003 | User | He writes in the chat instead of using the card | His message goes to the agent as always, with what he had already filled in; the card closes | As any message today | New | A message is the only way to answer | As described | Supported Normal Scenario: the chat box is under the card |
| UC-004 | System | The agent asks something else | A new call replaces the open request; the earlier card closes | | New | None | As described | Supported Normal Scenario; the tools he uses today work this way (Task comment 2) |
| UC-005 | User | He is in another chat, page or app section, or on the phone, while an agent waits | He sees a mark on that agent, on every row above it (its Team, the agent that delegated to it, their Project), and on the way back to the list; he follows it to the card | | New | Only "idle" is shown, the same as for a finished agent | As described | Supported Normal Scenario; Task, "Done when" |
| UC-006 | Operational | The server or the app restarts, the page is reloaded, a second device opens the chat | The request is still open, with its marks, on every device; answering on one closes it on all | A request whose agent no longer exists is gone | New | None | As described | Supported Normal Scenario; Task, "Done when" |
| UC-007 | System | The agent calls the tool with something wrong (an argument of another action, one choice only, a missing file) | | The call fails with a reason the agent can act on; the user sees no card and no mark | New | None | As described | Supported Explicit Edge Scenario: the tool's contract |
| UC-008 | System | An agent on Codex, Claude or Gemini needs the user, and its instructions do not name the tool | It calls the tool, and finishes its turn | | New | Codex and Gemini write the question as text (evidence/tool-use-measurement.md) | As described | Supported Normal Scenario; Task, "Done when" |
| UC-009 | System | An agent can go on without the user | It does not call the tool | | New | | As described | Supported Normal Scenario; he had a question tool switched off in June as annoying |
| UC-010 | User | He archives or deletes the run, closes its Task, or removes the member | The marks of its request go | | New | | As described | Supported Normal Scenario |
| UC-011 | System | An agent an application started, or one AutoByteus runs for itself | | | Passing through | It has only its application's or no such tool | Same as current | Two applications have a tool of the same name (Task comment 2) |
| UC-012 | System | Claude's `AskUserQuestion` and Grok's `ask_user_question` | | | Passing through | Switched off | Same as current | Task: "it stays off" |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Two requests of one agent open at once | Technically possible but unsupported | One agent has one matter to put to the user; several questions fit in one call | The tools he uses today replace the open one |
| An agent asks another agent with this tool | Contrived | Agents talk with `send_message_to` | Team instructions |
| Asking for a password or a code | Rejected | Secrets do not belong in a chat; he types them where they are needed | Task comment 2 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-010 and UC-013: the tool, its card in the chat, the marks, the phone, and what makes each runtime use it.

### Out Of Scope

- The form for applications in the SDK, and any change to an application: autobyteus-1017.
- A mark on this node for an agent that runs on another node (FU-001). On the agent's own node it works.
- Turning on any runtime's own question tool.
- Any change to an agent's system prompt or to a Team's or agent's instructions.
- A system notification or a push message to a phone. The app has none today for anything.

### Non-Goals

- Dates, numbers, uploads and other field kinds.
- An argument for a web address: the agent writes it in its message, where it can be clicked.
- Taking a request back without another one: a message from him or a new request closes it.
- A choice "something else": he writes in the chat instead (UC-003).
- A place that lists all open requests.
- An answer in the form that survives closing the app without Send (the message box does not either).

### Preserved Behavior Boundary

UC-011 and UC-012. An ordinary message, its delivery, its failure notice and the box's draft stay as they are.

### Prerequisites

None.

### Review Authority

- A blocking finding cites an approved requirement, acceptance criterion or use case.
- New behavior, policy or compatibility is a `Requirement Gap` and needs the user's approval.
- An adjacent concern is a follow-up, unless it is a prerequisite.
- Only the Solution Designer changes this document.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Every agent the user can write to has `request_user_action`, on every runtime, without its definition listing it: a single agent, a Team's or Org's member, an agent another one delegated to. | UC-001, UC-002, UC-008, UC-011 | Must | "every agent's chat" | Prototype on Codex, Claude, Antigravity | DEC-001 |
| REQ-002 | A request has one of three actions, each with its own arguments and no other. `answer_questions`: one to ten `questions`, each a plain `text` with either two or more different `choices` or none (then he answers in his own words); with choices he may pick several where `multiple` says so; each may be `optional`. `review_files`: one or more `reference_files`. `other`: `action_name`, what to do in at most 60 characters, and `computer_id` when it is done on the screen of the agent's computer. | UC-001, UC-002, UC-007, UC-013 | Must | Agreed with the user, 2026-12-30 | An earlier form with the same questions was filled in correctly on all three runtimes; this form: 62 of 63 cases that need the user, 0 of 27 that do not, no call refused (evidence, round 3) | DEC-002 |
| REQ-003 | The card is in the chat where the agent asked. Every request has a name he reads on it: AutoByteus writes "Answer 2 questions" and "Review 1 file", in his language; for `other` it is the agent's `action_name`. Questions are answered with **Send**; files open from the card and are answered as fine or with what to change; `other` is answered with **Done**, and has **Show** only when the agent named its computer. | UC-001, UC-002, UC-013 | Must | The proposal | | DEC-003 |
| REQ-004 | Send needs every question that is not optional. It says which are missing and sends nothing. | UC-001 | Must | The agent asked for them | | DEC-003 |
| REQ-005 | Send, Done and a message in the chat all reach the agent as the user's ordinary message. It holds each answered question with its answer, the word that the files are fine or what to change, or the action with the word that it is done, so that agent and user read the same. | UC-001 to UC-003 | Must | No second way to talk to an agent | | DEC-004 |
| REQ-006 | A message he writes in the chat closes the request. What he had filled in goes with it, and he sees it in the message. | UC-003 | Must | Nothing he typed is lost silently; no answer is left without a way out when no choice fits | | DEC-005 |
| REQ-007 | What he filled in stays while he is in other chats and pages, and when a message does not reach the node. | UC-001, UC-005 | Must | As the message box does | | DEC-005 |
| REQ-008 | An agent has at most one open request. A new one replaces it. | UC-004 | Must | | | DEC-002 |
| REQ-009 | A request that is no longer open keeps its place in the chat and shows that nothing is asked any more: no field, no Send, no Done. | UC-003, UC-004, UC-006 | Must | The history stays readable | | |
| REQ-010 | While a request is open, a "waiting for you" mark is on the agent's row and on every row above it that can hide it, in every list of runs on the computer and the phone, on the strip when the list is closed, on a Task's page, and on the phone's way back to the list. A run that waits is always in the list. | UC-005 | Must | "he sees which agent waits" | Built and shown in autobyteus-54 | DEC-006 |
| REQ-011 | The mark goes, on every device and without a reload, when the request closes, and when its run is archived or deleted, its Task closed or its member removed. | UC-006, UC-010 | Must | A mark that is not true is worse than none | Built in autobyteus-54 | |
| REQ-012 | Open requests survive a restart of the server and of the app. | UC-006 | Must | "Done when" | Built in autobyteus-54 | |
| REQ-013 | On Codex, Claude and Gemini an agent whose instructions do not name the tool uses it in at least 9 of 10 cases that need the user, and in at most 1 of 10 that do not. | UC-008, UC-009 | Must | "Done when", and June's annoyance | Codex and Claude 21 of 21, Gemini 20 of 21; 0 of 9 on each (evidence, round 3) | DEC-007 |
| REQ-014 | The call returns at once and does not hold the agent. A refused call says why. | UC-001, UC-007 | Must | A wait for hours breaks on a restart | | DEC-004 |
| REQ-015 | The phone does all of it: card, form, Show, Send, Done, marks. | UC-001 to UC-006 | Must | "On a computer and on the phone" | Same chat component today | |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001-005 | 001 | On a computer, a real agent asks two questions, one with choices, one in his own words | He picks, types, presses Send; the agent's next turn uses both answers; the card is closed | Send with one empty: it is marked, nothing is sent | Live and in the browser |
| AC-002 | 003, 005 | 002 | A real agent asks for an act on its computer's screen | Show opens that computer; Done reaches the agent; the card is closed | | Live |
| AC-003 | 003, 005 | 013 | A real agent asks him to review two files | Each opens in the app's viewer from the card; "fine" reaches the agent as his message, and so does what to change; the card is closed | A file or, in AC-002, a computer that is gone: he is told; answering still works | Live and in the browser |
| AC-015 | 002 | 001 | A question with `multiple` | He picks two choices; both reach the agent | An optional one is left empty: Send works | Browser |
| AC-004 | 015 | 001-003 | AC-001 to AC-003 on the phone | The same, in the phone's viewers | | Phone-size browser with a paired phone |
| AC-005 | 006 | 003 | He filled in one of two answers and writes in the chat | One message reaches the agent, with the filled-in answer and his words; the card is closed | | Browser |
| AC-006 | 007 | 001 | He filled in answers, opens another chat, comes back | The answers are there | The node cannot be reached at Send: the answers stay, and sending again works | Browser |
| AC-007 | 008, 009 | 004 | The agent asks again | Only the newest card can be answered; the earlier one is closed | | Server test and browser |
| AC-008 | 010 | 005 | Agent A delegated to agent B, a Team's member delegated to a Team; the one at the bottom waits | The mark is on it and on every row above, at each step while folded or open; following the marks leads to the card | A run beyond the list's limit is listed while it waits | Browser, computer and phone |
| AC-009 | 011 | 006, 010 | Two devices are open; he answers on one. Then: archive, delete, close the Task, remove the member | The marks and the form go on both without a reload | | Server test and browser |
| AC-010 | 012 | 006 | A request is open; the server is stopped and started; the app is reloaded | Card, form and marks are back; Send reaches the agent and it goes on | | Built server, restart |
| AC-011 | 014 | 007 | Calls with: no or an unknown action, an action without its argument, an argument of another action, 61 characters, no or eleven questions, one choice, equal choices, `multiple` without choices, a relative or missing file, a computer that is not the agent's | Each is refused with a reason; no card, no mark; the request that was open stays | | Server test |
| AC-012 | 013 | 008, 009 | The cases of the evidence, three times on each of the three runtimes, with the shipped texts | At least 9 of 10 that need the user and at most 1 of 10 that do not, per runtime; the action fits the case | | Live |
| AC-013 | 001 | 008, 011 | The tools of a run of each kind and runtime | Every agent he can write to has the tool; an application's run and AutoByteus's own do not, and an application's tool of the same name works as before | | Server test |
| AC-014 | 001 | 012 | Claude and Grok runs | Their own question tools are still off | | Existing tests |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX supplement: to come from the Product Team (`/product_team`)
- Required screens and states: the card for each of the three actions, `other` with and without Show; an empty required
  question; sending; not delivered; closed. The mark on each kind of row, the strip, a Task's page and the phone's way back.
  Computer and phone, light and dark where the chat has both, English and Chinese.
- Taste already known: few words; no control he did not ask for; the simplest that works.
- Product decisions that need the user: none now. He gets the design's address to try it.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003, REQ-010 | Accessibility | Card, choices and missing answers work with the keyboard and a screen reader; the mark has a text | Computer and phone | Component tests |
| QR-002 | REQ-002 | Security | Show opens only the agent's own computers; a phone sees requests only of runs it may read | | Server tests |
| QR-003 | REQ-013 | Cost | The text added for every agent stays under 250 characters outside the tool's own definition | Codex cuts it there | Unit test |

## Data Continuity And Acceptable Loss

- Persisted data affected: a new small file of open requests. Nothing existing changes.
- Must be preserved: open requests across a restart.
- Acceptable loss: closed requests are not kept there; the chat's history shows them.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex 0.180.0 | Lists our tools only by namespace; shows the MCP server's `instructions` there, cut at 250 characters | Its source at `rust-v0.180.0`; measured | A later version may change it: AC-012 is kept as a gated test |
| Antigravity CLI | Loads MCP tools on demand; `tools.<name>.eager` in `mcp_config.json` loads one up front. The call then has another name and an extra argument | antigravity.google/docs/ide-mcp; measured | Same |
| Claude Agent SDK | Already loads our tools up front | Measured | |

## Supplemental Artifacts

| Path | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| evidence/tool-use-measurement.md | Whether models use the tool unprompted | REQ-013 | Complete | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | On the AutoByteus runtime a model uses a listed tool as it does on the other runtimes | Its live proof needs a provider key; the test key source is not running | A test that the request carries the tool; a live run when keys are back | Open, low risk: the Task names Codex, Claude and Gemini |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which agents get the tool? | "every agent" against the applications' own tools | Every run; opt-in by definition (autobyteus-54); every run he can write to | An agent he cannot write to cannot get an answer. An application's run is answered in the application, and two applications already have a tool of this name. So: every agent he can write to, automatically; not an application's and not AutoByteus's own. Opt-in would leave most agents writing text, which is the problem. | Solution Designer | Decided |
| DEC-002 | What does a call carry? | It must cover every kind of request, and a model must not have to invent a structure | One free list of optional fields; one shape per action | Three predefined actions, each with its own arguments: `answer_questions`, `review_files`, `other`. The user's idea: "let's give action itself a few predefined values ... and then we provide different like arguments". They differ in what he gives back: answers, a verdict, or Done. `other` rather than "do", since answering is also doing. `reference_files` is the name agents know from `send_message_to` and `delegate_task`. A model's tool input cannot have alternative shapes at its top level on every provider, so the server checks which arguments go together. | User | Decided |
| DEC-003 |
| REQ-004 | Send needs every question that is not optional. It says which are missing and sends nothing. | UC-001 | Must | The agent asked for them | | DEC-003 |
| REQ-005 | Send, Done and a message in the chat all reach the agent as the user's ordinary message. It holds each answered question with its answer, the word that the files are fine or what to change, or the action with the word that it is done, so that agent and user read the same. | UC-001 to UC-003 | Must | No second way to talk to an agent | | DEC-004 |
| REQ-006 | A message he writes in the chat closes the request. What he had filled in goes with it, and he sees it in the message. | UC-003 | Must | Nothing he typed is lost silently; no answer is left without a way out when no choice fits | | DEC-005 |
| REQ-007 | What he filled in stays while he is in other chats and pages, and when a message does not reach the node. | UC-001, UC-005 | Must | As the message box does | | DEC-005 |
| REQ-008 | An agent has at most one open request. A new one replaces it. | UC-004 | Must | | | DEC-002 |
| REQ-009 | A request that is no longer open keeps its place in the chat and shows that nothing is asked any more: no field, no Send, no Done. | UC-003, UC-004, UC-006 | Must | The history stays readable | | |
| REQ-010 | While a request is open, a "waiting for you" mark is on the agent's row and on every row above it that can hide it, in every list of runs on the computer and the phone, on the strip when the list is closed, on a Task's page, and on the phone's way back to the list. A run that waits is always in the list. | UC-005 | Must | "he sees which agent waits" | Built and shown in autobyteus-54 | DEC-006 |
| REQ-011 | The mark goes, on every device and without a reload, when the request closes, and when its run is archived or deleted, its Task closed or its member removed. | UC-006, UC-010 | Must | A mark that is not true is worse than none | Built in autobyteus-54 | |
| REQ-012 | Open requests survive a restart of the server and of the app. | UC-006 | Must | "Done when" | Built in autobyteus-54 | |
| REQ-013 | On Codex, Claude and Gemini an agent whose instructions do not name the tool uses it in at least 9 of 10 cases that need the user, and in at most 1 of 10 that do not. | UC-008, UC-009 | Must | "Done when", and June's annoyance | Codex and Claude 21 of 21, Gemini 20 of 21; 0 of 9 on each (evidence, round 3) | DEC-007 |
| REQ-014 | The call returns at once and does not hold the agent. A refused call says why. | UC-001, UC-007 | Must | A wait for hours breaks on a restart | | DEC-004 |
| REQ-015 | The phone does all of it: card, form, Show, Send, Done, marks. | UC-001 to UC-006 | Must | "On a computer and on the phone" | Same chat component today | |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001-005 | 001 | On a computer, a real agent asks two questions, one with choices, one in his own words | He picks, types, presses Send; the agent's next turn uses both answers; the card is closed | Send with one empty: it is marked, nothing is sent | Live and in the browser |
| AC-002 | 003, 005 | 002 | A real agent asks for an act on its computer's screen | Show opens that computer; Done reaches the agent; the card is closed | | Live |
| AC-003 | 003, 005 | 013 | A real agent asks him to review two files | Each opens in the app's viewer from the card; "fine" reaches the agent as his message, and so does what to change; the card is closed | A file or, in AC-002, a computer that is gone: he is told; answering still works | Live and in the browser |
| AC-015 | 002 | 001 | A question with `multiple` | He picks two choices; both reach the agent | An optional one is left empty: Send works | Browser |
| AC-004 | 015 | 001-003 | AC-001 to AC-003 on the phone | The same, in the phone's viewers | | Phone-size browser with a paired phone |
| AC-005 | 006 | 003 | He filled in one of two answers and writes in the chat | One message reaches the agent, with the filled-in answer and his words; the card is closed | | Browser |
| AC-006 | 007 | 001 | He filled in answers, opens another chat, comes back | The answers are there | The node cannot be reached at Send: the answers stay, and sending again works | Browser |
| AC-007 | 008, 009 | 004 | The agent asks again | Only the newest card can be answered; the earlier one is closed | | Server test and browser |
| AC-008 | 010 | 005 | Agent A delegated to agent B, a Team's member delegated to a Team; the one at the bottom waits | The mark is on it and on every row above, at each step while folded or open; following the marks leads to the card | A run beyond the list's limit is listed while it waits | Browser, computer and phone |
| AC-009 | 011 | 006, 010 | Two devices are open; he answers on one. Then: archive, delete, close the Task, remove the member | The marks and the form go on both without a reload | | Server test and browser |
| AC-010 | 012 | 006 | A request is open; the server is stopped and started; the app is reloaded | Card, form and marks are back; Send reaches the agent and it goes on | | Built server, restart |
| AC-011 | 014 | 007 | Calls with: no or an unknown action, an action without its argument, an argument of another action, 61 characters, no or eleven questions, one choice, equal choices, `multiple` without choices, a relative or missing file, a computer that is not the agent's | Each is refused with a reason; no card, no mark; the request that was open stays | | Server test |
| AC-012 | 013 | 008, 009 | The cases of the evidence, three times on each of the three runtimes, with the shipped texts | At least 9 of 10 that need the user and at most 1 of 10 that do not, per runtime; the action fits the case | | Live |
| AC-013 | 001 | 008, 011 | The tools of a run of each kind and runtime | Every agent he can write to has the tool; an application's run and AutoByteus's own do not, and an application's tool of the same name works as before | | Server test |
| AC-014 | 001 | 012 | Claude and Grok runs | Their own question tools are still off | | Existing tests |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX supplement: to come from the Product Team (`/product_team`)
- Required screens and states: the card for each of the three actions, `other` with and without Show; an empty required
  question; sending; not delivered; closed. The mark on each kind of row, the strip, a Task's page and the phone's way back.
  Computer and phone, light and dark where the chat has both, English and Chinese.
- Taste already known: few words; no control he did not ask for; the simplest that works.
- Product decisions that need the user: none now. He gets the design's address to try it.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003, REQ-010 | Accessibility | Card, choices and missing answers work with the keyboard and a screen reader; the mark has a text | Computer and phone | Component tests |
| QR-002 | REQ-002 | Security | Show opens only the agent's own computers; a phone sees requests only of runs it may read | | Server tests |
| QR-003 | REQ-013 | Cost | The text added for every agent stays under 250 characters outside the tool's own definition | Codex cuts it there | Unit test |

## Data Continuity And Acceptable Loss

- Persisted data affected: a new small file of open requests. Nothing existing changes.
- Must be preserved: open requests across a restart.
- Acceptable loss: closed requests are not kept there; the chat's history shows them.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex 0.180.0 | Lists our tools only by namespace; shows the MCP server's `instructions` there, cut at 250 characters | Its source at `rust-v0.180.0`; measured | A later version may change it: AC-012 is kept as a gated test |
| Antigravity CLI | Loads MCP tools on demand; `tools.<name>.eager` in `mcp_config.json` loads one up front. The call then has another name and an extra argument | antigravity.google/docs/ide-mcp; measured | Same |
| Claude Agent SDK | Already loads our tools up front | Measured | |

## Supplemental Artifacts

| Path | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| evidence/tool-use-measurement.md | Whether models use the tool unprompted | REQ-013 | Complete | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | On the AutoByteus runtime a model uses a listed tool as it does on the other runtimes | Its live proof needs a provider key; the test key source is not running | A test that the request carries the tool; a live run when keys are back | Open, low risk: the Task names Codex, Claude and Gemini |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which agents get the tool? | "every agent" against the applications' own tools | Every run; opt-in by definition (autobyteus-54); every run he can write to | An agent he cannot write to cannot get an answer. An application's run is answered in the application, and two applications already have a tool of this name. So: every agent he can write to, automatically; not an application's and not AutoByteus's own. Opt-in would leave most agents writing text, which is the problem. | Solution Designer | Decided |
| DEC-002 | What does a call carry? | Every field is something a model can get wrong | `action`; `questions` of `text`, `choices`, `optional`; one of `computer_id`, `file_path`, `url` | It is what he saw proposed and what the tools he uses today carry. autobyteus-54's description and list of files are dropped: the agent explains in its message, and one place is enough. | Solution Designer | Decided |
| DEC-003 | How does he answer? | autobyteus-54 had no button | One way per action | Send for questions, fine or what to change for files, Done for the rest; Show only for a named computer, so that it never leads nowhere. | User (actions), Solution Designer | Decided |
| DEC-004 |
| REQ-006 | A message he writes in the chat closes the request. What he had filled in goes with it, and he sees it in the message. | UC-003 | Must | Nothing he typed is lost silently; no answer is left without a way out when no choice fits | | DEC-005 |
| REQ-007 | What he filled in stays while he is in other chats and pages, and when a message does not reach the node. | UC-001, UC-005 | Must | As the message box does | | DEC-005 |
| REQ-008 | An agent has at most one open request. A new one replaces it. | UC-004 | Must | | | DEC-002 |
| REQ-009 | A request that is no longer open keeps its place in the chat and shows that nothing is asked any more: no field, no Send, no Done. | UC-003, UC-004, UC-006 | Must | The history stays readable | | |
| REQ-010 | While a request is open, a "waiting for you" mark is on the agent's row and on every row above it that can hide it, in every list of runs on the computer and the phone, on the strip when the list is closed, on a Task's page, and on the phone's way back to the list. A run that waits is always in the list. | UC-005 | Must | "he sees which agent waits" | Built and shown in autobyteus-54 | DEC-006 |
| REQ-011 | The mark goes, on every device and without a reload, when the request closes, and when its run is archived or deleted, its Task closed or its member removed. | UC-006, UC-010 | Must | A mark that is not true is worse than none | Built in autobyteus-54 | |
| REQ-012 | Open requests survive a restart of the server and of the app. | UC-006 | Must | "Done when" | Built in autobyteus-54 | |
| REQ-013 | On Codex, Claude and Gemini an agent whose instructions do not name the tool uses it in at least 9 of 10 cases that need the user, and in at most 1 of 10 that do not. | UC-008, UC-009 | Must | "Done when", and June's annoyance | Codex and Claude 21 of 21, Gemini 20 of 21; 0 of 9 on each (evidence, round 3) | DEC-007 |
| REQ-014 | The call returns at once and does not hold the agent. A refused call says why. | UC-001, UC-007 | Must | A wait for hours breaks on a restart | | DEC-004 |
| REQ-015 | The phone does all of it: card, form, Show, Send, Done, marks. | UC-001 to UC-006 | Must | "On a computer and on the phone" | Same chat component today | |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001-005 | 001 | On a computer, a real agent asks two questions, one with choices, one in his own words | He picks, types, presses Send; the agent's next turn uses both answers; the card is closed | Send with one empty: it is marked, nothing is sent | Live and in the browser |
| AC-002 | 003, 005 | 002 | A real agent asks for an act on its computer's screen | Show opens that computer; Done reaches the agent; the card is closed | | Live |
| AC-003 | 003, 005 | 013 | A real agent asks him to review two files | Each opens in the app's viewer from the card; "fine" reaches the agent as his message, and so does what to change; the card is closed | A file or, in AC-002, a computer that is gone: he is told; answering still works | Live and in the browser |
| AC-015 | 002 | 001 | A question with `multiple` | He picks two choices; both reach the agent | An optional one is left empty: Send works | Browser |
| AC-004 | 015 | 001-003 | AC-001 to AC-003 on the phone | The same, in the phone's viewers | | Phone-size browser with a paired phone |
| AC-005 | 006 | 003 | He filled in one of two answers and writes in the chat | One message reaches the agent, with the filled-in answer and his words; the card is closed | | Browser |
| AC-006 | 007 | 001 | He filled in answers, opens another chat, comes back | The answers are there | The node cannot be reached at Send: the answers stay, and sending again works | Browser |
| AC-007 | 008, 009 | 004 | The agent asks again | Only the newest card can be answered; the earlier one is closed | | Server test and browser |
| AC-008 | 010 | 005 | Agent A delegated to agent B, a Team's member delegated to a Team; the one at the bottom waits | The mark is on it and on every row above, at each step while folded or open; following the marks leads to the card | A run beyond the list's limit is listed while it waits | Browser, computer and phone |
| AC-009 | 011 | 006, 010 | Two devices are open; he answers on one. Then: archive, delete, close the Task, remove the member | The marks and the form go on both without a reload | | Server test and browser |
| AC-010 | 012 | 006 | A request is open; the server is stopped and started; the app is reloaded | Card, form and marks are back; Send reaches the agent and it goes on | | Built server, restart |
| AC-011 | 014 | 007 | Calls with: no or an unknown action, an action without its argument, an argument of another action, 61 characters, no or eleven questions, one choice, equal choices, `multiple` without choices, a relative or missing file, a computer that is not the agent's | Each is refused with a reason; no card, no mark; the request that was open stays | | Server test |
| AC-012 | 013 | 008, 009 | The cases of the evidence, three times on each of the three runtimes, with the shipped texts | At least 9 of 10 that need the user and at most 1 of 10 that do not, per runtime; the action fits the case | | Live |
| AC-013 | 001 | 008, 011 | The tools of a run of each kind and runtime | Every agent he can write to has the tool; an application's run and AutoByteus's own do not, and an application's tool of the same name works as before | | Server test |
| AC-014 | 001 | 012 | Claude and Grok runs | Their own question tools are still off | | Existing tests |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX supplement: to come from the Product Team (`/product_team`)
- Required screens and states: the card for each of the three actions, `other` with and without Show; an empty required
  question; sending; not delivered; closed. The mark on each kind of row, the strip, a Task's page and the phone's way back.
  Computer and phone, light and dark where the chat has both, English and Chinese.
- Taste already known: few words; no control he did not ask for; the simplest that works.
- Product decisions that need the user: none now. He gets the design's address to try it.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003, REQ-010 | Accessibility | Card, choices and missing answers work with the keyboard and a screen reader; the mark has a text | Computer and phone | Component tests |
| QR-002 | REQ-002 | Security | Show opens only the agent's own computers; a phone sees requests only of runs it may read | | Server tests |
| QR-003 | REQ-013 | Cost | The text added for every agent stays under 250 characters outside the tool's own definition | Codex cuts it there | Unit test |

## Data Continuity And Acceptable Loss

- Persisted data affected: a new small file of open requests. Nothing existing changes.
- Must be preserved: open requests across a restart.
- Acceptable loss: closed requests are not kept there; the chat's history shows them.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex 0.180.0 | Lists our tools only by namespace; shows the MCP server's `instructions` there, cut at 250 characters | Its source at `rust-v0.180.0`; measured | A later version may change it: AC-012 is kept as a gated test |
| Antigravity CLI | Loads MCP tools on demand; `tools.<name>.eager` in `mcp_config.json` loads one up front. The call then has another name and an extra argument | antigravity.google/docs/ide-mcp; measured | Same |
| Claude Agent SDK | Already loads our tools up front | Measured | |

## Supplemental Artifacts

| Path | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| evidence/tool-use-measurement.md | Whether models use the tool unprompted | REQ-013 | Complete | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | On the AutoByteus runtime a model uses a listed tool as it does on the other runtimes | Its live proof needs a provider key; the test key source is not running | A test that the request carries the tool; a live run when keys are back | Open, low risk: the Task names Codex, Claude and Gemini |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which agents get the tool? | "every agent" against the applications' own tools | Every run; opt-in by definition (autobyteus-54); every run he can write to | An agent he cannot write to cannot get an answer. An application's run is answered in the application, and two applications already have a tool of this name. So: every agent he can write to, automatically; not an application's and not AutoByteus's own. Opt-in would leave most agents writing text, which is the problem. | Solution Designer | Decided |
| DEC-002 | What does a call carry? | It must cover every kind of request, and a model must not have to invent a structure | One free list of optional fields; one shape per action | Three predefined actions, each with its own arguments: `answer_questions`, `review_files`, `other`. The user's idea: "let's give action itself a few predefined values ... and then we provide different like arguments". They differ in what he gives back: answers, a verdict, or Done. `other` rather than "do", since answering is also doing. `reference_files` is the name agents know from `send_message_to` and `delegate_task`. A model's tool input cannot have alternative shapes at its top level on every provider, so the server checks which arguments go together. | User | Decided |
| DEC-003 |
| REQ-004 | Send needs every question that is not optional. It says which are missing and sends nothing. | UC-001 | Must | The agent asked for them | | DEC-003 |
| REQ-005 | Send, Done and a message in the chat all reach the agent as the user's ordinary message. It holds each answered question with its answer, the word that the files are fine or what to change, or the action with the word that it is done, so that agent and user read the same. | UC-001 to UC-003 | Must | No second way to talk to an agent | | DEC-004 |
| REQ-006 | A message he writes in the chat closes the request. What he had filled in goes with it, and he sees it in the message. | UC-003 | Must | Nothing he typed is lost silently; no answer is left without a way out when no choice fits | | DEC-005 |
| REQ-007 | What he filled in stays while he is in other chats and pages, and when a message does not reach the node. | UC-001, UC-005 | Must | As the message box does | | DEC-005 |
| REQ-008 | An agent has at most one open request. A new one replaces it. | UC-004 | Must | | | DEC-002 |
| REQ-009 | A request that is no longer open keeps its place in the chat and shows that nothing is asked any more: no field, no Send, no Done. | UC-003, UC-004, UC-006 | Must | The history stays readable | | |
| REQ-010 | While a request is open, a "waiting for you" mark is on the agent's row and on every row above it that can hide it, in every list of runs on the computer and the phone, on the strip when the list is closed, on a Task's page, and on the phone's way back to the list. A run that waits is always in the list. | UC-005 | Must | "he sees which agent waits" | Built and shown in autobyteus-54 | DEC-006 |
| REQ-011 | The mark goes, on every device and without a reload, when the request closes, and when its run is archived or deleted, its Task closed or its member removed. | UC-006, UC-010 | Must | A mark that is not true is worse than none | Built in autobyteus-54 | |
| REQ-012 | Open requests survive a restart of the server and of the app. | UC-006 | Must | "Done when" | Built in autobyteus-54 | |
| REQ-013 | On Codex, Claude and Gemini an agent whose instructions do not name the tool uses it in at least 9 of 10 cases that need the user, and in at most 1 of 10 that do not. | UC-008, UC-009 | Must | "Done when", and June's annoyance | Codex and Claude 21 of 21, Gemini 20 of 21; 0 of 9 on each (evidence, round 3) | DEC-007 |
| REQ-014 | The call returns at once and does not hold the agent. A refused call says why. | UC-001, UC-007 | Must | A wait for hours breaks on a restart | | DEC-004 |
| REQ-015 | The phone does all of it: card, form, Show, Send, Done, marks. | UC-001 to UC-006 | Must | "On a computer and on the phone" | Same chat component today | |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001-005 | 001 | On a computer, a real agent asks two questions, one with choices, one in his own words | He picks, types, presses Send; the agent's next turn uses both answers; the card is closed | Send with one empty: it is marked, nothing is sent | Live and in the browser |
| AC-002 | 003, 005 | 002 | A real agent asks for an act on its computer's screen | Show opens that computer; Done reaches the agent; the card is closed | | Live |
| AC-003 | 003, 005 | 013 | A real agent asks him to review two files | Each opens in the app's viewer from the card; "fine" reaches the agent as his message, and so does what to change; the card is closed | A file or, in AC-002, a computer that is gone: he is told; answering still works | Live and in the browser |
| AC-015 | 002 | 001 | A question with `multiple` | He picks two choices; both reach the agent | An optional one is left empty: Send works | Browser |
| AC-004 | 015 | 001-003 | AC-001 to AC-003 on the phone | The same, in the phone's viewers | | Phone-size browser with a paired phone |
| AC-005 | 006 | 003 | He filled in one of two answers and writes in the chat | One message reaches the agent, with the filled-in answer and his words; the card is closed | | Browser |
| AC-006 | 007 | 001 | He filled in answers, opens another chat, comes back | The answers are there | The node cannot be reached at Send: the answers stay, and sending again works | Browser |
| AC-007 | 008, 009 | 004 | The agent asks again | Only the newest card can be answered; the earlier one is closed | | Server test and browser |
| AC-008 | 010 | 005 | Agent A delegated to agent B, a Team's member delegated to a Team; the one at the bottom waits | The mark is on it and on every row above, at each step while folded or open; following the marks leads to the card | A run beyond the list's limit is listed while it waits | Browser, computer and phone |
| AC-009 | 011 | 006, 010 | Two devices are open; he answers on one. Then: archive, delete, close the Task, remove the member | The marks and the form go on both without a reload | | Server test and browser |
| AC-010 | 012 | 006 | A request is open; the server is stopped and started; the app is reloaded | Card, form and marks are back; Send reaches the agent and it goes on | | Built server, restart |
| AC-011 | 014 | 007 | Calls with: no or an unknown action, an action without its argument, an argument of another action, 61 characters, no or eleven questions, one choice, equal choices, `multiple` without choices, a relative or missing file, a computer that is not the agent's | Each is refused with a reason; no card, no mark; the request that was open stays | | Server test |
| AC-012 | 013 | 008, 009 | The cases of the evidence, three times on each of the three runtimes, with the shipped texts | At least 9 of 10 that need the user and at most 1 of 10 that do not, per runtime; the action fits the case | | Live |
| AC-013 | 001 | 008, 011 | The tools of a run of each kind and runtime | Every agent he can write to has the tool; an application's run and AutoByteus's own do not, and an application's tool of the same name works as before | | Server test |
| AC-014 | 001 | 012 | Claude and Grok runs | Their own question tools are still off | | Existing tests |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX supplement: to come from the Product Team (`/product_team`)
- Required screens and states: the card for each of the three actions, `other` with and without Show; an empty required
  question; sending; not delivered; closed. The mark on each kind of row, the strip, a Task's page and the phone's way back.
  Computer and phone, light and dark where the chat has both, English and Chinese.
- Taste already known: few words; no control he did not ask for; the simplest that works.
- Product decisions that need the user: none now. He gets the design's address to try it.

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC | Area | Constraint | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003, REQ-010 | Accessibility | Card, choices and missing answers work with the keyboard and a screen reader; the mark has a text | Computer and phone | Component tests |
| QR-002 | REQ-002 | Security | Show opens only the agent's own computers; a phone sees requests only of runs it may read | | Server tests |
| QR-003 | REQ-013 | Cost | The text added for every agent stays under 250 characters outside the tool's own definition | Codex cuts it there | Unit test |

## Data Continuity And Acceptable Loss

- Persisted data affected: a new small file of open requests. Nothing existing changes.
- Must be preserved: open requests across a restart.
- Acceptable loss: closed requests are not kept there; the chat's history shows them.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex 0.180.0 | Lists our tools only by namespace; shows the MCP server's `instructions` there, cut at 250 characters | Its source at `rust-v0.180.0`; measured | A later version may change it: AC-012 is kept as a gated test |
| Antigravity CLI | Loads MCP tools on demand; `tools.<name>.eager` in `mcp_config.json` loads one up front. The call then has another name and an extra argument | antigravity.google/docs/ide-mcp; measured | Same |
| Claude Agent SDK | Already loads our tools up front | Measured | |

## Supplemental Artifacts

| Path | Purpose | IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| evidence/tool-use-measurement.md | Whether models use the tool unprompted | REQ-013 | Complete | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | On the AutoByteus runtime a model uses a listed tool as it does on the other runtimes | Its live proof needs a provider key; the test key source is not running | A test that the request carries the tool; a live run when keys are back | Open, low risk: the Task names Codex, Claude and Gemini |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which agents get the tool? | "every agent" against the applications' own tools | Every run; opt-in by definition (autobyteus-54); every run he can write to | An agent he cannot write to cannot get an answer. An application's run is answered in the application, and two applications already have a tool of this name. So: every agent he can write to, automatically; not an application's and not AutoByteus's own. Opt-in would leave most agents writing text, which is the problem. | Solution Designer | Decided |
| DEC-002 | What does a call carry? | Every field is something a model can get wrong | `action`; `questions` of `text`, `choices`, `optional`; one of `computer_id`, `file_path`, `url` | It is what he saw proposed and what the tools he uses today carry. autobyteus-54's description and list of files are dropped: the agent explains in its message, and one place is enough. | Solution Designer | Decided |
| DEC-003 | One button or more? | autobyteus-54 had none | Proposal: Send, Done, Show | Exactly these. Send counts as Done when there are questions. | Solution Designer | Decided |
| DEC-004 | Does the call wait for the answer? | Restarts, long waits | Wait inside the call; return at once | Return at once: the answer can take days and must survive a restart, and he can write about something else meanwhile. In June, answers had no way back to a waiting call. | Solution Designer | Decided |
| DEC-005 | He writes in the chat while the form is open | A false mark, or lost typing | Keep it open; close and drop; close and send along | Closing is true for the mark, since the agent works again and can ask again. Sending along what he filled in is what he means in both cases, a comment on the rest or a question back. It also removes the need for a "something else" choice. | Solution Designer | Decided |
| DEC-006 | Where are the marks? | He must not have to look for it | As built in autobyteus-54, plus the row of the agent that delegated | He accepted those places then. The missing row was that ticket's open review finding (CR-001). | Solution Designer | Decided |
| DEC-007 | How do models learn to use it? | Codex and Gemini never read the tool's description | A sentence in every system prompt; the places each runtime reads tool texts from | The second: 12 of 12 on each runtime without touching a system prompt. | Solution Designer | Decided |
| DEC-008 | When not to use it? | June: annoying | | In the tool's description: find out what you can, decide small things yourself, all questions in one call, never a password or a code. Measured 0 of 9 on each runtime. | Solution Designer | Decided |

## Traceability

| REQ | UC | AC | Design Evidence |
| --- | --- | --- | --- |
| 001 | 001, 002, 008, 011 | 013, 014 | |
| 002 | 001, 002, 007, 013 | 001-003, 011, 015 | Product Team |
| 003, 004 | 001, 002, 013 | 001-004 | Product Team |
| 005 | 001-003 | 001, 002, 005 | Product Team |
| 006, 007 | 001, 003, 005 | 005, 006 | Product Team |
| 008, 009 | 003, 004, 006 | 007 | Product Team |
| 010 | 005 | 008 | Product Team |
| 011 | 006, 010 | 009 | |
| 012 | 006 | 010 | |
| 013 | 008, 009 | 012 | evidence/tool-use-measurement.md |
| 014 | 001, 007 | 001, 011 | |
| 015 | 001-006 | 004, 008 | Product Team |

## Architecture Phase Input

- Paths to map: UC-001 to UC-010 and UC-013 on each runtime family; UC-011 and UC-012 as guards.
- Constraints: one way to send a user's message; no change to a system prompt; the public repository names no private application.
- Deferred to design: the owner and file of open requests; how the client learns of them; how the forms' answers go through
  the existing send path; Antigravity's other name for the tool; the native runtime's list.
- Risks: a run list that changed since autobyteus-54; the web typecheck's memory limit (autobyteus-1018).

## Readiness Check

- Use cases with status, evidence and desired behavior: Yes
- Scope and non-goals clear: Yes
- Requirements and criteria testable and traceable: Yes
- Supported basis and rejected scenarios recorded: Yes
- Product design integrated: not yet; does not change the behavior above
- UI/UX approval recorded: not yet
- Decisions visible with reasoning: Yes
- Content ready for approval: Yes
- Approval recorded: Yes, within the direction, user informed
- Package ready for architecture design: Yes; the web part of the design waits for the UI specification
