# Code Review Report: autobyteus-986

On the phone, the user sees and takes over a computer that an application's agent created.

`web/` = `autobyteus-web/`, `server/` = `autobyteus-server-ts/`, `sdk/` = `autobyteus-application-frontend-sdk/`, `contracts/` = `autobyteus-application-sdk-contracts/`. Upstream documents are in this ticket folder. Lines are those of commit `299c3266da` for what round 3 changed, else of `0f588502d2`.

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 3, after a Local Fix)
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
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`. The fix `299c3266da` (14 files, +262 / -22) stays in the files and behavior of CR-001 to CR-003. No interface between packages, no route and no data shape changed. Rows this round did not touch are carried from round 1
- Trigger: IR-002, the fix for CRR-002
- Prior Review Round Reviewed: 2 (CRR-002, Fail)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`, by its case IDs only
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`, by its revision ID only
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record Reviewed: N/A
- Failing Case IDs: round 2's API-08 and API-12; their origin is in `code-review-revision-record.md`, CRR-002

## The Fix (Round 3)

| Finding | Result | Verified in the code and evidence |
| --- | --- | --- |
| CR-003 (`High`) | Resolved | `useVncSession.setScreenTakesFocus` sets noVNC's `focusOnClick` for the running and every later stream. The viewer turns it off on the keyboard field's focus and on again on its blur, or when the field goes. noVNC reads it on every touch, also on the made-up ones of `cancelTouch`. The desktop tile never calls it, so it keeps noVNC's focusing. In the Android app with Gboard the keyboard stays open and each tap lands on the button (IMP-16); the new case MSP-986-11 failed before the fix and passes after it |
| CR-001 (`Low`) | Resolved | Both lines now name the paired phone |
| CR-002 (`Low`) | Resolved | The comment names images as the user without `area`; both test names follow |

**The addition beyond my direction: right problem, one flaw in how it is solved.** After Android's Back the field keeps its focus, and with the fix alone the next tap brought the keyboard back. That is ordinary use, so it had to be handled. No event says that the keyboard went, so the window growing back is a fair sign. `useKeyboardHeight` is the right owner: it already knows the keyboard, and the viewer decides what to do. A rotation, a small change of height and a field without focus are kept apart and tested.

But a keyboard that starts to float looks the same, and the viewer closes it: CR-004.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. A phone may call two more routes, the published page contract and SDK grow, and touch handling in a shared viewer changes.

## Review Scope

- Changed implementation and behavior reviewed: round 1, `5de16f128b..0f588502d2`, 86 files, +3900 / -372; round 3, `299c3266da`, 14 files. After it only ticket documents changed.
- Files / areas reviewed: all changed production source, the changed tests and probe cases, the changed documents, the recorded checks IMP-01 to IMP-17.
- Base: `origin/personal` is two commits ahead (`f32754d0d8`, `c6f7f8ce80`), ticket documents of autobyteus-98 only. A trial merge has no conflict.
- Checks I ran in round 3: the real `useKeyboardHeight` with Gboard on an Android 15 emulator, for a floating keyboard and for Back (`evidence/CRR-003-floating-keyboard.log`). I did not repeat IMP-13 to IMP-17: they ran on the reviewed code.
- Checks I ran in round 1:
  - the web specs of the phone viewer, the application host, the open view, the two fingers and noVNC's real gesture handler: 73 passed;
  - the frontend SDK's tests: 101 passed;
  - `check:test-catalog`: OK; `check:module-cycles --ticket`: no new folder pair; the secret gate over the branch: Pass.
- Explicit exclusions: in my own checks no app, no real computer and no built server was run in this review.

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
| UC-005 Keyboard | Confirmed (round 3) | `useKeyboardHeight` gives the height, `usePictureZoom` keeps the picture's size and brings the touched place into sight; a touch leaves the keyboard open, and one that was put away stays away | A keyboard switched to floating closes once: CR-004 |
| UC-006 Tap on the picture | Confirmed | Tap layer only while the host has a viewer; opens in View only | |
| UC-007 Viewer ends from outside | Confirmed | Stop, restart and reload end the view one step back; a removed phone goes to its pairing screen; with Phone Access off the viewer says "not allowed". MSP-986-6 | |
| UC-008, UC-010, UC-011, UC-012 passing through | Confirmed | The desktop's host never answers `watch`, so the picture stays in the page as before. `/rest/computers` and `/ws/computer-desktop` stay off the phone list; another application's, a kept, a plain run's and an unknown computer give 4404 (`application-page-phone-pass.test.ts`) | |
| UC-009 Application with the earlier SDK | Confirmed by the code | Such a page never sends `watch`; only the two routes matter to it. Run by API/E2E with the published SDK 0.7.1 on both phones and the desktop: passed | |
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
| C-9 (round 2) | A touch on the picture closes the keyboard, and on Android the tap misses | S-1, AC-002 | The user types a name and taps the button; no coincidence | See `code-review-revision-record.md`, CRR-002. Resolved in round 3 | API-08; my check in Chrome | Promote | This ticket | CR-003 |
| C-10 (round 2) | Android's system log holds the page pass | AC-010 | Opening the picture is ordinary; reading that log needs a cable and developer mode | None for the user | API-12 | Promote | Follow-up | FU-006 |
| C-11 (round 2) | O-3: on iPhone, after a drag that starts on the page's picture, the next tap elsewhere does nothing | S-1 | The user scrolls the page with a finger on the picture, then taps Take over: ordinary | The first tap is lost, the second works | 3 of 3 on this page, 0 of 3 on the page without the tap layer; simulator drags only, cause unknown | Hold for Evidence | - | No code for it before the cause is known. Look at it in the iPhone run that CR-003 needs anyway |
| C-12 (round 2) | O-1: a strip of the application's page shows around iOS 26's keyboard bar | UC-005 | Ordinary | Looks only; nothing covered, nothing wrong to tap | Picture `API-06-ios-lan-03b` | Reject as a finding | - | Named as a known flaw |
| C-13 (round 2) | O-2: the page's scroll place moves when the phone is turned | - | - | Same with no viewer open | `API-06-ios-page-move-and-missed-tap.log` | Reject | - | Not from this change |
| C-14 (round 3) | A keyboard switched to floating is taken for one put away | S-1 | Someone who prefers Gboard's floating keyboard, or wants to see more of the picture, switches while typing. A choice of the keyboard's own menu; no coincidence | The window grows back, the field loses its focus, the keyboard closes. Tapping **Keyboard** opens it floating, and it stays | Measured: `evidence/CRR-003-floating-keyboard.log` | Promote | This ticket | CR-004 |
| C-15 (round 3) | Gboard's small voice bar may be closed in the same way | S-1 | Someone who dictates and makes the keyboard small | Dictation would stop | The bar is described on 9to5google.com (2025-02-10); the emulator's Gboard is older and its voice typing did not start | Hold for Evidence | - | Not scored. CR-004's direction would cover it |
| C-16 (round 3) | A tap on the dark area around the picture closes the keyboard | S-1 | Ordinary | Same as tapping outside a field anywhere on a phone; nothing is pressed on the computer | IMP-16, "outside" | Reject | - | Expected |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass (round 3) | CR-003 resolved. CR-004, `Low` | CR-004 |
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
| Authoritative Boundary Rule | 4 | Pass | The viewer knows no application store, page path or message. Round 3: noVNC is still known to `useVncSession` alone; the switch is named for what it does, not for noVNC | |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`: 75 / 217 / 248 pairs, 0 new. One new edge inside an existing group, `components/mobile/applications` -> `components/mobile/views`, accepted in the design. Round 3 (IMP-17): still 0 new | |
| Visible dependencies | 5 | Pass | The one lookup, client -> viewer line, is set before `onBootstrapped`; no line is a normal case | |
| Interface clarity | 6 | Pass | - | |
| Separation of concerns | 7 | Pass | - | |
| File placement | 7 | Pass — deviation recorded, reason holds | Three viewer types moved to `application-computers.ts`, whose subject they are; the contract file stays under 500 lines (handoff) | |
| Flat-vs-over-split layout | 7 | Pass | - | |
| Naming | 8 | Pass | "Desktop viewer" and "computer viewer" are used as `GLOSSARY.md` says | |
| Patch-on-patch complexity | 9 | Pass | - | |
| Test scenarios and assertions clear | 11 | Pass | The probe enters by real taps and routes; unknown browser errors fail it. MSP-986-11 closes round 2's gap: one and two fingers with the field focused, typing after each, and a touch without it. It types into whatever has the focus, so a lost focus cannot hide | |
| Fixtures reusable, structure coherent | 11 | Pass | The stand-in computers enter below the product's owner check, so that check is still the real one | |
| No stale or duplicated tests | 11 | Pass | The refusal tests were replaced by the new rule | |
| Test plan: tests changed outside the picked groups | 11 | Pass | None | |
| Test plan: folder and name of added and renamed tests | 11 | Pass | Folders and names fit their groups | |
| Test plan: catalog entries and check | 11 | Pass | 3757 test files in 66 groups, OK | |
| Library behavior pinned | 11 | Pass (round 3) | `novnc-package-contract.integration.test.ts` checks that noVNC still has the switch | |
| API/E2E readiness | 11 | Pass | - | |

**The three places the implementer asked about in round 1:**

- **The removed phone.** The viewer says `refused` only when the node does not allow the stream; the shell then runs its existing credential check. A removed phone lands on its pairing screen; with Phone Access off the viewer stays, as AC-007 says. No second owner of the session. Good.
- **The SDK's box around the picture.** It fills the element the page gave, and `overflow:hidden` keeps the picture from stretching it. On the wide layout the picture filled the room (IMP-12). It also applies in the desktop app, where it was not run: see Residual Risks.
- **The moved types.** Right place, public exports unchanged.

## Source File Size And Structure Audit

| Source File | Lines Before | Lines After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `contracts/src/application-iframe-contract.ts` | 390 | 485 | Pass | Pass | Pass | Pass | - | None |
| `web/stores/applicationHostStore.ts` | 377 | 380 | Pass | Pass | Pass | Pass | - | None |
| `web/components/applications/ApplicationSurface.vue` | 352 | 370 | Pass | Pass | Pass | Pass | - | None |
| `web/composables/usePictureZoom.ts` | 226 | 337 | Pass | Pass (165 lines changed) | Pass | Pass | - | None |
| `web/components/mobile/views/MobileDesktopViewer.vue` | renamed from `MobileNodeDesktop.vue` | 286 | Pass | Pass: a rename with changes | Pass | Pass | - | None |
| `web/components/mobile/MobilePairedShell.vue` | 267 | 274 | Pass | Pass | Pass | Pass | - | None |
| `web/composables/useVncSession.ts` | 211 | 252 | Pass | Pass | Pass | Pass | - | None |
| `web/components/applications/ApplicationIframeHost.vue` | 202 | 229 | Pass | Pass | Pass | Pass | - | None |
| All other changed source files | - | at most 278 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A host without a viewer keeps the picture in the page: that is the desktop's and the standalone host's normal case, not a fallback for old versions |
| No legacy old-behavior retention in changed scope | Pass | No use of the old viewer name, its test IDs or its text keys is left |
| Dead code removed in the touched files and modules | Pass | None found. `transform` in `usePictureZoom` is still the image viewer's |

## Dead / Obsolete / Legacy Items Requiring Removal

None. The two outdated texts of round 1 are corrected.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the change opens two routes to the phone and extends the page contract and SDK. The branch updates the access model, both remote access documents, the computers module, the page contract, the application guide, the READMEs and the glossary.
- Files or areas likely affected: none left. `web/docs/remote_access.md` now also describes the open keyboard and one that was put away.

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (the viewer's height changes with no keyboard open) | Confirmed | Now also run: MSP-986-8, on its side, when Control connects and when full screen is left |

No new or reclassified premise.

## Review Scorecard (Mandatory)

| # | Category | From | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | Checks marked 1 | 9.5 (round 2: 7) | CR-004 |
| 2 | `Data Contract And Data-Model Tightness` | Checks marked 2 | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | Checks marked 3 | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | Checks marked 4 | 10 | |
| 5 | `Dependency Graph And Direction` | Checks marked 5 | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | Check marked 6 | 10 | |
| 7 | `Separation Of Concerns And File Placement` | Checks marked 7, size audit | 10 | |
| 8 | `Naming Quality And Local Readability` | Check marked 8 | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | Check marked 9, legacy verdict | 10 | |
| 10 | `Cleanup Completeness` | Outdated texts | 10 (round 2: 9.2) | |
| 11 | `Tests And API/E2E Readiness` | Checks marked 11 | 10 | |

- Categories 1 and 10 were scored again in round 3 on the changed code; the others are carried from CRR-001, with their round 3 rows checked.
- Pass bar `9.2` in every category: met. Overall: 9.95 / 10.

## Findings

### CR-004 — Switching to a floating keyboard while typing closes the keyboard once

- Severity: `Low`. Category: 1. Gate record C-14.
- Protects: UC-005 (what he types arrives).
- Problem: `web/composables/mobile/useKeyboardHeight.ts:39-41` reports a keyboard put away when the window grows back, and `web/components/mobile/views/MobileDesktopViewer.vue:197` then blurs the field. A keyboard that starts to float gives the window its height back too, but the user is still typing on it.
- Why `Low`: it costs one more tap on **Keyboard**, once. After that the keyboard floats and stays. No text is lost and no tap goes wrong.
- Suggested direction: on that report, do not blur; let noVNC take the focus again (`session.setScreenTakesFocus(true)`). A floating keyboard then goes on typing, and after Back the next touch should move the focus to the picture, so no keyboard comes back. Measured with Gboard, without noVNC: typing goes on while floating, and **Keyboard** after Back opens it again without the blur. Not tried: that next touch in the viewer itself. The tests that expect the blur would change with it.
- Classification and owner: `Local Fix`, Implementation Engineer, with the next change to this branch. It does not hold API/E2E.

## Follow-ups

- Follow-ups this review added: none in round 3; FU-006 in round 2. FU-007 is the implementer's, and rightly outside this ticket: full screen and its orientation are from autobyteus-432.

## Classification

`Pass`. CR-004 is `Low` and stays open.

## Recommended Recipient

- `/api_e2e_engineer`.

## Residual Risks

- **iPhone with the fix**: nobody has run it. The keyboard now stays open at each touch, and the user closes it with the tick on its bar; a tap after that must not bring it back.
- **Android with a real computer**: IMP-16 used a scripted screen on an emulator. API-08 must run again as it failed, and also in the phone's Computers view, which uses the same viewer.
- **Gboard's small voice bar** (C-15): may be closed like a floating keyboard. Not measured.
- **O-3** on iPhone: cause unknown (C-11), no code written for it. Look at it in the iPhone run.
- **O-1** on iPhone: a strip of the page shows around the keyboard bar; looks only.
- Not run: Marketing and Job Search themselves (private repositories), a real Tailscale connection, a physical phone.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95 / 10; category 1 at 9.5 (CR-004); all others 10
- Failure Origin: N/A in this round
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-001, CR-002 and CR-003 are resolved. CR-004 (`Low`) is open and does not hold API/E2E.
