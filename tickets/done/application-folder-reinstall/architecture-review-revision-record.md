# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / SR-002 package | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.6; 8 (categories 7 and 11) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / SR-003 | SR-003 | Fail (Design Impact) | Pass | 10; 10 | AR-001, AR-002, AR-003 (resolved) |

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

### ARCH-REV-002 — All three findings resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-003
- Triggering role, report path, and finding IDs: `/solution_designer`, `solution-revision-record.md` SR-003, AR-001 to AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail, Design Impact (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: the new SD-01 is the code I tested in round 1, with the filter by package in the transition instead of the storage owner. I built it and ran the 213 server test files again: none failed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | SR-003; E11, AC-006 | `validateApplicationPackageRoot` throws `ApplicationPackageError`; ALL-162-02 gets 409 with the code; the gateway doc is in "Docs" |
| AR-002 | Open, Medium | Resolved | SR-003; E10, REQ-005, AC-008, DEC-005 | ALL-162-02 restarts without the folder, removes the package and finds the vault empty; a unit test covers the filter and that a reload keeps the keys |
| AR-003 | Open, Low | Resolved | SR-003; UC-004, Contract | UC-004 names a direct call; the contract row is limited to an application the catalog lists |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved findings behind it: 9.6 to 10; category 1 by AR-003, 7 by AR-001, 11 by AR-002
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the trigger of the one test failure of round 1 is unknown (E13, FU-003); nothing was run on macOS or Windows
