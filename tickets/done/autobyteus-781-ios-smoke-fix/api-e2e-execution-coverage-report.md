# API/E2E Execution Coverage Report — autobyteus-781 iOS release fix (SR-017)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`; revision record: `api-e2e-revision-record.md` (`API-REV-001`); progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1. Delivery handed over the Release iOS failure of `v1.5.16-beta.5` (run `48892893115`) to reproduce. The implementation engineer then handed over IR-001 (`1f967fba6d`, references corrected in `123da58dc4`) on the direct Small/Low route.
- Deviations from the plan: none. Before SR-017 reached me, I had started a name-list patch of my own (one added `-skip-testing` line). I stopped its run and discarded it when the decided fix arrived; no result of it is used.
- Evidence folder: `tickets/in-progress/autobyteus-781-ios-smoke-fix/evidence/api-e2e/` (commit given in the handoff)

## Routing Classification

- Task size: Small
- Architectural risk: Low
- Input route: Direct
- Successful-output route: Delivery
- Proportional test-code review decision: Not Required — direct low-risk route (no durable test code changed by me)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime / App Build | Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-T | `7a2d6fab58` (tag `v1.5.16-beta.5`) | macOS 26 arm64 | fresh `git clone --no-local`, `pnpm install --frozen-lockfile`, Xcode 26.1.1 | my own simulator "api781rel iPhone 17" (iOS 26.1, English) through `IOS_SIMULATOR_NAME`; `MARKETING_VERSION=1.5.16`, `CURRENT_PROJECT_VERSION=1`; load 50–60 |
| ENV-F | `123da58dc4` (IR-001 `1f967fba6d`) | same | same fresh-start path | same simulator, passed as `IOS_SIMULATOR_DESTINATION` to the build and core-test commands as the job does; load 280–350 from another agent's VM (CPU about 60% idle) |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-S0 | origin of the release failure | release job on the tag | fresh clone of the tag; install; `ios-icon:check`; `prepare-demo-web.sh --build`; `ios-release-contract-check.py`; `generate-project.sh`; `ios-simulator-smoke.sh <dir>` | ENV-T | Pass (reproduced) | `API-S0-tag-smoke-reproduced.txt` | 4 × `ApplicationsRealNodeUITests … Test skipped`; `Executed 13 tests, with 4 tests skipped and 0 failures`; `** TEST SUCCEEDED **`; `Simulator smoke failed: UI smoke tests were skipped.`; `smoke-broken exit 2`; `contract-check exit 0` | Same failure as the runner, so it reproduces locally. The `guard-prototype` line in the step log is a check I tried for the name-list option (A); DEC-S1 chose (B), so the prototype was dropped |
| R-S1 | AC-S2 (script half), AC-S3, AC-S4 | script text | Reused IMP-01..IMP-04, plus my light reruns on the tree: `ios-release-contract-check.py`, `/bin/bash -n`, the derivation under `/bin/bash` 3.2.57, `grep -oE '[A-Za-z0-9_]+RealNodeUITests'` on the script | ENV-F | Pass | implementation `evidence/implementation/derivation-check.log`; progress log | derivation: 2 fixed + `ApplicationsRealNodeUITests NativeMediaRealNodeUITests NativeVideoRealNodeUITests`; no class name in the script; `iOS release contract checks passed.` | script unchanged since IR-001; header and README sentences read in the diff (AC-S4) |
| API-S1 | AC-S1, AC-S3, UC-S1, REQ-S1, REQ-S3 | release job on the fix | fresh clone of `123da58dc4`, then the job's commands in order: install; icon check; demo build; contract check; `generate-project.sh`; simulator `build`; core + hosted tests; `ios-simulator-smoke.sh <dir>` | ENV-F | Pass | `API-S1-fix-release-steps-and-smoke.txt`, `validate.sh` | every step `exit 0`; `** BUILD SUCCEEDED **`; core `Executed 91 tests, with 1 test skipped and 0 failures`; smoke `Simulator smoke leaves out the real-node UI test classes: ApplicationsRealNodeUITests NativeMediaRealNodeUITests NativeVideoRealNodeUITests`; the five `-skip-testing` arguments, including `DemoIPadUITests` and `NativeMediaPlayerUITests`; 9 test cases passed, including `testFakeNodeOpensAndRestoresWithFakeMobileMarker` and `testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent`; `Smoke UI tests: executed and passed without skips`; 0 skipped lines; 0 `RealNodeUITests` test cases | The core step's one skip is the existing gated `AuthorizedMediaLoaderTests` video test (574). The core step does not check skips, as on the runner |
| API-S2 | AC-S2, UC-S2, REQ-S2 | smoke | same clone, plus an uncommitted `ZzzRealNodeUITests.swift` (one test that throws `XCTSkip`), script untouched; smoke; file removed afterwards | ENV-F | Pass | `API-S2-throwaway-real-node-class-left-out.txt` | `… leaves out … ZzzRealNodeUITests`; `SwiftCompile … ZzzRealNodeUITests.swift (in target 'AutoByteusMobileUITests' …)`, so the class was in the target and was left out, not missing; `-skip-testing:AutoByteusMobileUITests/ZzzRealNodeUITests`; 9 passed, 0 skipped, 0 Zzz test cases; exit 0; after removal no Zzz file in `git status` | |

## Acceptance-Criteria Proof

| AC | Critical | Proven By | Result | User-only / accepted part |
| --- | --- | --- | --- | --- |
| AC-S1 | Yes | API-S1 (and API-S0, the same steps failing on the tag) | Proven | The release runner itself (Xcode 27.2, then the TestFlight upload) runs on the next tag. Delivery decided not to re-dispatch beta.5 |
| AC-S2 | Yes | API-S2, R-S1 | Proven | — |
| AC-S3 | Yes | API-S1 (`-skip-testing` arguments; the two required tests passed), R-S1 (exit-2 and exit-3 checks untouched in the diff) | Proven | — |
| AC-S4 | No | R-S1 (header comment and README Simulator smoke paragraph in the diff) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | Supports | Residual | Could Improve |
| --- | --- | --- | --- | --- | --- |
| Requirement and AC proof | 80% | 97% | API-S1, API-S2, R-S1 | runner's Xcode 27.2 | the next tag's run |
| Changed-boundary directness | 75% | 97% | the real script through xcodebuild on a simulator | — | — |
| Integration realism | 75% | 95% | the job's commands from a fresh clone, in order | local Xcode 26.1.1 vs runner 27.2; `-skip-testing` handling has not changed between them | the next tag's run |
| Environment fidelity | 80% | 95% | frozen install, fresh DerivedData, own simulator | as above | — |
| Failure / edge evidence | 80% | 97% | API-S0 reproduces the failure; API-S2 shows a new class left out by suffix; IMP-01 covers parsing edge cases | — | — |
| User surface | N/A | N/A | release tooling only | — | — |
| Durable regression quality | 90% | 95% | the smoke derives the list itself (DEC-S1), and its exit-2 check stays the backstop | a real-node class not named `…RealNodeUITests` still fails the smoke, as designed and documented | — |

- Overall post-repository confidence: 80%
- Overall final confidence: 96% (simple average of the six applicable final scores)
- Every critical AC directly proven: Yes
- Any final category below 90%: No
- Target met: Yes
- Confidence-limiting residual risks: the runner's Xcode 27.2 run (next tag)

## Broader Validation Decision (Mandatory)

- Decision: Required (done: API-S1, API-S2)
- Execution mode: Lifecycle (the release job's commands from a fresh clone on a simulator)
- Gap it addresses: the script only matters as xcodebuild runs it; the derivation check alone does not prove xcodebuild skips the classes and the smoke exits 0
- Browser validation: not needed (no renderer change)

## Compatibility / Legacy Scope Check

- Compatibility introduced or tolerated upstream: No
- Compatibility-only behavior in the implementation: No (the literal list was replaced, not kept beside the derivation)
- Durable coverage for compatibility only: No

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated or removed by API/E2E this round: No. The fix itself is the durable guard (DEC-S1), written by implementation.

## Other Release Workflows (delivery's item 4, report only)

- Android (`release-android.yml`): Gradle `assembleDebug`/`assembleRelease` only. No test task, so nothing runs or counts skipped tests; no reference to 781's real-node tests.
- Desktop (`release-desktop.yml`): `pnpm build:electron:*` (guards, typecheck, packaging). No test run.
- Server Docker, application SDK, the Windows workflows: no phone or real-node tests.
- beta.5 agrees: Android `48892893497`, Server Docker `48892893128` and Desktop `48892893038` were `success`; only iOS `48892893115` failed.
- No other workflow has this blind spot.

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| Simulator "api781rel iPhone 17" | Yes | `xcrun simctl delete` | done |
| Fresh clones, logs, smoke folders under `/private/tmp/api781-rel` | Yes | deleted after the evidence was copied | done |
| DerivedData of the two clones (`AutoByteusMobile-*` whose WorkspacePath was in my clone) | Yes | deleted by exact folder | done |
| Throwaway `ZzzRealNodeUITests.swift` | Yes | removed in the clone; never in a worktree or commit | done |
| `validate.sh` | Yes | kept as evidence of the steps | kept |
| My superseded name-list patch and its branch `codex/autobyteus-781-ios-smoke-skip` | Yes | reverted and branch deleted (it had no commits) | done |

## Latest Authoritative Result

- Result: Pass
- Criteria not proven / user-only / accepted risk: none. The runner's own run is the next tag's.
- Evidence decisions requested: none
- Next recipient: delivery (`/delivery_engineer`), direct route
- Notes: docs-sync candidate from implementation: `docs/ios_mobile_access.md:67` names the media real-node classes as outside the smoke, but not `ApplicationsRealNodeUITests` (or the suffix rule).
