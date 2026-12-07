# Re-running the 734 probes against a later iOS build (autobyteus-738, REQ-010)

The PM asked (2026-12-05) to keep the 734 probes runnable for a short pre-submission check of the stable 1.5.15 tag's own iOS build, a separate later Task. This guide says how. Its owner is the Solution Designer of 738; the re-check of 738 used it first, and its corrections (validation report, "Probe Re-run Guide Corrections") are written into the steps below (at delivery).

## Where the probes are

- **Use these:** `tickets/done/ios-1515-demo-fixes-738/evidence/api-e2e/probe-copies/`, the copies the 738 re-check ran on the 1.5.15 (380) build:
  - `Ticket734DemoCheckProbe.swift.probe-copy`: a Team, an Org and a member open; an agent run's Messages; "Back to runs" after a send (D-4, D-3, D-1). It prints `CHECK <name> <true|false>` and `BACK-FRAME` lines. This copy unfolds the Team's members before it opens one; the 734 original does not.
  - `Ticket734DemoWalkProbe.swift.probe-copy`: the whole demo as Apple's reviewer walks it, a full-size screenshot of every screen (iPhone portrait, iPad landscape). Steps are soft (`MISSING <step>`).
  - `Ticket734RealNodeWalkProbe.swift.probe-copy`: the app against a throwaway node (pairing ×2, run list, Files, media, Team and member, New run, node stopped ×3, leave and come back, remove the node).
  - `Ticket738RealNodeReachabilityProbe.swift.probe-copy`: on the same node, typing and sending, then "Back to runs" (D-1), and "Not reachable" on a standalone run and a Team member while the node is stopped (D-2).
  - `ticket-734-node.mjs.probe-copy`: the README's `native-video-node.mjs` plus `/pair`, `/node-stop`, `/node-start` (the real-node probes need these).
  - `start-node.sh.probe-copy`: the node starter (adapt `W`, `OUT` and the secrets path).
  - `name-shots.py.probe-copy`: names exported screenshots `<test>__<shot>.png`.
- Android (same walk in the app's WebView): `../API-08-android/android-walk.mjs.probe-copy` and `cdp.mjs.probe-copy`, with the command in `api-e2e-execution-coverage-report.md`, case API-08.
- The 734 originals stay in `/Users/normy/autobyteus_org/autobyteus-delivery-records/ios-1515-presubmit-734-20261205/logs/`.
- The D-1 keyboard diagnostic of 738 (optional, only to measure the page under the keyboard): `tickets/done/ios-1515-demo-fixes-738/evidence/d1/Ticket738KeyboardDiag.swift.probe-copy` and `Ticket738KeyboardProbe.swift.probe-copy` (it needs a one-line `Ticket738KeyboardDiag.install(on:tag:)` in the two web view controllers; investigation-notes.md, D-1).

The probes are never committed (TESTING.md: untracked probes are removed after use). They go into the validation worktree, run, and come out again.

## Steps

All in a **detached validation worktree of the exact commit or tag** under test (lesson L9), never in the founder's checkout or a ticket worktree. `uptime` first: one heavy run at a time.

1. Worktree and builds:
   ```
   git -C /Users/normy/autobyteus_org/autobyteus-workspace-superrepo fetch origin --tags
   git -C /Users/normy/autobyteus_org/autobyteus-workspace-superrepo worktree add --detach <VW> <tag-or-commit>
   cd <VW> && pnpm install
   autobyteus-ios/scripts/prepare-demo-web.sh --build
   ```
   For the real-node probe also `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web build:mobile-web` (the node serves that `/mobile`). The demo build and the phone bundle both write `autobyteus-web/dist/public`: build the phone bundle **after** the demo build, before any phone probe or real node.
2. Put the probes in (drop `.probe-copy`): the `.swift` files into `autobyteus-ios/AutoByteusMobileUITests/`, the `.mjs` into `autobyteus-web/tests/e2e/ticket-734-node.mjs`. Then `cd autobyteus-ios && xcodegen generate`.
3. Version numbers: the store build's `MARKETING_VERSION` is the tag without its prerelease label, `CURRENT_PROJECT_VERSION` is the `release-ios.yml` run number of that tag (`gh run list --workflow release-ios.yml`). Pass both, so the build under test shows the same numbers as the store build.
4. A simulator of your own: `xcrun simctl create "<ticket> iPhone 17" "iPhone 17"` (and an iPad from `xcrun simctl list devicetypes`). Delete them afterwards by UDID. Before store screenshots set each to en-US, or they come out in the Mac's language: `xcrun simctl spawn <UDID> defaults write -g AppleLanguages -array en-US` and `xcrun simctl spawn <UDID> defaults write -g AppleLocale en_US`.
5. Demo probes (no node, no secrets). Build once and run every probe from that build: the command below with `build-for-testing` in place of `test` (without `-only-testing` and `-resultBundlePath`), then `xcodebuild test-without-building -xctestrun <the .xctestrun under the derived data> -destination … -only-testing:…` per probe.
   ```
   xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -configuration Release \
     -destination "platform=iOS Simulator,id=<udid>" -derivedDataPath autobyteus-ios/build/dd-<ticket> \
     -resultBundlePath <evidence>/demo-check.xcresult "-only-testing:AutoByteusMobileUITests/Ticket734DemoCheckProbe" \
     ENABLE_TESTABILITY=YES IOS_BUNDLE_ID=org.autobyteus.mobile IOS_SHARE_EXTENSION_BUNDLE_ID=org.autobyteus.mobile.share \
     MARKETING_VERSION=<x.y.z> CURRENT_PROJECT_VERSION=<run number> test
   ```
   The same with `Ticket734DemoWalkProbe` on the iPhone and on the iPad (`-resultBundlePath …/demo-walk-iphone.xcresult`, `…-ipad.xcresult`). `ENABLE_TESTABILITY=YES` is required for a Release UI test build; it keeps the optimized Release code.
   - In the demo a Team's members are folded in the run list: a probe that opens a member row taps "Show members of <team>" first (the 738 check probe does). In the walk, `MISSING composer` (a new run's placeholder differs) and, on the iPhone, `MISSING team member` (a Team opens directly on its focused member) are expected.
   - Expected on a build with 738: `CHECK opens <row>` is `true` for all five rows (Daily Assistant, the software engineering team, Product Launch Org, launch lead, solution designer); `CHECK messages-error-shown` is `false` (the probe asks whether the error shows; look at the `agent-run-messages` screenshot for the list); `CHECK back-to-runs-after-send` is `true`; and the `BACK-FRAME` after the send is below the status bar (y ≥ 62 pt on an iPhone 17). On 372 the same probe gave `false` for the Team, Org and member rows and `true` for `messages-error-shown`.
6. Screenshots: `xcrun xcresulttool export attachments --path <xcresult> --output-path <dir>`, then `python3 -I name-shots.py <dir> <named-dir>`. iPad landscape shots come out rotated: `ffmpeg -i <in> -vf transpose=2 <out>` makes them upright for store candidates.
7. Real-node probe:
   - Start the node under `env -i` with an allowlist, its own temp `HOME` and data root, at this Mac's LAN address (a pairing link may not name a loopback host), with `--secrets-file=<mode-600 file outside the evidence>`; see `start-node.sh.probe-copy`. It prints `NATIVE_VIDEO_NODE_READY {…}` with the control port.
   - Run `-only-testing:AutoByteusMobileUITests/Ticket734RealNodeWalkProbe` with `TEST_RUNNER_TICKET734_SECRETS=<secrets file>` and `TEST_RUNNER_TICKET734_CONTROL_PORT=<control port>` on the xcodebuild line (Xcode passes `TEST_RUNNER_*` to the test runner without the prefix).
   - The reachability probe pairs by a link of its own: `curl -X POST 'http://127.0.0.1:<control port>/pair?key=r738'`, then `-only-testing:AutoByteusMobileUITests/Ticket738RealNodeReachabilityProbe` with the same two variables and `TEST_RUNNER_TICKET738_PAIR_KEY=r738`.
   - Stop the node afterwards: `curl -X POST http://127.0.0.1:<control port>/stop`.
8. **Secrets in the evidence:** XCUITest logs every URL it opens, so the one-time pairing links end up in the xcodebuild log and the xcresult database. Redact both before the evidence is kept: in the logs replace `pairing=…`/`pairing%3D…` and the `autobyteus://open?input=…` value with `<redacted>`. In each `*.xcresult/database.sqlite3`, update the text columns the same way (734/738 used a short Python `sqlite3` script with a regex function). Then search the whole evidence folder for `pairing%3DeyJ` and `pairing=eyJ`: no match is the pass condition. Or keep only the exported screenshots and not the xcresult.
9. Clean up: remove the probes from the validation worktree, `xcodegen generate`, delete `autobyteus-ios/build/dd-<ticket>`, the simulators, and your temp files by exact name (never a glob in `/tmp`). Remove the validation worktree when the report is done.

## Never

Nothing on the founder's nodes (8001/50433/8003), his Docker containers or volumes, his Apple account or App Store Connect. No tag, no `release-ios.yml` run. No keys: the probes need none (the node runs a fake runtime without a model).
