# API/E2E Execution Coverage Report: autobyteus-738 (ios-1515-demo-fixes-738)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, implementation complete (IR-001), message from `/implementation_engineer`, 2026-12-07
- Prior round reviewed: none
- Base merged since the prior round: `No` (the commit already holds `origin/personal` `127bc64358`, still its tip on 2026-12-07)
- Deviations from the investigation's plan, and why:
  - API-01 ran three times. Run 1 failed in the probe itself: the header recorder read a run-list row, and a helper was
    out of scope in `finally`. Run 2 passed, but two checks had no subject. Run 3 passed with both checks made real. See
    the investigation's "Changed while running" and the progress log.
  - REQ-009 asks for a *detached* validation worktree. I used my own worktree on branch
    `codex/ios-1515-demo-fixes-738-api-e2e`, created at `1171aff2e5`. Its app source is the commit's: the only additions
    are the untracked probes in the UI-test target, plus the new phone-probe module, which is not in any app bundle.
  - The smoke (AC-012 "smoke 100 % pass") is reused from IMP-13 on the same source and the same `DemoUITests.swift`, not
    rerun (TESTING.md "One run per case").
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738-api-e2e/tickets/in-progress/ios-1515-demo-fixes-738/evidence/api-e2e/`

All paths are relative to the ticket folder unless absolute. Evidence paths are relative to `evidence/api-e2e/`.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `1171aff2e5` (source `8d84962915`) + the new probe module | macOS 26 (Darwin 25.5) | production phone bundle (`build:mobile-web`: "The /mobile build holds no demo code."), server `dist/app.js` of the same commit, headless Google Chrome via playwright-core | every node under `env -i` with a fresh HOME; scripted AGY CLI; 390×844 mobile context, en-US, UTC |
| ENV-2 | `1171aff2e5` + untracked probes in the UI-test target only | iOS 26.1 simulators "738 api iPhone 17", "738 api iPhone 17 Pro Max", "738 api iPad Pro 13-inch (M5)"; Xcode 26.1.1 (17B100) | Release build-for-testing, `ENABLE_TESTABILITY=YES`, 1.5.15 (380), `org.autobyteus.mobile`, demo bundle from `prepare-demo-web.sh --build` | simulator language en-US, locale en_US, status bar 9:41 |
| ENV-3 | as ENV-2 | as ENV-2, iPhone 17 | as ENV-2 | throwaway real node (`ticket-734-node.mjs` probe copy) under `env -i` at the LAN address; the secrets file mode 600, outside the evidence |
| ENV-4 | `1171aff2e5` | Android emulator, my own AVD `api738_api35` (android-35, google_apis, arm64-v8a, pixel_7), `-no-window -port 5738` | `:app:assembleDebug` of the commit | throwaway node (same probe copy) at `10.0.2.2`; paired by the share intent |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-02 | AC-001, AC-004, AC-005, AC-008, AC-009, QR-001 | demo source, reconnection, header, composable, composer | IMP-02 (68/68), IMP-08 (89/89), red on base IMP-01 | — | Pass | — | — | Ran on the same source: `git diff --name-only 8d84962915 1171aff2e5` lists only ticket documents. |
| R-IMP-03 | cheap gates | both typechecks, guards | IMP-03, IMP-04, IMP-05 | — | Pass | — | — | same source |
| R-IMP-06 | REQ-001, REQ-003 | demo operation coverage, demo build | IMP-06, IMP-09 | — | Pass | — | — | Same source. API-03 also rebuilt the demo: "The demo answers all 272 compiled operations". |
| R-IMP-07 | AC-011 | desktop-width composer before/after | IMP-07 | — | Pass | — | — | Same source. API-10 adds the static scope proof. |
| R-IMP-10-11 | AC-007 (demo and real node) | iOS keyboard close, scroll restore | IMP-10, IMP-11 | — | Pass | — | — | Same source. API-04 and API-07 measured it again on the Release 380 build. |
| R-IMP-13 | AC-003, AC-016, AC-012 (smoke part) | iOS simulator smoke, 9 tests | IMP-12, IMP-13 | — | Pass | — | — | Same source and the same `DemoUITests.swift`. TESTING.md "one run per case": not repeated. |
| R-IMP-14 | REQ-008 (web suites) | `test:nuxt` (6742 passed), `test:conversation-order` (76/76) | IMP-14, IMP-15 | — | Pass | — | — | Whole suites once per ticket, on this source. |
| API-01 | AC-006, QR-003, AC-008, AC-009, AC-010 (phone bundle), QR-001, BEH-005 preserved | production phone bundle; a real node process stopped and restarted; real sockets through a TCP proxy | `cd autobyteus-web && env -i PATH=… HOME=<fresh> TMPDIR=… USER=… node tests/e2e/mobile-shell-probe.mjs --cases=MSP-738-1,MSP-738-2,MSP-738-3 --output-dir=/private/tmp/api738/msp-738` | ENV-1 | Pass | `API-01-msp-738/facts.json`, `API-01-msp-738/*.png` (14) | `"result": "Pass"` for each of the three; `"notReachable": {"afterMs": 1084, "dot": "… bg-red-500", "conversation": true, "unreachableBody": false}`; `"mirror": {"fontSize": "16px", "lineHeight": "24px"}`; `"connectionsDestroyed": 39`, `"socketsReopened": 7/6/8` | Run 3 (see Deviations). An agent run, a Team member and an Org member were checked. The Org member's status after the restart reads "Stopped · in Reach Org": that is the run's real state after a node restart, not "Not reachable". |
| API-02 | REQ-008 (no regression on the phone), all phone behavior | production phone bundle, the probe's own stack | `cd autobyteus-web && env -i PATH=… HOME=<fresh> TMPDIR=… USER=… node tests/e2e/mobile-shell-probe.mjs --output-dir=/private/tmp/api738/msp-all` | ENV-1 | Pass | `API-02-whole-phone-probe.log` | `mobile-shell probe: Pass`; `cases 131 pass 131`; `unknownBrowserErrors 0`; `cleanup {"frontendExited": true, "serversLeft": 0, "rootRemoved": true}` | 63 min, 08:22–09:25Z. |
| API-03 | AC-012 (build identity) | iOS Release build with the store's versions | `prepare-demo-web.sh --build`; `scripts/generate-project.sh`; `xcodebuild -configuration Release build-for-testing ENABLE_TESTABILITY=YES IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share MARKETING_VERSION=1.5.15 CURRENT_PROJECT_VERSION=380`; read the Info.plists | ENV-2 | Pass | `API-03-built-app-identity.txt` | `app CFBundleVersion=380`, `app CFBundleShortVersionString=1.5.15`, `DemoWeb files containing COMMAND_NOT_ON_MEMBER_STREAM (738 D-4): 1`, `** TEST BUILD SUCCEEDED **` | 380 is the next number after beta.13's run 379. |
| API-04 | AC-002, AC-005, AC-007 (demo), D-4, D-3 | iOS demo on iPhone 17 | `xcodebuild test-without-building -xctestrun … -only-testing:AutoByteusMobileUITests/Ticket734DemoCheckProbe` (738-corrected probe copy) | ENV-2 | Pass | `API-04-demo-check.log`, `API-04-demo-check-screens/` (10) | `CHECK new-1515-380-738 opens launch lead true`, `… opens solution designer true`, `messages-error-shown … false` ×3, `BACK-FRAME … (4.0, 65.0, 48.0, 49.0) hittable=true`, `Executed 1 test, with 0 failures` | Daily Assistant's Messages shows "No messages yet", without an error: the demo has no counterpart for a standalone run. The two members' Messages list newest first with references. |
| API-05 | AC-012 (demo walk), AC-013 | iOS demo walk, iPhone 17 Pro Max portrait and iPad Pro 13 (M5) landscape | `Ticket734DemoWalkProbe` on both (test-without-building); `xcresulttool export attachments`; `name-shots.py`; iPad shots `ffmpeg -vf transpose=2` | ENV-2 | Pass | `API-05-demo-walk.log`, `API-05-store-candidates-iphone/` (34), `API-05-store-candidates-ipad/` (36), `API-05-sheet-iphone.png`, `API-05-sheet-ipad.png` | `Executed 1 test, with 0 failures` on both; sheets: no error text, no test UI; iPad upright 2752×2064 | Two `MISSING` lines are expected, not defects. `MISSING composer`: a new run's placeholder is "Type a message…" (known, 734 row 6.10). `MISSING team member` on iPhone: the iPhone opens the Team directly on its focused member, solution_designer (in the element tree), so the iPad-written probe finds no member button. The stopped Team "support team", a D-4 FAIL in 734, now opens. A first pass in the German simulator locale was discarded. |
| API-06 | AC-012 (real-node Team and member open and talk) | iOS app against a throwaway node of this commit | `ticket-734-node.mjs` (probe copy) under `env -i`; `/pair?key=paste`, `/pair?key=link`; `TEST_RUNNER_TICKET734_SECRETS=… TEST_RUNNER_TICKET734_CONTROL_PORT=… xcodebuild test-without-building … -only-testing:AutoByteusMobileUITests/Ticket734RealNodeWalkProbe` | ENV-3 | Pass | `API-06-real-node-walk.log`, `API-06-real-node-walk-screens/` (47) | `Executed 12 tests, with 0 failures`; `CHECK new-1515-372 member-reply true`, `… member-received-message true`, `… messages-reference true`; 0 `CHECK … false` | `new-1515-372` is the 734 copy's own label. Its stopped-node tests F and F2 now show "lead · Not reachable" with the red dot (D-2) and the conversation kept. |
| API-07 | AC-007, AC-010 (real node) | iOS app; real node process stopped and started | `/pair?key=r738`; `TEST_RUNNER_TICKET734_SECRETS=… TEST_RUNNER_TICKET734_CONTROL_PORT=… TEST_RUNNER_TICKET738_PAIR_KEY=r738 xcodebuild test-without-building … -only-testing:AutoByteusMobileUITests/Ticket738RealNodeReachabilityProbe` | ENV-3 | Pass | `API-07-real-node-reachability.log`, `API-07-real-node-reachability-screens/` (12) | `TIMING standalone-not-reachable-after-stop-request 1388`, `TIMING team-member-not-reachable-after-stop-request 1390`, `CHECK real-node …-still-not-reachable true`, `CHECK real-node …-status-again true`, `BACK-FRAME real-node after-send (4.0, 65.0, 48.0, 49.0) keyboard=0 hittable=true`, `Executed 4 tests, with 0 failures` | Status back 11.3 s and 11.5 s after the start. While the keyboard was open, the frame read minY −314: WebKit scrolls the page up for the keyboard. AC-007 is about the state after the keyboard closes. |
| API-08 | AC-015 | Android app WebView, keyboard, back | own AVD; `assembleDebug`; node at `10.0.2.2`; pair via `am start -a android.intent.action.SEND … -n org.autobyteus.mobile/.MainActivity`; `node android-walk.mjs emulator-5738 <cdp port> <out>` (real `adb input` taps and text; raw CDP readings) | ENV-4 | Pass | `API-08-android/AND-738-walk.json`, `API-08-android/AND-738-0[1-5]-*.png`, `API-08-android/*.probe-copy` | `"results": {"opens": true, "keyboardOpened": true, "reply": true, "keyboardClosed": true, "noZoom": true, "noShift": true, "composer16": true, "composerFits": true, "backReturns": true}` | Android resizes the WebView for the keyboard (innerHeight 839 → 527), so it scrolls nothing. Zoom stays 1 throughout. |
| API-09 | QR-002, AC-014 | kept evidence | `bash scan-links.sh` (pattern: a link with a token) over `evidence/api-e2e` and `api-e2e-*.md`, and `strings` over every PNG | — | Pass | `API-09-pairing-link-scan.txt` | `text files with a link: 0`, `PNG files with a link in their strings: 0`, `files scanned: 178` | Pairing links were kept only in mode-600 secrets files under `/private/tmp/api738/node`, now removed. Raw xcodebuild logs and xcresults were not kept. |
| API-10 | AC-011 (header and 16 px only under `/mobile`) | source | `grep` for readers of the reachability store and for setters of `--composer-font-size` | — | Pass | `API-10-static-scope.txt` | store readers: only `MobileRunTargetView.vue` and the reconnection (writer); the property set only in `MobileRemoteAccessShell.vue:91` (`1rem`); the composer and mirror default to `0.9375rem` | Static proof alongside IMP-07's desktop measurement. |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | R-IMP-02 (demo stream specs, red on base), API-04 (member streams open on WKWebView) | Proven | — |
| AC-002 | Yes | API-04 (`opens software engineering team…`, `opens solution designer`, `opens Product Launch Org`, `opens launch lead` true), API-05 (both walks), R-IMP-13 | Proven | — |
| AC-003 | Yes | R-IMP-13 (smoke 9/9, the new test in it) and IMP-01 (red on base) | Proven | — |
| AC-004 | Yes | R-IMP-02 (Team send → member frames) | Proven | — |
| AC-005 | Yes | R-IMP-02 (contract parse, order, `before`), API-04 (`messages-error-shown false` ×3), API-05 screens | Proven | — |
| AC-006 | Yes | API-01 MSP-738-1 (composer, mirror and pairing field 16 px on the production bundle; root `1rem`), API-08 (Android 16 px, zoom 1), API-07/R-IMP-10-11 (iOS: no zoom; the frame and back returns) | Proven | — |
| AC-007 | Yes | API-07 (real node: keyboard 0, Back to runs at y 65, returns), API-04 (demo: y 65, returns), R-IMP-10-11 | Proven | — |
| AC-008 | Yes | R-IMP-02 (unit), API-01 MSP-738-2 (`bg-red-500` + "Not reachable", the conversation kept), API-07 | Proven | — |
| AC-009 | Yes | R-IMP-02, API-01 MSP-738-2 (status again ~14.7 s after the start, without any action), API-07 (`status-again true`) | Proven | — |
| AC-010 | Yes | API-07 (iOS, real node: 1388 ms standalone, 1390 ms Team member), API-01 MSP-738-2 (agent, Team member and Org member: 1.05–1.10 s) | Proven | — |
| AC-011 | Yes | R-IMP-07 (desktop before/after identical), API-10, R-IMP-14 | Proven | — |
| AC-012 | Yes | API-03, API-04, API-05, API-06, API-07, R-IMP-13 | Proven | — |
| AC-013 | No | API-05 (34 iPhone portrait and 36 iPad landscape-upright store candidates, named by screen, en-US, 9:41) | Proven | — |
| AC-014 | No | API-04..07 followed `probe-rerun-guide.md` (corrections below), API-09 | Proven | — |
| AC-015 | Yes | API-08 | Proven | — |
| AC-016 | No | R-IMP-13 (the scan test passed in 7.962 s on the demo opening) | Proven | — |
| QR-001 | Yes | R-IMP-02, API-01 MSP-738-3 (a blip that reset 39 connections, each phone reopened its streams; 35 s hidden → visible: never "Not reachable") | Proven | — |
| QR-002 | Yes | API-09 | Proven | — |
| QR-003 | No | API-01 MSP-738-1 (viewport `width=device-width, initial-scale=1`: no `maximum-scale`, no `user-scalable=no`), API-08 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 97% | every AC above, each by a direct case | iOS 27 and real devices not run | the founder's devices before the store |
| Changed-boundary execution directness | 80% | 97% | API-01 (production bundle, real node stop), API-04..07 (Release 380 app), API-08 | — | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-01/02 real nodes and sockets; API-06/07 the native app on a real node; API-08 a real WebView | scripted runtimes, not models (no effect on these paths) | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | API-03 store versions 1.5.15 (380), Release; en-US store shots | simulator rather than devices; iOS 26.1 only | FU-738-002 (iOS 27) |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 96% | API-01 MSP-738-2/-3 (stop, restart, blip, hidden page), API-06 F/F2/G, API-07 | a silent loss is a Non-Goal | — |
| User-surface, browser, and desktop-shell confidence | 80% | 96% | API-02 (131/131), API-05 sheets, API-07, API-08; desktop by R-IMP-07 | the real-device keyboard | founder's devices |
| Durable regression coverage quality and relevance | 85% | 95% | MSP-738-1..3 in the whole phone probe; the ticket's specs; the iOS demo test | the iOS keyboard/real-node checks stay probes (the guide's rule) | — |

- Overall post-repository confidence: 81%
- Overall final confidence: 96%
- Calculation method: the mean of the seven categories, after checking that no category is under 90% at the final score.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - iOS 27 is not available here (FU-738-002);
  - the founder's real iPhone and iPad were not used (same WebKit as the simulator; low risk).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` (production phone bundle) and `Other` (iOS simulator app, Android emulator app, real throwaway nodes)
- Gap it addresses: the unit specs use happy-dom and a fake socket. The 16 px fields, the header on a really stopped node
  and the keyboard close only show in a real browser engine, in the native apps and on a real node. It raised confidence
  from 81% to 96%.
- Browser validation needed: yes, the production `/mobile` bundle (API-01, API-02) and the WebViews of both apps (API-04..08).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (`pastParticipants` removed; the demo
  answers only the strict contract)
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal rationale |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/mobile-run-reachability-738-cases.mjs` (MSP-738-1..3) | Added | API-01, API-02 | — |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (import, call, header list) | Updated | API-01, API-02 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model runtimes | scripted AGY CLI (`AGY_FAKE_CASE`) and the 734 node's fake runtime | no model is involved in the changed behavior | none for these paths |
| The phone's network | a TCP proxy (pass/refuse) in front of the node; Chrome host-resolver rule to a private address | a Wi-Fi/LTE switch cannot be made here | none: it resets real connections |
| iPhone/iPad/Android hardware | iOS 26.1 simulators, Android 35 emulator | no devices here | real-device keyboard (low) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Untracked probes `Ticket734DemoCheckProbe`, `Ticket734DemoWalkProbe`, `Ticket734RealNodeWalkProbe`, `Ticket738RealNodeReachabilityProbe` (UI-test target), `autobyteus-web/tests/e2e/ticket-734-node.mjs` | Yes | removed by name; `generate-project.sh` rerun; copies kept in `probe-copies/` | Done |
| Simulators 02A16549…, 5BE49299…, 7745090C… | Yes | `xcrun simctl delete <UDID>` | Done |
| Derived data `autobyteus-ios/build/dd-738-api` | Yes | removed by name | Done |
| Throwaway real nodes (iOS at the LAN address, Android at 10.0.2.2) | Yes | `POST /stop` on each control port; processes exited | Done |
| AVD `api738_api35`, emulator-5738, adb forward, adb server | Yes | `adb emu kill`, `forward --remove`, `avdmanager delete avd -n api738_api35`, `adb kill-server` (no other device was attached) | Done |
| Phone-probe stacks | Yes | the probe's own `finally` (`serversLeft 0`, `rootRemoved true`) | Done |
| Scratch root `/private/tmp/api738` (logs, xcresults, exports, secrets files, temp HOMEs) | Yes | removed by exact name after the commit | Done at handoff |
| Untracked `autobyteus-application-*/dist/` in my worktree | Yes (build output of the server build) | left in my worktree, not committed | Kept until delivery removes the worktree |

## Probe Re-run Guide Corrections (`probe-rerun-guide.md`, AC-014)

- After a Team opens in the demo, its members are folded in the run list. A probe that opens a member row must tap
  "Show members of <team>" first. My 738 copy of the check probe does this (`UNFOLDED for solution designer`).
- On iPhone, a Team opens directly on its focused member, so there is no member button on the Team screen. The walk's
  `MISSING team member` on iPhone is expected.
- Set the simulator to en-US before the walk (`simctl spawn <UDID> defaults write -g AppleLanguages -array en-US`; AppleLocale
  `en_US`). Otherwise the store candidates come out in the Mac's language.
- iPad landscape screenshots from the xcresult need `ffmpeg -vf transpose=2` to come out upright.
- Build once with `build-for-testing`, then run each probe with `test-without-building -xctestrun`: the same build for
  every probe, and no rebuild between them.
- The phone bundle and the iOS demo build both write `autobyteus-web/dist/public`. Build the phone bundle after the demo
  build, before any phone probe or real node.

## Lessons For The Project Documents (for delivery; I do not edit TESTING.md)

- TESTING.md "Browser probes": before counting a probe case as passed, check that each assertion has a subject. Two of my
  checks first passed vacuously: a mirror that was not rendered, and a blip with no proof it reached the streams.
- TESTING.md, iOS re-check: the en-US locale and `transpose=2` points above belong in the store-screenshot steps.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None` (iOS 27 and real devices are
  outside this Mac's means: FU-738-002 and the founder's devices, as the investigation records)
- Evidence decisions requested: `None`
- **Verdict: safe to submit the build from `1171aff2e5`: yes.** This holds for this commit's source (`8d84962915`). A
  later merge into `personal` needs delivery's rerun by impact before a build is made from the merged commit.
- Next recipient from `get_handoff_rules`: see the handoff
- Notes:
  - For the Solution Designer: the design spec says "then `messageId` desc". The node and the demo order `messageId`
    ascending at equal `createdAt`. This is a wording fix, with no user-visible effect.
