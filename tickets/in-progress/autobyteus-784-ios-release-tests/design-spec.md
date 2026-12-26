# Design Spec: iOS tests of the release workflow (autobyteus-784, part A)

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction, user informed
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-26): `references/design-principles.md`; the repository's `DESIGN.md`
- Conflicts or discrepancies: none. `TESTING.md` Rule 12 is weighed in DEC-001.

## Current-State Read

`release-ios.yml` (`build-ios`) builds, runs the core and hosted tests, and calls `ios-simulator-smoke.sh` for the UI tests. The simulator has never run when the core tests start; the smoke script boots it. The tests' limits were chosen for a normal Mac. The hosted Mac is 10 to 100 times busier than its 3 cores (notes, F-7).

## Task Size And Architectural Risk

- Task size: `Medium`. About 15 files: one workflow step, one shell script, two small new scripts, the contract check, one app file (debug-only code), test files, two documents.
- Architectural risk: `Low`. No contract, stored data, released app behavior, signing or upload step changes. The jobs, their order and their conditions stay the same. The one new rule in the gate (REQ-005) can turn the job green only when each affected test has passed a complete run of its own.
- Escalation trigger: a production limit must change; the second run needs more than XCTest's two launch messages; or a cause in the app shows up.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| Notes F-1, F-7 | Core tests stall only in a simulator that is still starting | Boot before the core tests |
| Notes F-2 | The test server answers before the body has arrived | Read the body by `Content-Length` |
| Notes F-3; `AppShellCoordinator.swift` 52–80 | A debug switch for the same reason exists already | The look follows that switch |
| Notes F-4, F-8 | A failed launch ends the test; tolerated in the test, it passes unchecked | Decide outside XCTest, from its log |
| `ios-release-contract-check.py`, `check_simulator_chooser` | The check already runs a helper script against sample input, in the workflow | The new helper is checked the same way |

## Intended Change

Boot first, wait long enough, fix the test server, let the added-computer test use the debug switch, and run a UI test again only when XCTest never got the app started.

## Change Scope

- In scope: UC-001 and UC-003.
- Derived consumers: N/A.
- Deliberately left alone: the app's 3 s and its default arguments; `ConnectionValidatorTests`' 1 s; screen recording (DEC-003); the core-test step gets no second run (a core test has a result even when it times out); the real-node UI tests.
- Follow-ups: FU-001.

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | choose simulator → build → core tests (this boots it) → smoke: boot → UI tests | choose simulator → build → **boot and wait** → core tests → smoke: boot (returns at once) → UI tests | DS-001 |
| UC-002 | Passing through | A failing assertion makes `xcodebuild` fail; `set -e` ends the job | Same; the log check answers "no" and the script ends with that error | DS-001 |
| UC-003 | Changed | As UC-002 | UI tests fail → log check names the tests that never started → these run once → green or red | DS-002 |
| UC-004 | Passing through | `AddedNodeOffer` with its default 3 s | Same without the debug switch | DS-003 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment

- Change posture: `Bug Fix` (tests)
- Current design issue found: `No`. The owners are right; limits and one test server are not.
- Structural triggers: none fires. Plausible one, duplicated policy: the two boot lines would exist in the workflow and the smoke script, so they become one script.
- Deliberate deviations: none.
- Root cause classification: `Local Implementation Defect` (test server, limits) and a missing start-up step.
- Refactor needed now: `No`.

## Data Contract

Not Affected. The log check prints test names, one per line, for its one caller.

## Persisted Data / State Transition Decision

Not Affected.

## Data-Flow Spines

| Spine ID | Scope | Use Cases | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-002 | Release run | Job result | `release-ios.yml` | The gate for TestFlight |
| DS-002 | Bounded local, attached at DS-001's smoke node | UC-003 | `xcodebuild` ends red | Second run's result | `ios-simulator-smoke.sh` | The only place a red result is looked at again |
| DS-003 | Bounded local, inside the app under test | UC-004 | Node list shows | Offer or nothing | `AddedNodeOffer` | Must not change for users |

**DS-001:** `build-ios step -> xcodebuild build -> boot-ios-simulator.sh -> xcodebuild core and hosted tests -> ios-simulator-smoke.sh -> xcodebuild UI tests -> result checks`

**DS-002:** `UI run red -> ios-ui-tests-not-started.py reads its log -> (names) -> xcodebuild with only those names -> result checks over both logs`. No names, or a second red run: the script ends red.

## Ownership Map

```text
boot-ios-simulator.sh (autobyteus-ios/scripts; planned)
- Decides: when the simulator counts as ready (`simctl boot`, then `simctl bootstatus -b`)
- Starts: the simulator given by its UDID
- Used by: release-ios.yml before the core tests; ios-simulator-smoke.sh
- Does not own: which simulator (select-ios-simulator.py)

ios-ui-tests-not-started.py (autobyteus-ios/scripts; planned)
- Decides: whether every failure in a UI-test log is a launch XCTest could not do, and of which tests
- Holds or writes: nothing; prints names, or the reason it says no
- Used by: ios-simulator-smoke.sh; ios-release-contract-check.py with sample logs
- Does not own: running anything

ios-simulator-smoke.sh (existing, modified)
- Now: boots, starts the fake node, runs the UI tests, checks for skips and two named tests
- After: also runs the named tests once more, checks both runs, and reports the second run
- Does not own: judging a log

AppShellCoordinator (existing, modified; debug code only)
- Now: reads AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS for the connection check
- After: reads it in one place, for the connection check and for the added computer's look and request
```

## Existing Capability Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| A longer limit in UI tests | `AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS`, `AppShellCoordinator.makeConnectionValidator` | Extend |
| Boot and wait | Two lines in `ios-simulator-smoke.sh` | Move into one script, two callers |
| Check a helper script in the workflow | `ios-release-contract-check.py` | Extend |
| Judge a UI-test log | None (`ios-simulator-smoke.sh` greps for skips and names only) | Create |
| "Must happen" limit for tests | None; numbers in each file | Create one constant |

## Ownership Overlap Check

| Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- |
| Boot and wait | workflow, smoke script | One owner | New script |
| Debug limit | connection check, look, request | One owner | One function in `AppShellCoordinator` |
| 3 s rule | `AddedNodeOffer` (whole look), `AddedNodeFinder` (one request) | Separate owners, as today | Nothing |

## Boundaries And Dependencies

- The Python check reads a log file and nothing else.
- Test targets never import the app's debug switch; they set the environment variable.
- `AutoByteusMobileCore` gets no knowledge of the switch: it keeps taking its limits as arguments.

## Interface

| Interface | Input | Output |
| --- | --- | --- |
| `boot-ios-simulator.sh <udid>` | UDID | Exit 0 when ready, otherwise the error of `simctl` |
| `ios-ui-tests-not-started.py <log>` | An `xcodebuild test` log | Exit 0 and one `Target/Class/test` per line, or exit 1 and one line on stderr that says what else failed |

**The log check says yes only when all of this holds:**

1. At least one test has the result `failed`.
2. Every failed test has exactly one `error:` line, and every `error:` line of a test belongs to a failed test.
3. That line's message is `Failed to terminate <bundle id>…` or `Application '<bundle id>' does not have a process ID`, with the app's bundle ID.
4. The log has no `encountered an error` and no `Restarting after unexpected exit`.

Everything it doesn't recognize means no.

## Target File Mapping (paths under `autobyteus-ios/` unless noted)

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `.github/workflows/release-ios.yml` | Modify | Boot between the build and the core tests; the UDID goes into the environment beside the destination |
| `scripts/boot-ios-simulator.sh` | Add | Boot and wait |
| `scripts/ios-simulator-smoke.sh` | Modify | Uses it; second run (DS-002); skip and named-test checks read both logs; the second run keeps its own log and result bundle; `summary.txt`, a `::warning::` and `$GITHUB_STEP_SUMMARY` (when set) name each test that ran again and the message |
| `scripts/ios-ui-tests-not-started.py` | Add | The log check above |
| `scripts/ios-release-contract-check.py` | Modify | Boot stands before the core tests; both callers use the boot script; sample logs of AC-006 against the log check |
| `AutoByteusMobile/AppShellCoordinator.swift` | Modify | Debug only: one function reads the switch; the added computer's `AddedNodeFinder` and `AddedNodeOffer` get it, and only together with the stand-in node |
| `AutoByteusMobileCore/AddedNodeOffer.swift`, `AddedNodeFinder.swift` | Keep | 3 s defaults |
| `AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift` | Modify | Reads headers and `Content-Length` bytes before it records and answers; `init` waits up to the "must happen" limit and throws when the port did not open |
| `AutoByteusTestSupport/TestLimits.swift` | Add | The one 60 s "must happen" constant; `project.yml` adds the file to both unit-test targets |
| `project.yml` | Modify | That file |
| `AutoByteusMobileCoreTests/AddedNodeFinderTests.swift` | Modify | Limit 60 s |
| `AutoByteusMobileCoreTests/AddedNodeOfferTests.swift`, `VpnGuideTests.swift` | Modify | Polling by clock up to the limit |
| `AutoByteusMobileCoreTests/NodeConnectionFlowTests.swift`, `AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift`, `VoiceReplySizeTests.swift` | Modify | The limit where 5 s, 20 s or 45 s stands for something that must happen |
| `AutoByteusMobileUITests/AddedNodeUITests.swift` | Keep | It already sets the switch to 60 |
| `README.md`, `docs/ios_mobile_access.md` (repository) | Modify | The smoke paragraph: boot script, second run |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Keep | The founder's; nothing here contradicts them |

## Applied Patterns

None.

## Legacy Removal And Decommission

| Item | Why | Replaced By |
| --- | --- | --- |
| The two boot lines in the smoke script | One owner | `boot-ios-simulator.sh` |
| Limits of 2 s, 5 s, 20 s and 45 s written in the tests | Too short for the runner | `TestLimits` |

Backward compatibility: none kept.

## Concrete Examples

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Launch failure | Red run → "DemoUITests/testFirstScreen: Failed to terminate…" → that test alone runs → passed → green, with a warning | `-retry-tests-on-failure` | It would run an assertion failure again too, and hide a fault that shows sometimes |
| Launch failure in the test | — | `XCTExpectFailure` around `launch()` | The test passes unchecked (F-8) |
| The 3 s | `AddedNodeOffer(source:limit:)` given 60 s by debug code | A longer default | Changes the app for users |

## Change Sequence

1. `TestLimits`, `TinyHTTPListener`, the unit tests.
2. The debug switch.
3. Boot script, workflow step.
4. Log check with its samples, then the smoke script.
5. Documents.
6. Runs on GitHub (AC-001) after the local proofs.

## Key Tradeoffs

- A real hang of the app at a "must happen" wait now takes up to 60 s to fail instead of 2 to 20 s. It still fails.
- A second run costs a few minutes in the rare job that needs it.

## Risks

- Xcode words the messages differently one day: the job is red as today.
- GitHub gives no Mac (FU-001): AC-001 may take long. A job that was never picked up is started again and does not count.

## Design Walk

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | — |
| UC-002: assertion failure, crash, runner that never connected | Pass | Rules 2 to 4 of the log check |
| UC-002: a launch failure beside an assertion failure in another test | Fixed | First draft would have run only the launch failure again; now one other failure makes the answer no |
| UC-003: second run red, skipped or without the test | Pass | Named tests must show `passed` in the second log |
| UC-004, release build | Pass | The function is inside `#if DEBUG`; the defaults are untouched |
| Both callers of the boot script | Pass | Booting a booted simulator returns at once |
| Dependencies | Pass | None hidden |

## Guidance For Implementation

- Reproductions to start from: `evidence/post-body-race/` (F-2). For F-3, a delay option for the added-phone answer in `fake-mobile-server.py`, like its `--status-delay-seconds`; keep it, AC-004 and AC-005 use it.
- The smoke script runs under `set -euo pipefail` with `| tee`: catch the red run's status on purpose, and only there.
- `xcodebuild` prints an `error:` line with the file path in front and the test as `-[Target.Class test]`.
- Use your own simulator device, not the user's booted ones. This Mac also serves other work: one heavy run at a time.
- AC-001: `gh workflow run release-ios.yml --ref codex/autobyteus-784-ios-release-tests -f publish_app_store_connect=false`. Runs of one branch queue behind each other. Never set the publish input.
- Report a test that needed the second run in AC-001's runs, with its message.
