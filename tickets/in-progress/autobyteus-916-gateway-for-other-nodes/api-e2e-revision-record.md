# API/E2E Revision Record: autobyteus-916

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: two and three real nodes, desktop app, Linux node, Docker node

- Triggering role, report path, and round: `/code_reviewer`, implementation review Pass (CRR-002), round 1
- Triggering finding or case IDs: none; first validation
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-007,
  ARCH-REV-003, IR-002, CRR-002
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: all of the ticket's tests Still Valid; one added,
  `autobyteus-server-ts/tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts`
- Cases added, changed, removed, or rechecked: API-01, 03, 05, 06, 07, E2E-01..08 and 04b run; API-R04, R07, R09, R10,
  R13..R16, R18 reused from the implementation handoff
- Commands, environment, fixture, or broader-validation delta: desktop app packaged from the commit; Linux VM node on
  the local network; Docker node; see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log,
  `follow-ups.md` (FU-001 extended, FU-004 added)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review, then delivery
- Remaining risks, blocked evidence, or untested scope: Windows, Intel Mac, Linux x64, a second physical computer, a
  Docker node as the gateway; AC-007 is delivery's
