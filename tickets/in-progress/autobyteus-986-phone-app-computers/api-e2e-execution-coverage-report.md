# API/E2E Execution Coverage Report: autobyteus-986

**Result: Pass.** On the iPhone app and the Android app, on a real computer, the user can type and then tap a button or
a field with the keyboard open: the keyboard stays, and each tap arrives once where it is seen (AC-002, which failed on
Android in round 1). A keyboard put away stays away. The phone's Computers view behaves the same. All critical criteria
are proven.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; `code_reviewer`, the fix for API-08 passed source review (CRR-003, answering IR-002)
- Prior round reviewed: 1 (`API-REV-001`, Fail, 78%)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-09: the outside-home way was an `https` address through my own TLS forwarder that adds 150 ms, not a real
    Tailscale network. No second network is available to this run.
  - API-14: the node desktop was the screen of one of the run's test computers, reached through my own socket forwarder.
    The node also needed `AUTOBYTEUS_STARTER_SOCKET` set, because only a starter-started node offers a desktop.
  - API-13 and API-16: not run (see their rows).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers/tickets/in-progress/autobyteus-986-phone-app-computers/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ba01e95da3` (round 1) | macOS 26.7.5 arm64 | Node v22.23.1, built node/phone bundle, headless Google Chrome as the phone | `env -i`, temporary HOME |
| ENV-2 | round 1 `ba01e95da3`; round 2 `dff559d2b0` (code `299c3266da`) | same | built node + real computers in the run's own test engine VM | scripted AGY CLI, no model or key |
| ENV-3 | `dff559d2b0` | same | iOS 26.1 simulator, iPhone 17 (own simulator); AutoByteus iOS app built from this worktree, against the ENV-2 node | over the LAN address; API-09 over `https` through a local TLS forwarder that adds 150 ms, with a throwaway CA trusted by this simulator only |
| ENV-4 | `dff559d2b0` | same | Android 15 (API 35) emulator 1080x2400 (own AVD, no window), Gboard 14.2.09; AutoByteus Android app (`assembleDebug`) | against the ENV-2 node over the LAN address |
| ENV-5 | `ba01e95da3` (round 1) | macOS 26.7.5 arm64 | isolated desktop app built from this worktree (`pnpm isolated-app start --build`, unsigned) | own data root and ports |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-002..008, 010, 012, 013 (implementation level) | unit, server e2e, web specs, SDK, typecheck, guards | Reused `IMP-01`..`03`, `06`, `07`, `09` (server part), `11`, `12`, `17` | - | Pass | `IMP-17-web-checks.log` | `521 passed`, `422 passed`, `18 passed`; `production errors: 0` | IMP-17 ran at `299c3266da`; the others exercise nothing the fix changed |
| API-02 | - | builds | phone bundle, iPhone demo bundle, iOS app and UI tests, Android debug app | ENV-3, 4 | Pass | - | exit 0 each | Contracts, SDK, devkit, server and Computer Desk builds of round 1 are unchanged by the fix |
| API-03 | AC-012 (shared zoom) | web specs of the file viewers' zoom | see file header | ENV-1 | Pass | `API-03-image-viewer-zoom-specs.log` | `17 passed` | Reused: the fix changes only comments in `usePictureZoom.ts`; IMP-17 ran its specs again |
| API-04 | UC-001..007, 009, 011, 013; AC-001..005, 007..010, 012, 013 | built phone bundle + node, phone-sized headless Chrome | Reused `IMP-15` (all `MSP-986-1`..`11`) | - | Pass | `IMP-15-msp986-all-cases.log` | 11 × `Pass`, unexplained browser errors 0 | Ran at `299c3266da`; only ticket documents changed after it |
| API-05 | AC-001, AC-006; application computers preserved | built node + real computers | the live suite whole, `application-computers-live.e2e.test.ts` | ENV-2 | Pass | `API-05-live-suite-run2.log`, `API-05-live-suite/` | `Tests  11 passed (11)` | Reused from round 1: no server file changed |
| API-06 | UC-001..009, 013; AC-001, 002, 003, 005, 008, 013 | iPhone app, real computer, LAN | temporary XCUITest: pair; Take over; pinch; field; Keyboard; type; button; ten pinch+tap; full screen; back. Keyboard cases: taps on button, target and field with the keyboard open; two fingers; the keyboard bar's tick, then taps; Keyboard again; sideways; full screen; give back. Then a pinch test (2.0, 1.6, 0.5 with the keyboard open) | ENV-3 | Pass | `API-06-r2-ios-lan-results.log`, `API-06-r2-ios-*.png` | `button pressed; keyboard still open at that tap: true`; `AC-005 rounds` 0-9 `gesture 0, tap 1`; `after the keyboard was put away` ×3 with no keyboard | Round 1's lock, away, quick take-over and earlier-SDK journeys (`API-06-ios-lan-*`) stand: the fix does not reach them. **The `m` after `onetwo` in the LAN screenshots was typed by my test:** that run still pinched together, which puts one test finger on the open keyboard, and did not check the typed text. API-09's run caught it; it and the pinch test check that two fingers type nothing. The iPhone landscape screenshots (34, 35, 41) are saved rotated and half black; the log's lines prove those steps |
| API-07 | UC-012; AC-007 | iPhone app, real computers | round 1's tests G-I | ENV-3 | Pass | `API-07-ios-lan-results.log`, `API-07-ios-lan-12..15` | `The computer disconnected`, `Connect this phone` | Reused: how the viewer ends is unchanged; MSP-986-6 ran again in IMP-15 |
| API-08 | UC-001..005, 009, 013; AC-001, 002, 003, 005; ASM-001 | Android app, real computer, LAN | pair; picture; Take over; pinch; field; Keyboard; type on Gboard's keys; tap the button; 7 type-then-tap rounds; 8 taps zoomed and fitted, 0 and 120 ms; two fingers with the keyboard open; Android Back then taps; full screen; sideways; ten pinch+tap; give back | ENV-4 | Pass | `API-08-r2-android-results.log`, `API-08-r2-android-*.png` | `button was pressed (keyboard still open at that tap: true)`; rounds 0-6 `"presses":1,"ok":1`; `"keyboardStillOpen":true` on all 8 taps; `"keyboardCameBack":false` on all 6 taps after Back | **Was `Fail` in round 1.** Lock, away, sideways-in-Control and earlier-SDK journeys of round 1 stand |
| API-09 | UC-010 outside-home way; AC-002, 005, 011 | iPhone app over `https`, 150 ms added | pair over `https`; the API-06 keyboard cases | ENV-3 | Pass | `API-09-r2-ios-https-results.log` | `testNKeyboardStaysOpenAndStaysAway]' passed` | Round 1's take-over-again and stream counts (`API-09-ios-https-results.log`) stand |
| API-10 | UC-010, 009; AC-009 (desktop), AC-010 | isolated desktop app → journey node | round 1 | ENV-5 | Pass | `API-10-desktop-results.log` | `API-10 failures 0` | Reused: the desktop page's picture is the SDK's, unchanged, and noVNC keeps its focusing outside the phone viewer |
| API-11 | UC-006; AC-006 | real computers, phone credential and page pass | round 1 | ENV-2 | Pass | `API-11-live-refusals.log` | `API-11 Pass` | Reused: no server file changed |
| API-12 | UC-001, 002; AC-010 | node log at debug, iOS simulator log, Android logcat | count page passes and typed text in each log of round 2 | ENV-2..4 | Pass | `API-12-r2-log-scan.log` | `typed-text-hits=0` everywhere; node and simulator `page-pass-hits=0`; logcat `page-pass-hits=3` | The three logcat lines are the WebView's own log of a noVNC warning with its source address, which holds the pass: **out of this ticket, FU-006** (CRR-002; "AC-010 is met") |
| API-13 | UC-009; AC-009 | the published Marketing and Job Search pages | - | - | Not Tested | - | - | Private repositories, not on the public application list; their SDK calls are exercised by the published 0.7.1 (MSP-986-9). Their layout on a phone is the user's to see (FU-002) |
| API-14 | UC-011; AC-012, AC-002 | Computers view in both apps, a real Linux desktop as the node's desktop | View only, titled Computers; in landscape Control, full screen and back stay fitted; keyboard cases as above | ENV-3, 4 | Pass | `API-14-r2-android-*.png`, `API-14-r2-ios-*.png`, `API-08-r2-android-results.log` (section computers), `API-06-r2-ios-lan-results.log` | `AC-012 sideways: fitted stays fitted …` ×2; `testOTheComputersView]' passed` | New case. The iPhone run had the same pinch-together step as API-06 (same note) |
| API-15 | UC-001 (round 1's O-3) | iPhone app and simulator Safari | In the application page: two drags (from the picture, from the title, or none), then tap Control and count the taps until the viewer opens. On the page as shipped; on three run-time copies (tap layer without its click listener; with `pointer-events:none`; with touch listeners on the document); and on a stand-alone page in iOS Safari | ENV-3 | Finding (Low) | `API-15-r2-ios-lost-tap.log`, `API-15-r2-harness-safari-pages.txt`, `API-06-r2-harness-ios-ui-tests.swift.txt` (testP, testQ, testS) | `after 2 tap(s)` after every drag from the picture, as shipped (4 of 4) and without the click listener (4 of 4); `after 1 tap(s)` for a title drag, no drag, `pointer-events:none`, document touch listeners, and Safari alone | **The tap is lost.** It is not from the simulator's drags alone: it needs the finger to land on the tap layer this ticket adds over the picture, inside the app's web view; the layer's click listener is not the cause. The exact mechanism is not known. Not tried with a real finger. No criterion covers dragging from the picture; a second tap works. Does not fail the round, in my judgement |
| API-16 | UC-005 (CR-004) | Android app, Gboard voice typing | Keyboard open; Gboard's microphone | ENV-4 | Not Tested | `API-16-r2-android-voice-typing.png` | the full keyboard stays | This emulator's Gboard (14.2.09, as the reviewer's) has no small voice bar, so whether dictation goes on when the keyboard is made small cannot be seen here |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05, 06, 07, 08, 09 | Proven | - |
| AC-002 | Yes | API-06 (iPhone), API-08 (Android), API-09, API-14; MSP-986-11 in API-04 | Proven | A physical phone's keyboard and finger: only the user can check; simulator and emulator ran the same apps |
| AC-003 | Yes | API-04, 06, 08, 09 | Proven | - |
| AC-004 | Yes | API-04 (MSP-986-3), API-06 | Proven | - |
| AC-005 | Yes | API-04 (MSP-986-4), API-06, 08, 09 | Proven | - |
| AC-006 | Yes | API-01, 05 (CFA-10), 11 | Proven | - |
| AC-007 | Yes | API-04 (MSP-986-6), API-07 | Proven | - |
| AC-008 | Yes | API-04 (MSP-986-7), 06, 09 | Proven | - |
| AC-009 | Yes | API-01, 04 (MSP-986-9), 06, 08, 10 | Proven | The Marketing and Job Search pages' layout on a phone (API-13, private repositories) |
| AC-010 | Yes | API-04 (MSP-986-7), 10, 12 | Proven (Android's own log lines: FU-006, outside this ticket) | - |
| AC-011 | Yes | API-09 | Proven over `https` with added delay | A real Tailscale or mobile network: only the user can check |
| AC-012 | Yes | API-01, 03, 04 (MSP-986-8, -10), 14 | Proven | - |
| AC-013 | Yes | API-04, 06, 08 | Proven | - |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | API-01..14 | A physical phone and a real outside network (user checks); zooming out with two fingers while the keyboard is open is shown on Android only | A physical phone |
| Changed-boundary execution directness | 90% | 97% | API-06, 08, 09, 14: the real apps, keyboards, node and computers | Two fingers with the keyboard open reach Android through the WebView's debugging port, not the touchscreen; on iPhone, zooming out with the keyboard open is not shown (a test finger lands on the keyboard) | A physical phone |
| Cross-boundary integration realism and mock gap | 85% | 95% | API-05..10, 14 | Simulator and emulator; a local forwarder, not Tailscale; scripted CLI, not a model (below the change) | A physical phone on a real outside network |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | real pairing, real computers at 1920x1080, `http` and `https`, built apps | One Android and one iOS version; test computers show my target page | Other OS versions |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | API-04, 07, 08, 09, 11; keyboard put away, turned, full screen | Negligible | - |
| User-surface, browser, and desktop-shell confidence | 80% | 92% | API-06, 08, 09, 10, 14 | API-15: on iPhone the first tap after a drag from the picture is lost (Low); a real finger not tried | - |
| Durable regression coverage quality and relevance | 95% | 95% | MSP-986-1..11; the fix's specs | No durable test can raise a real soft keyboard | - |

- Overall post-repository confidence: 88%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no physical phone (keyboard, finger, outside network); the lost tap of API-15 (Low); CR-004 (the reviewer's, Low, open)

## Broader Validation Decision

- Decision: `Required`; run.
- Execution mode: the iPhone and Android apps against a real node and real computers.
- Confidence gap it addressed: the fix is about a phone's real keyboard and touch; the repository cases run in Chrome
  with a scripted screen and no soft keyboard, and the implementer's Android run used a scripted screen. The iPhone had
  not run the fix.
- Browser validation needed: the phone probe ran on this code (IMP-15) and is reused.

## Desktop Application Validation

- Round 1's isolated instance run (API-10) stands; the fix changes nothing the desktop uses. No desktop app ran in
  round 2, and the user's running application was not touched.

## Persisted-Data Transition Checks

Not applicable: no persisted data is affected (requirements, Data Continuity).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`. MSP-986-9 proves AC-009: an installed
  application built earlier keeps working, which is an approved requirement, not a second code path
- Upstream recipient notified: not needed

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`
- Changed in round 1 and not yet reviewed as test code (that round failed); attached for the proportional test-code
  review:

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` | `Updated` in round 1: MSP-986-9 and -10 added; -7 reads the node log at debug level and counts the computer route lines. The implementer added MSP-986-11 in the fix | API-04 | - |
| `autobyteus-web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` (README, two published 0.7.1 packages, `computer-page.js`) | `Added` in round 1 | API-04 (MSP-986-9) | - |

- `pnpm check:test-catalog`: passed (round 1; no test file added since by me)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model / agent runtime | the repository's scripted AGY CLI, which calls the real MCP tools | no key or model needed for this change | none for the changed boundary |
| Phones | iOS simulator, Android emulator; headless Chrome in the phone probe | no physical phone is assigned to the run | physical keyboard and touch behavior |
| Outside-home network | own TLS forwarder adding 150 ms, throwaway CA | no second network | real Tailscale or mobile network |
| Node desktop | one of the run's test computers' screen behind my own Unix socket | the Mac has none, and port 5900 is the user's | the desktop image of a Docker or WSL node is not this one; the node's side is unchanged |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| iOS simulator `a986-iphone`, with the throwaway CA trusted only by it | Yes | shut down and deleted | Done |
| Android emulator and AVD `autobyteus986_api35` | Yes | stopped and deleted | Done |
| Journey node, TLS forwarder, desk forwarder, Safari page server | Yes | stopped | Done |
| Test computers and the run's test engine | Yes | removed; engine stopped and its folders deleted | Done |
| Temporary tests (`Tmp986UITests.swift`, `tmp-a986-stack.e2e.test.ts`) | Yes | deleted; copies kept in evidence as `.txt` | Done |
| Build outputs of this run (SDK and contracts `dist`, iOS project and demo web, Android build, demo web) | Yes | deleted; the ignored `autobyteus-web/dist` left, a copy of the phone bundle | Done |
| My Gradle daemon (it had built only this worktree) | Yes | stopped | Done |
| Scratch folder `/tmp/a986-api` (logs, TLS keys, Android log with page passes) | Yes | deleted | Done |

Effect on the user's running AutoByteus, its data and his containers: none.

## Observations (Low; not counted in the result)

- O-1: on iPhone with the keyboard open, the page shows through around iOS 26's floating keyboard bar (as in round 1).
- O-2: in full screen the app turns the iPhone, so the application page's scroll position has moved afterwards (as in
  round 1; not from this change).
- O-3: on iPhone the first tap after a drag that starts on the picture in the application's page is lost (API-15, Low).
  A second tap works; Android does not do it (round 1, 5 of 5). A possible lead for a fix, not tried as one: with touch
  listeners on the page's document no tap was lost.
- O-4: tapping Full screen closes the keyboard on both phones (the button takes the focus). In full screen a tap still
  arrives once. Not from this change.
- O-5: sideways with the keyboard open, a phone leaves only a thin strip of the picture above Gboard or the iPhone's
  keyboard; the last tapped place stays in it (`API-08-r2-android-23-sideways-keyboard.png`).
- CR-004 (the reviewer's, Low, open): not run by me; the floating keyboard closes once.
- FU-007 (the implementer's): not touched by this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (passed, architectural risk High: proportional test-code review)
