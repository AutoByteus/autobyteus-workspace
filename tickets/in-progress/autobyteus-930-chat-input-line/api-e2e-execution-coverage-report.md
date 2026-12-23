# API/E2E Execution Coverage Report — autobyteus-930

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/implementation_engineer`, IR-002
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-14: this Firefox build draws an overlay scrollbar whatever it is told, so a scrollbar that takes space was proven on Linux in Chromium only. Firefox was measured with its overlay scrollbar kept visible.
  - API-15 did not run: the Windows PC is offline.
  - API-09: VI-11 and VI-13 fail on the base too; scratch copies skipped them so VI-12 and VI-14 could run (`API-09-skip-base-failures.diff`).
  - API-11: the SDK workflow's publishing steps (its publish unit test and `npm publish --dry-run`) were not run. They do not depend on the changed file.
  - API-13: the simulator takes no touch input from the command line, so scrolling there was script-driven. Touch was proven on Android (API-12) and in the real application with emulated touch (API-05).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-930-chat-input-line/tickets/in-progress/autobyteus-930-chat-input-line/evidence/api-e2e/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | source `ec229bdd64` (HEAD `e17c75ffa9` adds documents only) | macOS 25.5.0 arm64 | Node 22.23.1; Playwright Chromium 145, Firefox 146, WebKit 26 | Built panel `dist` of the released SDK 0.6.0 ("released") and of this branch ("branch"); 390×844 and 1280×720; fake chat runtime |
| ENV-2 | same; Lead Radar `c3ba654` (1.4.0) | same | Server and phone bundle built from the worktree; Lead Radar packed with each panel; test-owned node | Paired phone 390×844 touch, desktop web 1280×720; scripted model and search stand-in; made-up Codex key file |
| ENV-3 | same | Android 15 (API 35, arm64) throwaway emulator, Pixel 7 profile | Chrome 124 | Built panel page served on loopback; real `adb` swipe and tap; fake chat runtime |
| ENV-4 | same | iOS 26.1 simulator, iPhone 17 | Safari | Built panel page; fake chat runtime |
| ENV-5 | same | Ubuntu 24.04.5 arm64 throwaway VM, Xvfb | Node 18.19.1, Playwright 1.58.2: Chromium 145, Firefox 146 | Built panel page; 1280×720; fake chat runtime |

The released SDK 0.6.0 differs from this branch's three SDK source folders only in `agent-chat-styles.ts`, and the built frontend `dist` differs only in that file, so "released" is the before and "branch" is what an SDK release would give Lead Radar.

Platforms:

| Platform | State |
| --- | --- |
| macOS, Apple silicon | Run: three desktop engines, Lead Radar on a real node, iOS simulator, Android emulator |
| macOS, Intel | Not checked (same engines and CSS) |
| Windows x64 | Not checked: the PC is offline |
| Linux arm64 | Run: the built panel page in Chromium and Firefox (not the whole application) |
| Linux x64 | Not checked |
| Server Docker | Not checked: the change is in the SDK package an application is built with, not in the server image |
| iPhone, Android phone | Simulator and emulator run; no physical phone |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…UC-004 | SDK package, typechecks | IMP-05, IMP-08, IMP-11 | — | `Pass` | (implementation handoff) | — | Reused: source unchanged since `ec229bdd64` |
| API-02 | AC-001…AC-004 | Built panel, Chromium, WebKit | IMP-06, IMP-07 | — | `Pass` | (implementation handoff) | — | Reused: same |
| API-03 | — | Gates, `others` | IMP-10, IMP-12 | — | `Pass` | (implementation handoff) | — | Reused: same. The one `others` failure (`node-access-boundaries`, `NAS-86`) is from the base |
| API-04 | UC-001…UC-004; AC-001…AC-004 | Released against branch panel, three engines | `node API-04-panel-engines.cjs --tools=… --base=… --head=… --out=…` | ENV-1 | `Pass` | `API-04-panel-engines.log`, `API-04-panel-engines.cjs`, `API-04-panel-page.js`, `API-04-engines.png`, `API-04-scrollbar-macos-chromium.png` | `RESULT PASS`; `chromium: the 15 px scrollbar is not faded`; `the list follows the reply as it arrives (30 steps)` | 245 checks, 0 fail |
| API-05 | UC-001, UC-002, UC-004; AC-001, AC-002, AC-004 | Lead Radar on a real node, paired phone | Search, open chat, reply arriving piece by piece, scroll by touch, tap "Latest", a step at work | ENV-2 | `Pass` | `API-05-journey.log`, `API-05-journey.e2e.test.ts.txt`, `API-05-scripted-model.diff`, `API-05-phone-before-after.png`, `API-05-built-phone-idle.png`, `API-05-built-phone-working.png`, `API-05-built-phone-scrolled.png` | `branch phone-stream {"frames":746,…"framesNotAtEnd":0`; branch `composerBorder":"0px"`, released `"1px"` | 41 different list heights while the reply arrived: it streamed live |
| API-06 | UC-003; AC-003 | Same node and phone, failed turn | A scripted 500; Switch model; model list | ENV-2 | `Pass` | `API-05-journey.log`, `API-06-failed-turn-before-after.png` | `phone-failed-picker` `underCard` 15.1 (released 0.1); `phone-failed-list` `underList` 15.7 (released −0.3) | — |
| API-07 | UC-001, UC-002; AC-001 | Same node, desktop web app | Same conversation at 1280×720 | ENV-2 | `Pass` | `API-05-journey.log`, `API-07-desktop-before-after.png` | `branch desktop-stream … "framesNotAtEnd":0` | — |
| API-08 | UC-001…UC-004 | Lead Radar's page suites, branch panel | `npx vitest run tests/e2e/page/lead-radar.ui.e2e.test.ts tests/e2e/page/lead-radar.phone.e2e.test.ts` | ENV-2 | `Pass` | `API-08-lead-radar-page-suites.log` | `Tests  10 passed (10)` | — |
| API-09 | UC-001 | `app-pages` voice probe in a real application page | `pnpm -C autobyteus-web test:e2e:application-voice-input` | ENV-2 | `Pass` | `API-09-voice-input-probe.log`, `API-09-VI-11-released-panel.png`, `API-09-skip-base-failures.diff` | `Pass VI-01` … `VI-10`, `VI-12`, `VI-14`, `VI-15` | VI-11 and VI-13 fail on the base as well and are not this change: FU-002, FU-003 |
| API-10 | UC-001 | `phone` case that mounts the panel | `pnpm -C autobyteus-web test:e2e:mobile-shell -- --cases=MSP-39-1` | ENV-2 | `Pass` | `API-10-phone-MSP-39-1.log` | `MSP-39-1 Pass` | — |
| API-11 | — | Fresh-start build of the SDK packages | Fresh clone; `pnpm install --frozen-lockfile`; build and test the four packages; `application-sdk:verify`; packed-package check | ENV-1 | `Pass` | `API-11-fresh-start.log` | `DONE`; `fade rules: 1`; `border-top left on composer or workbar: 0` | Contracts 17/17, frontend 78/78, backend 3 files, devkit 126/126, release script 13/13; the packed-package check passed (by its script it installs with npm, this repository's pnpm, pnpm 11 and the latest) |
| API-12 | UC-001, UC-002, UC-004; AC-001, AC-002, AC-004 | Android Chrome, real touch | `node API-12-android-chrome.cjs <worktree> emulator-5580 <port> <out>` | ENV-3 | `Pass` | `API-12-android.log`, `API-12-android-chrome.cjs`, `API-12-phone-build.cjs`, `API-12-serve.cjs`, `API-12-android.png` | `RESULT PASS`; `no line above the input (released has one) ["0.761905px","0px"]`; `after a flick up, Latest shows and takes the tap` | The released border reads 0.76 px because of the screen density. The streamed reply follows as with the released panel |
| API-13 | UC-001, UC-002, UC-004; AC-001, AC-002 | iOS Safari | `xcrun simctl openurl` for idle, scrolled, working, working-scrolled and streaming, on both panels | ENV-4 | `Pass` | `API-13-ios.log`, `API-13-ios.png` | branch `composerBorder":"0px"`, released `"1px"`; branch stream `worstDistance":0` | Scrolling script-driven |
| API-14 | UC-001, UC-004; AC-001, AC-002, AC-004 | Linux: the browser's own scrollbar | `xvfb-run -a node API-14-linux-bars.cjs <pages> <out>` | ENV-5 | `Pass` | `API-14-linux.log`, `API-14-linux-bars.cjs`, `API-14-linux.png` | `RESULT PASS`; `the strip's pixels are the same with and without the fade (24 rows)`; both `control:` lines | Chromium: 15 px scrollbar. Firefox: overlay scrollbar. The controls show the check catches a washed scrollbar |
| API-15 | UC-001; AC-002 | Windows 11, Edge | — | — | `Not Tested` | — | — | The Windows PC is offline: SSH timed out twice and Tailscale lists it as offline |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (no line, phone and desktop, idle and working) | `Yes` | API-04, API-05, API-07, API-12, API-13, API-14 (idle only) | `Proven` | — |
| AC-002 (fade in the panel's colour; end sharp; scrollbar never faded) | `Yes` | API-04, API-05, API-12, API-13, API-14 | `Proven` | — |
| AC-003 (failed card and model list stand above the fade) | `Yes` | API-04, API-06 | `Proven` | — |
| AC-004 ("Latest" sharp, goes to the newest message) | `Yes` | API-04, API-05, API-12, API-14 | `Proven` | — |
| AC-005 (Ryan sees phone-size pictures before the merge) | `Yes` | API-05 produces the pictures | `Only The User Can Check` | It is showing Ryan the pictures: delivery's step. Ready: `API-05-built-phone-idle.png` and `API-05-built-phone-working.png` (real application on a real node, 390×844 at 2×), `API-05-phone-before-after.png` |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 100% | API-02, API-04…API-07, API-12…API-14 | None for AC-001…AC-004; AC-005 is Ryan's | — |
| Changed-boundary execution directness | 90% | 100% | The changed style rules ran in real engines; computed styles, geometry and pixels measured (API-04, API-05, API-14) | None | — |
| Cross-boundary integration realism and mock gap | 50% | 95% | A real node, the real application and a paired phone (API-05…API-10) | The model is scripted: a real model's timing differs | A live provider run, which would not exercise anything else in this change |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | Lead Radar's own page styles; iOS, Android, Linux (API-05, API-12…API-14) | Windows and a physical phone not run; the same engines ran elsewhere | API-15 when the PC is on |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | Live failed turn and model list; empty, loading and error states; earlier messages prepended; a contrast theme (API-04, API-06) | A contrast theme was emulated, not a Windows one | API-15 |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | Chromium, Firefox, WebKit, Safari (simulator), Chrome (emulator); web app (API-04, API-07, API-12…API-14) | The packaged Electron app was not opened; it draws the same page with Chromium and no shell code changed | A packaged-app run |
| Durable regression coverage quality and relevance | 90% | 90% | SDK tests (API-01), Lead Radar page suites, voice probe, `MSP-39-1` (API-08…API-10) | Nothing durable guards the look, by design: a later style change could bring a line back unnoticed | A pixel test, which the design rules out as brittle for a 16 px fade |

- Overall post-repository confidence: 74%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories (520/7 and 670/7)
- Every critical acceptance criterion directly proven, apart from parts only the user can check: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Windows not run; no physical phone; the look has no durable guard

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser` (journeys against a real test node, simulator, emulator, Linux VM)
- Confidence gap or residual risk it addresses, and the expected gain: the repository evidence was a fake DOM and a static render page. It could not show the panel inside a real application, a reply streaming while the list follows, phone engines or another platform's scrollbar.
- Browser validation needed, and why or why not: needed: the change is only visible when a browser lays it out.
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation

- Approach executed: the web app and the phone bundle against a test node; no Electron build, as planned.
- Cases proving web-equivalent behavior: API-04…API-07, API-09, API-12…API-14. Shell-specific behavior: none (no shell code changed).
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the panel inside the packaged app; negligible (same page, same engine).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Seen Outside This Change

- The message box shows a scrollbar while it is empty wherever scrollbars take space (Linux, and macOS set to show them; Windows by default, not tried). It is the same with the released panel. Recorded as FU-004, not urgent; on Android it shows as a thin line.
- The voice probe's VI-11 and VI-13 fail on the base: FU-002 and FU-003, both urgent, sent to the Solution Designer during the round.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Language model | Lead Radar's scripted local model, given a piece-by-piece reply | No provider key is needed to prove a look; deterministic | Real timing differs |
| Web search and provider key | Lead Radar's search stand-in; made-up Codex key file | Same | None for this change |
| Chat runtime in the panel pages (API-04, API-12…API-14) | Scripted client around the built panel | Those devices have no node | The node path is proven by API-05…API-07 |
| Physical phones | Android emulator, iOS simulator | None attached | Feel of momentum scrolling on glass |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Scratch folder `/private/tmp/ab930.ZIvB8E` (Lead Radar clones, fresh clone, Lima, Android AVD, probe scripts; 6.1 GB) | `Yes` | Deleted | Gone |
| Android emulator | `Yes` | Stopped; its AVD went with the scratch folder | No process left |
| iOS simulator `ab930-iphone` | `Yes` | Shut down and deleted | Not listed |
| Linux VM `ab930` | `Yes` | `limactl delete --force` | Deleted |
| Test nodes, web servers, browsers started by the harnesses; the page server | `Yes` | Stopped | No process left |
| Frontend SDK `dist` swapped for the released one during one voice-probe run | `Yes` | Restored and checked | Restored |
| Build outputs in the worktree (SDK `dist` folders, server `dist`, web `dist/public`) | `Yes` | Left in place; not committed | Untracked |
| The user's running AutoByteus and data | `No` | Not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-005 (Ryan is shown the pictures; delivery's step)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): —
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: no SDK or application release without Ryan's word. Follow-ups: FU-001 and FU-004 go with the ticket's result; FU-002 and FU-003 are already sent.
