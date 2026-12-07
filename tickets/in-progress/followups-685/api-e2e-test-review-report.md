# API/E2E Test Review Report — followups-685 (autobyteus-685)

## Review Meta

- Review Round: 1 (Round H; the first test-code review of this ticket's Round H durable cases)
- Trigger: API/E2E Pass, `API-REV-H3` (`34ecd8c636`, code `0575203b85`), commit `94718fe740`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, REQ-H1 / AC-H1 as revised by SR-020
- Investigation Notes Reviewed As Context: N/A
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-019, SR-020)
- Design Spec Reviewed As Context: `design-spec.md`, Round H and SR-020
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: N/A (direct)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-H3, IR-H4)
- Original Code Review Report: `code-review-report.md` (CRR-002, failure origin)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`, "Round H, round 3"
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`, "Round H, round 3"
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-H3)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none existed
- Project testing guideline(s) applied: `TESTING.md` (load section and Rule 12: "A timing failure under load is the test's to fix"; one browser probe at a time). No conflict.
- Supported Product Scenario Basis Confirmed: `Yes`. B-009 is REQ-H1's Team case. B-010 is D-17 (REQ-H1's "Unchanged" list), the path CRR-002 established as S-H3 (browser Back).

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs`, case B-009 | Added (Round H) | REQ-H1, AC-H1 (Team case of B-008) | a Team member click, then Artifacts at once; Artifacts at 0.3, 3, 15 s | same shape as B-008 |
| same file, case B-010 | Added (round 3) | REQ-H1 "Unchanged" / D-17; CRR-002 S-H3 | an ordinary pick, then Back to the Org gives the Org its default | red with `79b4426c67`'s composable (`h4-b010-79b/`) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Both case descriptions name the requirement and the steps. Minor: in B-010, `pickedAt` holds the time Back's URL was seen, not a pick |
| Assertions prove approved requirements instead of incidental implementation details | Pass | the selected tab's `data-tab-name` and the panel text (B-009); the selected tab (B-010) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `freshPage`, `fileOf`, `shot`, and the same locators as B-008. B-010 defines its own `selected`/`waitTab`, which is acceptable inside one case |
| Test isolation and determinism are appropriate for the exercised boundary | **Fail** | B-010: CR-T-001 |
| Large files remain coherent and navigable | Pass | the probe's journeys list; the cases sit next to B-008 |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | — |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | `API-K02-real-stack/h4-*`; the whole probe passes 11/11 |
| Test callers and fixtures exercise an independently established supported scenario | Pass | REQ-H1; S-H3 (browser Back) |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass | real clicks in the run tree and tab list; `page.goBack()` |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-T-001 | `owner-scoped-file-reads-probe.mjs` B-010 (about lines 682–719) | (a) **Precondition by time, not observed.** "Settled: the Team is shown before the pick" is `await sleep(3000)` (likewise `sleep(2000)` after the Org opens). Under the loads this machine runs at (35–160 in Round H), the pick can land before the Team's scope is shown. B-010 then no longer tests an ordinary pick, and it **passes with `79b4426c67`'s composable too**. There, a pick during the Team's open is attributed to that open, kept for the Team's scope, and released at Back, so the Org gets its default. That is a silent false pass of the case's purpose. (b) **First sample after Back races the transition.** `waitForURL` resolves when the browser's history step changes the URL, before vue-router has run its guards and before the Org's scope arrives. Asserting `teamMembers` at +300 ms from there fails a correct product whenever the scope takes longer than that under load (a false fail; TESTING.md Rule 12). | (a) Before the pick, wait for an observed condition that the Team's scope is shown, for example the right panel's content for the Team or the Team member's view, not only the URL. Do the same after the Org opens. Then assert that Artifacts is still selected just before Back (the pick stood). (b) After Back, wait with a bounded limit for the Org's default (or the Org's view); then assert it still holds at +3 s. A wait that ends as soon as its condition holds keeps the case fast, and the regression still fails it (the tab stays `artifacts` until the limit). Rename `pickedAt`. Rerun B-010 at `34ecd8c636` and with `79b4426c67`'s composable (still red). | `Local Fix`, `api_e2e_engineer` |

B-009 needs no change. Its 0.3/3/15 s samples are AC-H1's own "stays" checks: a late default shows at 3 or 15 s, so a slow scope cannot make it pass falsely. It uses `:not([inert])` for the animating row, as B-008 does.

## Follow-ups

- Follow-ups this review added: None. FU-H-1 (OBS-H-3) stands from CRR-001.

## Latest Authoritative Result

- Result: **Fail**
- Changed durable test paths reviewed: `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs` (B-009, B-010)
- Unresolved finding IDs: CR-T-001
- Recommended Recipient: `/api_e2e_engineer`
- Notes: product code is not in question. AC-H1's proof stands at `34ecd8c636`, and the change is test-only. After the fix: rerun only B-010, at the fix and with `79b4426c67`'s composable. Then a proportional re-review of B-010 follows before delivery.
