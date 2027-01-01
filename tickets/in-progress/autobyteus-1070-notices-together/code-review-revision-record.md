# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation review, IR-001 | N/A | Fail (Local Fix) | CR-001 |
| CRR-002 | [code-review-report.md](code-review-report.md) | Implementation review, IR-002 | Fail | Pass | CR-001 |

## Revision Entries

### CRR-001 — Initial implementation review: the skill notice can be told twice

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 1
- Review scope: `Full Review`
- Trigger: implementation engineer, `implementation-handoff.md`, IR-001 at `613a8f5c8b`
- Relevant revisions: SR-001, SR-002; ARCH-REV-001, ARCH-REV-002; IR-001. API-REV and DR: `N/A`
- Prior authoritative result: `N/A`. Current: `Fail`
- Why: one save that adds a tool and a skill to a working agent now tells it about the skill twice, in 72 to 78 of 100 tries ([results](evidence/code-review-001/results.txt)); none with the old rule.
- Supported scenario basis: SC-1 (one save, both kinds of change, busy run), a supported normal scenario of UC-003.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (High, category 1)
- Score: 9.7 overall; category 1 at 7, all others 10. Classification `Medium` / `High` kept
- Recommended recipient: `/implementation_engineer`
- Remaining risks: R-1, a real runtime and a real restart wake, for API/E2E

### CRR-002 — CR-001 resolved: one change, one skill notice

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: implementation review, round 2
- Review scope: `Targeted Delta Review`
- Trigger: implementation engineer, `implementation-handoff.md`, IR-002 at `ca48918b17`, answering CR-001
- Relevant revisions: SR-002; ARCH-REV-002; IR-002. API-REV and DR: `N/A`
- Prior authoritative result: `Fail` (CRR-001). Current: `Pass`
- Why: the skill service now takes the waiting changes before it reads any file, in one place that both delivery ways use.
- Supported scenario basis: SC-1 unchanged.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | IR-002, `d6caa10ba1` | Code read: `claimNotice` swaps the waiting set and marks the claim before the first `await`; `settle` is the one end for post and preface, and gives undelivered names back. IMP-26 shows the three new tests failing before the fix, IMP-28 passing (90). IMP-29: the unchanged probe, 100 of 100 in both variants, was 78 and 72 duplicates |

- New or remaining finding IDs: none
- Score: category 1 from 7 to 10 (CR-001 resolved); overall 10. Classification `Medium` / `High` kept
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks: R-1
