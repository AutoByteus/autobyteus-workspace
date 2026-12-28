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
- Code Review Report: `code-review-report.md` (CRR-001, pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A`
- Current API/E2E Revision ID: `N/A` (first round)
- Current Investigation Round: 1
- Trigger: `code_reviewer` message, source review passed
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

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-07 | The user watches or controls the agent's computer; the agent finishes and destroys it, or the node restarts (update), or he removes the phone on the computer | the agent at the end of its task; the node owner updating; the owner removing a lost phone | 0 (each happens by itself or by the owner while he watches) | the tool call is scripted; restart by signal | Passed |
| API-09 | He is away from home, takes over, goes back to the page to read something, and takes over again at once | the user, because of what he sees | 1 (network delay) | 150 ms each way added by the proxy, a slow mobile link | Passed |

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

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: none.
