# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` (Pass), round 1 | SR-006, ARCH-REV-004, IR-001, CRR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: opening an application asks no agent runtime

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1.
- Triggering finding or case IDs: none; first validation of IR-001.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-006, ARCH-REV-004, IR-001, CRR-001.
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed: added three built-server e2e files (AC-005, AC-006, AC-003) and the phone module `MSP-68`; added the signed-out standalone host to its e2e (AC-008) and step `S07` to the setup probe (AC-002). Paths: execution report, Durable Coverage Changed.
- Cases added, changed, removed, or rechecked: API-68-01, 02 (reused), 03, 04, 06, 07, 08, 10–17, 20–22.
- Commands, environment, fixture, or broader-validation delta: baseline; broader validation `Required` (timing on base and branch, real Codex sign-in journey, fresh-start build).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: all API/E2E documents created.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 96% (post-repository 93%).
- New or remaining failure IDs: none. Follow-ups: FU-002 and FU-003 added (FU-001 is the code reviewer's).
- Recommended owner: Code Reviewer, for proportional test-code review.
- Remaining risks, blocked evidence, or untested scope: Windows; a model on a real account; the packaged desktop app (not built past its compile and bundle steps); `origin/personal` moved on since the handoff (see the execution report's Notes).
