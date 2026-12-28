# API/E2E Coverage Investigation: autobyteus-986

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved, SR-004)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (DS-001..DS-008)
- Supplemental Task Artifacts: `follow-ups.md`, `evidence/prototype/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-003, round 3, pass; CRR-002 was the failure origin of round 1)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A`
- Current API/E2E Revision ID: `API-REV-002` (round 2 complete: Pass)
- Current Investigation Round: 2 (see "Round 2" below)
- Trigger: `code_reviewer` message, the fix of API-08 passed source review (IR-002, `299c3266da`)
- Task size / architectural risk: `Medium` / `High` (reviewed route)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A paired phone may list, view and control the computers of an application's own agents, through that application's page
(REQ-001/002). On the phone, **Take over** and a tap on the picture open AutoByteus's one screen viewer (renamed
`MobileDesktopViewer`) over the application (REQ-004/005). In Control two fingers belong to the picture (REQ-006) and the
keyboard never covers the tapped place (REQ-007). One stream per computer from the phone (REQ-008). Pages built with the
earlier SDK keep working (REQ-009). The page pass and typed text reach no log (REQ-010). The page's picture returns by
itself after the phone was put away (REQ-011). The node side adds two routes to `phone-permissions.ts`; the SDK and the
host talk through additive contract-"4" `computer-viewer` messages.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-013.
- Real-use scenarios added from the implemented behavior: API-09 (back, then Take over again at once, with network
  delay; the node allows 2 streams per phone and the hand-over holds 2), API-07 (the agent finishes and removes its
  computer while the user watches it), rotating the phone while in Control (inside API-06 and API-08).
- Scenarios that fit no listed use case: `None`.
- Designer-rejected: two people controlling one computer at once (not tested).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 live picture in the page on the phone | Changed | Refused before | Prove new behavior on real apps and a real computer |
| UC-002, UC-003 take over, give back | New | - | Real iPhone and Android apps |
| UC-004, UC-005 two fingers, keyboard | Changed | noVNC lost taps; iPhone keyboard covered the picture | Real apps, real gestures and real software keyboard |
| UC-006 tap on the picture | New | - | Automated phone browser |
| UC-007 access ends | New | Page pass rules | Node tests, phone browser, real app with a real computer |
| UC-008 lock or background during Control | Passing through | Viewer rule | Real apps |
| UC-009 earlier-SDK application | New | Refused before | Durable test with a page of the published SDK 0.7.1 (none exists) |
| UC-010 desktop | Passing through | SDK now wraps the picture in a box on desktop too | Real desktop app, view and take over |
| UC-011 phone Computers view | Passing through | Shares the viewer that changed | No browser case exists: add one |
| UC-012 every other computer refused | Passing through | Existing refusals | Node tests, live refusals |
| UC-013 page picture returns | New | - | Real apps |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | - | - | - | - |
| API / transport / contract | Yes | Two routes opened to phones; iframe messages added | Node route tests, server e2e (IMP-01, 03), CFA-10 (not run) | Real computers behind the routes | Live computer suite |
| Frontend component / state | Yes | Phone viewer, navigation, SDK screen states | 460 web specs, 101 SDK tests | Real WebViews | Real apps |
| Browser integration / user journey | Yes | Take over from a sandboxed page to the host viewer | Phone probe MSP-986 (headless Chrome, scripted screen) | Real touches, real keyboard, real computer, page visibility | Real apps |
| Authentication / session / permissions | Yes | Phone page pass now reaches computers | Node access tests | Removal while viewing a real computer | Real app journey |
| Desktop renderer / web-equivalent UI | Yes | SDK box around the picture; host components | Web specs, IMP-12 (phone shell at wide window) | Layout and input in desktop Studio | Real desktop app |
| Desktop shell / Electron-specific integration | No | No electron/preload file changed | Electron console diagnostics (IMP-07) | - | Covered by the desktop journey anyway |
| Process / lifecycle | Yes | Phone lock/background; node restart while viewing | MSP-986-5 stands in a hidden page | Real suspension of WKWebView / Android WebView | Real apps |
| Persisted-data transition | No | - | - | - | - |
| Worker / queue / distributed coordination | No | - | - | - | - |
| External integration | Yes | Path outside the home (HTTPS / Tailscale) | None | `wss` address from an `https` node, a proxy in the path, delay | HTTPS way through a TLS proxy with delay |

## Project Execution Discovery

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers` (branch
  `codex/autobyteus-986-phone-app-computers`, code `0f588502d2`, HEAD `ba01e95da3`)
- Stack: pnpm monorepo; Fastify/TypeScript node; Nuxt phone bundle served by the node; Electron desktop; native iOS
  (WKWebView) and Android (WebView) wrappers; Computer Engine extension (VM + container per computer).
- Testing guideline: `TESTING.md`, `TEST-CATALOG.md`
- Conflicting or unclear instructions: none found.
- Changed build-input paths: `autobyteus-application-frontend-sdk/package.json` (its `test` script gains two files). It
  changes no build step, so no fresh-start build case.
- Secrets: none needed; the scripted AGY CLI drives the computer tools, no model or key.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, probes, emulators, evidence | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases= --output-dir=`; E2E under `env -i`; web specs `--maxWorkers=2`; one heavy run at a time; own AVD, deleted after; `isolated-app start --build` for the real desktop app |
| `application-computers-live.e2e.test.ts` header | live computers | test engine host, `RUN_COMPUTER_LIVE_E2E=1`, about 20 minutes |
| `computers/helpers/test-engine-host.mjs` | test engine VM | `--package <extensions>/computer-engine --dir --short-dir --share-rw --remove` |
| `docs/isolated-app-instances.md` | desktop app | isolated data root; never the user's app |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built node, contracts, SDK, phone bundle, sample | worktree | package builds | one at a time | build exit 0 | - |
| Test engine VM | worktree + `autobyteus-extensions/computer-engine` | `test-engine-host.mjs` in the background | own folders under `/tmp/a986-api` | prints the three values | SIGTERM with `--remove`; check no lima process is left |
| Journey node | worktree | temporary vitest stack file (copy kept in `evidence/api-e2e/`) | own HOME, data root, port | `/rest/health` | stop file; containers removed by exact name |
| TLS proxy with delay | scratch | temporary node script | own certificate authority, trusted only in my simulator | HTTPS health | stop; simulator deleted |
| iPhone simulator | - | my own `a986-iphone` | one device app at a time | boot status | delete |
| Android emulator | - | my own AVD `autobyteus986_api35`, own port | after the simulator is shut down | `sys.boot_completed` | kill and delete the AVD |
| Desktop app | worktree | `pnpm --silent isolated-app start --build` | isolated data root | the JSON it prints | `isolated-app stop` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Application computers | the sample Computer Desk; its agent calls `create_computer` through the scripted AGY CLI | real containers in the test engine only | removed by the run |
| An application of the earlier SDK | the published `@autobyteus/application-frontend-sdk@0.7.1` (tag `application-sdk-v0.7.1` = base `5de16f128b`) | public package | fixture committed |
| A screen that records input | the phone probe's RFB screen; in the computer, a page in its Chromium that writes what it got into its title | no personal data | removed with the computer |
| Paired phones | `POST /rest/remote-access/pairing-sessions` on the journey node | links only in mode-600 files, never printed | node data deleted |

## Persisted Data Transition Coverage Basis

`Not Affected` (design spec; no stored field changed).

## Independent Group Pick

**Not independent:** I had read the handoff's Test Impact Plan before writing this pick. The pick below is from the
diff (`git diff --name-only 5de16f128b HEAD`), a search of all tests for the renamed `MobileNodeDesktop` (no hit) and the
catalog's "Changes that reach other features" (3: phones newly allowed on two routes; 7: the phone probe harness changed,
registration only).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `computers` | application computers, desktop streams, VNC viewer, the live suite | 3 |
| `app-pages` | application page host, page computer routes | 3 |
| `app-sdks` | frontend SDK, contracts, Computer Desk sample | - |
| `phone` | phone viewer, navigation, composables, phone probe | 7 |
| `node-access` | two routes added to phone permissions | 3 |
| `remote-access` | phone routes e2e; reaching the node from a phone | 3 |
| `web-shell` | localization messages | - |
| `android-app` | `DesktopFullScreenController.kt` | - |
| `others` | every ticket | - |

Union:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `computers`, `app-pages`, `app-sdks`, `phone`, `node-access`, `remote-access`, `web-shell`, `others` | Both | reuse IMP results; phone probe module extended and rerun; live computer suite run |
| `user-files` | Implementation only | **My pick missed it:** `ImageViewer.vue` uses the changed `usePictureZoom`. `usePictureZoom.spec.ts` ran in IMP-04; the viewer's zoom specs run in API-03 |
| `desktop-shell` | Implementation only | No electron file changed; its one test naming changed code ran in IMP-07. The desktop app is exercised by API-10 |
| `android-app` | Both | the change is one comment (checked); no rerun; the app is built and used in API-08 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `server/tests/unit/node-access/node-route-permissions.test.ts`, `unit/api/{rest,websocket}/app-pages/*` | which callers reach which computer routes | AC-006, 007 | Still Valid | IMP-01 | Reused |
| `server/tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts` and phone page isolation e2e | phone routes on the built node | AC-006 | Still Valid | IMP-03 | Reused |
| `server/tests/e2e/applications/computers/application-computers-live.e2e.test.ts` (CFA-01..11) | application computers with real computers; CFA-10 rewritten: a paired phone now lists and watches | AC-001, 006 | Still Valid (rewritten), never run | handoff "Not run" | Run whole (API-05) |
| web specs (40 files), SDK and contracts tests | viewer, gestures, keyboard, navigation, hosted screen states | AC-002..005, 007, 012, 013 | Still Valid | IMP-04, 06 | Reused |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs` (MSP-986-1..8) | the flow on the built phone bundle | AC-001..005, 007, 008, 010, 013 | Needs Update: no earlier-SDK page (AC-009), no Computers view (AC-012), hand-over stream count not measured (AC-008), node log at warning level only (AC-010) | handoff; module read | Extend (API-04) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-002..008, 010, 012, 013 (implementation level) | No user sequence | unit, server e2e, web specs, SDK, typecheck, guards, neighbouring probe cases | Reused | IMP-01..07, IMP-09..12 | run at `d533436050`, `380f4c5fea`, `a249b63ada`; `git diff` to `0f588502d2` shows no change to the code each exercises |
| API-02 | - | No user sequence | builds | Existing Test | contracts, SDK, server, phone bundle, Computer Desk | needed by every run below |
| API-03 | AC-012 (shared zoom) | No user sequence | web specs | Existing Test | `FileViewer*.spec.ts`, `MobileFileViewer.zoom.spec.ts` | not among IMP-04's files |
| API-04 | UC-001..007, 009, 011, 013; AC-001..005, 007..010, 012, 013 | UC-*, as written | built phone bundle + node, headless phone Chrome | Durable | `test:e2e:mobile-shell --cases=MSP-986-1..10` | adds MSP-986-9 (earlier-SDK page), MSP-986-10 (Computers view), stream overlap, node log at debug |
| API-05 | AC-001, 006; computers preserved | No user sequence | built node, real computers | Existing Test | the live suite, whole | CFA-10 never ran; both page-route files changed |
| API-06 | UC-001..005, 008, 013; AC-001, 002, 003, 005, 013 | UC-*, as written | iPhone app (simulator), real node, real 1920×1080 computer | Journey | XCUITest against the journey node | only real touches and the real keyboard show this |
| API-07 | UC-007; AC-007 | Passed | iPhone app, real computer | Journey | with the viewer open: the agent destroys the computer; node restart; the phone removed | real app and real computer |
| API-08 | UC-001..005, 008, 013; AC-001, 002, 003, 005, 013 (ASM-001) | UC-*, as written | Android app (emulator), real node and computer | Journey | real touches (two fingers included) and the soft keyboard | Android wrapper is unproven |
| API-09 | UC-001, 002; AC-011, AC-008 | Passed | iPhone app over `https` through a TLS proxy with delay, real computer | Journey | AC-001 and AC-002 again; back and take over at once; count streams | the outside-home path |
| API-10 | UC-010, 009; AC-009 (desktop), AC-010 | UC-*, as written | desktop app of this commit → journey node, real computers | Journey | view, take over, type in the page, Computer Desk and the 0.7.1 page | desktop criterion |
| API-11 | UC-012; AC-006 | UC-*, as written | journey node, real computers | Journey | phone credential and page pass ask for the user's own and a plain run's computer | live refusal |
| API-12 | UC-001, 002; AC-010 | UC-*, as written | node log at debug, simulator log, logcat, desktop logs | Journey | search for the page pass and the typed text | criterion is about logs |
| API-13 | UC-009; AC-009 | UC-*, as written | the published Marketing and Job Search pages on the phone bundle, scripted screen | Temporary Probe | install from the public list, open, look at the computer | the two installed applications the requirement names; depends on the public list, so not durable |
| API-14 | UC-011; AC-012, AC-002 (same viewer) | UC-*, as written | iPhone and Android app, Computers view, a real Linux desktop as the node's desktop | Journey | open a run's Desktop, take control, tap the field, Keyboard, type, tap the button with the keyboard open | the fix is in the viewer both views share |
| API-15 | UC-001 (O-3) | Passed | iPhone app and simulator Safari | Temporary Probe | the lost tap after a drag: other kinds of drag, a longer wait, the same page with the tap layer switched off, a minimal page in Safari | is it the simulator's drags, or the product? |
| API-16 | UC-005 (C-15) | Passed | Android app, Gboard's small voice bar | Journey | dictate, make the keyboard small, see whether dictation goes on | the reviewer's open question |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-07 | The user watches or controls the agent's computer; the agent finishes and destroys it, or the node restarts (update), or he removes the phone on the computer | the agent at the end of its task; the node owner updating; the owner removing a lost phone | 0 (each happens by itself or by the owner while he watches) | the tool call is scripted; restart by signal | Passed |
| API-09 | He is away from home, takes over, goes back to the page to read something, and takes over again at once | the user, because of what he sees | 1 (network delay) | 150 ms each way added by the proxy, a slow mobile link | Passed |
| API-15 | He scrolls the application's page with a finger that starts on the computer's picture, then taps Take over or another button | the user, to reach what is lower or higher on the page | 0 | XCUITest's drags; temporary variants of the sample page (diagnostics, never committed) | Passed |
| API-16 | He dictates into the computer and makes the keyboard small to see more of the picture | a user who dictates | 0 | nothing | Passed |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-04 (MSP-986-9) | `autobyteus-web/tests/e2e/phone/` (module and a fixture page built from the published SDK 0.7.1) | AC-009 requires an automated test with a page of the present SDK; none exists |
| API-04 (MSP-986-10) | same folder | the phone's Computers view has no browser case, and it now shares the changed viewer |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | `mobile-applications-986-cases.mjs` | measure the most streams open at once (AC-008); node log at debug with every request logged (AC-010) | |

## Durable Coverage To Remove

`None`

## Desktop Application Validation Plan

- Desktop framework: Electron. Guideline: `TESTING.md` "Isolated desktop instance", `docs/isolated-app-instances.md`.
- Web-equivalent behavior: everything this ticket changed for desktop (host components, the SDK's box).
- Shell-specific behavior: none changed.
- Approach: the real desktop app built from this commit, isolated data root, connected to the journey node as a remote
  node (Nodes), so one node and one engine serve every surface.
- The user's running app and data are not touched.

## Live Environment And Fixture Plan

- Order: builds → test engine → live suite → phone probe → journey node → iPhone → Android → HTTPS → desktop.
- One heavy run at a time; the load is recorded before each.
- The journey node: built `dist/app.js`, own HOME/data/port, node access on (owner credential), Computer Engine from a
  test-signed catalog, scripted AGY, log level debug. Two applications: Computer Desk, and "Computer Desk 0.7.1".
- Never a node desktop on port 5900 of this Mac: the journey node's node desktop is a socket of my own.
- Evidence: XCUITest and emulator screenshots, the computer's page title (what arrived), node and device logs.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A physical iPhone and Android phone | no device here; simulator and emulator run the same apps | finger size, real keyboards of other vendors | Yes | user's own check |
| A phone physically outside the home (mobile data, the user's own Tailscale) | Tailscale is stopped on this Mac and is the user's; no public tunnel for a test node | the network itself | Yes | user's own check; API-09 covers the `https` way |
| Agents driven by a real model | the change is below the model; the scripted CLI calls the same tools | none for this change | No | - |
| The published Marketing and Job Search pages (API-13, found while running) | both are private repositories, not on the public application list | their layout on a phone; the SDK calls they use are covered by the published 0.7.1 page | Yes (layout on his phone) | FU-002 |

## Ambiguities Or Reroute Triggers

None.

## Round 2 (API-REV-002)

**What changed since round 1** (`0f588502d2..dff559d2b0`, outside `tickets/`): the phone viewer keeps the keyboard field's
focus at a touch (`useVncSession.setScreenTakesFocus`, `MobileDesktopViewer.vue`), lets go of the field when the keyboard
is put away (`useKeyboardHeight`), a comment in `usePictureZoom.ts`, two documents, specs, and probe case MSP-986-11. No
server, SDK, contract, sample application or Electron file changed. No base merge.

**Group pick (from the diff):** `phone`, `computers` (`useVncSession`), `user-files` (comment only), `others`. The
implementer ran these groups' specs (IMP-17) and all phone probe cases (IMP-15) on this code.

**Reused, not rerun:** API-01 (IMP-17 for the web specs, typecheck and guards), API-03 (comment only; IMP-17),
API-04 (IMP-15: MSP-986-1..11, 11 `Pass`, unexplained browser errors 0), API-05 and API-11 (server unchanged),
API-07 (the viewer's ended states are unchanged; MSP-986-6 in IMP-15), API-10 (the desktop page's picture is the SDK's,
unchanged; `useVncSession` keeps noVNC's focusing unless the phone viewer says otherwise).

**Rerun on the fixed build:** API-08 first (the failure), API-06, API-09 (the keyboard journey over `https`), API-12
(counts after the new journeys). **New:** API-14, API-15, API-16 above.

**Durable coverage:** MSP-986-11 (implementer's) is `Still Valid`: it asserts DS-005 and AC-002 through real routes and
taps. MSP-986-9, -10 and -7 stay. No durable test can raise a real soft keyboard, so API-06 and API-08 remain the proof
of AC-002 on the phones.

**Changes to the round-2 plan while running** (all in temporary harness, none in the product):

- The journey node also gets `AUTOBYTEUS_STARTER_SOCKET` (a path nothing listens on): a node offers a node desktop only
  when a starter started it, so without it the phone shows no Computers entry.
- API-15 gained a fourth copy of the sample page that writes the touches and clicks it receives onto itself.
- Three mistakes of my own test, fixed and rerun: the computer's text field still held what Android had typed; in full
  screen the app turns the iPhone, so the screen image has to be read rotated; on a pinch *together* XCUITest starts one
  finger outside the picture, on the open keyboard (it typed `m`), so on iPhone only a pinch apart is run with the
  keyboard open, and zooming out with it open is shown on Android.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: none.

## Round 3 (API-REV-003)

**Independent group pick** (from `git diff --name-only dff559d2b0 11eca44540`, written before opening the implementation
handoff's Round-3 part): `app-sdks` (the SDK's tap layer is a new file and `computer-screen.ts` uses it; the SDK's test
list), `phone` (`MobileDesktopViewer.vue`, `useKeyboardHeight.ts`, the phone probe cases), `others`. `computers` is not
picked again: nothing under its code paths changed since round 2.

**Changed since round 2** (`dff559d2b0..11eca44540`, outside `tickets/`): the SDK's tap layer moved to
`computer-tap-layer.ts` and adds a passive `touchstart` listener on the page's document (CR-005); the phone viewer no
longer blurs the keyboard field when the keyboard gives its room back (`MobileDesktopViewer.vue`,
`useKeyboardHeight.ts`, CR-004); their specs, the SDK's new test, `MSP-986-11`, one document. No server file. The
developer's plan picks the same three groups; no difference to resolve. `origin/personal` is two commits ahead with
ticket documents only: no merge.

**The rule applied** (`reusing-test-results.md`, and the user's: a passed test is not run again unless a change reached
it):

| Recorded result | Decision | Why |
| --- | --- | --- |
| API-01 (IMP-13..17) | Replaced by IMP-22, 23, 24, which ran on this code | the developer's results, reused |
| API-03, 05, 11 | Still holds | zoom specs' code, server and contracts unchanged since they ran |
| API-04 (phone probe) | Still holds as IMP-23 (all `MSP-986-1`..`11` on this code) | reused |
| API-09 (outside-home `https`) | Still holds | it proves the connection way; nothing about connecting changed; the keyboard behavior is rerun over the LAN |
| API-06 takeover journey with ten pinches, sideways in Control, quick take-over, earlier-SDK application | Still holds | two-finger code, the stream hand-over and the published SDK are unchanged |
| API-08 two fingers | Still holds | two-finger code unchanged |
| API-02 (builds) | Rerun as needed by the runs | the apps must carry the change |
| API-06 keyboard, leaving the app, locking; API-07; API-08 keyboard, Back, away; API-14; API-15 | Rerun | the viewer's keyboard handling or the SDK's tap layer is in what they run through |
| API-10 (desktop) | Rerun | the SDK's `computer-screen.ts` changed this round and `useVncSession` in round 2, after it ran |
| API-12 (logs) | Rerun | counts over this round's new runs |

**Cases of round 3** (new IDs: API-17..19):

| Case ID | What | Reality check |
| --- | --- | --- |
| API-15 | iPhone: drag from the picture, then tap the page's Control (CR-005) | UC-002, as written |
| API-19 | iPhone: tap on the picture opens View only and reaches nothing; drag on it scrolls the page | UC-006, as written |
| API-06 | iPhone keyboard: type, tap, tick, tap, Keyboard again; leave the app and lock | UC-004, 005, 008, as written |
| API-07 | iPhone: computer removed, node restarted, phone removed while watching | UC-007, 012, as written |
| API-08 | Android: type then tap; Back then tap, also in full screen and after turning; away | UC-004, 005, as written |
| API-14 | Computers view in both apps, its keyboard | UC-011, as written |
| API-17 | Android app: switch Gboard to its floating keyboard while typing | `Passed`: the switch is one tap on Gboard's own toolbar, a user who likes it does it while typing |
| API-10 | Desktop app: an application's computer, view and control | UC-010, as written |
| API-18 | Fresh-start build: the SDK `verify` job and the desktop macOS ARM64 job | No user sequence. **Missed in rounds 1 and 2**: the SDK and contracts packages are build inputs (round 1's "no fresh-start build case" was wrong) |

**Changes to the round-3 plan while running** (all in the temporary harness, none in the product):

- The account this run works on was switched during the round. My test node's process and my desktop forwarder stopped
  with it; I started the node again for the Android cases. The node log of the earlier round-3 journeys (iPhone,
  desktop) was overwritten by that start, so API-12 counts the node log of the Android journeys.
- Three mistakes of my Android driver, fixed and rerun: it typed while a button, tapped just before, had the computer's
  focus (twice); and it tapped the middle of the text field in full screen, where the full-screen strip lies over it.
- One iPhone order mistake: the node-restart case removes the computers, so the removal case ran again on a new one.

### Merge of `origin/personal` during round 3 (asked by the user)

Merged `bf4348985f` into the ticket branch as `e373138023`; validated before it: `11eca44540`. Clean, no file touched on
both sides. The base brought autobyteus-987 (test groups put in order: moved tests, `TEST-CATALOG.md`, `TESTING.md`)
and ticket records; no product source (build-configuration edits are test paths only).

| Where the two sides meet | What ran | Result |
| --- | --- | --- |
| 1. Cheap whole-tree checks | licensing, artifact hygiene, `check:contract-dist`, `check:test-catalog`, `check:module-cycles` | Pass; the catalog check names only my temporary harness (rerun after cleanup); one module note (a new edge inside an existing phone group), accepted in the design |
| 1. (heavy, run between the phone runs) | web typecheck, server typecheck | Web: pass, 0 production errors, test files at their baseline (84 in 34). Server: pass, 0 production errors, 712 errors in 242 test files, the baseline (its first run, with my temporary harness present, counted that file's 2 errors and failed only on it) |
| 2. Files resolved by hand | none | - |
| 3. This ticket's tests whose code, fixtures or data the base changed | none: no product source changed | - |
| 4. Incoming tests that exercise code this ticket changed | none: the five incoming edited test files are about compaction, update notices, turn failures, delegated launches and model routing | - |

Everything recorded on the ticket's product code still holds, the fresh-start build (API-18) included: the merge changes
no build input beyond test paths and `test:*` script lines. `codegen:check` does not apply (no GraphQL change).

### Group Evaluation

Judged on the merged catalog (`e373138023`), whose guide asks this of every group where the ticket adds, changes or moves
tests. Groups placed with `pnpm test-catalog:files`; my picture comes from each group's file list and catalog entry and
from running its tests in this ticket. The developer's plan was written before the merge, picks the groups and files, and
gives no one-feature answer; none was asked of it then.

| Group | Test Files Now | Your Answer (`Still one feature`, or what needs to change) | Reason | The Plan's Answer | Where They Differ: What Decided, And What You Reorganized |
| --- | --- | --- | --- | --- | --- |
| `app-pages` | 83 (ticket: 7) | Still one feature | What an application's page may do and how it is shown; the ticket's page computer routes, page pass and page host specs are that | None given | — |
| `app-sdks` | 46 (ticket: 6) | Still one feature | The published packages, devkit and samples; the computer picture and its tap layer are frontend SDK code | None given | — |
| `computers` | 60 (ticket: 8) | Still one feature | A computer and its screen. `usePictureZoomArea.spec.ts` was weighed for `phone`: it stays, because it tests the shared `composables/usePictureZoom.ts`, outside the phone's code, in the mode that frames a computer's picture | None given | — |
| `node-access` | 28 (ticket: 1) | Still one feature | Who may do what on a node. The base split secrets and the credential proxy out of it, which settles the breadth it had | None given | — |
| `remote-access` | 34 (ticket: 1, received: 6) | Still one feature | Reaching a node from another device, and setting that up | None given | Received the six Phone Setup specs below |
| `phone` | 108 (ticket: 10, one spec replaced) | Was not one feature; reorganized | Six specs (`utils/phoneAccess/` ×5, `phoneAccessStore.spec.ts`) prove the computer's Phone Setup panel, whose code only `components/settings/phone` uses and whose component specs are in `remote-access`: a change to Phone Setup needed both groups. What stays is the phone app's screens and flows | None given | `e7bd801a5d`: the specs' folders and the `phoneaccess` code name moved to `remote-access`; `phoneAccessStore.spec.ts` moved to `stores/__tests__/remote-access/` unchanged |
| `user-files` | 37 (ticket: 1) | Still one feature | Files an agent produces or the user opens; the ticket changes one test title in the picture zoom spec | None given | — |

The moved and regrouped specs ran once after the move: 6 files, 88 tests, pass. Catalog check: `pnpm check:test-catalog` after my temporary tests were removed: `3758 test files in 80 groups, 763 folder lines; OK`.
