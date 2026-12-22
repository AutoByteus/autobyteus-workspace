# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; delivery's `Local Fix` (DR-001): the relay fixture wrote a test phone's access token into the evidence, and the secret gate blocked the first push. Round 1: code review pass (CRR-001, IR-001); its result was revised after the user questioned the failing sequence
- Prior round reviewed: round 1 (`API-REV-002`), `code-review-report.md` (CRR-003), `api-e2e-test-review-report.md`, `delivery-revision-record.md` (DR-001)
- Base merged since the prior round: `Yes`, by delivery (`47e03d9139` in `5b4a252a8f`), whose reruns passed (`evidence/delivery/DR-001-rerun.txt`). Round 2 runs only what the fixture reaches: MSP-902-11…14
- Deviations from the investigation's plan, and why: `API-13` added when the Android run showed two switch requests for one tap; `TESTING.md` got two general rules (`ee67fc98ae`, one shortened in this revision); `MSP-902-16` was added and then removed. Round 2 added `API-14` and a `TESTING.md` rule
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902/tickets/in-progress/phone-account-switch-902/evidence/api-e2e/`

## The Double Send That Does Not Block (`FU-902-09`, case `API-13`)

Observed: if the Android app is left while a switch is still unanswered, the WebView can send that one tap a second time
on return (6 of 6 reopened after 15 to 75 s; 0 of 2 after about 5 minutes; 0 of 4 airplane-mode runs). Alone it changes
nothing. In my constructed sequence, where the computer chose another account in between, it restored the phone's
choice and stopped the agent.

Why it does not block: the sequence is not real use. I held the node's stop for 15 s to keep the switch unanswered (a
real switch was never timed), and it needs a second switch on the computer within about a minute. The user questioned it
on 2026-12-22 ("Why would I even do that? Am I fast enough to do that?"). `API-REV-001` failed the round on it; that
was wrong and is withdrawn.

## The Token In The Relay Log (`DR-001`, case `API-14`)

The relay fixture recorded each request line with its query, so the throwaway node's phone access token
(`?access_token=`) went into five relay logs of round 1. Delivery replaced the value with `<redacted>` in the unpushed
commits; commits from `bd20f35053` on have new numbers (`release-deployment-report.md`). Nothing was pushed.

- Fix: the relay records the method and path, never the query (`9d54511d89`).
- Proof: the unchanged fixture leaves the token in MSP-902-11's log and gitleaks blocks it; with the fix MSP-902-11…14
  pass, their logs hold no query and gitleaks finds nothing (`API-14-relay-no-credential.log`).
- Check for next time (`TESTING.md`, `abcd269e88`): run `scripts/check_secrets.sh` on committed evidence before handing
  it on. It was missing here: I handed round 1 on without it.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ca3b71cf80` (product sources as `602a31858a`) | macOS 26.5.2 arm64, Node 22.23.1 | server build and production phone bundle from `602a31858a`; `chrome-headless-shell` 1208 | own temp nodes with stand-in runtime programs; `@example.test` accounts; phone at 390 px, 360 px, tablet |
| ENV-2 | `602a31858a` | same | Google Chrome; desktop page on `nuxt dev` | same kind of node |
| ENV-3 | `602a31858a` | own AVD, Android 15, WebView 124 | app debug APK built from the worktree; phone page from ENV-1 | node on the host behind the relay |
| ENV-4 | `ca3b71cf80` | own iPhone 17 simulator, iOS 26.1, Xcode 26.1.1 | app built by `xcodebuild` | node at the computer's LAN address |
| ENV-5 | `ca3b71cf80` | macOS | demo build (`build:mobile-web --demo`) | phone, iPad portrait and landscape |
| ENV-6 | `beabcfc632`, then with the fix (`9d54511d89`) | macOS 26.5.2 arm64 | server and phone builds of merge `5b4a252a8f`; `chrome-headless-shell` 1208 | clean environment with a temp HOME |

Machine load was high throughout (1-minute 13 to 335, mostly other virtual machines and the Xcode builds).

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…008 | unit, server e2e, specs, typechecks, guards, demo, fresh-start build; phone probe groups other than 902 | Reused `IMP-01`…`IMP-08` | — | `Pass` | implementation handoff | — | Product sources unchanged since those runs; only the 902 case file changed after `IMP-08`. Red checks outside this change: `FU-902-04`, `FU-902-05` and the two that pass on `08e2a74b86` |
| API-02 | AC-001…010 | built phone page, real node | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-902-1…16 --output-dir=<fresh>` | ENV-1 | `Pass` (MSP-902-1…10) | `API-02-phone-probe-run.log`, `-results.json`, `-MSP-902-10-wire.json`, `API-02-MSP-902-*.png` | `MSP-902-10 Pass`; `unknownBrowserErrors: 0`; cleanup `serversLeft: 0` | The run's overall line is `Fail` only because of `MSP-902-16`, removed since (`FU-902-09`) |
| API-03 | AC-004, RS-1 | real TCP connections, cut by a relay | cases MSP-902-11…14 of the same run | ENV-1 | `Pass` | `API-03-MSP-902-*.png`, `-relay.json` | 11: unanswered readings given up after 5001, 5003, 5001 ms; `saidAfterMs 16448`; 14: the note goes when the late switch lands | 11: the browser sent the never-delivered switch once more when the dead connection closed (`sentAgainByBrowser: 1`). Delivery replaced the token values in these relay logs (`DR-001`) |
| API-04 | AC-001, AC-006, RS-5 | relayed node to built page | case MSP-902-15 | ENV-1 | `Pass` | `API-04-MSP-902-15-relayed.png` | sign-in lines only, no email, no Switch | |
| API-05 | AC-005 | failed-turn card, desktop and demo | `turn-failure-desktop-probe.mjs`; `turn-failure-demo-probe.mjs` | ENV-2, ENV-5 | `Pass` | `API-05-*.log` | 6 of 7 unchanged; TF-D-01 passes once the probe waits for the reset line; demo `0 findings, 0 errors` | Probe timing: `FU-902-06`. The temporary wait was removed |
| API-06 | AC-005, REQ-006 | desktop Agent Runtimes page | `agent-runtimes-settings-probe.mjs --skip-server-build` | ENV-2 | `Pass` | `API-06-*.log`, `.json`, `.png` | `Result: Pass`; ARP-08 not applicable on macOS | |
| API-07 | AC-001, AC-005, AC-007, RS-4 | computer window and two phones on one node | temporary `journey.mjs` | ENV-2 | `Pass` | `API-07-journey.log`, `.json`, `.png` | phone switch on the desktop page without reload in 4.6 s; desktop switch on open phones in 1.5 s; "Agents now use codex-second@example.test. Continue to use it." | |
| API-08 | AC-002, AC-004, AC-009, RS-1…3 | real Android app | real taps, system Back and Home, airplane mode | ENV-3 | `Pass` | `API-08-android-*.json`, `.png`, `API-08-*.mjs.txt` | Back with the question open sends nothing; off network: "It isn’t known yet whether…"; `sent: 0` for a tap while offline | Android Back with the menu open: `FU-902-07` |
| API-09 | AC-010 | iOS app, real node | `ApplicationsRealNodeUITests` | ENV-4 | `Pass` | `API-09-ios-applications-real-node.log`, `API-09-*.png` | `Executed 4 tests, with 0 failures` | Node: ticket 781's `native-apps-node.mjs`, a copy with the moved probe path |
| API-10 | AC-010 | release's iOS UI smoke | `ios-simulator-smoke.sh` | ENV-4 | `Pass` | `API-10-ios-simulator-smoke.log` | `Executed 9 tests, with 0 failures`; `executed and passed without skips` | |
| API-11 | AC-001, AC-002, AC-010 | Accounts in the iOS app | temporary XCUITest, removed afterwards | ENV-4 | `Pass` | `API-11-ios-accounts.log`, `API-11-*.png`, `.swift.txt` | `test0SwitchesFromTheMenu` passed | Its leave-the-app step says nothing about the re-send (see above) |
| API-12 | AC-010 | demo menu | temporary demo probe | ENV-5 | `Pass` | `API-12-*.json`, `.png`, `.mjs.txt` | menu text `Text size A A A`; 15px to 18.5px | |
| API-13 | REQ-002, AC-007, RS-6 | Android app; built page over the relay | device step `away-computer-switches`; `MSP-902-16` | ENV-3, ENV-1 | **`Fail`** | `API-13-android-*.json`, `.png`, `API-13-MSP-902-16-*` | `sentByPhoneForOneTap: 2`, `afterReopening` is the phone's account, `running: 0`; `MSP-902-16 Fail: the computer's later choice stands` | **Out of scope**: not a supported scenario, `FU-902-09`; `MSP-902-16` removed |
| API-14 | DR-001; `TESTING.md` evidence rule | the relay fixture's log, real node and built page | `test:e2e:mobile-shell --cases=MSP-902-11` with the unchanged fixture, then `--cases=MSP-902-11,12,13,14` with the fix; `gitleaks dir` on each log | ENV-6 | `Pass` | `API-14-relay-no-credential.log`, `API-14-MSP-902-1[1-4]-relay.json` | before: `gitleaks exit: 1`, `Line: 456`; after: four `Pass`, `lines with access_token or '?': 0`, four `exit 0` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-02, API-07, API-08, API-11 | `Proven` | |
| AC-002 | Yes | API-02, API-08, API-11 | `Proven` | A switch between two real provider accounts stays with the user (`K-5`); this ticket does not change the switch's effect |
| AC-003 | Yes | API-02 (MSP-902-3), API-01 | `Proven` | |
| AC-004 | Yes | API-03, API-08 | `Proven` | The screen claimed nothing while unknown in every run |
| AC-005 | Yes | API-02, API-05, API-06, API-07 | `Proven` | |
| AC-006 | No | API-02, API-04 | `Proven` | |
| AC-007 | Yes | API-07, API-02 (MSP-902-7) | `Proven` | The constructed `API-13` sequence is out of scope (`FU-902-09`) |
| AC-008 | Yes | API-02 (MSP-902-10) | `Proven` | |
| AC-009 | No | API-02 (MSP-902-8), API-08 | `Proven` | |
| AC-010 | No | API-02, API-08, API-09, API-10, API-12 | `Proven` | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | API-02…12 | two real accounts not switched (user only) | with the user |
| Changed-boundary execution directness | 90% | 95% | built page, real node, both apps | — | — |
| Cross-boundary integration realism and mock gap | 80% | 90% | API-07, API-08, API-09, API-11 | stand-in vendor programs | real accounts with the user |
| Environment, configuration, identity, and fixture fidelity | 80% | 90% | own Android emulator, iOS simulator | no physical phone | a physical phone |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 90% | API-03, API-08, API-13 | a real switch's duration not timed; iOS re-send unknown | a physical phone |
| User-surface, browser, and desktop-shell confidence | 80% | 90% | screenshots and state on four surfaces | — | by eye on a phone |
| Durable regression coverage quality and relevance | 90% | 95% | MSP-902-11…15, relay fixture | Android's own closing of connections is only in the device step, not durable | — |

- Overall post-repository confidence: 83%
- Overall final confidence: 92%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: no physical phone; real accounts not used; `FU-902-09`

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: browser, project desktop validation, Android emulator, iOS simulator
- Confidence gap or residual risk it addresses: component specs and in-browser request blocking prove neither a silent line nor what a phone does to a backgrounded app.
- Browser validation needed: yes, the changed surface is the built phone page.

## Desktop Application Validation

- Approach executed: the renderer in Google Chrome against test nodes; no Electron shell file changed.
- Cases proving web-equivalent behavior: API-05, API-06, API-07.
- Effect on any already-running desktop application: `None`.
- Behavior not directly proven: none material. The desktop's own Switch sends the same mutation with no abort signal (read, `composables/settings/useAgentRuntimes.ts`); I did not test whether it can be re-sent.

## Persisted-Data Transition Checks

`N/A`: no persisted data changes.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Note |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/fixtures/network-loss-relay.mjs` | `Added`; `Updated` in round 2 | API-03, API-14 | takes the network away under real connections; records no query |
| `autobyteus-web/tests/e2e/phone/mobile-accounts-902-cases.mjs` | `Updated` | MSP-902-11…15 | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` | — | comments only |

Commits: `a25fcacdf6` (`ca3b71cf80` added `MSP-902-16` and is reverted), `9d54511d89`. `TESTING.md`: `ee67fc98ae`, `API-REV-002`, `abcd269e88`.

- Added or updated paths attached for proportional test-code review: `Yes`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Vendor runtime programs and accounts | stand-in programs, `@example.test` | `K-5`: real accounts only with the user | vendor behavior on a real switch |
| Network loss | TCP relay; device airplane mode | a real loss cannot be scripted otherwise | the relay closes connections cleanly |
| Phones | Android emulator, iOS simulator | none attached | power and radio behavior |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| AVD `api902`, emulator `emulator-5590` | Yes | emulator stopped, AVD deleted | done |
| Simulator `api902 iPhone 17` | Yes | shut down, deleted | done |
| Test nodes (accounts, applications), relays | Yes | quit or stopped | done |
| Temporary XCUITest | Yes | removed, Xcode project regenerated | `git status` clean under `autobyteus-ios` |
| Temporary edits to the desktop probe and card component (A/B with base) | Yes | restored from Git | clean |
| Scratch folder `/tmp/api902.EbXhKk` | Yes | removed after the evidence was committed | done |
| Build outputs (server, phone page, demo, `DemoWeb`, APK) | Yes (ignored by Git) | left in the worktree; `dist/public` is the normal phone page again | — |
| adb server | shared | left running | — |
| The user's running application and `~/.autobyteus` | No | not touched | — |

## Latest Authoritative Result

- Result: **`Pass`** (`API-REV-003`)
- Criteria not proven: `None`. For delivery, only the user can check: a switch between two real accounts, then a message to a stopped agent (`K-5`)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: `FU-902-09` records the double send. No release or push was made. `CRR-002` and `SR-012` were written from `API-REV-001`; `API-REV-002` replaced its failure. `API-REV-003` changes no product code and no score.
