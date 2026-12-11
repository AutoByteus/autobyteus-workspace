# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001 at `fd8707c8c4`) | N/A | Fail (Local Fix) | CR-001, CR-002, CR-003, CR-004, CR-005 |

## Revision Entries

### CRR-001 — Initial implementation review of IR-001

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001; AR-016, AR-017 implemented)
- Relevant solution revision IDs: SR-014
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Overall 9.4/10. Category 4 is 8, category 8 is 9.2, category 10 is 8, category 11 is 8; the others are 10.
- What changed in the review result and why: this is the baseline.
  - The access boundary, the data contracts, the spines and the dependency graph pass: no new or grown cycle at file or module level, server or web.
  - Three Medium findings fail it:
    - stale server e2e cases and a web probe stub (CR-001; 2 of 11 failed when run);
    - a composable member only its test reads (CR-002);
    - the team's own baseline scope chosen in two files (CR-003).
  - Two Low findings: a misplaced doc comment (CR-004) and a doc overstatement (CR-005).
- Supported product scenario / material-premise basis changes: none. MP-001..MP-003 are confirmed.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (Medium), CR-002 (Medium), CR-003 (Medium), CR-004 (Low), CR-005 (Low)
- Material score or classification changes: N/A (baseline). Classification: `Local Fix`, implementation.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - Real devices, nodes and the iPad split are left to API/E2E.
  - The not-set-up hint wording and native setting controls are UI-spec gaps for the Solution Designer, not code findings.
