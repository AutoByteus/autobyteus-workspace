# API/E2E Test Review Report

## Review Meta

- Review Round: 1. Trigger: `API-REV-001` Pass, test commit `249764f159`, evidence head `83cbe3dbe0`
- Context read (this folder): `requirements-doc.md` (Approved, SR-003), `solution-revision-record.md` (SR-001 to SR-005), `design-spec.md`, `handoff.md`, `implementation-revision-record.md` (IR-001), `architecture-review-revision-record.md` (ARCH-REV-001), `investigation-notes.md`
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass). Record: `code-review-revision-record.md`. Current revision: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`. Execution Coverage Report: `api-e2e-execution-coverage-report.md`. API/E2E record: `api-e2e-revision-record.md`. Delivery record: `N/A`
- API/E2E Result: Pass. Final Validation Confidence: 97.3%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline applied: `TESTING.md`; no conflict or discrepancy
- Supported Product Scenario Basis Confirmed: `Yes`
- No product code changed since CRR-001 (`git diff f95e8ea288 HEAD` outside `tickets/`: the four test files only).

## Changed Durable Test Scope

| Durable Test Path (under `autobyteus-web/tests/e2e/`) | Change | Related | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `app-pages/application-name-language-probe.mjs` | Updated | UC-001, 002, 006; AC-001, 002, 007 | An application's texts follow AutoByteus's language | NL-10 and NL-03 extended |
| `helpers/bilingual-application-page.mjs` | Added | UC-001 to UC-003 | The invented bilingual page both probes bundle | Real SDK; replaces the inline page source |
| `phone/mobile-applications-1001-cases.mjs` | Updated | UC-001; AC-003 | Application language on a paired phone | MSP-1003-1 beside MSP-1001-1, one setup |
| `phone/mobile-shell-probe.mjs` | Updated | AC-003 | Case list | One comment line |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | The new checks sit in the cases that already open the page and switch the language |
| Assertions prove approved requirements | Pass | The page records every render, so a brief English first screen fails. The browser is `en-US` in both probes, so a missing message fails too: the start tag must be `zh-CN` or `en`. NL-03 checks the page while Settings is still open and again after return, with the same load ID, draft and page request count |
| Fixtures and helpers reused | Pass | One page for both probes; the phone setup is shared through `openGarden` |
| Isolation and determinism | Pass | Own node, ports and data root per case; waits on visible state, no sleeps added. The language is taken from `localStorage` in the phone case as in other probes; it is a precondition, not the action under test |
| Large files coherent | Pass | |
| No stale, duplicated or disabled tests | Pass | The old inline page source is removed; the name checks stay |
| Agrees with investigation and evidence | Pass | API-07: 15 of 15, histories `zh-CN`; `en → zh-CN → en`; requests 2 → 2. API-08: both cases pass, one `zh-CN` render, no unknown browser error. The test files did not change after `249764f159`; the runs were on `6f53ebd4ee` |
| Reality check and real trigger | Pass | A bilingual user opens the application, types, switches in Settings and comes back; a Chinese phone user opens it. No held or scripted event |
| Test folder and name | Pass | No new test file in the catalog; the helper is in `tests/e2e/helpers/`. Case ID follows `MSP-<ticket>-<n>`; API-10 passed |
| Within the Independent Group Pick | Pass | `app-pages`, `phone`; outside: None |
| Catalog check | Pass | `pnpm check:test-catalog`: 3780 files, 80 groups, OK (run by me at `83cbe3dbe0`) |
| Group Evaluation | Pass | `app-pages`, `phone` and `app-sdks` answered "one feature"; the catalog's file lists bear it out |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None.
- Seen in `evidence/API-08-first.png`: the phone's bar says "Applications" in English on a Chinese phone. The word is written into `MobileApplicationHost.vue`, which this ticket does not change. That many phone screens are English only is already on record (for example `tickets/done/app-agent-model-change-86/follow-ups.md`, FU-004), so I add no second row.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the four above
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Open before the merge, for delivery:
  1. AC-008 / DEC-007: the guide does not yet say that the application owns its language. Add the sentence from `handoff.md`, then check the guide.
  2. DEC-006: after the Secret Gate push the ticket branch only, no tag, and record a passed SDK `verify` run for the final branch commit. No passed run, no merge.
  3. `origin/personal` moved to `1afe212b18` after the tests; plan the reruns when it is merged in.
