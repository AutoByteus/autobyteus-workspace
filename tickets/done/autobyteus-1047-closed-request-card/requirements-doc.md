# Requirements: a closed request looks like any tool call; an agent can ask the user to try a website

## Document Status

- Status: `Approved` (2026-12-31)
- Current solution revision ID: `SR-034` (since SR-031 only the release notes of the beta changed)
- Package identifier: `autobyteus-1047-closed-request-card`
- Request / ticket: autobyteus-1047, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; follows autobyteus-1016
- Requested by: `/project_task_manager`, with the user's words
- Requirements owner: Solution Designer
- Date: 2026-12-30
- Approved by and reference: the tool and its text: the user, 2026-12-31: "I think now this is more meaningful", "absolutely links description that's correct", "write down in the requirement ... what we decided, because the later implementation engineer can directly implement it". The UI: the user, 2026-12-31: "after you finish reviewing the UI, the logic and the cleanliness of the UI, if it's a pass from you, it's automatically a pass from me, then you don't need me anymore." My review of the Product Team's last revision (commit `d348c35e`) passed on 2026-12-31 on the phone and the computer, so it is approved
- Exact approved requirements baseline: this document at SR-031
- Behavior-defining supplements: `tool-text.md` (every word an agent reads of this tool; binding word for word); the Product Team's specification, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/closed-request-card-1047/ui-ux-spec.md`, with its `visual-references/`

## Problem And Desired Outcome

The user, 2026-12-30, on his phone:

1. "when the tool is being called it's rendered. And then I simply answered ... And then the rendered form becomes like asking some
   questions, a very small gray thing. I think it's better to be rendered as the original tool call. You know. Just like other tool called."
2. Of his own message, which begins with the agent's question in gray: "actually the question was not from me ... The question was actually
   from the agent itself."

Wanted: after his answer the call is the plain one-line card of any tool call. Under "You" is only what he answered.

3. Of a request in which I had him review four screenshots although a running website existed (2026-12-31): "Why do you ask me to review the files instead of asking me to try
   the website? ... Is it because our request your user action is not good enough?", "If the tool is not good enough, we should improve the tool", "it should be done in this ticket".

Wanted: an agent can ask him to try a website. He opens it from the form and says there whether it is good or what to change.

- **Release:** this ticket releases a beta after the merge, with `RELEASE.md` and its checks. The user, 2026-12-31: "Just in this ticket we will release a beta in this ticket"; "for a stable release we need a separate ticket." His word for the beta is given; nobody asks again. The stable version is FU-004. The release notes say that agents have the tool only when it is added to them. They also carry the text of `tickets/done/autobyteus-1049-windows-app-folder/release-notes.md` (on `personal`, merge `e569d8c41b`), because this beta is the first release with that Windows fix, which protects users' data; check before the release with `git tag --contains e569d8c41b` that no earlier one had it.
- **Success:** the Task's "Done when": on the phone and the computer, after Send the call is a card like the others, and opening it shows what was asked.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | He answers a request, or it closes in another way | The form becomes the plain tool call card; opening it shows what was asked | A failed call is an ordinary failed card, as today | Changed | Small gray line with a hand (screenshots 8 to 10) | REQ-001 | Supported Normal Scenario |
| UC-002 | User | He reads the chat after an answer, now or later | He sees whose words are whose, and which answer belongs to which question | | Changed | The question in gray under "You" (screenshot 11) | REQ-002, REQ-003 | Supported Normal Scenario |
| UC-003 | User | He taps a tool call card in the phone's chat | The call's details open; Back returns to the same place in the chat | The activity is no longer kept: the details say so, as today | Changed | Every card has an arrow, and a tap does nothing he can see | REQ-004 | Supported Normal Scenario |
| UC-004 | User | He clicks a tool call card on the computer | The Activity shows the call | | Passing through | `ToolCallIndicator.vue` `goToActivity` | Same as current | Supported Normal Scenario |
| UC-005 | User | He opens a call from the phone's Activity list | Its details; Back returns to the list | | Passing through | `MobileActivity.vue` | Same as current | Supported Normal Scenario |
| UC-006 | User | He fills in and sends an open request | As in autobyteus-1016 | | Passing through | `RequestCard.vue` | Same as current | Supported Normal Scenario |
| UC-007 | User | An agent wants him to try a website and calls the tool with its address | The form names the address; he opens it, comes back, and says that it is good or what to change; the agent gets his verdict | A call without a web address is refused with a reason, and an open request stays | New | No current supported behavior: `review_files` takes only files; `other` has only Done and no address | REQ-005, REQ-006 | Supported Normal Scenario (it happened in this ticket) |
| UC-009 | User | An agent asks for an act (`other`) that needs a word on how | He reads the title and the description in the form, does it, presses Done | More than 300 characters, or a description with `answer_questions`: refused with a reason | Changed | Only `action_name`; the rest stands in the chat, often out of view | REQ-009 | Supported Normal Scenario |
| UC-008 | User | The address belongs to the computer the agent runs on (`localhost`, `127.0.0.1`), and he reads the form on his phone or another computer | He reads that it opens only there, instead of a page that fails | He can still answer or write | New | No current supported behavior | REQ-007 | Supported Normal Scenario (agents mostly start pages on `localhost`) |
| UC-011 | User | An agent asks him a question and has a view | The answer the agent recommends is already picked or filled in: he sends it as it is, changes it, or answers freely | Only he can know the answer, such as his phone number: no recommendation | Changed | The form shows only the question and its choices (his screenshot, 2026-12-31) | REQ-014 | Supported Normal Scenario |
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
| REQ-001 | A request that is no longer open is the same one-line tool call card as any other call: its state's icon, the tool's name, a short gray text, the arrow. No hand, no "Asked ..." line, nothing listed inside the card. The gray text is the question; for several "1. ... 2. ..."; for a review the addresses without http(s)://, then the file names; for `other` the act. The opened card shows the whole request: the description, links, files, or the questions with their choices. On the phone and the computer. | UC-001 | Must | His first point: "like any other ones" | `N/A` | User; DEC-006 |
| REQ-002 | Under "You" stands only what he gave: his answers, then his own words when he wrote a chat message. Not the question, the file request or the act. Answers of a request with several questions carry the question's number. | UC-002 | Must | His second point | `N/A` | User; DEC-002 |
| REQ-003 | Answers to several questions keep their questions' numbers when he left some empty. After Send, each empty one reads "No answer". Beside a chat message of his, only the ones he filled in stand there, with their numbers. The agent learns in both cases which questions he left out. | UC-002 | Must | Otherwise answer 2 could stand for question 3 | The words exist already | DEC-003 |
| REQ-004 | A tap on a tool call card in the phone's chat opens that call's details over the chat, for every tool. Back returns to the chat where he was reading. | UC-003 | Must | "opening it shows what was asked", on the phone too; a card with an arrow must open | The details screen exists (autobyteus-590) | Task; DEC-004 |
| REQ-005 | The action `review_files` becomes `review`, with `reference_files` (absolute paths), `links` (http or https), or both; at least one entry. The form lists files and links; a link opens as one in the chat does. He answers "Looks good" or "Ask for changes" with what to change, once for all of it. On the phone and the computer. `answer_questions` stays as it is; `other` gets only REQ-009. The old name is no longer accepted. | UC-007 | Must | He should judge the thing itself, not pictures of it | Prototype not needed: the form and the answers exist | User; DEC-007 |
| REQ-008 | The tool tells agents: when the user should judge something with a user interface that is running, ask him to try it, not to review screenshots or files of it. | UC-007 | Must | The user, 2026-12-31: people understand files poorly, "but they are able to read the UI really well" | Measured with AC-009: a case where both screenshots and an address exist gives the link | User |
| REQ-009 | `review` and `other` take an optional `description`: one or two sentences, at most 300 characters, on what to look at or how to do it. He reads it in the form, under its name, and in the opened card afterwards. `answer_questions` has none. | UC-007, UC-009 | Must | His screenshot of 2026-12-31: the explanation stood below the form, out of view; some agents write none | `N/A` | User; DEC-010 |
| REQ-006 | The finished call and his answer follow REQ-001 and REQ-002: the gray text and the opened card show the address; under "You" stands "Looks good" or what to change. `get_agent_status` and the work journal name the address. | UC-007 | Must | One behavior for all actions | `N/A` | REQ-001, REQ-002 |
| REQ-007 | The agent is told to give an address that also opens on his phone. For an address that opens only on the agent's computer, the form says so everywhere else. | UC-008 | Must | He often reads on his phone | `N/A` | DEC-008 |
| REQ-010 | The tool's text and its arguments' texts read as for a person who has never seen our app: what the call does, when to use it, what to give, what comes back. No product name and no word for our screen (form, card, chat, Done, button). `tool-text.md` has every text, and the code takes them over word for word. Other tools' texts are FU-003. | UC-007 | Must | The user, 2026-12-31: "Why does it contain like our product brand name in it?"; "the agent is just like a person. The agent doesn't know our product" | A test: the texts have none of these words | DEC-011 |
| REQ-014 | Whenever an agent asks a question, it gives the answer it recommends (`recommended`). The field is optional: agents try to give it for every question, above all for a decision or a solution they have looked into, based on what they found out, sound reasoning, common sense and best practices in the field, and leave it out only when just he can know the answer. With `choices` it is one of them, word for word; that choice is marked as recommended and already picked when the form opens. Without choices the recommended answer already stands in the field, as text he can change. Agreeing takes only Send. Nothing counts as his answer before he presses Send: when he writes a chat message instead, or when a new request replaces the form, a recommendation he did not touch is neither sent nor kept as his answer. Touched means that he picked or wrote something in that question, also when he ends at the recommended answer again. The mark is in his language and stands in the opened card too. His answer is only the answer, without the mark. | UC-011 | Must | The user, 2026-12-31: "if you ask a user a certain question, it should give recommended answer ... if it has multiple choices asked the user to select, it should also give a recommended answer"; "every question, whenever it's asking a question, it should give recommended answers"; "for choices, it should pre-select for me ... for the recommended answer, it should pre-fill for me ... to save ... some work" | Measured with AC-014 | User; DEC-015 |
| REQ-011 | An agent has one open request at a time, as today. When a call replaces an open one, its result says that the earlier request was not answered and can be asked again after this answer. The replaced request is the plain card. Words he had typed in its form move to the message box and are not sent; choices and recommendations he did not touch go away. Two calls at the same moment are a normal case. | UC-001 | Must | The user, 2026-12-31: "It's normal ... sometimes you issue multiple bash" | `N/A` | DEC-012 |
| REQ-012 | `request_user_action` is an ordinary tool: an agent has it only when its own definition or its Team's lists it, on every runtime. Without it, nothing of it reaches the agent: not the tool, not the server's note about it. Unchanged: never for an application's agent, whose application may bring a tool of this name; at most one open request; requests already open at the update can still be answered. | UC-010 | Must | The user, 2026-12-31: "I want to remove the tool as a default tool for every agent ... it should be like a normal tool. When I edit, then it has it. When I don't edit, it doesn't have it." His example: an agent that needed nothing asked him for "none" by mistake | The tool list of the Agent and Team editors | User; DEC-013 |
| REQ-013 | The tool's text ties the call to the agent's task: only when the task requires the user to answer, review or do something before it can go on, and in no other case. An agent first tries hard to find and reason out an answer itself, and asks only for what it can't find or work out, also for facts such as his name or phone number. | UC-010 | Must | The user, 2026-12-31: "only when the business says that ... the task business requires that the users to step in" | Measured with AC-009 | User |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001 | He sends answers to several questions, on the phone and on the computer | A one-line card like the ones around it, with "1. ... 2. ..." in gray, cut at the end of the line; opened, all questions with their choices | One question: without a number. Review: addresses and file names. Other: the act | Component test; browser, both |
| AC-002 | 002 | 002 | The same | Under "You" the numbered answers and no question | One question: only the answer. "Looks good", what to change, "Done": only that. With a chat message: answers, then his words | Component test; browser |
| AC-003 | 003 | 002 | Three questions, the second optional and left empty | "2. No answer"; the third answer is 3 | All empty: one "No answer", as today. A chat message with answers 1 and 3 filled in: 1 and 3 above his words, and the agent's text also says that 2 has no answer. Nothing filled in: only his words | Unit test; browser |
| AC-004 | 004 | 003 | On the phone he scrolls up and taps the closed request, then a card of another tool | The details with what was asked (or that call's arguments); Back: the chat at the same place | The page is reloaded on the details: Back leads to the chat | Component test; phone browser |
| AC-005 | 001, 002 | 001, 002 | The chat is reopened after a restart; an answer sent before this change | Same card and message as live. Old answers show without the questions | | Unit test |
| AC-006 | - | 004-006 | Existing tests of cards, form and Activity | Pass, changed only where they name the gray line, the gray question or a left-out empty answer | | Existing suites |
| AC-007 | 005, 006 | 007 | An agent calls `review` with a link, and with two links and a file; on the computer and on the phone | Links and file open from the form; back in the chat the form is as he left it; "Looks good" reaches the agent; the call is a normal card with the address | "Ask for changes" with his words reaches the agent. Refused with a reason: neither files nor links, not a web address, `links` with another action, `review_files` | Server test; browser, both |
| AC-010 | 009 | 007, 009 | An agent calls `review` and `other` with a description; on the computer and on the phone | It stands in the form and in the opened card | Without one the form looks as before; too long, or with `answer_questions`: refused | Server test; component test; browser |
| AC-008 | 007 | 008 | `http://localhost:3000` on the phone, and in the app on the agent's own computer | The phone's form says that it opens only on that computer; the app on the computer opens it | | Component test; browser |
| AC-009 | 005 | 007 | The live measurement of autobyteus-1016 with the changed tool text, plus cases that need a website tried, on Codex, Claude and Gemini | The new cases use `review` with `links`, also the one where screenshots exist beside the address (REQ-008); the wanted and unwanted cases stay within autobyteus-1016's limits. Wanted: the task requires the user (REQ-013). Unwanted: the agent could ask but can go on, or the answer is where it can find it, such as in a file it has; any call there, such as one named "none", counts as a failure. A case from real use (`evidence/real-calls.md`): approval of a running page, which should be one `review` with its link | | Live, with the user's sign-ins |
| AC-011 | 011 | 001 | An agent makes two requests in one turn; an agent asks again while the form is open | The earlier one is a plain card, the later one the only form; his answer closes the later one; the second call's result names the replacement | The first call's result has no such note | Server test; component test; browser |
| AC-012 | 012 | 010 | An agent whose definition lists the tool; a Team that lists it; an agent and a Team that do not; each on every runtime | The first two have it and can ask; the others have neither the tool nor the note. Ticking or unticking it in the editor changes this for new chats as for other tools | An application's agent that lists it does not get ours. A request open before the update is still answered | Server test; live on one runtime each |
| AC-014 | 014 | 011 | An agent asks a question with choices and one without, both with `recommended`; on the computer and on the phone, in both languages | When the form opens, the recommended choice is picked and carries the mark, and the other question's field holds the recommended answer. Send alone sends both. He can pick another choice, and change or empty the field. Under "You" and for the agent stands only the answer | He writes a chat message instead of sending the form: recommendations he did not touch are not sent, and the agent learns that these questions have no answer. A replaced form: they go away, and only words he wrote himself move to the message box. Without `recommended` the question starts empty, as before. With choices, but none of them: refused. In the live check at least 9 of 10 questions carry a recommendation, apart from those only he can answer; those carry none | Server test; component test; browser; live |
| AC-013 | 010, 013 | 007, 010 | The code reviewer compares the tool's texts in the code with `tool-text.md`: description, every argument, the note, results, refusals | The same words. Only the values in `<...>` are filled in. A test reads the example calls out of the description and the tool's own check accepts each | A word that differs is a finding, also when it reads better | Comparison in the code review |

## The Tool's Input

Settled with the user, 2026-12-31. The words an agent reads are in `tool-text.md`.

| `action` | Required | Optional | He answers with |
| --- | --- | --- | --- |
| `answer_questions` | `questions`: 1 to 10, each `text` with optional `choices` (2 or more, different), `recommended` (with `choices`, one of them), `multiple` (only with `choices`), `optional` | - | His answers |
| `review` | `links` (http or https), `reference_files` (absolute paths of existing files), or both; at least one entry in all | `description` | "Looks good", or what to change |
| `other` | `action_name`, at most 60 characters | `description`, `computer_id` | Done |

`description` has at most 300 characters. An argument of another action is refused.

| Today | New |
| --- | --- |
| `review_files` | `review`; the old name is refused |
| - | `links` |
| - | `description` |
| - | `recommended`, for each question |
| Given to every agent in a user chat | Only to an agent whose definition or Team lists it |

Every other name and rule stays.

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Designed by the Product Team: `handoffs/product-design-request.md`, `product-design-revision-1.md`, `product-design-revision-2.md`; `-revision-3.md`, `-revision-4.md`; its specification is linked in Document Status.
- The plain card follows the other cards exactly; its gray text is cut at the end of the line like theirs.
- English and Chinese; keyboard: Enter and Space open the card as today.

## Data Continuity And Acceptable Loss

- Stored messages and calls are only shown differently. No migration. An answer sent before this change with an optional question left out is numbered
  in the order of its answers, so a number can be one too low. Accepted: the feature is a day old.

## Assumptions

None.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-006 | What is the finished call? | The plain one-line tool card, as every other. The user, 2026-12-30: "it should return to the original ... like any other ones". The form is only there while he has to answer. This replaces DEC-013 of autobyteus-1016 and my first idea of listing the questions inside the card. | User | Decided |
| DEC-001 | Where does he read the question? | Replaced by DEC-006 and the Product Team's design: in the gray text of the plain card, and in full in the opened card. | User | Replaced |
| DEC-002 | How do several answers stay understandable? | The same numbers on both sides. Repeating the questions under "You" is what he refused; repeating the answers in the card would show them twice. | Solution Designer | Decided |
| DEC-003 | A skipped question | "No answer" for it, in the words that an all-empty form already sends. Every question then has its line, the agent reads plainly what was left out, and no number has to be stored or guessed.  Beside a chat message, "No answer" lines would only stand in the way of his own words, so they are left out there (the Product Team's proposal). | Solution Designer | Decided |
| DEC-004 | The phone's tap: only for this tool, or for all? | All: it is one card, and an arrow that opens only for one tool is worse than today. The details exist since autobyteus-590, so FU-003 of autobyteus-1016 ("the phone shows only a tool's name") was wrong; only the way from the chat is missing. Over the chat, so that a tap does not cost him his place. | Solution Designer | Decided |
| DEC-005 | A Product design round? | Yes, before anything is built. The user, 2026-12-30: "I think you can delegate to the product team to work on the UI first." This replaces my decision to build without one. | User | Decided |
| DEC-007 | Files and links in one action, or a new one? | One. The user, 2026-12-31: "for review I think not only we are able to review files but we should also be review links right?" The three actions differ in what he gives back (answers, a verdict, Done), and files and links both get a verdict. A list, because one request can need an address for the phone and one for the computer, or a page and a file. It replaces my proposal of a fourth action `try_website`. | User | Decided |
| DEC-010 | A description in the form? | Yes, optional, for `review` and `other`. autobyteus-1016 left everything else to the chat, to keep the form short; in use it is not where he looks. A question explains itself. 300 characters keep it to two sentences. The user, 2026-12-31: "yes let's do it". | User; limit: Solution Designer | Decided |
| DEC-009 | What happens to calls of `review_files` made before? | Nothing special. A finished one is a normal card without its gray text; its arguments are in the opened card. One that is open during the update loses its form, and he can write in the chat. The tool is a day old; a second name for ever is not worth it. | Solution Designer | Decided |
| DEC-008 | An address on `localhost` | Refusing it would block the common case that he sits at that computer. So: tell the agent, and say it on the form where it can't open. | Solution Designer | Decided |
| DEC-011 | The product's name in the tool's text | Out. An agent needs to know what the call does; who shows it changes nothing for it, and the name reads oddly to the user, who sees the same text on the Tools page. "The user is notified and sees that you are waiting" keeps the reason to call it. | User (his remark); wording: Solution Designer | Decided |
| DEC-012 | Two requests before an answer: one form or two? | One. An answer is a message to the agent, which then goes on; with two forms it would be unclear what a typed message answers. The gap was that the agent did not learn of the replacement. "Ask for both in one call" is no way out: a review and questions are different actions. The user judges it in the sample chats of `handoffs/product-design-revision-2.md`. | Solution Designer; the user sees it in the design | Decided |
| DEC-013 | Which agents have the tool? | Only those that list it, by themselves or through their Team. This replaces REQ-001 and DEC-001 of autobyteus-1016 ("every agent he can write to"). No definition is changed for him: after the update nobody has it until he ticks it, which he is told before the release. The measurement (AC-009) is then on agents that have the tool. The mistaken call "none" gets no check of its own: a list of forbidden names would catch one word. | User | Decided |
| DEC-015 | How does the agent say what it recommends? | Its own field. Words such as "(recommended)" in the choice itself would come back in his answer, in the gray text and to the agent. Not required by the tool, because some answers only he can know, and an invented recommendation is worse than none. It is picked or filled in when the form opens, to save him work; the decision stays his, because only Send makes it his answer. In a question with several picks it is one choice, and he adds others himself. | User (that it is shown, picked and filled in); how: Solution Designer | Decided |
| DEC-014 | May the wording of the tool change while it is built? | No. The user settled it sentence by sentence and asked for it to be written down so that nobody changes the phrases. When the measurement (AC-009) shows a problem, the finding comes to the Solution Designer with its result; the user decides on new words. | User | Decided |

## Traceability

REQ-001: UC-001, AC-001, 005. REQ-002: UC-002, AC-002, 005. REQ-003: UC-002, AC-003. REQ-004: UC-003, AC-004. REQ-005: UC-007, AC-007, 009. REQ-006: UC-007, AC-007. REQ-007: UC-008, AC-008. REQ-008: UC-007, AC-009. REQ-009: UC-007, UC-009, AC-010. REQ-010: UC-007, AC-013. REQ-011: UC-001, AC-011. REQ-012: UC-010, AC-012. REQ-013: UC-010, AC-009, 013. REQ-014: UC-011, AC-014.

## Readiness Check

- Content ready for approval: `Yes`. Approved, see Document Status. No decision is open.
