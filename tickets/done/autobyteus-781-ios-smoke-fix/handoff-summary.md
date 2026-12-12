# Handoff Summary: iOS release fix (autobyteus-781, SR-017, DR-002)

## State

**Delivered into `personal` (see `release-deployment-report.md` › Repository Finalization for the merge and push state). Not tagged and not released**: the PM decided on 2026-12-12 that a second beta is a new release that needs the founder's word (DEC-019 covered `v1.5.16-beta.5` only). The TestFlight build of the phone's Applications feature comes with the next beta the founder asks for.

- `task_size` Small, `architectural_risk` Low, route `Direct Low-Risk` (no architecture review, no code review; API/E2E `API-REV-001` Pass at 96%).
- Ticket branch `codex/autobyteus-781-ios-smoke-fix`, base `7a2d6fab58`, with `origin/personal` `89fd40aa70` merged in (`5e4b69376c`). Folder archived at `tickets/done/autobyteus-781-ios-smoke-fix/`; `tickets/in-progress/` paths in earlier records were true when written.
- Parent ticket: `tickets/done/autobyteus-781-applications-on-phone/` (the phone Applications feature, released as beta `v1.5.16-beta.5` without the iOS build).

## What The Change Does

`v1.5.16-beta.5`'s Release iOS workflow (run 48892893115) failed: the simulator smoke (`autobyteus-ios/scripts/ios-simulator-smoke.sh`) ran this ticket's gated real-node class `ApplicationsRealNodeUITests`, its four tests skipped (they need a node started by a script), and the smoke exits 2 on any skipped test; so no TestFlight build was made. The fix, in two files:

- `autobyteus-ios/scripts/ios-simulator-smoke.sh`: the real-node classes it leaves out are derived from the class declarations whose names end in `RealNodeUITests` (today `ApplicationsRealNodeUITests`, `NativeMediaRealNodeUITests`, `NativeVideoRealNodeUITests`), one `-skip-testing` each, and the run log prints which ones. `DemoIPadUITests` and `NativeMediaPlayerUITests` stay named exclusions. The exit-2 check on skipped tests and the exit-3 check on the two required tests are unchanged. No class name is left in the script, so a new real-node class needs only the suffix.
- `autobyteus-ios/README.md`: the convention, next to the Simulator smoke description (the script header says the same).

No product code, no data, no API, no workflow file changed.

## Verification

Evidence judged **sufficient**; no user check needed. I opened the three API/E2E evidence files, not only the report:

- `API-S0-tag-smoke-reproduced.txt` (fresh clone of the tag): the four `ApplicationsRealNodeUITests … Test skipped` lines, `Executed 13 tests, with 4 tests skipped`, `Simulator smoke failed: UI smoke tests were skipped.`, exit 2: the runner's failure reproduced locally, and the contract check passes on that tree (so it could not catch it).
- `API-S1-fix-release-steps-and-smoke.txt` (fresh clone of the fix, the job's commands in order, every one exit 0): the smoke prints `leaves out the real-node UI test classes: ApplicationsRealNodeUITests NativeMediaRealNodeUITests NativeVideoRealNodeUITests`, passes five `-skip-testing` arguments including DemoIPad and NativeMediaPlayer, runs 9 tests (the two required ones among them: `testFakeNodeOpensAndRestoresWithFakeMobileMarker`, `testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent`), `Smoke UI tests: executed and passed without skips`.
- `API-S2-throwaway-real-node-class-left-out.txt`: a throwaway `ZzzRealNodeUITests` (one `XCTSkip`) was compiled into the UI test target (`SwiftCompile … ZzzRealNodeUITests.swift (in target 'AutoByteusMobileUITests')`) and left out by the suffix with the script untouched; 9 passed, 0 skipped, exit 0; the file was removed and never committed.

AC-S1..AC-S4 are proven (table in `release-deployment-report.md` › Verification). After merging the base, the two sides do not meet (the base changed server, web and records files, none of iOS); the static checks on the merged tree pass (`evidence/delivery/RR-1-ios-static-checks.log`: `bash -n`, the class derivation, `ios-release-contract-check.py`, no class name in the script).

## Accepted Risks And Not Tested

- No `DEC-*` row accepts an unverified criterion.
- The release runner itself (Xcode 27.2, then the TestFlight upload) has not run the fix: API/E2E used Xcode 26.1.1 on its own simulator. The next tag's Release iOS run is that proof (beta.5 was not re-dispatched, by decision).
- The iOS job's demo web build (`prepare-demo-web.sh --build`, a build of `autobyteus-web`) was not rerun on the integrated state: the base's web changes (autobyteus-770: settings/extensions screen, localization, a type) are not on this fix's side. It runs on the next tag.
- A real-node class not named `…RealNodeUITests` still fails the smoke (exit 2), as designed and documented.

## Proposed Guide Fixes

See `release-deployment-report.md` › Proposed Guide Fixes (one `TESTING.md` sentence; the file is the founder's).
