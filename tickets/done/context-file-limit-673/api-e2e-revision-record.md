# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-001 Pass, round 1 | SR-003, IR-001, CRR-001 | N/A | Fail / 95% |
| API-REV-002 | Code Reviewer, CRR-003 Pass (IR-002: SR-004 and CR-001), round 2 | SR-004, CRR-002 (CR-001), IR-002, CRR-003 | Fail / 95% | Pass / 96% |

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

### API-REV-002 — SR-004 (no limit, no setting) proven; F-1 resolved; Pass

- Triggering role, report path and round: Code Reviewer, `code-review-report.md` "Round 3" (CRR-003 Pass of IR-002),
  round 2, code `7ceff600c2`.
- Triggering finding or case IDs: F-1 (BS-13, CF-016 part C), CR-001; SR-004.
- Related revision IDs: SR-004, CRR-002, IR-002, CRR-003.
- Coverage decisions or durable test paths changed:
  - CF-015 aligned to SR-004: the 404, no limits request, both old keys stored at 1 MiB (AC-002 at 3 GiB);
  - MSP-123's set-limit half replaced by "the old keys at 1 MiB change nothing" (an 11 MiB `.pdf` and a 3 MiB `.mp4`
    copied);
  - IR-002's changes to BS-12 (set-limit half removed, as asked) reviewed and kept.
- Cases rechecked:
  - the built-server E2E with both gates;
  - CF-013…CF-016;
  - MSP-53, MSP-55, MSP-122, MSP-123;
  - the suites and the doc check (API-006…API-008).

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| F-1: a full disk on the Project Task upload answered 400 `TASK_CONTEXT_INVALID`; the Task editor showed the generic line | Local Fix (CRR-002 CR-001) | Resolved by `7ceff600c2` (the store re-throws `ContextFileDiskFullError`) | BS-13, CF-016 (API-006, API-007) |

- Canonical artifacts and sections updated: execution report, coverage investigation (unchanged plan), progress log,
  `evidence/api-e2e/API-006-round2/`.
- Prior result and confidence: Fail, 95%.
- Current result and confidence: Pass, 96%.
- New or remaining failure IDs: none in scope.
- Recommended owner: `/code_reviewer` (proportional test-code review: BS-12, BS-13, CF-015, CF-016, MSP-123 with IR-002's
  changes).
- Remaining risks:
  - the full-disk proof is macOS-only;
  - the tools' local copy on a full disk does not name the disk (the reviewer's held note).
