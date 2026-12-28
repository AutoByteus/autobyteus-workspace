# Design Spec: see and take over an application's computer on the phone

Paths are relative to the worktree root. `web/` = `autobyteus-web/`, `server/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`, `contracts/` = `autobyteus-application-sdk-contracts/`. A-n: `investigation-notes.md`, Architecture Investigation Findings.

## Solution And Approval Basis

- Current solution revision ID: `SR-004`
- Approved requirements: `requirements-doc.md`, SR-001 with DEC-006 and DEC-007, approved by the user on 2026-12-28 (his words are there); UC-013 and DEC-009 (SR-004) decided by the Solution Designer within his direction, with the user informed
- Behavior-defining supplements: `evidence/prototype/iphone-take-over.png`, `evidence/prototype/landscape-full-screen.png`, approved with SR-001
- User approval of the design: `Not required` (the direction asks for his approval of the security decision, new screens and wording; he gave the first, and there is no new screen or wording)
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read: `references/design-principles.md`, `DESIGN.md` (2026-12-28)
- Conflicts between the project's and the general principles: none

## Current-State Read

An application's page shows its agents' computers through the SDK: `computers.list()` and `showComputerScreen()`, which runs noVNC inside the page over `/ws/application-pages/…/computers/:id/desktop`. On the phone both routes are refused only because they are not on the phone's list (A-1); everything behind them (page pass, ownership, input filter, limits, closing on removal) already works for a phone (A-2 to A-4).

The phone already has a good viewer, `MobileNodeDesktop.vue`, for the node's own desktop: View only / Control, keyboard bridge, clipboard, full screen, zoom. It is written for one target (its title and target are fixed), zooms in View only, and lets noVNC see every touch in Control, where noVNC loses the tap after a pinch. On an iPhone the keyboard covers its picture.

The page and AutoByteus talk through the application iframe contract "4". Dictation is the precedent for a page asking AutoByteus to do something for it (A-5).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: four packages (contracts, SDK, server, web), one sample application, about 40 files with tests and docs; one new message pair and one opened route pair; no new subsystem
- Architectural risk: `High`
- Risk rationale: widens what a paired phone may reach (security boundary, node access model); extends the published page contract and SDK; changes touch handling in the shared Computers viewer around a third-party library
- Escalation trigger: any need to change the page pass, the ownership check or the viewer limits; any noVNC patch; any message beyond the two below; the Android web view behaving differently from Chrome in two-finger handling (ASM-001)

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| Code | A-1 to A-4 | The server needs two list entries | No server logic changes | - |
| Code | A-5 to A-8 | Dictation pattern; Configure as a route entry over the kept page | Message pair; viewer as a route entry of the phone's application host | - |
| Code | A-9 | The page pass would be logged | Log the kind of desktop, not the URL | - |
| Code | A-10, A-11 | Zoom resets on window `resize` and when its layer goes | A fixed area option for the zoom | - |
| Review ARCH-REV-001 and a calculation of the new rule | `design-review-report.md` AR-001; `investigation-notes.md`, A-16 | "Keep the shown size" zooms a landscape picture whenever a bar appears | The keyboard's height is an input of the zoom; the factor is kept, not the size | - |
| Module check with the planned imports | AR-002 | `utils` and `utils/application` would import each other | The target carries its address | - |
| Prototype, iPhone app and Chrome | `investigation-notes.md`, Runtime findings; `evidence/prototype/prototype.patch` | The whole flow works; noVNC's gesture faults and the way around them; the iPhone's keyboard | DS-004, DS-005 | Android app (U-1); the tap layer (AC-004) |

## Intended Change

A phone may use the two computer routes of an open application's page. On the phone, the SDK's one call, `showComputerScreen`, keeps its small picture in the page and asks AutoByteus to open its own viewer for taking over and for a closer look. That viewer is today's Computers viewer, given a target and a title, with zoom also in Control and room for the keyboard.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007, UC-009, UC-013. Areas: the phone's route list; the iframe contract; the SDK's `computer-screen` entry; the web host's application surface and the phone's application host; the phone's desktop viewer with its zoom, touch and stream composables; the sample `applications/computer-desk`; the documents named below.
- Derived consumers: `DesktopTarget` gets a third kind: consumers `desktopStreamUrl` (new branch), `useVncSession` (logs the kind), `DesktopTile.vue` (never given it: unchanged). `ComputerScreen` gets one method: made only by the SDK; applications read it. `SCREEN_KEYS` gets one key: `foreignOf` drops it with the others.
- Deliberately left alone: the server's ownership, limits, input filter and page pass; `ImageViewer.vue`'s zoom; the desktop app's Computers tiles; the picture inside the page on the desktop and in a standalone host; Marketing and Job Search; noVNC; SDK version and publishing (release owner).
- Follow-ups: FU-001, FU-002, FU-003

## Terminology

- **Desktop viewer** (added to `GLOSSARY.md`, at Node desktop): the phone's full-page screen for one desktop, the node's own (Computers) or a computer of an open application.
- **Inline picture**: the picture the SDK draws inside the application's page.
- **Stage**: the area of the desktop viewer that holds the picture and the dark space around it.
- **Fitted**: zoom factor 1: the picture as large as fits the stage with the keyboard closed.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Page → list route → 403 | Page → list route → ownership service → list; page → desktop route → inline picture | DS-001 |
| UC-002 | New | None on the phone | Page `setMode('control')` → SDK → message → phone's application host → desktop viewer in Control | DS-002 |
| UC-003 | New | None | Back → route → host → `closed` message → SDK → inline picture in View only → page told | DS-003 |
| UC-004 | Changed | noVNC sees both fingers | Two fingers on the stage → picture zoom or computer scroll | DS-004 |
| UC-005 | Changed | Keyboard over the picture on iPhone | Keyboard's height → zoom: same picture in less room, the touched place lifted | DS-005 |
| UC-006 | New | None | Tap on the inline picture → as UC-002 in View only | DS-002 |
| UC-007 | New | Other page routes only | Access gate closes the stream; the host closes the viewer when its page is gone | DS-006 |
| UC-008 | Passing through | Hidden → stream ends → View only on return | Same | DS-002 |
| UC-009 | New | 403 | Inline picture as built; no message is ever sent | DS-001 |
| UC-010 | Passing through | Inline picture, `setMode` reconnects | Same: no host answers, so nothing else happens | DS-007 |
| UC-011 | Passing through | `/ws/node-desktop` viewer | Same viewer with DS-004 and DS-005 | DS-004, 005 |
| UC-012 | Passing through | 403 or 4404 | Same | DS-001 |
| UC-013 | New | None on the phone | Page hidden → the inline stream ends quietly; page visible → it opens again | DS-008 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | Related | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/prototype/iphone-take-over.png`, `landscape-full-screen.png` | How it looks | REQ-004 to 007 | The approved look | Approved, SR-001 |
| `evidence/prototype/prototype.patch` | Throwaway prototype | REQ-001 to 008 | Facts and working touch code to learn from, not code to apply | Not applicable |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small
- Structural triggers: (1) A component named and fixed for one subject now serves two: `MobileNodeDesktop` becomes `MobileDesktopViewer` with target and title given. (2) Touch handling has two needs (picture and computer) and one unaware owner (noVNC): two-finger gestures get their own owner. (3) The type `view | control` would get a third definition in the contracts: the SDK's becomes the contracts' (A-13).
- Deliberate deviations: none
- Root cause classification: `No Design Issue Found` for the missing feature (a recorded limit); `Boundary Or Ownership Issue` for two-finger gestures
- Refactor needed now: `Yes`: the rename with target and title as props; the zoom's fixed area
- Evidence: A-10, A-11, A-15; prototype findings
- Design response: reuse the one viewer, give each new concern one file
- Refactor rationale: without it the application's computer would be shown by something called "node desktop", or by a second viewer
- Deferrals and residual risk: noVNC's gesture faults are worked around, not fixed; AC-005 guards them

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: `web/docs/application-bundle-iframe-contract.md` (updated in this change); types and validators in `contracts/src/application-iframe-contract.ts`
- Shown to the user: the behavior in pictures; the messages carry no decision of his

Both messages use the contract "4" envelope and the checks dictation has: the sending window, the opaque origin, the application ID and the launch ID; unknown or extra keys are refused.

| Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `autobyteus.application.ui.computer-viewer` | Page → AutoByteus | `applicationId`, `iframeLaunchId` | The page | SDK | `ApplicationIframeHost` |
| | | `request: { kind: "watch" }` | Tell me if you have a viewer | SDK, once at startup | `useMobileApplicationComputer` |
| | | `request: { kind: "open", viewId, computerId, mode }` | Show this computer in `view` or `control` | SDK | same |
| | | `request: { kind: "close", viewId }` | Close it (the page closed its screen or gave the computer back) | SDK | same |
| `autobyteus.application.host.computer-viewer` | AutoByteus → page | `applicationId`, `iframeLaunchId` | The page | `ApplicationIframeHost` | SDK |
| | | `update: { kind: "available" }` | Answer to `watch` by a host that has a viewer; a host without one says nothing | phone's application host | SDK |
| | | `update: { kind: "closed", viewId }` | This view is over | same | SDK |

- Identities: `viewId` is the page's random ID of one opening; `computerId` is the ID from `computers.list()`. The server alone decides whether the computer is the application's.
- Invariants: every `open` is answered by exactly one `closed`, at once when the host does not open it (another view is open, the application is not shown and open, or something of AutoByteus lies over the page). At most one view per phone. The messages carry no URL, credential, screen content or input.
- `ApplicationComputerScreenMode = "view" | "control"` moves to the contracts package; the SDK exports it as before.

Examples:

```json
{ "channel": "autobyteus.application.host", "contractVersion": "4", "eventName": "autobyteus.application.ui.computer-viewer",
  "payload": { "applicationId": "a", "iframeLaunchId": "l", "request": { "kind": "open", "viewId": "v1", "computerId": "cmp_1", "mode": "control" } } }
{ "channel": "autobyteus.application.host", "contractVersion": "4", "eventName": "autobyteus.application.host.computer-viewer",
  "payload": { "applicationId": "a", "iframeLaunchId": "l", "update": { "kind": "closed", "viewId": "v1" } } }
```

### Data Contract Validation

| UC ID | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | Take over | `available` heard | `open` control | Yes |
| UC-002 | Refused (covered) | `open` | `closed` at once; the inline picture comes back | Yes |
| UC-003 | Back | route left | `closed` | Yes |
| UC-003 | The page gives it back itself (its own timer, or its screen closes) | `close` | `closed` | Yes: `close` was added for this |
| UC-006 | Tap on the picture | | `open` view | Yes |
| UC-007 | Page reloaded | | Nothing reaches the old page; the new page starts with `watch` | Yes |
| UC-009 | Older SDK | | It never sends `watch` | Yes |
| UC-010 | New SDK, desktop or older host | `watch` | No answer: inline as today | Yes: a "not available" answer was dropped, because silence already means it for an older host |

- Checks run: the prototype ran `watch`, `open` and `closed` in the iPhone app and Chrome.
- Contract changes the validation caused: `close` and `viewId` added; the status flag became the single `available`.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

`Not Affected`: nothing is stored. The open view lives in the phone's page memory; the route says only `computer=1`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use cases | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 009, 012 | - | The page lists and shows a computer | Live inline picture, or the refusal | Page routes (server) | The security boundary |
| DS-002 | Primary End-to-End | UC-002, 006, 008 | - | Take over, or a tap on the picture | Desktop viewer with a live stream | `useMobileApplicationComputer` | The feature |
| DS-003 | Return-Event | UC-003 | DS-002 at `useMobileApplicationComputer` | Back, or the page's `close` | The page's picture in View only | `useMobileApplicationComputer` | Give back |
| DS-004 | Bounded Local | UC-004, 011 | DS-002 at `MobileDesktopViewer` | Fingers on the stage | Picture moved, computer scrolled, or a click | `useControlTouchGestures` | Hitting small fields |
| DS-005 | Bounded Local | UC-005, 011 | DS-002 at `MobileDesktopViewer` | Keyboard opens | The touched place above it | `usePictureZoom` | Seeing what is typed |
| DS-006 | Return-Event | UC-007 | DS-002 at `useMobileApplicationComputer` | The page behind the view is gone | No viewer, no stream | `useMobileApplicationComputer` | REQ-003. A refused access ends the stream on the server side: DS-001 at the access gate |
| DS-008 | Bounded Local | UC-013 | DS-001 at the hosted computer screen | The phone is locked or the app left | The inline picture live again | Hosted computer screen | A picture that does not die each time he puts the phone away |
| DS-007 | Primary End-to-End | UC-010 | - | `setMode('control')` on the desktop | Inline Control | SDK screen session | Preserved |

**Area:** the owners in the Ownership Map and the files in Target Subsystem / Folder / File Mapping.

## Primary Execution Spine(s)

- DS-001: `Page -> client.computers.list / showComputerScreen -> access gate (phone list) -> page pass check -> application-page computer routes -> ApplicationComputerService (ownership) -> list | desktop stream -> inline picture`
- DS-002: `Page setMode('control') | tap -> hosted computer screen (closes the inline stream) -> message "open" -> ApplicationIframeHost (checks) -> ApplicationSurface (adds page identity and path) -> ApplicationKeptPage -> MobileApplicationHost -> useMobileApplicationComputer (may it open?) -> useMobileNavigation (route entry) -> MobileDesktopViewer -> useDesktopConnection -> useVncSession -> /ws/application-pages/…/desktop -> DS-001's server steps`
- DS-007: `Page setMode('control') -> computer screen session -> inline stream in Control`

## Return Or Event Spine(s) (If Applicable)

- DS-003 (DS-002 at `useMobileApplicationComputer`): `back() -> route without computer=1 -> viewer unmounts (its stream ends) -> reply "closed" -> SDK -> hosted computer screen -> inline picture in View only -> onModeChanged('view') -> page shows "Take over"`. The page's `close` starts at `useMobileApplicationComputer -> closeApplicationComputer()` and then runs the same way.
- DS-006 (DS-002 at `useMobileApplicationComputer`), in DS-003's order: `reload / stop / node restart -> the held launch is not the view's any more, or its state is not "open" -> closeApplicationComputer() -> route without computer=1 -> viewer unmounts (its stream ends) -> the view ends; its reply reaches nobody`.
- Access ends (attached to DS-001 at the access gate): `phone removed / Phone Access off -> the gate closes the phone's sockets -> the viewer shows its existing message`. A removed phone also loses the whole paired shell, and the viewer with it.

**One rule for the end of a view:** the view ends when the route entry is gone, and in no other place. Back, the page's `close` and a page that is gone only remove the entry. `closeApplicationComputer()` runs once at a time: a second call while one walks back returns the same promise.

**An entry without a view** (a reload of `/mobile` with `computer=1`, the browser's Forward): checked only when an entry is entered, that is at the start of the phone page and when `computer=1` appears. If no view is held then, `closeApplicationComputer()`. It cannot meet a view that is ending, because the view is held until its entry is gone.

## Bounded Local / Internal Spines (If Applicable)

- DS-004, in `useControlTouchGestures`, only in Control, listening in the capture phase on the stage:
  `first finger -> left to noVNC (remember which finger it was given) -> second finger -> take the sequence: settle noVNC's touch -> wait for 12 px -> decide once: the whole picture is inside the stage and the fingers do not spread = scroll the computer, else pinch and move the picture together -> all fingers up -> next finger is new`.
  A new single finger always starts a new sequence.
- DS-005: `bridge field focused -> the window seen gets shorter -> useKeyboardHeight: keyboard's height -> (iPhone: the section takes the part still seen; Android: the page has shrunk by itself) -> usePictureZoom, given the keyboard's height -> the same picture in less room, the last touched place lifted above the keyboard`.

  Keyboard's height = the tallest window seen at this width minus the height seen now, while the bridge field has focus; else 0. It is one number for both systems: on the iPhone the window keeps its height and the visible part shrinks; on Android the window shrinks.

  **The zoom's one rule for sizes.** The picture is fitted into the stage's width and *the stage's height plus the keyboard's height*, then multiplied by the zoom factor, and placed inside the stage as it is. So:

  | What changes | Factor | Effect |
  | --- | --- | --- |
  | Keyboard opens or closes | Kept | The picture keeps its size; it may be larger than the room left, and is then moved by two fingers |
  | A bar or row appears or goes (Control connects) | Kept | A fitted picture stays fitted, a few pixels smaller; a zoomed one stays zoomed |
  | Full screen entered or left | Back to fit, by the viewer, as today | - |
  | Width changes (rotation, iPad split) | Back to fit, as today | - |
- DS-008, in the hosted computer screen, only where the host has a viewer (the phone; the desktop stays as it is): `inline picture open -> page hidden -> close the inline stream without onEnded -> page visible -> open inline in View only`. When the viewer closes while the page is hidden, the inline picture opens at the next visible moment.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Subject nodes | Owner | Off-spine concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The page asks with its page pass, as it does for everything else. The gate now finds the two routes on the phone's list. The ownership service gives only computers of runs this application owns | Page, computer, stream | Server page routes | Limits, input filter |
| DS-002 | The page calls `setMode('control')` as on the desktop. The SDK knows that this host has a viewer, ends its inline stream and asks. The phone's host checks that the application is what the user sees, remembers the view and adds a route entry; the viewer mounts over the page and opens its stream in Control. From then on the viewer is on its own: the page sees no input | Inline picture, view, viewer, stream | `useMobileApplicationComputer` | Route, page-covered rule, title |
| DS-003 | Every way out ends in the route losing `computer=1`. That one event ends the view and tells the page | View | `useMobileApplicationComputer` | - |
| DS-004 | One finger is the computer's. The moment a second one lands, the sequence belongs to the picture until all fingers are up | Finger, picture | `useControlTouchGestures` | noVNC settling in `useVncSession` |
| DS-005 | The keyboard takes room, not size: the picture stays as large as it was and moves so that the touched place is seen | Stage, picture | `usePictureZoom` | `useKeyboardHeight` |
| DS-008 | A phone cuts connections when it is locked. The page's picture steps aside and comes back, as the viewer does (UC-008) | Inline picture | Hosted computer screen | - |
| DS-006 | The viewer never outlives its page: the page's end takes away the route entry, and that ends the view | Page launch, view | `useMobileApplicationComputer` | - |

## Spine Actors / Main-Line Nodes

Page; SDK hosted computer screen; `ApplicationIframeHost`; `ApplicationSurface`; `useMobileApplicationComputer`; `MobileDesktopViewer`; `useDesktopConnection`; `useVncSession`; access gate; application-page computer routes; `ApplicationComputerService`.

## Ownership Map

```text
Phone route list (server/src/api/security/phone-permissions.ts; existing, modified)
- Decides: which routes a phone credential or page pass may call
- After: also the two computer routes of an application's page
- Holds, creates, starts, publishes: none
- Used by: every phone request, DS-001
- Does not own: which computers (ApplicationComputerService), whether the pass is valid (access gate)

Contract messages (contracts/src/application-iframe-contract.ts; existing, modified)
- Decides: the shapes and their validation; ApplicationComputerScreenMode
- Used by: SDK and ApplicationIframeHost, DS-002, DS-003
- Does not own: when a viewer may open

Computer viewer line (sdk/src/application-computer-viewer.ts; planned)
- Decides: which messages from the parent window count (source, origin, IDs)
- Holds: whether the host said "available"; the open views' closed callbacks by viewId
- Creates: viewIds. Publishes: watch, open, close
- Interface: { available(): boolean; open(computerId, mode, onClosed): () => void; dispose() }
- Used by: hosted computer screen
- Does not own: the inline picture

Hosted computer screen (sdk/src/hosted-computer-screen.ts; planned)
- Decides: for one ComputerScreen, whether the inline picture, the host's viewer or, while the page is hidden, nothing shows the computer
- Holds: the current one of the two, the page's listeners. Creates: inline screens (given function), the tap layer (given function)
- Used by: showComputerScreen, DS-002, DS-003
- Does not own: noVNC and sockets (computer-screen-session), messages (computer viewer line)

Computer screen session (sdk/src/computer-screen-session.ts; existing, modified)
- Now: one inline stream, its mode and its end. After: also calls onModeChanged listeners when setMode changes the mode

ApplicationIframeHost (web/components/applications/; existing, modified)
- Decides: which messages from this frame count
- After: hands a computer-viewer request on with a reply function bound to this frame and launch
- Does not own: any answer

ApplicationSurface (web/components/applications/; existing, modified)
- Holds: descriptor, launch state. After: passes a request on only from the current, bootstrapped page, with applicationId, iframeLaunchId and pagePath
- Does not own: whether a viewer opens

useMobileApplicationComputer (web/composables/mobile/; planned)
- Decides: may this request open a view now; when a view ends
- Holds: the one open view { viewId, applicationId, iframeLaunchId, mode, target, reply }
- Creates: the target, with the stream address from applicationHostTransport
- Publishes: "available", "closed". Starts: nothing
- Used by: MobileApplicationHost, DS-002, 003, 006
- Does not own: the route (useMobileNavigation), the stream (viewer), page identity (ApplicationSurface)

useMobileNavigation (existing, modified)
- After: writes computer=1 (an entry over the application, as configure=1), full=1 also over it, and one way out, closeApplicationComputer()

MobileDesktopViewer (web/components/mobile/views/; existing, renamed from MobileNodeDesktop)
- Decides: what the viewer's bars show, View only / Control, keyboard, clipboard, full screen
- After: gets target, title and first mode as props
- Does not own: which computer, why it is open

useDesktopConnection (existing, modified): when a stream opens and in which mode. After: the first stream may be Control; every later automatic one is View only
useVncSession (existing, modified): the only file that knows noVNC. After: also cancelTouch(identifier), scrollAt(point, dx, dy); logs the desktop's kind and mode, never the URL
desktopStreamClient (existing, modified): the node's own stream URLs, the mode on every one, the closes. After: the target kind application-computer, whose address it is given
applicationHostTransport (existing, modified): every URL under a page path. After: also a computer's desktop stream
usePictureZoom (existing, modified): where the picture is, View's one- and two-finger and double-tap gestures, pinch maths. After: optional fixed area with the keyboard's height and the last touched place as inputs; the picture's box; whether it is larger than the stage; the pinch as functions that Control uses too
useControlTouchGestures (web/composables/mobile/; planned): whose touch it is in Control; the last touched place
useKeyboardHeight (web/composables/mobile/; planned): the keyboard's height while a given field has focus, else 0; and, when it covers the page (iPhone), the visible height and offset
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `showComputerScreen` (`sdk/src/computer-screen.ts`) | Computer screen session, hosted computer screen | The one call of applications; the only SDK module importing noVNC | Rules about inline or hosted |
| `ApplicationKeptPage.vue` | `ApplicationSurface` | Already passes `launch-state` up | Any decision about the request |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk on the main line |
| --- | --- | --- | --- | --- | --- |
| `useControlTouchGestures` | DS-004 | `MobileDesktopViewer` | Two fingers in Control | noVNC loses taps | noVNC state scattered in the view |
| `useKeyboardHeight` | DS-005 | `MobileDesktopViewer` | What the keyboard takes | iOS overlays the page, Android shrinks it | Viewport listeners in the view |
| Tap layer | DS-002 | Hosted computer screen | A tap on the picture | noVNC prevents clicks on its canvas | A page would need its own |
| Page-covered rule | DS-002 | `applicationHostStore.isPageCovered` | No links or dictation while the viewer lies over the page | The page is not what the user sees | A second rule |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision | If new, why |
| --- | --- | --- | --- | --- | --- |
| Full-page viewer on the phone | viewer, desktop, RFB | web | `MobileNodeDesktop.vue` | Extend | - |
| Page asks AutoByteus | voice-input, open-link | contracts, sdk, web | Dictation's message pair | Extend the contract by the same pattern | - |
| Is the page covered | isPageCovered | web stores | `applicationHostStore.ts:87` | Reuse through `setControlsMenuOpen`, as Configure does | - |
| Entry over the application | configure | web | `useMobileNavigation` | Extend | - |
| Pinch and pan | pinch, zoom | web | `usePictureZoom.ts` | Extend | - |
| Touch rules in Control | touchstart, gesture | web, noVNC | noVNC only | Create New | noVNC cannot give up a finger |
| The keyboard's height | visualViewport, keyboard | web | A-14 | Create New | None gives a height; one is for the run's scroll, one iOS ignores |
| Stream closes and messages | 4404, 4429 | web | `viewerStateForClose` | Reuse | - |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| The phone's viewer | `MobileDesktopViewer`, "desktop viewer" | Yes | Yes, after the rename | Low | Rename component, clipboard sheet, test IDs, locale keys; glossary entry |
| A view opened for a page | `viewId`, "computer viewer" in the contract | Yes | Yes | Low | - |
| Modes | `view`, `control` | Yes | Yes | Low | One type for contract and SDK |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner or reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Which page is current | `ApplicationSurface.vue` `dictationPage`; the new request | One owner | `ApplicationSurface`: one computed for both | `dictationPage` becomes the shared current page, with `pagePath` |
| 1 | May AutoByteus act for the page (shown, uncovered) | `useApplicationDictation`; `useMobileApplicationComputer` | Separate owners of the use, one owner of the facts | Facts: `runningApplicationsStore.isShownAndRunning`, `applicationHostStore.isPageCovered`, `applicationLinksStore.pending`. Dictation also asks for a user action and a free microphone | - |
| 1 | Screen mode type | contract; `application-client-transport.ts:22`; web `DesktopMode` | One owner for the page side | Contracts. `DesktopMode` is also the node desktop's, which no page knows | SDK re-exports |
| 1 | URL of the page's desktop stream | `sdk/src/application-page-base-urls.ts:28`; web | Separate owners | The page has only its start payload; the host has only the page path. The route is the server's, described in the contract document | Web's lives beside the other page URLs |
| 1 | Picture position | `transform` in View; element box in Control | One owner | `usePictureZoom` gives the box; the desktop viewer uses it in both modes. `transform` stays for `ImageViewer` | - |
| 1 | Pinch maths | View's pointers; Control's touches | One owner | `usePictureZoom` exposes start and move of a pinch | - |
| 1 | Return to View only | `useDesktopConnection`; hosted screen after `closed` | Separate owners | Two streams: the viewer's and the page's | - |
| 2 | The view is over | Route; `useMobileApplicationComputer`; `MobileDesktopViewer` | One owner | The route entry is the fact; the composable reacts to it alone, and every other cause removes the entry | `closeApplicationComputer()` |
| 2 | Why the stage got shorter | `usePictureZoom`; `useKeyboardHeight` | One owner | `useKeyboardHeight` knows the keyboard; the zoom only gets a number | - |
| 2 | One stream at a time | Hosted screen (page); server limits | Separate owners | The page's order of use; the node's protection | - |

A third pass found nothing new.

## Ownership Boundaries

The page asks; AutoByteus decides; the server permits. The page never hands over a URL: the host builds it from its own page path, so a page cannot point the viewer elsewhere. The viewer gives the page nothing but `closed`. noVNC is known to `useVncSession` in the web app and to `computer-screen.ts` in the SDK, nowhere else.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | If too thin |
| --- | --- | --- | --- | --- |
| `showComputerScreen` | Inline or hosted, messages, tap layer | Applications | An application sending the messages itself | Extend `ComputerScreen` |
| `useVncSession` | noVNC, its canvas and touch state | `MobileDesktopViewer`, `useControlTouchGestures` | Dispatching to noVNC's canvas elsewhere | Add a named action |
| `useMobileNavigation` | The route query | `useMobileApplicationComputer`, viewer | Writing `computer` or `full` elsewhere | Add an action |

## Dependency Rules

| From | To | Used by | |
| --- | --- | --- | --- |
| `sdk/src/computer-screen.ts` | `hosted-computer-screen.ts`, `application-computer-viewer.ts`, `computer-screen-session.ts` | DS-002 | Allowed |
| `sdk/src/hosted-computer-screen.ts` | types only of the two others | DS-002 | Allowed; noVNC and the DOM come in as functions |
| `sdk` startup coordinator and providers | `application-computer-viewer.ts` | DS-002 | Allowed, as for dictation |
| `sdk/src/application-computer-viewer.ts` | contracts | DS-002 | Allowed |
| `web/components/mobile/applications/MobileApplicationHost.vue` | `useMobileApplicationComputer`, `MobileDesktopViewer` | DS-002 | Allowed |
| `web/composables/mobile/useMobileApplicationComputer.ts` | `useMobileNavigation`, `applicationHostStore`, `applicationLinksStore`, `runningApplicationsStore`, `windowNodeContextStore`; `web/utils/application/applicationHostTransport.ts`; the `DesktopTarget` type | DS-002, 003 | Allowed |
| `web/utils/desktopStreamClient.ts` | `web/utils/application/*` | - | Forbidden: a new two-way folder pair (`check:module-cycles` exits 1) |
| `web/composables/mobile/useControlTouchGestures.ts` | `usePictureZoom`, `useVncSession` (types; instances as arguments) | DS-004 | Allowed |
| `ApplicationIframeHost`, `ApplicationSurface`, `ApplicationKeptPage` | Phone components or composables | - | Forbidden |
| `MobileDesktopViewer` | Application stores, page path, messages | - | Forbidden |

| Contract | Owner | Files that import it | Spine |
| --- | --- | --- | --- |
| The computer-viewer message pair | `contracts/src/application-iframe-contract.ts` | `sdk/src/application-computer-viewer.ts`, `web/components/applications/ApplicationIframeHost.vue`; the request type in `ApplicationSurface`, `useMobileApplicationComputer` | DS-002, 003 |

`pnpm check:module-cycles` also reports `components/mobile/applications` → `components/mobile/views` as a new edge inside an existing group. Accepted: the application host shows the phone's viewer; it makes no new pair. Implementation records it.

Collaborators come as arguments or props. One process-wide binding is added: the SDK's `WeakMap` from client to viewer line, the same as dictation's and the desktop URL's. It is set before `onBootstrapped`, so before a page can call `showComputerScreen`; a client without one is a normal case (standalone), and it hides no loop.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `showComputerScreen(client, element, computerId, { mode })` | One computer's screen | Unchanged signature | `computerId` | On the phone Control and a tap open the desktop viewer |
| `ComputerScreen.onModeChanged(listener)` → unsubscribe | Same | Called after every mode change, by the page or because the user gave the computer back | - | New; also on the desktop, so that one code path serves both |
| `ApplicationBootstrapProvider.createComputerViewer()` | The host's viewer | The line to it, or `null` (standalone) | - | As `createVoiceInput()` |
| Event `computer-viewer` of `ApplicationSurface` and `ApplicationKeptPage` | One request | `{ page: { applicationId, iframeLaunchId, pagePath }, request, reply(update) }` | the launch | `reply` belongs to its frame and does nothing once the frame is gone, so no method is threaded through three components |
| `useMobileApplicationComputer({ currentId, launch, stateId })` | The open view | `handle(call)`, `view` (read-only) | `viewId` | |
| `navigation.applicationComputerOpen`, `openApplicationComputer()`, `closeApplicationComputer()` | The route entry | Closing walks back over full screen too, or replaces with the application when there is no entry below | - | `openApplications()` uses it as well |
| `MobileDesktopViewer` props `target`, `title`, `firstMode?` | One desktop | | `DesktopTarget` | |
| `DesktopTarget` `{ kind: 'application-computer', streamUrl }` | A computer through its application's page | `desktopStreamUrl` adds `mode` only | the address | It holds the page pass: never `access_token` beside it (two credentials: 401), never logged, only its `kind` |
| `applicationComputerStreamUrl(endpoints, pagePath, computerId)` in `applicationHostTransport.ts` | Same | Every URL under a page path has its home there | path and ID | |
| `usePictureZoom` option `area: { stage, keyboardHeight, lastTouched }` | The desktop viewer's picture | See DS-005 | - | Without it (`ImageViewer`) nothing changes |
| `useVncSession.cancelTouch(identifier)`, `scrollAt(point, dx, dy)` | noVNC's input | Forget a finger without a click; scroll | the finger | No effect in View only |

## Interface Boundary Check

| Interface | Singular? | Identity explicit? | Selector risk | Action |
| --- | --- | --- | --- | --- |
| `DesktopTarget` | Yes | Yes, by kind | Low | - |
| Request and update messages | Yes | Yes | Low | - |
| `ComputerScreen` | Yes | Yes | Low | - |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| Node access (server) | The two routes for a phone | DS-001 | Extend |
| Application contract and SDK | Messages, hosted screen | DS-002, 003 | Extend |
| Application host (web) | Request up, reply down, the phone's view | DS-002, 003, 006 | Extend |
| Desktop viewing (web) | Viewer, stream, zoom, touch, keyboard room | DS-002, 004, 005 | Extend |

## Draft File Responsibility Mapping

The first pass is the same as the final one below; nothing moved. `N/A` as a second table.

## Reusable Owned Structures Check

| Repeated logic | Shared file | Area | Why shared | Redundant removed? | Overlap removed? | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| Pinch start and move | `usePictureZoom.ts` | Desktop viewing | View and Control move the same picture | Yes | Yes | A touch recogniser for Control |
| Mode type | contracts | Contract | Page side and message | Yes | Yes | - |

## Shared Structure Tightness Check

| Structure | One meaning per field? | Redundant removed? | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| Request, update | Yes | Yes (`status.available: false` dropped) | Low | - |
| `DesktopTarget` | Yes | Yes | Low | - |

## Final File Responsibility Mapping

See the next-but-one section; each row names the one concern of its file. New files: `application-computer-viewer.ts` (messages), `hosted-computer-screen.ts` (which picture shows; pure, testable without noVNC), `useMobileApplicationComputer.ts` (the open view), `useControlTouchGestures.ts` (whose finger), `useKeyboardHeight.ts` (what the keyboard takes).

## Applied Patterns (If Any)

A small state machine in `hosted-computer-screen.ts` (`inline`, `hosted`, `away`, `ended`); request and reply over `postMessage`, as dictation. Nothing else.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility after the change | Must not contain |
| --- | --- | --- | --- |
| `contracts/src/application-iframe-contract.ts` | Modify | Message pair, validators, creators; `ApplicationComputerScreenMode` | |
| `sdk/src/application-client-transport.ts`, `index.ts` | Modify | Mode type from contracts, exported as before | |
| `sdk/src/application-computer-viewer.ts` | Add | The line to the host's viewer; `offerComputerViewer`, `computerViewerOf` | Inline rules |
| `sdk/src/hosted-computer-screen.ts` | Add | Inline or hosted | noVNC, `window` |
| `sdk/src/computer-screen.ts` | Modify | Chooses plain or hosted; noVNC; the tap layer's DOM | Rules |
| `sdk/src/computer-screen-session.ts` | Modify | `onModeChanged` | |
| `sdk/src/application-startup/{application-bootstrap-provider,studio-iframe-bootstrap-provider,standalone-same-origin-bootstrap-provider,application-startup-coordinator}.ts` | Modify | `createComputerViewer`, offered before `onBootstrapped`, disposed with the page | |
| `server/src/api/security/phone-permissions.ts` | Modify | Two entries; the comment | |
| `server/src/api/websocket/application-page-computer-desktop.ts`, `server/src/api/rest/application-page-computers.ts` | Modify | Comments only ("owner-only") | |
| `autobyteus-android/app/src/main/java/org/autobyteus/mobile/ui/DesktopFullScreenController.kt` | Modify | One comment: the viewer's name | |
| `server/src/application-computers/*`, `desktop-streams/*` | Keep | | |
| `web/components/applications/ApplicationIframeHost.vue` | Modify | Checks and hands on the request with its reply | |
| `web/components/applications/ApplicationSurface.vue` | Modify | The current page, shared with dictation; adds `pagePath` | Presentation checks for the viewer |
| `web/components/applications/fullMode/ApplicationKeptPage.vue` | Modify | Passes the event on | |
| `web/components/mobile/applications/MobileApplicationHost.vue` | Modify | Mounts the viewer over the page, keyed by `viewId`, title = application's name; counts it as covering the page | Message handling |
| `web/composables/mobile/useMobileApplicationComputer.ts` | Add | The open view | Stream, route writing |
| `web/composables/mobile/useMobileNavigation.ts` | Modify | `computer`, full screen over it, `closeApplicationComputer` | |
| `web/components/mobile/MobilePairedShell.vue` | Modify | Gives target and title to the viewer | |
| `web/components/mobile/views/MobileNodeDesktop.vue` → `MobileDesktopViewer.vue` | Rename/Move, Modify | Props; picture as a box; **Fit** in both modes; zoom kept when the mode changes, back to fit when full screen changes; keyboard height | Application facts |
| `web/components/mobile/views/MobileNodeDesktopClipboard.vue` → `MobileDesktopViewerClipboard.vue` | Rename/Move | Unchanged | |
| `web/localization/messages/{en,zh-CN}/mobileNodeDesktop.ts` → `mobileDesktopViewer.ts`, both `index.ts` | Rename/Move | Keys `mobile.desktopViewer.*`; texts unchanged | |
| `web/composables/useDesktopConnection.ts` | Modify | First mode, once | |
| `web/composables/useVncSession.ts` | Modify | `cancelTouch`, `scrollAt`, log without the URL | |
| `web/composables/usePictureZoom.ts` | Modify | Fixed area, box, shared pinch | noVNC, touch ownership |
| `web/composables/mobile/useControlTouchGestures.ts` | Add | Two fingers in Control | noVNC internals |
| `web/composables/mobile/useKeyboardHeight.ts` | Add | What the keyboard takes | |
| `web/utils/desktopStreamClient.ts` | Modify | Target kind with its given address | Page paths |
| `web/utils/application/applicationHostTransport.ts` | Modify | A computer's stream address under a page path | |
| `web/stores/applicationHostStore.ts` | Modify | One comment: what `controlsMenuOpen` covers on the phone | |
| `web/components/fileExplorer/viewers/ImageViewer.vue`, `web/components/workspace/tools/DesktopTile.vue` | Keep | | |
| `applications/computer-desk/src/frontend/app.ts`, `README.md` | Modify | Mode buttons follow `onModeChanged` | |
| Documents: `server/docs/design/node_access_model.md`, `server/docs/features/remote_access.md`, `server/docs/modules/computers.md`, `web/docs/{application-bundle-iframe-contract,applications,remote_access}.md`, `docs/custom-application-development.md`, `sdk/README.md`, `GLOSSARY.md` | Modify | See Guidance | |

Tests are named in Guidance.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `web/composables/mobile/` | Off-Spine Concern | Yes | Low | Phone-only composables already live here |
| `sdk/src/` | Mixed Justified | Yes | Low | Small flat package; the new files sit beside dictation's and the screen's |

## Derived Layering (If Useful)

`N/A`: the existing layers hold (contract, SDK, host component, composable, utility).

## Legacy Removal Policy (Mandatory)

- Obsolete paths and files in this scope: the old viewer's names; the log of the stream URL
- Compatibility wrappers, dual paths or fallbacks kept: `None`. A host without a viewer (the desktop, a standalone page) uses the inline picture for its own sake, not for age

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced by |
| --- | --- | --- |
| Names `MobileNodeDesktop*`, `mobile-node-desktop*`, `mobile.nodeDesktop.*` | They name one of two subjects | `MobileDesktopViewer*`, `mobile-desktop-viewer*`, `mobile.desktopViewer.*` |
| `redactRemoteAccessWebSocketUrl` in `useVncSession.ts` | It cannot hide a page pass; no URL is logged any more | Log of kind and mode. The function stays: `FileExplorerStreamingService` uses it |
| `resetZoom()` in the mode switch | The zoom must survive it (sign in: zoom in View only, then Control) | Fixed area in `usePictureZoom` |
| Tests that pin the refusal (NAS-71) | The decision changed | Tests of the new rule |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| A flag in the start payload saying "viewer available" | Simple to read | Rejected | The payload is validated strictly; older pages would refuse to start |
| A version check of the SDK in the host | Older pages | Rejected | They never ask; nothing to check |
| Old locale keys or test IDs beside the new | Fewer edits | Rejected | Renamed together |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| An application | `const screen = showComputerScreen(client, element, id, { mode: "view" }); takeOver.onclick = () => screen.setMode("control"); screen.onModeChanged(showButtons);` | `if (onPhone) …` in the application | DEC-006: one call everywhere |
| Settling noVNC when a second finger lands | It was given finger 7: made-up touches -1 to -4 start, then 7 and all four end | One made-up touch: a real click at the top left corner; ending a finger noVNC never saw: it throws and loses the next tap | Both measured |
| Hosted screen | `setMode('control')`: close inline, `open(control)`; on `closed`: open inline in `view`, tell the listeners | Keeping both streams, or telling the page before the inline picture is back | REQ-008 |

Hosted screen in full (`available()` is read at each opening of the inline picture and each `setMode`):

| State | `setMode('control')` | `setMode('view')` | Tap on the picture | `close()` | Ends by itself |
| --- | --- | --- | --- | --- | --- |
| inline, host has a viewer | → hosted, Control | nothing (already view) | → hosted, View only | ended | ended, `onEnded` |
| inline, host has none | inline Control | inline View only | no layer | ended | ended, `onEnded` |
| hosted | nothing | ask the host to close; `closed` brings the inline picture back | – | ask the host to close; ended | – |
| away (page hidden, inline stream closed) | nothing | nothing | – | ended | – ; page visible → inline |

A screen created with `mode: "control"` starts in the hosted state when the host has a viewer.

## Change / Refactor Sequence

1. Rename the viewer (files, test IDs, locale keys), no behavior change; its own commit.
2. Viewer: target, title and first mode; `usePictureZoom` fixed area and box; `useControlTouchGestures`; `useKeyboardHeight`; the log line. This already improves Computers (UC-011).
3. Contract messages and the SDK, with the sample application.
4. Web host: request up, `useMobileApplicationComputer`, route, mounting.
5. Server list entries with the changed tests and `node_access_model.md`.
6. The other documents, the phone probe case, the whole flow.

No temporary seams remain.

## Key Tradeoffs

- **AutoByteus's viewer rather than keyboard and zoom inside each page.** An improvement reaches every application at once, and a typed password never passes through the page's code. The cost: the user leaves the page's layout while he controls.
- **One stream at a time, by handing over rather than sharing.** Each hand-over is a reconnect (about a second), as every mode switch already is. While the old one closes there can be two for a moment, which the limit allows.
- **Two-finger tap = right click goes away in Control** (noVNC's own gesture). Long press remains the right click. REQ-006 gives two fingers to the picture.
- **No "user action" check for opening.** Opening gives the page nothing; the user sees it at once and can go back.

## Risks

- noVNC's gesture code changes with an upgrade: AC-005 in the durable probe.
- The node already shows three other screens: the hand-over's short overlap can meet the limit of four. The viewer then says "Too many viewers" with **Retry**; in the page it is the page's `too-many-screens`. Accepted: rare, and it recovers.
- Android's web view untried (ASM-001): API/E2E.
- `refreshViewport` runs at each size of the picture while pinching (A-10): cheap (a scale), fluent in the prototype.

## Design Walk (Mandatory)

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 | Pass | |
| UC-002 | Pass | |
| UC-002, a second `open`, or the page is covered | Pass | `closed` at once, inline picture back |
| UC-003, from full screen | Pass | Back leaves full screen, then the viewer |
| UC-003, the page closes the view during full screen | Fixed | Two entries to leave: `closeApplicationComputer()` walks back over both |
| UC-004, both fingers in one event | Fixed | noVNC saw none: only a finger it was given is settled |
| UC-005, landscape (844 px wide, 289 px stage, keyboard 200 px) | Fixed (AR-001) | The picture stays 289 px high in 89 px of room, a field at 70 % moves to the middle of that room, two fingers move the picture; closed again it fits at factor 1 |
| UC-004, landscape: Control connects, the status row grows (stage 294 → 289 px) | Fixed (AR-001) | Factor stays 1: two fingers still scroll the computer. Before: 1.017 |
| UC-004, zoomed to 2 in View only, then Control | Pass | Factor stays 2 |
| UC-011, landscape: full screen left (390 → 289 px) | Fixed (AR-001) | Fitted, nothing cut off. Before: 1.35 |
| UC-006 | Pass | |
| UC-007, phone removed | Pass | The paired shell goes, the viewer with it |
| UC-007, Phone Access off | Fixed | The viewer stays with its existing "not allowed" message, as in Computers; AC-007 now says so |
| UC-007, reload of `/mobile` with `computer=1` | Fixed | The entry is entered and no view is held: it is closed |
| UC-007, the application stopped, the node restarted, the page reloaded | Fixed (AR-003) | The entry is removed once, then the view ends; the application's message shows, not the list |
| UC-008 | Pass | View only on return |
| UC-009, UC-010 | Pass | No answer, no change |
| UC-011 | Pass | |
| UC-013 | Pass | Hidden: no `onEnded`; visible: a new inline stream in View only; a computer that has gone meanwhile ends as usual |
| UC-012 | Pass | Only two routes are added; 4404 for another application's computer |
| Overlap check, dependencies, inventory | Pass | |

## Guidance For Implementation

- Reproduction to start from: `evidence/prototype/prototype.patch` (apply with `git apply -C0` in a scratch worktree; replace `PHONE_REACHABLE_HOST`; `a986-proto.mjs` drives it). Learn from its touch code; do not ship it.
- **Zoom with a fixed area:** with the option set, sizes, positions and resizes are the area's (a `ResizeObserver`, not window `resize`: A-10), and the zoom survives the gesture layer's absence. The rule for sizes is DS-005's table. Read the keyboard's height before the stage's new size is used, so that one frame does not fit the picture into the small room. Without the option nothing changes for `ImageViewer`.
- **Gestures:** capture-phase, non-passive listeners on the whole stage, not on noVNC's canvas (a strip in portrait). Decide once per sequence at 12 px.
- **Keyboard:** only while the keyboard bridge has focus; the clipboard sheet keeps its own handling.
- **Tap layer:** a transparent element over the inline picture in the SDK's own wrapper, only while the host has a viewer and the picture is in View only; no text and no accessible name (the application's own Take over is the accessible way). Remove the wrapper with the screen.
- **Logs:** no code of ours logs the page path, the stream URL or typed text (AC-010). `useVncSession.ts:106` logs the error of a failed setup, whose text can name the address: log the error's name only.
- **Documents:** `node_access_model.md`: NA-7 ("never its computers"), NAS-71 (works with the page pass; its own application's computers only), NAS-73's last item, the lines that call the computers the owner's, the page pass paragraph's "(the page's computers stay the owner's)"; NAS-69 stays refused but loses "no phone screen shows computers yet"; NAS-77 and 78 stay. `server/docs/features/remote_access.md` lines 75, 79, 83: the phone list. `computers.md` "Routes (owner-only …)". `web/docs/remote_access.md` "Node desktop on the phone": both targets, two fingers, keyboard; line 348: what stays refused. `application-bundle-iframe-contract.md`: the message pair. `custom-application-development.md` and the SDK README: `onModeChanged`, and what happens on the phone. `applications.md`: "Stays on the computer" no longer names the page's computers. `GLOSSARY.md`: desktop viewer.
- **Tests to change:** `server/tests/unit/node-access/node-route-permissions.test.ts` (NAS-70/71), `server/tests/unit/api/websocket/app-pages/application-page-computer-desktop.test.ts` (first case), the e2e tests over the phone list; `MobileNodeDesktop.spec.ts` (renamed), `tests/e2e/phone/mobile-run-settings-cases.mjs` (test ID).
- **Tests to add:** contract validators; `hosted-computer-screen` and the viewer line (into the SDK's test script); `useMobileApplicationComputer`, `useControlTouchGestures`, `useKeyboardHeight`; the four rows of DS-005's table with the landscape numbers of the walk (`usePictureZoom`), and the viewer in landscape: Control connects, full screen left; one step back when the page goes while the viewer is open; the inline picture over a hidden and visible page; first mode, fixed area, target URL, log line; a durable phone probe case for UC-001 to UC-007 with the sample application, beside `mobile-applications-781-cases.mjs`. A server test that a phone pass gets its own application's computer and not another's or a kept one, and that removing the phone closes the stream.
- **For the whole flow later:** real computer: `tickets/done/computers-for-applications-752/probes/api-l13-packaged-app-computer-desk.mjs`; phone apps: `tickets/done/autobyteus-781-applications-on-phone/evidence/api-e2e/{native-apps-node.mjs,ios-run.sh,android-step.mjs}`.
- Never touch the user's running node, app or data; test nodes in their own folder and `HOME`.
