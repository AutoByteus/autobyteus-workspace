# Requirements — autobyteus-930: no line above the message input in the application chat panel

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-002
- Package identifier: autobyteus-930-chat-input-line
- Request / ticket: Project Task autobyteus-930
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), carrying Ryan's words of 2026-12-23
- Requirements owner: Solution Designer
- Approved by and reference: Solution Designer within the direction (Ryan informed in the Solution Designer's conversation, 2026-12-23, with the before/after picture). Ryan: "If you think we don't need that border, then we can remove that border."
- Exact approved baseline: SR-001, with SR-002's clarification of AC-002 (the scrollbar keeps its present look; intended behavior unchanged)
- Behavior-defining supplements: [before-after-phone.png](evidence/design/before-after-phone.png)

## Problem And Desired Outcome

- Problem: in an application's chat, a line separates the messages from the input area. The input box has its own outline, so the line adds nothing and looks unclean (Ryan, on his phone, the Lead Finder chat).
- Desired outcome: no line above the input area, and messages that scroll behind it still end cleanly.
- Success: the "After" pictures, in the built panel, at phone size.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Reads a chat in an application while the agent is idle (phone or desktop) | Opens the chat, reads, scrolls -> messages end cleanly at the input area | None | Changed | A 1 px line above the input area (`agent-chat-styles.ts:93`) | No line; text scrolled partly out of view fades out softly | Supported Normal Scenario; Ryan's screenshot |
| UC-002 | User | Follows the chat while the agent works | A line of text says what the agent does, above the input -> as UC-001 | None | Changed | The same line stands above the work text instead (`:90`, `:94`) | No line here either | Supported Normal Scenario; rendered |
| UC-003 | User | A turn failed; he opens Switch model on the card, then the model list | The panel scrolls the card, then the list, into view -> he sees and uses both completely | As today | Passing through | They end exactly at the input area's edge (rendered: 0 px) | Same as current: fully visible, nothing faded | Supported Normal Scenario; autobyteus-844 |
| UC-004 | User | Has scrolled up and taps "Latest" | The chat goes to the newest message | None | Passing through | The button floats over the messages, 10 px above the edge | Same as current: sharp and tappable | Supported Normal Scenario; autobyteus-789 |

### Rejected Or Unclear Scenarios

None.

## Scope Guardrail (Mandatory)

### In Scope

UC-001 and UC-002, in the ready-made chat panel of the application frontend SDK, for every application and at every width.

### Out Of Scope

- Publishing the SDK or releasing an application (Lead Radar shows the change only when it is rebuilt with a published SDK that contains it). Both need Ryan's word.
- The line under the panel's header, the phone's reduced bar, colours, sizes and wording of the panel.
- The main product's own chats.
- The project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`).

### Non-Goals

None.

### Preserved Behavior Boundary

UC-003, UC-004. An application's own `--agent-chat-*` colours keep working.

### Prerequisites

None. One order rule from the Task: do not merge into `personal` before stable `v1.5.20` is tagged (autobyteus-928). Met: the tag is on `origin` since 2026-12-23.

### Review Authority

- Every blocking finding cites a requirement, acceptance criterion or use case above. New behavior is a `Requirement Gap`; adjacent concerns are follow-ups.

## Requirements

| ID | Requirement | Use Cases | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | No line separates the messages from the input area, whether the agent is idle or working. | UC-001, UC-002 | Must | The input box has its own outline | Rendered | Ryan; DEC-001 |
| REQ-002 | Messages scrolled partly behind the input area fade out over a short distance in the panel's own background colour. At the end of the conversation nothing is faded. | UC-001, UC-002 | Must | Without the line, text would be cut hard at an invisible edge | Rendered, two engines | Task ("still look clean"); DEC-002 |
| REQ-003 | What the panel scrolls into view, and the "Latest" button, stay fully visible and usable. | UC-003, UC-004 | Must | The fade must not cover controls | Rendered, two engines | DEC-002 |
| REQ-004 | Ryan sees the built result at phone size before the ticket finishes. | UC-001, UC-002 | Must | Task | N/A | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Observable Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, UC-002 | Phone (390×844) and desktop (1280×720), agent idle and working | No line above the input area or above the work text | — | The real panel rendered from this checkout, Chromium and WebKit; look at the pictures |
| AC-002 | REQ-002 | UC-001, UC-002 | Scrolled up, so a message is partly behind the input area | The text fades out; no hard cut. At the end, the last message is fully sharp. The list's scrollbar is never faded | With an application's own background colour the fade uses that colour | Same render, with one own-colour case; the scrollbar with a visible 15 px bar (`evidence/implementation/IMP-03-scrollbar.cjs`) |
| AC-003 | REQ-003 | UC-003 | Failed turn, Switch model, then the open model list | The whole card, then the whole list, stand above the fade | — | Same render; both leave about 16 px below them |
| AC-004 | REQ-003 | UC-004 | Scrolled up | "Latest" is sharp and a tap goes to the newest message | — | Same render, with a tap |
| AC-005 | REQ-004 | UC-001, UC-002 | Before the merge | Ryan has been shown phone-size pictures of the built result, idle and working | He asks for a change: back to the Solution Designer | The message that showed them |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. Reference: [before-after-phone.png](evidence/design/before-after-phone.png). The message texts and names in it are made up.
- This replaces one line of the earlier approved panel design (autobyteus-789: "Composer: … top border, which disappears under the work line").

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Also remove the line above the work text? | Yes. It is the same line one row higher. Removing only the input's line would make a line appear each time the agent starts and disappear when it stops. | Solution Designer | Decided |
| DEC-002 | Spacing or a soft fade? | A soft fade, 16 px, the height of the empty space the message list already keeps at its end. Without it, text is cut hard at an edge nobody sees (compared as rendered pictures). | Solution Designer | Decided |
| DEC-003 | Only on the phone, or everywhere? | Everywhere. It is one panel, and the reason holds at every width. | Solution Designer | Decided |

## Readiness Check

- Use cases, scope, criteria, evidence and decisions complete: `Yes`. Approval recorded: `Yes`. Ready for design: `Yes`. Remaining blocker: none.
