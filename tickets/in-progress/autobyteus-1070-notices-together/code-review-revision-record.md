# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation review, IR-001 | N/A | Fail (Local Fix) | CR-001 |
| CRR-002 | [code-review-report.md](code-review-report.md) | Implementation review, IR-002 | Fail | Pass | CR-001 |
| CRR-003 | [code-review-report.md](code-review-report.md) | API/E2E failure origin, API-REV-001 | Pass | Requirement Gap | CR-002 |
| CRR-004 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Test-code review, API-REV-002 | Requirement Gap | Not Applicable | CR-002 |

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

### CRR-003 — API-REV-001: AC-005 is wrong about DeepSeek; the tool row order is older

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E failure-origin review, round 3
- Review scope: `N/A`
- Trigger: API/E2E engineer, API-REV-001, `Fail`, at `89c9f6a561`: API-04 (AC-005), API-08 (AC-007)
- Relevant revisions: SR-002; ARCH-REV-002; IR-002; API-REV-001. DR: `N/A`
- Prior authoritative result: `Pass` (CRR-002). Current: `Requirement Gap`; the source review result stands
- Why: DeepSeek takes no message into a running turn, as the product documents already said, so AC-005 cannot be met as written. The code does what REQ-001 and UC-004 ask. The tool row that changes its place on reopening does so on the base too, without any notice ([results](evidence/code-review-002/results.txt)).
- Supported scenario basis: one save to a working agent (UC-004); two messages in a row to a working agent (UC-006).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved | IR-002 | API-04: each of six real runtimes got one tool and one skill notice from one save |

- New or remaining finding IDs: CR-002 (`Requirement Gap`). Follow-up FU-001
- Earlier review gap: yes for AC-005; the criterion's list of runtimes was not compared with `acceptsJoin`
- Score: not scored. Classification `Medium` / `High` kept
- Recommended recipient: `/solution_designer`
- Remaining risks: none beyond CR-002 and FU-001

### CRR-004 — No durable test changed by API/E2E; ready for delivery

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 1
- Review scope: `N/A`
- Trigger: API/E2E engineer, API-REV-002, `Pass`, 96.6%, at `26ffc92480`
- Relevant revisions: SR-003; ARCH-REV-002; IR-002; API-REV-001, API-REV-002. DR: `N/A`
- Prior authoritative result: `Requirement Gap` (CRR-003). Current: `Not Applicable`
- Why: API/E2E changed no durable test. Its Group Evaluation answers all 12 groups with changed tests, and the catalog's files bear it out.
- Supported scenario basis: unchanged.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open, `Requirement Gap` | Resolved | SR-003, `b2059cc2b2`; API-REV-002 | AC-005 now follows `acceptsJoin` and the table in `agent_execution.md`; API-04 and API-07 show each kind of runtime |

- New or remaining finding IDs: none
- Score: not scored; the source review result of CRR-002 (`Pass`) stands. Classification `Medium` / `High` kept
- Recommended recipient: `/delivery_engineer`
- Remaining risks: Grok Build 1, accepted without a real run (SR-003); FU-001, not urgent
