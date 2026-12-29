# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / SR-002 package | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.5; 8 (categories 10 and 11) | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — One dead option and one weakened test

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the SR-002 package
- Triggering role, report path, and finding IDs: `/solution_designer`, N/A
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact
- What baseline was established: DEC-003, DEC-004 (apart from AR-001) and DEC-005 are accepted, and so is the archive extraction. `evidence/AR-01-probe-fix.diff` resolves AR-001 and AR-002; with it, typecheck, the cycle check and 167 suites were run without a failure.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none
- Score change and the findings behind it: initial score; category 10 by AR-001, 11 by AR-002, 1 by AR-003
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Windows extraction and one macOS watch case are not run on those systems
