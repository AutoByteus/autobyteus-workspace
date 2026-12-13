# API/E2E Test Review Report — autobyteus-816

## Review Meta

- Review Round: 1
- Trigger: API/E2E API-REV-002 `Pass`, the final disposition of API-REV-001 after CRR-004. Report at `0af3261b41`; tested build `1946b92890`; last product commit `f3252b7a22`.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-009a; UC-001, UC-003..005, UC-007, UC-013, UC-014; AC-005, AC-012)
- Investigation Notes Reviewed As Context: N/A for this bounded review. I re-read nothing beyond what the changed tests rely on.
- Solution Revision Record Reviewed As Context: through SR-009a
- Design Spec Reviewed As Context: `design-spec.md` "The Phone Row" (lines 162-166), Contract A `detail` null without the owner (line 72), Contract D (Reinstall)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-006..009)
- Architecture Review Revision Record Reviewed As Context: N/A (no bearing on test code)
- Implementation Revision Record Reviewed As Context: IR-005, as context for what the tests exercise
- Original Code Review Report: `code-review-report.md` (CRR-003 implementation Pass; CRR-004 failure origin)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-002)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`. F-01..F-04 stay `Fail`, out of scope under FU-006..FU-009.
- Final Validation Confidence: 96.71%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: `TESTING.md`, as the coverage investigation (line 16) records:
  - whole suites and coverage by impact;
  - the new mobile ID form `MSP-<ticket>-<n>` (line 72);
  - isolation and credentials;
  - the listing harness.

  No conflicts or discrepancies.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Scope: the four durable API/E2E paths in `fea66302fa..1946b92890`. The unit, component and integration specs belong to the implementation and were reviewed in CRR-003. The ticket scripts under `evidence/` are execution evidence.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-listing-contract-cut.e2e.test.ts` | Added (135 lines) | UC-001 and UC-007 (update while refused, data kept), UC-003/UC-013 (non-owner caller gets no `detail`, Contract A), UC-014 (Reinstall, Contract D) | The signed-listing write boundary for refused installs on a real built node | API-816-1: the owner sees `detail`, a paired phone gets `detail: null`, then the in-place Update keeps data, settings and secrets. API-816-2: a stale Reinstall offer is refused (newer version listed, older version listed, entry removed), with the files and vault unchanged; the same version then restores. |
| `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` | Updated (+1) | Contract D's owner-only mutation (non-owner callers, UC-013) | The existing owner-gate table, API-46-10 | Adds `reinstallListedApplication` to the table of operations refused for a paired and a made-up credential. This reuses the existing harness. |
| `autobyteus-web/tests/e2e/mobile-applications-816-cases.mjs` | Added (119 lines) | UC-003, with UC-004/005 causes; AC-005; design "The Phone Row" and VIS-021 | Phone rows for refused installs, on their own node | MSP-816-1: listing installs. MSP-816-2: older, newer and damaged file installs. Checks: the name and reason only, no role, link or button, a tap does not open the app, no `applicationListing` request or launch, the grey tile only. |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated (+4) | — | Registers the case module | Adds the import, the call inside the shared `runCase` (selection and duplicate-ID checks apply) and the case index lines. |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The case names say the behavior (for example "rechecks a signed Reinstall offer after damage and restores only the same version"). New phone IDs follow `MSP-816-<n>` (TESTING.md line 72). One non-blocking wording note is under Findings. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Owner vs paired `detail` matches Contract A. The refusals leave the files and vault unchanged, and the same version restores in place (Contract D). The phone row's exact text is `name + reason`, with no actionable element, no launch and no listing request (Phone Row, lines 164-165). The styling asserts are opacity 0.6 and `grayscale(1)` on the tile only, with the row at full opacity; these are the approved UI values (VIS-021, which "The Phone Row" points to), not incidental ones. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reused: the server `listing-harness` (`Studio`, `Publisher`, `packFixture`), `buildConfigurationProbePackage`, and the probe's `runCase`/`serverAt`/`freePort`. One `check(sourceKind)` serves both phone cases. `checkRefusedApplicationsOnPhone` is exported for the one-time release transition script, which avoids a copy. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Each test has its own node, publisher and data directory, with `finally` cleanup. The phone cases run on their own `apps816-*` node. All waits are bounded `waitFor`s; there is no fixed sleep before a positive assert. The post-tap negative check (two animation frames) is backed by the no-launch request listener and by the row having no actionable element. Passed in the default run, the focused run and API-02-listing (21/21). |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | Both new files cover one surface each. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Nothing skipped or disabled; no duplicate IDs (the probe's start check covers the new module). |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Report line 121 and the API-02/03 rows. `API-02-listing.log` 103 and 126-130. `API-03-focused.log` 9-16 and `API-03-default.log` 150-151 and 171-172: rows "Later / Lead Radar / proofline" with their three causes, and `forbidden: []`. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | The scenarios come from the requirements and design. For example, an AutoByteus update refuses an installed app built for the earlier contract (UC-001/003), and a damaged listing install offers Reinstall (UC-014), and a non-owner caller gets no diagnostics (UC-013). The tests only reproduce them. (The existing API-46-10 title cites AC-008 of the ticket that created it; in 816, AC-008 is the Proofline install. The added row proves the owner gate.) |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | The real triggers are a real install, settings and data through the public API, a restart, real pairing and touch, and the owner's mutation. The contract cut is recreated by editing the installed manifest's contract number, and the phone cases seed a node's registry. Both stand in for "this node accepted these packages before the cut", the approved stand-in (DEC-007). They produce the same on-disk state an upgraded node has. The damage case (`{`) is the real damaged-file state. |

## Findings

None that blocks the review. One non-blocking wording note:

- **Note N-1 (no action required to pass):** the case index in `mobile-shell-probe.mjs` (line 250) describes MSP-816-1 as "guidance only". The approved phone row has no instruction (design-spec "The Phone Row": "no version offer and no instruction"), and the test correctly asserts name + reason only. The comment's word is stale. "name and reason only", as on line 249, would match. It can be fixed in passing at finalization.

## Follow-ups

- Follow-ups this review added: None.
- FU-006..FU-009 (CRR-004) still stand. Later server and phone reports name them while they apply (TESTING.md rule 9).

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the four above
- Unresolved finding IDs: none (N-1 is a non-blocking note)
- Recommended Recipient: `delivery_engineer`
- Notes:
  - No rerun was needed: every changed assertion could be judged from the diff and the recorded logs.
  - The CRR-003 implementation Pass and the CRR-004 failure origin are unchanged.
  - Docs impact from CRR-003 stays with delivery: `autobyteus-web/docs/applications.md`.
