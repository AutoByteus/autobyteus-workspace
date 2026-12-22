# API/E2E Revision Record — autobyteus-512

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, code-review-report.md, round 1 | SR-004, ARCH-REV-002, IR-001, CRR-001 | N/A | `Pass`, 96% |
| API-REV-002 | Code reviewer, code-review-report.md, CRR-003 | SR-005, IR-002, CRR-002, CRR-003 | `Pass`, 96% | `Pass`, 96% |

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

### API-REV-002 — SR-005: every agent's semantic memory, each result with its `owner`

- Triggering role, report path, and round: code reviewer, [code-review-report.md](code-review-report.md), CRR-003.
- Triggering finding or case IDs: none. The open items were AC-007 live with another agent's fitting lesson, `owner` and
  `memory_type` on the real runtimes, `owner` from real definitions through the server, and the real embedding model
  across several agents' folders.
- Related upstream revision IDs: SR-005 (requirements and design), IR-002, CRR-002, CRR-003.
- Why recorded: rerun after a behavior change; round 1's semantic evidence no longer held.
- Coverage decisions or durable test paths changed (commit `828b11fc85`):
  - added `autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-owners.e2e.test.ts`;
  - the two suites implementation rewrote for SR-005 are kept unchanged.
- Cases added, changed, removed, or rechecked: rerun API-01, API-07, API-09, API-10, API-11; reused API-02, API-03,
  API-04, API-05, API-06, API-08, API-12; added API-13 (owner names) and API-14 (approval observation).
- Commands, environment, fixture, or broader-validation delta: the built server replaces the packaged desktop server
  (no build input changed); AC-007 has a second agent's lesson; approval behavior observed with auto-approve off.

#### Prior Failure Resolution

None; round 1 had no failure.

- Canonical artifacts and sections updated: investigation (rewritten for SR-005), execution report, progress log,
  `follow-ups.md` (FU-004), `evidence/api-e2e/` (`*-r2-*`, `API-13-*`, `API-14-*`).
- Prior result and confidence: `Pass`, 96%
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: code reviewer, proportional test-code review
- Remaining risks, blocked evidence, or untested scope: AC-007 is one live run of one model; FU-004 (pre-existing
  listing failure affects application agents' owner names while an application file is unreadable).
