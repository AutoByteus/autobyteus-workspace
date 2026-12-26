# Investigation Notes: iOS tests of the release workflow (autobyteus-784, part A)

## Investigation Meta

- Package identifier: `autobyteus-784-ios-release-tests` (first slice of Task autobyteus-784)
- Request / ticket: Task autobyteus-784 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, part A. Parts B and C are a second package, `autobyteus-784-test-fixes`, in its own worktree.
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-ios-release-tests`
- Repository mode: Git
- Task branch: `codex/autobyteus-784-ios-release-tests`
- Base: `origin/personal` at `402992cdf6`
- Finalization target: `origin/personal`
- Bootstrap result: done, no blocker
- Current solution revision: `SR-001`
- Authorities read: `references/requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`, `reality-check.md` (2026-12-26); `TESTING.md`, `RELEASE.md` (iOS and build-only parts)
- Status: causes established, except for one message that did not reproduce (F-4)

## Initial Request And Clarifications

- The user, 2026-12-26: "merge the three test tickets into one and work on that one ticket". Part A goes first because it blocks releases, and may be delivered on its own.
- Wanted: the cause (test timing, simulator start-up on the runner, or a real app fault), and reliable tests that prove as much as before.

## What Runs Today

`release-ios.yml`, job `build-ios` on the hosted runner `xcode-27`: choose the simulator, build, run `AutoByteusMobileCoreTests` and `AutoByteusMobileAppHostedTests` (131 tests), then `scripts/ios-simulator-smoke.sh`, which boots the simulator, starts a fake node on the Mac and runs `AutoByteusMobileUITests` (10 tests). A red job stops the TestFlight upload.

The core tests are the first thing that runs in a simulator that has never been started. Only the later smoke script waits for the boot (`simctl bootstatus -b`).

## Runs Read

The attempts of `release-ios.yml` since 2026-12-18 (`evidence/attempts.tsv`, one row per job; job logs read through the GitHub API).

- 33 jobs were cancelled after 15 minutes with "The job was not acquired by Runner of type hosted even after multiple attempts" (16 build and test, 17 archive), all since 2026-12-22. GitHub had no Mac to give. No test ran. This is not a test fault and no change here can fix it: FU-001.
- 33 different build-and-test jobs ran tests, and 10 of them failed in a test. Their failures, by cause, are F-1 and F-3 to F-6.

## Findings

| ID | Tests | Cause | Established |
| --- | --- | --- | --- |
| F-1 | `AddedNodeFinderTests.testTheLinkIsAskedForWithAJSONPost` (2 jobs) | The simulator is in its first minutes. One of the first network requests stands still for 6 to 45 s in almost every job (`evidence/stalls.txt`), and the test's own limit for an answer is 2 s. Which test the stall hits is chance; only those that expect an answer fail. | Measured; gone when the simulator is booted first (F-7) |
| F-2 | Same test | The test's server answers a POST after the headers, before it has read the body, and closes. With the body still arriving, the request fails: 1,599 of 1,600 when the body is late, 0 of 4,800 when the server reads it first. A second, real race in the test's server. It is not the cause of the recorded 30.9 s failure, which is a time-out. | Reproduced (`evidence/post-body-race/`) |
| F-3 | `AddedNodeUITests` (2 jobs, and once more in the experiment) | The app looks for the computer for 3 s each time the node list shows, and a later answer counts as not found (approved behavior of autobyteus-945). On the runner the answer took about 5 s. The fake node's log shows it answered 200 in the failing look, and the test then waited 60 s for a row that could not come. The app does what it should; the test's machine is slower than the rule allows. | Measured (server log and test log of the same look) |
| F-4 | `DemoUITests` (4 jobs) | `XCUIApplication.launch()` could not start the app. XCTest first ends the app the previous test left running. In all 4 jobs that step was the last one before the failure, and the app was not started. Two messages: "Failed to terminate org.autobyteus.mobile" (after a fixed 60 s) and "does not have a process ID" (after 180 s). Neither limit can be set. | First message reproduced on a private simulator by freezing `runningboardd` for 75 s; the second not reproduced |
| F-5 | `VoiceReplySizeTests.testTenMinutesReachThePageIntact` (1 job) | The empty test page took longer than the 20 s the test allows for "test page ready". | Measured (log) |
| F-6 | Core tests (1 job, 2026-12-18) | "The test runner hung before establishing connection" at the start of a bundle. | Log only |

No failure is a fault of the app.

### F-7. The runner, and what booting first changes

Experiment on the same runner type, never merged (run 51969799260; `evidence/runner-experiment/`): the built tests, then the core tests once and the UI suite three times.

- The machine has 3 cores and 7.5 GB. The load average is 300 to 550 from the simulator's first minutes to the end of the job.
- Two jobs booted the simulator and waited for it before the core tests. In both, no test of `AddedNodeFinderTests` took longer than 0.12 s. Of the 13 different release jobs that ran these tests, 12 had one of 6 s or more.
- Ending the previous app is the step F-4 trips over. In 29 different release jobs, 11 had one that took more than 15 s and 5 more than 60 s (`evidence/terminate-times.txt`). In the 6 UI runs after an early boot the longest was 13.5 s. If booting early changed nothing, that would come up about 1 time in 17.
- `AddedNodeUITests` failed once in those 6 runs, so booting first does not cure F-3.
- One of the two jobs also stopped recording the screen of every UI test. Its times are not clearly better, so the design does not use it.
- When this was written, the other 6 planned jobs had been cancelled for want of a Mac or were not finished, both jobs without any change among them. The comparison is therefore with the release jobs.

### F-8. A failed launch can't be tolerated inside the test

Tried on the private simulator (`evidence/launch-prototype/`): when `launch()` fails, XCTest ends the test there, also with `continueAfterFailure = true`. With the failure marked as expected, the test counts as **passed** without having checked anything (run 5: "passed (63.176 seconds)", 0 failures). That would hide everything the test proves.

A crash of the app at launch does not give either message: the test goes on and fails at the next assertion.

### F-9. Other short waits of the same kind

Waits for something that must come, short enough for a 45 s stall to break them:

- `TinyHTTPListener`: 5 s until its port is open; then it silently goes on with port 0.
- `NodeConnectionFlowTests`: 5 s, seven places.
- `VoiceAudioInputTests`: 5 s, four places.
- The polling loops of `AddedNodeOfferTests` and `VpnGuideTests`: about 2 s.

None has failed yet. `ConnectionValidatorTests` uses 1 s on purpose: it expects no answer.

## Relevant Code

| Path (under `autobyteus-ios/`) | Fact |
| --- | --- |
| `AutoByteusMobileCore/AddedNodeOffer.swift` | `limit` is a constructor argument, 3 s by default. `AddedNodeOfferTests.testALaterAnswerThanThreeSecondsCountsAsNotFound` proves the rule with a held limit, without real time. |
| `AutoByteusMobileCore/AddedNodeFinder.swift` | `timeoutSeconds` is a constructor argument, 3 s by default. |
| `AutoByteusMobile/AppShellCoordinator.swift` 29, 52–80 | Builds both. Debug builds already honour `AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS` (at most 120 s) for the connection check, for the reason that applies here: a slow CI simulator. `AddedNodeUITests` sets it to 60, but the look does not follow it. |
| `AutoByteusMobileCoreTests/Media/TinyHTTPListener.swift` | Used by `AddedNodeFinderTests` and `NodeMediaHTTPTests` (GET only). |
| `scripts/ios-release-contract-check.py` | Pins workflow and smoke script text, and runs the simulator chooser against sample input. |

## Diagnostics

- Experiment branch `codex/autobyteus-784-ios-experiment` (one commit, a push-only workflow): the Solution Designer deletes it.
- Private simulator device `sd784-proto`: the Solution Designer deletes it.
- Nothing was changed in this worktree's source.
- Reproductions to start from: `evidence/post-body-race/` for F-2. For F-3, let `fake-mobile-server.py` answer `GET /rest/remote-access/added-phone` after 5 s: `AddedNodeUITests` then fails today.

## Persisted Data

Not affected.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/attempts.tsv` | Every release job read | Evidence |
| `evidence/stalls.txt`, `core-stalls.py` | First network tests per job (F-1) | Evidence |
| `evidence/terminate-times.txt`, `terminate-times.py` | Time to end the previous app (F-4, F-7) | Evidence |
| `evidence/runner-experiment/` | Experiment and its summaries (F-7) | Evidence |
| `evidence/launch-prototype/` | Forced launch failures (F-4, F-8) | Evidence |
| `evidence/post-body-race/` | Forced late body (F-2) | Evidence |

## Unknowns And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | Why the same step ends with the second message of F-4 in some jobs | Handled the same way as the first; the requirement does not depend on it |
| R-1 | Risk | F-6 can come back | Accepted: seen once, and the early boot removes the most likely reason |
