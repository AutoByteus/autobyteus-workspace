# Design Spec — chat-answer-images-1002

## Solution And Approval Basis

- Current solution revision ID: `SR-004`
- Approved requirements: `SR-004`, approved by the Solution Designer within the direction, user informed (2026-12-29)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-29): `references/design-principles.md`, project `DESIGN.md`
- Conflicts between the project's and the general principles: none

Paths below are under `autobyteus-web/` unless they say otherwise.

## Current-State Read

`MarkdownRenderer` can already resolve pictures through a resolver, but only file previews pass one. A conversation passes none, so a path becomes the picture's address unchanged. The loader for protected pictures (`useAuthorizedObjectUrlMap`) publishes only when all have loaded and starts over on every change. The feed follows the latest message only on component updates, and a picture that arrives later pushes it off. Evidence: INV-01 to INV-07.

`SR-002` is implemented (`aeb4407e0d`). Its resolver, its use of the node's route and its loader passed API/E2E and stay. Its follow rule failed (CR-1, CR-2) and was replaced by `SR-003`, implemented in `9e53dc45b7` and proven for AC-001 to AC-013. `SR-004` changes one thing on it: how the feed learns that a finger is up (CR-3).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: against the base about 9 source files and 3 new small ones, their specs, three docs, one probe module; all in the web app, within existing owners. `SR-004` changes one handler of the feed.
- Architectural risk: `Low`
- Risk rationale: no change to the server, a route, a permission, stored data or a cross-boundary shape. The feed keeps its own rules from the base; it gains one call, and hears the end of a touch at another element. The new part is one measured step, proven on the real phone page in Chromium and WebKit, and with a real finger on iOS 26.1 in a standalone page.
- Escalation trigger: return a `Design Impact` if a picture does not have its full height in the step that puts it in, on any engine; if the phone page on iOS jumps under a finger or in a glide (AC-013); or if the feed's original spec needs a change.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| INV-01 to INV-03 | The path is used as an address; also for another node's run | One resolver, given by the run view |
| INV-04, INV-06, INV-07 | All-at-once and parallel both show nothing for about 7 s | Read one after another, publish each |
| INV-05, CR-1 | From a height change or a scroll event nobody can tell a picture from a section a person opened | Act on the arrival itself, which our own code makes; leave the follow rule alone |
| INV-14, INV-15 | A picture that is loaded first has its full height in the step that puts it in | Measure, put in and correct in one step |
| INV-16 | iOS drops a correction under a finger and ends a glide at one | A picture that needs a correction waits for rest |
| INV-20, INV-21 | A touch ends at the element it began on, which may be off the page by then | The feed listens for the end there |
| INV-13, INV-18 | No new folder cycle | Imports as listed below |

## Intended Change

The run view tells its messages how to load a picture: by the node's existing file route, or not at all when the run is on another node. The loader reads one after another. Each picture is loaded off the page and then put in at its full size, and in that same step the feed corrects its place.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005 and UC-008; the conversation's picture resolver, the map loader, how a picture is put on the page, the feed's place at that moment, where the feed hears the end of a touch (`handleTouchStart` and the two listeners in its template), their tests and docs.
- Derived consumers: `useAuthorizedObjectUrlMap` is also used by `MediaSegment.vue:119`; its result keeps its three fields, so `MediaSegment` is not edited. It gains one-by-one arrival.
- Deliberately left alone: the server; `useAuthorizedObjectUrl` (single source); `MarkdownPreviewer` and its resolver; the feed's follow rule and earlier-page code, and the rest of its input-intent code, as on the base (what `handleTouchEnd` and `handleTouchCancel` do; `touchmove`, which is lost in the same way and which no picture waits for); other content that arrives late (web pictures, message media); `CollaborationMessagesPanel.vue`; `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Also written: a design case in `docs/design-cases.md` (Case 92; `SR-004` adds one point, written with this revision).
- Follow-ups: FU-001 to FU-006.

## Terminology

- **Remote run**: a run another node runs; decided by `remoteRunFileNode` (existing word).
- **Place**: what the person sees in the feed and where it stands on the screen. Not a domain word, so no glossary entry.
- **Rest**: no finger on the feed and no scroll for 150 ms.
- Code names say `image`, as the existing `MarkdownImageResource` family does.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Target Production Path | Spine |
| --- | --- | --- | --- |
| UC-001 | Changed | message text → resolver: `managed` → loader reads with the key in the header → object URL → `<img>` | DS-001 |
| UC-002 | Changed | the same; no phone credential, so the loader gives the route's address directly and the browser reads it | DS-001 |
| UC-003 | Refactored | as UC-002, no longer from disk (DEC-005) | DS-001 |
| UC-004 | Changed | picture loaded → the feed keeps its place while it is put in | DS-002 |
| UC-005 | Changed | resolver: `blocked`, `other-node`; nothing is read | DS-001 |
| UC-006 | Passing through | resolver: `direct`, address as written | DS-001 |
| UC-007 | Passing through | `MarkdownPreviewer`'s own resolver; `MediaSegment` → the same loader | DS-001 from the loader on |
| UC-008 | Passing through | the opened section grows the content; nothing reacts to that. A picture that arrives later: DS-002 | DS-002 |

## Relevant Supplemental Task Artifacts

`evidence/SR-003-prototype-source.patch` (reference, on commit `42a378b5cf`; not to be applied as it is) and `evidence/SR-003-phone-probe.mjs` (the failing cases and the added ones). Inventory: investigation notes.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, small
- Triggers: *Behavior by absence* fired in `SR-002`: the follow rule derived "a picture arrived" from a height change, and "the reader left" from a scroll direction. Response: the code that puts the picture in says so. *Ownership overlap* was checked below. *Data contract* does not fire: `MarkdownImageResourceResolution` is an in-memory type of one app.
- Deliberate deviations: `None`
- Root cause: `Missing Invariant`: the run view never told its messages how their file paths load.
- Refactor needed now: `No`; the follow rule's move is undone
- Intentional deferrals: none

## Data Contract / Persisted Data

`Not Affected`: nothing stored or exchanged changes shape. Decision: `Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to 003, 005 to 007 | - | message text | picture on screen, or icon + name | `MarkdownRenderer` |
| DS-002 | Bounded Local | UC-004, UC-008 | DS-001 at `MarkdownRenderer`, when it puts a picture in | a picture is loaded | the picture on the page and the person's place unchanged | `provideKeepPlace` |

**DS-001:** `AgentEventMonitor (provides imageResourceResolver) -> segment -> MarkdownRenderer -> useMarkdownSegments -> resolver -> useAuthorizedObjectUrlMap -> GET /rest/node-files/content -> useLoadedImages (loaded off the page) -> DS-002 -> <img>`

**DS-002:** `MarkdownRenderer.keepPlace(image, change) -> provideKeepPlace: wait for rest when it must -> measure -> change -> measure -> correct scrollTop`

## Ownership Map

```text
resolveConversationImage (utils/eventMonitorFilePaths/conversationImage.ts; planned)
- Decides: how a picture address in a conversation loads: direct, managed or blocked
- Holds / creates / starts / publishes: none
- Used by: DS-001, through AgentEventMonitor
- Does not own: whether the run is remote (remoteRunFileNode); the route's address (nodeFileContentUrl); path decoding (absoluteFilePathAction)

AgentEventMonitor (components/workspace/agent/AgentEventMonitor.vue; existing, modified)
- Now: provides refuseRemoteRunPath to its messages (line 125)
- After: also provides imageResourceResolver, made from the window's bound node and peerRunNode (line 107)

MarkdownRenderer (components/conversation/segments/renderer/MarkdownRenderer.vue; existing, modified)
- Now: sets a picture's src when its address is there, after the next tick (lines 70-96, 183-189)
- After: puts a picture in only when it is loaded; a new one through keepPlace, one already shown at once and in the flush that drew the message
- Holds: which addresses are already on the page

useLoadedImages (composables/useLoadedImages.ts; planned)
- Decides: whether an address is loading, loaded or failed
- Holds: one Image per address while the message names it
- Publishes to: its caller, once per address
- Does not own: where the address comes from (useAuthorizedObjectUrlMap); putting it on the page

useAuthorizedObjectUrlMap (composables/useAuthorizedObjectUrl.ts; existing, modified in SR-002; unchanged by this revision)
- Decides: when a listed source is read again
- Holds: one read per source, its object URL, its error

provideKeepPlace / useKeepPlace (composables/workspace/useKeepPlace.ts; planned)
- Decides: whether a picture that is put in needs a correction, when it may be made, and how large it is
- Holds: the pictures that wait for rest
- Starts: one interval, only while something waits
- Does not own: whether the feed is at its latest message, whether a finger is on it (the feed's isNearBottom and activeTouch, passed in); following, unseen activity, earlier pages, input intent

AgentConversationFeed (components/workspace/agent/AgentConversationFeed.vue; existing, modified)
- Now: uses useLatestEdgeFollow
- After: the base's file, plus a ref on the content element, one call of provideKeepPlace, and the end of a touch heard at the element it began on
- Decides: whether a finger is on it (activeTouch), the one holder of that fact
```

## Rules

**Resolver** (`resolveConversationImage(source, { restBaseUrl, onOtherNode })`)

1. `source` starts with `//`, or is neither an absolute path nor a `file:` address with an absolute path: `direct`, the source as written.
2. `onOtherNode`: `blocked`, reason `other-node`.
3. Otherwise `managed` with `nodeFileContentUrl(restBaseUrl, path)`.

The path comes from one new exported function in `absoluteFilePathAction.ts`, `absolutePathOfMarkdownDestination(raw): string | null`: trim, decode a `file:` address or a percent-encoded path, normalize; null when it is not an absolute path. `resolveEventMonitorMarkdownFileDestination` uses it too, so the decoding exists once; its three answers (`not-file`, `valid`, `invalid-file`) stay as they are. No file-type filter for pictures: the browser decides what it can show.

**Loader** (`useAuthorizedObjectUrlMap`)

1. A source that needs no key is published at once, in the same call (as today).
2. Protected sources are read one after another in listed order; each is published, or its error is, when its read ends.
3. A new list keeps the sources it still names, drops and revokes the others, and reads the new ones.
4. A changed credential drops and revokes everything and starts again.
5. An answer that arrives for a dropped source or an old credential is ignored, and no object URL is made for it.
6. On unmount everything is revoked and nothing more is read.
7. `refresh` leaves the result (dead: no caller). A failed source is read again only after a credential change or a new mount, as today.

**Putting a picture in** (`MarkdownRenderer`, `useLoadedImages`)

1. Each address the message names is loaded with an `Image` that is not on the page. The object is kept as long as the message names the address, so the browser has the picture when the message is drawn again.
2. Loaded, and not on the page yet: `keepPlace(image, change)`, separately for **each** `<img>` that names it. A picture named twice needs both.
3. Loaded, and already on the page before: put in at once, without `keepPlace`. This runs in the flush that drew the message (`flush: 'post'`), before anything measures it.
4. Failed: no `src`, `data-markdown-image-error="load-failed"`, as for a failed read.
5. A `change` that runs later first checks that its `<img>` still names that address.

This holds for every use of the renderer's managed pictures. A file preview has no feed around it, so its `keepPlace` only makes the change. There a large picture now shows once it is complete instead of growing line by line.

**Keeping the place** (`provideKeepPlace`)

1. A picture needs a correction when the feed is at its latest message (`isNearBottom`), or when its top is above the top of the view. Every other picture is put in at once and opens in place.
2. It waits for rest when it is above the view, or when the feed is at its latest message and a finger is on it. Rest: the finger is up, and three checks 50 ms apart find the same `scrollTop`.
3. At rest every waiting picture that is still connected is judged again by rule 1 and put in.
4. The correction: read the bottom of the content on the screen, make the change, read it again, add the difference to `scrollTop`. Less than 1 px is the browser's rounding and is left. Where the browser has corrected the place itself, the difference is 0.
5. It writes `scrollTop` directly, not through the feed's guarded write: that one pauses loading earlier pages, and a correction never moves the feed toward its top.
6. On unmount nothing waits any more.

**A finger on the feed** (`AgentConversationFeed`, SR-004)

1. In `handleTouchStart`, after its guard, `handleTouchEnd` and `handleTouchCancel` are added to `event.target` for `touchend` and `touchcancel`, each with `once`. The browser sends the end of a touch to that element, also when it is no longer on the page.
2. The template's `@touchend` and `@touchcancel` go. So one lift is heard once, whether the element is still there or not. A second finger on the same element adds nothing (same function).
3. What the two handlers do stays. No second flag for the finger, and no timer that guesses its end.

```ts
type KeepPlace = (image: Element, change: () => void) => void;
provideKeepPlace(feed: Readonly<{
  container: () => HTMLElement | null;
  content: () => HTMLElement | null;
  isAtLatest: (container: HTMLElement) => boolean;
  isTouched: () => boolean;
}>): void;
useKeepPlace(): KeepPlace; // outside a feed the change is just made
```

## Off-Spine Concerns

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `nodeFileContentUrl` | DS-001 | resolver | the route's address (reused) |
| `remoteRunFileNode` | DS-001 | `AgentEventMonitor` | whether the run is remote (reused) |
| `fetchAuthorizedResourceBlob` | DS-001 | loader | the read with the key in the header (reused) |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Resolve a picture | `utils`, `composables`, `components` | `utils/markdownImageResource.ts`, `useMarkdownSegments.ts:189` | Reuse, one new reason |
| Read a node file by path | same | `utils/fileExplorer/nodeFileContent.ts:20` | Reuse |
| Decode a path or `file:` address | same | `absoluteFilePathAction.ts:137, 173-209` | Extend: export the decoding |
| Give the run view's file rule to messages | same | `RUN_VIEW_FILES_KEY`, `remoteRunFile.ts:21` | Extend |
| Keep the place when content above changes | same | `captureAnchor` / `restoreAnchor` in the feed: per row, for an earlier page | Create new: here the picture and the line are in the same row, so a row's top does not move |
| Load a picture off the page | same | none | Create new |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason |
| --- | --- | --- | --- | --- |
| 1 | "These paths are on another node" | file links (`useEventMonitorFilePreview`), attachments, pictures | One owner | All ask `remoteRunFileNode` |
| 1 | Decoding an absolute path or `file:` address | links; pictures (planned) | One owner | The new exported function; the prototype had it twice |
| 1 | Resolving a picture's address | `MarkdownPreviewer.vue:33`; `resolveConversationImage` | Separate owners | Different input and rule: a document's folder in a workspace against a node path. "Previews may show files outside the workspace" would change only the first |
| 1 | Protected reads into object URLs | single loader, map loader (same file) | Separate owners | The single one has a reload number and progress (`:29-34`); both read through `fetchAuthorizedResourceBlob` |
| 1 | Staying at the latest message | the feed's follow rule; `provideKeepPlace` | Separate owners | The feed decides what follows a new or longer message, by its own state; `provideKeepPlace` only undoes the shift of the picture it puts in, by geometry. "Opening Thinking ends the following" (FU-006) would change only the first |
| 1 | "At the latest message", "a finger is on the feed" | feed; `provideKeepPlace` | One owner | The feed's `isNearBottom` and `activeTouch` are passed in |
| 1 | Keeping the place | `restoreAnchor`; `provideKeepPlace` | Separate owners | A row that must be found again after a page of history was put before it, against one synchronous change |
| 1 | A picture failed | loader (the read), `useLoadedImages` (not a picture) | Separate owners | Different facts; the renderer shows both the same way |
| 2 | — | — | Nothing new | — |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `AgentEventMonitor.vue` | `conversationImage.ts`, `windowNodeContextStore` | DS-001 | Allowed |
| `MarkdownRenderer.vue` | `remoteRunFile.ts` (`useRunViewFiles`) | DS-001 | Allowed; `UserMessage.vue:93` already does |
| `remoteRunFile.ts` | `markdownImageResource.ts` (type only) | DS-001 | Allowed |
| `conversationImage.ts` | `markdownImageResource.ts` (type), `nodeFileContent.ts`, `absoluteFilePathAction.ts` | DS-001 | Allowed |
| `AgentConversationFeed.vue`, `MarkdownRenderer.vue` | `useKeepPlace.ts` | DS-002 | Allowed |
| `MarkdownRenderer.vue` | `useLoadedImages.ts` | DS-001 | Allowed |
| `MarkdownRenderer.vue` | `remoteRunFileNode`, node stores | — | Forbidden: the renderer stays generic; the run view decides |
| any web file | the picture's path as an address | — | Forbidden |

Cycle check disposition (INV-13, INV-18): the review notes are new imports inside folder groups that are already cyclic; no pair or group grows. Accepted, also for `MarkdownRenderer.vue` -> `composables/workspace`. Rerun `pnpm check:module-cycles --ticket` on the committed change.

Collaborators arrive by Vue's provide and inject (`RUN_VIEW_FILES_KEY`, and the key inside `useKeepPlace.ts`). Outside a run view there is none and pictures stay as written; outside a feed nothing scrolls that must be kept. Both are correct there. No new process-wide binding.

## Interface Boundary Mapping

| Interface | Subject | Accepted Identity | Notes |
| --- | --- | --- | --- |
| `RunViewFiles.imageResourceResolver` | pictures of this run view | the source as written in the message | Same type as the renderer's prop |
| `absolutePathOfMarkdownDestination` | a Markdown destination | raw text | One answer: path or null |
| `KeepPlace` | one picture in one feed | the `<img>` and its change | Combines rest, measuring and correcting; not a forwarder |
| `useLoadedImages` | one address | the address as it goes into `src` | Turns two DOM events into one state |

All singular, explicit identity, ambiguity risk low.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `utils/eventMonitorFilePaths/conversationImage.ts` | Add | `resolveConversationImage` |
| `utils/eventMonitorFilePaths/absoluteFilePathAction.ts` | Modify | Export `absolutePathOfMarkdownDestination`; the link function uses it |
| `utils/markdownImageResource.ts` | Modify | `blocked` reason `'other-node'` |
| `composables/remoteRuns/remoteRunFile.ts` | Modify | `RunViewFiles` gains `imageResourceResolver`; its comment says so |
| `composables/useAuthorizedObjectUrl.ts` | Modify | The map loader's rules above |
| `composables/workspace/useKeepPlace.ts` | Add | `provideKeepPlace`, `useKeepPlace` |
| `composables/useLoadedImages.ts` | Add | Loading pictures off the page |
| `composables/workspace/useLatestEdgeFollow.ts` and its spec | Remove | Replaced by the feed's own rule on the base, and `useKeepPlace.ts` |
| `components/workspace/agent/AgentConversationFeed.vue` | Modify | The base's file, a `ref` on the content element, one call; SR-004: the end of a touch |
| `components/workspace/agent/__tests__/conversation-view/AgentConversationFeed.spec.ts` | Restore | The base's file, unchanged |
| `components/workspace/agent/AgentEventMonitor.vue` | Modify | Provides the resolver |
| `components/conversation/segments/renderer/MarkdownRenderer.vue` | Modify | Resolver from the prop, else the run view; puts pictures in by the rules above |
| Text, Think, InterAgentMessage, SystemTaskNotification segments; `MediaSegment.vue`; `MarkdownPreviewer.vue`; `useMarkdownSegments.ts`; `nodeFileContent.ts`; `useOwnSendFollow.ts` | Keep | On the spines, unchanged |
| `tests/e2e/phone/mobile-file-open-cases.mjs` | Modify | Cases `MSP-1002-1` to `MSP-1002-3`, and the module's header list |
| `docs/agent_execution_architecture.md` | Modify | The sentence on `useLatestEdgeFollow` (about line 1231) goes; the feed's rule is the base's |
| Specs beside the changed files | Add / Modify | See Guidance |
| `docs/content_rendering.md` | Modify | The sentence that rendering a message never "fetches bytes" (about line 100), the "Workspace-Relative Images" bullet that conversations keep browser behavior (about line 370), and the section "Pictures In A Conversation": its last sentence names `useKeepPlace` and the wait for rest. SR-004: nothing to add |
| `docs/remote_access.md` | Modify | The phone's conversation (from line 24): pictures by path, one by one, another node's run |

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Reading a conversation picture from disk by its path as address | DEC-005 | the node's file route |
| `refresh` in `useAuthorizedObjectUrlMap`'s result | Dead: its two users (`MarkdownRenderer.vue:59`, `MediaSegment.vue:119`) do not take it | — |
| `useLatestEdgeFollow.ts`, its `ResizeObserver` and `latestEdgeTop` | They guess the cause of a change (CR-1) and hold no reading position (CR-2) | the feed's rule on the base; `useKeepPlace.ts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision |
| --- | --- | --- |
| Disk path in the desktop app, route elsewhere | The desktop works today | Rejected: two paths for one capability |

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Address | `![a](/tmp/my%20chart.png)` → `<rest>/node-files/content?path=%2Ftmp%2Fmy%20chart.png` | The key in the address |
| Two pictures, the first shown, the text still growing with a third | List grows by one: the first two stay, the third is read | Dropping all and starting over |
| A picture above the reader is 220 px tall | The content's bottom moves down 220 px; `scrollTop` + 220; the line has not moved | Watching the height afterwards and asking whether the reader left |
| A finger lifts after the text under it was written anew | The element that was touched tells the feed | A listener on the feed alone, which hears nothing; or a timer |
| A person opens "Thinking" at the latest message | Nobody reacts | "The content grew, so scroll to the bottom" |

## Change Sequence

For `SR-004`, on the implemented `SR-003`: the feed's handler and template, then its spec, then the phone checks. Done before, on `SR-002`: 1. Restore the feed and its spec from the base (`1b88350f44`) and remove `useLatestEdgeFollow.ts` with its spec. 2. `useLoadedImages`, then the renderer. 3. `useKeepPlace`, then the feed's one call. 4. Specs, cases, docs.

## Key Tradeoffs

- One by one instead of parallel: the same total time, the first picture much sooner. On a fast link the difference is small.
- A picture is shown when it is complete, not while it loads. In return the text never moves for it.
- A picture above the reader can wait as long as they keep scrolling. If they reach its place meanwhile, they see its name until the page is still for 150 ms.
- The desktop app now needs its node to show a picture. Without its node it shows no conversation at all.

## Risks

- iOS: AC-013 was proven on the phone page in a simulator; `SR-004` was not run there yet (AC-014). A real iPhone was not used (UNK-2).
- The renderer waits for the browser to load each picture. A browser that did not reuse it in the same step would show it one step later, uncorrected. Measured in Chromium and WebKit for PNG and SVG; the phone page showed all five formats, but their size in that step was not measured for JPEG, GIF and WebP.
- A file rewritten at the same path during one session may keep showing its old picture in a desktop window until the page reloads (browsers reuse a picture they already show). Reading from disk has the same limit by the same reasoning; not tested.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, 002, 003 through DS-001, with 404 and 403 | Pass | The loader keeps going after an error (rule 2) |
| UC-004: at the latest message; scrolled up; a finger down; a glide; unmounted while waiting | Fixed | The wait for rest was added after INV-16; waiting pictures that are gone are dropped |
| UC-004: the same picture named twice | Fixed | Rule 2 names each `<img>` (INV-17) |
| UC-004: the message is drawn again while a picture waits | Pass | The old `<img>` is no longer connected; the new one is put in by rule 2 |
| UC-008: opened, scrolled down in it, its own pictures arrive | Pass | — |
| UC-001, UC-004: the finger lifts after the text under it was written anew; the system takes the touch over; two fingers on one element or on two | Fixed | "A finger on the feed" was added after CR-3. With two fingers the first lift ends the wait, as on the base |
| UC-004: the feed goes away while a finger is down | Pass | The handlers then only set values and one timer that finds nothing |
| UC-005 | Pass | — |
| UC-006, `//host` | Pass | Rule 1 names `//` first, since it looks like an absolute path |
| UC-007 | Pass | `MediaSegment` keeps its three fields |
| Overlap check | Fixed | Path decoding has one owner |
| Dependencies, inventory, removals | Pass | — |

## Guidance For Implementation

- **For `SR-004`:** the change is in `evidence/SR-004-touch-end-prototype.txt` (three lines, tried and taken back). To prove:
  - a new spec for the feed: touch a node inside it, remove the node, end the touch on it with `touchend` and with `touchcancel`; a picture that waits is put in. With the node still there: put in once. The first two fail without the change. The base's `AgentConversationFeed.spec.ts` stays unchanged, so this goes in a file of its own.
  - `evidence/API-06-17-r2-phone-probe.mjs --case=API-16` in Chromium, and `evidence/API-16-ios-touch/` on iOS (gestures rest and swipe), each also with a picture above a reader who swiped up on the text being written.
  - AC-006, 007 and 013 need no full new run: nothing they use changes except when the finger counts as up. One round each on iOS with the drag is enough.
- The points below were for `SR-003` and are done; they stay for reference.
- Reproduction to start from: `evidence/SR-003-phone-probe.mjs`, run from the repository root after `pnpm -C autobyteus-web build:mobile-web`: `node <file> --worktree=$PWD --out=<fresh dir> --case=<API-06|API-07|MORE>`. API-06 and API-07 fail on `42a378b5cf`; all must hold in both engines.
- The prototype is a reference. It differs from this design in names (`useLoadedPictures` -> `useLoadedImages`).
- The feed's spec from the base must pass **unchanged**. That is the proof that the follow rule is the old one.
- Unit tests: `useKeepPlace` (at the latest, above, visible, below, finger down, moving, two waiting, disconnected, unmounted, browser already corrected); `useLoadedImages` (loaded, failed, dropped, asked again); renderer (a new picture goes through `keepPlace`, one drawn again does not, named twice, not a picture). The test environment loads no images: give it a stand-in for `Image` in the tests, not a branch in the code.
- Durable phone cases: extend `MSP-1002-*` with a line below arriving pictures, measured on the screen, and with "Thinking" opened at the latest message. They run in Chrome only, where the browser corrects the place itself, so they cannot prove AC-007: the WebKit run of the probe does.
- AC-013 needs the phone page on an iOS simulator with a real drag and fling. `evidence/SR-003-ios-touch-check/` shows how (generate with `xcodegen`, start `server.mjs`, `xcodebuild test`). Create and delete your own simulator.
- Rebuild the phone bundle before any check: `autobyteus-web/dist-mobile` holds a prototype build.
- Do not commit `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` (build output in this worktree).
- Verify AC-003 in an isolated desktop instance (`TESTING.md`, "Isolated desktop instance"). Never use or restart Ryan's running app.
