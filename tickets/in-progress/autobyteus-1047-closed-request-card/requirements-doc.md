# Requirements: a closed request looks like any tool call, and "You" shows only his answer

## Document Status

- Status: `Draft`: the user wants the Product Team to design the UI first (2026-12-30). The look in REQ-001 and REQ-002 is my proposal until then
- Current solution revision ID: `SR-002`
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

Rejected scenarios: none.

## Scope Guardrail

- **Out of scope:** the open form; the hands; when a request opens and closes; the details screen's own look; the other tools' summaries.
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

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001 | He sends answers to several questions, on the phone and on the computer | A card like the ones around it, with the numbered questions; no gray line | One question: the question without a number. Files: their names. Other: the act | Component test; browser, both |
| AC-002 | 002 | 002 | The same | Under "You" the numbered answers and no question | One question: only the answer. "Looks good", what to change, "Done": only that. With a chat message: answers, then his words | Component test; browser |
| AC-003 | 003 | 002 | Three questions, the second optional and left empty | "2. No answer"; the third answer is 3 | All empty: one "No answer", as today. A chat message with one answer filled in: the others are "No answer". A chat message with nothing filled in: only his words | Unit test; browser |
| AC-004 | 004 | 003 | On the phone he scrolls up and taps the closed request, then a card of another tool | The details with what was asked (or that call's arguments); Back: the chat at the same place | The page is reloaded on the details: Back leads to the chat | Component test; phone browser |
| AC-005 | 001, 002 | 001, 002 | The chat is reopened after a restart; an answer sent before this change | Same card and message as live. Old answers show without the questions | | Unit test |
| AC-006 | - | 004-006 | Existing tests of cards, form and Activity | Pass, changed only where they name the gray line, the gray question or a left-out empty answer | | Existing suites |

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

## Traceability

REQ-001: UC-001, AC-001, 005. REQ-002: UC-002, AC-002, 005. REQ-003: UC-002, AC-003. REQ-004: UC-003, AC-004.

## Readiness Check

- Content ready for approval: `No`: waits for the Product Team's design.
