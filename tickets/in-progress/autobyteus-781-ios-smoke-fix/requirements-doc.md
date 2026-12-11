# Requirements — autobyteus-781 iOS release fix

- Status: **Approved** (Solution Designer, within the direction; 2026-12-12)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), through `/delivery_engineer` (run `delivery_engineer_3e4c7240084847fc911da57e70349f15`), inside ticket autobyteus-781, no new Task
- Parent requirements: `tickets/done/autobyteus-781-applications-on-phone/requirements-doc.md` (DEC-019: the full release, including the iOS TestFlight upload, is part of 781)
- Evidence: [investigation-notes.md](investigation-notes.md)

## Request (delivery's words)

Fix `autobyteus-ios/scripts/ios-simulator-smoke.sh` so 781's `ApplicationsRealNodeUITests` does not run in the simulator smoke, with a header-comment sentence; add one small durable guard ("**you decide** between a check that every `*RealNodeUITests` class is skipped by the smoke script, or skipping by a gate instead of a name list"); report whether Android or desktop release scripts have the same blind spot ("report, do not widen"); merge to `personal`. "No new tag from me; no re-dispatch of the iOS workflow for beta.5; the next tag carries the fix." Work in a new branch off `origin/personal` (`7a2d6fab58` or newer).

## Use Cases

| ID | Use case | Status | Basis |
| --- | --- | --- | --- |
| UC-S1 | A release tag runs Release iOS; the simulator smoke runs every UI test that needs only the fake node, none skips, and the TestFlight upload proceeds | In scope (restores DEC-019's iOS part for the next tag) | EV-01, EV-05 |
| UC-S2 | A developer adds a UI test class that needs a real node, names it `…RealNodeUITests`; the smoke leaves it out without anyone editing the script | In scope (the durable guard) | EV-02, EV-04 |
| UC-S3 | A tester runs a real-node class on its own with `-only-testing:AutoByteusMobileUITests/<Class>` against its node script | Preserved | `autobyteus-ios/README.md` |

## Requirements

| ID | Requirement | AC |
| --- | --- | --- |
| REQ-S1 | The simulator smoke does not run `ApplicationsRealNodeUITests`, nor any other class that needs a real node | AC-S1 |
| REQ-S2 | Which classes need a real node is stated once, by the class name suffix `RealNodeUITests`; the smoke derives its exclusions from the test sources, not from a second hand-kept list of them | AC-S2 |
| REQ-S3 | The smoke's other behavior is unchanged: it still excludes `DemoIPadUITests` and `NativeMediaPlayerUITests` by name, still fails (exit 2) on any skipped test, still requires the two named tests to pass | AC-S3 |
| REQ-S4 | The convention is written where the smoke is documented (script header, `autobyteus-ios/README.md` Simulator smoke) | AC-S4 |

## Acceptance Criteria

- **AC-S1:** On `iPhone 17` simulator at the fix commit, `autobyteus-ios/scripts/ios-simulator-smoke.sh <dir>` exits 0; its log shows no skipped test and no `ApplicationsRealNodeUITests` test case.
- **AC-S2:** Adding a throwaway class `ZzzRealNodeUITests` (one test that throws `XCTSkip`) to the UI test folder, without touching the script, still gives exit 0, and the class is not run (checked once, then removed; not committed). The script contains no `RealNodeUITests` class name.
- **AC-S3:** The script's xcodebuild invocation still carries `-skip-testing:AutoByteusMobileUITests/DemoIPadUITests` and `…/NativeMediaPlayerUITests`; the skip check (exit 2) and the passed-test check (exit 3) are unchanged.
- **AC-S4:** The header comment and the README say: a UI test class that needs a real node is named `…RealNodeUITests` and the smoke leaves it out by that suffix.

## Scope Guardrail

- Out of scope: re-running or re-tagging beta.5 (delivery's direction); Android, desktop and server workflows (report only: none has this blind spot, investigation notes); making release workflows run more tests; changing any test's content; the gated test `ApplicationsRealNodeUITests` itself.
- Preserved: every test the smoke runs today; the real-node classes' own run path (UC-S3).

## Decisions

| ID | Question | Options | Decision | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-S1 | The durable guard (delivery: "you decide") | (A) keep the name list and add a check that every `*RealNodeUITests` class is in it; (B) derive the exclusions from the `RealNodeUITests` suffix in the test sources | **(B).** (A) keeps two copies of the same fact and still fails only when the smoke runs (in practice the release), just with a clearer message, so the next missed class still blocks a release. (B) removes the copy: one fact, stated by the class name the three existing classes already use (EV-04), so the failure cannot recur for a real-node class. A class that needs something else (an iPad, a special fake node) stays an explicit, commented exclusion, as today | Solution Designer | Decided |

## Approval

Within the direction (the PM's request through delivery; DEC-019); no `Needs user` decision. Approved by the Solution Designer, 2026-12-12; the PM is informed in the handoff.
