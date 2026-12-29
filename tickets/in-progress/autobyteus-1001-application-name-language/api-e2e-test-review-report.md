# API/E2E Test Review Report

## Review Meta

- Review Round: `1`
- Trigger: API/E2E passed (API-REV-001), sent by `/api_e2e_engineer`
- Requirements Doc Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/requirements-doc.md`
- Investigation Notes Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/solution-revision-record.md` (SR-003)
- Design Spec Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/evidence/`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/implementation-revision-record.md` (IR-002)
- Original Code Review Report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/code-review-report.md` (CRR-002, `Pass`)
- Code Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/code-review-revision-record.md`
- Coverage Investigation: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/api-e2e-revision-record.md` (API-REV-001)
- Current Code Review Revision ID: `CRR-003`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: `N/A` (first test review)
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict or discrepancy
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

`git diff b0404a0b01 848deb4e13 -- autobyteus-web`

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs` | `Added` | UC-001 to UC-006, UC-009; AC-001 to AC-007, AC-010, AC-012; QR-001 | An application's name from the manifest to every screen, on a built node | NL-01 to NL-15 |
| `autobyteus-web/package.json` | `Updated` | — | The script `test:e2e:application-name-language` | — |
| `autobyteus-web/tests/e2e/phone/mobile-applications-1001-cases.mjs` | `Added` | UC-006, UC-007; AC-007, AC-008, AC-010 | The same names on a paired phone | MSP-1001-1 |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` | — | Registers the case | — |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | One case per screen or journey, listed in the file header |
| Assertions prove approved requirements instead of incidental implementation details | `Fail` | TR-001, TR-002. The other cases prove what they say: both sort orders differ from each other, so the order checks are real; NL-03's request counters are first shown to count; NL-15 aborts one named query |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | `Pass` | The project's package fixture and `probe-node-access.mjs`; own helpers for windows, pictures and waits |
| Test isolation and determinism are appropriate | `Pass` | Own node, data root, ports, list and browser contexts; a new window per case. The cases run in a fixed order on one node, as the header lists them |
| Large files remain coherent and navigable | `Pass` | 772 lines, one subject |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | `Pass` | — |
| Coverage agrees with the investigation and execution evidence | `Pass` | The committed probe matches run 9's cases and values; for AC-006 see TR-001 |
| Each test passes the reality check and enters through its scenario's real trigger | `Pass` | I agree with the investigation's answers for NL-11 to NL-15 |
| Test catalog: folder and name | `Pass` | `tests/e2e/app-pages/` and `tests/e2e/phone/`; both names say what they prove |
| Test catalog: within the Independent Group Pick | `Pass` | Outside it: None |
| Test catalog: check passes | `Pass` | `pnpm check:test-catalog`: `3768 test files in 80 groups, 762 folder lines; OK` (GATE-01) |
| Test catalog: Group Evaluation | `Pass` | `app-pages` and `phone` each still one feature; right |

The defects the API/E2E engineer named are fixed in the committed probe: `shot` waits until no transition runs, `mainHas` reads the page's own content, and NL-13 waits for the Agents page itself.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `application-name-language-probe.mjs:428` (NL-06) and `:451` (NL-07): "search by both names" (AC-006) | The query `Garden` also matches the package ID. Garden Planner comes from the list, so its agents and teams have the package ID `application-listing:acme/garden-planner`, and both searches match the package ID too (`AgentList.vue:238`, `AgentTeamList.vue:160`). If the search by the manifest's name broke, both cases would still pass. The wait before it (`:430`, `:453`) is already true from the search for `花园` | Search for `Garden Planner`: with the space, only the manifest's name matches. Wait for the expected result of that query instead of the missing Zebra group | `Local Fix`, `/api_e2e_engineer` |
| TR-002 | `application-name-language-probe.mjs:693-712` (NL-14): "its runs are ordinary again" | The case asserts one application folder and no `斑马笔记`. It only records the run list, so it would also pass if the removed application's run had disappeared | Assert that the run `count the stripes` is listed in its ordinary folder (`workspace` in the recorded run list), or drop that claim from the case | `Local Fix`, `/api_e2e_engineer` |

The product is right in both places as far as the evidence shows. `AgentList.spec.ts` and `AgentTeamList.spec.ts` search for `research work` on definitions without a package ID, which does prove the manifest's name. So neither finding points to a source defect.

After the fix, one run of the desktop probe is enough: no other test and no source changes. Update the evidence of NL-06, NL-07 and NL-14 with it.

## Follow-ups

- Follow-ups this review added: None. FU-002 and FU-003 are recorded and outside this ticket.

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: the four above
- Unresolved finding IDs: TR-001, TR-002
- Recommended Recipient: `/api_e2e_engineer`
- Notes: two assertions in one probe; no source finding. The phone case, the other twelve desktop cases, the script and the registration pass the review.
