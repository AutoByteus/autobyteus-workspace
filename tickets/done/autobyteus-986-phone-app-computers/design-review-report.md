# Design Review Report

Paths are relative to the worktree root. `web/` = `autobyteus-web/`, `server/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001 with DEC-006 and DEC-007, approved by the user on 2026-12-28; UC-013 added in SR-004 by the Solution Designer within the user's direction, the user informed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `evidence/prototype/iphone-take-over.png`, `landscape-full-screen.png`, `prototype.patch`; `follow-ups.md`
- Relevant Solution Revision IDs: SR-001 to SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, the revision after ARCH-REV-001
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: code at `5de16f128b`; noVNC 1.7.0 as installed. `origin/personal` is two commits ahead with ticket documents of autobyteus-98 only, so there is no code drift. In this round I repeated the module check with the revised imports in a throwaway clone, and calculated the new zoom rule myself. Evidence for sections that did not change is carried from ARCH-REV-001. No product test suite and no app was run.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a phone's access grows, the published page contract and SDK grow, touch handling in a shared viewer changes. It holds.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's approval is `Not required`, with a reason; the requirements are approved.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. In an application on the phone the user sees, takes over and gives back a computer that this application's own agents created.
- Relevant existing behavior and evidence confirmed: Yes, at the lines cited in A-1 to A-18.
- Scope guardrail confirmed: Yes, all four parts.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity, if any: none in the requirements.
- Use cases missing from the design: none. Side paths looked for: iPad split layout, browser Forward into a closed view, a second `open`, reload, stop, restart, Phone Access off, removal.
- Statements about existing code the design relies on: opened; they hold.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | New | Pass | Pass | Pass | Confirmed | - |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | New | Pass | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-009 | New | Pass | Pass | Pass | Confirmed | - |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-012 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-013 | New | Pass | Pass: a lost connection ends the page's picture for good (`computer-screen-session.ts:98-101`) | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Two prototype pictures | Pass | Pass | Pass | Pass | Pass | - |
| `prototype.patch` | Pass | Pass | Pass | Pass: the design says facts, not code to apply. It still has the zoom rule that AR-001 replaced, so that part must not be copied | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Feature | - |
| Root-cause classification is explicit and evidence-backed | Pass | noVNC's gesture code read: `_twoTouchTimeoutId` is not cleared after it fired (`gesturehandler.js:393-433`) | - |
| Refactor decision is explicit | Pass | Rename with target and title; the zoom's fixed area | - |
| Refactor decision is supported | Pass | One viewer, no second one | - |

## Data Contract Verdict

| Record / Message | Fields | Identities And Lifecycle | Flows Walked | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Request `watch` / `open` / `close` | Pass | Pass: every `open` gets exactly one `closed` | Pass | Pass: an older host returns at an unknown event (`ApplicationIframeHost.vue:126`) | Pass | Pass |
| Update `available` / `closed` | Pass | Pass | Pass | Pass: the page gets its start message after the host counts it as bootstrapped, so `watch` is not dropped (`ApplicationIframeHost.vue:86-99`) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, In Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return/event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass: the viewer creates the composable, and its text names the owner | Pass |
| DS-005 | Bounded local | Pass | Pass | N/A | Pass | Pass: `useKeyboardHeight` gives the number, the zoom decides | Pass | Pass | Pass |
| DS-006 | Return/event | Pass | Pass | N/A | Pass | Pass: in DS-003's order, one owner | Pass | Pass | Pass |
| DS-007 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-008 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass, with a Low: the node is missing in DS-001's chain (AR-005) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Access gate and phone list | Pass | Pass | Pass | Pass | See "The two routes" below |
| `ApplicationComputerService` | Pass | Pass | Pass | Pass | - |
| `showComputerScreen` | Pass | Pass | Pass | Pass | - |
| `useVncSession` | Pass | Pass | Pass | Pass | `cancelTouch` and `scrollAt` are named actions |
| `useMobileNavigation` | Pass | Pass | Pass | Pass | Still the only route writer |

**The two routes (DS-001, UC-012): they hold.**
- The page pass counts only on application page paths, and a second credential beside it is refused (`node-access-gate.ts:35-101`).
- The handler offers only a ready computer whose run belongs to this application; a kept computer, a plain run's and another application's give 4404 (`studio-application-computer-service.ts:32-97`).
- `/rest/computers` and `/ws/computer-desktop` stay off the phone's list.
- Removing the phone or turning Phone Access off closes its open sockets. Stopping an application removes its computers, which ends their streams.
- The node's access log hides the page pass in these paths too (`redact-sensitive-url.ts`).

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Area Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Viewer, message pattern, covered rule, route entry, pinch | Pass | Pass | N/A | Pass | - |
| `useControlTouchGestures`, `useKeyboardHeight`, `useMobileApplicationComputer` | Pass | Pass | Pass | Pass | No holder of these decisions found in the code |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Which page is current | `ApplicationSurface.vue:347-352` | One owner | Pass | - |
| May AutoByteus act for the page | `useApplicationDictation.ts:49-54`; planned composable | Separate uses of shared facts | Pass | A change to the microphone rule would touch only dictation |
| Page's stream URL | `application-page-base-urls.ts:25-33`; `applicationHostTransport.ts` | Separate owners | Pass | The packages cannot share it; the route is the server's |
| Return to View only | `useDesktopConnection`; hosted screen | Separate owners | Pass | Two streams |
| The view is over | Route entry; `useMobileApplicationComputer` | One owner: the route entry | Pass | DS-006 now follows it |
| Why the stage got shorter | `useKeyboardHeight`; `usePictureZoom` | One owner | Pass | The zoom only gets a number |
| Close when hidden, open again when visible | `useDesktopConnection.ts:59-72` (viewer); hosted screen (page) | Not listed; the "Return to View only" row covers the same two streams | Pass | Two packages and two streams; no shared state |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included: `node scripts/module-cycles/check.mjs --base 5de16f128b` in a throwaway clone, on a commit with stub files that hold the revised imports. Pairs at the base and with the planned imports: depth 1, 75; depth 2, 217; depth 3, 248. **No new pair, exit 0.**

The planned graph is explicit: `Pass`. Edges are named by path with their spine, forbidden edges are listed (now also `desktopStreamClient` -> `web/utils/application/*`), the messages have one owner, and the one process-wide binding (`WeakMap`) is set before use.

| Common Dependency Break | Adds Or Extends? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | The check above | - | Pass |
| An edge back against a spine | No | - | - | Pass |
| A shared module depending on a feature | No | The application side builds the address; the stream client only adds the mode | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | - | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Each claim in the design about imports: `Pass`.

The check also reports `components/mobile/applications` -> `components/mobile/views` as a new edge inside an existing group. The design records it as accepted; the reason holds.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `showComputerScreen`, `onModeChanged` | Pass | Pass | Pass | Low | Pass |
| Event `computer-viewer` with `reply` | Pass | Pass | Pass | Low | Pass |
| `useMobileApplicationComputer` | Pass | Pass | Pass | Low | Pass |
| `DesktopTarget` third kind with `streamUrl`; `applicationComputerStreamUrl` | Pass | Pass | Pass | Low | Pass |
| `usePictureZoom` option `area` | Pass | Pass | Pass | Low | Pass |
| `cancelTouch`, `scrollAt` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

**Touch ownership (DS-004): it holds against noVNC's code.** I followed the four made-up touches through `gesturehandler.js` for each state in which a second finger can land:
- a tap still pending: nothing is sent, and the long-press timer stops;
- a drag or a long press already running: it ends with a button release at its last place, not at the made-up one;
- the finger was never given to noVNC: nothing is told, so nothing throws.

After all touches end the handler is back in its first state, so the next tap counts.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Node access; contract and SDK; application host; desktop viewing | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File | Owner | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Pinch start and move; mode type | Pass | Pass | Pass | Pass | - |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundant Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Request, update, `DesktopTarget` | Pass | Pass | Pass | Pass | Pass | - |

Derived consumers listed with a decision: `Pass`. One meaning per word: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New and modified source files | Pass | Pass | Pass | Pass | - |
| Files that state the old rule or the old name | Pass | N/A | N/A | Pass | All five places of AR-004 are in the mapping and the guidance |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All new files | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Old names, URL log, `resetZoom()` in the mode switch, tests of the refusal | Pass | Pass | Pass | Pass | No other dead code found in the touched files |

## Legacy / Backward-Compatibility Verdict

| Area | Retained? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Hosts without a viewer | No | Pass | Pass | The inline picture is their normal case |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Six steps | Pass | Pass | Pass | Pass. Until step 5 the phone is still refused, so no half-open access exists |

## Example Adequacy Verdict

| Topic | Needed | Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| SDK use, settling noVNC, hosted screen states | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. I walked UC-004, UC-005, UC-007, UC-011 and UC-013 again; the other walks are carried from ARCH-REV-001.
- **Landscape, my own calculation** (1920x1080 picture, 844 px wide): Control connects, stage 294 -> 289 px, picture 289 px, factor 1. Full screen left, 390 -> 289 px, picture 289 px, factor 1. Keyboard of 200 px, stage 89 px: the picture stays 289 px high and two fingers move it.
- **Page gone while the viewer is open:** one step back, then the view ends. A view is held until its entry is gone, so the "entry without a view" rule cannot meet it.
- **Phone put away:** the inline stream closes when the page is hidden, so its lost connection is never reported as an end. A computer that is gone on return ends as usual. If the viewer is open, the viewer's own rule applies.

## Material Premise Validation

### `MP-001` — The viewer's height changes while its width does not, with no keyboard open

- Related approved requirement or established contract: REQ-006, AC-012
- Relevant use case(s): UC-004, UC-011
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the user holds the phone in landscape and takes over, or taps **Show controls** in full screen.
- Support evidence: the viewer supports "portrait or landscape" (`web/docs/remote_access.md:289`); the iPhone app allows landscape (`Info.plist:100-104`); the landscape picture is approved.
- Forward path: Take over -> viewer opens in Control -> the stream connects -> **Keyboard** and **Clipboard** appear in the status row -> the row grows from 40 px to 45 px (`MobileNodeDesktop.vue:44-67`: `min-h-[2.5rem]`; two `h-9` buttons with `py-1` and a border) -> the stage loses 5 px. Leaving full screen: both bars return -> the stage loses about 100 px.
- Lifecycle preconditions and material consequence: the picture is limited by height. The rule keeps its size, so the scale goes above 1.
- Reachability: `Reachable`
- Review consequence: AR-001; resolved in SR-004

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. All four findings of round 1 are resolved. One `Low` finding about the wording of a spine is open and does not hold up implementation.

## Findings

### AR-005 — DS-008 is attached to a node that DS-001 does not show

- Type: `Design Impact`, not blocking. Severity: `Low`. Category: 3, Data-Flow Spines.
- Protects: UC-013, REQ-011.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: DS-008 is attached "DS-001 at the hosted computer screen", but DS-001's chain goes from `showComputerScreen` straight to the access gate. The Ownership Map also does not say that the hosted screen gets the page's visibility as a function from `computer-screen.ts`, although its file must not contain `window`. What is to be built is clear from the state table, the "Must not contain" column and the Dependency Rules.
- Required update: add the hosted computer screen to DS-001's chain, and the visibility function to the Ownership Map, when the design is next touched.
- Recommended recipient: `/solution_designer`, whenever the design is next revised.

Findings AR-001 to AR-004 of round 1 are resolved: see `architecture-review-revision-record.md`, ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 (carried from ARCH-REV-001) | - |
| 3 | Data-Flow Spines | 9.5 | AR-005 |
| 4 | Boundary Encapsulation | 10 (carried from ARCH-REV-001) | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 (carried from ARCH-REV-001) | - |
| 11 | Design Walk | 10 | - |

Overall: 10.0 / 10 (average 9.95). Pass bar: 9.5 in every category; met.

## Classification

No failure classification: `Pass`.

## Recommended Recipient

`/implementation_engineer`; then an informational note to `/solution_designer`

## Residual Risks

- **Rounding decides between scrolling and moving.** "The whole picture is inside the stage" is compared with calculated sizes. In my calculation a fitted picture came out larger than its stage by about 1e-14 px in 2 % of the sizes I tried (11,922 of 545,481). Without a small tolerance, two fingers would sometimes stop scrolling the computer.
- An application built with an earlier SDK still loses its picture when the phone is locked (UC-009). UC-013 needs a rebuild with the new SDK, as typing does.
- A page that shows a picture in the same moment it starts, before `available` arrives, has no tap layer until the picture opens again. I found no real path to it.
- Not tried by anyone yet: the Android app, a connection from outside the home, a computer really created by an agent, a tap on the picture inside the phone apps. The new zoom rule and UC-013 were calculated and read, not run in an app.
- DEC-008 (publishing the SDK) waits for the user. It holds up nothing before the beta.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 / 10 (average 9.95); category 3: 9.5 (AR-005); all others 10
- Notes: ready for implementation.
