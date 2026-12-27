# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 1 | CRR-002, IR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: an agent lists every account and switches

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, API/E2E round 1
- Triggering finding or case IDs: none
- Related revision IDs: CRR-002, IR-002
- Why this baseline was recorded: first completed validation result
- Coverage decisions or durable test paths changed: two new end-to-end files and one helper for the agent's own switch; the existing file moved onto the helper and gained a tool-catalog case; the stand-in program gained an Antigravity held turn
- Cases added, changed, removed, or rechecked: REP-01 to REP-07, E2E-01 to E2E-07, J-01 to J-06; E2E-06's expected result corrected after its first run (the case's assertion was wrong, not the product)
- Commands, environment, fixture, or broader-validation delta: real programs behind a fence, a real model through the test vault, the real accounts read only

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: investigation, execution report, progress log, evidence
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: code reviewer (proportional test-code review)
- Remaining risks, blocked evidence, or untested scope: no switch of real accounts; a mid-answer message on a queuing runtime reaches the agent through its journal; Windows, Linux, Intel Macs and Docker node installs not checked
