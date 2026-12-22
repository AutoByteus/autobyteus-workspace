# API/E2E Revision Record — autobyteus-512

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, code-review-report.md, round 1 | SR-004, ARCH-REV-002, IR-001, CRR-001 | N/A | `Pass`, 96% |

## Revision Entries

### API-REV-001 — Baseline validation of the two-group `search_memory`

- Triggering role, report path, and round: code reviewer, [code-review-report.md](code-review-report.md), round 1.
- Triggering finding or case IDs: none; the open items were AC-007's live run, AC-010 on the other runtimes, AC-001,
  002 and 005 through a server, and the real embedding model.
- Related upstream revision IDs: SR-003 (requirements), SR-004 (design), ARCH-REV-002, IR-001, CRR-001.
- Why recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed (commit `47ea87ef76`):
  - added `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-member-runs.e2e.test.ts`;
  - updated `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts`.
- Cases added, changed, removed, or rechecked: API-01..API-12 (API-12 added during execution).
- Commands, environment, fixture, or broader-validation delta: baseline; see
  [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, progress log, `evidence/api-e2e/`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: code reviewer, proportional test-code review
- Remaining risks, blocked evidence, or untested scope: AC-007 is one live run of one model; a native member run was not
  exercised (identity is the run ID by construction); other desktop platforms and signing are the release runners'.
