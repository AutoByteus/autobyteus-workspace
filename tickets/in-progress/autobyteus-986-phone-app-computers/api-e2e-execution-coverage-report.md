# API/E2E Execution Coverage Report: autobyteus-986

**Result: Pass.** The first tap on the iPhone after a drag on the computer's picture now works (CR-005). On the
Android app a floating keyboard goes on typing (CR-004), and a keyboard put away with Back stays away, also in full
screen and after turning. All critical criteria are proven on the iPhone app, the Android app and the desktop app with
real computers. One limit stays, which the implementer named: with a floating keyboard, a tap on the picture arrives
once and closes the keyboard.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 3; `code_reviewer`, the fix for CR-005 and CR-004 passed source review (IR-003)
- Prior round reviewed: 2 (`API-REV-002`, Pass, 95%); then the test review failed for the source defect CR-005 (CRR-004)
- Base merged since the prior round: `Yes`, during this round and asked by the user: `origin/personal` `bf4348985f`
  merged as `e373138023`. No product source changed on the base; the rerun plan is in the investigation
- Deviations from the investigation's plan, and why:
  - The account this run works on was switched mid-round. My test node and desktop forwarder stopped with it; I started
    the node again before the Android cases. The node log of this round's iPhone and desktop runs was overwritten by
    that start, so API-12 counts the node log of the Android runs.
  - API-13 and API-16: not run (see their rows).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers/tickets/in-progress/autobyteus-986-phone-app-computers/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (this round moved one spec and changed the catalog)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1..5 | rounds 1 and 2 (`ba01e95da3`, `dff559d2b0`) | macOS 26.7.5 arm64 | as recorded then, for the reused results | - |
| ENV-6 | `11eca44540` | macOS 26.7.5 arm64 | fresh clone with no build output, empty HOME; the isolated desktop app built from it | own data root and ports |
| ENV-7 | `e373138023` (product code of `11eca44540`) | same | built node + real computers in the run's own test engine VM; phone bundle built with `build:mobile-web` | scripted AGY CLI, no model or key |
| ENV-8 | `e373138023` | same | iOS 26.1 simulator, iPhone 17 (new); AutoByteus iOS app built from this worktree | against ENV-7 over the LAN address |
| ENV-9 | `e7bd801a5d` (product code of `11eca44540`) | same | Android 15 (API 35) emulator 1080x2400 (own AVD, no window), Gboard 14.2.09; AutoByteus Android app (`assembleDebug`) | against ENV-7 over the LAN address |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-002..008, 010, 012, 013 (implementation level) | SDK, web specs, typecheck, guards | Reused `IMP-22`, `23`, `24` (run on this code); server parts `IMP-01`..`03`, `06`, `07` | - | Pass | `IMP-22-sdk-sample-devkit.log`, `IMP-24-web-checks-ir003.log` | `630 passed`; `production errors: 0` | No server file changed since round 1 |
| API-02 | - | builds | phone bundle, iPhone demo bundle, iOS app and UI tests, Android debug app, contracts, SDK, server, Computer Desk | ENV-7..9 | Pass | - | each exit 0 | - |
| API-03 | AC-012 (shared zoom) | web specs of the file viewers' zoom | round 1 | ENV-1 | Pass | `API-03-image-viewer-zoom-specs.log` | `17 passed` | Reused: that code did not change |
| API-04 | UC-001..007, 009, 011, 013; AC-001..005, 007..010, 012, 013 | built phone bundle + node, phone-sized headless Chrome | Reused `IMP-23` (all `MSP-986-1`..`11`) | - | Pass | `IMP-23-msp986-all-cases.log` | 11 × `Pass` | Ran on this code |
| API-05 | AC-001, AC-006; application computers preserved | built node + real computers | the live suite whole | ENV-2 | Pass | `API-05-live-suite-run2.log`, `API-05-live-suite/` | `Tests  11 passed (11)` | Reused from round 1: no server file changed |
| API-06 | UC-001..009, 013; AC-001, 002, 003, 005, 008, 013 | iPhone app, real computer, LAN | temporary XCUITest: taps on button, target and field with the keyboard open; two fingers; the keyboard bar's tick, then taps; Keyboard again; sideways; full screen; give back; leave the app; lock in Control | ENV-8 | Pass | `API-06-r3-ios-keyboard-lifecycle.log`, `API-06-r3-ios-*.png` | 3 tests `passed`; `keyboard open before the tap=true, after=true`; `open while locked: []; after unlock: ["view"]` | Round 2's takeover journey with ten pinches, and round 1's quick take-over and earlier-SDK journeys, stand: unchanged code |
| API-07 | UC-007, 012; AC-007 | iPhone app, real computers | computer removed by the agent, node restarted, phone removed, each while watching | ENV-8 | Pass | `API-07-r3-ios-lifecycle.log`, `API-07-r3-ios-12..15` | 3 tests `passed` | The removal case first ran after the restart case, which had removed its computer; it passed on a new one |
| API-08 | UC-001..005, 009, 013; AC-001, 002, 003, 005, 008 | Android app, real computer, LAN | pair; Take over; pinch; field; Keyboard; type on Gboard's keys; button; 7 type-then-tap rounds; 8 taps zoomed and fitted; Back then taps upright, in full screen and after turning (2 rounds); leave and lock | ENV-9 | Pass | `API-08-r3-android-results.log`, `API-08-r3-android-*.png` | rounds 0-6 `"presses":1,"ok":1`; `"keyboardStillOpen":true` ×8; `"keyboardCameBack":false` on every tap after Back; `done backInFullScreen,backAfterTurning` | Two fingers reused from round 2 (unchanged code). Three mistakes of my driver fixed first (evidence header) |
| API-09 | UC-010 outside-home way; AC-002, 005, 011 | iPhone app over `https`, 150 ms added | round 2 | ENV-3 | Pass | `API-09-r2-ios-https-results.log` | `testNKeyboardStaysOpenAndStaysAway]' passed` | Reused: nothing about connecting changed; the keyboard cases ran again in API-06 |
| API-10 | UC-010, 009; AC-009 (desktop), AC-010 | isolated desktop app from the fresh clone → journey node | both pages (this change's SDK, SDK 0.7.1): view, control, type, press | ENV-6 | Pass | `API-10-r3-desktop-results.log`, `API-10-r3-desktop-*.png` | `API-10 failures 0`; 16 `ok` | The SDK's `computer-screen.ts` had changed since round 1 |
| API-11 | UC-006; AC-006 | real computers, phone credential and page pass | round 1 | ENV-2 | Pass | `API-11-live-refusals.log` | `API-11 Pass` | Reused: no server file changed |
| API-12 | UC-001, 002; AC-010 | node log at debug, iOS simulator log, Android logcat, desktop logs | counts of page passes and typed text | ENV-6..9 | Pass | `API-12-r3-log-scan.log` | `typed-text-hits=0` in all five; `page-pass-hits=0` in node, simulator and desktop; logcat `page-pass-hits=5` | The five logcat lines are the WebView's own log of a noVNC warning with its source address: **out of this ticket, FU-006** (CRR-002) |
| API-13 | UC-009; AC-009 | the published Marketing and Job Search pages | - | - | Not Tested | - | - | Private repositories; their SDK calls are exercised by the published 0.7.1 (MSP-986-9, API-10). Their layout on a phone is the user's to see (FU-002) |
| API-14 | UC-011; AC-012, AC-002 | Computers view in both apps, a real Linux desktop as the node's desktop | View only, titled Computers; landscape Control and full screen stay fitted; keyboard cases | ENV-8, 9 | Pass | `API-14-r3-ios-computers-view.log`, `API-14-r3-android-results.log`, `API-14-r3-*.png` | `testOTheComputersView]' passed`; `AC-012 sideways: fitted stays fitted …` ×2 | - |
| API-15 | UC-002; AC-002 (CR-005) | iPhone app | drag on the picture (moving, held, repeated, 12 s wait), on the title, none; then one tap on Control | ENV-8 | Pass | `API-15-r3-ios-lost-tap.log` | `opened=true after 1 tap(s)` in all six | **Was lost in round 2** (4 of 4). Simulator, not a real finger |
| API-16 | UC-005 | Android app, Gboard voice typing | round 2 | ENV-4 | Not Tested | `API-16-r2-android-voice-typing.png` | the full keyboard stays | This emulator's Gboard has no small voice bar |
| API-17 | UC-005 (CR-004) | Android app, Gboard floating keyboard | switch to Floating while typing; type; tap the computer's button; Keyboard again; type; dock again | ENV-9 | Pass | `API-17-r3-android-floating.log`, `API-17-r3-android-*.png` | `after typing cv on the floating keyboard` … `mInputShown=true`; `presses=41 ok=25` … `mInputShown=false` | A tap on the picture arrives once and closes the floating keyboard (O-6) |
| API-18 | No user sequence (release build) | fresh clone | SDK workflow `verify` job and the desktop macOS arm64 job, in their order | ENV-6 | Pass | `API-18-r3-fresh-start-build.log` | every step `exit=0`; `sdk-verify-packed (runner pnpm) exit=0` | Missed in rounds 1 and 2. The server Docker image and signing were not run (no runner secrets) |
| API-19 | UC-006; AC-004 | iPhone app | three taps on the page's picture and three in the viewer; three rounds of drag up and down | ENV-8 | Pass | `API-19-r3-ios-picture-tap-scroll.log` | `presses 0 -> 0, field unchanged true`; `Control y 572, after a drag up 441, after a drag down 572` ×3 | - |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05, 06, 07, 08 | Proven | - |
| AC-002 | Yes | API-06, 14, 15 (iPhone), API-08, 14, 17 (Android), API-09; MSP-986-11 in API-04 | Proven | A physical phone's keyboard and finger: only the user can check; simulator and emulator ran the same apps |
| AC-003 | Yes | API-04, 06, 08, 09 | Proven | - |
| AC-004 | Yes | API-04 (MSP-986-3), API-19 | Proven | - |
| AC-005 | Yes | API-04 (MSP-986-4), API-06, API-08 (round 2, unchanged code), 09 | Proven | - |
| AC-006 | Yes | API-01, 05 (CFA-10), 11 | Proven | - |
| AC-007 | Yes | API-04 (MSP-986-6), API-07 | Proven | - |
| AC-008 | Yes | API-04 (MSP-986-7), 06, 08 | Proven | - |
| AC-009 | Yes | API-01, 04 (MSP-986-9), 10 | Proven | The Marketing and Job Search pages' layout on a phone (API-13, private repositories) |
| AC-010 | Yes | API-04 (MSP-986-7), 10, 12 | Proven (Android's own log lines: FU-006, outside this ticket) | - |
| AC-011 | Yes | API-09 | Proven over `https` with added delay | A real Tailscale or mobile network: only the user can check |
| AC-012 | Yes | API-01, 03, 04 (MSP-986-8, -10), 14 | Proven | - |
| AC-013 | Yes | API-04, 06, 08 | Proven | - |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | API-01..19 | A physical phone and a real outside network (user checks) | A physical phone |
| Changed-boundary execution directness | 75% | 97% | API-06, 08, 15, 17, 19: the real apps, keyboards, node and computers | Touches come from XCUITest and `adb`, not a finger | A physical phone |
| Cross-boundary integration realism and mock gap | 85% | 95% | API-05..10, 14 | Simulator and emulator; a local forwarder instead of Tailscale (round 2); scripted CLI instead of a model (below the change) | A physical phone on a real outside network |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | real pairing, real computers at 1920x1080, built apps, fresh-clone build | One iOS and one Android version | Other OS versions |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-07, 08, 11, 17: removed, restarted, locked, away, Back, turned, full screen, floating | Negligible | - |
| User-surface, browser, and desktop-shell confidence | 75% | 94% | API-06, 08, 10, 14, 15, 17 | CR-005's cause inside WebKit is unknown, seen fixed on iOS 26.1 only | A real iPhone |
| Durable regression coverage quality and relevance | 95% | 95% | MSP-986-1..11; the fix's SDK and web specs; API-18 | No durable test can raise a real soft keyboard or lose a tap as WebKit did | - |

- Overall post-repository confidence: 84%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no physical phone (finger, keyboard, outside network); CR-005 seen fixed on one
  iOS version

## Broader Validation Decision

- Decision: `Required`; run.
- Execution mode: the iPhone, Android and desktop apps against a real node and real computers.
- Confidence gap it addressed: both fixes are about how a real web view handles touches and a real keyboard; no
  repository test shows either.
- Browser validation needed: the phone probe ran on this code (IMP-23) and is reused.

## Desktop Application Validation

- An isolated instance, built from the fresh clone, ran API-10. The user's running application was not touched.

## Persisted-Data Transition Checks

Not applicable: no persisted data is affected (requirements, Data Continuity).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: not needed

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/stores/__tests__/remote-access/phoneAccessStore.spec.ts` | `Moved` from `stores/__tests__/phone/`, unchanged (`e7bd801a5d`) | group evaluation | - |
| `TEST-CATALOG.md` | `Updated`: the six Phone Setup specs belong to `remote-access` (`e7bd801a5d`) | group evaluation | - |

- The round 1 changes (`mobile-applications-986-cases.mjs`, the SDK 0.7.1 fixture) were reviewed and passed as test
  code (`api-e2e-test-review-report.md`, CRR-004) and have not changed. The fix's own tests (SDK, `MSP-986-11`) are the
  implementer's, reviewed as source.
- `pnpm check:test-catalog` after cleanup: `3758 test files in 80 groups, 763 folder lines; OK`. The moved and regrouped
  specs: 6 files, 88 tests, pass.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model / agent runtime | the repository's scripted AGY CLI, which calls the real MCP tools | no key or model needed for this change | none for the changed boundary |
| Phones | iOS simulator, Android emulator; headless Chrome in the phone probe | no physical phone is assigned to the run | physical finger and keyboard behavior |
| Node desktop | one of the run's test computers' screen behind my own Unix socket | the Mac has none, and port 5900 is the user's | the desktop image of a Docker or WSL node is not this one; the node's side is unchanged |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| iOS simulator `a986-iphone` | Yes | shut down and deleted | Done |
| Android emulator and AVD `autobyteus986_api35` | Yes | stopped and deleted | Done |
| Journey node, desktop forwarder | Yes | stopped (the first node was left orphaned by the account switch; I stopped it) | Done |
| Test computers and the run's test engine | Yes | removed; engine stopped and its folders deleted | Done |
| Temporary tests (`Tmp986UITests.swift`, `tmp-a986-stack.e2e.test.ts`) | Yes | deleted; copies kept in evidence as `.txt` | Done |
| Build outputs (SDK and contracts `dist`, iOS project and demo web, Android build, demo web, Computer Desk `dist`, journey data) | Yes | deleted; the ignored `autobyteus-web/dist*` phone builds and the server and `autobyteus-ts` builds left | Done |
| Fresh clone `/private/tmp/a986-fresh` | Yes | deleted | Done |
| Gradle daemon of my Android build (JDK 17) | Yes | stopped | Done |
| A second Gradle daemon (JDK 21) on this worktree, started before this round | No | left | - |
| Scratch folder `/tmp/a986-api` (logs, TLS keys, Android log with page passes) | Yes | deleted after the commit | Done |

Effect on the user's running AutoByteus, its data and his containers: none.

## Observations (Low; not counted in the result)

- O-1: on iPhone with the keyboard open, the page shows through around iOS 26's floating keyboard bar (round 1).
- O-2: in full screen the app turns the phone, so the application page's scroll position has moved afterwards.
- O-3 (the lost tap, CR-005): resolved (API-15).
- O-4: tapping Full screen closes the keyboard on both phones. In full screen a tap still arrives once.
- O-5: sideways with the keyboard open, only a thin strip of the picture stays above the keyboard.
- O-6: with Gboard's **floating** keyboard, a tap on the computer's picture arrives once and closes the keyboard;
  **Keyboard** opens it floating again. The docked keyboard stays open. The implementer named this limit (IR-003); no
  criterion asks for the keyboard to stay.
- O-7: in full screen the strip (Keyboard, Clipboard, Show controls) lies over the top of the picture and takes the
  taps there. The viewer had the strip before this ticket (as `MobileNodeDesktop`).
- FU-007 (the implementer's): not touched by this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (passed, architectural risk High: proportional test-code review)
