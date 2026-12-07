# Requirements Document: autobyteus-738 (ios-1515-demo-fixes-738)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003` (SR-002 adds the PM's verification conditions of 2026-12-05: AC-011 desktop-width check, AC-015 Android WebView, REQ-008 wording; no change to the intended behavior. SR-003 adds the Task's item of 2026-12-07, FU-REL13-01: REQ-011, AC-016, DEC-007, a test-only change)
- Package identifier: `ios-1515-demo-fixes-738`
- Request / ticket: Project Task `autobyteus-738` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`): iOS 1.5.15 before the Apple submission: D-4, D-3, D-1, D-2 of autobyteus-734, then a re-check of the fixed build
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder; PM follow-up of 2026-12-05 ("no hurry", keep the 734 probes runnable)
- Requirements owner: Solution Designer
- Date: 2026-12-05
- Approved by and reference: Solution Designer within the direction (user informed in the Solution Designer conversation, 2026-12-05). The Task names all four items and their direction; nothing here needs the user (Decisions: all `Decided`). DEC-004 (D-1/D-2 change the `/mobile` pages a node serves) approved by the PM on 2026-12-05 with conditions, recorded as SR-002
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: `probe-rerun-guide.md` (SR-001)

## Problem And Desired Outcome

- Problem: the iOS 1.5.15 build 372 is not safe to submit (734 verdict NO): in the demo, which Apple's reviewer uses, no Team, Org or member opens (D-4). The demo's Messages screen shows a raw error (D-3). After a send, the page stays scrolled under the status bar (D-1). An idle run gives no sign that its node is gone (D-2).
- Affected actors or systems: Apple's App Store reviewer and every user who tries the demo; phone users of `/mobile` on a real node (iOS app, Android app, a phone browser); the iOS release check.
- Desired outcome: the demo opens every Team, Org and member and shows Messages. The run screen stays in place after the keyboard closes. An idle run shows "Not reachable" when its node goes away. Then a fixed build is re-checked, with new store screenshot candidates and a plain verdict.
- Observable definition of success: AC-001 to AC-014 pass on the merged commit; the re-check report says "safe to submit the build from <commit>: yes/no" with evidence.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Demo: a tap on a Team, an Org or a member row returns to the run list; nothing opens (372). 352 opened them | The Team, Org or member opens with its conversation, as on a real node | Standalone and delegated runs open as now | investigation-notes D-4 (1–6); 734 demo-check CHECK lines |
| BEH-002 | Contract | SCN-001 | The demo's `/ws/agent/:id` route refuses every run that is not a standalone agent (4004) | The demo serves a member's own stream named with its root (`root_kind`, `root_run_id`) as the node does: connected, status, snapshot, then its live frames; a command on it is refused with `COMMAND_NOT_ON_MEMBER_STREAM`; a wrong or partly named root is not found (4004) | The standalone route's answers; the Team stream's answers | `agent.ts:90–103`, `agent-stream-handler.ts:104–197`, `demo/streams/index.ts` |
| BEH-003 | User, Contract | SCN-002 | Demo: More → Messages shows "These messages can't be shown" and raw JSON (both 352 and 372) | Messages shows the participant's messages, newest first, as on a real node | Message content, reference files and their opening | investigation-notes D-3 |
| BEH-004 | User | SCN-003 | After sending from the composer, the run screen stays scrolled up and zoomed (zoom 1.0672, `scrollY` 145; "Back to runs" at y 12 under a 62 pt status bar); measured on a real node and in the demo | After the keyboard closes, the page is where it was before the composer was focused, at zoom 1; nothing is under the status bar or clipped at the right edge | The composer sits right above the keyboard while it is open, the header stays visible (CRR-006 F-10); the desktop composer unchanged | investigation-notes D-1 table |
| BEH-005 | User | SCN-004 | Node stopped, user idle on an open run: the header stays green / "Idle"; only Send says the node is not connected | The header shows the error dot and "Not reachable" within a few seconds; when the node answers again, the run's real status returns | A brief deliberate reconnect (page back after ≥ 30 s hidden) shows no "Not reachable"; a remote run's unreachable notice and its body unchanged; Send's own message unchanged | investigation-notes D-2 |
| BEH-006 | Operational | SCN-005 | 734 probes kept as copies; no written way to re-run them | A guide says how to re-run them against a later build | The probes are never committed | PM message 2026-12-05 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Apple's reviewer | Tries the app through the demo | Every demo row and view opens | No network in the demo |
| Phone user on a real node | Talks to runs | The screen stays usable after typing; sees when the node is gone | Same `/mobile` on iOS, Android, a phone browser |
| Founder | Submits iOS 1.5.15 with the stable 1.5.15 release | A verdict on a merged commit and better store screenshots | No tag, no `release-ios.yml`, no App Store Connect from this Task |
| PM / later Task | A short pre-submission check of the stable tag's iOS build | Re-runnable probes with exact steps | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Open a Team, an Org and a member in the demo (iPhone and iPad) | SCN-001 |
| UC-002 | Open a participant's Messages in the demo | SCN-002 |
| UC-003 | Type and send on the phone's run screen, then go back (real node and demo) | SCN-003 |
| UC-004 | Stay on an open run while its node goes away and comes back | SCN-004 |
| UC-005 | Re-check a fixed iOS build and re-run the 734 probes later | SCN-005 |

### Out Of Scope

- The server and anything it answers besides the `/mobile` web bundle it serves; the contracts packages. D-1 and D-2 change the `/mobile` web screens, which a real node also serves; the Task allows that for D-1 when said first, and D-2 can be shown nowhere else (DEC-004). Nothing else of what a node serves changes.
- The native iOS and Android code (D-1 is a page cause, investigation-notes D-1). The desktop app's behavior and look.
- A live connection signal for the run list (it keeps its check-based "Can't reach", `MobilePairedShell`). Desktop's run header.
- Tagging, `release-ios.yml`, App Store Connect, uploading screenshots to the store.
- The project rule files: DESIGN.md, TESTING.md and RELEASE.md are not changed (founder's word needed; lesson L7). Tests and the iOS README may change as the change needs.

### Non-Goals

- Detecting a silent network loss that the socket itself does not notice (no ping timeout is added); D-2 covers a closed or refused connection, the 734 case.
- A new demo storyline or new demo content.

### Preserved Behavior Boundary

- BEH-001..005 "Intentionally Preserved" columns.
- Real-node results of 734 (run list, run, Files, media, Team and member, New run, node stopped ×3, leave and come back) stay passing (AC-012).
- The 1.5.14 (352) app against a node with this change: nothing native changes, so 734's compatibility result stands for everything but the `/mobile` page itself, which AC-012 covers on the new app.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The demo serves a Team's or an Org's member on its own agent stream, named with its root, with the node's answers: connected, the member's status, its stored snapshot, then its live frames; commands refused as on the node; an unknown member, a wrong root or a partly named root is not found | BEH-001, BEH-002 | High (blocks submission) | Since 688 C-6 every member opens from this stream | The demo's standalone stream already produces these answers for any demo agent (`openAgentStream`) | Task D-4; DEC-001 |
| REQ-002 | A demo UI test in the iOS smoke set opens a Team (its member conversation shows), another member of it, and an Org (its member conversation shows), on the iPhone, and fails if any of them returns to the list | BEH-001 | High | D-4 came back unseen: no test opened one | XCUITest already drives the demo (`DemoUITests`) | Task D-4 |
| REQ-003 | The demo answers a participant's Messages with the current contract: at most 50 messages newest first (`createdAt` descending, then `messageId`), after `before` when given, `counterparts` for the page's agents the root's tree does not name (none in the demo), and `hasMore` | BEH-003 | Medium | The strict contract since 565 | The contract schema parses it | Task D-3 |
| REQ-004 | Tests prove REQ-001 and REQ-003 on the demo's own source (streams; Messages for a Team's, an Org's and a standalone run's participant, parsed by the contract, with a `before` page) | BEH-002, BEH-003 | Medium | Neither had a test | — | TESTING.md Choosing the path |
| REQ-005 | Focusing a text field of `/mobile` does not zoom the page | BEH-004 | Medium | WebKit zooms a focused field under 16 px; the zoom stays after the keyboard closes | Zoom measured = 16/15; every other `/mobile` field is 16 px and does not zoom | DEC-002 |
| REQ-006 | When the keyboard closes, the `/mobile` page's own scroll is back where it was before the field was focused | BEH-004 | Medium | WebKit keeps the scroll it used to reveal the field | `window.scrollTo(0, 0)` restored the header in the measurement | DEC-003 |
| REQ-007 | An open run's header shows the error dot and "Not reachable" when the connection of the stream that shows the run is lost and the next attempt to reconnect fails too; it shows the run's status again when the stream is connected again | BEH-005 | Low | 734 step 3.11 | The stream reports loss and reconnection; the header's builder has the form | DEC-004, DEC-005 |
| REQ-008 | The 1.5.14 app, the Android app and the desktop are unaffected beyond REQ-005..007: no native change; the D-1/D-2 changes stay inside `/mobile`; the desktop composer's metrics and look and the desktop run views unchanged; no other behavior change | BEH-004, BEH-005 | Medium | Shared web code; the same `/mobile` pages run in the Android app and a phone browser/PWA | — | Scope Guardrail; PM conditions 2026-12-05 |
| REQ-009 | A re-check of the merged commit: the demo walk on iPhone and iPad including Team, Org, member and Messages; the iOS smoke tests; a real-node Team and member; D-1 and D-2 on a real node; new demo screenshots kept as store candidates; a verdict "safe to submit the build from <commit>: yes/no" | BEH-001..005 | High | Task "THEN a RE-CHECK" | 734 did the same on 372 | Task |
| REQ-011 | The iOS demo UI test of scanning the demo code passes on a slow simulator: it waits for a state that stays (the demo open), not for the "Demo code found" hint the scanner shows for 0.7 s | — | Medium (release reliability) | It failed the beta.13 release's iOS job on attempt 1 (attempt 2 passed) | XCUITest polls about once a second (the failure log checks at 22.38 s and 26.33 s), so a 0.7 s hint can fall between checks | Task comment 2026-12-07 (FU-REL13-01); DEC-007 |
| REQ-010 | The 734 probes stay re-runnable, with exact steps against a later build (`probe-rerun-guide.md`), used once by the re-check and corrected where a step is wrong | BEH-006 | Medium | A later Task checks the stable tag's build | The probes ran in 734 | PM message 2026-12-05 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | BEH-002 | Demo stream test: open `/ws/agent/<member>?root_kind=agent_team&root_run_id=<team>`, and the same for an Org member | `CONNECTED`, `AGENT_STATUS` (the member's), `AGENT_STREAM_SNAPSHOT` with its history; a world change of that member arrives as a frame | Root of the wrong kind, another root, only one of the two parameters, or an unknown member: close 4004; `SEND_MESSAGE` on it: `COMMAND_NOT_ON_MEMBER_STREAM`, nothing sent | Web unit test (demo) |
| AC-002 | REQ-001 | BEH-001, SCN-001 | iOS demo, iPhone: tap a Team row, then another member of that Team, then an Org row | Each shows its conversation (member's messages), not the run list | — | REQ-002's UI test; re-check walk |
| AC-003 | REQ-002 | BEH-001 | The iOS smoke (`ios-simulator-smoke.sh`) | The new demo test runs in it and passes; on the 372 code it would fail | — | Implementation runs it; the re-check runs the smoke |
| AC-004 | REQ-001 | SCN-001 | Demo: send a message to a Team member through the composer | The send goes on the Team's stream as on a node; the member's reply shows in the member's conversation | — | Web test or demo walk |
| AC-005 | REQ-003, REQ-004 | BEH-003, SCN-002 | Demo Messages of a standalone run's participant, a Team member, an Org member | Parsed by `collaborationParticipantMessagesDtoSchema`; newest first; `counterparts: []`; `hasMore: false`; a `before` at the newest message returns only older ones | Unknown root or participant: the GraphQL error as now | Web unit test (demo); demo walk shows the list |
| AC-006 | REQ-005 | BEH-004, SCN-003 | Run screen on a phone width; composer focused | Computed font size of every `/mobile` text field ≥ 16 px; on iOS the web view's zoom stays 1.0 | Desktop composer stays 15 px and its mention highlights stay aligned with the text | Component test + mobile-shell probe case; native measurement (D-1 probe copies) on the implementation's build |
| AC-007 | REQ-006 | BEH-004, SCN-003 | Real node and demo: open a run, type, send, keyboard closes | Page `scrollY`/`scrollX` back to their value before the focus (0 on the run screen); "Back to runs" below the status bar (y ≥ 62 pt on iPhone 17) and a tap on it returns to the list | With the keyboard open, the composer is right above the keyboard and the header visible, as now | Mobile-shell probe case; iOS measurement with the D-1 probe copies; re-check walk |
| AC-008 | REQ-007 | BEH-005, SCN-004 | Unit: the view's stream is lost, then its reconnect attempt fails | Header: error dot, "Not reachable" | One loss followed by a successful reopen (a re-synchronisation): never "Not reachable" | Web unit tests (stream reconnection + run header) |
| AC-009 | REQ-007 | BEH-005, SCN-004 | Unit: after AC-008, the stream connects again | The header shows the run's status again | The view closed while unreachable: nothing remains for a later view of the same run that connects | Web unit tests |
| AC-010 | REQ-007 | BEH-005, SCN-004 | Real node: idle on an open standalone run, then on a Team member; stop the node | Within 10 s the header shows "Not reachable" without any user action | — | Re-check (real node, 734 step 3.11 style) |
| AC-011 | REQ-008 | BEH-004, BEH-005 | Desktop app (renderer), and a desktop-width page | Composer font 15 px and looks unchanged (a desktop-width screenshot of the composer before and after, same metrics), mention mirror aligned; no "Not reachable" header on the desktop; the D-1/D-2 changes take effect only under the `/mobile` root | — | Existing desktop component tests stay green; a desktop-width browser check with screenshot (PM condition 2026-12-05); code review |
| AC-016 | REQ-011 | — | `DemoUITests.testScanningTheDemoCodeOpensTheDemo` in the smoke | It taps Scan with the demo code injected and passes when the demo opens; nothing in it waits for "Demo code found"; the scanner and its 0.7 s pause are unchanged | — | Implementation runs the smoke; the re-check's smoke passes |
| AC-015 | REQ-005, REQ-006, REQ-008 | BEH-004 | Android app (WebView) on a node with this change | The run screen's walk (open a run, type, send, keyboard closes, back) works as before: no zoom, no shift, ← returns; the composer at 16 px fits | — | Android emulator run of the same walk when an emulator is available here (TESTING.md "Android emulators"); otherwise recorded as untested with its risk in the validation report (PM condition 2026-12-05) |
| AC-012 | REQ-009 | all | Re-check of the merged commit, in a detached validation worktree, Release build with the store's version numbers | Demo walk iPhone + iPad including Team, Org, member, Messages: every screen opens, no error text; smoke 100 % pass; real-node Team and member open and talk; AC-007 and AC-010 on the real node; screenshots kept, named by screen | Any FAIL gives the verdict "no" with its finding | API/E2E validation report |
| AC-013 | REQ-009 | — | New demo screenshots | Full-size, named by screen, iPhone portrait and iPad landscape upright, no test UI or simulator debris; saved as store candidates in the evidence | — | Re-check evidence |
| AC-014 | REQ-010 | BEH-006 | The re-check follows `probe-rerun-guide.md` for the demo probes | The steps work as written or are corrected in the guide; the final report names the guide's path | No pairing link in the kept evidence (search: no match) | Re-check report |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Reviewer / user | See how a Team and an Org work | Demo run list: Team or Org row, a member row | Try demo | Tap the Team → its first member's conversation; tap another member; tap the Org → its member | Each conversation shows | — | Supported Normal Scenario | 734 FU-001; 352 behavior | REQ-001/002, AC-001..004 |
| SCN-002 | User | Reviewer / user | See the messages between agents | Run → More → Messages | A demo run open | Open Messages | The list shows; a reference opens | — | Supported Normal Scenario | 734 FU-002 | REQ-003/004, AC-005 |
| SCN-003 | User | Phone user | Talk to a run | Run screen composer | A run open (node or demo) | Tap composer, type, Send, keyboard closes, tap ← | Screen in place, ← returns | — | Supported Normal Scenario | 734 FU-003, D-1 measurement | REQ-005/006, AC-006/007 |
| SCN-004 | User | Phone user | Know the node is gone without acting | Run screen, idle | A run open on a node | Node stops (or the network to it drops with a closed connection) | Header "Not reachable"; back to status when it returns | Deliberate resync: no change | Supported Normal Scenario | 734 FU-004 | REQ-007, AC-008..010 |
| SCN-005 | Operational | PM's later Task | Check the stable tag's iOS build before Apple | `probe-rerun-guide.md` | A tag and its run number | Build, run probes, keep redacted evidence | Same facts as 734/738 measured | — | Supported Normal Scenario | PM message | REQ-010, AC-014 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (small; no Product Design request)
- Linked UI/UX or interaction supplement: N/A — not applicable
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable
- Product ticket record and folder (externally owned): N/A — not applicable
- Design repository revision or commit: N/A — not applicable
- UI/UX user-confirmation reference: N/A — not applicable
- Approved visual-reference baseline: the current `/mobile` run screen; "Not reachable" with the error dot is the existing form of `mobileRunSubjectLine` (a remote run already shows it)
- Normative visual and interaction details: header "Not reachable" + error dot (REQ-007); the `/mobile` composer text at 16 px (REQ-005)
- Explicitly illustrative fixture content or permitted implementation variation: the exact keyboard-close signal and the composer's 16 px mechanism are design choices
- Required screens, states, transitions: AC-002, AC-005, AC-007, AC-008..010
- Product decisions that need the user: none (DEC-002, DEC-004)

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-007, AC-008 | Reliability | No "Not reachable" flicker for a single loss that reconnects at the first attempt | Page resume re-synchronisation, a snapshot gap reopen | Unit test |
| QR-002 | REQ-009, AC-014 | Security | No pairing link, credential or grant in kept evidence (search for `pairing%3DeyJ`, `pairing=eyJ`: none) | All re-check evidence | Validation report |
| QR-003 | REQ-005 | Accessibility | Pinch zoom stays possible (no `maximum-scale` / `user-scalable=no`) | `/mobile` | Code review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Data or state that must be preserved: N/A
- Loss, reset, rebuild, or regeneration that is acceptable: the demo world is in memory and rebuilt at each start
- Retention, privacy, compliance, volume, downtime, or operational constraints: QR-002
- Unknowns requiring downstream investigation: none

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Member stream (`/ws/agent/:id?root_kind&root_run_id`) | The demo answers as the node does | `agent.ts:90–103`, `agent-stream-handler.ts:104–197` | — |
| `collaborationParticipantMessagesDtoSchema` | Strict shape and order | contracts `collaboration-participant-messages-dtos.ts` | — |
| WebKit (WKWebView, iOS Safari) | Zooms a focused field under 16 px; keeps the reveal scroll after the keyboard closes | Measured (D-1 table) | Behavior of iOS 27 not measured (only iOS 26.1 runtime installed); the fix does not depend on the version |
| Android WebView | Loads the same `/mobile` | `autobyteus-android` | The 16 px font and the scroll restore must be harmless there (scroll unchanged → nothing to restore) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `probe-rerun-guide.md` | How to re-run the 734 probes against a later build | REQ-010, AC-014 | Current | Approved with SR-001 |
| `evidence/d1/*` | D-1 measurement and its probe copies | REQ-005/006 | Evidence | N/A |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Without the focus zoom, restoring the page scroll at keyboard close is enough to put the screen back | The 16 px experiment was not run (load 250–360) | The implementation measures the combined fix with the D-1 probe copies on its build (AC-006/007) | Open |
| ASM-002 | The socket closes promptly when a node stops (connection refused/reset), so the loss is seen | AC-010 | Re-check on a real node | Open (734: Send reported "not connected" at once) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the demo serve a member? | Must match the node, or the client's member open (DEC-016 of 688) fails or behaves differently | (a) the node's member stream contract in the demo; (b) make the client fall back | (a): the demo is a stand-in for the node; the client stays one path. Commands answer as the node does, so a demo-only send path cannot appear | Solution Designer | Decided |
| DEC-002 | How is the focus zoom prevented? | Zoom stays after the keyboard and clips the screen | (a) 16 px text on `/mobile` fields; (b) viewport `maximum-scale=1` | (a): the standard iOS practice, keeps pinch zoom (accessibility); every other `/mobile` field is already 16 px. (b) disables pinch zoom in WKWebView. The desktop keeps 15 px | Solution Designer | Decided |
| DEC-003 | What does the page do when the keyboard closes? | Leftover scroll puts the header under the status bar | (a) restore the scroll from before the focus; (b) always scroll to the top; (c) native inset/offset reset | (a): correct for any `/mobile` screen (a scrolled list keeps its place), page-only (no native release needed beyond the web bundle), and measured to work on the run screen. (c) needs native code and an app update and leaves the 1.5.14 app as is | Solution Designer | Decided |
| DEC-004 | Where does D-2 show, and is changing the served `/mobile` acceptable? | The Task scopes changes to what a node serves to D-1 "when said first" | The only place that knows a run's stream is the `/mobile` page; the native shell does not | Show it in the run header with the existing "Not reachable" form (as a remote run and the run list say it). It changes the `/mobile` bundle a node serves, as D-1 does; this is said first to the PM in the handoff notice | Solution Designer | Decided |
| DEC-005 | When is "Not reachable" shown? | Too early flickers on a deliberate reconnect; too late is not useful | (a) at the first loss; (b) after a grace time; (c) when the first reconnect attempt also fails | (c): a re-synchronisation reconnects at its first attempt and never shows it; a stopped node shows it after the first retry (about 1–2 s). Cleared when the node binds the stream again | Solution Designer | Decided |
| DEC-007 | How does the scan test stop depending on the 0.7 s hint? | A flaky test fails a release job | (a) wait only for the demo to open; (b) a test-only launch setting that lengthens the pause; (c) wait longer for the hint | (a): the user's outcome is the demo opening, and that state stays. (b) adds production code only a test reads (DESIGN.md rule 11). (c) does not help, because the hint is gone before the next check. The hint itself is then not asserted by a UI test; the scanner's code for it is unchanged (accepted) | Solution Designer | Decided |
| DEC-006 | Run the D-1 16 px experiment now? | It proves ASM-001 | Load 250–360; no deadline | Not now; the implementation measures the fix on its own build with the same probe copies (AC-006/007) | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-002, AC-004 | SCN-001 | — |
| REQ-002 | UC-001 | BEH-001 | AC-003 | SCN-001 | — |
| REQ-003 | UC-002 | BEH-003 | AC-005 | SCN-002 | — |
| REQ-004 | UC-001, UC-002 | BEH-002, BEH-003 | AC-001, AC-005 | SCN-001, SCN-002 | — |
| REQ-005 | UC-003 | BEH-004 | AC-006 | SCN-003 | evidence/d1 |
| REQ-006 | UC-003 | BEH-004 | AC-007 | SCN-003 | evidence/d1 |
| REQ-007 | UC-004 | BEH-005 | AC-008..010 | SCN-004 | — |
| REQ-008 | UC-003, UC-004 | BEH-004, BEH-005 | AC-011, AC-015 | — | — |
| REQ-009 | UC-005 | all | AC-012, AC-013 | all | — |
| REQ-010 | UC-005 | BEH-006 | AC-014 | SCN-005 | probe-rerun-guide.md |
| REQ-011 | UC-001 | — | AC-016 | — | beta.13 `ios-attempt1-failures.txt` |

## Architecture Phase Input

- Approved scenario IDs and product-level behavior paths architecture must map: SCN-001..005.
- Product and system constraints architecture must preserve: the node's member-stream contract; the participant-messages contract; CRR-006 F-10 (composer above the keyboard, no scroll container on the conversation root); desktop composer metrics; the reconnect scheduler's behavior.
- Decisions intentionally deferred to architecture design: the keyboard-close signal; where the stream-loss state lives; how the 16 px applies to `/mobile` only.
- Technical facts architecture should verify: the run id a member's stream is keyed by versus the view's `state.runId`; whether `dropConnection` emits `lost`.
- Known feasibility or integration risks: ASM-001, ASM-002.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction, user informed 2026-12-05)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-001)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
