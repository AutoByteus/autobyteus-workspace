# Design: autobyteus-59, the application chat's message box

## Solution And Approval Basis

- Current solution revision ID: SR-001
- Approved requirements: requirements-doc.md, SR-001
- User approval of the design: Not required
- Design status: Ready
- Investigation notes: investigation-notes.md
- Authorities read: design-principles.md, DESIGN.md, TESTING.md

## Current-State Read

`createAgentChatView` owns the panel's elements. Its `grow()` is the one place that sizes the message box; `agent-chat-styles.ts` holds all styles of the panel. The chat runs in pages of applications, which it does not control.

## Task Size And Architectural Risk

- Task size: Small. Two source lines in two files, one probe
- Architectural risk: Low. No interface, data, ownership or path changes. The fix was tried in a real browser (E4)
- Escalation: back to design if the box needs more than these two places

## Intended Change

1. `.abc-input` gets `box-sizing: border-box`, and its padding goes from `11px 14px` to `10px 14px`.
2. `grow()` adds the border to the measured height: `scrollHeight + offsetHeight - clientHeight`, at most 168.

With its own box model the box no longer takes the page's. With the border counted the text fits. The 1 px less padding at top and bottom keeps today's 44 px (DEC-001).

## Change Scope

- In scope: the two files; a browser probe; the catalog entry
- Deliberately left alone: the other parts of the panel. `.abc-mic`, Send and the picker set their own sizes. The rest of the panel was not measured
- Follow-ups: see `follow-ups.md`

## Use Cases And Production Paths

| UC | Path |
| --- | --- |
| UC-001 | Input, open, dictation, draft or send → `grow()` → the box's height |
| UC-002 | Unchanged |

## Task Design Health Assessment

Bug fix. Root cause: local defect, a height measured without the border, and a style that depends on the page. No refactor.

## Data Contract, Persisted Data

Not affected.

## Data-Flow Spine Inventory

DS-001 (bounded, UC-001): text changes → `grow()` in `agent-chat-view.ts` → height. Owner: the chat view. Nothing else sizes the box.

## Ownership, Boundaries, Dependencies, Interfaces

Unchanged. The number 168 stands in both files today, as `max-height` and in `grow()`; with the shared box model both now mean the same height. It stays so: the style alone already limits the box.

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
| Hide the box's scrollbar | Hides the sign, and text above the limit could not be scrolled with the pointer |
| `overflow: hidden` below the limit | Text would be cut off after the panel got narrower without a new measurement |
| `field-sizing: content` | Not in every browser an application runs in |

## Design Walk

UC-001 with empty, one, several and too many lines, in both kinds of page: right in E4. After sending, the box is empty and `grow()` runs. UC-002: the row keeps its 44 px.

## Guidance For Implementation

- Reproduction to start from: `evidence/measure.mjs.txt`, unchanged source.
- **The probe** needs no node and no Nuxt server: bundle `agent-chat` with the devkit's esbuild, mount it with a small stand-in client in a plain page, and measure. Start Chrome with `ignoreDefaultArgs: ['--hide-scrollbars']`: headless Chrome hides scrollbars by default, and then the fault does not show as taken width. Show once that the probe fails on the unchanged source.
- The SDK's fake DOM has no layout, so its tests cannot prove this. Run them to show that nothing else changed.
- The repository is public: name no private application in code, tests or documents.
