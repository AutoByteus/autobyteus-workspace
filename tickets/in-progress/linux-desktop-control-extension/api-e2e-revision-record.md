# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | Fail / 81% |

## Revision Entries

### API-REV-001 — Baseline: a screen change while a session is held

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003,
  ARCH-REV-002, IR-001, CRR-001
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added
  `tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` and
  `tests/integration/desktop-control/desktop-control-composition.integration.test.ts` (both in `autobyteus-server-ts`),
  and the two folders in `TEST-CATALOG.md`
- Cases added, changed, removed, or rechecked: API-R01 to R05, D01, D02, P01 to P05, E01 to E09
- Commands, environment, fixture, or broader-validation delta: baseline; see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, progress log, this record, `follow-ups.md` (FU-006)
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 81%
- New or remaining failure IDs: API-P01, API-P02
- Recommended owner: `implementation_engineer` (`Local Fix`; `Design Impact` if the fix needs a new session end)
- Remaining risks, blocked evidence, or untested scope: AC-002 (last part), AC-007, AC-010 and DEC-008 need the user
