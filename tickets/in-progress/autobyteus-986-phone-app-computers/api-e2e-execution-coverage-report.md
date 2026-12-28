# API/E2E Execution Coverage Report: autobyteus-986

**Result: Fail.** On the Android app, a tap on the computer's picture while the phone's keyboard is open does not
reach the button or field that was tapped (AC-002). Android's system log also holds the page pass (AC-010). The other
criteria are proven.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `code_reviewer`, source review passed (CRR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-09: the outside-home way was an `https` address through my own TLS forwarder that adds 150 ms, not a real
    Tailscale network. No second network is available to this run.
  - API-10: the desktop added the node with an access code made by the product's own formatter. The node's
    `access-code` command cannot run on my test node, whose data folder is too deep for its Unix socket path.
  - API-13: not run (see its row).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers/tickets/in-progress/autobyteus-986-phone-app-computers/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (after a passing round)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ba01e95da3` (code `0f588502d2`) plus this round's test additions | macOS 26.7.5 arm64 | Node v22.23.1, built node/phone bundle, headless Google Chrome as the phone | `env -i`, temporary HOME |
| ENV-2 | same | same | built node + real computers in the run's own test engine VM | scripted AGY CLI, no model or key |
| ENV-3 | same | iOS 26.1 simulator, iPhone 17 (own simulator) | AutoByteus iOS app built from this worktree, against the ENV-2 node | over the LAN address; API-09 over `https` through a local TLS forwarder that adds 150 ms, with a throwaway CA trusted by this simulator only |
| ENV-4 | same | Android 15 (API 35) emulator 1080x2400 (own AVD), Gboard | AutoByteus Android app (`assembleDebug`) from this worktree, against the ENV-2 node over the LAN address | first-run keyboard and full-screen notices dismissed |
| ENV-5 | same | macOS 26.7.5 arm64 | isolated desktop app built from this worktree (`pnpm isolated-app start --build`, unsigned) | own data root and ports; the ENV-2 node added by access code at its loopback address |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-002..008, 010, 012, 013 (implementation level) | unit, server e2e, web specs, SDK, typecheck, guards, neighbouring probe cases | Reused `IMP-01`..`IMP-07`, `IMP-09`..`IMP-12` | - | Pass | - | - | Run at `d533436050`, `380f4c5fea`, `a249b63ada`; the diff to `0f588502d2` changes nothing each exercises. `IMP-08` was run again as part of API-04 |
| API-02 | - | builds | contracts, frontend SDK, devkit, server, phone bundle, Computer Desk builds | ENV-1 | Pass | - | exit 0 each | devkit must be built before Computer Desk |
| API-03 | AC-012 (shared zoom) | web specs of the file viewers' zoom | see file header | ENV-1 | Pass | `API-03-image-viewer-zoom-specs.log` | `17 passed`, `exit=0` | `ImageViewer.vue` uses the changed `usePictureZoom` |
| API-04 | UC-001..007, 009, 011, 013; AC-001..005, 007..010, 012, 013 | built phone bundle + node, phone-sized headless Chrome | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-986-1,2,3,4,5,8,9,10,6,7` | ENV-1 | Pass | `API-04-phone-probe-986.log`, `API-04-MSP-986-9-earlier-sdk-page.png`, `API-04-MSP-986-10-computers-view.png`, `API-04-MSP-986-10-computers-side.png` | ten `MSP-986-n Pass`; 986-7 `computerRouteLines":13`, `nodeLogHasPass":false`, `"most":1` | New: MSP-986-9, -10; 986-7 strengthened. MSP-986-7 reads each console message's text, not its source address, so it cannot see what API-12 found on Android. First run failed only 986-9, on my fixture (that application had no runtime set up) |
| API-05 | AC-001, AC-006; application computers preserved | built node + real computers | the live suite whole, `application-computers-live.e2e.test.ts` (CFA-01..11) | ENV-2 | Pass | `API-05-live-suite-run2.log`, `API-05-live-suite/`, `API-05-live-suite-run1-cold-engine.log` | `Tests  11 passed (11)`; CFA-10 phone list 200, screen 1920x1080, other app 4404 | Run 1 (same code): CFA-01 `Request timed out` while my new engine was still pulling the desktop image (scripted CLI's 60 s tool limit), five later cases failed on its missing computer; rerun unchanged once the image was there |
| API-06 | UC-001..009, 013; AC-001, 002, 003, 005, 008, 009, 013 | iPhone app, real computers, LAN | temporary XCUITest journey, tests A-F and J (pair, picture, Take over, pinch, keyboard, typing, button, ten pinch+tap, full screen, back, sideways, away, lock, quick take-overs, earlier-SDK page) | ENV-3 | Pass | `API-06-ios-lan-results.log`, `API-06-ios-lan-01..11`, `-16`, `-17` `*.png` | `AC-005 rounds 0: gesture 0, tap 1` … `9`; `field at y=362, keyboard top y=573`; `open while away: []; new streams after return: 1`; `open while locked: []`; most 1 stream at once of 55 | Earlier failed attempts were my helpers (switch elements; sideways screen read) and my demo build overwriting the served bundle. Observations O-1..O-3 below |
| API-07 | UC-012; AC-007 | iPhone app, real computers, LAN | tests G-I: the agent destroys the watched computer; node restart; phones removed | ENV-3 | Pass | `API-07-ios-lan-results.log`, `API-07-ios-lan-12..15` `*.png` | viewer says `The computer disconnected`; after removal `Connect this phone`; no stream open | Phone Access off, application stopped and page reload are proven in API-04 (MSP-986-6) |
| API-08 | UC-001..009, 013; AC-001, 002, 003, 005, 009, 013; ASM-001 | Android app, real computers, LAN | temporary driver: pair, picture, Take over, two-finger pinch, tap field, Keyboard, type on Gboard's keys, tap button; ten pinch+tap; full screen; Back; lock; sideways; earlier-SDK page | ENV-4 | **Fail** | `API-08-android-keyboard-tap.log`, `API-08-android-keyboard-open-tap-on-OK-before-and-after.png`, `API-08-android-results.log`, `API-08-android-01..11` `*.png` | with the keyboard open: `"ok":0,"keyboardStillOpen":false` for every tap (three targets, zoomed and fitted, 0 and 120 ms press); trace `focusout textarea` → `resize` → `pointer to computer … y=0` / `y=1075`. Passing: `AC-005 rounds` 0-9 `gesture 0, tap 1 on c`; AC-001, 003, 009, 013, UC-008, sideways `ok` | AC-002 fails: after typing, a tap on the button does not press it. Taps land once the keyboard is closed first (runs 5, 6). Everything else on Android passes. ASM-001 does not hold |
| API-09 | UC-010 outside-home way; AC-001, 002, 003, 005, 008, 011 | iPhone app over `https` through a TLS forwarder that adds 150 ms | testA, testB, testF with the node's `https` address | ENV-3 | Pass | `API-09-ios-https-results.log`, `API-09-ios-https-*.png`, `API-09-harness-checked-the-wrong-computer.txt` | run H9B3 `passed`; `AC-005 rounds` 0-9 `gesture 0, tap 1`; `AC-003 streams after back: ["view"]`; `"mostAtOnce": 2`, `"longestOverlapMs": 145`; picture back after quick take-overs `1196 ms` | Two earlier failures of testB were my test (wrong computer read; picture scrolled below the screen after full screen turned the phone) |
| API-10 | UC-010, 009; AC-009 (desktop), AC-010 | isolated desktop app → journey node, real computers | open each application in the node's window; Show; click in View; Control; click the field, type, click the button; View again; real mouse and keyboard input | ENV-5 | Pass | `API-10-desktop-results.log`, `API-10-desktop-1a-view.png`, `-1b-control-typed.png`, `-2a-view.png`, `-2b-control-typed.png` | 16 `ok` lines, none `NOT`; `the typed text is in the field`; `the button was pressed once`; `the desktop opens no viewer of its own {"hostViewers":0}`; `API-10 failures 0` | Both the page of this change and the SDK 0.7.1 page |
| API-11 | UC-006; AC-006 | real computers on the built node; a paired phone's credential and the application page's pass, in a process of its own | temporary script: a kept computer and a plain run's computer of the user, and the application's own | ENV-2 | Pass | `API-11-live-refusals.log` | `noCredential` 401, `phoneNodeList` 403, three owner-route upgrades `status: 403`, four page streams of the two others `code: 4404`, own computer `RFB 003.008`; `API-11 Pass` | First attempt did not reach the check: my script opened the plain run's socket without the node key, and read refusals by a close event |
| API-12 | UC-001, 002; AC-010 | node log at debug, iOS simulator log, Android logcat, desktop logs | count page passes, the desktop's page key and the typed text in each log | ENV-2..5 | **Fail** | `API-12-log-scan.log` | `logcat.log: lines=89274 page-pass-hits=15`; each line is `"noVNC requires a secure context (TLS). Expect crashes!", source: http://…/rest/application-pages/…/pp.…/assets/ui/app.…`. Every other log: `page-pass-hits=0`; every log: `typed-text-hits=0`; desktop logs `owner-token-hits=0` | Only on Android, only over plain `http`. The message text holds no pass; the WebView adds the source address to its log line. The log stays on the phone |
| API-13 | UC-009; AC-009 | the published Marketing and Job Search pages | - | - | Not Tested | - | - | Both are private repositories and are not on the public application list. Their screen pages use only `computers.list()`, `showComputerScreen`, `setMode`, `close` and `onEnded` from SDK `^0.7.0`, which MSP-986-9, API-06 testJ, API-08 and API-10 exercise with the published 0.7.1. Their layout on a phone is the user's to see (FU-002) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05, 06, 07, 08, 09 | Proven | - |
| AC-002 | Yes | API-06, API-09 (iPhone: pass); **API-08 (Android: fail)** | **Not Proven** | - |
| AC-003 | Yes | API-04, 06, 08, 09 | Proven | - |
| AC-004 | Yes | API-04 (MSP-986-3), API-06 | Proven | - |
| AC-005 | Yes | API-04 (MSP-986-4), API-06, 08, 09 | Proven | - |
| AC-006 | Yes | API-01, 05 (CFA-10), 11 | Proven | - |
| AC-007 | Yes | API-04 (MSP-986-6), API-07 | Proven | - |
| AC-008 | Yes | API-04, 06, 09 | Proven | - |
| AC-009 | Yes | API-01, 04 (MSP-986-9), 06, 08, 10 | Proven | - |
| AC-010 | Yes | API-04 (MSP-986-7), 10; **API-12 (Android log: page pass)** | **Not Proven** (node, iPhone and desktop logs are clean; nothing typed is in any log) | - |
| AC-011 | Yes | API-09 | Proven (over `https` with added delay, not a real Tailscale network) | - |
| AC-012 | Yes | API-01, 03, 04 (MSP-986-10, -8) | Proven by the phone tests it names. The Android soft keyboard was not run in the Computers view; API-08's fault is in the shared viewer and is likely there too | - |
| AC-013 | Yes | API-04, 06, 08 | Proven | - |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 50% | API-01..13 | AC-002 fails on Android; AC-010 not met on Android's log | A fix, then API-08 and API-12 again |
| Changed-boundary execution directness | 80% | 95% | API-05..11: the real apps, node and computers | Android Computers view with the soft keyboard | Run it with the fix |
| Cross-boundary integration realism and mock gap | 80% | 90% | API-05..10 | Simulator and emulator, not physical phones; a local forwarder, not Tailscale; scripted CLI, not a model | A physical Android phone |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | real pairing, real computers at 1920x1080, `http` and `https`, built desktop | One Android version and one iOS version; test computers show my target page, not a sign-in site | Other OS versions |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-04, 07, 08, 09, 11 | Negligible | - |
| User-surface, browser, and desktop-shell confidence | 60% | 50% | API-06, 08, 09, 10 | On Android a user cannot tap a second field or a button while the keyboard is open | The fix |
| Durable regression coverage quality and relevance | 85% | 75% | MSP-986-1..10 | No durable test can open a soft keyboard or read logcat, so neither failure is guarded | A spec for the focus behavior the fix chooses; a source-address check in MSP-986-7 if AC-010 is ruled to cover it |

- Overall post-repository confidence: 79%
- Overall final confidence: 78%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-002, AC-010)
- Any final applicable category below `90%`: `Yes`: requirement proof, user surface, durable coverage
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the two failures above

## Broader Validation Decision

- Decision: `Required`; run.
- Execution mode: `Live API`, the iPhone and Android apps, `Project Desktop Validation`.
- Confidence gap it addressed: after the repository cases nothing had shown the feature in either phone app, with a
  computer an agent really made, or on the desktop. It found both failures.
- Browser validation needed: the phone probe (headless Chrome) ran and passed. It cannot open a soft keyboard, so it
  could not show API-08's failure.

## Desktop Application Validation

- Approach executed: an isolated instance built from this worktree, driven over its control port.
- Web-equivalent behavior: API-10 (the application page in the Studio window). Shell-specific behavior: no Electron
  file changed; none was claimed.
- Effect on any already-running desktop application: `None`. Own data root and ports; stopped; `isolated-app list`
  shows no instance.
- Behavior not directly proven: none for AC-009 and UC-010.

## Persisted-Data Transition Checks

Not applicable: no persisted data is affected (requirements, Data Continuity).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`. MSP-986-9 proves AC-009: an installed
  application built earlier keeps working, which is an approved requirement, not a second code path
- Upstream recipient notified: not needed

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` | `Updated`: MSP-986-9 and -10 added; -7 reads the node log at debug level and counts the computer route lines | API-04 | - |
| `autobyteus-web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` (README, two published 0.7.1 packages, `computer-page.js`) | `Added` | API-04 (MSP-986-9) | - |

- Added or updated paths attached for proportional test-code review: `No`: the result is `Fail`; they are committed and
  named for the review of a passing round
- `pnpm check:test-catalog`: passed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model / agent runtime | the repository's scripted AGY CLI, which calls the real MCP tools | no key or model needed for this change | none for the changed boundary |
| Phones | iOS simulator, Android emulator; headless Chrome in the phone probe | no physical phone is assigned to the run | physical keyboard and touch behavior |
| Outside-home network | own TLS forwarder adding 150 ms, throwaway CA | no second network | real Tailscale or mobile network |
| Screen server in the phone probe | the probe's scripted screen | repeatable browser cases | covered by API-05..10 with real computers |
| Node `access-code` command (desktop) | the product's formatter with a fresh setup code from the node | test node's socket path too long | the command itself is not part of this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Journey node (temporary vitest file) | Yes | told to quit | `stack exit=0`; its data folder removed |
| Test engine VM and its test computers | Yes | `SIGTERM` to the host started with `--remove` | no container left before; VM and both folders deleted; no process left |
| iOS simulator, its throwaway CA | Yes | simulator deleted | none left |
| Android AVD, emulator, Gradle daemon | Yes | deleted and stopped | none left |
| Isolated desktop instance | Yes | `pnpm isolated-app stop` | data root removed; list empty |
| Temporary tests and scripts | Yes | copied into `evidence/` (`*harness*`), originals deleted | not in the source tree |
| Build outputs of this round (iOS project and demo, Android build, desktop package and its resources, SDK `dist/`) | Yes | deleted | `git status` shows only the durable test changes and ticket documents |
| `autobyteus-web/dist/public` | replaced by the desktop build | restored from `dist-mobile/public` | identical |
| Scratch `/tmp/a986-api` (its logs hold page passes) and `/tmp/a986-sdkpack.*` | Yes | deleted | gone |

Effect on the user's running AutoByteus, its data and his containers: none.

## Preliminary Classification (On `Fail`)

What each failing case's test really held, delayed or scripted:

- API-08: nothing in the product. Real touches and Gboard's own keys on the emulator; the failing tap is an ordinary
  tap after typing. The trace only listens to DOM events. Runs without the trace fail the same way. Reality check:
  `UC-*, as written` (AC-002's own steps).
- API-12: nothing. The line is what Android's WebView writes to logcat by itself.

1. **API-08 / AC-002: `Local Fix`, implementation engineer.** With the keyboard open, the tap moves focus from the
   viewer's keyboard field to the picture (noVNC's `focusOnClick`). The keyboard closes, the window grows, the picture
   moves, and noVNC sends the pointer for the old touch to the wrong place. The likely direction is to keep the focus on
   the keyboard field, or keep the picture still until the tap is sent. I have not tried a fix. The design (DS-005) says
   how the viewer behaves around the keyboard but not what a tap does to focus, so the review may see a design gap. On
   iPhone the keyboard also closes, but the tap lands correctly. noVNC's focusing is older than this ticket; the base
   was not run, and the application viewer is new in this ticket.
2. **API-12 / AC-010: `Unclear`.** AC-010 allows the browser's own line about a failed WebSocket, which names its
   address. This line is different: the SDK's noVNC writes it, and the WebView adds the address. If AC-010 covers it,
   it is a `Local Fix` (silence that message, or filter console lines in the Android app, which would also cover other
   lines from the page).

## Observations (Low; not counted in the result)

- O-1: on iPhone with the keyboard open, the page shows through around iOS 26's floating keyboard bar
  (`API-06-ios-lan-03b-page-behind-keyboard-bar.png`).
- O-2: after Full screen the application page's scroll position has moved, because full screen turns the iPhone.
  Turning the phone with no viewer open does the same (`API-06-ios-page-after-phone-turned-no-viewer.png`,
  `API-06-ios-page-move-and-missed-tap.log`). Not from this change.
- O-3: on iPhone, after a drag that starts on the computer's picture in the page, the next tap elsewhere on the page
  does nothing; a second tap works. Page of this change: 3 of 3 such drags; after a drag on the page's Screen heading
  or above the picture: none. SDK 0.7.1 page (no tap layer): 0 of 3 (`API-06-ios-page-move-and-missed-tap.log`). Seen
  with simulator drags only, not a real finger; cause not isolated. Android: 5 of 5 drags (three on the picture) were
  followed by a one-tap open (`API-08-android-results.log`).

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-002 (Android), AC-010 (Android system log)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: API-08 `Local Fix`, implementation engineer; API-12 `Unclear`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (focused failure-origin review)
- Notes: the source review's two Low findings go on with this result: CR-001 (`autobyteus-web/docs/remote_access.md:358`
  and `autobyteus-server-ts/docs/modules/application_communication_model.md:19` still say a phone cannot use an
  application's computers) and CR-002 (the comment over `usePictureZoom.ts` and the test name at
  `usePictureZoom.spec.ts:197` describe the old desktop zoom). The Solution Designer added release notes to the ticket
  documents during the round (DEC-007, DEC-008); no behavior changed, and I did not commit those files.
