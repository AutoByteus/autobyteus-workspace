# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer pass message (ARCH-REV-002 at SR-002), round 1 | N/A | `Initial Baseline` | `SR-001`, `SR-002`; `ARCH-REV-001`, `ARCH-REV-002`; CRR `N/A`; API-REV `N/A`; DR `N/A` | Implemented and locally checked; to code review (Medium/High) |

## Revision Entries

### IR-001 — Turn-start origin; refused ACP starts wait for their named turn

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` (ARCH-REV-002 Pass), round 1
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result:
  - The reproduction is red on base `45d6be03be` (2 of 3) and green at `4ee91427f6` (3 of 3); one test-event fix `9974d1381a` after the full unit run.
  - The admission, AC-005 and converter tests pass.
  - The server typecheck matches the baseline.
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001` (AR-001), `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: initial implementation of the reviewed design
- Approved behavior or requirement IDs affected: BEH-001..BEH-006; REQ-001..REQ-005; AC-001..AC-005, AC-007 (AC-006 is API/E2E's)
- Implementation delta:
  - `TURN_STARTED.origin` is required, set by five converters, with one domain type and a reader.
  - Admission: the origin rule, and the undelivered start path (`blockingTurnId`, `waitsForTerminalOf`, `claimTerminalsSeen`, R-1, loud failure without a blocking turn).
  - ACP backend: refusal into the agent's own turn.
  - Contract: `blockingTurnId`.
  - Docs.
  - Tests.
- Changed files or areas: see the handoff's Key Files
- Local validation and result: IMP-01..IMP-08 in the handoff
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: see the handoff's Known Risks (the AC-005 integration test alone does not prove the wait; the admission unit tests do)
