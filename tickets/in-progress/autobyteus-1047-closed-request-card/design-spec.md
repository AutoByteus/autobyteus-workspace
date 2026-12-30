# Design spec: a closed request is a tool call card

## Solution And Approval Basis

- Current solution revision ID: `SR-002`; the requirements are Draft again
- User approval of the design: `Not required`. Design status: `Needs Revision`: waits for the Product Team's UI design. Do not build from it
- Investigation: `investigation-notes.md` (its rows are cited as N-1 to N-13)
- Authorities read: `references/design-principles.md` and the repository's `DESIGN.md` (both in this conversation for autobyteus-1016, 2026-12-29/30; the parts on
  size and risk again on 2026-12-30). Conflicts: none

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. About eight web files, one of them new at most, plus tests and two documents; no server change
- Architectural risk: `Low`. No stored shape, API or owner changes. The answer text keeps its form; it names more questions (N-12). One phone route key
  becomes valid on a second screen
- Escalation trigger: a need to change `answerMessage.ts`'s format, the server, or `AgentConversationFeed.vue`

## Change Scope (Mandatory)

- In scope: UC-001 to UC-003. The closed state in `UserRequestSegment`, the card's presentation, the answers in `UserMessage`, `filledIn`, the phone's details entry
- Derived consumers: `ToolCardPresentation` -> its witness values (N-11) must include the new field. The answer text -> `readAnswers`, run title (unchanged)
- Deliberately left alone: `RequestCard.vue`, `answerMessage.ts`, `MobileActivityDetail.vue`, the desktop's Activity, `toolDisplaySummary.ts`
- Follow-ups: FU-001

## Use Cases And Production Paths (Mandatory)

| UC | Current | Target |
| --- | --- | --- |
| UC-001 | `ToolCallSegment` -> `UserRequestSegment` -> gray line | -> `UserRequestSegment` (not open) -> `ToolCallIndicator` with the presentation, whose `asked` holds what was asked |
| UC-002 | `UserMessage` -> `presentSentUserMessage` -> question and answer | Same, shows the answers, numbered when there are several; `filledIn` names every question |
| UC-003 | `ToolCallIndicator` -> right-side tab, which the phone lacks | -> `useMobileNavigation.openActivityItem` -> `screen=run&activityItem=<id>` -> `MobileRunTargetView` shows `MobileActivityDetail` over the chat |
| UC-004 to 006 | Unchanged | Unchanged |

## Design Decisions

- **D-1 One card.** `toolCardPresentation.ts` gets `asked: readonly string[] | null`, built from `askedUserActionOf(segment)`: question texts, file names (the last part of
  the path), or `[action_name]`. Null for every other call, a failed or a running one. The witness values include it. `ToolCallIndicator` shows `asked` inside its box,
  below the head, parted by a thin line, so the whole card is one tap target; numbered when it has more than one entry and they are questions.
  File names carry no number. Whether that is a few lines in `ToolCallIndicator` or a small component beside it is the implementer's choice.
- **D-2 The closed line goes.** `UserRequestSegment` shows `RequestCard` while open and `ToolCallIndicator` otherwise. It takes the presentation from `ToolCallSegment`,
  which builds it already. Its `openActivity`, `closedLine` and what only they need go.
- **D-3 Only his answers.** `UserMessage` shows `part.answer`; with more than one part each has its number (its place in the message). The question stays in the
  data that `readAnswers` returns, not on the screen. The numbers are real list semantics or read by a screen reader as well.
- **D-4 Every question named.** `filledIn` for `answer_questions`: no answer at all gives `[]` as today (both callers rely on it: the form's own "No answer", and a chat
  message that goes alone); otherwise one part per question, `userRequest.noAnswer` for an empty one.
- **D-5 Details over the chat.** In `useMobileNavigation`, `activityItem` is valid on `run` and `activity`. `openActivityItem` pushes it on the screen he is on (`activity`
  stays `activity`, else `run`); `back()` without an entry below goes to that same screen. `MobileRunTargetView` shows `MobileActivityDetail` for it, over the mounted chat,
  as `MobileActivity` does. `ToolCallIndicator` on the phone calls it with the invocation ID (N-7) instead of setting the tab. It works for a run on another node too:
  both sides use the run ID of the open target.

## Interfaces And Ownership

- `toolCardPresentation.ts` stays the one owner of what a card shows; `requestAnswers.ts` of what a message carries; `useMobileNavigation` the only writer of the route.
- No new owner, no new dependency direction: `toolCardPresentation.ts` imports `askedUserActionOf` (`utils` to `utils`; check that no cycle arises).

## Task Design Health Assessment (Mandatory)

- Posture: Behavior Change. Design issue found: a card with two looks for one thing, and a phone tap without a target. Root cause: `Local Implementation Defect`
  (N-3) and a refused design decision. Refactor needed: No; the change removes the second look.
- Structural triggers: duplicated presentation of a tool call (gray line beside the card): resolved by D-2. None other.

## Data Contract / Persisted Data

`Not Affected`: same stored calls and messages, same text form. Old messages are read by the same reader.

## Removal / Decommission Plan (Mandatory)

- The closed line in `UserRequestSegment.vue` with `data-testid="user-request-closed"`; `askedLine` in `requestAnswers.ts`; the five `userRequest.asked.*` texts in
  `en` and `zh-CN`; the gray question in `UserMessage.vue`. No old path stays.

## File Mapping

| Path (`autobyteus-web/`) | Change |
| --- | --- |
| `utils/toolCardPresentation.ts` | `asked` and its witness value |
| `components/conversation/ToolCallIndicator.vue` | Shows `asked`; phone tap opens the details |
| `components/conversation/segments/ToolCallSegment.vue`, `userAction/UserRequestSegment.vue` | Closed state is the card |
| `components/conversation/UserMessage.vue` | Answers only, numbered |
| `utils/userActionRequests/requestAnswers.ts` | `filledIn` names all; `askedLine` removed |
| `composables/mobile/useMobileNavigation.ts` | D-5 |
| `components/mobile/runScreen/MobileRunTargetView.vue` | D-5 |
| `localization/messages/{en,zh-CN}/userActionRequest.ts` | `userRequest.asked.*` removed |
| `docs/agent_execution_architecture.md` ("Requests in chat", line 2562), `docs/remote_access.md` (line 31) | Say the new behavior |

## Tests

Follow `TESTING.md`; extend the files that exist, one place per behavior.

- Unit and component: `toolCardPresentation.spec.ts` (`asked` for the three actions, null for a failed call, witness), `ToolCallIndicator.spec.ts` (asked lines; phone tap opens the
  details and not the tab), `user-action-requests/card.spec.ts` (after closing: the card with the questions), `requests.spec.ts` (`filledIn` with a skipped question, with none), `UserMessage.spec.ts`
  (one answer, several, with own words; no question text), `MobileActivityDetail.spec.ts` or `MobileRunScreen.spec.ts` (details over the chat, which stays mounted; Back; reload then Back).
- Phone probe `tests/e2e/user-action-requests/mobile-request-cases.mjs`: the `P` check of `received` and the uses of `closed` change to the card; MSP-1016-1 expects `> Note?\nNo answer`
  and MSP-1016-3 `> Where?\nNo answer` in the sent text. One case taps the closed request, sees the questions in the details, goes Back and finds the chat at the same place;
  and one other tool's card. AC-001, AC-002 on the desktop page the probe already opens.
- No real model is needed: nothing an agent is told changes.
- **Screenshots for the user** in the handoff: phone and computer, one question and several, with the cards of other tools around them.

## Examples

Several questions, the second skipped:

```text
[ok] request_user_action                >
     1. Which day?
     2. Note?
     3. Where?

You
1. Monday
2. No answer
3. Courtyard
```

## Design Walk

- UC-001: `openRequestId` changes -> `open` false -> the card in the same place with the questions. Reopened chat: same segment, same card. Another device: its own segment.
- UC-002: his message has as many parts as the request has questions, or one; so the numbers match (except old messages, see the requirements).
- UC-003: tap -> entry over the run -> details from the activity store -> Back removes the entry, the chat was never unmounted. On the iPad the details fill the pane as the Activity's do.
- Approve/Deny cards are not tappable, as today. The "Open" button on `create_computer` keeps its own action.

## Guidance For Implementation

Keep the card's look exactly that of the others; only `asked` is new. Questions use the chat's normal small text (`text-sm`, gray 700), not the pale gray he refused.
