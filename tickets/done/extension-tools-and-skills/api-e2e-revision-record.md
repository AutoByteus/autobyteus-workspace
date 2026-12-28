# API/E2E Revision Record: extension-tools-and-skills

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, source review PASS, round 1 | CRR-002, SR-004, IR-003 | N/A | Pass, 95% |
| API-REV-002 | Code Reviewer, source review PASS after the base merge, round 2 | CRR-004, IR-004, DR-001 | Pass, 95% | Pass, 95% |

## Revision Entries

### API-REV-001 — baseline: extension tools and skills on real runtimes, upgrade and desktop

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1.
- Triggering finding or case IDs: none; first validation.
- Related revision IDs: CRR-002; SR-004 (DEC-009); IR-003 (`d9fab51`, `43fbcd69db`).
- Why recorded: baseline.
- Durable test paths changed: the built-server journey (EAK-07 to EAK-11), the test extension fixture (`hold:`), a new
  gated live test for real Claude and Codex; commits `52658def19`, `a8fb9ee5c9`, `3a36d6a81f`.
- Cases: API-01 to API-08, LIVE-01 to LIVE-05, UPG-01 to UPG-04, DESK-01, DESK-02, FRESH-01, SUITE-01, GATE-01.
- Commands, environment, fixture, or broader-validation delta: see the execution report.

#### Prior Failure Resolution

None.

- Canonical artifacts updated: coverage investigation, execution coverage report, test progress log, this record.
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: Code Reviewer for test-code review
- Remaining risks or untested scope: AC-012 is Delivery's; macOS, Windows, the packaged app and a physical desktop not
  tried.

### API-REV-002 — the base merge: live Claude and Codex again, and a fix to my live test

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 3 (CRR-004).
- Triggering finding or case IDs: none failing; the base merge reached LIVE-01 to LIVE-05.
- Related revision IDs: CRR-004; IR-004; DR-001.
- Why recorded: rerun after a base merge; one durable test changed.
- Durable test paths changed: `extension-agent-kit-live.e2e.test.ts`, commit `0b56c6d869`.
- Cases: rerun API-01, LIVE-01 to LIVE-05; the others stand (investigation and report, Round 2).
- Commands, environment, fixture, or broader-validation delta: merged tree `c832b7b2a3`; both gates in one invocation;
  account connectors off for the test's Claude runs; LIVE-03 also asserts that the running command is moved to the
  background and still finishes.

#### Prior Failure Resolution

None (round 1 passed).

- Canonical artifacts updated: coverage investigation, execution coverage report, test progress log, this record.
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: Code Reviewer for the proportional review of `0b56c6d869`
- Remaining risks or untested scope: AC-012 is Delivery's; macOS, Windows, the packaged app and a physical desktop not
  tried.

