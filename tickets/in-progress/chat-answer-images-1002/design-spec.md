# Design Spec — chat-answer-images-1002

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements: `SR-001`, approved by the Solution Designer within the direction, user informed (2026-12-29)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-29): `references/design-principles.md`, project `DESIGN.md`
- Conflicts between the project's and the general principles: none

Paths below are under `autobyteus-web/` unless they say otherwise.

## Current-State Read

`MarkdownRenderer` can already resolve pictures through a resolver, but only file previews pass one. A conversation passes none, so a path becomes the picture's address unchanged. The loader for protected pictures (`useAuthorizedObjectUrlMap`) publishes only when all have loaded and starts over on every change. The feed follows the latest message only on component updates, and a picture that arrives later makes it stop following. Evidence: INV-01 to INV-07.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 8 source files and one new composable, their specs, two docs, one probe module; all in the web app, within existing owners.
- Architectural risk: `Low`
- Risk rationale: no change to the server, a route, a permission, stored data or a cross-boundary shape. The existing resolver contract gains one refusal reason. The loader and the feed keep their owners. A working prototype passed the phone and desktop-window cases, the typecheck and the cycle check.
- Escalation trigger: return a `Design Impact` if the real desktop window cannot load a picture from the node's route (AC-003), if any server change looks necessary, or if the follow rule breaks an existing feed behavior that the five named tests do not cover.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| INV-01 to INV-03 | The path is used as an address; also for another node's run | One resolver, given by the run view |
| INV-04, INV-06, INV-07 | All-at-once and parallel both show nothing for about 7 s | Read one after another, publish each |
| INV-05, INV-09 | A scroll event caused by a growing picture stops the following | Only an upward move stops it |
| INV-13 | No new folder cycle | Imports as listed below |

## Intended Change

The run view tells its messages how to load a picture: by the node's existing file route, or not at all when the run is on another node. The loader shows each picture as it arrives. The feed stays at its latest message when a picture grows.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005; the conversation's picture resolver, the map loader, the feed's follow rule, their tests and docs.
- Derived consumers: `useAuthorizedObjectUrlMap` is also used by `MediaSegment.vue:119`; its result keeps its three fields, so `MediaSegment` is not edited. It gains one-by-one arrival.
- Deliberately left alone: the server; `useAuthorizedObjectUrl` (single source); `MarkdownPreviewer` and its resolver; the feed's earlier-page and input-intent code; `CollaborationMessagesPanel.vue`; `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: FU-001 to FU-004.

## Terminology

- **Remote run**: a run another node runs; decided by `remoteRunFileNode` (existing word).
- **Following**: the feed stands at its latest message and stays there. Same word as `useOwnSendFollow`. No glossary entry is needed: it is not a domain word.
- Code names say `image`, as the existing `MarkdownImageResource` family does.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Target Production Path | Spine |
| --- | --- | --- | --- |
| UC-001 | Changed | message text → resolver: `managed` → loader reads with the key in the header → object URL → `<img>` | DS-001 |
| UC-002 | Changed | the same; no phone credential, so the loader gives the route's address directly and the browser reads it | DS-001 |
| UC-003 | Refactored | as UC-002, no longer from disk (DEC-005) | DS-001 |
| UC-004 | Changed | picture grows the content → follow rule | DS-002 |
| UC-005 | Changed | resolver: `blocked`, `other-node`; nothing is read | DS-001 |
| UC-006 | Passing through | resolver: `direct`, address as written | DS-001 |
| UC-007 | Passing through | `MarkdownPreviewer`'s own resolver; `MediaSegment` → the same loader | DS-001 from the loader on |

## Relevant Supplemental Task Artifacts

`evidence/prototype-source.patch` (reference, not to be applied as it is) and `evidence/reproduction-phone-cases.patch` (start from it). Inventory: investigation notes.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, small
- Triggers: *Responsibility overload* fires for `AgentConversationFeed.vue` (495 of 500 non-blank lines; the follow rule would push it over). Response: move the follow rule to its own composable. *Ownership overlap* was checked below. *Data contract* does not fire: `MarkdownImageResourceResolution` is an in-memory type of one app.
- Deliberate deviations: `None`
- Root cause: `Missing Invariant`: the run view never told its messages how their file paths load.
- Refactor needed now: `Yes`, only the follow rule's move
- Intentional deferrals: none

## Data Contract / Persisted Data

`Not Affected`: nothing stored or exchanged changes shape. Decision: `Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to 003, 005 to 007 | - | message text | picture on screen, or icon + name | `MarkdownRenderer` |
| DS-002 | Bounded Local | UC-004 | DS-001 at the picture on screen (the feed around it) | the content's height changes, or a scroll | the feed at its latest message, or left where the reader is | `useLatestEdgeFollow` |

**DS-001:** `AgentEventMonitor (provides imageResourceResolver) -> segment -> MarkdownRenderer -> useMarkdownSegments -> resolver -> useAuthorizedObjectUrlMap -> GET /rest/node-files/content -> <img>`

**DS-002:** `ResizeObserver / component update / scroll event -> useLatestEdgeFollow -> the feed's guarded scroll write`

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
- Now: uses the resolver prop (line 50); resets every picture's src on each change (lines 74-86)
- After: uses the prop, else the run view's resolver; changes a src only when it differs

useAuthorizedObjectUrlMap (composables/useAuthorizedObjectUrl.ts; existing, modified)
- Decides: when a listed source is read again
- Holds: one read per source, its object URL, its error
- Now: any change drops all; publishes when all are done
- After: per source; see the rules below

useLatestEdgeFollow (composables/workspace/useLatestEdgeFollow.ts; planned, moved out of the feed)
- Decides: whether the feed follows its latest message
- Holds: following, latestEdgeTop
- Starts: one ResizeObserver on the content
- Does not own: the guarded scroll write (the feed's writeScrollTop), unseen activity, earlier pages, input intent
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

**Follow** (`useLatestEdgeFollow`)

1. Within 40 px of the bottom: following; `latestEdgeTop` is the current scroll position.
2. A scroll that ends further away stops the following only when the position is above `latestEdgeTop`: the reader moved up. Growth below never stops it.
3. When the content's height changes, or the component updates (once per frame, as today): if following, record the edge when near the bottom, else scroll to the bottom.
4. The write to the bottom records `latestEdgeTop` as well.

Shape:

```ts
useLatestEdgeFollow(feed: Readonly<{
  container: () => HTMLElement | null;
  content: Readonly<Ref<HTMLElement | null>>;
  writeScrollTop: (write: (el: HTMLElement) => void) => void; // the feed's guarded write
}>): {
  following: Readonly<Ref<boolean>>;
  readPosition: (el: HTMLElement) => void;  // on a scroll event
  scrollToLatest: () => void;
  follow: () => void;                       // following, then to the bottom after the next tick
}
```

`hasUnseenActivity` stays in the feed and is cleared when `following` becomes true.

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
| Follow the latest message | same | `AgentConversationFeed.vue:256-265, 426-431` only | Move to `composables/workspace/`, beside `useOwnSendFollow.ts` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason |
| --- | --- | --- | --- | --- |
| 1 | "These paths are on another node" | file links (`useEventMonitorFilePreview`), attachments, pictures | One owner | All ask `remoteRunFileNode` |
| 1 | Decoding an absolute path or `file:` address | links; pictures (planned) | One owner | The new exported function; the prototype had it twice |
| 1 | Resolving a picture's address | `MarkdownPreviewer.vue:33`; `resolveConversationImage` | Separate owners | Different input and rule: a document's folder in a workspace against a node path. "Previews may show files outside the workspace" would change only the first |
| 1 | Protected reads into object URLs | single loader, map loader (same file) | Separate owners | The single one has a reload number and progress (`:29-34`); both read through `fetchAuthorizedResourceBlob` |
| 1 | Scrolling to the latest message | feed; `useOwnSendFollow` | One owner | `useOwnSendFollow` calls the feed's follow, now `useLatestEdgeFollow.follow` |
| 2 | — | — | Nothing new | — |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| `AgentEventMonitor.vue` | `conversationImage.ts`, `windowNodeContextStore` | DS-001 | Allowed |
| `MarkdownRenderer.vue` | `remoteRunFile.ts` (`useRunViewFiles`) | DS-001 | Allowed; `UserMessage.vue:93` already does |
| `remoteRunFile.ts` | `markdownImageResource.ts` (type only) | DS-001 | Allowed |
| `conversationImage.ts` | `markdownImageResource.ts` (type), `nodeFileContent.ts`, `absoluteFilePathAction.ts` | DS-001 | Allowed |
| `AgentConversationFeed.vue` | `useLatestEdgeFollow.ts` | DS-002 | Allowed |
| `MarkdownRenderer.vue` | `remoteRunFileNode`, node stores | — | Forbidden: the renderer stays generic; the run view decides |
| any web file | the picture's path as an address | — | Forbidden |

Cycle check disposition (INV-13): the two review notes are new imports inside folder groups that are already cyclic; no pair or group grows. Accepted. The new composable is not in that run: rerun `pnpm check:module-cycles` on the committed change.

Collaborators arrive by Vue's provide and inject (`RUN_VIEW_FILES_KEY`). Outside a run view there is none and pictures stay as written, which is today's behavior and correct there. No new process-wide binding.

## Interface Boundary Mapping

| Interface | Subject | Accepted Identity | Notes |
| --- | --- | --- | --- |
| `RunViewFiles.imageResourceResolver` | pictures of this run view | the source as written in the message | Same type as the renderer's prop |
| `absolutePathOfMarkdownDestination` | a Markdown destination | raw text | One answer: path or null |
| `useLatestEdgeFollow` | one scrolling feed | container and content elements | Combines position, edge and observer; not a forwarder |

All singular, explicit identity, ambiguity risk low.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `utils/eventMonitorFilePaths/conversationImage.ts` | Add | `resolveConversationImage` |
| `utils/eventMonitorFilePaths/absoluteFilePathAction.ts` | Modify | Export `absolutePathOfMarkdownDestination`; the link function uses it |
| `utils/markdownImageResource.ts` | Modify | `blocked` reason `'other-node'` |
| `composables/remoteRuns/remoteRunFile.ts` | Modify | `RunViewFiles` gains `imageResourceResolver`; its comment says so |
| `composables/useAuthorizedObjectUrl.ts` | Modify | The map loader's rules above |
| `composables/workspace/useLatestEdgeFollow.ts` | Add | The follow rule |
| `components/workspace/agent/AgentConversationFeed.vue` | Modify | Uses it; a `ref` on the content element; must end shorter than 511 lines |
| `components/workspace/agent/AgentEventMonitor.vue` | Modify | Provides the resolver |
| `components/conversation/segments/renderer/MarkdownRenderer.vue` | Modify | Resolver from the prop, else the run view; `src` changed only when it differs |
| Text, Think, InterAgentMessage, SystemTaskNotification segments; `MediaSegment.vue`; `MarkdownPreviewer.vue`; `useMarkdownSegments.ts`; `nodeFileContent.ts`; `useOwnSendFollow.ts` | Keep | On the spines, unchanged |
| `tests/e2e/phone/mobile-file-open-cases.mjs` | Modify | Cases `MSP-1002-1`, `MSP-1002-2`, and the module's header list |
| Specs beside the changed files | Add / Modify | See Guidance |
| `docs/content_rendering.md` | Modify | The sentence that rendering a message never "fetches bytes" (about line 100), the "Workspace-Relative Images" bullet that conversations keep browser behavior (about line 370), and a short section on conversation pictures |
| `docs/remote_access.md` | Modify | The phone's conversation (from line 24): pictures by path, one by one, another node's run |

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Reading a conversation picture from disk by its path as address | DEC-005 | the node's file route |
| `refresh` in `useAuthorizedObjectUrlMap`'s result | Dead: its two users (`MarkdownRenderer.vue:59`, `MediaSegment.vue:119`) do not take it | — |
| The follow state and functions in `AgentConversationFeed.vue` | Moved | `useLatestEdgeFollow.ts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision |
| --- | --- | --- |
| Disk path in the desktop app, route elsewhere | The desktop works today | Rejected: two paths for one capability |

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Address | `![a](/tmp/my%20chart.png)` → `<rest>/node-files/content?path=%2Ftmp%2Fmy%20chart.png` | The key in the address |
| Two pictures, the first shown, the text still growing with a third | List grows by one: the first two stay, the third is read | Dropping all and starting over |
| A picture grows the feed by 400 px while following | Position not above the edge: still following, scroll to the bottom | "More than 40 px away, so the reader left" |

## Change Sequence

1. Reproduction cases (red). 2. Path function, resolver, run view, renderer. 3. Loader. 4. Move the follow rule with no behavior change, specs green; then change the rule. 5. Docs. 6. Cases green.

## Key Tradeoffs

- One by one instead of parallel: the same total time, the first picture much sooner. On a fast link the difference is small.
- The desktop app now needs its node to show a picture. Without its node it shows no conversation at all.

## Risks

- UNK-1: the real desktop window is unproven until AC-003.
- A file rewritten at the same path during one session may keep showing its old picture in a desktop window until the page reloads (browsers reuse a picture they already show). Reading from disk has the same limit by the same reasoning; not tested.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, 002, 003 through DS-001, with 404 and 403 | Pass | The loader keeps going after an error (rule 2) |
| UC-004, following and scrolled up; run switched in the same feed | Fixed | Rule 4 added: a new run's bottom replaces the old edge |
| UC-005 | Pass | — |
| UC-006, `//host` | Pass | Rule 1 names `//` first, since it looks like an absolute path |
| UC-007 | Pass | `MediaSegment` keeps its three fields |
| Overlap check | Fixed | Path decoding has one owner |
| Dependencies, inventory, removals | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `evidence/reproduction-phone-cases.patch` (command in the investigation notes). The fix must turn both cases green. That alone is not enough: the cases assert only that the pictures show. Arrival times, the feed's position, the scrolled-up reader, the missing file and the other node's run are recorded in their output, not asserted. The final cases must assert them (AC-004, 006, 007, 008, 009), with the missing file between two that exist.
- The prototype is a reference. It differs from this design in: names (`picture` → `image`), the decoding written twice, the follow rule inside the feed, and an inline type import.
- Five tests in `AgentConversationFeed.spec.ts` put the reader at 100 px in a feed that never stood at its bottom. Their setup is not something a reader can do. Let them stand at the bottom (600), then move up; keep what they assert.
- Unit tests to add: resolver (absolute, encoded space, `file://`, Windows path, `//host`, web, `data:`, relative, other node); loader (order, each published on arrival, one error among others, list grows, source removed, credential change, late answer, unmount); renderer (run view's resolver, prop wins, shown `src` untouched); follow rule (growth, moving up, new run).
- Probe: register the browser's error line for the deliberately missing file as expected. I assume it is why the whole probe said "Fail" in my runs.
- Rebuild the phone bundle first: `autobyteus-web/dist-mobile` in this worktree holds a prototype build.
- Do not commit `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` (build output in this worktree).
- Verify AC-003 in an isolated desktop instance (`TESTING.md`, "Isolated desktop instance"). Never use or restart Ryan's running app.
