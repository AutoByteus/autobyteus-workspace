# API/E2E Revision Record · autobyteus-161 `dead-exports-sweep-6`

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, code-review-report.md, round 1 of API/E2E | SR-002, ARCH-REV-001, IR-002, CRR-002 | N/A | Pass, 95.0% |

## Revision Entries

### API-REV-001 — Baseline: behaviour unchanged on the built server, head against base

- Triggering role, report path, and round: Code Reviewer, [code-review-report.md](code-review-report.md), round 1
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002, ARCH-REV-001, IR-002, CRR-002
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: none; existing coverage is still valid
- Cases added, changed, removed, or rechecked: REU-01 to REU-04, API-01 to API-09, REPO-01, REPO-02 added
- Commands, environment, fixture, or broader-validation delta: built server compared with a base control on the same journeys

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, follow-ups (FU-010, FU-011), `evidence/API-*` and `evidence/REPO-*`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 95.0%
- New or remaining failure IDs: none in scope; FU-010 and FU-011 predate the ticket
- Recommended owner: Delivery
- Remaining risks, blocked evidence, or untested scope: Linux aarch64 only; stand-ins for model, GitHub and listing publisher; untested behaviours older than this ticket (FU-004)
