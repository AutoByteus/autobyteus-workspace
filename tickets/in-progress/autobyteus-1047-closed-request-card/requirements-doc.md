# Requirements: a closed request looks like any tool call; an agent can ask the user to try a website

## Document Status

- Status: `Draft`: the user wants the Product Team to design the UI first (2026-12-30). The first part is designed and passed my review (its differences are taken over when he has confirmed it); the second part, REQ-005 to REQ-007, was added by him on 2026-12-31 and goes to the Product Team now
- Current solution revision ID: `SR-005`
- Package identifier: `autobyteus-1047-closed-request-card`
- Request / ticket: autobyteus-1047, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; follows autobyteus-1016
- Requested by: `/project_task_manager`, with the user's words
- Requirements owner: Solution Designer
- Date: 2026-12-30
- Approved by and reference: `N/A` while Draft (SR-001's approval no longer applies)
- Exact approved requirements baseline: `N/A`
- Behavior-defining supplements: `evidence/mock.html` (layout only; sizes and colors follow the app's cards)

## Problem And Desired Outcome

The user, 2026-12-30, on his phone:

1. "when the tool is being called it's rendered. And then I simply answered ... And then the rendered form becomes like asking some
   questions, a very small gray thing. I think it's better to be rendered as the original tool call. You know. Just like other tool called."
2. Of his own message, which begins with the agent's question in gray: "actually the question was not from me ... The question was actually
   from the agent itself."

Wanted: the call stays a tool call card, which holds what the agent asked. Under "You" is only what he answered.

3. Of a request in which I had him review four screenshots although a running website existed (2026-12-31): "Why do you ask me to review the files instead of asking me to try
   the website? ... Is it because our request your user action is not good enough?", "If the tool is not good enough, we should improve the tool", "it should be done in this ticket".

Wanted: an agent can ask him to try a website. He opens it from the form and says there whether it is good or what to change.

- **Success:** the Task's "Done when": on the phone and the computer, after Send the call is a card like the others, and opening it shows what was asked.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | He answers a request, or it closes in another way | The form becomes a tool call card with what was asked | A failed call is an ordinary failed card, as today | Changed | Small gray line with a hand (screenshots 8 to 10) | REQ-001 | Supported Normal Scenario |
| UC-002 | User | He reads the chat after an answer, now or later | He sees whose words are whose, and which answer belongs to which question | | Changed | The question in gray under "You" (screenshot 11) | REQ-002, REQ-003 | Supported Normal Scenario |
| UC-003 | User | He taps a tool call card in the phone's chat | The call's details open; Back returns to the same place in the chat | The activity is no longer kept: the details say so, as today | Changed | Every card has an arrow, and a tap does nothing he can see | REQ-004 | Supported Normal Scenario |
| UC-004 | User | He clicks a tool call card on the computer | The Activity shows the call | | Passing through | `ToolCallIndicator.vue` `goToActivity` | Same as current | Supported Normal Scenario |
| UC-005 | User | He opens a call from the phone's Activity list | Its details; Back returns to the list | | Passing through | `MobileActivity.vue` | Same as current | Supported Normal Scenario |
| UC-006 | User | He fills in and sends an open request | As in autobyteus-1016 | | Passing through | `RequestCard.vue` | Same as current | Supported Normal Scenario |
| UC-007 | User | An agent wants him to try a website and calls the tool with its address | The form names the address; he opens it, comes back, and says that it is good or what to change; the agent gets his verdict | A call without a web address is refused with a reason, and an open request stays | New | No current supported behavior: `review_files` takes only files; `other` has only Done and no address | REQ-005, REQ-006 | Supported Normal Scenario (it happened in this ticket) |
| UC-009 | User | An agent asks for an act (`other`) that needs a word on how | He reads the title and the description in the form, does it, presses Done | More than 300 characters, or a description with `answer_questions`: refused with a reason | Changed | Only `action_name`; the rest stands in the chat, often out of view | REQ-009 | Supported Normal Scenario |
| UC-008 | User | The address belongs to the computer the agent runs on (`localhost`, `127.0.0.1`), and he reads the form on his phone or another computer | He reads that it opens only there, instead of a page that fails | He can still answer or write | New | No current supported behavior | REQ-007 | Supported Normal Scenario (agents mostly start pages on `localhost`) |
| UC-010 | User | He adds `request_user_action` to an agent or a Team in its editor, or takes it out | Only those agents can ask him with a form; the others write in the chat, as before autobyteus-1016 | An application's agent never gets it | Changed | Every agent in a user chat has it, whether or not its definition lists it; one asked him for "none" by mistake | REQ-012 | Supported Normal Scenario |

Rejected scenarios: none.

## Scope Guardrail

- **Out of scope:** the open form of the three existing actions; the hands; when a request opens and closes; the details screen's own look; the other tools' summaries.
- **Non-goals:** a special details page for a request; showing his answer in the card a second time.
- **Preserved:** UC-004 to UC-006; how the agent receives the answers, apart from REQ-003; autobyteus-1016's other requirements.
- **Prerequisites:** none.
- **Review authority:** a blocking finding cites an ID of this document. New behavior is a requirement gap and comes back to the Solution Designer.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A closed request is the same tool call card as any other call: its state's icon, the tool's name, the arrow. In the card, under the name, stands what the agent asked, in full: the questions; the names of the files; or the act. Several questions are numbered. No hand and no "Asked ..." text. On the phone and the computer. | UC-001 | Must | His first point; the question is the agent's | `N/A` | User; DEC-001 |
| REQ-002 | Under "You" stands only what he gave: his answers, then his own words when he wrote a chat message. Not the question, the file request or the act. Answers of a request with several questions carry the question's number. | UC-002 | Must | His second point | `N/A` | User; DEC-002 |
| REQ-003 | Answers to several questions keep their numbers when he left some empty: as soon as one is answered, his message names each empty one as "No answer". | UC-002 | Must | Otherwise answer 2 could stand for question 3 | The words exist already | DEC-003 |
| REQ-004 | A tap on a tool call card in the phone's chat opens that call's details over the chat, for every tool. Back returns to the chat where he was reading. | UC-003 | Must | "opening it shows what was asked", on the phone too; a card with an arrow must open | The details screen exists (autobyteus-590) | Task; DEC-004 |
| REQ-005 | The action `review_files` becomes `review`, with `reference_files` (absolute paths), `links` (http or https), or both; at least one entry. The form lists files and links; a link opens as one in the chat does. He answers "Looks good" or "Ask for changes" with what to change, once for all of it. On the phone and the computer. `answer_questions` stays as it is; `other` gets only REQ-009. The old name is no longer accepted. | UC-007 | Must | He should judge the thing itself, not pictures of it | Prototype not needed: the form and the answers exist | User; DEC-007 |
| REQ-008 | The tool tells agents: when the user should judge something with a user interface that is running, ask him to try it, not to review screenshots or files of it. | UC-007 | Must | The user, 2026-12-31: people understand files poorly, "but they are able to read the UI really well" | Measured with AC-009: a case where both screenshots and an address exist gives the link | User |
| REQ-009 | `review` and `other` take an optional `description`: one or two sentences, at most 300 characters, on what to look at or how to do it. He reads it in the form, under its name, and in the opened card afterwards. `answer_questions` has none. | UC-007, UC-009 | Must | His screenshot of 2026-12-31: the explanation stood below the form, out of view; some agents write none | `N/A` | User; DEC-010 |
| REQ-006 | The finished call and his answer follow REQ-001 and REQ-002: the gray text and the opened card show the address; under "You" stands "Looks good" or what to change. `get_agent_status` and the work journal name the address. | UC-007 | Must | One behavior for all actions | `N/A` | REQ-001, REQ-002 |
| REQ-007 | The agent is told to give an address that also opens on his phone. For an address that opens only on the agent's computer, the form says so everywhere else. | UC-008 | Must | He often reads on his phone | `N/A` | DEC-008 |
| REQ-010 | The tool's text and its arguments' texts read as for a person who has never seen our app: what the call does, when to use it, what to give, what comes back. No product name and no word for our screen (form, card, chat, Done, button). `tool-text.md` has the text. Other tools' texts are FU-003. | UC-007 | Must | The user, 2026-12-31: "Why does it contain like our product brand name in it?"; "the agent is just like a person. The agent doesn't know our product" | A test: the texts have none of these words | DEC-011 |
| REQ-011 | An agent has one open request at a time, as today. When a call replaces an open one, its result says that the earlier request was not answered and can be asked again after this answer. The replaced request is the plain card. Two calls at the same moment are a normal case. | UC-001 | Must | The user, 2026-12-31: "It's normal ... sometimes you issue multiple bash" | `N/A` | DEC-012 |
| REQ-012 | `request_user_action` is an ordinary tool: an agent has it only when its own definition or its Team's lists it, on every runtime. Without it, nothing of it reaches the agent: not the tool, not the server's note about it. Unchanged: never for an application's agent, whose application may bring a tool of this name; at most one open request; requests already open at the update can still be answered. | UC-010 | Must | The user, 2026-12-31: "I want to remove the tool as a default tool for every agent ... it should be like a normal tool. When I edit, then it has it. When I don't edit, it doesn't have it." His example: an agent that needed nothing asked him for "none" by mistake | The tool list of the Agent and Team editors | User; DEC-013 |
| REQ-013 | The tool's text ties the call to the agent's task: only when the task requires the user to answer, review or do something before it can go on, and in no other case. | UC-010 | Must | The user, 2026-12-31: "only when the business says that ... the task business requires that the users to step in" | Measured with AC-009 | User |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001 | He sends answers to several questions, on the phone and on the computer | A card like the ones around it, with the numbered questions; no gray line | One question: the question without a number. Files: their names. Other: the act | Component test; browser, both |
| AC-002 | 002 | 002 | The same | Under "You" the numbered answers and no question | One question: only the answer. "Looks good", what to change, "Done": only that. With a chat message: answers, then his words | Component test; browser |
| AC-003 | 003 | 002 | Three questions, the second optional and left empty | "2. No answer"; the third answer is 3 | All empty: one "No answer", as today. A chat message with one answer filled in: the others are "No answer". A chat message with nothing filled in: only his words | Unit test; browser |
| AC-004 | 004 | 003 | On the phone he scrolls up and taps the closed request, then a card of another tool | The details with what was asked (or that call's arguments); Back: the chat at the same place | The page is reloaded on the details: Back leads to the chat | Component test; phone browser |
| AC-005 | 001, 002 | 001, 002 | The chat is reopened after a restart; an answer sent before this change | Same card and message as live. Old answers show without the questions | | Unit test |
| AC-006 | - | 004-006 | Existing tests of cards, form and Activity | Pass, changed only where they name the gray line, the gray question or a left-out empty answer | | Existing suites |
| AC-007 | 005, 006 | 007 | An agent calls `review` with a link, and with two links and a file; on the computer and on the phone | Links and file open from the form; back in the chat the form is as he left it; "Looks good" reaches the agent; the call is a normal card with the address | "Ask for changes" with his words reaches the agent. Refused with a reason: neither files nor links, not a web address, `links` with another action, `review_files` | Server test; browser, both |
| AC-010 | 009 | 007, 009 | An agent calls `review` and `other` with a description; on the computer and on the phone | It stands in the form and in the opened card | Without one the form looks as before; too long, or with `answer_questions`: refused | Server test; component test; browser |
| AC-008 | 007 | 008 | `http://localhost:3000` on the phone, and in the app on the agent's own computer | The phone's form says that it opens only on that computer; the app on the computer opens it | | Component test; browser |
| AC-009 | 005 | 007 | The live measurement of autobyteus-1016 with the changed tool text, plus cases that need a website tried, on Codex, Claude and Gemini | The new cases use `review` with `links`, also the one where screenshots exist beside the address (REQ-008); the wanted and unwanted cases stay within autobyteus-1016's limits. Wanted: the task requires the user (REQ-013). Unwanted: the agent could ask but can go on; any call there, such as one named "none", counts as a failure | | Live, with the user's sign-ins |
| AC-011 | 001 | 011 | An agent makes two requests in one turn; an agent asks again while the form is open | The earlier one is a plain card, the later one the only form; his answer closes the later one; the second call's result names the replacement | The first call's result has no such note | Server test; component test; browser |
| AC-012 | 010 | 012 | An agent whose definition lists the tool; a Team that lists it; an agent and a Team that do not; each on every runtime | The first two have it and can ask; the others have neither the tool nor the note. Ticking or unticking it in the editor changes this for new chats as for other tools | An application's agent that lists it does not get ours. A request open before the update is still answered | Server test; live on one runtime each |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Designed by the Product Team: `handoffs/product-design-request.md`; its specification is linked here when it is approved.
- Questions read as normal small text of the chat, not as a pale hint; long ones wrap, nothing is cut.
- English and Chinese; keyboard: Enter and Space open the card as today.

## Data Continuity And Acceptable Loss

- Stored messages and calls are only shown differently. No migration. An answer sent before this change with an optional question left out is numbered
  in the order of its answers, so a number can be one too low. Accepted: the feature is a day old.

## Assumptions

None.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-006 | What is the finished call? | The plain one-line tool card, as every other. The user, 2026-12-30: "it should return to the original ... like any other ones". The form is only there while he has to answer. This replaces the part of DEC-001 and REQ-001 that lists the questions inside the card; both are rewritten with the Product Team's design. | User | Decided |
| DEC-001 | Where does he read the question? Only behind a tap, or on the card? | On the card. His message no longer carries it, and "Yes, with its saved mix" means nothing without its question. A card that says only the tool's name would make him open every one. This replaces DEC-013 of autobyteus-1016. | User (a card, the question is the agent's); the text on the card: Solution Designer | Decided |
| DEC-002 | How do several answers stay understandable? | The same numbers on both sides. Repeating the questions under "You" is what he refused; repeating the answers in the card would show them twice. | Solution Designer | Decided |
| DEC-003 | A skipped question | "No answer" for it, in the words that an all-empty form already sends. Every question then has its line, the agent reads plainly what was left out, and no number has to be stored or guessed. | Solution Designer | Decided |
| DEC-004 | The phone's tap: only for this tool, or for all? | All: it is one card, and an arrow that opens only for one tool is worse than today. The details exist since autobyteus-590, so FU-003 of autobyteus-1016 ("the phone shows only a tool's name") was wrong; only the way from the chat is missing. Over the chat, so that a tap does not cost him his place. | Solution Designer | Decided |
| DEC-005 | A Product design round? | Yes, before anything is built. The user, 2026-12-30: "I think you can delegate to the product team to work on the UI first." This replaces my decision to build without one. | User | Decided |
| DEC-007 | Files and links in one action, or a new one? | One. The user, 2026-12-31: "for review I think not only we are able to review files but we should also be review links right?" The three actions differ in what he gives back (answers, a verdict, Done), and files and links both get a verdict. A list, because one request can need an address for the phone and one for the computer, or a page and a file. It replaces my proposal of a fourth action `try_website`. | User | Decided |
| DEC-010 | A description in the form? | Yes, optional, for `review` and `other`. autobyteus-1016 left everything else to the chat, to keep the form short; in use it is not where he looks. A question explains itself. 300 characters keep it to two sentences. The user, 2026-12-31: "yes let's do it". | User; limit: Solution Designer | Decided |
| DEC-009 | What happens to calls of `review_files` made before? | Nothing special. A finished one is a normal card without its gray text; its arguments are in the opened card. One that is open during the update loses its form, and he can write in the chat. The tool is a day old; a second name for ever is not worth it. | Solution Designer | Decided |
| DEC-008 | An address on `localhost` | Refusing it would block the common case that he sits at that computer. So: tell the agent, and say it on the form where it can't open. | Solution Designer | Decided |
| DEC-011 | The product's name in the tool's text | Out. An agent needs to know what the call does; who shows it changes nothing for it, and the name reads oddly to the user, who sees the same text on the Tools page. "The user is notified and sees that you are waiting" keeps the reason to call it. | User (his remark); wording: Solution Designer | Decided |
| DEC-012 | Two requests before an answer: one form or two? | One. An answer is a message to the agent, which then goes on; with two forms it would be unclear what a typed message answers. The gap was that the agent did not learn of the replacement. "Ask for both in one call" is no way out: a review and questions are different actions. The user judges it in the sample chats of `handoffs/product-design-revision-2.md`. | Solution Designer; the user sees it in the design | Decided |
| DEC-013 | Which agents have the tool? | Only those that list it, by themselves or through their Team. This replaces REQ-001 and DEC-001 of autobyteus-1016 ("every agent he can write to"). No definition is changed for him: after the update nobody has it until he ticks it, which he is told before the release. The measurement (AC-009) is then on agents that have the tool. The mistaken call "none" gets no check of its own: a list of forbidden names would catch one word. | User | Decided |

## Traceability

REQ-001: UC-001, AC-001, 005. REQ-002: UC-002, AC-002, 005. REQ-003: UC-002, AC-003. REQ-004: UC-003, AC-004. REQ-005: UC-007, AC-007, 009. REQ-006: UC-007, AC-007. REQ-007: UC-008, AC-008. REQ-008: UC-007, AC-009. REQ-009: UC-007, UC-009, AC-010.

## Readiness Check

- Content ready for approval: `No`: waits for the Product Team's design.
