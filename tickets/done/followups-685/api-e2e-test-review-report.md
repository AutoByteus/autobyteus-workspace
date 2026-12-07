# API/E2E Test Review Report — followups-685 (autobyteus-685)

## Review Meta

- Review Round: 2 (round 1: CRR-003, Fail CR-T-001)
- Trigger: CR-T-001 fixed, `API-REV-H3a`, commit `52610c9988` (test code only; product code `34ecd8c636`'s). Round 1's trigger: API/E2E Pass, `API-REV-H3` (`34ecd8c636`, code `0575203b85`), commit `94718fe740`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, REQ-H1 / AC-H1 as revised by SR-020
- Investigation Notes Reviewed As Context: N/A
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-019, SR-020)
- Design Spec Reviewed As Context: `design-spec.md`, Round H and SR-020
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: N/A (direct)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-H3, IR-H4)
- Original Code Review Report: `code-review-report.md` (CRR-002, failure origin)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation: `api-e2e-coverage-investigation.md`, "Round H, round 3"
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`, "Round H, round 3"
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-H3, API-REV-H3a)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: CR-T-001 (resolved; see the revision record, CRR-004)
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
| Test isolation and determinism are appropriate for the exercised boundary | Pass | B-010 (round 2): each precondition is observed. The collaboration tab's label is derived from the shown target's `rootKind` (`useRightSideTabs.ts:53`), and the contextual key comes from the same `messages`, so "Team"/"Org" on that tab is the scope itself. Each wait is bounded (60, 30, 10 s) and ends when its condition holds. The pick is asserted to stand just before Back. The `sleep(500)` before that check is not a precondition: it only gives a late default time to show. Round 1: CR-T-001 |
| Large files remain coherent and navigable | Pass | the probe's journeys list; the cases sit next to B-008 |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | — |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | `API-K02-real-stack/h4-*`; the whole probe passes 11/11 |
| Test callers and fixtures exercise an independently established supported scenario | Pass | REQ-H1; S-H3 (browser Back) |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass | real clicks in the run tree and tab list; `page.goBack()` |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-T-001 | `owner-scoped-file-reads-probe.mjs` B-010 (about lines 682–719) | (a) **Precondition by time, not observed.** "Settled: the Team is shown before the pick" is `await sleep(3000)` (likewise `sleep(2000)` after the Org opens). Under the loads this machine runs at (35–160 in Round H), the pick can land before the Team's scope is shown. B-010 then no longer tests an ordinary pick, and it **passes with `79b4426c67`'s composable too**. There, a pick during the Team's open is attributed to that open, kept for the Team's scope, and released at Back, so the Org gets its default. That is a silent false pass of the case's purpose. (b) **First sample after Back races the transition.** `waitForURL` resolves when the browser's history step changes the URL, before vue-router has run its guards and before the Org's scope arrives. Asserting `teamMembers` at +300 ms from there fails a correct product whenever the scope takes longer than that under load (a false fail; TESTING.md Rule 12). | (a) Before the pick, wait for an observed condition that the Team's scope is shown, for example the right panel's content for the Team or the Team member's view, not only the URL. Do the same after the Org opens. Then assert that Artifacts is still selected just before Back (the pick stood). (b) After Back, wait with a bounded limit for the Org's default (or the Org's view); then assert it still holds at +3 s. A wait that ends as soon as its condition holds keeps the case fast, and the regression still fails it (the tab stays `artifacts` until the limit). Rename `pickedAt`. Rerun B-010 at `34ecd8c636` and with `79b4426c67`'s composable (still red). | `Local Fix`, `api_e2e_engineer` | **Resolved (round 2)**: `52610c9988`; at the fix Pass ×2 (`API-K04-b010-review-fix/t1-b010-fix`, `t1-b010-fix2`). With `79b4426c67`'s composable it fails at "Back to the Org shows its default", after observing the Team shown and the pick standing (`t1-b010-79b`). |

B-009 needs no change. Its 0.3/3/15 s samples are AC-H1's own "stays" checks: a late default shows at 3 or 15 s, so a slow scope cannot make it pass falsely. It uses `:not([inert])` for the animating row, as B-008 does.

## Follow-ups

- Follow-ups this review added: None. FU-H-1 (OBS-H-3) stands from CRR-001.

## Latest Authoritative Result

- Result: **Pass**
- Changed durable test paths reviewed: `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs` (B-009, B-010)
- Unresolved finding IDs: none (CR-T-001 resolved)
- Recommended Recipient: `/delivery_engineer`
- Notes: B-010 now proves its own premise: the Team is observed shown before the pick, and the pick is observed standing before Back. It still fails against round 2's regression. The tab labels are English, as the probe's other locators already assume. Follow-up FU-H-1 (OBS-H-3) remains open and non-urgent.
