# Design Spec: your agents' computers on the phone

## Solution And Approval Basis

- Solution revision: `SR-004` (after architecture review ARCH-REV-001). Approved requirements: `SR-002`, by the user, 2026-12-29 (requirements-doc.md, Document Status)
- Supplement: the drawing `evidence/phone-computers.png`, approved with the word "Open" on the card's button
- User approval of the design: `Not required`. Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read, 2026-12-29: `references/design-principles.md`, `references/reality-check.md`, the repository's `DESIGN.md`
- Conflicts between project and general principles: none found

## Current-State Read

The desktop's Computers tab (`ComputersPanel.vue`) lists the open run's temporary computers and the kept ones from `managedComputersStore`. The phone's Computers view (`MobilePairedShell.vue:52-57`) is one viewer on the node's own desktop, and its ⋮ entry shows only when the node has one (`MobileRunTargetView.vue`, `showDesktop`). The viewer takes any `DesktopTarget`, and the stream client already knows `{ kind: 'computer' }`. The node refuses a phone because its routes are not on the phone list (`phone-permissions.ts`; NAS-69). So the parts exist; what is missing is the permission, a list on the phone and the way to it.

## Task Size And Architectural Risk (Mandatory)

- Size: `Medium`: the server's phone list, one new phone screen, one composable taken out of an existing panel, small changes to the navigation, the viewer's event and the card, one rule in the SDK, documents.
- Risk: `High`: it widens what a phone's credential may do (node access model NA-7, NAS-69, NAS-77).
- Escalation trigger: a need for another route on the phone list, a change to a stream's protocol, or a change to how long a computer lives.

## Intended Change

Three existing routes open to a paired phone. The phone's Computers becomes a list like the desktop's tab, and a row opens the phone's existing viewer. The card's button works on the phone.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006. Areas: `autobyteus-server-ts/src/api/security`, the phone's web screens, `ComputersPanel` (its list rule moves out), one fact in `managedComputersStore`, the frontend SDK's hosted screen, documents.
- Derived consumers: the list keeps its shape. New reader: the phone.
- Left alone: how long computers live; the desktop tab's look; the viewer's own controls; the messages between a page and its host; every other computer route.
- Follow-ups: FU-001, FU-002.

## Terminology

Glossary words as they are: temporary computer, kept computer (in texts: one that "stays"), node desktop, desktop viewer. The glossary's entries "Computer" and "desktop viewer" gain the phone.

## Use Cases And Production Paths (Mandatory)

| UC | Current path | Target path | Spines |
| --- | --- | --- | --- |
| UC-001 | ⋮ → viewer on the node desktop, or no entry | ⋮ → `MobileComputers` → `GET /rest/computers` → rows → tap → viewer | DS-001, DS-002 |
| UC-002 | 403 | viewer → `/ws/computer-desktop` → the computer; Back ends the stream | DS-002 |
| UC-003 | button hidden | card → route `computerId` → `MobileComputers` → viewer | DS-003 |
| UC-004 | desktop only | row's Start → `POST …/start` → list refreshed → Running | DS-004 |
| UC-005 | - | revocation → gate closes the phone's sockets → viewer "not allowed" | DS-005 |
| UC-006 | host's viewer closes → picture reopens → 4404 → "can't be shown" | the same → `removed` | DS-006 |
| UC-007 | owner only | the same, but for Start | DS-004 |
| UC-008 | as today | the same list rule from its own file | DS-001 |

## Task Design Health Assessment (Mandatory)

- Posture: `Feature`. Design issue found: `No`, but a second reader would copy a rule.
- Triggers that fire:
  - Ownership overlap / derived data: which computers a run shows, their order and titles are decided inside `ComputersPanel.vue` (`items`, `firstRank`, `settledComputerCalls`). Response: one composable, `useListedComputers`, read by both.
  - Several forms: a running, a stopped, a starting and an unknown computer behind one Open. Each is traced in DS-003.
  - Vocabulary: the viewer's `refused` event says less than `DesktopTile`'s `stream-ended`. Response: one event, `stream-ended`, on both.
- Refactor needed now: `Yes`, those two, small. Deviations: `None`. Deferred: none.

## Data Contract

No stored or exchanged shape changes. The phone reads the list the desktop reads (`ComputersView`, `computer-views.ts`). A shorter list for the phone was rejected: a second shape of one fact, to hide what the phone can already reach through runs and the computers' own screens. It holds no secret: `accessCode` has its own route, which stays the owner's.

Route query of `/mobile`, written only by `useMobileNavigation`:

| Key | Meaning | Example |
| --- | --- | --- |
| `screen=desktop` | Computers: the list | `?row=…&screen=desktop` |
| `computerId` | that computer's viewer, an entry above the list or the conversation. With no entry below (a reload, Android's restore), ← goes to the list | `…&screen=desktop&computerId=cmp_0a1b2c3d4e` |
| `nodeDesktop=1` | the node desktop's viewer. With no entry below, ← goes to the run, as today | `…&screen=desktop&nodeDesktop=1` |
| `full=1` | full screen, above either. With no entry below, ← goes to that viewer | as today |

`computer=1` keeps its meaning (an application's computer). Persisted data: `Not Affected`.

## Permission Decision

Added to the phone list: `GET /rest/computers`, `POST /rest/computers/:computerId/start`, `/ws/computer-desktop`. Everything else about computers, shared folders and the engine stays the owner's.

The node does not check whose run a computer belongs to, as for the desktop (NAS-68). A phone may open every run and every application of the node, so such a check would refuse nothing it cannot reach by opening the run. The screens show the open run's computers and the kept ones (REQ-001). `startKept` already refuses a temporary computer. Limits (4 per node, 2 per phone) and closing on revocation come from `DesktopViewers` and the gate, which every phone socket already passes.

## Data-Flow Spine Inventory

| ID | Scope | UC | Attached at | Chain | Governing owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-008 | - | ⋮ or tab → `MobileComputers` / `ComputersPanel` → `useListedComputers` → `managedComputersStore` → gate → `ComputerManager.list` → rows | `useListedComputers` (which and in what order) |
| DS-002 | Primary | UC-001, UC-002 | - | row → navigation → `MobileDesktopViewer` → `useVncSession` → gate → `ComputerManager.desktopTarget` → `DesktopViewers` → screen; `stream-ended` back to `MobileComputers` | `MobileDesktopViewer` |
| DS-003 | Primary | UC-003 | - | card → `navigation.openComputer(computerId)` → `MobileComputers` → viewer or list | `MobileComputers` |
| DS-004 | Primary | UC-004, UC-007 | - | row's Start → store `startComputer` → gate → `ComputerManager.startKept` → list again → row, or its note | `managedComputersStore` |
| DS-005 | Return-Event | UC-005 | DS-002 at gate | phone removed, or Phone Access off → `openSockets.close` → 4403 → viewer | node access gate |
| DS-006 | Primary | UC-006 | - | host's viewer closed, or page visible again → `createHostedComputerScreen` → picture reopens → 4404 → `removed` → page's words | `createHostedComputerScreen` |

### What `MobileComputers` decides (DS-001 to DS-003)

**From which answer.** Both tables decide only from an answer the phone asked for after he arrived at Computers, that is, after `MobileComputers` was mounted. The store lives as long as the page, so its list may be from his last look. The store holds the fact: `answerAskedAt`, when the answer it shows now (the list, or "could not be asked") was asked for. `MobileComputers` notes when it was mounted, starts `observe()`, which asks at once, and shows the checking text while `answerAskedAt` is earlier. ← works meanwhile. The node desktop's viewer needs no list and opens without waiting. A tap on a row decides at once: the row is from such an answer.

**When it asks.** While it is mounted and the page is visible: `MobilePairedShell` passes its `pageVisible`, as it does for Accounts, and `MobileComputers` stops observing while the page is hidden. When the page is back, it asks at once; what was shown stays until the answer. On the phone nothing else observes this store.

**No viewer key: the list.**
1. Until that answer, and the node desktop's: the checking text.
2. **One tap, on arrival only.** If he came to Computers at the list, and this first answer has no computer and the node desktop is available, the entry is replaced with `nodeDesktop=1`. This is decided once per mount. It never applies to a list he comes back to from a viewer, nor to one he is looking at: that list shows the node desktop's row.
3. Otherwise rows: `items`, then the node desktop when available, then an error row with Retry when the list or the node could not be asked. No rows and no error: the desktop's "no computers" text.

**`computerId`: that computer.**

| What the list says | Shown |
| --- | --- |
| no answer since he arrived | the checking text |
| ready, not listed, or the list could not be asked | the viewer; it says what goes wrong, or that the computer is gone |
| stopped, starting or stopping | the list (`toComputersList()`), where Start or the state stands |

A computer that is not listed is not asked for again: the answer was asked for after he tapped Open, and the card offers Open only after the computer was made.

An open viewer stays while its computer is `ready` or unknown. When its stream ends as `gone` or `disconnected`, the list is asked again; a listed computer that is no longer ready takes him to the list, and one that is gone leaves the viewer with its message, as the desktop's tile does.

**Back to the list.** `toComputersList()` leaves full screen first. Then it steps back when the list is the entry below (vue-router's `history.state.back`), else it replaces the entry, so the list is never there twice and one ← reaches the run. A call while one is still going back gets that walk, as `closeApplicationComputer()` does.

The viewer's title is `computerTitleOf` of the item, the last one known when it left the list, and "Computers" before the answer. The node desktop's is "Computers", as today.

A row: icon, title, state dot and word, "Temporary" when it is, and `›` or **Start**. Under it the download line while it starts with one, or the store's note (four running, or the node's message). Existing words only (`computers.state.*`, `computers.start`, `computers.temporary`, `computers.note.*`, `computers.download.*`). After Start the row turns to Running and a tap opens it.

### The ⋮ entry (REQ-003)

Always there for a run on the paired node, as the desktop's tab always is; hidden for a run on another node, as today. The menu then asks the node nothing.

### The card's button (REQ-005)

Text "Open" (`打开`), accessible name "Open computer" (`打开电脑`), on every device. On the phone it calls the navigation and is not offered for a run on another node, whose computers are not on this one. On the desktop it goes to the tab as today.

### The removal words (DS-006)

`createHostedComputerScreen` remembers whether this screen **was shown**. From then on `not-available` is reported as `removed`: an application's computer only goes from ready to being removed (`computer-temporary.ts`, `claimRemoval`), so one that was shown and is refused is gone. A new screen (Try again) starts anew. What counts as shown, for every way in:

| Way in | Shown from | After a removal |
| --- | --- | --- |
| the picture came into the page | the picture | `removed` |
| Take over, a tap on the picture or Maximize, before or after the picture came | the host's viewer closing | `removed` |
| a page that opens the screen in control on a phone | the same | `removed` |
| the picture never came and the host's viewer was never opened | never | `not-available`, with Try again, as today |

The page hears only that the host's viewer closed, not what it showed, and that is taken to mean it was shown. It is wrong in one case: a page opened a computer that was still starting, which the contract rules out ("Show a `ready` computer"). The user has then just read in AutoByteus's viewer that the computer is gone, and the page says the same. A computer that is there shows its picture as before, because the rule only changes the word for a refusal. No message between page and host changes. A page needs a rebuild with the new SDK to get it.

## Ownership Map

```text
useListedComputers (autobyteus-web/composables/useListedComputers.ts; planned)
- Decides: which computers belong in the open run's list, their order (first rank kept), title and Temporary mark; when a settled computer call asks for the list again
- Holds or writes: the first ranks, while mounted
- Creates / Starts: none; it observes the store
- Used by: DS-001 (ComputersPanel, MobileComputers)
- Does not own: the list (managedComputersStore), the node desktop's answer (useNodeDesktopAvailability)

MobileComputers (components/mobile/views/MobileComputers.vue; planned)
- Decides: list or viewer, by the tables above
- Holds: when it was mounted, whether the arrival is decided, the title last known
- Does not own: the stream and its words (MobileDesktopViewer), the route query (useMobileNavigation), start and its note (store)

ComputersPanel (existing, modified)
- Now: the list rule and the tiles. After: the tiles, the focus requests and the desktop app's link

managedComputersStore (existing, modified)
- Adds: answerAskedAt, written with every answer it takes, a list or an error; nothing else changes

useMobileNavigation (existing, modified): adds the two keys, openComputer(computerId), openNodeDesktop({ replace }), toComputersList() and openDesktopTarget
MobileDesktopViewer (existing, modified): `refused` becomes `stream-ended` with the DesktopStreamEnd
phone-permissions.ts (existing, modified): the three routes
createHostedComputerScreen (existing, modified): the removal rule
```

`useListedComputers({ includeKept })`: the panel passes "in the desktop app", as now; the phone passes `true`.

## Existing Capability Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| The list, polling, Start, notes, download | `managedComputersStore`, `computersClient` | `managedComputersStore.ts` | Reuse; one fact added, `answerAskedAt`. Its `controlled.follow` does nothing without the desktop app (`useControlledComputerNodes.ts`, `ensure`) |
| Titles | `computerTitleOf` | `utils/computerTitle.ts` | Reuse |
| A phone branch in shared conversation parts | `isMobileRemoteAccessRuntime` | `TurnFailureSegment.vue:172-174` | Same shape in the card |
| Is the run on another node | `useRemoteRun` | `composables/remoteRuns/useRemoteRun` | Reuse |
| Phone viewer | `MobileDesktopViewer` | same | Reuse |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What changes |
| --- | --- | --- | --- | --- |
| 1 | Which computers a run shows, order, title | `ComputersPanel.vue`, planned phone list | One owner: `useListedComputers` | Moved out of the panel |
| 1 | Whether the shown list is new enough to decide | `ComputersPanel.takeFocusRequest` (asks once more), `MobileComputers` | The fact has one owner, the store. The panel keeps its way: it is often open already when a request comes, and settles it for tiles | `answerAskedAt` |
| 1 | What a 4404 means | `viewerStateForClose` (AutoByteus's viewer), `createHostedComputerScreen` (a page) | Separate: the app speaks of any computer of the node, the SDK of one it has shown; they ship apart | None |
| 1 | Which routes a phone may call | `phone-permissions.ts` | One owner | None |
| 2 | Nothing new | | | |

## Dependency Rules

| From | To | Used by | |
| --- | --- | --- | --- |
| `MobilePairedShell` | `MobileComputers` (hands it `pageVisible`) | DS-001 | Allowed |
| `MobileComputers` | `useListedComputers`, `managedComputersStore`, `useNodeDesktopAvailability`, `useMobileNavigation`, `MobileDesktopViewer` | DS-001 to DS-004 | Allowed |
| `ComputersPanel` | `useListedComputers` | DS-001 | Allowed |
| `ToolCallIndicator` | `useMobileNavigation` (on the phone), `useRemoteRun` | DS-003 | Allowed |
| `MobileComputers` | `computersClient` | - | Forbidden: through the store |
| `useListedComputers` | anything under `components/` | - | Forbidden |
| `MobileRunTargetView` | `useNodeDesktopAvailability` | - | Removed |

Process-wide bindings added: `None`.

## Target File Mapping

| Path | Change | What |
| --- | --- | --- |
| `autobyteus-server-ts/src/api/security/phone-permissions.ts` | Modify | Three routes, and the comment "Never the node's computers" |
| `autobyteus-server-ts/src/api/rest/computers.ts`, `src/api/websocket/computer-desktop.ts` | Modify | Comments only: who may call |
| `autobyteus-web/composables/useListedComputers.ts` | Add | The list rule |
| `autobyteus-web/components/workspace/tools/ComputersPanel.vue` | Modify | Reads it |
| `autobyteus-web/components/mobile/views/MobileComputers.vue` | Add | The screen; a row file beside it if it grows |
| `autobyteus-web/components/mobile/MobilePairedShell.vue` | Modify | `MobileComputers` in place of the viewer, with `pageVisible` |
| `autobyteus-web/components/mobile/views/MobileDesktopViewer.vue`, `applications/MobileApplicationHost.vue` | Modify | `stream-ended`; the host checks the session on `not-allowed` |
| `autobyteus-web/components/mobile/runScreen/MobileRunTargetView.vue`, `MobileRunMenu.vue` | Modify | The ⋮ rule |
| `autobyteus-web/composables/mobile/useMobileNavigation.ts` | Modify | The keys, their steps back (Data Contract) and `toComputersList()` |
| `autobyteus-web/components/conversation/ToolCallIndicator.vue`, `localization/messages/{en,zh-CN}/workspace.ts` | Modify | The button |
| `autobyteus-web/demo/rest/index.ts` | Modify | `GET /rest/computers`: an empty list, so the demo opens its desktop as today |
| `autobyteus-application-frontend-sdk/src/hosted-computer-screen.ts`, `computer-screen-session.ts` | Modify | The rule; the end reasons' comment |
| `autobyteus-web/stores/managedComputersStore.ts` | Modify | `answerAskedAt` |
| `computersClient.ts`, `desktopStreamClient.ts`, `useDesktopConnection.ts`, `computer-manager.ts`, `desktop-viewers.ts` | Keep | On the spines, unchanged |
| `node_access_model.md` | Modify | NA-7; NAS-68, 69, 77, 78 |
| `autobyteus-server-ts/docs/features/remote_access.md` | Modify | Route Permissions: the phone's REST and WebSocket lists, and what is refused |
| `autobyteus-server-ts/docs/modules/node_desktop.md` | Modify | The sentence on where the desktop shows: the phone's Computers too |
| `docs/design-cases.md` | Modify | The case of AR-001 and AR-002 (written with this revision) |
| `GLOSSARY.md`, `autobyteus-web/docs/remote_access.md`, `docs/workspace_layout.md`, `autobyteus-server-ts/docs/modules/{computers,extensions}.md`, `docs/custom-application-development.md` | Modify | The phone, the word Open, the end reasons |

Tests that state today's rule, to change with it:

| Test | Today it says |
| --- | --- |
| `autobyteus-server-ts/tests/unit/node-access/node-route-permissions.test.ts:108-131` | the three routes are the owner's; the phone's computer routes are exactly the application page's |
| `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts`, case DSK-04 | a paired phone is refused |
| `MobileRunScreen.spec.ts:119-144`, `MobileRunMenu.spec.ts` (web, `components/mobile/runScreen/__tests__`) | the ⋮ menu without Computers |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs:1664` (MSP-08) | the ⋮ menu without Computers |
| `ToolCallIndicator.spec.ts` (web, `components/conversation/__tests__/conversation-view`) | no button on the phone |
| `autobyteus-web/tests/e2e/computers/computers-panel-probe.mjs:208, 287` | the texts "Open computer" and `打开电脑` |
| `MobileApplicationHost.spec.ts`, `MobileDesktopViewer.spec.ts` | the event `refused` |

## Removal Plan (Mandatory)

| Item | Replaced by |
| --- | --- |
| The list rule inside `ComputersPanel.vue` | `useListedComputers` |
| `refused` of `MobileDesktopViewer` | `stream-ended` |
| `showDesktop`'s question to the node, in the run screen | the run being on this node |
| The phone's exclusion in `ToolCallIndicator.vue:105-108` | the navigation |

Compatibility paths kept: `None`. A bookmarked `screen=desktop` opens the list, or the node desktop when that is all there is.

## Change Sequence

1. Phone list and its access tests. 2. `useListedComputers`, with the panel's existing tests green. 3. Navigation, viewer event, `MobileComputers`. 4. ⋮ and the card. 5. The SDK rule. 6. Documents.

Release, by the user's word: after the merge an AutoByteus beta, then the application SDK on npm as a patch, since its source changes. No stable release.

## Risks

- R-001: a computer's shared folders can be opened on its screen, so the phone now reaches files that `phone-file-access.ts` would not serve it. An agent started from the phone could already do that, and the user chose the desktop's behavior (DEC-001). Documented in NAS-69.
- R-002: a temporary computer may be gone after 30 minutes (DEC-004, FU-001). The viewer says so.
- R-003: the routes for a phone were read, not run. The node desktop's stream takes the same path (gate, `access_token`, `DesktopViewers`). Step 1 proves it first.

## Design Walk (Mandatory)

Walks marked "run" were run on the repository's own store, navigation and SDK module with the changes above, in a throwaway clone with a stubbed node: 13 cases of the tables, the reviewer's four of the SDK rule, and the 52 existing tests of the navigation, the store, the panel. All passed (`evidence/design-walk/`). Nothing was run on a phone or a real node.

| Walk | Result | What changed |
| --- | --- | --- |
| UC-001: node with only its desktop, one tap, ← | Pass, run (W1) | |
| UC-001: page reopened at that viewer, in full screen, or at the list; ← | Fixed, run (W2, W2b, W2c) | AR-001: ← goes to the run |
| UC-001: page reopened at a computer; ← twice | Pass, run (W2d) | |
| UC-001: node with both; the agent makes a computer after his first look | Fixed, run (W3) | AR-002: decided from an answer asked for since he arrived |
| UC-001: node with both; ← from a computer that was removed; the last computer goes while he looks at the list | Fixed, run (W4, W4b) | AR-001: one tap on arrival only |
| UC-001: the node can't be asked | Pass, run (W9) | |
| UC-001: page hidden for a minute, then back | Pass, run (W10) | AR-002: nothing asked while hidden |
| UC-002: Control, full screen, Back, phone locked | Pass | Full screen keeps the viewer's key |
| UC-002: a computer stops while he views it in full screen, opened from the list | Fixed, run (W8) | The list was there twice |
| UC-003: seen Stopped, running now | Fixed, run (W5) | AR-002 |
| UC-003: stopped, unknown, remote run | Pass; stopped run (W7) | |
| UC-004: four running; a temporary computer; a Start that fails later | Pass; the last as the tab does today (FU-002) | |
| UC-005 | Pass | |
| UC-006: picture shown first, Take over or a tap, locked meanwhile | Pass, run (S1, S4) | |
| UC-006: Take over before the picture; a page that opens in control | Fixed, run (S2, S3) | AR-003: the host's viewer closing counts as shown |
| UC-007: every other route | Pass | |
| UC-008: the panel, an application's computers, the demo | Pass | The list rule moves unchanged |
| Overlap, dependencies, inventory | Pass | |

## Guidance For Implementation

- Reproduction: `None`. `evidence/design-walk/` has the cases as a test file to start from, and the changes they ran on.
- AC-001 to AC-004 in a phone-size browser: the probe `mobile-applications-986-cases.mjs` gives the phone and the RFB screen, but its stand-in computers enter only the application's own service. `GET /rest/computers` and `/ws/computer-desktop` ask `ComputerManager`, so a stand-in must also enter there (list with a run of the stack, a state that changes, start, screen).
- For AC-002 and AC-004 use a real computer once.
