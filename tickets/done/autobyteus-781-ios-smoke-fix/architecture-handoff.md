# Handoff — autobyteus-781 iOS release fix (Architecture Design Complete, Small / Low)

- Package: autobyteus-781, SR-017. No new Task: the PM's route through `/delivery_engineer` (run `delivery_engineer_3e4c7240084847fc911da57e70349f15`).
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-781-ios-smoke-fix`, branch `codex/autobyteus-781-ios-smoke-fix`, base `origin/personal` `7a2d6fab58`, finalization target `personal`.
- Documents (all in `tickets/in-progress/autobyteus-781-ios-smoke-fix/`): `requirements-doc.md` (Approved, within the direction), `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`.
- Route: direct implementation (`task_size` Small, `architectural_risk` Low; handoff rule for Small/Medium + Low). Implementation self-checks and API/E2E's simulator validation still apply.

## Original request (delivery, on the PM's route)

Release iOS for `v1.5.16-beta.5` failed: the simulator smoke ran 781's gated `ApplicationsRealNodeUITests` (4 skips → "UI smoke tests were skipped.", exit 2), so TestFlight never ran. Fix the smoke script with a header-comment sentence plus ONE small durable guard (Solution Designer decides which); report Android/desktop (report, do not widen); merge to `personal`. "No new tag from me; no re-dispatch of the iOS workflow for beta.5; the next tag carries the fix." New branch off `origin/personal`.

## What to build (design-spec.md, Intended Delta)

1. In `autobyteus-ios/scripts/ios-simulator-smoke.sh`, replace the four literal `-skip-testing` lines with an array: `DemoIPadUITests` and `NativeMediaPlayerUITests` fixed, plus every class declared in `AutoByteusMobileUITests/*.swift` whose name ends in `RealNodeUITests` (from class declarations, not file names). Print the derived names. Bash 3.2 compatible (no `mapfile`); keep `set -euo pipefail` safe.
2. Header comment: state the `…RealNodeUITests` convention in place of the two named real-node classes.
3. `autobyteus-ios/README.md` Simulator smoke paragraph: one sentence with the same convention.

Unchanged: the skip check (exit 2), the passed-test check (exit 3), workflows, tests, Xcode project.

## Acceptance

AC-S1..AC-S4 in requirements-doc.md: smoke exits 0 with no skip and no `ApplicationsRealNodeUITests` case; a throwaway `ZzzRealNodeUITests` is left out without a script edit (not committed); the two fixed exclusions and both checks unchanged; the convention written in header and README.

## Constraints

Isolated simulator and the script's own fake node only; no real node of the founder's, no secret printed, logged or sent; no tag, no workflow dispatch; do not touch autobyteus-782.

## Report for delivery (Android / desktop blind spot)

None. Android release only assembles (no tests; 781 changed nothing in Android). Desktop and server release workflows run no test suites, so a gated real-node test cannot skip-fail there (investigation-notes.md EV-06/EV-07).

## Open items

- API/E2E's fresh-start reproduction (asked by delivery) reports to the Solution Designer; recorded in SR-017 when it arrives.
- Process note (a new iOS UI test class is run through the smoke script before merge): delivery's proposed release-guide fix, left to the founder.

## Route recorded

2026-12-12: sent to `/implementation_engineer` (run `implementation_engineer_724a29b91484434fb37ad42655086523`) by the Small/Medium + Low handoff rule.
