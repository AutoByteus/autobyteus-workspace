# API/E2E Test Review Report

Provider organizations in the Key Vault (part A of autobyteus-937), Task autobyteus-1097.
Path prefixes: `E/` = `autobyteus-server-ts/tests/e2e/`, `P/` = `autobyteus-web/tests/e2e/`.

## Review Meta

- Review Round: 1
- Trigger: API-REV-001, `Pass`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, part A
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, SR-016 to SR-021
- Design Spec Reviewed As Context: `design-spec.md`, `data-contract.md`
- Supplemental Task Artifacts Reviewed As Context: Product `ui-ux-spec.md`, commit `eaa23a5e`, accessibility section and part A rows
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-003
- Implementation Revision Record Reviewed As Context: IR-003
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 96.0%
- Prior unresolved test-review findings rechecked: None
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md`, `TEST-CATALOG.md`; none
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Reviewed: `git diff 7f7300e723..cb725caa70`, 8 files, no product code.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `E/app-data-migrations/provider-organizations-startup.e2e.test.ts` | Added | UC-022, 033; AC-110, 114, QR-103 | Upgrade, failed conversion with retry, damaged entry, on a built server | 3 tests |
| `E/app-data-migrations/helpers/labelled-vault-install.ts` | Added | Same | An installation as `v1.5.24-beta.7` left it | Builds on `faithful-upgrade-ledger.ts` |
| `E/secret-management/secrets/shared-organization-lifetime.e2e.test.ts` | Added | UC-023 to 030; AC-110, 111, 116, 117, 120, 122 | One organization's life, seen from a connected node | |
| `E/secret-management/secrets/organization-key-removal.e2e.test.ts` | Added | UC-023, 028; AC-116 | The same on the node that owns the vault | |
| `E/secret-management/secrets/gemini-organization.e2e.test.ts` | Added | UC-028; AC-116 | No fallback from AI Studio to Express | |
| `P/llm-providers/provider-api-key-save-probe.mjs` | Updated | UC-023 to 027; AC-116 to 118, 121 | The key page in Chrome | |
| `P/token-usage/token-statistics-ui-probe.mjs` | Updated | Baseline fix | Waits for the answer, not only for the request | Own commit `4f256c3887` |
| `P/runtime-availability/agent-runtimes-now-probe.mjs` | Updated | Baseline fix | File scan skips sockets | Own commit `c2834314ae` |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each test name states the behavior it proves |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Which key reached the provider is read from the request itself, so a wrong fallback would show (`0` is the unchosen default). The upgrade test compares whole usage rows and every original ciphertext, after the update and after a second start. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Uses the existing node, sharing, agent and usage helpers; the released install is one shared helper. Remark 1 below |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own data folders, free ports, loopback provider, invented values. Waits are for events, never for a fixed time. Everything is stopped and removed in `finally`, also after a failure. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The owning-node and the connected-node test walk different key paths |
| Coverage agrees with the coverage investigation and execution evidence | Pass | API-05, 06, 07g, 08, 09r, 10r, 13 and 14 name these files. Each was run on the working copy and committed 1 to 11 minutes after its pass; the recorded test names and counts match the committed files. |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Real starts, REST calls of the page, real agent turns. Damage and repair are made only while the node is stopped, as AC-114 describes. |
| Each added test is in its group's folder and its name says what it proves | Pass | `migrations`: startup test. `secrets`: the other three. Folder and name right |
| Changed tests stay within the Independent Group Pick | Pass | `migrations`, `secrets`, `llm-providers`, `token-usage`, `runtime-availability`: all picked. Outside: none |
| The catalog's check passes | Pass | `pnpm -s check:test-catalog`: 3,847 files, 86 groups, OK |
| Group Evaluation answers every group with changed tests, and the files bear it out | Pass | The five groups above, each "one feature": right. Counted now: `migrations` 40, `secrets` 35. The evaluation's 34 is from before the last file was added, as its note says. |

## Findings

None.

Remarks, no action needed:

1. `organization-key-removal` and `shared-organization-lifetime` each carry the same small provider stand-in and the same `start` and `turn` steps, about 25 lines. If a third test needs them, they belong in a shared helper.
2. In `provider-api-key-save-probe.mjs` the new line "Browser errors after the deliberate rejection" allows no error at all, so the older check right after it can no longer fail. Harmless.

API/E2E's two observations on the product, checked against the sources:

- Key-field errors without `aria-invalid` / `aria-describedby`: not a defect of this ticket. Product's accessibility section sets "the product's present level" as its target and keeps "the app's present key field … as they are"; the design spec's list of binding rules does not name that section. The base field is the same.
- A connected node's page up to 60 s behind: unchanged from the base and not in the requirements of part A.

## Follow-ups

- Follow-ups this review added: None. FU-002 (API/E2E) is rightly outside this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the 8 above
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: I ran the catalog check and the secret gate; the suites were not rerun. Not validated by anyone: the result merged with `origin/personal`, which is 75 commits past the merge base.
