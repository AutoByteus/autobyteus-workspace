# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-001 Pass, round 1 | SR-003, IR-001, CRR-001 | N/A | Fail / 95% |

## Revision Entries

### API-REV-001 — Baseline: an upgrade of released data proven; Org and pending rows; F-1, autobyteus-ts golden snapshots

- Triggering role, report path and round: Code Reviewer, `code-review-report.md` (CRR-001 Pass), round 1, code
  `4e8f1d9fbf`.
- Triggering finding or case IDs: none (baseline).
- Related revision IDs: SR-003, IR-001, CRR-001.
- Coverage decisions or durable test paths changed:
  - new gated `message-sender-upgrade.e2e.test.ts` (UP-001, UP-002);
  - `message-sender-probe.mjs`: O-001, O-002, D-004, Org and pending rows on the phone.
- Cases: API-001…005.
- Commands, environment, fixture or broader-validation delta:
  - a fresh clone of the released base built for the upgrade;
  - the fresh-start build (contract packages changed).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution report, progress log, `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: `Fail`, 95%.
- New or remaining failure IDs: F-1 (autobyteus-ts `agent-loop-event-sequence.test.ts`, 12 golden snapshots:
  `memory.ingestUserMessage` options gain `peerOwnerNode: null`; green on the base).
- Recommended owner: `/code_reviewer` (failure-origin review); preliminary `Local Fix`.
- Remaining risks:
  - the "restore succeeds" path of a failed rewrite is spec-proven (E2E exercises "copy kept");
  - cold-cache cost not measured.
