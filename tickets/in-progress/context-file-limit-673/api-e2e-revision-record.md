# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-001 Pass, round 1 | SR-003, IR-001, CRR-001 | N/A | Fail / 95% |

## Revision Entries

### API-REV-001 — Baseline on IR-001: large files everywhere; F-1, the Project Task route's full disk answers 400

- Triggering role, report path and round: Code Reviewer, `code-review-report.md` (CRR-001 Pass), round 1, code `7d1dc4bd50`.
- Triggering finding or case IDs: none (baseline). The reviewer's request for a Project Task upload on a full disk.
- Related revision IDs: SR-003, IR-001, CRR-001. SR-004 (`82693fcd0b`) arrived during the round and supersedes the
  set-limit criteria.
- Coverage decisions or durable test paths changed:
  - built-server E2E BS-12 and BS-13;
  - desktop probe CF-015 and CF-016;
  - phone module `mobile-task-context-tool-cases.mjs` (MSP-123).
- Cases: API-001…005, API-001b.
- Commands, environment, fixture or broader-validation delta: 64 MiB HFS+ images mounted over the composer's draft root
  and a Project's drafts (CF-016).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution report, progress log, `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: `Fail`, 95%.
- New or remaining failure IDs:
  - F-1: on a full disk, a Project Task context upload answers 400 `TASK_CONTEXT_INVALID`, and the Task editor shows the
    generic line;
  - the store wraps `ContextFileDiskFullError`.
- Recommended owner: `/code_reviewer` (failure-origin review); preliminary `Local Fix`. F-1 stays relevant under SR-004.
- Remaining risks: none beyond F-1 for the kept behavior. The set-limit cases need SR-004's rewrite.
