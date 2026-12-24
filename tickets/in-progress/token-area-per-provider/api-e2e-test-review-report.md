# API/E2E Test Review Report: token-area-per-provider (autobyteus-687)

## Review Meta

- Review Round: 1
- Trigger: API-REV-002 (Pass) by the API/E2E engineer
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, SR-023
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`, ARCH-REV-004
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`, IR-003
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`, API-REV-001 and API-REV-002
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`. No conflict or discrepancy found
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

The test changes of API/E2E are all in `d281288fca`. No code or test changed since the tested code `200e79806a`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts` | `Added` | UC-001 to 003; AC-001, 002, 004 to 006, 014, 027, 029 | Usage of a run as an open page is told of it and reads it, and the key that paid | Three scenarios, RUN-USAGE-E2E-001 to 003 |
| `autobyteus-server-ts/tests/e2e/helpers/collaboration-root-harness.ts` | `Updated` | Same | Optional `beforeServer`, closed after the server | Other users call it as before |
| `autobyteus-web/tests/e2e/helpers/token-statistics-seed.mjs` | `Updated` | UC-005; AC-009 | Runs with a subscription and with unknown billing | The engineer's later part (`200e79806a`) was reviewed in CRR-004 |
| `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | `Updated` | UC-005; AC-009 | Sort by Est. cost, both ways | Same |

- No durable test file changed: `No`
- Review result when no durable test file changed: N/A

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | Each scenario has an ID, its criteria and a sentence that says what it proves; the file head says what is real and what is scripted |
| Assertions prove approved requirements instead of incidental implementation details | `Pass` | The notice names only the run. The Team's total equals the sum of its agents, and the delegated run's calls count once, for its delegator. The cost equals tokens times the shown price. After the key is renamed and removed, only its name changes. The probe compares the full order of runs, both ways |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | `Pass` | Uses the existing harness, vault, keyring and usage-query helpers; one small option added to the harness |
| Test isolation and determinism are appropriate for the exercised boundary | `Pass` | Own data folder and vault; Anthropic's address is answered in the process; `fetch` and the environment are restored. Waits are on conditions. The count of notices is taken only after the manager's own usage is saved, and the notice follows the save directly (`RunUsageFeed`), so the later one is the delegated run's |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | `Pass` | 242 lines, one subject |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | `Pass` | The gate `RUN_AGY_FAILURE_E2E` is the one `TESTING.md` names for the scripted program; the three tests ran, none was skipped |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | `Pass` | As planned for API-13 and API-14. Round 2: 3 of 3 pass in `API-11-12-14-e2e.txt`; the order of runs in `API-13-statistics-probe.txt`. Control of round 1: with only the calling run told, 001 and 002 fail. The changed tests are in the group `token-usage`, in the pick; the helper change is additive |
| Each test passes the reality check and enters through its scenario's real trigger | `Pass` | A person watches a Team that delegates; a person moves from a company key to a private one (AC-029). Messages, the model change, the key change and Stop go through the real sockets, GraphQL and vault routes. Nothing is held or delayed. An unknown billing is what usage from before the update has |

Checks I ran on `22c9e01f11`: `check:test-catalog` OK (3,729 files, 65 groups); `scripts/check_secrets.sh origin/personal..HEAD` PASS (78 commits, evidence included). I did not rerun the tests.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the four above
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes: AC-013 is the founder's own check. `origin/personal` (`480382a1bb`, 1.5.21-beta.5) is not merged; a trial merge gives one conflict, `docs/design-cases.md`
