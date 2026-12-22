# API/E2E Test Review Report

## Review Meta

- Review Round: 1 (test-code review)
- Trigger: API/E2E round 2 passed (API-REV-002)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-013)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-013)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-003, ARCH-REV-006)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001, IR-002)
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 93%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict or discrepancy
- Supported Product Scenario Basis Confirmed: `Yes` (UC-002, UC-003, UC-005, UC-006, UC-011; DEC-017)

## Changed Durable Test Scope

Reviewed: commits `2d4bda1151` and `ef6de862e8`. Paths are under `autobyteus-server-ts/tests/e2e/computers/`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `computer-engine-shared-kept-live.e2e.test.ts` | Updated: second suite, MKC-01 to MKC-07 | UC-002, 003, 005, 006, 011; AC-001, AC-002, AC-003, AC-005, DEC-017 | A computer an agent creates with a name, on a real Computer Engine | Own node and engine; `loginSite` is shared with the first suite |
| `helpers/engine-test-node.ts` | Updated: `newRun()` | UC-006 | A second run on the same node | Taken out of `start()`, which now uses it |
| `plain-computer-live.e2e.test.ts` | Updated: PLC-01 expects `name: null` | UC-009 | A temporary computer's answer | Follows the approved data contract |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One suite, one computer's life in order. The file header says what each case proves, what it needs and how to run it alone |
| Assertions prove approved requirements instead of incidental implementation details | Pass | The site itself reports whether the browser sent the login cookie. Open tabs and what a rebuild leaves of `/root` are recorded, not asserted, because nothing promises them. MKC-06 checks the 10 s limit, which the design sets |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `loginSite`, `openAs`, `signedIn`, `newRun`. The small `signIn` helper stands in MKC-05 and MKC-07; two uses need no shared one |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Test-owned node, home, engine and site; each new sign-in has its own cookie, so a check cannot pass on an older one. Waits poll for a state. Cleanup goes by exact folder |
| Large files remain coherent and navigable | Pass | Both suites are about computers that stay in the real engine |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | MKC-07 skips only without its image, and the header says so. SKL-06 keeps its 35 s wait: that suite could not run here, and MKC-05 covers a stop right after a sign-in |
| Coverage agrees with the investigation and execution evidence | Pass | MKC-01 to MKC-06 passed in one run, MKC-01 and MKC-07 with the final file. The difference for the earlier cases is one optional parameter in two helpers |
| Test callers and fixtures exercise an independently established scenario | Pass | AC-001 to AC-003 and DEC-017. Freezing the browser stands in for one that hangs, which the design review accepted (MP-7) |
| Each test enters through its scenario's real trigger | Pass | Agent tool calls for the agent, the app's routes for the user's Stop, Start and Restart, a real SIGTERM for the node restart |

The new test detects the defect: with the browser closing switched off, MKC-05 records the login as lost after both the Stop and the Restart (`evidence/API-14-red-without-fix-r2/`). The tabs do not come back in that run either, so the fix does not change that.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the three above
- Unresolved finding IDs: none from this review. CR-003 (`Low`, source review) is still open: `autobyteus-server-ts/docs/modules/computers.md` does not name `computer-browser-close.ts` in its file list
- Recommended Recipient: `/delivery_engineer`
- Notes: I ran no test; the diff and the recorded runs were enough. Not proven on the real engine: the idle stop, a stop during a start, a real model's choice of tool, and anything but a Mac with Apple silicon. SKL-01 to SKL-12 were not run again after the stop changed.
