# API/E2E Execution Coverage Report: autobyteus-996

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, API-REV-001
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer`, CRR-001 Pass (source review of `aae0b37b50..08f12bb57a`)
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` (`1b88350f44`, autobyteus-998) is ahead and not merged; the only file both sides change is `GLOSSARY.md`.
- Deviations from the investigation's plan, and why: listed under Execution Notes in the investigation (a temporary scripted-CLI branch so a turn draws a real tool card; API-14 also from full screen, its first attempt invalid; API-16 both triggers; API-13 before API-12)
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers/tickets/in-progress/autobyteus-996-phone-agent-computers/evidence/`

## Routing Classification

- Task size: Medium
- Architectural risk: High
- Input route: Reviewed
- Successful-output route: Code Review
- Proportional test-code review decision: Required

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `44337673cf` (product code identical to `08f12bb57a`) | macOS 26 arm64 | Node 22.23.1, pnpm 10.28.2, headless Google Chrome | project suites and probes, `env -i` |
| ENV-2 | same | same | own test engine VM (Computer Engine from `autobyteus-extensions`), image `autobyteus/chrome-vnc@sha256:665ba198…` | real computers; the host's Docker is not used |
| ENV-3 | same | same, plus own headless emulator (pixel_7, android-35, `emulator-5580`) | debug APK of this tree; journey node: built server, phone bundle (`build:mobile-web`), Computer Desk and SDK of this tree, on ENV-2 | no node desktop; Phone Access on; paired by the node's pairing link; agent turns scripted (they call the real computer tools); idle limit unchanged (30 min); runs A and B |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-005, UC-007; AC-005, AC-006 | server | IMP-01, IMP-02, IMP-03 | — | Pass | — | — | Reused: the code they exercise is unchanged since `aec0f19ceb` |
| API-02 | AC-001..004, AC-007, AC-008 | web, SDK, typechecks, repository checks, builds | IMP-04..IMP-08 | — | Pass | — | — | Reused, same reason (IMP-06 ran on `08f12bb57a`) |
| API-03 | AC-001..004, AC-007, AC-008 | phone probe, its mutation, application viewer probe | IMP-09, IMP-10, IMP-11 | — | Pass | — | — | Reused |
| API-04 | AC-008 | `others`, demo build, demo probes | IMP-12, IMP-13, IMP-14 | — | Pass | — | — | Reused. The two red checks are base failures already recorded (FU-003, FU-004) |
| API-05 | REQ-001, REQ-007; AC-005 | a real computer's screen to a phone credential | `computer-desktop-live.e2e.test.ts -t "DSK-04"` | ENV-2 | Pass | `API-05-dsk04.log` | `Tests  1 passed \| 6 skipped (7)` | changed by the ticket, had never run |
| API-06 | AC-003 (desktop), AC-008 | Computers panel and card in a browser with a real screen | `computers-panel-probe.mjs --image=…` | ENV-2 | Pass | `API-06-computers-panel.log`, `API-06-CP-02-open.png` | `result: Pass; failures: 0`; `label=Open name=Open computer`; `zh card=打开 \| 打开电脑` | changed by the ticket, had never run |
| API-07 | build inputs changed (frontend SDK) | fresh clone | the `verify` job of `release-application-sdk.yml`, in order | ENV-1 | Pass | `API-07-fresh-start.log` | every `STEP …: exit 0`; 0 tracked files changed | |
| API-08 | shared scripted CLI changed | fixture routing | `agy-failure-cli-routing.test.ts` | ENV-1 | Pass | `API-08-agy-routing.log` | `Tests  19 passed (19)` | |
| API-09 | UC-002; restore rule of the design | phone bundle in a browser, real router | MSP-996-1..5 and new MSP-996-7; then MSP-996-7 against a mutated `useMobileNavigation.ts` | ENV-1 | Pass | `API-09-probe-cases.log`, `API-09-mutation.log`, `API-09-MSP-996-7-reopened.png` | six `Pass`; mutation: `MSP-996-7 Fail: locator.waitFor: Timeout` | new durable case |
| API-10 | UC-002, UC-003; AC-001, AC-002, AC-003 | Android app, real kept computer "Shop" | the agent creates it; card **Open**; View only; Control; tap the field, type with the keyboard up, tap Sign in; ← | ENV-3 | Pass | `API-10-android-card-sign-in.log`, `API-10-card.png`, `API-10-viewer-control-signed-in.png` | `the sign-in page on the computer received the press {… "signedIn":"signer996"`; `after ←` with `"streams":[]` | finger-sized tap: the button is 48×27 dp; taps 12 and 18 dp above and below and 28 dp to the side still open the viewer; 60 dp to the side (the card body) shows nothing on the phone, as before this ticket |
| API-11 | UC-001, UC-002; AC-001 | Android app, real computers | ⋮ → Computers; row; Control; Full screen; Android Back three times | ENV-3 | Pass | `API-11-android-list-back.log`, `API-11-list-full-screen-back.png` | list: A's two temporary computers and `Shop`, not run B's, no node desktop; Back leaves full screen, then the viewer (`"streams":[]`), then the list | |
| API-12 | UC-004, UC-003; AC-004, AC-003 | Android app, real kept computer stopped by the idle rule | card **Open** → list; **Start**; row; reload the sign-in page on the computer; ← ← | ENV-3 | Pass | `API-12-android-start-still-signed-in.log`, `API-12-stopped-from-card.png`, `API-12-still-signed-in.png` | `Shop Stopped Start`; `Starting…` then `Shop Running`; `state K {"signedIn":"signer996"}`; `after ←` with `"streams":[]` | the sign-in was made in API-10, before the stop |
| API-13 | UC-004; AC-004 | Android app, four real computers | run B's agent creates four; **Start** on the stopped Shop | ENV-3 | Pass | `API-13-android-four-running.log`, `API-13-four-running-note.png` | `4 computers are running, the most at a time. Stop one first.`; Shop stays `stopped` | the desktop's words, as approved. The phone itself cannot stop a computer |
| API-14 | UC-002; design restore rule | Android process death | viewer shown; HOME; `am kill`; tap the icon; ← ←. Again from full screen: Show controls; ← ← | ENV-3 | Pass | `API-14-android-restore.log`, `API-14-restored-viewer.png`, `API-14-restored-full-screen.png`, `API-14-android-back-on-restored.png` | `reopened` with `"back":"none"` and one view stream; `after ←` list with `"streams":[]`, then `run` | Android's own Back on a restored page (no history) leaves for the node list: the app shell's behavior, not changed by this ticket (no file under `autobyteus-android` changed). Observation only |
| API-15 | UC-003; R-002 | Android app, real idle removal | a temporary computer never used after its creation at 08:09, removed by the idle rule at 08:40; its card **Open** at 08:42 | ENV-3 | Pass | `API-15-android-removed-from-card.log`, `API-15-removed-computer.png` | `"status":"This computer was removed","connect":false`; `"streams":[]` | a second temporary computer was removed too, although the phone had only watched it until 18 minutes before: watching is not use |
| API-16 | UC-005; AC-006 | Android app, real stream | viewer on a real computer; owner turns Phone Access off; back to the list; on again. Then the owner removes the phone while it views | ENV-3 | Pass | `API-16-android-access-ends.log`, `API-16-access-off-viewer.png`, `API-16-access-off-list.png`, `API-16-phone-removed.png` | `closedAt` about 30 ms after `asked`, twice; `This viewer is not allowed on this node`; `refused PHONE_ACCESS_DISABLED /rest/computers` | on again, the list and viewer work without pairing again |
| API-17 | UC-006; AC-007 | Android app, Computer Desk page, real application computer | the application's agent creates a computer; page Show; Maximize into the phone's viewer; the agent destroys it; ← | ENV-3 | Pass | `API-17-android-application-removed.log`, `API-17-viewer.png`, `API-17-viewer-after-removal.png`, `API-17-page-removed.png` | host viewer `The computer disconnected`; page `"says":"This computer was removed","tryAgain":false` | the application's computer is not in run A's Computers list |

## Acceptance-Criteria Proof

`API-10-17-node-stream-record.log` adds, for all the Android journeys: 24 desktop streams opened, 0 left open.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-11, API-10; API-02/03 | Proven | — |
| AC-002 | Yes | API-10; API-11 (a temporary computer); API-03 | Proven | — |
| AC-003 | Yes | API-10, API-12, API-15 (phone); API-06 (desktop) | Proven | — |
| AC-004 | Yes | API-12, API-13 | Proven | — |
| AC-005 | Yes | API-01 (IMP-01..03), API-05 | Proven | — |
| AC-006 | Yes | API-16; API-01 | Proven | — |
| AC-007 | Yes | API-17; API-02/03 (IMP-05, IMP-09, IMP-10) | Proven | — |
| AC-008 | Yes | API-02, API-03, API-04, API-06; API-17 | Proven | — |

On a physical phone and on an iPhone (the app or Safari): `Only The User Can Check`. Tried: the Android app on an emulator, headless Chrome at a phone's size, and the iOS demo probes (IMP-14, on the demo node). No device of the user's is here; the change is web code both apps show, with no native code. Left for him: safe areas, a real finger on the glass, and the keyboard over a computer on his phone.

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 98% | API-10..API-17, API-05, API-06 | the user-only device checks | his beta |
| Changed-boundary execution directness | 85% | 97% | API-05, API-10..API-13, API-16, API-17 | none material | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | ENV-3 journeys on real computers | agent turns are scripted (the real tools run); the phone reaches the node through a loopback forwarder, not a Wi-Fi or VPN path, which this ticket does not change | a model-driven turn |
| Environment, configuration, identity, and fixture fidelity | 75% | 96% | real built node, real pairing and phone credential, debug APK, engine VM | an emulator, not a phone | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 96% | API-12..API-16, API-14, API-01, API-02 | a Start that fails after the node accepted it shows nothing (FU-002, as the desktop tab today) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-10..API-17, API-03, API-06 | WKWebView (iPhone) not run | a device |
| Durable regression coverage quality and relevance | 95% | 95% | API-09 and the implementation's specs, E2E and probe cases | the journeys on Android with real computers stay temporary: the repository has no harness that pairs an emulator with a node holding real computers | — |

- Overall post-repository confidence: 81%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no physical phone or iPhone; scripted agent turns

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Other` (Android emulator against a real node with real computers)
- Confidence gap or residual risk it addresses, and the expected gain: after the repository checks, every phone journey ran on stand-in computers and no Android Back, restore, soft keyboard or finger tap had been seen. AC-002 and AC-004 are the request itself and need a real computer.
- Browser validation needed, and why or why not: the phone page is web code, shown in the Android app's WebView; the Android run covers both. A browser run alone would miss Back, restore and the soft keyboard.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-computers-996-cases.mjs` (case MSP-996-7) | Added | API-09 | — |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (comment naming the case) | Updated | API-09 | — |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model-driven agent turns | scripted CLI that calls the real computer tools and streams their tool step | the change is in the phone and the node's permissions, not in what a model says | none for the changed boundary |
| Physical phone | headless Android emulator | none available | safe areas and a real finger on glass; iPhone not run |
| Website with a sign-in | a local page inside the computer that sets a persistent cookie | no real account may be used | none for the changed boundary |

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test engine VM (`/private/tmp/a996-api/engine`, `/tmp/a996s`) and its computers | Yes | SIGTERM to the engine host, started with `--remove` | exited; both folders gone |
| Journey node; temporary vitest file and scripted-CLI copy under `autobyteus-server-ts/tests/` | Yes | control route `/quit` | exited; files gone |
| Emulator and its AVD | Yes | `emu kill`; AVD folder deleted with the scratch folder | done |
| Scratch `/private/tmp/a996-api` (harness, logs, pairing files, fresh clone) | Yes | deleted by name after the harness and evidence were copied | done |
| Outputs that did not exist before: the four SDK `dist/` folders, `autobyteus-android/{.gradle,.kotlin,app/build}` | Yes | deleted by name | done; ignored outputs now match the list taken at the start |
| `dist/` of server, web, Computer Desk and `autobyteus-ts` | No (present before; rebuilt) | left | — |
| The user's running AutoByteus, its data, the host's Docker | No | not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): none unproven; only the user can check a physical phone and an iPhone
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer`, for the proportional test-code review of MSP-996-7
- Notes: no product defect found. Observations for the next roles: CR-001 (Low, an outdated comment) is still open; FU-005 added (Android's Back on a restored page); `origin/personal` is 10 commits ahead (autobyteus-998) and the only file both sides change is `GLOSSARY.md`.
