# Design: autobyteus-59, the application chat's message box

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements: requirements-doc.md, SR-002
- User approval of the design: Not required
- Design status: Ready
- Investigation notes: investigation-notes.md
- Authorities read: design-principles.md, DESIGN.md, TESTING.md

## Current-State Read

`createAgentChatView` owns the panel's elements. Its `grow()` is the one place that sizes the message box; `agent-chat-styles.ts` holds all styles of the panel. The chat runs in pages of applications, which it does not control.

## Task Size And Architectural Risk

- Task size: Small. One function and one style in two files, one probe
- Architectural risk: Low. No interface, data, ownership or path changes. The change was tried in Chrome at 16 real scales and in Firefox (E7)
- Escalation: back to design if the box needs more than these two places

## Intended Change

1. `.abc-input` has its own `box-sizing: border-box` and `10px 14px` padding (done in SR-001). It also gets `height: auto`: no height is written on the element any more, so a page's own `textarea { height: … }` would otherwise win.
2. `grow()` no longer writes a height. It counts the lines and gives them to the textarea as `rows`; the browser works out the height from line height, padding and border, exactly at every scale. `max-height: 168px` in the style is the limit.

```ts
/** As many rows as the text has lines. The browser turns rows into a height without rounding; a height we measured would be rounded (E6). */
input.rows = 1;
input.style.overflowY = "hidden"; // a scrollbar would narrow the text and add lines
const { paddingTop, paddingBottom, lineHeight } = win.getComputedStyle(input);
const lines = Math.round((input.scrollHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) / parseFloat(lineHeight));
input.style.overflowY = "";
input.rows = Math.max(1, lines);
```

The sum of SR-001 goes, and with it the second 168.

## Change Scope

- In scope: the two files; a browser probe; the catalog entry
- Deliberately left alone: the other parts of the panel. `.abc-mic`, Send and the picker set their own sizes. The rest of the panel was not measured
- Follow-ups: FU-004, the box's height when only the width changes

## Use Cases And Production Paths

| UC | Path |
| --- | --- |
| UC-001 | Input, open, dictation, draft or send → `grow()` → the box's height |
| UC-002 | Unchanged |

## Task Design Health Assessment

Bug fix. Root cause: local defect, a height put together from rounded numbers, and a style that depends on the page. No refactor.

## Data Contract, Persisted Data

Not affected.

## Data-Flow Spine Inventory

DS-001 (bounded, UC-001): text changes → `grow()` in `agent-chat-view.ts` counts lines → `rows` → the browser's height. Owner: the chat view. Nothing else sizes the box.

## Ownership, Boundaries, Dependencies, Interfaces

Unchanged. The style alone owns the sizes: padding, line height and the limit of 168. `grow()` reads them and holds no number of its own.

## File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts` | Modify | `.abc-input` |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts` | Modify | `grow()` |
| `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` | Add | AC-001, AC-002 in headless Chrome |
| `autobyteus-web/package.json`, `TEST-CATALOG.md` and its sources | Modify | The probe's script and catalog entry, as TESTING.md says |

## Legacy Removal, Compatibility

Nothing to remove. No compatibility path: an application takes the fix with its next build.

## Alternatives

| Alternative | Why not |
| --- | --- |
| Add the border to the measured height (SR-001) | Rounded numbers; wrong at real scales (CRR-001) |
| 1 px more | Hides the rounding, and one line is 45 px beside 44 px buttons |
| A hidden copy of the text that gives the height | A scrollbar that appears once keeps itself: 164 of 2,304 states wrong |
| Hide the box's scrollbar | Hides the sign, and text above the limit could not be scrolled with the pointer |
| `overflow: hidden` below the limit | Text would be cut off after the panel got narrower without a new measurement |
| `field-sizing: content` | Not in every browser an application runs in |

## Design Walk

UC-001 with empty, one, several and too many lines, in both kinds of page: right in E7, at every scale. After sending, the box is empty and `grow()` runs. A change of zoom with a text in the box: the browser works out the same rows anew. A narrower page with a text: the box scrolls until the next key, nothing is out of reach (FU-004). UC-002: the row keeps its 44 px.

## Guidance For Implementation

- Reproduction to start from: MB-06 of the probe, and `evidence/SR-002-compare.mjs.txt` (way `rows2`).
- MB-06 stays and gets scales below 1 and near it, as the desktop zoom gives them (0.76, 0.83, 0.91, 1.1). Add a case for the number of lines: at 390 px a text that wraps to four lines gives a box of four lines, not five. Add a page whose style has `textarea { height: 120px }`: one line is still 44 px. I did not run this one.
- Look for the panel's own window before using the global one, as the view does elsewhere. The fake DOM of the SDK's tests has no `getComputedStyle` for this and may need one.
- API/E2E: also Safari's engine, which I could not run.
- **The probe** needs no node and no Nuxt server: bundle `agent-chat` with the devkit's esbuild, mount it with a small stand-in client in a plain page, and measure. Start Chrome with `ignoreDefaultArgs: ['--hide-scrollbars']`: headless Chrome hides scrollbars by default, and then the fault does not show as taken width. Show once that the probe fails on the unchanged source.
- The SDK's fake DOM has no layout, so its tests cannot prove this. Run them to show that nothing else changed.
- The repository is public: name no private application in code, tests or documents.
