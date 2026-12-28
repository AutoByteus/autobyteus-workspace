# Code Review Report: autobyteus-986

On the phone, the user sees and takes over a computer that an application's agent created.

`web/` = `autobyteus-web/`, `server/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`, `contracts/` = `autobyteus-application-sdk-contracts/`. Upstream documents are in this ticket folder. Lines are those of commit `0f588502d2`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`, only through what the design spec and design review cite from it; not read in full
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, by its revision IDs only
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`, the pictures of IMP-08
- Relevant Solution Revision IDs: SR-001 to SR-004
- Design Review Report Reviewed As Context: `design-review-report.md` (round 2, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`, by its revision ID only
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff of IR-001
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. A phone may call two more routes, the published page contract and SDK grow, and touch handling in a shared viewer changes.

## Review Scope

- Changed implementation and behavior reviewed: `5de16f128b..0f588502d2`, 86 files, +3900 / -372.
- Files / areas reviewed: all changed production source, the changed tests and probe cases, the changed documents, the recorded checks IMP-01 to IMP-12.
- Base: `origin/personal` is two commits ahead (`f32754d0d8`, `c6f7f8ce80`), ticket documents of autobyteus-98 only. A trial merge has no conflict.
- Checks I ran:
  - the web specs of the phone viewer, the application host, the open view, the two fingers and noVNC's real gesture handler: 73 passed;
  - the frontend SDK's tests: 101 passed;
  - `check:test-catalog`: OK; `check:module-cycles --ticket`: no new folder pair; the secret gate over the branch: Pass.
- Explicit exclusions: no app, no real computer and no built server was run in this review.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. Inside an application on the phone the user sees, takes over and gives back a computer that this application's own agents created. Nothing else about computers opens to the phone.
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 See the picture in the page | Confirmed | Two entries on the phone list (`server/src/api/security/phone-permissions.ts:64,89`); the page's own route and its owner check are unchanged. MSP-986-1 | |
| UC-002 Take over | Confirmed | `setMode("control")` closes the page's picture, then asks (`hosted-computer-screen.ts:74,106`) -> `ApplicationIframeHost.vue:191-199` -> `ApplicationSurface.vue:376` -> `useMobileApplicationComputer.handle` -> route entry `computer=1` -> `MobileDesktopViewer` with `firstMode` | |
| UC-003 Give back | Confirmed | The view ends only when its route entry is gone; the page then hears `closed` once and shows its picture in View only | |
| UC-004 Zoom and two fingers | Confirmed | `useControlTouchGestures` takes the gesture at the second finger; `cancelTouch` (`useVncSession.ts:223`) makes noVNC give its finger up. Proved against noVNC's real handler | |
| UC-005 Keyboard | Confirmed | `useKeyboardHeight` gives the height, `usePictureZoom` keeps the picture's size and brings the touched place into sight | |
| UC-006 Tap on the picture | Confirmed | Tap layer only while the host has a viewer; opens in View only | |
| UC-007 Viewer ends from outside | Confirmed | Stop, restart and reload end the view one step back; a removed phone goes to its pairing screen; with Phone Access off the viewer says "not allowed". MSP-986-6 | |
| UC-008, UC-010, UC-011, UC-012 passing through | Confirmed | The desktop's host never answers `watch`, so the picture stays in the page as before. `/rest/computers` and `/ws/computer-desktop` stay off the phone list; another application's, a kept, a plain run's and an unknown computer give 4404 (`application-page-phone-pass.test.ts`) | |
| UC-009 Application with the earlier SDK | Confirmed by the code | Such a page never sends `watch`; only the two routes matter to it. Not run (see Residual Risks) | |
| UC-013 Phone put away | Confirmed | A hidden page closes its picture without ending the screen, and opens it in View only when visible. MSP-986-5 with a made-up hidden page | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-006, UC-013 | User | The user on his phone | Help an agent that is stuck on a page or a sign-in | The application's own page | Normal | As the use cases above | Sees, taps, types, gives back | Requirements, approved by the user | Supported Normal Scenario | Use |
| S-2 | UC-007 | User | The owner on the computer | Stops the application, removes the phone, or turns Phone Access off | Studio | Normal | Node closes the stream; the route entry goes, or the shell checks its credential | Viewer ends or says why | Requirements AC-007 | Supported Normal Scenario | Use |
| S-3 | UC-009 | Contract | Installed Marketing and Job Search | Opened on the phone before their rebuild | Applications on the phone | Normal | Page of the earlier SDK -> the two routes | Picture and taps in the page | Requirements UC-009 | Supported Normal Scenario | Use |
| S-4 | Documents say what the product does | Contract | The next designer or agent | Reads a project document before a change | Tracked documents | Normal | Reads a wrong statement and designs on it | Wrong basis | The design's own document list | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Two documents still say an application page's computers are the owner's only | S-4 | Anyone who reads them; no coincidence | One document says both "works" and "answers 403" | `web/docs/remote_access.md:358` against `:299`; `application_communication_model.md:19` | Promote | This ticket | CR-001 |
| C-2 | The zoom's comment describes the old desktop use | S-4 | Whoever changes the zoom next | Reads that Control has no zoom and that the desktop uses a transform; both are replaced | `usePictureZoom.ts:43-44,52-53,120` | Promote | This ticket | CR-002 |
| C-3 | `viewId` is a counter (`view-1`), the design says "random ID" | UC-002 | Nobody meets a difference: the ID counts inside one launch, and the host also compares the launch | None | `sdk/src/application-computer-viewer.ts:71`; the contract document asks only for a string | Reject | - | No consequence |
| C-4 | `useMobileApplicationComputer` imports a type from `ApplicationSurface.vue`, which the design's first table does not list | Engineering contract | - | No new folder pair; `useMobileApplicationOpening` already imports a type from there on the base | Design's contract table names the request type in both files; `check:module-cycles` | Reject | - | Planned contract, existing direction |
| C-5 | No automated test with a page of the earlier SDK (AC-009) | S-3 | The user opens Marketing or Job Search on the phone | The code path is simple, but nobody ran it | Handoff says so | Reject as a finding | - | The case needs a built page and a node: API/E2E's case, not a source defect |
| C-6 | The keyboard field's hidden label says "Type on the node desktop" for an application's computer | UC-005 | Only a screen reader says it | Wording only | `mobileDesktopViewer.ts` (en, zh-CN) | Reject | - | The design keeps all texts; new wording is the user's decision |
| C-7 | A picture opened before `available` arrives has no tap layer until it opens again | UC-006 | A page would have to show the picture in the instant it starts, before its list has come from the node | Tap does nothing; Take over works | Design review's residual risk; no real path found | Reject | - | Known, no real path |
| C-8 | `closed` is sent just before the viewer leaves the screen, so two streams may overlap for a moment | AC-008 | - | - | AC-008 allows it; limit is 2 per phone | Reject | - | Approved |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Traced in the code, table above | |
| Matches approved behavior-defining supplemental artifacts | 1 | Pass | Portrait, keyboard and landscape pictures of IMP-08 | |
| Data contract followed | 2 | Pass | Strict validators, exactly the designed keys; every `open` gets exactly one `closed` | |
| Persisted-data transition decision | 2 | N/A | Nothing is stored | |
| Reusable owned structures | 2 | Pass | Pinch start and move are in one place, used by View and Control | |
| Shared-structure tightness | 2 | Pass | `DesktopTarget` got a third kind with `streamUrl`; no optional leftovers | |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-008 found in the designed order | |
| Off-spine concern clarity | 3 | Pass | Keyboard height and gestures only serve the viewer | |
| Task design health assessment preserved | 4 | Pass | One viewer, renamed; no second one | |
| Ownership preserved, no second owner | 4 | Pass | The route entry alone decides that a view is over; the server alone decides whose computer it is | |
| Existing capability reuse | 4 | Pass | Phone viewer, message pattern, covered rule, credential check `checkStatus()` | |
| Repeated coordination | 4 | Pass | - | |
| No unjustified duplication | 4 | Pass | - | |
| Empty indirection | 4 | Pass | The functions given to `hosted-computer-screen` keep the DOM and noVNC out of its rules and are used by its tests | |
| Authoritative Boundary Rule | 4 | Pass | The viewer knows no application store, page path or message | |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`: 75 / 217 / 248 pairs, 0 new. One new edge inside an existing group, `components/mobile/applications` -> `components/mobile/views`, accepted in the design | |
| Visible dependencies | 5 | Pass | The one lookup, client -> viewer line, is set before `onBootstrapped`; no line is a normal case | |
| Interface clarity | 6 | Pass | - | |
| Separation of concerns | 7 | Pass | - | |
| File placement | 7 | Pass — deviation recorded, reason holds | Three viewer types moved to `application-computers.ts`, whose subject they are; the contract file stays under 500 lines (handoff) | |
| Flat-vs-over-split layout | 7 | Pass | - | |
| Naming | 8 | Pass | "Desktop viewer" and "computer viewer" are used as `GLOSSARY.md` says | |
| Patch-on-patch complexity | 9 | Pass | - | |
| Test scenarios and assertions clear | 11 | Pass | The probe enters by real taps and routes; unknown browser errors fail it | |
| Fixtures reusable, structure coherent | 11 | Pass | The stand-in computers enter below the product's owner check, so that check is still the real one | |
| No stale or duplicated tests | 11 | Pass | The refusal tests were replaced by the new rule | |
| Test plan: tests changed outside the picked groups | 11 | Pass | None | |
| Test plan: folder and name of added and renamed tests | 11 | Pass | Folders and names fit their groups | |
| Test plan: catalog entries and check | 11 | Pass | 3757 test files in 66 groups, OK | |
| API/E2E readiness | 11 | Pass | - | |

**The three places the implementer asked about:**

- **The removed phone.** The viewer says `refused` only when the node does not allow the stream; the shell then runs its existing credential check. A removed phone lands on its pairing screen; with Phone Access off the viewer stays, as AC-007 says. No second owner of the session. Good.
- **The SDK's box around the picture.** It fills the element the page gave, and `overflow:hidden` keeps the picture from stretching it. On the wide layout the picture filled the room (IMP-12). It also applies in the desktop app, where it was not run: see Residual Risks.
- **The moved types.** Right place, public exports unchanged.

## Source File Size And Structure Audit

| Source File | Lines Before | Lines After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `contracts/src/application-iframe-contract.ts` | 390 | 485 | Pass | Pass | Pass | Pass | - | None |
| `web/stores/applicationHostStore.ts` | 377 | 380 | Pass | Pass | Pass | Pass | - | None |
| `web/components/applications/ApplicationSurface.vue` | 352 | 370 | Pass | Pass | Pass | Pass | - | None |
| `web/composables/usePictureZoom.ts` | 226 | 336 | Pass | Pass (156 lines changed) | Pass | Pass | `Low`, CR-002 | Comment |
| `web/components/mobile/views/MobileDesktopViewer.vue` | renamed from `MobileNodeDesktop.vue` | 279 | Pass | Pass: a rename with changes | Pass | Pass | - | None |
| `web/components/mobile/MobilePairedShell.vue` | 267 | 274 | Pass | Pass | Pass | Pass | - | None |
| `web/composables/useVncSession.ts` | 211 | 240 | Pass | Pass | Pass | Pass | - | None |
| `web/components/applications/ApplicationIframeHost.vue` | 202 | 229 | Pass | Pass | Pass | Pass | - | None |
| All other changed source files | - | at most 278 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A host without a viewer keeps the picture in the page: that is the desktop's and the standalone host's normal case, not a fallback for old versions |
| No legacy old-behavior retention in changed scope | Pass | No use of the old viewer name, its test IDs or its text keys is left |
| Dead code removed in the touched files and modules | Pass | None found. `transform` in `usePictureZoom` is still the image viewer's |

## Dead / Obsolete / Legacy Items Requiring Removal

None in code. Two outdated texts: CR-001 and CR-002.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the change opens two routes to the phone and extends the page contract and SDK. The branch updates the access model, both remote access documents, the computers module, the page contract, the application guide, the READMEs and the glossary.
- Files or areas likely affected: two lines are left, CR-001.

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (the viewer's height changes with no keyboard open) | Confirmed | Now also run: MSP-986-8, on its side, when Control connects and when full screen is left |

No new or reclassified premise.

## Review Scorecard (Mandatory)

| # | Category | From | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | Checks marked 1 | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | Checks marked 2 | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | Checks marked 3 | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | Checks marked 4 | 10 | |
| 5 | `Dependency Graph And Direction` | Checks marked 5 | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | Check marked 6 | 10 | |
| 7 | `Separation Of Concerns And File Placement` | Checks marked 7, size audit | 10 | |
| 8 | `Naming Quality And Local Readability` | Check marked 8 | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | Check marked 9, legacy verdict | 10 | |
| 10 | `Cleanup Completeness` | Outdated texts | 9.2 | CR-001, CR-002 |
| 11 | `Tests And API/E2E Readiness` | Checks marked 11 | 10 | |

- Pass bar `9.2` in every category: met. Overall: 9.9 / 10.

## Findings

### CR-001 — Two documents still say that a phone cannot use an application's computers

- Severity: `Low`. Category: 10.
- Protects: engineering contract S-4; the design's document list, which names the first line ("line 348: what stays refused"). Gate record C-1.
- Problem:
  - `web/docs/remote_access.md:358` lists "an application page's computers (the owner's: … answer a phone 403 `NODE_ROUTE_NOT_PERMITTED`)" among what the phone does not support. Line 299 of the same document describes the new viewer.
  - `server/docs/modules/application_communication_model.md:19` calls them "the page's own owner-only routes".
- Required action: in the first, remove the computers from that bullet and keep the rest of it. In the second, say they are the page's own routes, also for a paired phone.
- Classification and owner: a documents fix. Delivery Engineer in the documentation sync, or whoever changes the branch before that. It needs no new review round.

### CR-002 — The comment over the zoom describes the replaced desktop zoom

- Severity: `Low`. Category: 10.
- Protects: engineering contract S-4. Gate record C-2.
- Problem: `web/composables/usePictureZoom.ts:43-44` says the phone's Computers view is zoomed by a transform in View only, and lines 52-53 and 120 say the picture stays fitted in Control. Both views now use the fixed `area`, which the next paragraph describes; without `area` the only user is the image viewer, which has no Control. The test name at `web/composables/__tests__/user-files/usePictureZoom.spec.ts:197` says "(Control)" for the same reason.
- Required action: name the image viewer as the user without `area`, and drop "Control" from the three places and the test name.
- Classification and owner: a comment fix, Implementation Engineer, with the next change to this branch. It needs no round of its own.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-005 stand.

## Classification

`Pass`; no failure classification.

## Recommended Recipient

- `/api_e2e_engineer`, then an informational note to `/implementation_engineer`.

## Residual Risks

Not tried by anyone yet; each is something the user really does:

- **The iPhone and Android apps**, with a computer an agent really made: Take over, two fingers, the real soft keyboard, a tap on the page's picture, locking the phone and coming back (AC-001 to AC-003, AC-005, AC-013). The probe used Chrome with a made-up keyboard, touches and hidden page.
- **An application built with the earlier SDK** (AC-009): Marketing and Job Search are in this state until rebuilt. The code says it works; the requirements ask for an automated test.
- **The desktop Studio app** (UC-010): the SDK's new box around the picture is used there too.
- **From outside the home** (AC-011).
- **The rewritten live case CFA-10** (real Computer Engine) was not run.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 / 10; category 10 `Cleanup Completeness` 9.2 (CR-001, CR-002); all others 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: both findings are outdated wording; no behavior and no structure is affected.
