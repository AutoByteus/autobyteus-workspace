# Code Review Revision Record

The latest `code-review-report.md` is the authority for the current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review round 1, IR-001 | N/A | Fail | CR-687-001, CR-687-002 |
| CRR-002 | `code-review-report.md` | Implementation Review round 2, IR-002 | Fail | Pass | CR-687-001, CR-687-002 (both resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, API-REV-001 | Pass | Fail | API-F-001, API-F-002 |
| CRR-004 | `code-review-report.md` | Implementation Review round 4, IR-003 | Fail | Pass | API-F-001, API-F-002 (both resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review round 1, API-REV-002 | N/A | Pass | None |
| CRR-006 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review round 2, API-REV-003 | Pass | Pass | None |

## Revision Entries

### CRR-001: Initial source review

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; N/A
- Relevant solution revision IDs: SR-022
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E and delivery revision IDs: `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Fail`, 9.7 overall, category 1 at 7
- What changed in the review result and why: first result. Run details does not sort subscription and unknown costs; the test plan leaves out two groups
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-687-001 (`High`), CR-687-002 (`Low`)
- Material score or classification changes: N/A; `Local Fix`, implementation-owned
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: live suites with paid models not run

### CRR-002: Both findings fixed

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`; the changes stay within the files and behavior of the two findings
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; CR-687-001, CR-687-002
- Relevant solution revision IDs: SR-022
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E and delivery revision IDs: `N/A`
- Prior authoritative result: `Fail`, 9.7 overall, category 1 at 7 (CRR-001)
- Current authoritative result: `Pass`, 10 overall
- What changed in the review result and why: the sort uses every kind of cost shown, and the test plan names every group with changed tests
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-687-001 | Open, `High` | Resolved | IR-002, `5932b76a2f` | Code read: `compareMoney` in `usageFormatting.ts` compares billed, subscription, unknown, each with its own kind; `compareRows` in `TokenUsageTaskStatisticsTable.vue` uses it. Four new cases in both directions; the ones for subscription and unknown fail on the old code by its logic, as my probe did in round 1. Their pass is the engineer's result |
| CR-687-002 | Open, `Low` | Resolved | IR-002, `a4c8242105` | `test-catalog:files` for the plan's groups against all 97 changed test files: none outside. The two live `compaction` suites are stated as changed and not run |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 from 7 to 10, category 11 from 9.5 to 10; `Large` and `High` unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: as in the report; the sort was not seen in a running app, live suites with paid models not run

### CRR-003: Origin of the two API/E2E findings

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; API-20, API-F-001, API-F-002
- Relevant solution revision IDs: SR-022
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass`, 10 overall (CRR-002)
- Current authoritative result: `Fail`; not scored in this round
- What changed in the review result and why: both findings are confirmed. API-F-001: the remark "part has no price" is lost when a run has one runtime model. API-F-002: contract C-5 counts only rows with no price at all, which is less than REQ-003 asks, and a run's stored row does not hold the right count
- Supported product scenario / material-premise basis changes: none; UC-001, UC-002 and UC-005 as approved

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-687-001 | Resolved | Resolved | API-REV-001 | API-13 and API-20: the sort works in the browser and in the packaged app, in both directions |
| CR-687-002 | Resolved | Resolved | - | Not touched |

- New or remaining finding IDs: API-F-001 (`High`, `Local Fix`), API-F-002 (`High`, `Design Impact`)
- Material score or classification changes: the scores of CRR-002 for categories 1 and 2 no longer hold. Both findings could have been found in source review. `Large` and `High` unchanged
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: live suites with paid models not run

### CRR-004: Every token without a price is counted

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Full Re-Audit`; a stored column and the shared usage types changed
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`; API-F-001, API-F-002
- Relevant solution revision IDs: SR-023
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-003, not scored)
- Current authoritative result: `Pass`, 10 overall
- What changed in the review result and why: each row of a run stores its own count, one function decides which tokens count, and the page shows the count or "part has no price" under every amount
- Supported product scenario / material-premise basis changes: S-3 and S-4 added from AC-002 and DEC-030

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| API-F-001 | Open, `High` | Resolved | SR-023, IR-003, `7b70bd37af` | Code read: `UsageMoneyFigures` shows the count or the remark under every amount. The one exception, a run card with several rows, has it in the row right below (DEC-030). Tests with a number, with an unknown count and with 0 for the card, Team, Run details, group and row |
| API-F-002 | Open, `High` | Resolved | SR-023, IR-003, `7b70bd37af` | Code read: `addToRuntimeModelRow` adds the count per call; a daily row gets it in its codec; sums only add. The walk of CRR-003 is a test through the real price step and fold: run 259,000, Team 518,000, period 518,000, equal to its days |
| CR-687-001, CR-687-002 | Resolved | Resolved | - | Sort unchanged; all 99 changed test files are in the plan's groups |

- New or remaining finding IDs: none
- Material score or classification changes: categories 1 and 2, no longer valid since CRR-003, are 10 again; `Large` and `High` unchanged
- Review gap: 10 Org migration tests were red since step 1, and I had passed the test plan twice without comparing its groups with the folders of the recorded runs. This time I did, and ran what was missing: 55 tests, all pass
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: as in the report; the run card was not seen in a running app, today's target is not merged, live suites with paid models not run

### CRR-005: The tests that API/E2E added

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; API-13, API-14
- Relevant solution revision IDs: SR-023
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001 (the tests), API-REV-002 (the pass)
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `N/A` for the tests; source review CRR-004 `Pass`
- Current authoritative result: `Pass`
- What changed in the review result and why: first review of the four test files in `d281288fca`
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| API-F-001, API-F-002 | Resolved | Resolved | API-REV-002 | Now also seen in the packaged app on data of the released app: API-20, API-24 |

- New or remaining finding IDs: none
- Material score or classification changes: none; `Large` and `High` unchanged
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-013 is the founder's check; live suites with paid models not run; `origin/personal` not merged

### CRR-006: Outdated gated tests corrected

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`; API-41, API-42, API-43
- Relevant solution revision IDs: SR-024
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: the failed release smoke check in `release-deployment-report.md`
- Prior authoritative result: `Pass` (CRR-005)
- Current authoritative result: `Pass`
- What changed in the review result and why: eleven test files in `8e4290d804` now want the calls that Grok 2.x names, and read single usage reports from the server's record
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: none
- Material score or classification changes: none; `Large` and `High` unchanged
- Review gap: source review should have searched the gated tests for readers of the removed event fields and of the call count
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: six corrected suites need an account or a paid key and did not run; the signed-in Grok check is delivery's
