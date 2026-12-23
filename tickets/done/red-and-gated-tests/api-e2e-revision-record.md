# API/E2E Revision Record · autobyteus-153 `red-and-gated-tests`

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, code-review-report.md, round 1 | SR-003, CRR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline validation of the repaired tests and the started-server environment

- Triggering role, report path, and round: Code Reviewer, [code-review-report.md](code-review-report.md), round 1
- Triggering finding or case IDs: none (CRR-002 Pass, no open finding)
- Related revision IDs: solution SR-003; code review CRR-002
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: none
- Cases: API-01, API-01C, API-01D, API-02, API-02T, API-03, API-03R, API-04, API-05; reused REU-IMP-02/09, REU-IMP-06, REU-IMP-05/10/14, REU-SD-04-4/8, REU-SD-04-AC-008
- Commands, environment, fixture, or broader-validation delta: the whole Antigravity-gated set run once on the final code with `TMPDIR=/tmp` and with every outside request recorded; a probe of a started server against base's starter; root-only cases as an ordinary user

#### Prior Failure Resolution

None.

- Canonical artifacts written: coverage investigation, execution coverage report, this record, progress log, `evidence/API-*`, `follow-ups.md` (FU-006)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: live suites not run (no test vault configured here) and they now start ordinary nodes; standalone hosts that suites start themselves still ask Prisma's version and stay image nodes (FU-006); no macOS developer computer
