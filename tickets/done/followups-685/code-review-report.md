# Code Review Report — followups-685 (autobyteus-685)

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, Round H (REQ-H1 and its "Unchanged" list, AC-H1)
- Investigation Notes Reviewed As Context: not needed beyond the design's Round H cause note
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-019)
- Design Spec Reviewed As Context: `design-spec.md`, "Round H", "H1" (fix rule, lines 451–469)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-019
- Design Review Report Reviewed As Context: N/A (direct route, Small/Low)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: N/A
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` ("Round H, Local Fix CR-H-001 (IR-H2)")
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-H1, IR-H2
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Fail, `API-REV-H2` (`577287feed`, fix `79b4426c67`), AC-H1 not proven: the D-17 default is skipped after a later pick
- Prior Review Round Reviewed: 1 (`CRR-001`, CR-H-001)
- Latest Authoritative Round: 2
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`, "Round H, round 2"
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md`, "Round H, round 2"
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-H, API-REV-H2
- Delivery Revision Record Reviewed (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- Failing Scenario IDs: API-J02 X4, X5 (throwaway spec); API-J04 B-010 (Back to the Org, real stack)
- Exact Failing Commands / Execution Mode: `useRightSideTabs.apiProbe.spec.ts` X4/X5 under vitest at the fix, the base and `19d57ba0d5`; the throwaway probe case B-010 (`page.goBack()`), system Chrome, `env -i`, synthetic seed
- Failure Evidence Paths: `evidence/api-e2e/API-J02-token-lifetime/useRightSideTabs.apiProbe.spec.ts.txt`, `xr2-fix.txt`, `xr2-f40cb87d18.txt`, `xr2-19d57ba0d5.txt`; `evidence/api-e2e/API-J04-back-navigation/back-fix/`, `back-base/`, `b010-throwaway-case.diff`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` (direct route)
- Classification evidence or correction required: none. The fix stays in `useRightSideTabs.ts`.

## Review Scope

- Changed implementation and behavior reviewed: `79b4426c67`: `useRightSideTabs.ts` (`followOpen`, `openInProgress`, `openCommitted`, `explicitTabOpen`, `pickedScopeKey`, the explicit branch of `applyContextualDefault`) and its two new spec cases.
- Files / areas reviewed to classify: `composables/useRightSideTabs.ts` (lines 27–45, 111–165); `composables/workspace/useWorkspaceRouteSelection.ts` (a route change begins a token only when its query is an execution link; `onBeforeRouteUpdate` only clears); the round's spec diff.
- Explicit exclusions: H2 (passed in round 1). No general source audit or scorecard. B-009 is test-reviewed with the next passing round.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-H1 keeps a pick made during an open for that open's scope. Its "Unchanged" list keeps D-17: the default applies when the user has not picked a tab **for this open**, and a scope change otherwise gets its default.
- Design-spec behavior map verified against the implementation: design H1: "When the scope key's next change belongs to the same root run as the open in progress at the pick, take that key as applied"; "Keep the existing rules". The module comment of `79b4426c67` states the same: "another scope releases it and gets its default". The code does not do that for a pick made after an open settled.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none. A pick surviving Back would be a D-17 change, which nobody approved.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| REQ-H1 (pick during an open) | Confirmed | API-J03: the forced gap pick holds at `79b4426c67` and fails at `19d57ba0d5` on the real router | — |
| REQ-H1 "Unchanged" (D-17 default after a scope change) | Confirmed | Back to the Org route changes the selection key; `onBeforeRouteUpdate` clears (no token begins, as the query is not an execution link); the target follows the route; `contextualScopeKey` changes; `applyContextualDefault` must apply the default | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-H1 | REQ-H1, AC-H1 | User | desktop user | open an Org at a member and look at its Artifacts at once | member row click, then Artifacts | Normal | as round 1 | Artifacts stays | REQ-H1; API-J03 | Supported Normal Scenario | Use (resolved) |
| S-H3 | REQ-H1 "Unchanged", D-17 | User | desktop user | look at a Team member's Artifacts, then go back to the Org seen before | Org member open; Team member open; Artifacts; browser Back | Normal | Back changes the route key with no token; the target follows the route; the scope changes | the Org's default (Messages), as on the base | API-J04 real stack (fix `artifacts`, base `teamMembers`); the web client runs in a browser (`nodeStore.removeRemoteNode`: "null in a browser"), and Back there is an ordinary action | Supported Normal Scenario | Use |
| S-H4 | D-17 | User | desktop user | open another member of the Org already shown, later pick a tab, then go Back to an earlier run | member click (scope key unchanged), pick, Back | Normal | the open's route push clears its token; its scope key does not change, so no scope "arrives" for it | the earlier run's default | my reading of `79b4426c67` (below); not run | Supported Normal Scenario | Use (a case the fix must also cover) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | CR-H-001 (gap pick) | S-H1 | — | — | API-J03 at `79b4426c67` vs `19d57ba0d5` | Resolved | This ticket | — |
| C-2 (round 1, held) | A pick is never released (OBS-H-1) | S-H3, S-H4 | browser Back, or any route change that begins no token | the stale open captures a later pick; the next token-less scope keeps it | API-J02 X4/X5, API-J04 | **Promote** (was Hold for Evidence in CRR-001) | This ticket | CR-H-002 |
| C-4 | A non-null interim scope during an open (before its scope) | — | none seen: the real-stack traces (round 1 d1/d2; IR-H2) show `null` → the Org's key | — | the implementer's spec case "keeps the pick through an interim scope" constructs it | Hold for Evidence | — | Do not let a constructed case shape the rule. A `null` interim is real and must not end the open |

## Findings

### CR-H-001 — Resolved (CRR-002)

- API-J03: a pick forced into the gap (token cleared, route not yet updated) holds at 0.3/3/15 s at `79b4426c67`; the same order fails at `19d57ba0d5`. The two new durable spec cases fail at `19d57ba0d5`.

### CR-H-002 (Local Fix, implementation): an open that settles without a pick is never ended, so a later pick is held across scope changes

- **Scenario:** S-H3 (API-J04 B-010, real stack): Org member open → Team member open → Artifacts → Back. The Org shows Artifacts; on the base it shows its default. Same as X4 and X5 in the spec. Also S-H4.
- **Cause (confirmed by reading `79b4426c67`, matching X4/X5):**
  - `openInProgress` is set to `null` only inside `if (explicitTabOpen !== null && explicitTabOpen === openInProgress)`, and only when `openCommitted` is true (line 143). An open whose scope arrives with no pick stays "in progress".
  - A later, ordinary pick then records `explicitTabOpen = openInProgress` (line 114): the stale open.
  - The next scope change that begins no token (Back) enters the explicit branch, sets `pickedScopeKey`, and skips the default.
  - X5: an open that pushes no route (a Team member on plain `/workspace`) never clears its token. `openCommitted` stays false, so even a picked open never ends; the explicit branch returns on every later scope change.
  - S-H4: an open whose scope key does not change (another member of the Org already shown) gets no `applyContextualDefault` call at all, so "end at its scope" alone does not end it either.
- **Against:** REQ-H1's "Unchanged" D-17 list, design H1 ("Keep the existing rules"), the module comment's own last sentence, and the base.
- **Required outcome (the mechanism is the implementer's; within design H1):**
  - A pick belongs to an open only while that open's scope has not yet arrived. Once the open has settled (its scope applied, picked or not, or its scope turned out to be the one already shown), a pick is an ordinary pick: the next different scope gets its default, as on the base.
  - The end must not depend on the token being cleared: some opens never clear it (X5).
  - Keep green: X1–X3, the "open C began and committed" case, the same scope reopened keeps its tab, Projects, a pick with no host mounted.
  - A `null` key during an open is not its scope. Only build in a non-null interim-scope rule if you can show one on the real stack (C-4). Otherwise rewrite that spec case to the evidenced shape (a `null` interim), per rule 11.
  - No timers.
  - Design H1 also allows "the target's root run" as the open's identity. If the token cannot express "settled" for S-H4, that is an option. If neither works within `useRightSideTabs`, return it to the Solution Designer rather than widening the fix.
- **Tests to add:** X4 and X5 as durable cases (source: `API-J02-token-lifetime/useRightSideTabs.apiProbe.spec.ts.txt`), red at `79b4426c67`, plus an S-H4 case: an Org shown, a new token, the token cleared with the scope unchanged, a pick, then a token-less change to a chat → `progress`.
- **Review gap (mine, CRR-001):** I held OBS-H-1 (a pick never released) for evidence on API/E2E's note that no reachable path was found, and called releasing it optional. One check would have found the path: `useWorkspaceRouteSelection` begins a token only for an execution-link query, so an ordinary route change such as Back changes the scope with no token. That gap was already present at `19d57ba0d5` (X5 fails there too). My CR-H-001 note about an interim scope also pointed toward gating the open's end on something other than its scope. The implementer's choice of `openCommitted` follows from it.

## Follow-ups

- Follow-ups this review added: None (FU-H-1 from CRR-001 stands).

## Classification

- `Local Fix`, owned by implementation (CR-H-002).

## Recommended Recipient

- `/implementation_engineer`.
- Rerun plan after the fix (`reusing-test-results.md`; the fix stays in `useRightSideTabs.ts`):
  - X1–X5, the S-H4 case, the contextual-default spec and the other spec files that reference `useRightSideTabs`, and the web typecheck;
  - on the real stack: the forced-gap variant, B-010 (Back), and B-008/B-009.
  - The whole web suite and the phone probe stand unless the fix reaches further.
- After API/E2E passes, B-009 (and B-010, if it becomes durable) need test-code review.

## Residual Risks

- S-H4 is from the code, not run.
- Back in the packaged desktop app was not tried; the browser client is enough to establish the path.

## Latest Authoritative Result

- Review Decision: **Fail** (failure origin confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (S-H3 is an ordinary navigation; D-17 is an approved "Unchanged" rule)
- Material-Premise Gate: `Fail`. The fix assumes every open ends by a picked branch at a committed scope; opens with no pick, no token clearing, or no scope change never end (CR-H-002).
- Score Summary: N/A (failure-origin round)
- Failure Origin: implementation defect (CR-H-002), with an earlier review gap of mine (CRR-001 held C-2)
- Recommended Recipient: `/implementation_engineer`
- Notes: validated `577287feed` (fix `79b4426c67`), API/E2E commit `997950ceb9`. CR-H-001 resolved.
