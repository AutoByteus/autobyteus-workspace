# Implementation Revision Record — autobyteus-781 iOS release fix

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` SR-017 (Small/Low, direct), round 1 | N/A | `Initial Baseline` | SR-017 | Implemented; to API/E2E |

## Revision Entries

### IR-001 — Derive the smoke's real-node exclusions from the `RealNodeUITests` suffix

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/autobyteus-781-ios-smoke-fix/design-spec.md` and `architecture-handoff.md` (SR-017), round 1.
- Triggering finding IDs: N/A. The cause is the failed Release iOS run for v1.5.16-beta.5 (4 skips, exit 2), in `investigation-notes.md`.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: the smoke script leaves out every `…RealNodeUITests` class found from the class declarations, plus the two fixed exclusions. The header comment and the README state the convention. Derivation checks pass under bash 3.2; the simulator run is left to API/E2E.
- Related solution revision IDs: SR-017.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation handoff of this fix round.
- Approved behavior or requirement IDs affected: UC-S1, UC-S2 (UC-S3 preserved); REQ-S1..S4; AC-S1..S4.
- Implementation delta: the `SKIP_ARGS` array (2 fixed entries + a `sed -nE` over `AutoByteusMobileUITests/*.swift` class declarations, sorted and unique, read with a bash 3.2 `while read` loop). One echo line of the derived classes. `"${SKIP_ARGS[@]}"` replaces the four literal `-skip-testing` lines. The header sentence states the suffix rule; the README gets one sentence.
- Changed files or areas: `autobyteus-ios/scripts/ios-simulator-smoke.sh`, `autobyteus-ios/README.md`.
- Local validation and result: IMP-01..IMP-04 (handoff Checks Run), all Pass.
- Next recipient or routing: API/E2E (direct route, Small/Low), per `get_handoff_rules`.
- Remaining limitations or risks: AC-S1 and AC-S2 need the simulator (API/E2E). Only bash 3.2 was run locally.
