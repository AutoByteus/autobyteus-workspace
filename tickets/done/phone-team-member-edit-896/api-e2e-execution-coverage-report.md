# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, `/implementation_engineer` handoff of IR-001
- Prior round reviewed: none
- Base merged since the prior round: `No` (base `4f85e08da4`, still `origin/personal` at handoff)
- Deviations from the investigation's plan: added API-08 and API-09; a baseline test fix (MSP-83); API-05 also ran MSP-07, 38, 73, 13, 32, 83 and 781-3; no typecheck after my edits (they are `.mjs` probe files).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-team-member-edit-896/tickets/in-progress/phone-team-member-edit-896/evidence/` (API/E2E files in `evidence/api/`)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | product code `90a1a027b9`; test edits committed as `f26f36a595`, `4d6e2ecdea` | macOS (Darwin 25.5.0), Node 22.23.1 | headless Chromium, touch, 390×844; phone bundle rebuilt from the tree; server build of the tree | probe under `env -i` with a scratch HOME; isolated nodes; scripted Antigravity, Grok Build (ACP replay), Codex, LM Studio |
| ENV-2 | product code `90a1a027b9` | Android 15 (API 35) emulator, own AVD, 1080×2400 @420 dpi | debug APK built from the tree (WebView shell), same phone bundle | isolated node held by the probe, paired by shared link; scripted runtimes |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 to 006 | components, store | IMP-02, IMP-03, IMP-08 | — | `Pass` | — | — | Reused: product code unchanged since `90a1a027b9` |
| API-02 | AC-001 to 003, UC-005, UC-006 | phone bundle | IMP-04 | — | `Pass` | — | — | Reused; MSP-61 to 72, 729-1, 896-1 also ran again in API-05 |
| API-03 | rendering 412/360, en, zh | phone | IMP-05 | — | `Pass` | — | — | Reused |
| API-04 | gates, typecheck | repository | IMP-06 | — | `Pass` | — | — | Reused |
| MSP-896-2 | UC-001, UC-002, AC-002, REQ-003 | started Team member and delegated copy member: phone, node, next start | probe `--cases=MSP-896-2` (run in API-05) | ENV-1 | `Pass` | `API-05-affected-phone-cases.log`, `MSP-896-results.json`, `MSP-896-2-delegated-Grok.png`, `MSP-896-2-returned.png` | `MSP-896-2 Pass`; for both `started` and `delegated`: `"onNew": {..."onGrok": true}`, `"returned": {"reply": "OK", "onGrok": false}` after the node restart | Save changed only that member (asserted on every change) |
| MSP-896-3 | AC-004, AC-005, AC-006, UC-001 refusal, UC-002 | phone, node, live state | probe `--cases=MSP-896-3` (run in API-05) | ENV-1 | `Pass` | `API-05-affected-phone-cases.log`, `MSP-896-results.json`, `MSP-896-3-started-again.png`, `MSP-896-3-refused.png`, `MSP-896-3-member-and-team.png` | `"note": "mate started again (a message arrived). Stop it to save your changes."`; refusal `"mate is running. Stop it to change settings. Nothing was saved."`; `/mate` `medium`, `/lead` and `/` `low` | |
| MSP-896-1 | AC-001 to 003 | phone, node | probe (in API-05) | ENV-1 | `Pass` | `API-05-affected-phone-cases.log`, `MSP-896-results.json` | `MSP-896-1 Pass` | rerun: its helpers moved |
| API-05 | UC-005, UC-006, shared model rows | phone bundle | `--cases=MSP-07,38,61..73,729-1,896-1..3,13,32,83-1,781-3`, then the rest, then `83-1..6` | ENV-1 | `Pass` | `API-05-affected-phone-cases.log`, `API-05b-remaining-cases.log`, `API-05c-turn-failure-cases.log` | first run: all `Pass` but `MSP-83-1`; `MSP-781-3 Pass`, `MSP-32 Pass`; after the fix `MSP-83-1` to `6 Pass` | causes below |
| API-06 | AC-001, AC-002, AC-003 on Android | Android app WebView, `adb` touches, node read | `API-06-android-journey.mjs.txt` | ENV-2 | `Pass` | `API-06-android-journey.log`, `API-06-1…5 *.png` | seven `PASS` lines; `node after` has `/mate` `grok_build`, `grok-4.7`, `medium`, `/` and `/lead` unchanged | also Android Back leaves Settings |
| API-07 | — | repository | case-ID spec, catalog check, boundary guard, `node --check` | ENV-1 | `Pass` | `API-07-gates.log` | `Tests  5 passed (5)`, `3674 test files in 65 groups ... OK`, `Passed.` | |
| API-08 | UC-001 refusal (narrow race) | node Save while the member is being started | first MSP-896-3 version | ENV-1 | `Pass` for this ticket; node defect recorded | `API-08-save-during-member-start.log`, `.png` | `A session continues only on its own agent runtime.` in the node log; screen shows the error, the edit stays, nothing saved | node code unchanged by this ticket: FU-896-05 |
| API-09 | AC-007 | documentation | diff and search | — | `Pass` | `API-09-docs-review.log` | `with a read-only list of members` removed; `None of them is about a phone Team member.` | |

Causes of the failures met on the way:

- `MSP-83-1` (two runs): the case slept one second and read the card's reset line once; the card fills that line after an asynchronous node read. Already on record (autobyteus-816 FU-009). Fixed in `f26f36a595`; all six turn-failure cases then passed.
- `MSP-781-3` setup (first run): the application frontend SDK was not built in this worktree. Built; passed.
- `MSP-896-3`, first two runs: my case released the held Save while the member was still starting, which met the node race of API-08. The case now releases after the member has started, which is the refusal it is meant to prove.
- `MSP-896-2`, first run: the phone console logged `503` and connection-refused lines during the deliberate node restart; they are now listed as expected for that case.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | MSP-896-1, API-06, API-01 | `Proven` | — |
| AC-002 | Yes | MSP-896-1, MSP-896-2, API-06 | `Proven` | — |
| AC-003 | Yes | MSP-896-1, API-06, API-01 | `Proven` | — |
| AC-004 | Yes | MSP-896-3, API-01 | `Proven` | — |
| AC-005 | Yes | MSP-896-3, API-01 | `Proven` | — |
| AC-006 | Yes | MSP-896-3, API-01, MSP-729-1 | `Proven` | — |
| AC-007 | No | API-09 | `Proven` | — |

The founder's own Android device and Product Team were not used (isolated data only); delivery decides whether he should try it there.

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 98% | MSP-896-1 to 3, API-06, API-09 | — | — |
| Changed-boundary execution directness | 90% | 98% | production phone bundle, real node, Android app | — | — |
| Cross-boundary integration realism and mock gap | 80% | 95% | MSP-896-2, 896-3 on a real node with scripted runtimes | a scripted runtime does not prove a provider's answer; the start code is unchanged | a live-provider turn |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | ENV-1, ENV-2 | emulator and debug APK, not the founder's device | the founder's device |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | MSP-896-3, MSP-896-2 (restart), API-08 | the node race FU-896-05 remains (not this change) | fix in the node |
| User-surface, browser, and desktop-shell confidence | 85% | 96% | Chromium touch, Android WebView touch; IMP-05 rendering | iOS not run (same web page) | an iOS run |
| Durable regression coverage quality and relevance | 85% | 95% | MSP-896-1 to 3, specs | the whole phone probe was not run; the affected cases were | — |

- Overall post-repository confidence: 84%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: FU-896-05; scripted runtimes; emulator rather than the founder's device.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser` (phone probe) and `Other` (Android app on an own emulator)
- Gap addressed: AC-004 to 006 rested on mocked component tests; the delegated copy's Team settings was not driven; no proof that a phone-saved member starts on the choice; no Android run.
- Browser validation needed: yes, the change is the phone view.

## Desktop Application Validation

`N/A` — no desktop or Electron behavior changed.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (same stored fields, same save path).
- Representative existing data used: runs created before each change.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases: MSP-896-1 to 3
- Version-specific runtime branch or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility behavior: `No`
- Reroute classification: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs` | `Added` cases, `Updated` shared helpers | MSP-896-1 to 3 | — |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` (run MSP-896-2 before MSP-13; expected restart errors; header) | MSP-896-2 | — |
| `autobyteus-web/tests/e2e/phone/mobile-turn-failure-cases.mjs` | `Updated` (baseline fix) | MSP-83-1 to 6 | — |

- Paths attached for proportional test-code review: `Not Applicable`
- Removed paths: none

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity, Grok Build, Codex, LM Studio | the repository's scripted CLIs and replays | the change is the phone view; runtime start code unchanged | proves which runtime handled the turn, not a provider's answer |
| Android phone | own emulator | isolated validation | not the founder's device |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| AVD `ab896_api35`, emulator on port 5584 | Yes | `adb emu kill`, `avdmanager delete avd` | removed |
| adb server (started by my first `adb devices`) | Yes | `adb kill-server` | stopped |
| Held node stack (`--hold`) | Yes | `SIGINT` to my probe process | `serversLeft: 0`, `rootRemoved: true` |
| Probe stacks | Yes | probe's own cleanup | removed |
| Android build outputs, frontend SDK `dist/` I built | Yes | removed | removed |
| Scratch folder `/private/tmp/ab896.iKkiYB` | Yes | removed by exact name after the evidence was copied | removed |

## Preliminary Classification

`N/A` (Pass).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, user-only or accepted risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct low-risk pass)
- Notes: follow-up FU-896-05 added. Untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are setup output from implementation and are not committed.
