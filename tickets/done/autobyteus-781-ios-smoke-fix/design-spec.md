# Design Spec — autobyteus-781 iOS release fix

- Status: Complete (2026-12-12)
- Requirements: [requirements-doc.md](requirements-doc.md) (Approved); evidence: [investigation-notes.md](investigation-notes.md)
- Authorities read: solution-designer skill and its design-principles.md; `DESIGN.md` (one owner per fact; no second copy of a rule); `TESTING.md`; `autobyteus-ios/README.md`
- Classification: `task_size` **Small**, `architectural_risk` **Low**. Evidence: one shell script (about 10 changed lines) and one README paragraph; no product code, no data, no API; the release workflow is unchanged. Escalation trigger: if the derivation needs changes to the release workflow, the Xcode project/test plan, or any test file, return to the Solution Designer.

## Current Owner And Path

`autobyteus-ios/scripts/ios-simulator-smoke.sh` owns which UI tests the simulator smoke runs; `release-ios.yml:211` calls it. Its exclusions are a literal list in the `xcodebuild` call (EV-02).

## Intended Delta

1. **Derive the real-node exclusions** (DEC-S1 (B), REQ-S1/S2). Before the `xcodebuild` call, build a bash array of `-skip-testing` arguments:
   - the two explicit exclusions, unchanged: `AutoByteusMobileUITests/DemoIPadUITests`, `AutoByteusMobileUITests/NativeMediaPlayerUITests`;
   - one `-skip-testing:AutoByteusMobileUITests/<Name>` per class declared in `"$ROOT_DIR"/AutoByteusMobileUITests/*.swift` whose name ends in `RealNodeUITests`, found from the class declarations (e.g. `grep -hoE '^[[:space:]]*(final )?class [A-Za-z0-9_]+RealNodeUITests\b'`, then the name; sorted and unique). Use class declarations, not file names: a class is not always in a file of its name (`DemoIPadUITests` lives in `DemoUITests.swift`).
   - Echo the derived real-node classes (one line, names only) so the run log shows what was left out.
   - Pass the array as `"${SKIP_ARGS[@]}"` in place of the four literal lines. The array is never empty (two fixed entries), so `set -u` with macOS bash 3.2 is safe; do not use `mapfile`/`readarray` (bash 4 only). The script must stay runnable by `/bin/bash` 3.2 and by the runner's bash.
2. **Header comment** (REQ-S4): replace the sentence naming `NativeVideoRealNodeUITests` and `NativeMediaRealNodeUITests` with one that states the convention: every class whose name ends in `RealNodeUITests` needs a real node (its file says how) and the smoke leaves it out by that suffix, so a new real-node class must be named that way. Keep the DemoIPad and NativeMediaPlayer sentences.
3. **README** (REQ-S4): in `autobyteus-ios/README.md`, Simulator smoke paragraph (around line 101), add the same convention in one sentence.

Nothing else changes: the skip check (exit 2), the passed-test check (exit 3), versions, fake node, simulator selection (REQ-S3).

## Use-Case Walk

- UC-S1: tag → `release-ios.yml:211` → script derives {Applications, NativeMedia, NativeVideo}RealNodeUITests + 2 fixed → xcodebuild runs the remaining 9 tests, none skips → exit 0 → TestFlight steps run.
- UC-S2: a new `FooRealNodeUITests` → picked up by the declaration grep → excluded, no script edit. A new gated class that needs something other than a real node and is named otherwise still fails the smoke (exit 2), as today, which is the intended safety of the skip check.
- UC-S3: `-only-testing:` runs from the README are untouched.

## Verification Intent

AC-S1..AC-S4 (requirements doc). AC-S1/AC-S2 need the simulator (API/E2E owns authoritative simulator evidence; implementation may run it as a confidence check). A cheap check of the derivation alone: run the grep/array part under `/bin/bash` 3.2 with `set -euo pipefail` and print the arguments.

## Change Scope

- Modifies: `autobyteus-ios/scripts/ios-simulator-smoke.sh`; `autobyteus-ios/README.md` (one sentence).
- Leaves alone: `.github/workflows/*`, all test files, the Xcode project, `TESTING.md` (its iOS row points to the README, which carries the rule), Android/desktop/server release workflows (no blind spot; report only).
- Follow-ups: none new. The process note (a new iOS UI test class goes through the smoke script before merge) is delivery's proposed release-guide fix, left to the founder.
