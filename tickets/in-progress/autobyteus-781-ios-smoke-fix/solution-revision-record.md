# Solution Revision Record — autobyteus-781 iOS release fix

Continues `tickets/done/autobyteus-781-applications-on-phone/solution-revision-record.md` (last entry SR-016). Numbering continues from there.

### SR-017 — Release iOS failed on beta.5: smoke skips the new real-node class

- Trigger: `/delivery_engineer` report (Release iOS for `v1.5.16-beta.5`, tag at `7a2d6fab58`: "Executed 13 tests, with 4 tests skipped", "Simulator smoke failed: UI smoke tests were skipped.", exit 2), on the PM's route, no new Task.
- Prior status: 781 delivered and released except the iOS TestFlight upload (DEC-019 incomplete for iOS).
- Classification: evidence + small design round inside 781 (test wiring; no product behavior changes). Cause: investigation-notes.md, Cause.
- Requirements: new fix requirements REQ-S1..S4, AC-S1..S4, DEC-S1 (guard (B): derive real-node exclusions from the `RealNodeUITests` class suffix). Approved by the Solution Designer within the direction, 2026-12-12. The parent 781 requirements are unchanged.
- Design: design-spec.md; `task_size` Small, `architectural_risk` Low.
- Other workflows: Android, desktop and server release workflows have no such blind spot (report only).
- Routing: per handoff rules (Small/Low).
- Remaining: API/E2E's fresh-start reproduction report (asked by delivery) is recorded here when it arrives; the next release tag carries the fix (no beta.5 re-dispatch).
