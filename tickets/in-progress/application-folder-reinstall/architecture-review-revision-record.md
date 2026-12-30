# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / SR-002 package | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.6; 8 (categories 7 and 11) | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — One wrong REST status and keys that Remove leaves behind

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the SR-002 package
- Triggering role, report path, and finding IDs: `/solution_designer`, N/A
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact
- What baseline was established: DEC-001, DEC-002 and the place of the check are accepted, and so is the decision of DEC-005. `evidence/AR-01-probe-fix.diff` resolves AR-001 and AR-002 in the code; I built it and ran 213 server test files and the web tests on it.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none
- Score change and the findings behind it: initial score; category 7 by AR-001, 11 by AR-002, 1 by AR-003
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: one intermittent failure of `application-update-reaches-agents.e2e.test.ts`, cause unknown; nothing was run on macOS or Windows
