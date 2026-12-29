# Handoff Summary: autobyteus-784, part A (flaky iOS tests in the release workflow)

- Ticket: `autobyteus-784-ios-release-tests`. Task size `Medium`, architectural risk `Low`, direct route (architecture and code review `N/A — not applicable`).
- State: verified from the evidence, brought up to date with `origin/personal` `6da057ab33`, finalized without a release.

## What changed

- The release's iOS job waits until the simulator has finished booting before its first test.
- Tests that wait for something that must happen now allow 60 s; the tests' own HTTP server reads a request completely before it answers.
- A UI test that XCTest could not even start runs once more in the same job, and the job summary names it. Any other failure, and a second failure, stays red.
- The app users get behaves as before: the only app-code change is in Debug builds, which the tests use.

## Verification

- Five build-only release runs in a row on GitHub's Mac, all `build-ios` green, on `d3582442b9`; iOS and workflow files of the merged tree are identical to it.
- Each planted fault still fails its test; each forced slow condition fails at the old base and passes now.
- On the merged tree: the demo was rebuilt and 10 of 10 iOS UI tests passed on a new simulator with no second run; the cheap gates, both typechecks and `codegen:check` passed.

## Not covered

- The second run has never happened on GitHub's Mac, because no launch failed there in those runs. It ran locally with real XCTest. If a real second run fails, the job is red, as before.
- Not run, outside this change: archive and upload jobs, the voice input tests on the runner (FU-003), the UI classes the job leaves out (iPad, native media player, real nodes).
- GitHub can still give no Mac for the job (FU-001, urgent, already sent to the Project Task Manager).

## Release

Not released; none was asked for. The change takes effect on the next release tag cut from `personal`. Until then nothing is different for releases already tagged.

## Follow-ups

`follow-ups.md`: FU-001 (sent 2026-12-26), FU-002 and FU-003 (not sent yet).
