# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `handoff.md`, `follow-ups.md`, the investigation's files under `evidence/`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable` (direct route)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001, direct route (`Medium` / `Low`)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A right app must pass `build-ios` on the hosted `xcode-27` Mac, and a real fault must still stop it (REQ-001 to REQ-006). Six changes: boot the simulator before the core tests; 60 s for anything that must happen; the test server reads the whole request; the added-computer look takes the UI test's limit for a stand-in computer in debug builds only; a UI test XCTest never got started runs once more; the contract check proves the boot order and that rule.

This round owns: AC-001 (five `build-ios` jobs in a row), AC-002 on the runner, QR-001. AC-003 to AC-008 were proven locally by implementation (IMP-01 to IMP-08).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): under UC-003, "the test that runs again is any one of the ten, on a simulator where the whole suite has already run" (API-05); IMP-07 showed it for one test.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): running every failed test again until it passes; a real phone needing more than 3 s (Unclear).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | REQ-001 to REQ-004, investigation F-1 to F-7 | Prove on the real runner: five runs |
| UC-002 | Passing through | REQ-006 | A real fault still keeps the job red: planted faults (reuse), real past failure logs |
| UC-003 | Changed | REQ-005, F-4, F-8 | Only a never-started test runs again, once, reported |
| UC-004 | Passing through | REQ-004 | Release and plain debug builds keep 3 s |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | No | No screen changes | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | Release workflow step order, simulator boot, the smoke's second run | Contract check with stand-ins for Xcode (IMP-01), local runs (IMP-02, IMP-07) | The hosted 3-core Mac, Xcode 27.2 | GitHub build-only runs |
| Persisted-data transition | No | Not Affected | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | XCTest's launch messages; GitHub runner | Sample logs in the contract check | Real runner log wording | Real past runner logs (API-04) |
| iOS app (debug-only code) | Yes | `AppShellCoordinator.makeAddedNodeOffer` | IMP-04, IMP-05 | None material | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-ios-release-tests`, branch `codex/autobyteus-784-ios-release-tests` at `d3582442b9`
- Project type and runtime stack: Swift iOS wrapper (XcodeGen), shell and Python CI scripts, GitHub Actions
- Project testing guideline path(s): `TESTING.md` (root), `autobyteus-ios/README.md`; `TEST-CATALOG.md`. No closer `TESTING*.md`.
- Conflicting, missing, or unclear project instructions: none. `RELEASE.md` "Build-only release run" requires the run on the ticket branch for a release-workflow change; the iOS command is in the upstream package, not in `RELEASE.md`.
- Changed build-input paths: `.github/workflows/release-ios.yml`, `autobyteus-ios/scripts/**`. Fresh-start proof = API-01: the runner clones the commit, installs from the frozen lockfile and runs the job's commands in order.
- Required environment variables or secrets available: `N/A` (build-only run needs none)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `.github/workflows/release-ios.yml` | The gate under test | `publish_app_store_connect` defaults to false; the publish jobs need `publish_requested == 'true'`. `build-ios` has no `timeout-minutes` (GitHub's 360 min). `build-ios` checks out the branch by name: push nothing while runs are queued or running. One concurrency group per ref keeps only one pending run. |
| `RELEASE.md` "Secret Gate" | Before the first push | `scripts/check_secrets.sh origin/personal..HEAD` |
| `TESTING.md` | Rules, fresh start, evidence | Own simulator; one heavy run at a time; a red run is diagnosed, not repeated |
| `autobyteus-ios/README.md` | Local build and smoke | `prepare-demo-web.sh --build`, `generate-project.sh`, `ios-simulator-smoke.sh <dir>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| GitHub runs | — | `git push origin HEAD:refs/heads/codex/autobyteus-784-ios-release-tests` (the upstream is `origin/personal`: never a bare push), then `gh workflow run release-ios.yml --ref codex/autobyteus-784-ios-release-tests -f publish_app_store_connect=false` | 25 to 50 min each, one after another | `gh run view` | Nothing to clean; artifacts expire in 14 days |
| Private simulator (API-05) | worktree | `xcrun simctl create` | macOS, Xcode 26.1.1 | `boot-ios-simulator.sh` | Delete the device I created |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Fake node | `scripts/fake-mobile-server.py` (the smoke starts it) | Loopback only | Stopped by the smoke's trap |
| Past failed runs' logs (API-04) | `gh api .../artifacts/<id>/zip` | Downloaded into `/tmp/ab784-e2e`, treated as data | Excerpts in `evidence/`; downloads deleted |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`

## Independent Group Pick

Not blind: the sender asked me to start with the implementation handoff and I read all of it, its Test Impact Plan too, before writing this pick. The pick below is taken from the catalog and `git diff --name-only 402992cdf6..HEAD`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `ios-app` | Every changed app, test and script file is under `autobyteus-ios/` | — |
| `build-release` | A release workflow changes | — |
| `others` | Every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `ios-app` | Both | Runs whole on the runner (core, hosted, UI) in API-01; forced cases reused |
| `build-release` | Both | `test_install_from_lockfile.py` reads every workflow: reuse IMP-01. No other test reads `release-ios.yml` or an iOS script (`git grep`) |
| `others` | Both | Only `scripts/test-catalog/catalog.test.mjs` mentions iOS or workflow paths: run it with the catalog check (API-13). The server, harness and `autobyteus-ts` files of the group read nothing this diff touches, so they cannot fail from it: not run |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `scripts/ios-release-contract-check.py`, `ios_ui_test_rerun_contract.py` | Boot order; sample logs; the real smoke script with stand-ins | REQ-001, REQ-005; AC-006, AC-007 | Still Valid | Read; IMP-01 planted faults | Runs first in every `build-ios` job |
| `AutoByteusMobileCoreTests`, `AutoByteusMobileAppHostedTests` | Core logic, transport policy; waits now 60 s | REQ-002, REQ-003 | Still Valid | Diff read: no assertion removed or weakened | API-01 |
| `AutoByteusMobileUITests` | Ten smoke journeys; ready waits now 60 s | REQ-002, REQ-004, REQ-006 | Still Valid | Diff read | API-01 |
| `VoiceAudioInputTests` | Microphone lifecycle | REQ-002 | Still Valid | Skipped in `build-ios` (FU-003) | Reuse IMP-08 |
| `scripts/tests/test_install_from_lockfile.py` | Every workflow installs from the lockfile | — | Still Valid | IMP-01 | Reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-06 | UC-003, UC-002; AC-006, AC-007 | `UC-*, as written` | Contract check | Reused | IMP-01 | `233a98ba87`; only ticket documents changed since. Also runs on the runner inside API-01 |
| API-07 | UC-001; AC-003 | `UC-*, as written` | Unit tests, test server | Reused | IMP-03 | Since then only `tearDown` after a failed server start and a sample line changed |
| API-08 | UC-001; AC-004 | `UC-*, as written` | Simulator UI | Reused | IMP-04 | `ffc3dbf596`; later commit changes a contract sample only |
| API-09 | UC-004; AC-005 | `UC-*, as written` | Release and debug apps | Reused | IMP-05 | Same |
| API-10 | UC-002; AC-008 | `UC-*, as written` | Planted faults | Reused | IMP-06 | Same |
| API-11 | UC-003; AC-006 | `UC-*, as written` | Real XCTest launch failure | Reused | IMP-07 | Same |
| API-12 | UC-001; REQ-002 | `No user sequence` | Voice input tests | Reused | IMP-08 | `233a98ba87`, the source head |
| API-13 | Repository gates | `No user sequence` | Repository | Existing Test | catalog check and its test, hygiene, licensing, secret gate on the final commit | Evidence files are new tracked paths |
| API-04 | UC-003, UC-002; AC-006, AC-007 | `UC-*, as written` | Log check and smoke script against real runner logs | Temporary Probe | The UI-test logs of past failed release jobs (and, added when it failed during the round, of `v1.5.21-beta.16`'s first build attempt), fed to `ios-ui-tests-not-started.py` and to the smoke with stand-ins for Xcode | The samples in the contract check were written by hand; the CI logs expire and are large, so not durable |
| API-05 | UC-003; REQ-005 | `UC-*, as written` | Real XCTest, each UI test alone after the suite | Temporary Probe | Private simulator: the whole suite once, then `-only-testing` for each of the ten | A probe of the second run's precondition; the runner cannot be made to fail a chosen launch |
| API-01 | UC-001; AC-001 (REQ-001 to REQ-005) | `UC-*, as written` | GitHub runner, whole `build-ios` job | Journey | Push the branch; five build-only runs in a row. Added during the runs: from the same job logs, how long XCTest took to end the previous app (the step of F-4) | The criterion itself; also the fresh-start proof and `RELEASE.md`'s build-only run |
| API-02 | UC-001; AC-002 | `UC-*, as written` | Runner logs | Journey | From API-01's job logs: boot finished before the first core test | — |
| API-03 | UC-001; QR-001 | `No user sequence` | Job durations | Temporary Probe | Durations of API-01's jobs against the limit and recent releases | A measurement |

- Test progress log needed: `Yes`

### Reality Checks

None: every case follows a listed use case as written, or is a build, suite or measurement.

## Durable Coverage To Add

None planned. A difference between the real runner logs (API-04) and the contract check's samples would add one.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order and commands: secret gate, push by explicit refspec, one run at a time. During the release `v1.5.21-beta.16` (Solution Designer's word): a run starts only when the release's macOS job has its Mac, and is cancelled if a release job has to wait behind it.
- Environment choices that materially affect the run: `publish_app_store_connect=false`, always.
- Health / readiness checks: the run's `Publish requested: false`; the publish jobs `skipped`.
- Seed data / fixtures: none.
- Test identities, authentication, permissions, or session state: `gh` sign-in already present.
- Requirement-linked journeys or scenarios: API-01 to API-03.
- DOM, screenshot, log, API, process, or other evidence to capture: per job the log excerpt (boot, counts, skips, warnings, checked-out SHA), annotations, job summary, duration.
- Owned processes and temporary state to clean up: `/tmp/ab784-e2e`, the private simulator of API-05.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The publish jobs (archive, upload) | No release without the user's word; the change does not touch them | None from this change | No | — |
| `VoiceAudioInputTests` on the runner | The job does not grant the microphone | Their new limits are proven locally only | No | FU-003 |
| UI classes `build-ios` leaves out (iPad, native media player, real nodes) | Outside the scope guardrail | None from this change | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: push nothing to the branch while a run is queued or running, so every job builds the same commit.
