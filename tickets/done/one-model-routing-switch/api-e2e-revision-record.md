# API/E2E Revision Record — autobyteus-675

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` (IR-001, direct route), round 1 | SR-002, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: one switch on built servers, a live router, and released data

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md` (IR-001), round 1
- Triggering finding or case IDs: the handoff's "Still for you": the decisions probe, a live router, W8, the integration suite
- Related revision IDs: SR-002, IR-001
- Why recorded: the first completed validation result
- Coverage decisions or durable test paths changed: `usage-limit-switch-built-server.e2e.test.ts` (stored old key for every case, UL-15, gated live UL-16), commit `b95d82451a`
- Cases added, changed, removed, or rechecked: API-00 (reused IMP-07, IMP-11…14), API-01…API-08
- Commands, environment, fixture, or broader-validation delta: live Claude router through the test vault; an isolated released v1.5.15-beta.4 on an owned data root; fresh-start desktop build

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, evidence `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Pass / 96%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: the live router's preference order (one run); the handoff's Known Risks; signing/notarization and other OS builds (runner only)
