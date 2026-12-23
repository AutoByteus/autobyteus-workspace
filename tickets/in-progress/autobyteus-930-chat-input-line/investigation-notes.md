# Investigation Notes — autobyteus-930

## Investigation Meta

- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-930-chat-input-line`, `codex/autobyteus-930-chat-input-line`
- Base: `origin/personal` at `d8efb41f671c4c3f1f237a1532dd49ec3049cde0`. Finalization target: `origin/personal`
- Current solution revision: SR-002. Status: complete
- Authorities read (2026-12-23): the solution-designer skill with `requirements-engineering.md`, `design-principles.md`, `reality-check.md`, `ticket-scope.md`, `handoff.md`; `DESIGN.md`; the sections of `RELEASE.md` and `TESTING.md` on the application SDK, at the base commit

## Initial Request

Ryan's words are in the Task and in `requirements-doc.md`. His screenshot is not attached to the Task; the state he saw (idle or working) is unknown. Both states have the line.

## Findings

Paths are in `autobyteus-application-frontend-sdk/src/agent-chat/`.

| ID | Source | Finding | Established |
| --- | --- | --- | --- |
| I-01 | `agent-chat-styles.ts:93` | `.abc-composer` (input area) has `border-top: 1px` | Read |
| I-02 | `agent-chat-styles.ts:90`, `:94` | `.abc-workbar` (work text) has the same line; `:94` drops the input's line and top padding while the work text shows. So there is always exactly one line | Read, rendered |
| I-03 | `agent-chat-view.ts:139`, `:185` | Panel order: header, `.abc-log-wrap` (the scrolling `.abc-log` and the "Latest" button), work text, input area. The input area is beside the messages, not over them, so messages are cut at its upper edge | Read |
| I-04 | `agent-chat-styles.ts:41` | `.abc-log` keeps 16 px empty at its end. A 16 px fade there covers no text at the end of the conversation | Read, rendered |
| I-05 | `agent-chat-view.ts`, `reveal` | An opened picker scrolls its card with `scrollIntoView({ block: "end" })`, an opened list with `"nearest"`. Both end 0 px above the edge, so a fade alone covers their last 16 px. With `scroll-padding-bottom: 16px` on `.abc-log` they end about 16 px above it | Measured, Chromium and WebKit |
| I-06 | `agent-chat-styles.ts` `.abc-jump`, `.abc-layer-wrap` | "Latest" has no z-index, so an overlay after it would cover its lower edge. The header's picker layer has z-index 3 | Read |
| I-07 | `git grep abc-composer / abc-workbar / abc-log-wrap` over the base | Used only in the styles and the view. No test or document mentions the line | Search |
| I-08 | Lead Radar `src/frontend/styles.css:123-126` | It sets `--agent-chat-surface` and the other colours and has no rule for the panel's own classes | Read |
| I-09 | `RELEASE.md`, Application SDK packages | An SDK change reaches applications only through a published SDK, and that needs an AutoByteus release that contains the change | Read |
| I-10 | Render without the page's `box-sizing` reset | The input box is 90 px tall instead of 45 px. Lead Radar and the starter have the reset, so they are not affected. Older than this ticket: FU-001 | Measured |
| I-11 | Implementation IMP-03 (DI-1), picture seen | A fade over `.abc-log-wrap` also covers the list's scrollbar where scrollbars take space. A fade inside `.abc-log` does not | Reproduced in Chromium with a styled 15 px bar; not run on real Windows |
| I-12 | Render script on a scratch copy with the IMP-04 patch | All 22 lines equal `proposal.log`; the WebKit pictures show the same fade | Measured, seen |

## Render check

`evidence/design/render-chat.cjs` renders the SDK's real panel with made-up messages: no node, no network, no user data. Eleven cases in Chromium and WebKit.

- `base.log`: the current panel. `proposal.log`: with the design's rules on top. No page errors in either.
- The first try compared removing the lines alone with removing them plus the fade; the plain version cut a message bubble hard above the input.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related IDs | Status |
| --- | --- | --- | --- | --- |
| `evidence/design/before-after-phone.png` | Solution Designer | The approved look | AC-001, AC-002 | Current |
| `evidence/design/chat-page.ts`, `render-chat.cjs` | Solution Designer | Rerunnable render, a starting point for validation | AC-001…AC-004 | Current |
| `evidence/design/base.log`, `proposal.log` | Solution Designer | Measurements | AC-001, AC-003, AC-004 | Current |

## Structural And Payload Surface Inventory

One stylesheet string. No API, contract, stored data, security, concurrency or deployment change.
