# API/E2E Execution Coverage Report — autobyteus-781 Applications on the phone

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, the code reviewer's CRR-002 Pass of IR-002 (code `46f2736aba`, review documents `7100a85c0d`)
- Prior round reviewed: none
- Base merged since the prior round: No
- Deviations from the investigation's plan, and why: MSP-781-8 (iPad split on the phone bundle) added, because the reviewer named the iPad split as a gap; the native runs use a gated XCTest class (`ApplicationsRealNodeUITests`) instead of a temporary script, following 574's `NativeVideoRealNodeUITests`; MSP-781-7 asserts the phone's existing removed-phone path (Check) instead of an immediate pairing screen (see Cases, FU-781-06).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-applications-on-phone/tickets/in-progress/autobyteus-781-applications-on-phone/evidence/api-e2e/` (written in my worktree `…/autobyteus-781-api-e2e/…` and brought to the ticket branch)

## Routing Classification

- Task size: Large
- Architectural risk: High
- Input route: Reviewed
- Successful-output route: Code Review
- Proportional test-code review decision: Required

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `7100a85c0d` (code = `46f2736aba`) in my worktree `autobyteus-781-api-e2e`, my own frozen install and builds | macOS 26 (Darwin 25.5), arm64, 10 cores; load 30–90 from other agents and a VM most of the session | Node 22.23.1; server `dist/app.js` built here | `env -i` with own HOME and TMPDIR under `/private/tmp/api781`; launch owner credential generated per run, never printed |
| ENV-2 | as ENV-1 + my case module | as ENV-1 | headless system Chrome; production phone bundle (`build:mobile-web`, `dist/public`); probe node `apps781` | phone at `http://192.168.77.31:<port>/mobile` (host-resolver map), 390×844 (and 360, 1180×820), paired through Phone Access; outside link `http://links.example.test:<port>`; four test applications from the configuration fixture with a real SDK page and backend |
| ENV-3 | as ENV-1 + `ApplicationsRealNodeUITests.swift` | iOS 26.1 Simulator: my own "api781 iPhone 17" and "api781 iPad Pro 13" (set to English) | the iOS app built from this worktree (Xcode 26.1.1, Debug, `IOS_BUNDLE_ID=org.autobyteus.mobile`), WKWebView | node `native-apps-node.mjs` on 0.0.0.0, phone origin `http://192.168.2.158:60999` (this Mac's LAN address); Lead Radar 1.1.0 and Proofline 0.2.2 installed from the public signed list; Phone Probe; slots on the scripted AGY runtime, made-up values for required secrets (no real key anywhere); one-time pairing links only in a mode-600 file |
| ENV-4 | as ENV-1 | Android emulator, my own AVD `api781_api35` (android-35 google_apis_playstore arm64, Pixel 7), headless | the Android debug APK built from this worktree, Android System WebView | same node script on `10.0.2.2` |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | AC-003, AC-004, AC-005, AC-011 | server units | Reused IMP-03 | — | Pass | — | — | server `src` unchanged since IR-001 (`git diff --name-only fd8707c8c4 7100a85c0d -- autobyteus-server-ts/src` is empty) |
| R-02 | AC-011 | server integration | Reused IMP-04 | — | Pass | — | — | same reason |
| R-03 | AC-001, AC-006, AC-008..AC-011 (units) | web suite | Reused IMP-05 + IMP-12 | — | Pass | — | — | IMP-12 reran every folder IR-002 touched (68 files, 616 tests); the rest unchanged since IMP-05 |
| R-04 | all | typechecks, icons, guards | Reused IMP-06, IMP-07, IMP-13, IMP-14 | — | Pass | — | — | IMP-13/14 ran on the IR-002 tree, the code under test; my changes add no TypeScript |
| API-01 | UC-007, UC-008, AC-003..AC-005, AC-011, running feed | whole server E2E | `cd <worktree> && env -i PATH="$PATH" HOME="<fresh mktemp -d, real path>" TMPDIR=/private/tmp/api781 pnpm test:e2e` | ENV-1 | Pass | `API-01-server-e2e-excerpt.log`, `API-01-server-e2e-full.log` | `Test Files  154 passed \| 195 skipped (349)`; `Tests  703 passed \| 933 skipped (1636)`; includes `request-origin-and-phone-routes.e2e.test.ts (11 tests)`, `application-owner-actions-and-link-trust.e2e.test.ts (5 tests)`, `phone-access-running-routes.e2e.test.ts (3 tests)`, `node-access-model.e2e.test.ts (23 tests)` | TESTING.md: the node request gate, node credentials and the shared harness (`test-support/`) changed; skipped files are the gated live suites. Test owner credentials in the log replaced by `own_…` |
| API-02 | running feed frame (desktop; the probe's feed stub carries `nodeInstanceId` since IR-002) | web probe | `cd <worktree> && env -i PATH="$PATH" HOME=/private/tmp/api781/api02-home TMPDIR=/private/tmp/api781 pnpm -C autobyteus-web test:e2e:standalone-agent-error-stop --output-dir=/private/tmp/api781/api02` | ENV-1 | Pass | `API-02-standalone-error-stop/API-02-run.txt`, `API-02-standalone-error-stop/API-02-evidence.json` | `Standalone Error Stop browser probe passed.`; `scenarios` API-E2E-004-A..E all `"result": "Pass"` | the reviewer left it for me (IMP-11 was a syntax check only); the probe removed its temporary page itself |
| API-03 | UC-009 (every existing phone journey) + MSP-781 in the whole phone probe | whole phone probe | `cd <worktree> && env -i PATH="$PATH" HOME=/private/tmp/api781/api03-home TMPDIR=/private/tmp/api781 pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/private/tmp/api781/api03` (after `cmp dist/public/index.html dist-mobile/public/index.html`: the plain phone bundle is served) | ENV-2 | Pass (142 cases; MSP-781-8 failed on my case's timing, fixed and rerun in MSP-781 r8) | `API-03-phone-probe/API-03-run.txt`, `API-03-phone-probe/API-03-mobile-shell-probe.json`, `API-03-phone-probe/API-03-MSP-781-8-screenshot-after-the-failed-measurement.png`; rerun `MSP-781/r8/` | run file: every case `Pass` but `MSP-781-8 Fail: UXJ-008 the application's page inside the right pane`; JSON `browserErrors` with `known: false`: 0; MSP-781-8 `appPane.page: null, back: null` while the screenshot taken right after shows the page in the right pane under "← Applications" | Test-side: the case measured the boxes as the frame attached, before the open screen was laid out. The case now waits up to 10 s for the page's box. The change touches only MSP-781-8, so the 142 other cases stand; r8 reran all MSP-781 cases in the probe's order |
| MSP-781 r8 | all MSP-781 after the fix | phone bundle + node | `cd autobyteus-web && env -i PATH HOME=/private/tmp/api781/r8-home TMPDIR=/private/tmp/api781 node tests/e2e/mobile-shell-probe.mjs --output-dir=/private/tmp/api781/msp781-r8 --cases=MSP-781-1,…,MSP-781-8` | ENV-2 | Pass | `MSP-781/r8/msp781-r8-run.txt`, `MSP-781/r8/msp781-r8-cases.json`, `MSP-781/r8/MSP-781-*.png` | `MSP-781-1 … MSP-781-7 Pass`, `mobile-shell probe: Pass`; unknown browser errors 0; `MSP-781-8.appPane: {runs: {x: 0, w: 380}, page: {x: 380, w: 800}, back: {x: 384, w: 152}}` | the latest run of every MSP-781 case on the final test code |
| MSP-781-1 | UC-001, AC-001, AC-010 (row) | phone bundle + node | `cd autobyteus-web && env -i PATH HOME=<own> TMPDIR=<own> node tests/e2e/mobile-shell-probe.mjs --output-dir=<own> --cases=MSP-781-1,…,MSP-781-8` (r5) | ENV-2 | Pass | `MSP-781/msp781-focused-r5-cases.json` (`cases.MSP-781-1`) | rows: Phone Second `runningText: "Running"`, Phone Model / Phone Key `notSetUp: true`, Phone Probe plain; `controls` hold only the four rows; `widths` 390 and 360 `scrollWidth == clientWidth`; `routed.url: "?screen=applications"` | r1–r4 failures were the case's own (see progress log) |
| MSP-781-2 | UC-002, UC-003, UC-010, AC-002, AC-006, AC-008, DS-008 | phone bundle + node | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-2` | `states` hold `"Starting Phone Probe…"`; `first.pass: true`, `origin: "null"`; `pageState.ping.pong: true`, `echo: "echo:hello-781"`, `notifications ≥ 1`; `frameRequestsWithAuthorization: []`; `pageSockets` end in `/backend/notifications` and `/backend/routes/echo` under `pp.…`; `again.loadId == first.loadId`; reload: new `loadId`, same `pid`, `reloadRequests` without stop/reload/ensure-ready/link-settings; `probeFramesWhileSecond: 0` | |
| MSP-781-3 | UC-011, UC-012, AC-010, AC-011, DEC-016, DEC-017 | phone bundle + node | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-3`; screenshots in the run folder | `modelScreen.state: "not_set_up"`, Configure 1, Try again 0, not running; `configureBefore.keyState: "Not set"`, `keyInput: false`; after Save `state: "open"`, `readinessAfterSave: "RUNNABLE"`; `savedGreeting.value: "hi from the phone"`; saved override `gemini-3.8-flash-low`; key app: `"Finish setting it up in AutoByteus on your computer."`, Try again keeps `not_set_up`, after the owner's key `open` and running | |
| MSP-781-4 | UC-006, AC-009, DEC-014 | phone bundle + node | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-4` | `stopped.title: "Phone Key was stopped"`, `text: "Stopped from your computer."`; row `running: false`; `newLoad: true`, running again | |
| MSP-781-5 | UC-006, AR-005, AR-014 | phone bundle + node restart | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-5` | `restarted.title: "Apps Test Node restarted"`, `text: "Phone Probe stopped."`; `oldPassAnswer.status: 401`; reopened `newPass`/`newLoad` true; kept-page restart: `restartsSeen > restartsB`, `afterKept` new pass and load | |
| MSP-781-6 | UC-004, AC-007, DEC-006 | phone bundle | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-6` | `sheet.title: "Open links.example.test:<port> in your browser?"`, `focused: "mobile-application-link-cancel"`; Cancel: no popup, no hit; `quiet: 0` (a request within 3 s of Cancel is not asked); Open: hit `/781-link/lead?q=phone`; `linkSettings: 0` | the sheet shows `URL.host` (with the port), the spec's `{host}` |
| MSP-781-8 | UC-002 on iPad, UXJ-008 | phone bundle at 1180×820 | as MSP-781-1 | ENV-2 | Pass | same file, `cases.MSP-781-8`; final: `MSP-781/r8/msp781-r8-cases.json`, `MSP-781/r8/MSP-781-8-ipad-*.png` | `split.runs.w: 380`, `list.x: 380`, `back: "none"`; `appPane.page.x ≥ 380` with width > 0 | failed once in API-03 on my measurement timing (see API-03); waits for the box since |
| MSP-781-7 | UC-005, AC-003, TR-014 | phone bundle + node | `… --cases=MSP-781-7` (r7) | ENV-2 | Pass | `MSP-781/msp781-7-removal-facts.json`, `MSP-781/r7-MSP-781-7-*.png` | `stillOpen: []`, `closedWithin` all `ms: 0` for `/ws/agent-package-definitions`, `/ws/applications/running`, the page's `/backend/notifications` and `/backend/routes/echo`; `pageSaw: {code: 4403, reason: "REMOTE_ACCESS_DEVICE_REVOKED"}`; `oldAnswer: {status: 403, code: "REMOTE_ACCESS_DEVICE_REVOKED"}`; `further.afterCheck: {pairing: 1, sessionLeft: false}` | The pairing screen does not come by itself: `further.applicationsScreen: "Applications Couldn’t load applications. Retry"`, `onRunList.text: "Apps Test Node Connected Couldn’t load your runs. Retry"`. Existing path (MSP-13; the ticket did not change it) → FU-781-06 |
| API-10 | UC-001..UC-004, UC-010, AC-001, AC-002, AC-006, AC-007, AC-008 | real iOS app, WKWebView, real node | `evidence/api-e2e/ios-run.sh API-10-ios-iphone iphone <stack> test0PairsAndListsTheApplications testAOpensLeadRadar testBStartsProoflineAndReloadsIt testCAnOutsideLinkOpensInSafari` after `native-apps-node.mjs --phone-host=192.168.2.158`, a fresh pairing link, Proofline and Phone Probe stopped by the owner | ENV-3 | Pass | `API-10-ios/API-10-ios-run.txt`, `API-10-ios/API-10-781-ios-*.png` | `Executed 4 tests, with 0 failures`; node after the run `running: ["Lead Radar","Proofline","Phone Probe"]`; last link hit `msAfterOpen: 928`, Mobile Safari UA; screenshots: list with "Lead Radar · Running", Lead Radar's "Find people who need your product.", Proofline "Model service returned HTTP 401." (its backend's answer over `/dossier`), probe page `{"n":1,"ping":{"pong":true…},"echo":"echo:hello-781"}`, the question "Open 192.168.2.158:61017 in your browser?", the Safari view "Outside link 781" | Open presents the iOS shell's Safari view (`ExternalActions.openExternal`, `SFSafariViewController`, existing), not the Safari app; earlier attempts failed on my test only (progress log) |
| API-12 | UC-002 on iPad, UXJ-008 | real iOS app on iPad, landscape | `ios-run.sh API-12-ipad ipad <stack> test0… testA… testB…` (fresh pairing link) | ENV-3 | Pass | `API-12-ipad/API-12-ipad-run.txt`, `API-12-ipad/API-12-recording-56s-lead-radar-in-right-pane.png`, `API-12-ipad/API-12-recording-68s-proofline-live-run-in-right-pane.png` | `Executed 3 tests, with 0 failures`; frames: runs on the left ("No runs yet"), Lead Radar and Proofline ("KRAS — Nemotron is planning the research…") in the right pane under "← Applications" | XCTest's landscape screenshots were clipped; frames from the simulator recording |
| API-11 | UC-001..UC-004, UC-010, AC-001, AC-002, AC-006, AC-007, AC-008 | real Android app, Android System WebView 124, real node, Chrome as the system browser | `native-apps-node.mjs --phone-host=10.0.2.2 --port=61100 --link-port=61117`; my AVD headless; APK installed; pairing link shared to the app (`ACTION_SEND`, read from the mode-600 file, never printed); each step `node evidence/api-e2e/android-step.mjs emulator-5560 9333 tap "<text>"` (real touch input at the WebView's accessibility node) and `state` / `frame` reads over the WebView's DevTools socket; KRAS typed with `adb shell input text` | ENV-4 | Pass | `API-11-android/API-11-android-run.txt`, `API-11-android/API-11-a01…a09-*.png` | run file steps 2–7: rows with only Lead Radar "Running"; Lead Radar frame under `/rest/application-pages/<id>/pp.…/assets/ui/`; Proofline started on tap, "KRAS … Model service returned HTTP 401." then Reload `iframe-launch-1 → 2`; probe `#out` `{"n":1,"ping":{"pong":true…},"echo":"echo:hello-781"}`; sheet "Open 10.0.2.2:61117 in your browser?"; Cancel: no activity start, no hit; Open: logcat `START … act=android.intent.action.VIEW dat=http://10.0.2.2:61117/... cmp=com.android.chrome/…` from uid 10207 (= the app), link hit with Chrome's UA; Back from Chrome: same load (`iframe-launch-1`), `#out` kept (a09) | Chrome showed its first-run screen once (fresh emulator); one test-side detour (`am start -n` opened a second app instance) is described in the run file; the real return path is step 7 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-10, API-11 (real apps: Lead Radar, Proofline, only Lead Radar "Running", no install/update control), MSP-781-1 (bundle: rows, no other controls, `/applications` route), R-03 | Proven | — (the empty sentence for a node without applications: web units in R-03) |
| AC-002 | Yes | API-10, API-11 (Proofline page renders in WKWebView and Android WebView; the dossier request and its answer pass over the page's WebSocket), API-12 (iPad), MSP-781-2 (page pass, backend query, route socket, notification) | Proven | The dossier's content needs Proofline's model provider; the test node holds a made-up key, so the answer is the provider's 401 relayed by Proofline's backend over the page socket. The ticket's boundary (page, pass, socket) is proven; the provider call is Proofline's own code, outside this ticket |
| AC-003 | Yes | MSP-781-7 (every socket in use closes at once, the page socket sees 4403 `REMOTE_ACCESS_DEVICE_REVOKED`, the old pass gets 403), API-01 (`application-owner-actions-and-link-trust` OA-02), R-01 | Proven | The phone reaches its pairing screen through the existing removed-phone path (Check), not by itself: recorded as FU-781-06, not this ticket's change |
| AC-004 | Yes | API-01 (`request-origin-and-phone-routes.e2e.test.ts`, `node-access-model.e2e.test.ts`), R-01 | Proven | — |
| AC-005 | Yes | API-01 (owner routes and signed list refuse the phone credential), R-01 | Proven | — |
| AC-006 | Yes | API-10, API-11 (Proofline and Phone Probe stopped before, started by the tap; node lists them running), MSP-781-2 ("Starting Phone Probe…") | Proven | — |
| AC-007 | Yes | API-10 (Safari view shows the URL; link hit 928 ms after Open), API-11 (VIEW intent from the app to Chrome; Chrome shows the URL; link hit; Cancel opens nothing), MSP-781-6 (Cancel first, quiet period, Open; no `link-settings` read) | Proven | Tested with the probe application's link button: Proofline's source links appear only in a finished dossier, which needs its provider (above); the link path is the same SDK call for any application |
| AC-008 | Yes | API-10 and API-11 (⋮ More → Reload page: new page load, still running), MSP-781-2 (no stop/reload/ensure-ready/link-settings request, same pid), R-03 | Proven | — |
| AC-009 | Yes | MSP-781-4 (owner stop through the desktop's route: "Phone Key was stopped", "Stopped from your computer.", list not running, reopen = fresh page) | Proven | — |
| AC-010 | Yes | MSP-781-3 (i) model missing → Configure → Save → starts and opens; (ii) key missing → computer sentence, Try again keeps it, after the owner's key opens; MSP-781-1 ("Not set up" rows) | Proven | — |
| AC-011 | Yes | MSP-781-3 (phone saves runtime/model and a setting; owner reads show the phone's model `gemini-3.8-flash-low` and greeting; readiness turns RUNNABLE and the application starts on that saved choice, where the retired model kept it "Not set up"; the key row shows only its state), API-01 (`application-owner-actions-and-link-trust`: phone secret write refused), R-01, R-02 | Proven | Exercised on the probe's model application: Proofline (0.2.2) declares no agent slots, so it has no runtime/model to change. "The next run uses it" is shown by the launch the saved choice made possible; an agent's answer was not asked for (scripted runtime, no provider key) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | every AC above; MSP-781-1..8, API-10..12 | AC-002/AC-007 shown with Proofline's page and socket and the probe's link, not with a real dossier | a run with Proofline's provider key on an isolated node |
| Changed-boundary execution directness | 80% | 96% | page pass, page sockets, feed, revocation through the real node (MSP-781-2/5/7, API-01); real WKWebView and WebView (API-10, API-11) | none material | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | real node, real signed listing installs (Lead Radar, Proofline), real SDK page and backend; real apps; only the agent runtime and provider keys are stand-ins | scripted AGY runtime; made-up provider keys | real provider keys (test vault) |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | isolated HOMEs and data roots, pairing through Phone Access, LAN address for iOS, 10.0.2.2 for Android, English simulators | no Tailscale origin (QR-002 by construction); emulator/simulator instead of devices | a device on a test tailnet |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 95% | stop from the computer (MSP-781-4), restart (MSP-781-5), revocation (MSP-781-7), not set up (MSP-781-3), link Cancel/quiet (MSP-781-6, API-11), Back from the browser (API-11) | the removed phone's screen comes at Check, not at once (FU-781-06, existing path) | — (follow-up) |
| User-surface, browser, and desktop-shell confidence | 70% | 95% | production bundle (MSP-781-*), iPhone and iPad simulators (API-10, API-12), Android emulator (API-11), whole phone probe (API-03) | iOS opens links in the shell's Safari view (existing `SFSafariViewController`), not the Safari app | — |
| Durable regression coverage quality and relevance | 90% | 95% | `mobile-applications-781-cases.mjs` (in the whole phone probe), `ApplicationsRealNodeUITests.swift` (gated), server E2E kept green | the native UI test needs its node script (gated, skipped otherwise); Android has no repository UI test harness, run by steps | an Android instrumentation harness (outside this ticket) |

- Overall post-repository confidence: 79%
- Overall final confidence: 95% (simple average of the seven final scores: 95.1%)
- Calculation method: simple average
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: Yes
- Any final applicable category below `90%`: No
- Default final confidence target of `95%` met: Yes
- Confidence-limiting residual risks: Proofline's real dossier content and its source links not exercised (no provider key in test instances; Proofline's own code); the revoked phone reaches its pairing screen at its next credential check (FU-781-06, existing path); no Tailscale origin.

## Broader Validation Decision (Mandatory)

- Decision: Required (done: API-10, API-12, API-11)
- Execution mode: Other (real native apps on Simulator/emulator against an isolated real node), Browser (phone bundle in Chrome)
- Confidence gap or residual risk it addresses, and the expected gain: the page pass in a real WKWebView/WebView (no cookies, sandboxed frame), the page WebSockets of the real applications, the user activation of a tap inside the frame reaching the phone page and the native link hand-off (AC-007), the iPad split; repository tests reach none of these
- Browser validation needed, and why or why not: yes, the phone bundle is the changed renderer (TESTING.md)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: No
- Compatibility-only or legacy-retention behavior observed in implementation: No
- Durable coverage added or retained only for compatibility-only behavior: No

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: Yes

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` | Added | MSP-781-1..8 | — |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (imports and runs the module after 738's; header lists MSP-781-1…8; `redact` hides page passes) | Updated | MSP-781-1..8, API-03 | — |
| `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` (gated; skipped without its node) | Added | API-10, API-12 | — |

- Added or updated paths attached for proportional test-code review: Yes

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| A phone on the LAN | headless Chrome with a host-resolver map (ENV-2); iOS Simulator and Android emulator (ENV-3/4) | real devices are the user's | real-device-only WebKit/WebView quirks |
| Agent runtime | scripted AGY CLI (`agy-failure-cli.mjs`) | no provider keys in test instances | none for this ticket: no case needs an agent's answer |
| Application secrets (Tavily, Nebius) | made-up values | real keys must not go into test instances | Proofline's dossier ends at the provider's 401; its socket and its backend's frames are still real |
| Tailnet (Tailscale Serve) | not used | no test tailnet | QR-002 same-origin by construction; LAN only |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| `evidence/api-e2e/native-apps-node.mjs`, `ios-run.sh`, `android-step.mjs` (temporary scripts for API-10..12) | Yes | kept in the evidence folder as the record of how the native runs were driven; not durable coverage | kept |
| Isolated nodes (probe nodes, iOS node, Android node), link recorders, Nuxt for API-02 | Yes | stopped (SIGTERM through the scripts / the probes' own teardown); ports 60999, 61017, 61100, 61101, 61117 free | done |
| Simulators "api781 iPhone 17" (A80E0721…), "api781 iPad Pro 13" (04ED5726…) | Yes | `xcrun simctl delete <udid>` each | done |
| AVD `api781_api35` (its folder and `~/.android/avd/api781_api35.ini`) | Yes | emulator stopped (`adb emu kill`), both deleted by exact name | done |
| `/private/tmp/api781` (HOMEs, data roots, derived data, recordings, logs, mode-600 pairing files) | Yes | evidence copied (credential scan clean), then the folder deleted | done |
| Untracked build output in my worktree (SDK `dist/` folders from `prepare:source`, `autobyteus-web/dist*`, Android build, generated Xcode project) | Yes | left in my worktree, not committed | kept |
| The user's AutoByteus, `~/.autobyteus`, paired phone, live nodes | No | never touched | — |

## Latest Authoritative Result

- Result: Pass
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None
- Evidence decisions requested: None
- Preliminary classification and recommended owner (on `Fail`): N/A (the API-03 MSP-781-8 failure was my case's timing, fixed in the test and rerun: MSP-781 r8)
- Next recipient from `get_handoff_rules`: the code reviewer, for proportional review of the changed durable test code
- Notes for the Solution Designer (through the reviewer): TR-014 says the removed phone shows its pairing screen; the existing path shows it at the phone's next credential check (FU-781-06). iOS opens outside links in the shell's Safari view (`SFSafariViewController`, existing), which counts as the system browser. The code reviewer's notes stand (UI-spec gaps: the not-set-up hint wording, native controls for on/off and choice settings; the design doc names `useApplicationLaunchSetup.readiness`, unused).
