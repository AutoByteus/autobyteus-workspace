# API/E2E Test Review Report: autobyteus-1050, evaluation instances in a light sandbox

Paths without a root are in this ticket folder or, for tests, in `autobyteus-server-ts/`.

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer`, `API-REV-001` (Pass, 95%)
- Reviewed as context: `requirements-doc.md`, `design-spec.md`, `follow-ups.md`; `SR-008`, `ARCH-REV-004`, `IR-004`
- Original Code Review Report: `code-review-report.md` (`CRR-004`, Pass)
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`; Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- Delivery Revision Record: `N/A`
- Prior unresolved test-review findings rechecked: none
- Project testing guideline applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict or discrepancy
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` | Updated | UC-003, UC-004; AC-005 | What a program in the real sandbox sees and reaches | One case: six closed places are read, written over, added to and removed from |
| `tests/unit/evaluation-instances/evaluation-instances.test.ts` | Updated | UC-007, UC-009; AC-008 | Start, refusals, removal | Three refused starts also check the instance's own temporary folder |

- No durable test file changed: `No`. Reviewed commit: `9ad736e4f9`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | Both extend the case that already had the intent; the helper `temporaryFoldersLeft` says why it exists |
| Assertions prove approved requirements | `Pass` | AC-005 "nothing is written there": content and folder listing of each place are compared from outside, before and after. The six places are those AC-005 names. AC-008: the folder's path is looked up on disk, and `prepared` having one entry keeps the check from passing on nothing |
| Fixtures and helpers reuse repetition | `Pass` | One list `kept` drives reading, writing and comparing |
| Isolation and determinism | `Pass` | Invented home; reads come before writes, so Linux's empty stand-in folders can't feed back. `remove` deletes the temporary folder before the main one, so the check after `waitFor` does not race |
| Large files remain coherent | `Pass` | |
| No stale, duplicated or disabled tests | `Pass` | The former check of two `written` files is covered by the comparison |
| Agrees with the investigation and the evidence | `Pass` | API-05, API-06; both controls fail on a broken product (`evidence/API-05-06-control-mutated.log`); 84 passed on `macos-15`, 82 passed and 2 Mac-only skipped on Ubuntu |
| Reality check and real trigger | `Pass` | UC-003 and UC-009 as written; the real sandbox, and `start` itself |
| Catalog: folder and name of added, moved or renamed tests | `N/A` | None added, moved or renamed |
| Catalog: within the Independent Group Pick | `Pass` | Both in `evaluation-instances`; outside: `None` |
| Catalog: check passes | `Pass` | `pnpm check:test-catalog`: 3813 files in 82 groups, OK (`evidence/API-07-gates.log`) |
| Catalog: Group Evaluation | `Pass` | `evaluation-instances`: one feature, right by its files |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-005 to FU-007 read: outside this ticket and not urgent, right. FU-006: REQ-007 and AC-008 speak of folders, and the control shows the same behavior before this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the two above
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: nothing was run again. `gitleaks` over the two new commits: no leak
