# Investigation Notes: autobyteus-986

## Investigation Meta

- Package identifier: `autobyteus-986-phone-app-computers`
- Repository mode: `Git`; worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers`, branch `codex/autobyteus-986-phone-app-computers`
- Base: `origin/personal` `5de16f128b`; finalization target `origin/personal`
- Bootstrap result: done; blocker: none
- Current solution revision ID: `SR-004`
- Authorities read: `references/requirements-engineering.md` (2026-12-27); `references/design-principles.md` and the project's `DESIGN.md` (2026-12-28)
- Status: requirements and architecture investigation complete

## Initial Request And Clarifications

The Task text and its four comments (autobyteus-986). The user: "when I'm operating on the phone using the application… and the agent create a computer, then on the desktop I can take over… But on the phone I cannot do that… I cannot take over, I cannot see it." Direction: investigate first; what a phone may see and control is the user's decision; new screens or wording need his approval; no release without his word.

## Existing Use Cases And Supported Product Paths

| UC ID | Current path | Evidence |
| --- | --- | --- |
| UC-001 | Page → `client.computers.list()` → `GET /rest/application-pages/:applicationId/:pageToken/computers`; a phone gets 403 `NODE_ROUTE_NOT_PERMITTED`, the SDK reports `COMPUTERS_UNAVAILABLE`, both applications then hide the screen | Reproduced; `phone-permissions.ts`; the applications' `screen-page.tsx` / `agent-screen.ts` |
| UC-010 | Same routes with the owner's credential; `computer-screen.ts` runs noVNC inside the page, `setMode('control')` reconnects with `?mode=control` | autobyteus-752 |
| UC-011 | `/ws/node-desktop` in `MobileNodeDesktop.vue`: View only by default, zoom in View only, Control with a keyboard bridge, clipboard, full screen | autobyteus-407, 432, 525, 739 |
| UC-012 | `/rest/computers`, `/ws/computers/...` owner-only (NAS-77/78); `studio-application-computer-service.ts` offers a page only computers whose run belongs to that application | Code; `node_access_model.md` |

## Relevant Codebase And Technical Facts

| Path | Fact | Implication |
| --- | --- | --- |
| `autobyteus-server-ts/src/api/security/phone-permissions.ts` | Lists what a phone may call; the two page-computer routes are absent on purpose | Two lines open them |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NAS-70/71 refuse a phone; NAS-72 to 74 describe the page pass `pp.<deviceId>.<mac>`; NA-8, NA-11 | Table and prose change |
| Page pass | Already carried by an application's page on a phone; it stands for the phone and ends with it | No new credential. An `access_token` beside it makes two credentials: 401 |
| `desktop-viewers.ts` | 4 streams per node, 2 per phone | The page's picture must pause |
| SDK `computer-screen.ts` | One noVNC per element, `setMode`, `onModeChanged` | Its interface can stay |
| `application-iframe-contract.ts` | Contract "4"; the start payload is validated strictly (`hasOnlyKeys`) | A capability cannot be put there; dictation's `watch`/`status` messages are the precedent |
| `useVncSession.ts` | Logs the stream URL; `redactRemoteAccessWebSocketUrl` hides only `access_token` | The page pass would be logged: REQ-010 |
| `usePictureZoom.ts` | CSS transform, View only | noVNC maps a touch by the canvas's box: Control needs the element itself resized |

### Why the limit exists

autobyteus-739 (its `FU-739-05`) and 752 wrote "phones come later" and followed the owner-only rule of `/rest/computers`. No security reason is recorded.

### Structural surfaces

Security boundary: present (two routes for a phone). Contract: present, additive (iframe messages, SDK). Persistence, deployment, migration: absent.

## Runtime, Probe, Or Reproduction Findings

All on an isolated node of this worktree with its own data folder and a paired phone; a real 1920x1080 desktop in a container of mine; prototype in `evidence/prototype/prototype.patch`.

| Scenario | Observation | Established | Implication |
| --- | --- | --- | --- |
| Today, phone size | 403 on `…/computers`; the page has no screen to show | Reproduced | UC-001 |
| Prototype, Chrome 390x844 | List, view, take over, zoom, tap, type, tick, sign in, landscape, give back; one stream open at a time | Measured | REQ-001, 004, 008 |
| Prototype, iPhone app (iOS 26.1 simulator, the app's real web view) | Take over, pinch, tap on the Email field, type "ryan@x.test", back | Measured | REQ-004 to 007; pictures in `evidence/prototype/iphone-take-over.png` |
| Tap after a pinch, noVNC alone | Lost 3 of 3 times: `_twoTouchTimeoutId` is never cleared after it fired | Reproduced | REQ-006; also today's Computers view |
| Telling noVNC to end a touch it never saw | Its handler throws and loses the next tap (iPhone: both fingers arrive in one event) | Reproduced | Hand over only a touch it was given |
| Settling noVNC with one made-up touch | A real click at the computer's top left corner | Reproduced | Four made-up touches can never become a gesture |
| Two fingers beside the picture | noVNC listens on its canvas only, a strip in portrait | Reproduced on iPhone | Gestures belong to the whole stage |
| iPhone keyboard | Lies over the page; the layout keeps its height | Reproduced | `visualViewport` gives the height left |

Limits of this evidence: the Android app was not tried. In the last Chrome run the taps arrived but missed the fields, because the desktop's window had been moved; typing was proven in Chrome with the version before, and in the iPhone app with the last one. No agent-created computer was used: the desktop was offered to the page by a stand-in in the prototype.

- Temporary diagnostics: all in the prototype; reverted from the worktree.
- Reproduction to start from: `evidence/prototype/prototype.patch` (`a986-proto.mjs` drives it).

## Architecture Investigation Findings

Read in this worktree at `5de16f128b` after the approval.

| ID | Source | Fact | Implication |
| --- | --- | --- | --- |
| A-1 | `autobyteus-server-ts/src/api/security/phone-permissions.ts:47-63, 84-86` | A phone's page may call everything under its page path except the two computer routes; the comment says "never its computers" | Two entries and the comment; no route logic |
| A-2 | `src/api/websocket/application-page-computer-desktop.ts` | Page token or pass is checked before the handler; the handler asks the ownership service; input filter by mode; closes 4400, 4404, 4429, 4502 with the same codes and reasons as `/ws/computer-desktop` | The phone's viewer can show these closes with its present messages (`desktopStreamClient.ts` `viewerStateForClose`) |
| A-3 | `src/desktop-streams/desktop-viewers.ts:6-43` | 4 streams per node, 2 per phone counted by `deviceId`, also for a page pass | A hand-over of two streams is allowed |
| A-4 | The node access gate (NA-11) | Closes a phone's open sockets by client identity on removal and when Phone Access goes off | REQ-003 needs nothing new for the page pass |
| A-5 | `ApplicationIframeHost.vue`, `useApplicationDictation.ts`, `application-voice-input.ts` | Dictation: page asks by message, host answers by message, both checked by source window, opaque origin, application and launch IDs; additive in contract "4"; the SDK keeps the service beside the client in a `WeakMap` | The pattern to follow |
| A-6 | `ApplicationSurface.vue` | Owns the descriptor with `pagePath`; the page counts while bootstrapped and still the wanted launch | It adds the page's identity and path to the request |
| A-7 | `ApplicationKeptPage.vue`, `MobileApplicationHost.vue` | The phone keeps one page, mounted and hidden while another screen shows; Configure is a route entry over it and marks the page covered (`host.setControlsMenuOpen`) | The viewer takes the same place and the same rule |
| A-8 | `useMobileNavigation.ts` | The only writer of the phone's route; `full=1` is the Computers view's full screen; back without an entry below goes to the parent | A key for the open computer; full screen valid there too |
| A-9 | `useVncSession.ts:104` | Logs the stream URL, hiding only `access_token` | Would log the page pass |
| A-10 | `useDesktopConnection.ts` | Opens every stream of its own in View only; its `ResizeObserver` on the screen element calls `refreshViewport`, which sends a window `resize` event | `usePictureZoom` returns to fit on window `resize`: with a resized picture element it must watch the stage instead |
| A-11 | `usePictureZoom.ts` | Used by the phone's Computers view and by `ImageViewer.vue`; its layer exists only in View only, and it resets when the layer goes | The zoom must survive the switch to Control for the desktop viewer only |
| A-12 | `computer-screen.ts`, `computer-screen-session.ts` | `setMode` reopens a stream; nothing tells the page of a mode it did not set | The page must hear that the computer was given back |
| A-13 | `ApplicationComputerScreenMode` (`application-client-transport.ts:22`) and `DesktopMode` (`desktopStreamClient.ts`) | The same two words in two packages | The message needs the type: the contracts package becomes the SDK type's one home |
| A-14 | `useMobileKeyboardScrollRestore.ts`, `useKeyboardResizesContent.ts`, `MobileNodeDesktopClipboard.vue` | Existing keyboard helpers: scroll restore for the run page, a viewport hint that iOS ignores, a row kept in view | None gives a viewer the height left above the keyboard |
| A-15 | `git grep` for `MobileNodeDesktop`, `mobile-node-desktop`, `mobile.nodeDesktop` | Used by `MobilePairedShell.vue`, the component, its clipboard, its spec, one e2e case, two locale files, `remote_access.md` and a comment in the Android app's `DesktopFullScreenController.kt:114` | The rename is contained |
| A-16 | Architecture review AR-001; a calculation of the new rule in Node (1920x1080 picture, 844 px wide stage) | Keeping the shown size gives factor 1.017 when the status row grows (294 → 289 px) and 1.35 when full screen is left (390 → 289 px). Fitting into stage height plus keyboard height and keeping the factor gives 1 in both; with a 200 px keyboard the picture stays 289 px high and a field at 70 % sits at 44 px of 89 px | The rule in `design-spec.md` DS-005 |
| A-17 | Architecture review AR-002: module check with stub files | `utils/desktopStreamClient.ts` → `utils/application/…` exits 1; the address built on the application side exits 0 | The target carries its address |
| A-18 | `computer-screen-session.ts:98-101` | A lost connection ends the inline picture for good | On a phone this happens at every lock: UC-013 |

Not found out by reading: whether a tap on a transparent layer over the SDK's picture opens the viewer inside the iPhone and Android apps (plain DOM; the prototype's click on the canvas was not proven). It is checked by AC-004.

## Supplemental Artifact Inventory

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/prototype/iphone-take-over.png` | How it looks on the iPhone | REQ-004 to 007 | Current | Approved, SR-001 |
| `evidence/prototype/landscape-full-screen.png` | Full screen, landscape | REQ-004 | Current | Approved, SR-001 |
| `evidence/prototype/prototype.patch` | Throwaway prototype, a source of facts, not the design | REQ-001 to 008 | Current | Not applicable |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| R-1 | Risk | noVNC's gesture code may change with an upgrade | AC-005 in the durable tests |
| U-1 | Unknown | The Android app's web view with two fingers and the keyboard | API/E2E, AC-002 |

## Notes For Architecture Design

Use one owner for two-finger gestures on the stage in both modes; no noVNC patch; close the viewer when its page goes away; a reopened phone page whose address still names a computer has no application page behind it yet.
