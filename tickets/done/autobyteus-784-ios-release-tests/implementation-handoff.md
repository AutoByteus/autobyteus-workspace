# Implementation Handoff: autobyteus-784, part A (flaky iOS release tests)

## Upstream Artifact Package

All paths are under `tickets/in-progress/autobyteus-784-ios-release-tests/`.

- Upstream review applicability and handoff-rule result: architecture review not selected (`Medium`, `Low`); direct to implementation.
- Requirements doc: `requirements-doc.md` (SR-001, approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-002)
- Supplemental task artifacts: `handoff.md`, `follow-ups.md`, the investigation's files under `evidence/`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

Six changes, all for the release workflow's iOS job:

1. The simulator is booted before the core tests, by one script the workflow and the smoke share.
2. Everything that must happen gets one 60 s limit (`AutoByteusTestSupport/TestLimits.swift`).
3. The tests' HTTP server reads a whole request before it answers, and fails the test with the reason when its port does not open.
4. In a debug build given a stand-in computer, the added-computer look takes the UI test's limit. Users keep 3 s.
5. The smoke runs a UI test once more only when XCTest never got the app started and nothing else failed, and says which and why.
6. The release contract check proves the boot order and the rerun rule before the workflow builds anything.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Source commits: `aaa60e1db1`, `ffc3dbf596`, `233a98ba87` on `codex/autobyteus-784-ios-release-tests`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: no contract, stored data, released app behavior, signing or upload step changes. The app change is inside `#if DEBUG`; the release build holds neither switch name (IMP-05). The one new gate rule is proven by IMP-01 and IMP-07.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: a right app passes on a slow machine | `release-ios.yml` (exports `IOS_SIMULATOR_UDID`, boot step before the core tests) → `scripts/boot-ios-simulator.sh`; `TestLimits.swift`; `TinyHTTPListener.swift`; `AppShellCoordinator.makeAddedNodeOffer` (debug) | IMP-02, IMP-03, IMP-04 |
| UC-002 | Passing through: a real fault keeps the job red | A red UI run → `ios-ui-tests-not-started.py` answers no → the smoke exits with `xcodebuild`'s status | IMP-01, IMP-06 |
| UC-003 | Changed: one more run of only the tests that never started | `ios-simulator-smoke.sh` → `ios-ui-tests-not-started.py` → second run into its own log and result bundle → skip and named-test checks over both logs | IMP-01, IMP-07 |
| UC-004 | Passing through: an answer after 3 s counts as not found | `AddedNodeOffer(source: AddedNodeFinder())`, defaults untouched | IMP-05 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Under `autobyteus-ios/` unless a path says otherwise: `scripts/{boot-ios-simulator.sh, ios-ui-tests-not-started.py, ios_ui_test_rerun_contract.py, ios-simulator-smoke.sh, ios-release-contract-check.py, fake-mobile-server.py}`, `AutoByteusMobile/AppShellCoordinator.swift`, `AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift`, `AutoByteusTestSupport/TestLimits.swift`, `project.yml`, the test files in the record below, `README.md`; `.github/workflows/release-ios.yml`, `docs/ios_mobile_access.md`.

## Beyond Or Unlike The Design

- REQ-002 applied to waits the design's file list did not name: the UI tests' 30 s, the media reader tests' 15 s and the 200 ms before their one-response assertion, the transport test's 5 s for hosts that must be refused, the VPN guide test's 50 ms. The Solution Designer was told.
- `TestLimits.swift` is in all three test targets, not only the two unit-test targets, because the UI tests use it.
- The rerun rule's cases are a module of their own, `ios_ui_test_rerun_contract.py`, which the contract check calls (the check was at 428 non-empty lines).
- `AddedNodeFinderTests.tearDown` uses `node?.stop()`: with the server's new `throws`, a forced unwrap crashed after the reason was recorded (found by IMP-03).
- AC-003's "request body held back" is forced as a body still arriving (4 MB of padding). A 2-byte body held back 1 s did not fail the client on this Mac: the old server answered first in 4,800 of 4,800 requests and the client still read the answer (`evidence/IMP-03-post-body-race.log`).

## Changed Assertions Record

No assertion is removed or weakened, and no test is skipped. Only how long something is waited for changes, plus the two waits marked "new".

| Test | Checked before | Checks now |
| --- | --- | --- |
| `AddedNodeFinderTests` (every request) | the finder's answer within 2 s | the same within 60 s |
| `AddedNodeOfferTests.until` | condition true within about 2 s (2,000 polls) | the same within 60 s by the clock |
| `VpnGuideTests.answer` | waited about 2 s for the question without asserting it, answered, slept 50 ms | asserts the question comes within 60 s, answers, asserts a new step within 60 s (new) |
| `VpnGuideTests.testAnotherScreenEndsTheLook` | after the answer and 50 ms, steps are `[.looking]` | the same; the question is awaited up to 60 s first |
| `NodeConnectionFlowTests` (7 waits) | the flow's end within 5 s | the same within 60 s |
| `VoiceAudioInputTests` (4 waits) | started, drained, ended within 5 s | the same within 60 s |
| `VoiceReplySizeTests` | page loaded within 20 s, reply received within 45 s | both within 60 s |
| `AuthorizedMediaLoaderReadAheadTests.done`, `.wait` | within 15 s | within 60 s |
| `…testCachedBytesAreHandedOverInBoundedSteps` | 200 ms after the cancel: one response | first asserts the first response within 60 s (new), then 200 ms: one response |
| `TransportSecurityPolicyTests` | every request limited to 5 s | hosts that must be refused 60 s, allowed hosts 5 s; same assertions |
| `TinyHTTPListener` (test server) | answered once the head arrived; a port not open in 5 s left port 0 | answers once the body is complete; 60 s, then `init` throws with the listener's state |
| `AutoByteusMobileUITests`, `DemoUITests` | ready waits 30 s, page load 60 s | 60 s for both. Optional waits (keyboard focus, system alert, 5 s) and the demo's 90 s unchanged |

## Important Assumptions

- XCTest keeps the two launch messages as the release jobs' logs show them (Xcode 27.2). Other wording leaves the job red, as today.

## Known Risks

- A real hang at a must-happen wait now takes 60 s to fail.
- A test server that never opens its port costs 60 s in each test that needs it.
- AC-001 (five GitHub runs) is not done; GitHub may give no Mac (FU-001).
- `build-ios` skips the three `VoiceAudioInputTests` (no microphone permission), so AC-001's runs do not exercise their new limits; IMP-08 does (FU-003).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (tests)
- Reviewed root-cause classification: `Local Implementation Defect` (test server, limits) and a missing start-up step
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the smoke's two boot lines, the old limits)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Other follow-ups added: FU-002 (a test switch a release build honors), FU-003 (the release job never runs the voice input tests). Both `Urgent: No`.
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes` for source files (largest changed: contract check 447 non-empty lines). `release-ios.yml` was already over 500 and gains 4 lines of wiring; its logic is in the new script.

## Persisted Data Transition Check

`Not Affected`.

## Environment Or Dependency Notes

- macOS 26.7.5, Xcode 26.1.1 (the runner has Xcode 27.2), iOS 26.1 simulator, a private device `ab784-impl`. The Mac was heavily loaded by other work during the runs.
- `pnpm install --frozen-lockfile` and `prepare-demo-web.sh --build` were run in the ticket worktree. Their untracked outputs (`autobyteus-application-*/dist/`) are not committed.

## Test Impact Plan

Written before the first code change.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `ios-app` | All changed app code and tests are under `autobyteus-ios/` | — |
| `build-release` | `release-ios.yml` changes; `scripts/tests/test_install_from_lockfile.py` reads every workflow | — |
| `others` | Every ticket | — |

Unaffected areas: every other group. No server, web, agent-runtime or Android source, schema, contract or stored data changes.

Search (names the change removes or renames, and owners it changes):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `TinyHTTPListener` | `grep -rn "TinyHTTPListener(" autobyteus-ios` | `AddedNodeFinderTests`, `NodeMediaHTTPTests` |
| `makeAddedNodeFinder`, `AddedNodeOffer(` in the app | `grep -rn` | app coordinator only; `AddedNodeUITests` drives it |
| `release-ios.yml`, `ios-simulator-smoke.sh`, `fake-mobile-server.py` | `grep -rln` over ts, mjs, py, sh, yml | `ios-release-contract-check.py`; `scripts/tests/test_install_from_lockfile.py` (all workflows) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift` | ios-app | Needs Update | REQ-003, AC-003 | Answered before the body; went on with port 0 |
| `AddedNodeFinderTests` | ios-app | Needs Update | REQ-002, AC-003, AC-008 | 2 s limit; `tearDown` |
| `AddedNodeOfferTests`, `VpnGuideTests` | ios-app | Needs Update | REQ-002, AC-005 | about 2 s polling; 50 ms after an answer that must show a step |
| `NodeConnectionFlowTests`, `VoiceAudioInputTests`, `VoiceReplySizeTests` | ios-app | Needs Update | REQ-002 | 5, 20, 45 s |
| `AuthorizedMediaLoaderReadAheadTests` | ios-app | Needs Update | REQ-002 | 15 s; 200 ms before asserting one response |
| `TransportSecurityPolicyTests` | ios-app | Needs Update | REQ-002 | 5 s also bounded the hosts that must be refused |
| `DemoUITests`, `AutoByteusMobileUITests` | ios-app | Needs Update | REQ-002 | `uiReadyTimeout` 30 s |
| `AddedNodeUITests` | ios-app | Still Valid | REQ-004, AC-004, AC-008 | Already sets the debug switch to 60 s |
| `NodeMediaHTTPTests`, `ConnectionValidatorTests`, other core tests | ios-app | Still Valid | — | No wait below 60 s for something that must happen; the validator's 1 s expects no answer |
| `AuthorizedMediaLoaderTests` | ios-app | Still Valid | — | Skipped in `build-ios` (needs a video), so outside UC-001 |
| Real-node and iPad UI classes, `NativeMediaPlayerUITests` | ios-app | Still Valid | — | `build-ios` does not run them |
| `ios-release-contract-check.py` and `ios_ui_test_rerun_contract.py` | ios-app | Add | REQ-005, AC-006, AC-007 | Boot order; the log check; the smoke script's second run |
| `scripts/tests/test_install_from_lockfile.py` | build-release | Still Valid, run | — | Reads the changed workflow |

- Selected to run: IMP-01 to IMP-08

## Checks Run

Environment unless a row says otherwise: macOS 26.7.5, Xcode 26.1.1, iOS 26.1 simulator `ab784-impl`. Evidence files are in `evidence/`. The commits after `aaa60e1db1` change only `AddedNodeFinderTests.tearDown` (`ffc3dbf596`) and one sample line of the contract check (`233a98ba87`).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `ios-release-contract-check.py`, then the same with one fault planted at a time; licensing, hygiene, lockfile test, test catalog, module cycles | `233a98ba87` | Python 3.9.6 | workflow, smoke script, boot script, log check, contract check | REQ-001, REQ-005; AC-006, AC-007 | `Pass` | `IMP-01-contract-check-and-gates.log`, `IMP-01-contract-check-planted-faults.log`, `IMP-01-mutate-contract-check.py` | `iOS release contract checks passed.`; 9 of 9 planted faults `-> RED` |
| IMP-02 | Simulator shut down, build, boot script, core and hosted tests | `aaa60e1db1` | as above | boot script, unit tests | REQ-001; AC-002 (local) | `Pass` | `IMP-02-boot-then-core-tests.log` | boot returned 18:07:00, first test 18:07:12; `Executed 129 tests, with 1 test skipped and 0 failures`, `Executed 6 tests, with 3 tests skipped and 0 failures` |
| IMP-03 | Unit tests with what a slow runner does forced: body still arriving, every answer late, port late, port impossible; base and fix | `402992cdf6`, `aaa60e1db1`, `ffc3dbf596` | as above | `TinyHTTPListener`, unit tests | REQ-002, REQ-003; AC-003 | `Pass` | `IMP-03-unit-tests-forced.log`, `IMP-03-force-waits.py`, `IMP-03-post-body-race.log`, `IMP-03-race-natural.py`, `IMP-03-race-forced.py` | base fails (body: 1 test; answers: 26; late port: 3); fix passes all three; no port: `The test's HTTP server did not open its port` |
| IMP-04 | `AddedNodeUITests` with the fake node answering after 5 s | `402992cdf6`, `ffc3dbf596` | as above | `AppShellCoordinator` debug switch | REQ-004; AC-004 | `Pass` | `IMP-04-added-computer-answers-after-5s.log` | base `** TEST FAILED **` (5 failures in 66 s); fix `Executed 1 test, with 0 failures`, 22.209 s |
| IMP-05 | Debug app without and with the switch against the 5 s node; switch names searched in the Debug and Release apps; `AddedNodeOfferTests` | `ffc3dbf596` | as above | `AppShellCoordinator`, `AddedNodeOffer` | REQ-004; AC-005 | `Pass` | `IMP-05-without-the-switch.log`, `IMP-05-debug-without-switch.png`, `IMP-05-debug-with-switch.png`, `IMP-05-switch-names.log` | no offer without the switch although the node answered 200; both switch names of the added-computer look `in: no file` in Release, in `AutoByteus.debug.dylib` in Debug |
| IMP-06 | One product fault planted at a time | `ffc3dbf596` | as above | the tests that prove each behavior, the log check | REQ-006; AC-008 | `Pass` | `IMP-06-planted-product-faults.log`, `IMP-06-plant-faults.py` | each named test fails; on the crash log: `failed with 2 errors`, exit 1 |
| IMP-07 | The whole simulator smoke, twice; in the second, one real XCTest launch failure forced by freezing the simulator's `runningboardd` for 75 s | `ffc3dbf596` in a throwaway copy, with a print mark in one UI test | as above | smoke script, log check, second run, job summary | REQ-005; AC-006 end to end (the case that leads to another run) | `Pass` | `IMP-07-smoke-with-forced-launch-failure.log` | `::warning::` names the test and `Failed to terminate`; only that test ran again and passed; smoke exit 0; job summary and `summary.txt` name it |
| IMP-08 | `VoiceAudioInputTests` with the microphone permission granted to the private simulator: fix plain, then fix and base with every awaited event late | `233a98ba87`, `402992cdf6` | as above | the four waits in these tests | REQ-002 | `Pass` | `IMP-08-voice-input-tests.log` | fix: 3 of 3 pass both ways; base with late events: 7 failures, `Exceeded timeout of 5 seconds` |

- Base merged this round: `No`. On 2026-12-26, after the checks, `origin/personal` was at `611f31392b`, 48 commits past the start commit, none in `autobyteus-ios/`, `release-ios.yml` or `docs/ios_mobile_access.md`.
- Not run, and why: AC-001, AC-002 on the runner and QR-001 (GitHub runs, API/E2E). The UI tests `build-ios` leaves out (iPad, native media player, real nodes).
- Not forced: the new 60 s limit for hosts that must be refused (`TransportSecurityPolicyTests`); the UI tests' 60 s waits (run, not delayed on purpose); XCTest's second message, `does not have a process ID` (only in the sample logs; the investigation could not reproduce it either).

## Frontend Rendered-Result Check

`Not Applicable`: no screen changes. The app change only sets how long a debug build waits for a stand-in computer. The AC-005 screenshots show the existing node list without and with the offer.

## Downstream Coverage Hints / Suggested Scenarios

- AC-001: the branch is not on the remote yet, and the run needs it there. Then `gh workflow run release-ios.yml --ref codex/autobyteus-784-ios-release-tests -f publish_app_store_connect=false`. Never set the publish input. Runs of one branch queue behind each other. Name any test that ran a second time, with its message (it is in the job summary).
- AC-002 on the runner: the artifact's `boot-simulator.log` ends before the first `Test Case` line of `xcodebuild-core-tests.log`.
- QR-001: the job's duration against its time limit, especially in a run with a second UI run.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-001, AC-002 on the runner, and QR-001.
