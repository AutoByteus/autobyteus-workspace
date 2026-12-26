# Implementation Revision Record (autobyteus-97)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, `ARCH-REV-002` (Pass) | N/A | `Initial Baseline` | `SR-001`, `SR-002`, `SR-003`, `ARCH-REV-001`, `ARCH-REV-002` | Implemented; ready for code review |
| IR-002 | Architecture Reviewer, `design-review-report.md`, `ARCH-REV-004` (Pass), after Code Reviewer `CRR-001` (Fail) | `CR-001` (`AR-003`, `AR-004` resolved in design) | `Design Impact` rework | `SR-004`, `SR-005`, `ARCH-REV-003`, `ARCH-REV-004`, `CRR-001` | Implemented; ready for code review |

## Revision Entries

### IR-001 — Application tools keep working after an error; a failed run that works again is attached again

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/application-tools-after-error-97/design-review-report.md`, round 2.
- Triggering finding IDs: N/A (AR-001 was resolved in the design, `SR-003`, before implementation).
- Classification: `Initial Baseline`.
- Prior authoritative result: `N/A`.
- Current authoritative result: implemented as designed (`9d6efcf0d5`, `afae71d2d9`); implementation-scoped checks in `implementation-handoff.md`.
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`.
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`.
- Related code-review revision IDs: `N/A`.
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: first implementation of the approved design.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-006; AC-001 to AC-008; UC-001 to UC-008.
- Implementation delta: the tool gate admits `ATTACHED` and `FAILED`; `ObservedRunLifecycle` owns "works, failed, works again" for single agents and teams; the team reporter moved to its own file and tells a failure apart from a mended error, once per turn; the single-agent reporter reports on after a failure; the number of told turns moved to the failure's domain file.
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: see "Checks Run" in `implementation-handoff.md`.
- Next recipient or routing: as the handoff rules give for `Medium` / `High` (independent code review).
- Remaining limitations or risks: see "Known Risks" in `implementation-handoff.md`.

### IR-002 — A failure without an effect, a paused compaction and a turn an internal error ends are told

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/application-tools-after-error-97/design-review-report.md`, round 4; before it Code Reviewer, `code-review-report.md`, round 1 (`Fail`).
- Triggering finding IDs: `CR-001`. `AR-003` and `AR-004` were resolved in the design (`SR-005`) before implementation.
- Classification: rework of `Design Impact` findings; the design changed, IR-001's implementation of `SR-003` stands.
- Prior authoritative result: `IR-001` implemented as designed; `CRR-001` `Fail` on the design's failure table.
- Current authoritative result: implemented (`5ba1d1b9ba`); checks IMP-09 to IMP-17 in `implementation-handoff.md`.
- Related solution revision IDs: `SR-004`, `SR-005`.
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`.
- Related code-review revision IDs: `CRR-001`.
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: the corrected design's failure rules and one runtime value.
- Approved behavior or requirement IDs affected: REQ-002, REQ-004; AC-006, AC-010, AC-011; UC-006, UC-009, UC-010; DEC-005, DEC-006.
- Implementation delta: the team reporter takes only a `diagnostic` `ERROR` as mended, tells an `ERROR` without effect as a failure of its own, and tells a paused compaction once per pause; the native runtime sends the error that ends a turn after an internal error as `terminal`.
- Changed files or areas: `autobyteus-server-ts/src/agent-team-execution/services/team-run-lifecycle-observer.ts`, `autobyteus-ts/src/agent/loop/agent-turn-runner.ts`, their tests, one new server test file, the shared test helper, five documents.
- Local validation and result: `Pass`, IMP-09 to IMP-17. The new tests fail with either half of the change left out (IMP-10).
- Next recipient or routing: as the handoff rules give for `Medium` / `High` (independent code review).
- Remaining limitations or risks: see "Known Risks" in `implementation-handoff.md`.
