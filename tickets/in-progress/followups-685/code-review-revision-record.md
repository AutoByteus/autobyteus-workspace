# Code Review Revision Record — followups-685 (autobyteus-685)

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E Failure-Origin Review; API-REV-H Fail (AC-H1, B-008) | N/A | Fail — Local Fix (implementation) | CR-H-001 |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review; API-REV-H2 Fail (D-17 regression: X4, X5, B-010) | Fail — Local Fix (CR-H-001) | Fail — Local Fix (implementation) | CR-H-001 (resolved), CR-H-002 |
| CRR-003 | `api-e2e-test-review-report.md` | Test-code review; API-REV-H3 Pass (B-009, B-010) | Fail — Local Fix (CR-H-002) | Fail — Local Fix (API/E2E) | CR-H-002 (superseded by SR-020), CR-T-001 |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code re-review; API-REV-H3a (CR-T-001 fix, `52610c9988`) | Fail — Local Fix (CR-T-001) | Pass | CR-T-001 (resolved) |

## Revision Entries

### CRR-001 — Round H failure origin: a pick between the open's route guard and its scope

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 1 (the first code-review result for this ticket; Round H is direct)
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round H"; API-I03 (B-008, 3 of 9), API-I02 X3
- Relevant solution revision IDs: SR-019
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-H1
- Relevant API/E2E revision IDs: API-REV-H
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix owned by implementation
- What changed in the review result and why: confirmed from the code and the d2 trace that `useWorkspaceRouteSelection`'s `onBeforeRouteUpdate` clears the intent token before the route, and so the Org's scope, updates; `useRightSideTabs` reads the token at the pick, so a pick in that gap counts as "no open" and the default takes the tab back. The comment at `useRightSideTabs.ts:27–30` and the spec's first new case assume the token lives until the scope arrives.
- Supported product scenario / material-premise basis changes: S-H1 (REQ-H1's case) supported; S-H2 (a Team member opened while an Org is shown) affected by the same order. OBS-H-1 held for evidence (no reachable path).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-H-001; follow-up FU-H-1 (OBS-H-3, non-urgent)
- Material score or classification changes: N/A (failure-origin round); Small/Low unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: B-008 shows the gap only under load; X3 as a durable spec is the deterministic guard. B-009 awaits test-code review after a passing round.

### CRR-002 — Round H round 2 failure origin: an open that settles without a pick is never ended

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round H, round 2"; API-J02 X4/X5, API-J04 B-010
- Relevant solution revision IDs: SR-019
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-H2
- Relevant API/E2E revision IDs: API-REV-H2
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Local Fix (CR-H-001)
- Current authoritative result: Fail, Local Fix owned by implementation (CR-H-002)
- What changed in the review result and why: CR-H-001 is resolved on the real router (API-J03, forced gap). The fix ends an open only in the picked branch at a committed scope (`useRightSideTabs.ts:143`). An open that settles with no pick, never clears its token (X5), or brings no scope change (S-H4, from the code) stays "in progress". A later ordinary pick is then attributed to it, and the next token-less scope change (Back) skips the D-17 default. This contradicts REQ-H1's "Unchanged" list and the module comment.
- Supported product scenario / material-premise basis changes: C-2 (OBS-H-1), held in CRR-001, is promoted. Browser Back is an ordinary path, and `useWorkspaceRouteSelection` begins a token only for an execution-link query. New S-H3 (Back, real stack) and S-H4 (another member of the shown Org; from the code). C-4 (a non-null interim scope) is held for evidence; no real-stack trace shows one.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-H-001 | Open (CRR-001) | Resolved | IR-H2, API-REV-H2 | API-J03 gap-fix vs gap-prev (`diag-B-008.json`); the two new durable spec cases are red at `19d57ba0d5` |

- New or remaining finding IDs: CR-H-002
- Material score or classification changes: N/A; Small/Low unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: S-H4 is not run. A review gap of mine in CRR-001: I held C-2 without checking for a route change that begins no token, and my interim-scope note steered the fix toward gating on the commit.

### CRR-003 — Round H test-code review: B-009 sound; B-010 times its precondition and its first sample

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: proportional test-code review after API/E2E Pass, round 1 of the Round H test review
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round H, round 3"; B-009, B-010
- Relevant solution revision IDs: SR-019, SR-020
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-H3, IR-H4
- Relevant API/E2E revision IDs: API-REV-H3
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Local Fix (CR-H-002)
- Current authoritative result: Fail, Local Fix owned by API/E2E (CR-T-001)
- What changed in the review result and why: the implementer returned CR-H-002 as a Design Impact (IR-H3). SR-020 replaced the open tracking with "a pick made while no scope is shown holds for the next scope", and API/E2E passed it (API-REV-H3). B-009 is sound. B-010 settles its precondition with `sleep(3000)`. If the pick lands before the Team's scope under load, the case passes with `79b4426c67`'s composable too (a false pass). Its +300 ms sample after Back starts at the URL change, before the router has run, so a slow scope fails a correct product.
- Supported product scenario / material-premise basis changes: none. B-010 tests S-H3 (CRR-002).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-H-002 | Open (CRR-002) | Resolved by design revision | IR-H3 (Design Impact), SR-020, IR-H4, API-REV-H3 | open tracking removed (`0575203b85`); X4/X5 pass; B-010 red with `79b4426c67`'s composable, green at the fix (`h4-b010-79b/`, `h4-b010-fix/`) |

- New or remaining finding IDs: CR-T-001
- Material score or classification changes: N/A; Small/Low unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: none for the product code. B-010's discrimination depends on CR-T-001's fix.

### CRR-004 — Round H test-code re-review: B-010 observes its scopes; Pass

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: proportional test-code re-review, round 2
- Review scope: `N/A` (test review; B-010 only, B-009 unchanged)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Addendum: CR-T-001"; B-010
- Relevant solution revision IDs: SR-020
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-H4
- Relevant API/E2E revision IDs: API-REV-H3a
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Local Fix owned by API/E2E (CR-T-001)
- Current authoritative result: Pass
- What changed in the review result and why: B-010 replaces its sleeps with bounded waits on the collaboration tab's label. That label comes from the shown target's `rootKind`, the same source as the scope key. The case asserts the pick stands just before Back, and after Back it waits for the Org, then for its default, then holds 3 s. Rerun: at the fix Pass ×2; with `79b4426c67`'s composable it fails at the default after Back, with the Team observed before the pick.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-T-001 | Open (CRR-003) | Resolved | API-REV-H3a, `52610c9988` | `evidence/api-e2e/API-K04-b010-review-fix/t1-b010-fix`, `t1-b010-fix2`, `t1-b010-79b` |

- New or remaining finding IDs: none
- Material score or classification changes: N/A; Small/Low unchanged
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: none for the tests. FU-H-1 open (non-urgent).
