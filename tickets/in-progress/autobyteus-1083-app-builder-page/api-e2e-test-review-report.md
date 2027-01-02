# API/E2E Test Review Report: autobyteus-1083

T = this ticket folder, W = `autobyteus-web`, S = `autobyteus-server-ts`.

## Review Meta

- Review Round: 1 (test-code review; round 6 of all code reviews)
- Trigger: API-REV-002, Pass, from the API/E2E engineer
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-010)
- Design Spec Reviewed As Context: `design-spec.md` (SR-010)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; approved specs `app-builder-page-1083` and `app-builder-rows-1083` in `autobyteus-web-design`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-005)
- Original Code Review Report: `code-review-report.md` (CRR-005)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass, product `91add45702`, tests `5b54ecb373`, HEAD `b39e5a516f`
- Final Validation Confidence: 95.1%
- Prior unresolved test-review findings rechecked: none, first test review
- Project testing guideline(s) applied: root `TESTING.md`, `TEST-CATALOG.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `S/tests/e2e/agent-builder/agent-builder-runs-built-server.e2e.test.ts` | Updated | UC-009; AC-003, AC-018 | Both builder records over a restart, and one unreadable record beside a good one | Real built node |
| `W/tests/e2e/run-list/run-expand-motion-probe.mjs` | Updated | UC-005, 013; AC-021, 022, 024 | REM-09: the builders' rows, frame by frame | Fails without `builderRows.css` |
| `W/tests/e2e/fixtures/builder-rows-motion.mjs`, `builder-rows.page.vue` | Added | as above | Measurement and page for REM-09 | Real row component and CSS |
| `TEST-CATALOG.md` | Updated | | `run-list` names the builders' lists | |
| `W/tests/e2e/app-catalog/application-listing-probe.mjs` | Updated | UC-004, 008, 014; AC-014 to AC-016 | Direct opening, Settings, a second owner window (P03), the refused app's page (P15) | Fails on the code before IR-005 |
| `W/tests/e2e/app-config/application-required-extensions-probe.mjs` | Updated | AC-016 | Back to the app's settings by the card menu | |
| `W/tests/e2e/app-pages/application-full-mode-probe.mjs`, `application-name-language-probe.mjs` | Updated | AC-015, 017 | The Chinese word for Settings; one Open | |
| `W/tests/e2e/phone/mobile-applications-1083-cases.mjs`, `mobile-shell-probe.mjs` | Added, Updated | UC-004, 008, 010; AC-001, 009, 014, 015 | MSP-1083-1: an app link on the phone | Fails on the code before IR-005 |

- No durable test file changed: `No`
- Review result when no durable test file changed: N/A

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each file's header and case titles say what is proved, with the criterion |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Names, reasons, owner detail, row positions. The 2 px allowed for Agent Builder's first unfold are in AC-021 and were confirmed by the user |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `importPhoneProbeApplications`, the run-tree and history fixtures, the probe's own helpers |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own node, data folder and ports; both temporary pages are removed; waits on conditions |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | **Fail** | CR-010 |
| Added, updated, moved, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-01, API-02, `API-03-rerun.txt`, `API-04s-phone-cases.txt`, negative controls included |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Card, link, Reload and Reinstall as a person uses them; answers recorded in the investigation |
| With a test catalog: each added, moved or renamed test is in its group's folder and its name says what it proves | Pass | `phone/mobile-applications-1083-cases.mjs`, like its siblings; two fixtures in `fixtures/` |
| With a test catalog: the changed tests stay within the Independent Group Pick | Pass | agent-builder, run-list, app-catalog, app-config, app-pages, phone. CR-010 is in `workspaces`, also picked |
| With a test catalog: the catalog's check passes | Pass | `pnpm check:test-catalog`: 3852 files in 84 groups, OK (run by me) |
| With a test catalog: the Group Evaluation has an answer for every group with changed tests, and the files bear it out | Pass | All six groups answered "one feature"; right |

Also run by me: phone case-ID spec 5 of 5; `check_secrets.sh 59e7838c8f..HEAD` passes; role identities only.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-010 (Medium) | `W/tests/e2e/workspaces/workspace-responsive-probe.mjs:1146-1171`, `validateApplicationEnteredBoundary` (`test:e2e:workspace-responsive`) | It clicks "Open <name>" on the card of an app that needs no setup, then waits 20 s for `application-page-header` and presses `application-page-enter`. Since this ticket (AC-015) that click goes straight into the app (`useApplicationOpening.ts`), and `ApplicationShell.vue` draws no header there (`v-if="!inFullMode"`). The wait throws, nothing catches it, and the probe ends without writing its results, those of all 18 window sizes included. Read in the code, not run. No evidence on this ticket names this probe | Let the check follow the new way: the settings page by the card menu's Settings, and the app by the card. Keep what it proves: shell and navigation at 700x700, the controls menu, leaving by Applications. Then run the whole probe on an isolated node with a ready app. Its other parts read the left menu, which has a new row. Anything that fails on the base too is a follow-up | `Local Fix`, `api_e2e_engineer` |

CR-010 could have been found in my source review: CRR-001 said "no stale tests" after a search for retired names, not for tests that use the changed way in. I have now searched all packages for tests that enter an app by its card: the others were corrected, or open the address of the settings page, which still works.

## Follow-ups

- Follow-ups this review added: None. FU-007 and FU-008 are rightly outside this ticket

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: the ten files and the catalog above
- Unresolved finding IDs: CR-010
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the changed tests themselves are good; no product defect was found, and the results of API-REV-002 stand. Only the one old probe has to be corrected and run.
