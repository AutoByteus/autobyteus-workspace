# API/E2E Revision Record — autobyteus-790

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation_engineer, implementation-handoff.md, round 1 | SR-001, SR-002, IR-001 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Windows start proven on real Windows; real-wire E2E added

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md` (IR-001), round 1
- Triggering finding or case IDs: N/A (baseline)
- Related revision IDs: SR-001 (design), SR-002 (AC-002 b), IR-001
- Why this baseline was recorded: first validation of the fix.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` (EIS-1, EIS-2).
- Cases added, changed, removed, or rechecked: R-IMP-01..06 reused; API-01..03, API-06, WIN-00..03 run; API-04/05
  not run (the founder's decision, 2026-12-11).
- Commands, environment, fixture, or broader-validation delta: build-only release run 48838638682; diag workflow
  round 5 on `diag/autobyteus-790-windows-start` (`320e2712c9`), run 48842821394.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, progress log, `follow-ups.md` (FU-003), evidence `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: delivery
- Remaining risks, blocked evidence, or untested scope: the user's own machine (after the release); FU-001 (no CI
  Windows start check), FU-003 (health-check timeouts seen once).
