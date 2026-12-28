# Investigation Notes: autobyteus-995

## Investigation Meta

- Package identifier: `autobyteus-995-computer-viewer-component`
- Workspace root / task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-995-computer-viewer-component`, Git, branch `codex/autobyteus-995-computer-viewer-component`
- Resolved base: `origin/personal`, `cd65def067`; finalization target `personal`
- Bootstrap result: done; no blocker
- Current solution revision ID: `SR-003`
- Authorities read: `references/requirements-engineering.md`; `references/design-principles.md`, the repository's `DESIGN.md` (2026-12-28)
- Investigation status: complete

## Initial Request And Clarifications

- Original request: the Task's text; the user: "make it as components offered from the platform … any application can use the UI component provided by the platform"; "If there's a better architecture just put it in follow-up"; 2026-12-28: "Okay, let's delegate the task for 995 immediately."
- Constraints: he approves the new look with pictures; the proposed architecture (autobyteus-986 `follow-ups.md`, FU-003) is a proposal; no release asked for.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-28 | Code | `autobyteus-application-frontend-sdk/src/{computer-screen,computer-screen-session,hosted-computer-screen,application-computer-viewer,computer-tap-layer}.ts` | `showComputerScreen` draws only the picture; `setMode`, `close`, `onEnded` (removed, not-available, too-many-screens, connection-failed), `onModeChanged`. On a phone, control opens AutoByteus's viewer through the bridge |
| 2026-12-28 | Code | `src/agent-chat/*` | The pattern for a ready-made part: `mountAgentChat`, one injected style, custom properties for colours, a class prefix, English texts |
| 2026-12-28 | Code | `applications/computer-desk/src/frontend/*` | Own Take over button, own control state, own end messages |
| 2026-12-28 | Code | Two applications in other repositories, read only | The same page in both: own Take over / Give back, own "Done" that gives back and then answers the agent, own end messages, lazy load of the screen; neither listens to `onModeChanged` |
| 2026-12-28 | Code | `autobyteus-web/components/workspace/tools/DesktopTile.vue`, `localization/messages/en/workspace.ts` 341-373 | The Computers tab's bar: state, Maximize that fills the window, Escape restores, "This computer was removed" |
| 2026-12-28 | Code | `autobyteus-web/components/applications/ApplicationIframeHost.vue` | The frame allows scripts, forms and modals, and clipboard writing; no full screen |
| 2026-12-28 | Doc | `docs/custom-application-development.md` (chat about 720-790, computers about 925-960), SDK `README.md` 16-21, `autobyteus-server-ts/docs/modules/application_communication_model.md:19`, `autobyteus-web/docs/application-bundle-iframe-contract.md:171`, `TEST-CATALOG.md:846` | The places that name the bare screen |

## Existing Use Cases And Supported Product Paths

The current behavior and its evidence per `UC-*` are in the requirements doc's Use Cases.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Prototype in Chromium and WebKit with a stand-in computer | UC-001 to UC-008 | All checks passed in both | Reproduced | REQ-001 to REQ-006 can be met in the SDK | `evidence/prototype/checks.txt` |
| Same | Take over | The picture's focus scrolled the application's page by a few pixels; `preventScroll` stops it | Reproduced | AC-002 | Same |
| Same | Fast connection | "Connecting…" flashed; shown only after 600 ms | Reproduced | AC-001 | Same |
| Bundle output | Lazy load | The screen library is a separate 408 KB file | Measured | QR-002 | Same |

- Temporary diagnostics: the prototype, outside the repository; its component and SDK additions are kept as evidence.
- Reproduction for implementation to start from: `evidence/prototype/computer-viewer.ts.txt`, `sdk-additions.patch`

## Structural And Payload Surface Inventory

- Structural surfaces: the frontend SDK's public entries (one new), the bare screen's contract (additions the component needs), Computer Desk's frontend.
- Persistence, security boundary, server, host window, deployment: no change found.

## Persisted Data And State Facts

- None affected.

## Product Design Request Context

- Request in the current input: Not stated. The look reuses the Computers tab's bar.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | REQ / AC | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `evidence/prototype/desktop.png` | Solution Designer | The look | REQ-005 / AC-009 | Ready | Approved by the user (DEC-001) |
| `evidence/prototype/computer-viewer.ts.txt`, `sdk-additions.patch`, `checks.txt` | Solution Designer | Prototype evidence | REQ-001 to REQ-006 | Evidence | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| U-001 | Unknown | The devkit's bundler and the lazy import (ASM-001) | Resolved: A-5 | Closed |
| U-002 | Unknown | Maximize under an ancestor with a CSS transform | Resolved: the browser's top layer (popover) | Closed |
| R-001 | Risk | Real computer and real phone not tried | API/E2E | Open |

## Architecture Investigation Findings

| ID | Finding | Source |
| --- | --- | --- |
| A-1 | `showComputerScreen` opens a session per stream; the mode is fixed per stream, so `setMode` reconnects | `computer-screen.ts:22-64`, `computer-screen-session.ts:92-156` |
| A-2 | The session knows when the picture has arrived (noVNC's `connect`) but tells nobody | `computer-screen-session.ts:106` |
| A-3 | A host with a viewer: `setMode("control")` and a tap open it; closing it brings the picture back in view, with `onModeChanged` | `hosted-computer-screen.ts:59-60, 74-88, 105-120` |
| A-4 | noVNC's `focus(options)` is public; its keyboard handler stops the keys it takes, Escape included, from going further | `@novnc/novnc` `core/rfb.js:499`, `core/input/keyboard.js:134-215` |
| A-5 | The devkit bundles the page with esbuild into one file, `app.js`, without code splitting: an `import()` is included in it | `autobyteus-application-devkit/src/package/frontend-builder.ts:70-84` |
| A-6 | "Computer viewer" already names, inside the SDK, the page's line to AutoByteus's viewer: `ApplicationComputerViewer`, `computerViewerOf`, `offerComputerViewer`. None is exported by a package entry; 5 source files and 2 tests use them. The bridge messages in the contracts package have the name too and are published | `src/application-computer-viewer.ts`; `git grep`, 2026-12-28 |
| A-7 | A press beside a focused picture takes the keyboard from it, and `position:fixed` depends on the application's layout (transform, z-index). Reproduced in the prototype; solved with a popover and by keeping the press from moving the focus | `evidence/prototype/checks.txt` |
| A-8 | The chat's style element is added once per page by a marker attribute | `agent-chat-styles.ts:252-261` |
| A-9 | A browser probe already covers the SDK's chat with this checkout's source, no node needed: the pattern for this viewer | `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` |
| A-10 | The SDK is published only after an AutoByteus release that contains its sources | `RELEASE.md`, "Application SDK packages (npm)", "When" |
| A-12 | noVNC removes its canvas on disconnect, so a focused picture leaves the focus on the page's body; its `background` property sets the colour around the picture | `core/rfb.js:634, 380-381`; `evidence/architecture-review/walk-checks.txt` |
| A-13 | The phone cases of autobyteus-986 drive Computer Desk's own buttons | `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs:342-344, 409, 489, 544, 562, 617, 881` |
| A-11 | Module cycles are checked for `applications/computer-desk/src` and the SDK's `src` | `scripts/module-cycles/source-index.mjs:35-37` |
