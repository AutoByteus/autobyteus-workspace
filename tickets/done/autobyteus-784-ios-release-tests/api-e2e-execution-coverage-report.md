# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1, implementation handoff IR-001
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: (1) the five runs were sequenced around the release `v1.5.21-beta.16` on the Solution Designer's word, so that the release's jobs went first; one run of mine (51997186710) was cancelled before it got a Mac; the application restarted while run 5 was queued and its guard was started again. (2) API-04 got a seventh real log, from a release build that failed during the round. (3) A timing measure was added to API-01's evidence during the run.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-ios-release-tests/tickets/in-progress/autobyteus-784-ios-release-tests/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `d3582442b9` | macOS 26.7.5 (the founder's Mac, shared) | Python 3.9.6, node 22.23.1; stand-ins for xcodebuild and xcrun in API-04 | Logs of past release jobs as input |
| ENV-2 | `d3582442b9` | macOS 26.7.5 | Xcode 26.1.1, iOS 26.1 simulator `ab784-e2e` (iPhone 17, this run's own) | Fake node on 127.0.0.1:29877 |
| ENV-3 | `d3582442b9` | GitHub hosted `xcode-27` Mac, one per job | Xcode 27.2, the workflow's own simulator | `release-ios.yml` started by hand on the ticket branch with `publish_app_store_connect=false` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, REQ-001 to REQ-005 | GitHub hosted Mac, the whole `build-ios` job | `gh workflow run release-ios.yml --ref codex/autobyteus-784-ios-release-tests -f publish_app_store_connect=false`, five times, one after another | ENV-3 | `Pass` | `API-01-series.log`, `API-01-run1-51988927843.log`, `API-01-run2-51993250336.log`, `API-01-run3-52000380126.log`, `API-01-run4-52004035677.log`, `API-01-run5-52008457105.log`, `API-01-terminate-times.log` | In the series log, five `success | steps run 17` rows and one `cancelled | steps run 0 | runner none`; in each run log `Build And Test iOS App: success`, `135 tests; passed 131, failed 0, skipped 4`, `10 tests; passed 10, failed 0, skipped 0`, `second run of a UI test: 0 line(s)` | The four skips are `AuthorizedMediaLoader` (1) and `VoiceAudioInput` (3, FU-003). Longest end of the previous app 17.1 s (XCTest's limit 60 s). Also the fresh-start proof for the changed workflow and scripts |
| API-02 | UC-001; AC-002 | Runner logs of API-01 | From each job log: the time the boot step finished and the time the first core test started | ENV-3 | `Pass` | the five `API-01-run*.log` | `AC-002: first boot finished …; first core test line …; BOOT FIRST` in all five | `bootstatus` answers `Device already booted, nothing to do.` when the boot had completed; the smallest gap between boot and first core test was 4 min 3 s (run 3) |
| API-03 | UC-001; QR-001 | Job durations | `gh api .../runs/<id>/jobs` for the series and the recent release tags | ENV-3 | `Pass` | `API-01-series.log` | the five `success` rows: 33.4, 29.7, 25.8, 29.4, 27 min; `GitHub's default of 360 minutes applies` | Recent release tags took 21.6 to 37.3 min. No run needed a second UI run |
| API-04 | UC-003, UC-002; AC-006, AC-007 | Log check and smoke script, real runner logs | `python3 -I API-04-real-log-probe.py <worktree> <downloaded logs>` | ENV-1 | `Pass` | `API-04-real-past-logs.log`, `API-04-real-log-probe.py` | `RESULT: PASS` (twice); five launch logs: `2 UI runs`, exit 0 when the second passes and 65 when it fails; two assertion logs: `1 UI run(s)`, exit 65 | Seven failed jobs of 2026-12-23 to 2026-12-26. The seventh is `v1.5.21-beta.16`'s first build attempt today (base code): one `Failed to terminate` in `testTryDemoThenLeaveDemoThenColdLaunch`, 9 of 10 UI tests passed |
| API-05 | UC-003; REQ-005 | Real XCTest: each UI test alone after the suite | `API-05-each-test-alone.sh` | ENV-2 | `Pass` | `API-05-each-test-alone.log`, `API-05-each-test-alone.sh` | `tests that did not pass alone: 0` | Whole suite `Executed 10 tests, with 0 failures` |
| API-06 | UC-003, UC-002; AC-006, AC-007 | Contract check | Reused IMP-01 | — | `Pass` | — | — | Source unchanged since `233a98ba87`; also run by every job of API-01 |
| API-07 | UC-001; AC-003 | Unit tests, test server | Reused IMP-03 | — | `Pass` | — | — | Since its commits only `AddedNodeFinderTests.tearDown` after a failed server start and one sample line of the contract check changed |
| API-08 | UC-001; AC-004 | Simulator UI | Reused IMP-04 | — | `Pass` | — | — | Code it exercises unchanged since `ffc3dbf596` |
| API-09 | UC-004; AC-005 | Release and debug apps | Reused IMP-05 | — | `Pass` | — | — | Same |
| API-10 | UC-002; AC-008 | Planted faults | Reused IMP-06 | — | `Pass` | — | — | Same |
| API-11 | UC-003; AC-006 | Real XCTest launch failure | Reused IMP-07 | — | `Pass` | — | — | Same |
| API-12 | UC-001; REQ-002 | Voice input tests | Reused IMP-08 | — | `Pass` | — | — | Its commit is the source head |
| API-13 | Repository gates | Repository | `pnpm check:test-catalog`, `node --test scripts/test-catalog/catalog.test.mjs`, `python3 scripts/check_repository_artifact_hygiene.py`, `python3 scripts/check_licensing.py`, `scripts/check_secrets.sh origin/personal..HEAD` | ENV-1 | `Pass` | `API-13-catalog.log`, `API-13-gates.log` | `Repository artifact hygiene check passed.`, `Licensing is consistent.`, `66 groups … OK`, `# pass 17`, `secret gate: PASS` | Run on `4e2b74cf2b`, which holds these documents and the evidence; the secret gate and hygiene check were repeated on the final commit |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (five `build-ios` jobs in a row green; a job never given a Mac does not count; a test that ran again is named) | Yes | API-01 | `Proven`: runs 51988927843, 51993250336, 52000380126, 52004035677, 52008457105, all on `d3582442b9`. 51997186710 was never given a Mac. No test ran again, so there is none to name | — |
| AC-002 (boot finished before the first core test, same runs) | Yes | API-02 | `Proven` in all five | — |
| AC-003 (body held back, answer after 10 s: pass; fail at the base) | Yes | API-07 | `Proven` (reused, forced locally) | — |
| AC-004 (added computer answering after 5 s: passes; fails at the base) | Yes | API-08 | `Proven` (reused, forced locally) | — |
| AC-005 (without the switch and in a release build, an answer after 3 s counts as not found) | Yes | API-09, API-01 | `Proven`; `testALaterAnswerThanThreeSecondsCountsAsNotFound` also runs in the core tests of every job | — |
| AC-006 (only launch failures lead to another run, and only of those tests; an automated check in the workflow) | Yes | API-06, API-04, API-11 | `Proven`: the check's ten log shapes cover each the criterion names and ran in all five jobs; five real launch-failure logs and two real assertion logs | — |
| AC-007 (the other run fails, or a test in it is skipped or missing: red) | Yes | API-06, API-04 | `Proven` | — |
| AC-008 (each of four planted faults fails the test that proves it) | Yes | API-10 | `Proven` (reused) | — |
| QR-001 (the job stays within its time limit, second run included) | No | API-03 | `Proven`: 25.8 to 33.4 min against 360. No run needed a second run. The whole ten-test UI run took 367 to 482 s in these jobs, and a second run runs only the tests that never started | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 98% | API-01 to API-04, API-06 to API-10 | QR-001 with a second run is arithmetic. Five green runs alone are weak evidence (DEC-004); the causes were also proven by force | More runs, at the cost of scarce Macs |
| Changed-boundary execution directness | 75% | 92% | API-01, API-02, API-05, API-11 | The second UI run has never happened on GitHub's Mac with real XCTest: no launch failed in five runs. There its script branch runs only with stand-ins (contract check); with real XCTest it ran here (API-11) | The next real launch failure on the runner. A forced one would not be the same fault |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-01, API-04, API-11 | A newer Xcode may word the launch failures differently; the job is then red as today | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | API-01 | Started by hand on a branch, not by a tag; the base has moved since (Notes under the result) | The first release after the merge |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | API-04, API-06, API-07, API-10, API-11 | As the second row | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | API-01, API-05, API-08, API-09 | The UI classes `build-ios` leaves out (iPad, native media player, real nodes) were not run; no screen changes | — |
| Durable regression coverage quality and relevance | 95% | 95% | API-06, API-10, API-01 | The check's log samples are written by hand; real logs agreed with them (API-04) | — |

- Overall post-repository confidence: 84% (the runner, Xcode 27.2 and the workflow's step order had not been executed)
- Overall final confidence: 95.0%
- Calculation method: simple average of the seven categories (665 / 7)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the second UI run has not yet happened on GitHub's Mac. If it fails there, the job is red, as today.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Other` — build-only runs of the release workflow on GitHub's hosted Mac
- Confidence gap or residual risk it addresses, and the expected gain: AC-001 and AC-002 exist only on the runner. The change is about that Mac's speed, its simulator's boot and Xcode 27.2, none of which this computer has.
- Browser validation needed, and why or why not: no; no web or desktop surface changes.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| xcodebuild and xcrun (API-04, contract check) | Stand-ins that replay a given log and exit code | A chosen launch cannot be made to fail on demand | What real XCTest does around the rule is covered by API-05 and API-11 |
| The node the iOS app connects to | The project's `scripts/fake-mobile-server.py` | It is the project's fixture for these tests | None for this change |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Simulator `ab784-e2e`, fake node on 29877 | `Yes` | Deleted and stopped by the script's exit trap | Gone (no `ab784-e2e` device, port free) |
| Remote branch `codex/autobyteus-784-ios-release-tests` at `d3582442b9` | `Yes` | Pushed so that the workflow could run; left for delivery | Present; nothing was published or uploaded (`Publish requested: false`, publish jobs skipped) |
| Background starter and guard scripts | `Yes` | Ended with their runs | None running |
| `/tmp/ab784-e2e` (downloaded logs, scripts, scratch) | `Yes` | Deleted after the evidence was written | Deleted |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes:
  - **Releases keep failing until this is merged.** `v1.5.21-beta.16`'s first build attempt failed today on one `Failed to terminate` launch failure, one of the faults this ticket handles (API-04). Its second attempt passed.
  - **Base moved.** When the runs ended, `origin/personal` was at `6da057ab33`, 105 commits past the ticket's base `402992cdf6`, with no changed file in common with the ticket. It changes `autobyteus-web` sources, `demo/graphql/definitions.ts` among them, that go into the demo build the iOS UI tests drive.
  - Not tested, outside this change: the archive and upload jobs (no release without the user's word), `VoiceAudioInputTests` on the runner (FU-003), the UI classes `build-ios` leaves out.
  - GitHub can still give no Mac (FU-001): a release build waited 10 minutes for one today.
