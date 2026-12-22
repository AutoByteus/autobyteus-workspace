# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `tickets/in-progress/phone-account-switch-902/requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: UI spec `autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md` (design repo, `e4da8253`); `ui-direction.md`; `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass, 10.0; CR-001 Low)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 1
- Trigger: code review pass handed over by `/code_reviewer` (CRR-001, IR-001)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The paired phone lists the node's provider accounts and switches them (REQ-001…REQ-008, AC-001…AC-010). The rule the
whole change rests on (REQ-004, design settle rule, `composables/mobile/useMobileAccounts.ts`): the phone says nothing
about a switch until a reading of the node says it. Readings run every 3 s with a 5 s limit that must really end the
request; the switch itself has no time limit; a lost answer is settled by a reading that shows no account change in
progress. The failed-turn card (phone and desktop) stops naming another account before a switch and says "Agents now use
{email}. Continue to use it." after one. The run list gets one menu (Applications, Accounts, Text size; demo: Text size).

Accepted design risks, not failures: K-1 (a request counted as lost may still reach the node after the settling
reading), K-2 (up to about 16 s to "Can't reach" on a dead connection), K-4 (reload on Accounts goes to the run list),
K-5 (two real accounts only together with the user).

`SR-011` (2026-12-22, during this round): no release with this ticket (`DEC-004`). Intended behavior, design and UI are
unchanged, so the cases below stand; the release's iOS smoke (API-10) is still run because the next release carries the
change. The Solution Designer's three edited documents are left as they are.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-008.
- Real-use scenarios added from investigating the implemented behavior:

| ID | Real trigger | UC |
| --- | --- | --- |
| RS-1 | The phone's network goes away (Wi-Fi off, out of range) while a switch is in flight, before the node got it or after it acted; the connection stays open and silent, or is reset. | UC-005 |
| RS-2 | The user taps Switch and leaves the app (Home), then comes back. | UC-005, UC-008 |
| RS-3 | Android system Back with the switch question open, and from the Accounts screen. | UC-002 |
| RS-4 | The computer's window is open (Agent Runtimes page, or a chat with a limit card) while the phone switches, and the other way round. | UC-004, UC-008 |
| RS-5 | The paired node is a relayed node: its runtimes sign in on the relay. | UC-001, UC-006 |
| RS-6 | The user taps Switch and leaves the app while the node is still stopping an agent; he chooses another account on the computer and starts work there; later he opens the phone app. Found on the device: the WebView may send the phone's old switch again. Not a supported scenario (API-REV-002, `FU-902-09`). | UC-002, UC-008 |

- Scenarios that fit no listed use case: `None`.
- Scenarios not tested as contrived: one person tapping Switch on two devices in the same instant. The node's refusal of a
  second change while one runs is a real state and is covered by MSP-902-3 (runtime busy).
- Scenarios the designer rejected: a limit card or notification proposing another account; changing a peer node's account.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-006, UC-007 (accounts on the phone) | New | REQ-001, AC-001, AC-006 | Prove on the built phone page against a real node |
| UC-002, UC-005 (switch and its outcomes) | New | REQ-002…004, AC-002…004 | Same, including real network loss |
| UC-003 (chat goes on with the account) | Passing through | #498 REQ-006 | Next turn of a run uses the selected account |
| UC-004 (limit card to accounts to Continue) | Changed | REQ-005, AC-005 | Prove phone and desktop cards |
| UC-008 (reopen shows current) | New | REQ-006, AC-007 | Prove with the computer's window too |
| One menu on the run list | Changed | REQ-008, AC-010 | Applications and Text size reached through the menu, demo too |
| `AgentRuntime.accountChangeInProgress` (GraphQL) | New | design DD | Real node over HTTP |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | status service publishes "account change in progress" | unit + server e2e | — | none |
| API / transport / contract | Yes | one new GraphQL field; `key` resolved on request | schema and HTTP e2e | — | phone page against a real node |
| Frontend component / state | Yes | Accounts screen, menu, settle rule, failed-turn card | component and composable specs (mocked reads, fake time) | Real fetch abort, real connections | built page in a browser |
| Browser integration / user journey | Yes | phone page | MSP-902-1…10 | Network loss is only simulated inside the browser (`route.abort`, immediate) | TCP relay with real connections |
| Authentication / session / permissions | No | uses the phone's existing session | MSP-902-10 | — | — |
| Desktop renderer / web-equivalent UI | Yes | failed-turn card sentence; Agent Runtimes page name/look helpers extracted | specs; desktop probes not run by implementation | The card and the page on screen | existing desktop probes; window + phone journey |
| Desktop shell / Electron-specific integration | No | none | — | — | — |
| Process / lifecycle | Yes | app backgrounded during a switch | composable spec (page visibility, fake) | Real Android WebView suspend and resume | own Android emulator |
| Persisted-data transition | No | none | — | — | — |
| Worker / queue / distributed coordination | No | relayed node only read | component spec with mock rows | The real relayed node's reading on the built page | built page against a relayed node |
| External integration | No | stand-in vendor programs only | — | real vendor accounts (K-5) | with the user only |
| Native wrappers | Yes (iOS test), passing through (Android) | iOS UI test now goes through the menu; demo menu changed | parse check only | UI test never run | iOS simulator; release smoke |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902`, branch `codex/phone-account-switch-902`, HEAD `602a31858a`, base `e19bc82c07`.
- Project type and runtime stack: pnpm monorepo; Node server (Fastify/GraphQL); Nuxt web with a phone build; Electron desktop; iOS and Android WebView wrappers.
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md`.
- Conflicting, missing, or unclear project instructions: `TESTING.md` does not say that the Applications phone cases need `pnpm -C autobyteus-application-frontend-sdk build` (noted by implementation).
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`. Fresh-start build: implementation IMP-07 ran it at `c82531e2f3`; nothing outside `tickets/` changed since, so it is reused.
- Required environment variables or secrets available: `N/A` — no provider key, vendor account or secret is used.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, phone proof, probe rules | Phone behavior on the production phone bundle; `test:e2e:mobile-shell --cases= --output-dir=<fresh>`; each probe owns its stack; rule 9 (find the cause), rule 10 (switch there and back) |
| `TEST-CATALOG.md` | group pick | cross-cutting kinds 3 and 5 apply |
| `AGENTS.md` | real keys | only through the test vault; none needed here |
| probe headers (`mobile-shell-probe.mjs`, `mobile-accounts-902-cases.mjs`, `turn-failure-*-probe.mjs`, `agent-runtimes-settings-probe.mjs`) | stacks | own temp roots, own ports, own browsers |
| `autobyteus-ios/scripts/ios-simulator-smoke.sh` | the release job's iOS gate | runs every UI test except `DemoIPadUITests`, `NativeMediaPlayerUITests` and `*RealNodeUITests`; fails on any skip |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | repo root | `pnpm -C autobyteus-server-ts build` | from HEAD | `dist/app.js` | — |
| Phone bundle | repo root | `pnpm -C autobyteus-web build:mobile-web` | from HEAD | `dist/public/index.html` | — |
| Test nodes with stand-in runtime programs | temp roots | probe `serverAt` / temporary node script | own HOME, data root, port; launch-owner test credential | `/rest/health` | SIGTERM by own pid, remove own root |
| Android emulator | `~/Library/Android/sdk` | own AVD `api902`, `android-35;google_apis;arm64-v8a`, headless | own serial only | `sys.boot_completed` | kill own emulator, delete own AVD |
| iOS simulator | `autobyteus-ios` | `scripts/prepare-demo-web.sh --build`, `scripts/generate-project.sh`, `xcodebuild test` | own simulator device where possible | `simctl bootstatus` | shut down and delete own device |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Provider accounts | stand-in programs `agent-runtimes-fake-cli.mjs`; accounts added through the node's sign-in terminal | `@example.test` / `@example.invalid` only | temp roots removed |
| Applications for the iOS UI test | `tickets/done/autobyteus-781-…/evidence/api-e2e/native-apps-node.mjs` | public signed app list, made-up secrets | temp root removed |

## Independent Group Pick

Made from the diff and `TEST-CATALOG.md`. Note for the reader: I had already read the handoff's Test Impact Plan when I
wrote this pick, so it is a check of that plan, not a blind second pick.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `phone` | Accounts screen, menu, navigation, settle rule, phone probe | 3 (two header controls replaced) |
| `runtime-management` | agent-runtimes status and GraphQL type; desktop account lines | 5 |
| `conversation-view` | failed-turn card | 3 (sentence replaced) |
| `agent-runs` | `services/runContinuation`; desktop failed-turn probes live here | — |
| `web-shell` | localization keys; demo's operation lists | 3 |
| `ios-app` | UI test changed; the demo's run list, which the release's UI smoke drives, changed | 3 |
| `android-app` | no code or device test changed; the app shows the changed page | — |
| `build-release` | generated GraphQL, demo operation list | — |
| `others` | every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `phone` | Both | reuse IMP-03; run MSP-902 module with new cases |
| `runtime-management` | Both | reuse IMP-01/02/03; run the settings probe implementation did not run |
| `conversation-view` | Both | reuse IMP-03; see the card on screen |
| `agent-runs` | Both | run the desktop and demo failed-turn probes |
| `web-shell` | Both | reuse IMP-03 |
| `build-release` | Both | reuse IMP-05/07 |
| `ios-app` | Both | run the changed UI test and the release's simulator smoke |
| `android-app` | API/E2E only | no catalog test drives these screens (no label hits in `androidTest`), so no repository run; the real app on an own emulator instead |
| `others` | Both | reuse IMP-06 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-accounts-902-cases.mjs` (MSP-902-1…10) | built page against a real node | AC-001…010 | Still Valid; extend | read in full | add real-network cases |
| `composables/mobile/__tests__/useMobileAccounts.spec.ts` and the other web specs | settle rule with fake time, components | AC-001…007 | Still Valid | IMP-03 | reuse |
| `tests/e2e/agent-runs/turn-failure-desktop-probe.mjs`, `turn-failure-demo-probe.mjs` | failed-turn card | AC-005 | Still Valid | guidance read at line 238 / 56 | run |
| `tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs` + `account-failure-cases.mjs` | desktop accounts page and card across switches | AC-005, REQ-006 | Still Valid (check by running) | changed component | run |
| `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` | Applications in the iOS app, now through the menu | AC-010 | Updated by the ticket; never run | diff | run |
| `autobyteus-ios` UI smoke (`DemoUITests`, `AutoByteusMobileUITests`) | release gate | AC-010 | Still Valid (check by running) | no label hits | run the smoke script |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…008 | unit, server e2e, specs, typechecks, guards, demo and fresh-start build | Reused | IMP-01…IMP-07 | product sources unchanged since `91e736eb7c`; nothing outside `tickets/` since `c82531e2f3` |
| API-02 | AC-001…010 | built phone page, real node | Existing Test + Durable | `test:e2e:mobile-shell --cases=MSP-902-…` on fresh server and phone builds, including the new cases | the core boundary, run by me, not only reused |
| API-03 | AC-004, RS-1 | real TCP connections between the built page and the node | Durable (new MSP-902 cases) | a relay that resets or silences the connections before and after the node acted; check the screen, the node and that an unanswered reading is closed after 5 s | `route.abort` fails at once and proves neither a silent line nor the abort |
| API-04 | AC-001, AC-006, RS-5 | relayed node to built page | Durable (new MSP-902 case) | a second node with relay settings; read the lines | mock rows only so far |
| API-05 | AC-005 | desktop failed-turn card | Existing Test | `turn-failure-desktop-probe.mjs`, `turn-failure-demo-probe.mjs` | card changed, probes not run |
| API-06 | AC-005, REQ-006 | desktop Agent Runtimes page | Existing Test | `agent-runtimes-settings-probe.mjs` | component helpers extracted, probe not run |
| API-07 | AC-001, AC-005, AC-007, RS-4 | computer's window and phone on one node | Temporary Probe | web desktop page + built phone page; switch on each, reopen; desktop limit card after a phone switch | a second frontend server is too slow for the phone probe; each side's reading is covered durably |
| API-08 | AC-002, AC-004, AC-009, RS-1…3 | real Android app, own emulator | Temporary Probe (device) | pair, menu, Accounts, switch, Back, Home during a switch, network off and on during a switch | the user's phone platform; no device test harness for web screens |
| API-09 | AC-010 | iOS app, real node | Existing Test | `ApplicationsRealNodeUITests` on a simulator | changed by this ticket |
| API-10 | AC-010 | release's iOS UI smoke | Existing Test | `ios-simulator-smoke.sh` | the demo's menu changed; a skip or failure would stop the release |
| API-11 | AC-002, AC-010 | Accounts in the iOS app (WKWebView) | Temporary Probe | a temporary XCUITest: menu, Accounts, switch | a line of proof for iOS |
| API-13 | AC-007, REQ-002, RS-6 | real Android app, own emulator; built phone page over real connections | Temporary Probe (device) + Durable (MSP-902-16) | switch on the phone, leave the app, switch on the computer, start an agent, reopen; the same with the relay closing the phone's dead connection | a switch the user did not ask for would override his later choice and stop an agent |
| API-12 | AC-010 | demo menu in the demo build | Temporary Probe | open the built demo, open the menu | only Text size; specs cover it with mocks only |
| API-14 | DR-001; `TESTING.md` evidence rule | the relay fixture's log | Durable fixture fix + temporary scan | round 2: MSP-902-11 with the unchanged fixture, then 11…14 with the fix; `gitleaks dir` on the logs | the secret gate blocked delivery: the log held a test phone's access token |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03 | `autobyteus-web/tests/e2e/phone/mobile-accounts-902-cases.mjs` | the only proof that a silent line ends the request and that the screen ends with the node's truth |
| API-04 | same file | relayed lines on the built page from a real relayed node |
| API-13 | same file (MSP-902-16) | a later choice made on the computer must survive the phone's connection ending |

## Durable Coverage To Update

| Case ID | Test Path | Change |
| --- | --- | --- |
| API-14 | `autobyteus-web/tests/e2e/fixtures/network-loss-relay.mjs` | round 2 (`DR-001`): record the method and path, never the query |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron over the Nuxt renderer.
- Testing guideline used: `TESTING.md`.
- Web-equivalent behavior: the failed-turn card and the Agent Runtimes page.
- Shell-specific or lifecycle behavior: none changed (no file under `electron/`, preload or IPC).
- Chosen approach: the renderer in a browser against a test node; this is the boundary that changed.
- Server/frontend setup: each desktop probe's own; API-07 starts its own node and `pnpm dev`.
- Running application: never touched; own ports, roots and browsers.

## Live Environment And Fixture Plan

- Startup order: builds, then node(s), then browser, emulator or simulator, one heavy job at a time.
- Environment choices: test nodes get a test launch-owner credential; emulator reaches the node at `10.0.2.2`; the iOS
  simulator reaches it at this computer's LAN address, as the UI test requires.
- Fixtures: stand-in runtime programs; `@example.test` accounts.
- Evidence: screenshots, the relay's connection log, node readings, wire records, `.xcresult` excerpts.
- Cleanup: own processes by pid, own temp roots by exact name, own AVD and own simulator device.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A switch between two real provider accounts, then a message to a stopped agent | K-5: real accounts only with the user | the vendor program's own behavior on a real account; #498 proved the node's switch with real accounts on all four runtimes, and this ticket does not change the switch's effect | Yes | delivery takes it to the user |
| A switch re-sent by the iOS app | the simulator keeps a backgrounded app's connections | unknown whether an iPhone re-sends it | Yes | recorded in the report; check on an iPhone with the fix |
| A physical phone | none is attached to this run | device-specific network and power behavior | Yes | emulator and simulator used instead |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: machine load at the start was high (1-minute 24.6 to 29.7, mostly two other virtual machines); runs go ahead one heavy job at a time.
