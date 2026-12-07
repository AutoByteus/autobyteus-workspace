# Code Review Report — followups-685 (autobyteus-685)

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, Round H (REQ-H1, AC-H1)
- Investigation Notes Reviewed As Context: not needed beyond the design's Round H cause note
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-019)
- Design Spec Reviewed As Context: `design-spec.md`, "Round H", "H1" (fix rule, lines 451–469)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-019
- Design Review Report Reviewed As Context: N/A (direct route, Small/Low)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: N/A
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (Round H)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-H1
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1 (no earlier code-review result exists for this ticket)
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Fail, `API-REV-H`, AC-H1 not proven
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`, "Round H"
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md`, "Round H"
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-H
- Delivery Revision Record Reviewed (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- Failing Scenario IDs: API-I03 (B-008 on the desktop real stack, 3 of 9 runs), API-I02 X3 (deterministic)
- Exact Failing Commands / Execution Mode: `owner-scoped-file-reads-probe.mjs` B-008 (system Chrome, `env -i`, synthetic seed); the throwaway `useRightSideTabs.apiProbe.spec.ts` X3 under vitest
- Failure Evidence Paths: `evidence/api-e2e/API-I03-real-stack/d2/diag-B-008.json`, `d2/diag-instrumentation.diff`, `evidence/api-e2e/API-I02-token-lifetime/useRightSideTabs.apiProbe.spec.ts.txt`, `x3-fix.txt`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` (direct route; no implementation review was selected)
- Classification evidence or correction required: none. The fix stays in `useRightSideTabs.ts`; Small/Low still holds.

## Review Scope

- Changed implementation and behavior reviewed: `19d57ba0d5` (with `b1c9836c3c`): `useRightSideTabs.ts` (`explicitTabIntent`, `latestIntent`, the intent watcher, the early return in `applyContextualDefault`) and its spec `useRightSideTabs.contextualDefault.spec.ts`.
- Files / areas reviewed to classify: `composables/useRightSideTabs.ts`; `composables/workspace/useWorkspaceRouteSelection.ts` (`onBeforeRouteUpdate` → `invalidateSelectionIntent`); `stores/agentSelectionStore.ts` (`beginSelectionIntent`, `invalidateSelectionIntent`); `composables/useWorkspaceHistorySubjectActions.ts` (`execute`); `components/AppLeftPanel.vue` (intent sites).
- Explicit exclusions: H2 (the doc bullet; API-I07 passed). No general source audit or scorecard (failure-origin round). The durable probe case B-009 is test-reviewed with the next passing round.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-H1: a tab the user picks "once that open has started" stays when the Org's scope arrives; the default applies only when nothing was picked for this open.
- Design-spec behavior map verified against the implementation: the fix rule (design H1) names the open's identity as "the selection the run-tree click starts, or the target's root run" and says a pick belongs to "the open that is in progress". The implementation chose the selection intent token, and assumes the token lives until the open's scope arrives (`useRightSideTabs.ts:27–30`: "the selection clears its token when it commits, which is when the scope arrives"). That premise is false; see below.
- Design review report and round confirmed: N/A (direct)
- Behavior-basis status: `Confirmed` (the failing scenario is REQ-H1's own case)
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| REQ-H1 | Confirmed | Member click → `useWorkspaceHistorySubjectActions.execute` begins token T1 → `openForInspection`, row selection → `router.push` of the Org route → `useWorkspaceRouteSelection`'s `onBeforeRouteUpdate` sees `orgRunId`/`memberAddress` change the `selectionRouteKey` and calls `invalidateSelectionIntent()` (T1 → null) → route commits (`afterEach`) → the active target follows the route and `contextualScopeKey` becomes `agent_org:<id>` → `applyContextualDefault` | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-H1 | REQ-H1, AC-H1 | User | desktop user | open an Org at a member and look at its Artifacts at once | Workspaces view: unfolded Org, member row click, then the Artifacts tab | Normal | as REQ-H1's row above | Artifacts stays at 0.3, 3, 15 s | REQ-H1 names this exact case (FU-751-04, 751's B-003); API-I03 d2 trace | Supported Normal Scenario | Use |
| S-H2 | REQ-H1 | User | desktop user | open a Team member while an Org is shown, then pick a tab | run tree, Team member row while on the Org route | Normal | the click pushes `/workspace`; the route key changes, so the same guard-then-scope order applies (API/E2E, from the code; not run) | the pick stays | `useWorkspaceRouteSelection.ts:27–29`; REQ-H1's rule is stated for "this open", not only Orgs | Supported Normal Scenario | Use (as an affected path, not a separate finding) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The open's identity (the intent token) is cleared by the route guard before that open's scope arrives; a pick in that gap records `explicitTabIntent = null`, and the default then takes the tab back | S-H1, S-H2 | the user's tab click during the open | d2: 46 ms T1 begun; 83 ms `beforeEach`, token cleared; 84 ms Artifacts click (`explicitTabIntent = null`); 93 ms `afterEach`, scope arrives; 119 ms default → `teamMembers` | `d2/diag-B-008.json`; X3 red at `19d57ba0d5` (`x3-fix.txt`); my reading of `useWorkspaceRouteSelection.ts:27–29` and `agentSelectionStore.ts:48–54` | Promote | This ticket | Local Fix in `useRightSideTabs.ts`: the open that a pick belongs to must outlive its token until its scope arrives |
| C-2 | A pick is never released once made (OBS-H-1: X1, X2) | — | none found: every real open and navigation begins an intent while a host is mounted | — | API/E2E's X1/X2; the intent sites listed above | Hold for Evidence | — | Not a finding. A fix for C-1 that ends the pick's open when its scope applies removes the question; no separate mechanism is required |
| C-3 | `projectStore.spec.ts:164` failed once in the whole web suite (OBS-H-3) | — | whole-suite load | unrelated to Round H (no import of `useRightSideTabs`) | `API-I05-web-suite/*` | Promote | Follow-up | FU-H-1 |

## Findings

### CR-H-001 (Local Fix, implementation): a tab picked between the open's route guard and its scope is taken back

- **Scenario:** S-H1 (REQ-H1's case), also S-H2. Fails AC-H1's rendered check 3 of 9 under load; X3 reproduces it deterministically.
- **Cause (confirmed):** `useRightSideTabs` identifies "the open in progress" by `agentSelectionStore.selectionIntent` read **at the pick** (`selectTabExplicitly`, line 107). That token is not alive until the scope arrives: `useWorkspaceRouteSelection`'s `onBeforeRouteUpdate` invalidates it as soon as the open pushes a route with a different selection key, and the route (so the active target and `contextualScopeKey`) updates only after the guards. A pick in between sees `null`, and `applyContextualDefault`'s check `explicitTabIntent !== null && explicitTabIntent === latestIntent` is false, so the default applies.
- **Where the premise is written:** the comment at `useRightSideTabs.ts:27–30` and the spec's first new case (`selectionIntent.value = null` set together with the scope, "as on the real stack"). The spec never models the real order (token cleared, then pick, then scope), which is why it passes.
- **Required outcome (within design H1's rule; the mechanism is the implementer's):** a pick made after an open began and before that open's scope arrives belongs to that open, whether or not the open's token is still set. Keep the spec's existing cases: a pick during an earlier open, or with no open in progress, still gets the default when a newer open's scope arrives (the "open C began and committed" case must stay green). No timers. A possible shape, not prescribed: remember the latest open begun until a scope change applies for it, and attribute a token-less pick to that unapplied open; ending it there also releases the pick (C-2). If you key by the open, check that an interim scope change during the open (for example `null` or the member's own view before the Org's) does not end the open early.
- **Tests to add:** X3 as a durable case in `useRightSideTabs.contextualDefault.spec.ts` (`evidence/api-e2e/API-I02-token-lifetime/useRightSideTabs.apiProbe.spec.ts.txt`), red at `19d57ba0d5`; correct the comment at lines 27–30 to the real token lifetime.
- **Review gap:** none for code review (no implementation review was selected on the direct route). It was not visible from the spec alone; the implementer's own real-stack probe passed at a lower load, where the pick landed after the scope.

## Follow-ups

- Follow-ups this review added: **FU-H-1** (OBS-H-3, `projectStore.spec.ts:164`, non-urgent: no security or data risk; not yet run on the base). Note: the store's `bindingRevision` watcher is `flush: 'sync'`, so the "one `nextTick()` is not enough" reading may not be the cause; the cause is not traced.

## Classification

- `Local Fix`, owned by implementation (CR-H-001).

## Recommended Recipient

- `/implementation_engineer`.
- Rerun plan after the fix (per `reusing-test-results.md`; the fix stays in `useRightSideTabs.ts`): the durable X3 case and `useRightSideTabs.contextualDefault.spec.ts`, `RightSideTabs.spec.ts`, the web typecheck; on the real stack B-008 (repeated, under load as API-I03 ran it) and B-009. The phone probe and the whole web suite stand unless the fix reaches beyond `useRightSideTabs.ts`.
- After API/E2E passes, B-009 (`owner-scoped-file-reads-probe.mjs`) needs its test-code review.

## Residual Risks

- B-008 catches the gap only under load; X3 as a durable spec is the deterministic guard.
- S-H2 (a Team member opened while an Org is shown) is from the code, not run; the X3-style spec covers it if the fix is keyed by the open, not by Org kind.

## Latest Authoritative Result

- Review Decision: **Fail** (failure origin confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (S-H1 is REQ-H1's own case)
- Material-Premise Gate: `Fail` — the implementation's premise that the intent token lives until the open's scope arrives is false (CR-H-001)
- Score Summary: N/A (failure-origin round)
- Failure Origin: implementation defect: the open's identity was cleared before its scope arrived (CR-H-001)
- Recommended Recipient: `/implementation_engineer`
- Notes: validated commit `c63eb934eb` (fix `19d57ba0d5`), API/E2E commit `753da4de84`. OBS-H-1 held (no reachable path); OBS-H-2 is environment only; OBS-H-3 → FU-H-1.
