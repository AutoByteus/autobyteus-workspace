# API/E2E Test Review Report — autobyteus-951: connecting a phone over AutoByteus VPN

`T` is this ticket folder.

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1, `Pass`
- Requirements Doc Reviewed As Context: `T/requirements-doc.md`
- Investigation Notes Reviewed As Context: `T/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `T/solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `T/follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: `T/architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Revision Record Reviewed As Context: `T/implementation-revision-record.md` (IR-002)
- Original Code Review Report: `T/code-review-report.md`
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `T/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `T/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `T/api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: N/A, no test changed
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

- No durable test file changed: `Yes`
- Review result when no durable test file changed: `Not Applicable`
- Checked: in the AutoByteus repository `8438cb6123..4c5ab924de` changes files under `T` only; the extension is still at `a2e9622` and the VPN program at `00d00b5`, both without uncommitted changes. `T/probes/api-e2e/` is a record of the run, not a test of the repository

## Proportional Test-Code Checks

N/A, no durable test changed.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-951-03 (High) | UC-001, UC-006, D-6, AC-012: an owner on AutoByteus 1.5.21-beta.13 updates AutoByteus VPN to 1.1.0 and adds a phone | See below | See below | `Local Fix`, implementation |

### CR-951-03 — contract version 8 is taken: this ticket needs version 9

- What changed: `origin/personal` moved from `6a9444ac13` to `422c4228d3`. Since then `4f21d5b441` made contract version 8 mean "extensions bring their own tools and skills". It is published: `v1.5.21-beta.13`, 2026-12-26, and Desktop Control 2.0.0 is in the extension catalog with it. This happened after CRR-002 and is no fault of the implementation or of API/E2E
- Consequence with our number as it is: beta 13 supports version 8, so it would offer and install AutoByteus VPN 1.1.0. It has no `ctx.privateNetwork.phoneAdded`, which `E server/index.mjs:515` calls for every phone code, so Add a phone and New code would fail there. D-6 promises "Needs a newer AutoByteus" and that 1.0.0 stays
- Decided already: design-spec, Change Sequence, release order step 2: "if `personal` already has a version 8, ours becomes 9 in both repositories". No design change
- The merge is no longer clean. By hand: `extension-description.ts`, `extensions.md`, `extension-parts.test.ts`, `autobyteus-web/docs/settings.md`, `extensionsStore.ts` and its spec. Changed on both sides and merged by git: `GLOSSARY.md`, `server-part-host.ts`, `ExtensionsManager.vue` and its spec. The extension repository merges cleanly with its `origin/main` (`8c817ef`), with `README.md` and `scripts/lib/extension-package.mjs` changed on both sides
- Required action: merge `origin/personal` and the extension's `origin/main`; keep the base's meaning of 8 and make this ticket's part version 9 (supported list `1..9`; `PHONE_STATE_CONTRACT_VERSION` in `private-network-role.ts:35`; the comments, tests and documents that say 8 for this ticket; in `E` `extension.json`, `server/index.mjs`, `README.md`, the test). A test shows that an AutoByteus which supports up to 8 refuses the package. Write the merge's rerun plan (`reusing-test-results.md`)
- After it: source review of the merge and the number, then API/E2E for what the rerun plan reaches

## State after this review

CR-951-03 is resolved by IR-003 and accepted in CRR-004 (`code-review-report.md`, round 3). This report keeps the result of API/E2E round 1.

## Follow-ups

- Follow-ups this review added: None (API/E2E added FU-004 and FU-005, neither urgent)

## Latest Authoritative Result

- Result: `Fail` (CR-951-03); the test-code part is `Not Applicable`
- Changed durable test paths reviewed: None
- Unresolved finding IDs: CR-951-03
- Recommended Recipient: `/implementation_engineer`
- Notes: there is no test diff to review, and API/E2E's proof of the ticket's own behavior stands for the commits it ran on. The package is not ready for delivery, because the base took its contract number
