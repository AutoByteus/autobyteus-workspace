# API/E2E Revision Record — autobyteus-18 (`peer-runtime-switch`)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer / `implementation-handoff.md` / round 1 | SR-001, IR-001 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: two-node E2E of a peer-delegated run's runtime switch

- Triggering role, report path, and round: Implementation Engineer, `tickets/in-progress/peer-runtime-switch/implementation-handoff.md`, round 1 (direct Small + Low route)
- Triggering finding or case IDs: none (initial validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, IR-001
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts` (PRS-01, PRS-02)
- Cases added, changed, removed, or rechecked: API-00 … API-08 (API-01, API-02 reuse IMP-01, IMP-02)
- Commands, environment, fixture, or broader-validation delta: two built servers paired by invite, scripted AGY CLI and an LM Studio stand-in; Node 22.23.2; broader validation `Not Required` beyond that

#### Prior Failure Resolution

None. (Run 1 of API-03/API-04 failed on two defects in the new test itself, fixed before run 2; recorded in the report's API-03 Notes.)

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/API-*`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: the real-node check with the real peer-delegated run after merge (requirements DEC-003, delivery); peer-started Team member switch unit-only (RSK-001, accepted in the design)
