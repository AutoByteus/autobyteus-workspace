# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / SR-002 package | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.5; 8 (categories 10 and 11) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / SR-003 | SR-003 | Fail (Design Impact) | Pass | 10; 10 | AR-001, AR-002, AR-003 (resolved) |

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

### ARCH-REV-002 — All three findings resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-003
- Triggering role, report path, and finding IDs: `/solution_designer`, `solution-revision-record.md` SR-003, AR-001 to AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail, Design Impact (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: the new SD-01 is the tree I tested in round 1 plus a moved comment and type.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | SR-003; step 1; DEC-004, E6, E8 | The option, its type and its field are gone from SD-01; each option left on `AgentPackageService` is named in tests that build the service |
| AR-002 | Open, Medium | Resolved | SR-003; step 5; AC-004 | SD-01 has the test I ran in round 1 (10 of 10 repeats; it fails for each retry fault); SD-05 has N01–N03 |
| AR-003 | Open, Low | Resolved | SR-003; E10 | SD-03 lists 168 suites, my 25 included; SD-04 records their run |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved findings behind it: 9.5 to 10; category 1 by AR-003, 10 by AR-001, 11 by AR-002
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: Windows extraction and one macOS watch case are not run on those systems; old test gaps are FU-005
