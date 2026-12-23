# Design Spec — autobyteus-930

## Solution And Approval Basis

- Current solution revision ID: SR-002; approved requirements baseline SR-001 with SR-002's clarification of AC-002 (Solution Designer within the direction, Ryan informed 2026-12-23)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md) (`I-*` below)
- Authorities read (2026-12-23): `references/design-principles.md`, `DESIGN.md`. Conflicts: none

## Current-State Read

The panel's look has one owner, the stylesheet string in `agent-chat-styles.ts`. It draws one line between messages and input area: on the input area while idle, on the work text while working (I-01, I-02).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One file, a handful of style rules.
- Architectural risk: `Low`. No contract, data, security, concurrency, deployment or ownership change; no script change.
- Escalation trigger: the look cannot be reached with style rules alone in `agent-chat-styles.ts`.

## Intended Change

In `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts`:

| Rule | Change | Why |
| --- | --- | --- |
| `.abc-workbar` | Remove `border-top` | REQ-001, DEC-001 |
| `.abc-composer` | Remove `border-top` | REQ-001 |
| `.abc-workbar:not([hidden]) + .abc-composer` | Remove `border-top: 0`; keep `padding-top: 0` | The line it switched off is gone |
| `.abc-log::after` | Add: `content: ""; position: sticky; bottom: -16px; flex: none; height: 16px; margin: -12px -16px -16px; background: linear-gradient(to top, var(--agent-chat-surface, #fff), transparent); pointer-events: none;` | REQ-002; same colour variable as the panel, and no taps are caught. It sits inside the list, so the list's scrollbar stays untouched (DI-1); its margins take back the list's gap and padding, so it adds no height |
| `.abc-log` | Add `scroll-padding-bottom: 16px` | REQ-003: the card and the list stop above the fade (I-05) |

"Latest" (`.abc-jump`) needs no change: it follows the list in the document, so it stays above the fade (REQ-003).

The fade's height, the list's bottom padding (`.abc-log`, 16 px today) and its scroll padding are one distance, and the fade's margins follow the list's gap (12 px) and padding. A short comment at the fade says so. The exact text is `evidence/implementation/IMP-04-alternative-fade.patch`.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002; the one file above.
- Deliberately left alone: `agent-chat-view.ts` (its scrolling already does the right thing once the list has scroll padding); the header's line; the SDK's version and compatibility table (set at an SDK release); `docs/custom-application-development.md` and the SDK README (neither describes the line, I-07); `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: FU-001.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Application page -> `mountAgentChat` -> `ensureAgentChatStyles` adds the stylesheet -> view draws the panel -> user sees the line | Same path, new rules | DS-001 |
| UC-003 | Passing through | Switch model -> view redraws -> `reveal` scrolls the card or list | Same; the scroll stops 16 px higher | DS-001 |
| UC-004 | Passing through | Scroll -> "Latest" shows -> tap -> `scrollToEnd` | Same | DS-001 |

DS-001 (primary): `Application page -> mountAgentChat -> panel stylesheet -> panel view -> what the user sees`. Governing owner of this change: the stylesheet. Return/event and bounded local spines: none changed.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (visual). Design issue found: `No`. Root cause classification: `No Design Issue Found`. Refactor needed now: `No`: the stylesheet is the only owner of the panel's look, and the change stays inside it.
- Structural triggers: none. No data shape, second owner, new interface or new dependency.
- Deviations: none.

## Data Contract / Persisted Data

`Not Affected`: styles only.

## Ownership, Overlap Check And Dependencies

- `AGENT_CHAT_STYLES` (`agent-chat-styles.ts`; existing, modified) decides the panel's look. It holds no state, starts nothing and publishes nothing. Used by DS-001.
- Overlap check, one pass: the separation of messages and input was decided in two rules plus an exception (I-01, I-02); after the change one rule, the fade, decides it. No other owner in the repository styles these classes (I-07), and Lead Radar does not either (I-08).
- Dependencies added or removed: none.

## Target File Mapping

| Path | Change |
| --- | --- |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts` | Modify |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | Keep |

## Removal Plan And Compatibility

- Removed: both `border-top` rules and the exception's `border-top: 0`; replaced by the fade. Dead code in the touched file: none found.
- Compatibility paths kept: `None`.

## Design Walk

Walked with the render check, current rules against these rules, in Chromium and WebKit (`evidence/design/base.log`, `proposal.log`):

- UC-001, UC-002: no line idle or working; a scrolled message fades; the last message is sharp at the end; an application's own dark background gives a matching fade.
- UC-003: the first version failed: card and list ended under the fade. `scroll-padding-bottom` was added; they now end 15–16 px above the edge.
- UC-004: "Latest" is above the fade and receives the tap at its lower edge.
- SR-002, after DI-1: SR-001 put the fade over the whole list area, so it also washed out the end of a scrollbar that takes space (Windows, Linux, a Mac with a mouse). The walk had missed it because its renders hide scrollbars. With the fade inside the list, the scrollbar is intact (`evidence/implementation/IMP-03-scrollbar.png`, right two), all 22 lines still equal `proposal.log`, and the WebKit pictures show the same fade as before (idle, working, own colour, failed card, empty chat).

## Guidance For Implementation

- Checks: `pnpm -C autobyteus-application-frontend-sdk test` (it builds the package first), then `node tickets/in-progress/autobyteus-930-chat-input-line/evidence/design/render-chat.cjs --out=<folder>` without `--proposal`. The logged values should equal `proposal.log`, apart from differences of about one pixel. Look at the pictures.
- No test that only matches the stylesheet's text for a missing border: it would prove the wording, not the look.
- Validation keeps phone pictures of the built panel, idle and working, for AC-005.
- **Delivery.** Show Ryan those pictures before merging. The Task's order rule is met: the tag `v1.5.20` exists. No SDK publication and no application release in this ticket.
