# Design Spec: a ready-made computer viewer for applications

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (after ARCH-REV-001)
- Approved requirements baseline: `SR-001`, approved by the user on 2026-12-28 (requirements-doc.md, Document Status)
- Behavior-defining supplement: `evidence/prototype/desktop.png`, approved with it (DEC-001)
- User approval of the design: `Not required` (the look and the release needed him; both are answered)
- Design status: `Ready`
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md) (evidence IDs `A-*`)
- Authorities read, 2026-12-28: `references/design-principles.md`; `references/design-examples.md` Example 12 and Cases 8 and 9; the repository's `DESIGN.md`
- Conflicts between project and general principles: none found

## Current-State Read

`showComputerScreen` (SDK entry `computer-screen`) shows one computer's picture and reports mode changes and ends. The application draws everything else and copies the mode into its own state (Computer Desk: `app.ts:18-23, 82-103, 216-222`). On a phone the same call opens AutoByteus's viewer through a bridge (A-3). The chat entry shows how the SDK ships a ready-made part: a mount function, one style element, colours from custom properties (A-8).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: one new part of about 200 lines in the frontend SDK, small additions to two of its files, a rename, Computer Desk's page, documents and one browser probe. One package and its sample.
- Architectural risk: `High`
- Risk rationale: it adds a public contract to a published npm package (`mountComputerViewer`), which applications outside this repository will build on. No persistence, server, security or host change.
- Escalation trigger: a need to change the bridge messages, the host, the node's stream or `showComputerScreen`'s published behavior.

## Architecture Investigation Evidence

`A-1` to `A-11` in the investigation notes, and `evidence/prototype/` (49 checks, passed in Chromium and in WebKit).

## Intended Change

A new SDK entry, `@autobyteus/application-frontend-sdk/computer-viewer`, with `mountComputerViewer({ client, element, computerId })`. It is a layer over the same screen that `showComputerScreen` gives, and it alone holds the mode. Computer Desk uses it.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-008. Areas: the frontend SDK, `applications/computer-desk`, documents, one browser probe.
- Derived consumers: `N/A`, no stored or shared structure changes.
- Deliberately left alone: the Computers tab and AutoByteus's phone viewer (their look is theirs); the bridge messages; the devkit's bundler (one file works, A-5); applications in other repositories.
- Follow-ups: FU-001.

## Terminology

- **Computer viewer:** the SDK's ready-made part for an application's page: one computer's screen with its controls (the state, Take over / Give back, Maximize).
- **Desktop viewer:** AutoByteus's own viewer on the phone, as in the glossary (`MobileDesktopViewer`). The computer viewer opens it there. The SDK's code calls it the **host's viewer**, because a page knows only its host.
- **Screen:** the bare picture (`showComputerScreen`), as in the glossary.

The glossary gets the first entry. Inside the SDK, the names of the page's line to the host's viewer say "host", so that "computer viewer" has one meaning there (A-6).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | app page → `showComputerScreen` → node's desktop stream → picture; the app draws the rest | app page → `mountComputerViewer` → screen → stream → picture and state | DS-001 |
| UC-002 | Changed | app's button → app's mode → `setMode` → reconnect | viewer's button → screen `setMode` → reconnect → mode reported → viewer | DS-002, DS-004 |
| UC-003 | New | none | viewer's button → viewer → top layer | DS-003 |
| UC-004 | Changed | app's button → `setMode("control")` → host's viewer → closed → `onModeChanged` → app, if it listens | the same, reported to the viewer | DS-002, DS-004 |
| UC-005 | Changed | tap on the picture → host's viewer in view | the same, and Maximize does it too | DS-003 |
| UC-006 | Changed | stream ends → `onEnded` → app's text | `onEnded` → viewer's text, Try again → DS-001 | DS-005 |
| UC-007 | Changed | app → `setMode("view")` and its own state | app → `giveBack()` | DS-002, DS-004 |
| UC-008 | Changed | app → `close()` | app → `dispose()` | DS-006 |
| UC-009 | Passing through | app → `showComputerScreen` → screen | the same; the function's body is in a file of its own | DS-007 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | IDs | Relationship | Approval |
| --- | --- | --- | --- | --- |
| `evidence/prototype/desktop.png` | The look | REQ-005 / AC-009 | Normative for the viewer; the page around it is illustrative | User |
| `evidence/prototype/computer-viewer.ts.txt`, `sdk-additions.patch` | Working prototype | REQ-001 to REQ-006 | Starting point; this spec's names and types win | N/A |
| `evidence/prototype/checks.txt` | What was checked | same | Evidence | N/A |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`: the mode is the platform's fact, and each application keeps a copy.
- Structural triggers:
  - Data contract: a public API between separately released packages. See Data Contract.
  - Ownership overlap: the mode, texts and buttons per application. One owner: the viewer.
  - Vocabulary drift: "computer viewer" would mean two things in the SDK (A-6). Response: the internal rename.
  - Empty indirection: `showComputerScreen` becomes a one-line function over `openComputerScreen`. It passes: it is the published boundary, and it keeps three internal methods out of the published type.
  - Several forms, all traced (DS-002, DS-003): a page with no host line (standalone), with a host line but no viewer (the desktop), and with one (the phone).
- Deliberate deviations: `None`
- Root cause classification: `Boundary Or Ownership Issue`
- Refactor needed now: `Yes`, small: the rename, and `showComputerScreen`'s body in its own file.
- Evidence: A-1 to A-3, A-6.
- Design response: Intended Change.
- Intentional deferrals: FU-001. Until then those applications work as today.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; for builders, `docs/custom-application-development.md`, "Computers".
- Shown to the user: not needed; it holds no decision of his.

Published, entry `./computer-viewer`:

```ts
export type ComputerViewerOptions<D extends ApplicationBackendCalls = ApplicationBackendCalls> = {
  client: ApplicationClient<D>;
  element: HTMLElement;
  computerId: string;
};
export type ComputerViewerHandle = {
  /**
   * Gives the computer back when the user took it over with the viewer; otherwise nothing happens. On a phone, control
   * the user takes inside AutoByteus's own viewer ends when the user leaves it.
   */
  giveBack(): void;
  /** Takes the viewer out of the page and closes its connection. */
  dispose(): void;
};
export function mountComputerViewer<D extends ApplicationBackendCalls>(options: ComputerViewerOptions<D>): ComputerViewerHandle;
```

| Contract | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Options | application → SDK | `client` | The client from startup | application | `openComputerScreen` (stream address, host's viewer) |
| Options | same | `element` | Where the viewer goes; appended to it | application | viewer |
| Options | same | `computerId` | A `ready` computer from `computers.list()` | application | `openComputerScreen` |
| Handle | SDK → application | `giveBack` | UC-007 | SDK | applications whose own button ends the turn |
| Handle | same | `dispose` | UC-008 | SDK | every application; another computer is `dispose()` and a new mount |
| Custom properties | application's CSS → SDK | `--computer-viewer-accent`, `-surface`, `-subtle`, `-border`, `-text`, `-muted`, `-radius` | The application's colours and corner radius; defaults #2563eb, #fff, #f1f5f9, #e2e8f0, #0f172a, #64748b, 10px. The soft button is the accent at 10% | application | `computer-viewer-styles.ts` |

Internal, between the screen and the viewer; not exported by any entry:

```ts
/** The picture in the page, with what the SDK's own viewer also needs of it; not part of `showComputerScreen`'s contract. */
export type InlineComputerScreen = ComputerScreen & {
  /** `true` when the picture has arrived, `false` when a new stream is being opened. Returns the unsubscribe. */
  onPicture(listener: (arrived: boolean) => void): () => void;
  /** Gives the picture the keyboard, without scrolling the page. */
  focus(): void;
};

export type ComputerScreenForViewer = InlineComputerScreen & {
  /** Opens the host's viewer in view; `false` when the host has none. */
  openHostViewer(): boolean;
};

// open-computer-screen.ts
openComputerScreen(client, element, computerId, options: { mode: ApplicationComputerScreenMode; background?: string }): ComputerScreenForViewer
```

- `background`: the colour around the picture, given to noVNC's public `background` property (`core/rfb.js:380-381`) for every stream. The viewer passes `transparent`, so its own surface shows. `showComputerScreen` passes none, and its picture keeps noVNC's dark one (UC-009).
- `createComputerScreenSession` returns an `InlineComputerScreen`; the hosted screen returns a `ComputerScreenForViewer`; without a host line `openComputerScreen` returns the session with `openHostViewer: () => false`.

- Invariants: the mode is `view` or `control`, held by the screen and reported by `onModeChanged`. The viewer's copy belongs to one screen: it is `view` with each screen the viewer opens (at mount and at Try again) and is then written only by that screen's report. An ended screen reports no mode, so the next one starts from `view` again. One stream per viewer at a time.
- No `title`, `onModeChanged`, `onEnded` or start mode: no use case reads them (DEC-004, DEC-006).

### Data Contract Validation

| UC ID | Flow Step | Served? |
| --- | --- | --- |
| UC-001, UC-006 | mount; ended; Try again | Yes: options, `onPicture`, `onEnded` |
| UC-002 | Take over, type, Give back | Yes: `setMode`, `onModeChanged`, `focus` |
| UC-003, UC-005 | Maximize, with and without a host's viewer | Yes: `openHostViewer` decides which |
| UC-004 | the host's viewer closes | Yes: `onModeChanged("view")` |
| UC-007 | the application's Done, with control | Yes: `giveBack` → `setMode("view")` |
| UC-007 | `giveBack()` while the user only watches, also in the host's viewer | Yes: the viewer asks the screen only when the last reported mode is `control` |
| UC-008 | leaving | Yes: `dispose` |

- Checks run: the prototype, `evidence/prototype/checks.txt`.
- Contract changes the validation caused: `focus` must not scroll the page; a separate "soft accent" property was dropped (computed from the accent). After the review: the condition of `giveBack`, and `background`.

## Persisted Data / State Transition Decision

`Not Affected`: nothing is stored.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-006 | - | the application mounts the viewer | the picture is shown | `ComputerViewer` | The main path |
| DS-002 | Primary | UC-002, UC-004, UC-007 | - | Take over / Give back / `giveBack()` | the other mode is on | the screen | The mode has one owner |
| DS-003 | Primary | UC-003, UC-005 | - | Maximize / Restore / Escape | enlarged, or back | `ComputerViewer` | Page or host's viewer |
| DS-004 | Return-Event | UC-002, UC-004, UC-007 | DS-002 at the screen | `onModeChanged`, `onPicture` | state, button and focus | the screen | The viewer never guesses |
| DS-005 | Return-Event | UC-006 | DS-001 at the screen | `onEnded` | text and Try again | the screen | Ends |
| DS-006 | Primary | UC-008 | - | `dispose()` | nothing left | `ComputerViewer` | Cleanup |
| DS-007 | Primary | UC-009 | - | `showComputerScreen` | the picture | the screen | Must stay |

**Area:** `src/computer-viewer/*`, `src/open-computer-screen.ts`, `src/computer-screen.ts`, `src/computer-screen-session.ts`, `src/hosted-computer-screen.ts`, `src/computer-tap-layer.ts`, `src/host-computer-viewer.ts` and its four startup users, `src/page-style.ts`, `src/agent-chat/agent-chat-styles.ts`, Computer Desk's page.

## Primary Execution Spine(s)

- DS-001: `Application page → mountComputerViewer (computer-viewer.ts) → openComputerScreen (open-computer-screen.ts) → session or hosted screen → node's desktop stream → picture`
- DS-002: `Take over → viewer → screen.setMode("control") → [no host's viewer] session reconnects → picture | [host's viewer] bridge → AutoByteus's viewer`
- DS-003: `Maximize → viewer → screen.openHostViewer() → [true] AutoByteus's viewer in view | [false] the viewer's frame in the browser's top layer`
- DS-006: `Application → dispose → screen.close → elements removed`
- DS-007: `Application page → showComputerScreen → openComputerScreen → as DS-001`

## Return Or Event Spine(s)

- DS-004, at the screen on DS-002: `screen → onModeChanged(mode) → viewer draws`; `screen → onPicture(true) → viewer hides "Connecting…"; in control: screen.focus()`
- DS-005, at the screen on DS-001: `stream closes → screen → onEnded(reason) → viewer leaves Maximize and shows the text`

## Bounded Local / Internal Spines

The viewer's states, at `ComputerViewer` on DS-001 to DS-005:

| State | Shows | Leaves by |
| --- | --- | --- |
| connecting | bar; Take over disabled until the screen's code is loaded; "Connecting…" after 600 ms | `onPicture(true)`, `onEnded` |
| shown, view | "View only", Take over, Maximize | Take over, Maximize, `onEnded` |
| shown, control | "You have control" in bold, Give back, Maximize, accent frame | Give back, `giveBack()`, `onEnded` |
| ended | no bar; a light panel with the text; Try again except for `removed` | Try again → connecting, with a new screen in `view` |

Maximized is a second, separate fact (`isLarge`), possible in every state but `ended`.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Owner | Off-Spine Concerns |
| --- | --- | --- | --- |
| DS-001 | The mount adds the style once, puts its elements into `element` and loads `open-computer-screen.js` with `import()`. It opens the screen in view. A failed load counts as `connection-failed`. A viewer disposed meanwhile opens nothing | `ComputerViewer` | page style |
| DS-002, DS-004 | The button and `giveBack()` only ask the screen, and `giveBack()` only when the last reported mode is `control` (AC-003): the screen's `setMode("view")` would also close a host's viewer the user only watches (`hosted-computer-screen.ts:106-109`). State, button and frame change when the screen reports the mode, so a give-back in AutoByteus's viewer needs no extra code. In control the viewer gives the picture the keyboard when it has arrived | the screen | noVNC's focus |
| DS-003 | With a host's viewer, Maximize opens that one. Otherwise the frame becomes a manual popover, which the browser draws over everything in the application's page. The holder keeps its height meanwhile, so the page's scroll position stays | `ComputerViewer` | keys and presses, below |
| DS-005 | An end drops the screen and leaves Maximize first, then shows the text | the screen | texts |

**Keys and presses** (owner: the viewer):
- In control, keys reach noVNC first, and it keeps them (A-4). A press on the bar or beside the picture does not take the keyboard away: `mousedown` outside the canvas is `preventDefault`ed.
- Escape inside the viewer: in control, or while maximized, the event stops at the viewer. In view and maximized it also restores. Otherwise it goes on to the application. When the viewer stops it, it also calls `preventDefault()`, so that a modal `<dialog>` around the viewer stays open.
- **Whenever the viewer is maximized and in view, the frame has the focus** (`tabindex="-1"`, without scrolling). So it takes the focus when the user maximizes in view, and when the screen reports `view` while maximized, by the button or by `giveBack()`: noVNC removes its focused canvas when it disconnects (`core/rfb.js:634`), and the focus would fall to the page, where Escape is the application's.
- The Maximize button's tooltip is "Maximize"; maximized, "Restore (Esc)" in view and "Restore" in control, because Escape then goes to the computer.

## Spine Actors / Main-Line Nodes

The application page, `ComputerViewer`, the screen (session or hosted), the node's desktop stream, the host's viewer.

## Ownership Map

```text
ComputerViewer (src/computer-viewer/computer-viewer.ts; planned)
- Decides: whether `giveBack()` has anything to give back (the last reported mode); which state is shown and its words; when "Connecting…" shows; which ends offer Try again; what Escape and presses do; page or host's viewer for Maximize (by the screen's answer)
- Holds or writes: the screen it opened, that screen's mode (`view` at its start, then as reported), picture arrived, the end reason, isLarge, disposed
- Creates: its elements; a new screen at mount and at Try again
- Starts: the 600 ms "Connecting…" timer (cleared by the picture, an end or dispose)
- Publishes to: none (the application gets no events, DEC-006)
- Used by: DS-001 to DS-006
- Does not own: the mode, streams, the reconnect, the host's viewer (the screen); whether the computer may be shown (the node)

openComputerScreen (src/open-computer-screen.ts; planned, body moved from computer-screen.ts:28-63)
- Decides: with or without a host line (host-computer-viewer.ts); without one, `openHostViewer()` answers `false` here
- Holds or writes: none
- Creates: the session with noVNC (and its `background`, when asked) and the WebSocket; the box for the hosted form
- Starts: none
- Publishes to: none
- Used by: DS-001, DS-007
- Does not own: modes and ends (session, hosted screen)

showComputerScreen (src/computer-screen.ts; existing, modified)
- Now: the body above.
- After: decides nothing; the published boundary for an application with its own controls. Returns `ComputerScreen`.

computer-screen-session.ts (existing, modified)
- Now: Decides: end reason by close code (25-29), reopening after a mode switch (127-145). Holds: mode, the current stream. Starts: the 2 s close wait. Publishes: onEnded, onModeChanged.
- After: also publishes `onPicture` (from noVNC's `connect`, 106; `false` when `setMode` reopens) and offers `focus()`.

hosted-computer-screen.ts (existing, modified)
- Now: Decides: picture, host's viewer or nothing (74-103). Holds: mode, shown. Publishes: onEnded, onModeChanged.
- After: also passes on the current picture's `onPicture` (starting with `false` for each new one) and `focus()`, and offers `openHostViewer()`, which is its own `showHosted("view")` when a viewer is available.

host-computer-viewer.ts (existing, renamed from application-computer-viewer.ts)
- Unchanged but for its names: the page's line to the host's viewer.

page-style.ts (planned)
- Decides: a style element is added once per page and marker. Used by the chat and the viewer.
- Everything else: none.

Computer Desk's app.ts (existing, modified)
- Now: Decides: end texts (18-23), the mode buttons (90-95, 216-222). Holds: shown, mode.
- After: Holds: the chosen computer and its viewer. Decides nothing about control or ends.
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `src/computer-viewer/index.ts` | `computer-viewer.ts` | The package entry, as the chat's | Anything |
| `showComputerScreen` | `openComputerScreen` | The published contract | The three internal methods and `background` |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Risk If Misplaced |
| --- | --- | --- | --- | --- |
| `computer-viewer-styles.ts` | DS-001 | `ComputerViewer` | The look, `acv-` class prefix | Mixed with behavior |
| `page-style.ts` | DS-001 | viewer, chat | Add a style once | Written twice |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Showing a computer with controls | `DesktopTile`, `viewer`, `take over`, `maximize` | web, SDK, applications | `DesktopTile.vue` (Vue, the app's own store and texts), `MobileDesktopViewer` | Create in the SDK: an application's page is a separate frame without Vue and the app's stores; the look is taken over |
| The picture, modes, ends, phone | `showComputerScreen` | SDK | `computer-screen*.ts`, `hosted-computer-screen.ts` | Extend |
| Style once per page | `STYLE_MARKER`, `createElement("style")` | SDK | `agent-chat-styles.ts:252-261` | Extract to `page-style.ts` |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Action |
| --- | --- | --- | --- | --- |
| The part | `mountComputerViewer`, entry `computer-viewer` | Yes, the user's word | Yes, after the rename | Glossary entry |
| The page's line to AutoByteus's viewer | `HostComputerViewer`, `createStudioIframeHostComputerViewer`, `offerHostComputerViewer`, `hostComputerViewerOf`, `HostComputerViewerWindow`, provider method `createHostComputerViewer` | Yes | Yes inside the SDK; the published bridge messages keep `ApplicationComputerViewer…`, whose first field says it is a request to the host | Rename (internal, A-6) |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | who has control | session `:73`, hosted `:36`, `app.ts:82`, viewer (planned) | One owner per form: the screen | The viewer and nobody else copies it, and only from the report. Session and hosted: the hosted form contains sessions that come and go, and is the one the page knows | `app.ts`'s mode is removed |
| 1 | end texts | `app.ts:18-23`, viewer; `DesktopTile.vue` texts | SDK: the viewer. Separate from the web app's | The app's are localized (`workspace.ts:341-373`), the SDK's English; a new app language changes only one | `app.ts`'s are removed |
| 1 | the host's viewer in view | tap layer → `showHosted("view")`, Maximize | One owner: hosted screen | Both call the same function | `openHostViewer()` |
| 1 | the style element | chat, viewer | One owner | The same rule | `page-style.ts` |
| 2 (after review) | the colour around the picture | noVNC's default, the viewer | One owner: whoever opens the screen | noVNC takes it as a property; the viewer asks for `transparent`, the bare picture asks for nothing | `openComputerScreen`'s `background` |
| 3 | nothing new | | | | |

## Ownership Boundaries

Applications use `mountComputerViewer`, or `showComputerScreen` when they want their own controls. Both stand on `openComputerScreen`, which is internal.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `./computer-viewer` | screen, noVNC, style | applications | reaching the screen through the viewer |
| `ComputerScreenForViewer` | session, noVNC, bridge | `computer-viewer.ts` | the viewer touching or styling noVNC's elements, other than recognising a press on the canvas |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `computer-viewer/index.ts` | `computer-viewer/computer-viewer.ts` | entry | Allowed |
| `computer-viewer/computer-viewer.ts` | `open-computer-screen.ts`, by `import()` (types by `import type`) | DS-001 | Allowed; not a static import (QR-002) |
| `computer-viewer/computer-viewer.ts` | `computer-screen-session.ts`, `application-client.ts` (types), `computer-viewer/computer-viewer-styles.ts` | DS-001 to DS-005 | Allowed |
| `computer-viewer/computer-viewer-styles.ts`, `agent-chat/agent-chat-styles.ts` | `page-style.ts` | style | Allowed |
| `computer-screen.ts` | `open-computer-screen.ts` | DS-007 | Allowed |
| `open-computer-screen.ts` | noVNC, `application-client.ts`, `host-computer-viewer.ts`, `computer-screen-session.ts`, `hosted-computer-screen.ts`, `computer-tap-layer.ts` | DS-001 | Allowed (moved from `computer-screen.ts`) |
| `hosted-computer-screen.ts` | `host-computer-viewer.ts`, `computer-screen-session.ts` (types) | DS-002 | Allowed (exists) |
| `src/index.ts`, `agent-chat/*` | `computer-viewer/*`, `open-computer-screen.ts` | - | Forbidden: the root and the chat stay without noVNC |
| any screen file | `computer-viewer/*` | - | Forbidden: back edge |
| Computer Desk | `…/computer-screen` | - | Forbidden after the change |

Contracts files share: `InlineComputerScreen` and `ComputerScreenForViewer`, owner `computer-screen-session.ts`; imported by `open-computer-screen.ts`, `hosted-computer-screen.ts`, `computer-viewer.ts`.

Collaborators come in as arguments. Process-wide lookup used: the existing `WeakMap` from client to host line (`application-computer-viewer.ts:87-94`), unchanged: startup sets it before the page gets the client, and `null` is a supported state (a standalone page).

## Interface Boundary Mapping

| Interface | Subject | Identity | Notes |
| --- | --- | --- | --- |
| `mountComputerViewer` | one computer in one element | `computerId` | See Data Contract |
| `showComputerScreen` | one computer's picture | `computerId` | Type and behavior unchanged |

## Interface Boundary Check

Both are singular, with an explicit identity and low selector risk.

## Subsystem / Capability-Area Allocation

Everything is the application frontend SDK's; Computer Desk is its consumer. Decision: `Extend`.

## Draft / Final File Responsibility Mapping

The draft did not change in the final pass; see the file mapping below.

## Reusable Owned Structures Check

| Repeated Logic | Shared File | Why Shared | Must Not Become |
| --- | --- | --- | --- |
| Add a style once per page | `src/page-style.ts`, `addPageStyleOnce(doc, marker, css)` | One rule for the SDK's parts | A place for looks or themes |

## Shared Structure Tightness Check

`InlineComputerScreen` adds `onPicture` and `focus`, read by the hosted screen and the viewer; `ComputerScreenForViewer` adds `openHostViewer`, read by the viewer. No overlap, and no session has a method that only answers for a host it does not know.

## Applied Patterns

Observer: `onModeChanged`, `onEnded`, `onPicture`, as the screen already does.

## Target Subsystem / Folder / File Mapping

SDK paths are under `autobyteus-application-frontend-sdk/`.

| Path | Change | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- |
| `src/computer-viewer/index.ts` | Add | The entry's exports | behavior | |
| `src/computer-viewer/computer-viewer.ts` | Add | The viewer | noVNC, bridge messages | |
| `src/computer-viewer/computer-viewer-styles.ts` | Add | Its look | behavior | |
| `src/page-style.ts` | Add | A style once per page | looks | |
| `src/open-computer-screen.ts` | Add | Opens a screen with noVNC, with or without a host line, and with the asked colour around it | controls | |
| `src/computer-screen.ts` | Modify | The published `showComputerScreen`; its doc comment says the viewer is the ready-made part | the body | `open-computer-screen.ts` |
| `src/computer-screen-session.ts` | Modify | Adds the two types, `onPicture`, `focus` | | |
| `src/novnc.d.ts` | Modify | Declares `focus(options?: FocusOptions)` and `background: string` | | |
| `src/hosted-computer-screen.ts` | Modify | Adds `onPicture`, `focus`, `openHostViewer` | | |
| `src/application-computer-viewer.ts` → `src/host-computer-viewer.ts` | Rename | The page's line to the host's viewer | | itself, renamed |
| `src/application-startup/{application-bootstrap-provider,application-startup-coordinator,studio-iframe-bootstrap-provider,standalone-same-origin-bootstrap-provider}.ts` | Modify | New names only | | |
| `src/agent-chat/agent-chat-styles.ts` | Modify | Uses `page-style.ts`; same marker attribute | | |
| `src/computer-tap-layer.ts` | Keep | | | |
| `package.json` | Modify | `exports["./computer-viewer"]`; renamed test file in `test`. The version is set by the release step | | |
| `tests/application-computer-viewer.test.mjs` → `tests/host-computer-viewer.test.mjs`; `tests/application-startup.test.mjs` | Rename / Modify | New names | | |
| `tests/computer-screen-session.test.mjs`, `tests/hosted-computer-screen.test.mjs` | Modify | The added methods | | |
| `tests/application-startup.type-test.ts`, `tests/typed-backend-calls.type-test.ts` | Modify | The entry's types, typed and untyped client; the three internal methods are not on `showComputerScreen`'s result | | |
| `README.md` | Modify | The entry | | |
| `applications/computer-desk/src/frontend/{app.ts,styles.css}` | Modify | Uses the viewer | control state, end texts | the viewer |
| `applications/computer-desk/README.md` | Modify | Says so | | |
| `docs/custom-application-development.md` | Modify | "Computers": the viewer first, with an example, the custom properties and `giveBack()`; then "your own controls" with `showComputerScreen`; the phone paragraph. The table row and version text come with the release | | |
| `autobyteus-server-ts/tsconfig.tests.json` | Modify | The new entry's source in `paths`, as the other entries | | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` | Modify | Presses the viewer's buttons by their names (Take over, Give back, Maximize) in place of `[data-mode]` and reads its state text in place of `[aria-pressed]` and `[data-screen-notice]`; the element that holds the viewer in Computer Desk keeps `data-screen`. New facts: after the user leaves AutoByteus's viewer the page says "View only" and Take over (AC-005); Maximize opens it in view over one stream (AC-006). MSP-986-9 has its own earlier page and stays | | the removed buttons |
| `GLOSSARY.md` | Modify | **Computer viewer** beside **Screen / desktop stream** | | |
| `autobyteus-server-ts/docs/modules/application_communication_model.md` (line 19), `autobyteus-web/docs/application-bundle-iframe-contract.md` (line 171) | Modify | Name the viewer beside `showComputerScreen` | | |
| `autobyteus-web/tests/e2e/app-pages/application-computer-viewer-probe.mjs`, `autobyteus-web/package.json` script, `TEST-CATALOG.md` (`app-pages`: Proves, Code) | Add / Modify | The viewer in a real browser (A-9) | a node, Docker | |

## Folder Boundary Check

`src/computer-viewer/` mirrors `src/agent-chat/`: one ready-made part, one folder, one entry. Risk: low.

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: Computer Desk's own controls.
- Compatibility wrappers, dual paths or fallbacks kept: `None`. `showComputerScreen` is a supported contract of its own (UC-009), not an old path.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `mobile-applications-986-cases.mjs`: its use of Computer Desk's `[data-mode]`, `[aria-pressed]` and `[data-screen-notice]` | The buttons and the notice go | the viewer's buttons and state |
| `app.ts`: `END_MESSAGES`, `mode`, `pressMode`, the mode buttons and their listeners, `screenTitle`, `screenNotice`, `closeScreen`'s message; the imports from `…/computer-screen` | The viewer has them | `mountComputerViewer` |
| `styles.css`: `.screen`, `.screen-card`, `button[aria-pressed="true"]`, `.card-header h2 code` | Nothing uses them then (check each) | the viewer's style |
| The names in A-6 | One meaning per word | the `Host…` names |

Dead code already in the touched files: none found.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Give `showComputerScreen` buttons by an option | One function | Rejected | Two contracts, two subjects: a picture, and a viewer |
| Add the three internal methods to the published `ComputerScreen` | Less code | Rejected | No application reads them |
| Keep the old internal names as aliases | Fewer changed files | Rejected | Rename; nothing exports them |

## Concrete Examples / Shape Guidance

An application with its own Done button:

```ts
import { mountComputerViewer } from "@autobyteus/application-frontend-sdk/computer-viewer";

const viewer = mountComputerViewer({ client, element, computerId });
doneButton.addEventListener("click", () => { viewer.giveBack(); void answerTheAgent(); });
// leaving the page, or showing another computer:
viewer.dispose();
```

Avoided: `onModeChanged: (mode) => setMode(mode)` in the application. That is the copy this Task removes.

Structure of the elements: `section.acv` (stays in the page, keeps its height) > `.acv-frame` (`tabindex="-1"`, the popover) > `.acv-bar`, `.acv-stage`. Set the `popover` attribute only while maximized: an element that has it and is not open is hidden.

Size: as wide as its element, the picture 16:9, never higher than its element when that has a height. Computer Desk gives its element the window's height (`calc(100vh - 32px)`) on wide pages and none below 640 px.

Computer Desk before a computer is chosen: the line "Choose a ready computer to see its screen." where the viewer goes. The list already marks the chosen one, so its ID is not repeated.

## Change / Refactor Sequence

1. Rename to `Host…`; extract `page-style.ts`; move `showComputerScreen`'s body. Tests stay green.
2. Add `onPicture`, `focus`, `openHostViewer` with their tests.
3. Add the viewer and its entry; the probe.
4. Computer Desk with its phone cases; documents; glossary; catalog.

## Key Tradeoffs

- **Popover instead of `position: fixed`.** It works in any layout and over any header, with less code, and needs Chrome 114, Safari 17 or Firefox 125. AutoByteus's own window has a newer engine; the phone uses AutoByteus's viewer instead.
- **Loading the screen by `import()`.** It costs one more state (Take over waits for the code) and spares an application that splits its code about 400 KB until a computer is shown. The devkit's one-file bundle includes it as today.

## Risks

- Control taken with the Control button inside AutoByteus's own viewer, after Maximize, is not reported to the page (the bridge has no message for it). It ends when the user leaves that viewer; `giveBack()` does not end it. A page's Done button lies under that viewer, so the user leaves it first. The contract says so.
- A computer removed while AutoByteus's viewer shows it is "This computer can't be shown" on the page afterwards: the node refuses the new stream as `not-available`. True, and as the bare picture does today.
- A real computer and a real phone were not tried with the prototype: R-001, for API/E2E.
- The release: an AutoByteus beta that contains this SDK, then the SDK on npm (DEC-002, A-10). The next free SDK version is expected to be 0.9.0, because it adds an entry.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, in its three forms (no host line, no viewer, a viewer) | Fixed | A press on Take over before the screen's code was loaded did nothing: the button is disabled until then |
| UC-002 | Fixed | Taking over scrolled the application's page: `focus` prevents it. A press on the bar took the keyboard away: prevented |
| UC-003 | Fixed | `position: fixed` failed under a transform and lost the page's scroll position: popover and kept height. Escape did nothing in Safari: the frame takes focus. The tooltip promised Esc in control: corrected. **After the review:** a press of Escape after giving back while maximized went to the application: the focus rule is by state now, for either order and for `giveBack()` (AR-001). The colour around the picture had no owner (AR-004) |
| UC-004 | Pass | The mode comes only from the screen's report |
| UC-005 | Pass | The same function as the tap. The phone cases prove it (AR-005) |
| UC-006, each reason, an end while maximized, an end in control and Try again | Fixed | The mode's copy starts with each screen (AR-003) |
| UC-007, with control, without it, and while the host's viewer is open in view | Fixed | `giveBack()` closed a viewer the user only watched: it asks only in control (AR-002) |
| UC-008, also while still loading and with the host's viewer open | Pass | `close()` closes the host's view too (`hosted-computer-screen.ts:121-128`) |
| UC-009 | Pass | Same function, same type |
| Overlap check, dependencies, change inventory | Pass | |

## Guidance For Implementation

- Reproduction to start from: `evidence/prototype/computer-viewer.ts.txt` and `sdk-additions.patch`. They show the behavior; use this spec's names, types and files.
- The 600 ms and the texts are the approved ones: "View only", "You have control", "Take over", "Give back", "Connecting…", "This computer was removed", "This computer can't be shown" (`not-available`, `connection-failed`), "Too many screens are open. Close one first.", "Try again".
- State and end text are `role="status"`; the section is labelled "The agent's computer"; the icon button has a name.
- The probe's cases include the order Maximize, Take over, Give back, Escape and its reverse, and an end in control followed by Try again.
- Behavior that depends on focus, Escape, presses or the top layer is proven in a real browser, not with a fake DOM. Run the probe in Chromium, and once in WebKit (AC-002, AC-004).
- Do not write the private applications' names, paths or pictures into source, documents or probe output.
