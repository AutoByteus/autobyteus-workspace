# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved through SR-009): REQ-005, AC-006, AC-008, SCN-004, § UI states ("sign-in failed (Studio's text)"), TXT-FIX-*
- Investigation Notes Reviewed As Context: not needed for the classification
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-005..SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (SR-009): DS-005, § Guidance For Implementation l.388, interface table l.248
- Supplemental Task Artifacts Reviewed As Context: `probes/README.md`
- Relevant Solution Revision IDs: SR-005..SR-009
- Design Review Report Reviewed As Context: N/A for this round (the design spec cites ARCH-REV-002 for the l.388 mechanism)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (origin of the "first reading" note)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003
- Code Review Revision Record: `tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: `3`
- Review Scope: `N/A` (failure-origin round)
- Review Scope Evidence (round >1): N/A
- Trigger: API-REV-001 Fail from `/api_e2e_engineer` (F1..F3), preliminary `Local Fix` (implementation)
- Prior Review Round Reviewed: 2 (CRR-002, on the pre-732 base; the ticket was re-based and redesigned in SR-005 and went the direct route since)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md` (§ Cases API-11, API-12, API-16; § Findings)
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record Reviewed (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- Failing Scenario IDs: API-11 (F1), API-12 (F2), API-16 (F3)
- Exact Failing Commands / Execution Mode: `journey-codex-signin.mjs <out> signin` (control `settings-control`), `journey-codex-signin.mjs <out> fresh` and `checks-off`, `journey-stale-controls.mjs <out>` (`probes/README.md`); built node, real CLIs, headless Chromium; product code identical to `8ab9d66025`
- Failure Evidence Paths: `evidence/API-10-11-codex-sign-in.log` (l.179 `DID_NOT_FINISH`, l.211 `failureTextShown: false`), `API-11-*.png`; `evidence/API-12-sign-in-before-any-runtime-check.log` (`installed: false`, `checkedAt: null`, `AGENT_RUNTIME_NOT_INSTALLED`, `codexLoginProcesses: 0`), `API-12-just-started-after-click.png`; `evidence/API-16-deleted-saved-team.log` (fixes l.55/l.123, runtime/model `disabled: true` l.141-159), `API-16-*.png`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review` (direct route since SR-005)
- Independent source review required by the classification: `Failure-origin exception`
- Classification evidence or correction required: none; the three corrections stay in the notice's sign-in fix and notice builder and do not change the size or risk.

## Review Scope

- Changed implementation and behavior reviewed: only the paths of F1..F3.
- Files / areas reviewed: `autobyteus-web/components/applications/setup/ApplicationRuntimeSignInFix.vue`; `autobyteus-web/composables/settings/useAgentRuntimes.ts` (`refresh`, `check`, `mutate`, `announcementsBetween`); `autobyteus-web/components/settings/agent-runtimes/AgentRuntimeRow.vue` l.105, l.159-165 (Studio's DID_NOT_FINISH handling); `autobyteus-server-ts/src/runtime-management/agent-runtimes/agent-runtime-status-service.ts` (`startSignIn` l.229-256, `requireIdleInstalledRow` l.382-391, `checkAll` l.142-151, constructor initial row; not changed by this ticket); `autobyteus-web/utils/application/applicationLaunchReadinessNotice.ts` (`slotLetsUserChoose`, `choosable`); history of both web files back to `9fcfb69aa9`.
- Checks I ran myself: none. The API/E2E reproductions are complete and consistent with the code (each evidence value matches the branch the code takes).

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior / Requirement | Status | Path And Evidence |
| --- | --- | --- |
| AC-006 alternate "sign-in not finished: Studio's own failure text"; requirements § UI states "sign-in failed (Studio's text)" | Approved behavior, still current | Server `startSignIn` sets `operation = { kind: "signIn", state: "didNotFinish" }` when the login ends without a sign-in; Studio's row renders it (`AgentRuntimeRow.vue` l.159-165, `settings.agentRuntimes.signIn.failed` "Sign-in didn't finish. Try again."). The sign-in fix's `mode` handles only `RUNNING`, so `DID_NOT_FINISH` falls through to `button` with no text. |
| AC-006 main "the button starts Studio's sign-in" | Approved behavior, still current | `startSignIn()` → `refresh()` only when there are no rows, then `signIn` → server `requireIdleInstalledRow` throws `AGENT_RUNTIME_NOT_INSTALLED` while the row is unchecked (`installed: false` from the constructor until `check()` / a background check). `mutate` swallows the refusal (by design: "the rows read right after show the node's state"), and the notice row has no refusal state, so nothing changes. |
| REQ-005 (a) "choose another runtime or model … shown only when the agent lets the user choose"; AC-008 "saved choice no longer valid → Reset to defaults" | Approved behavior, still current | `choosable` takes every slot named by any readiness issue and asks only `slotLetsUserChoose` (manifest `supportedLaunchConfig`). For a `SAVED_*` issue the slot's runtime and model fields are disabled (no baseline), so the CHOOSE fix is offered where it cannot be done. |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-004 (declined) | AC-006 alternate | User | Studio user, Codex signed out | sign in from the notice, but decline or abandon in the browser | notice → "Sign in to Codex App Server" | Explicit Edge | sign-in fix → `useAgentRuntimes.signIn` → server login process → `didNotFinish` | Studio's failure text, button to try again | requirements name the state and its text | Supported Explicit Edge Scenario | Use (F1) |
| SCN-004 (fresh node) | AC-006, SCN-A1 | User | Studio user | open the app right after starting Studio (the desktop app starts its server at launch) and sign in | notice → button | Normal | sign-in fix → server `startSignIn` → `requireIdleInstalledRow` on an unchecked row | sign-in starts | the first background check comes 60–120 s after start, never with update checks off until Settings → Agent Runtimes is opened (measured 6 s and 141 s) | Supported Normal Scenario | Use (F2) |
| SCN-007 / AC-028 (deleted saved team) | REQ-005 (a), AC-008, AC-028 | User | Studio user | open an app whose saved shared team was deleted | Agent Teams delete → Applications → app | Explicit Edge | GET view `SAVED_*`, no baseline → notice builder → CHOOSE fix; slot fields disabled | only fixes the page allows: Reset to defaults / choose again | requirements AC-008, AC-028 | Supported Explicit Edge Scenario | Use (F3) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-15 | Sign-in fix ignores `SIGN_IN / DID_NOT_FINISH` | SCN-004 (declined) | user declines in the browser | `mode` → `button`; no failure text | API-11 log l.179/l.211; code `mode` | Promote | This ticket | CR-004 |
| C-16 | Sign-in fix only reads before `signIn`; the node refuses an unchecked runtime | SCN-004 (fresh node) | user opens the app soon after start, or with update checks off | `refresh()` → `signIn` → `AGENT_RUNTIME_NOT_INSTALLED` swallowed → nothing happens | API-12 log; server l.382-386; design l.388 prescribes `refresh()` | Promote | This ticket | CR-005 |
| C-17 | CHOOSE fix offered for a slot whose only issue is a stale saved choice | SCN-007 / AC-028 | user deleted the saved team | notice says "Choose another runtime or model below" while the fields are disabled | API-16 log l.55, l.141-159 | Promote | This ticket | CR-006 |
| C-18 | A refused sign-in shows no message at all | SCN-004 | any refusal (busy, not installed) | silent | `useAgentRuntimes.mutate` comment: refusals show through the rows read next; the notice shows no row | Promote as part of CR-005 | This ticket | Once the check precedes sign-in, a refusal is rare (busy); the design decides whether the notice states it |

## Findings

Earlier findings: CR-001 and CR-002 resolved in CRR-002. CR-003 (team loading line) was carried into the SR-005 port (design § Guidance: "from `git show 583f32149a` for CR-003"); not re-examined in this round.

### CR-004 — A sign-in that does not finish shows nothing (F1; Local Fix, implementation)

- Requirement: AC-006 alternate outcome, requirements § UI states "sign-in failed (Studio's text)".
- Origin: implementation defect. `ApplicationRuntimeSignInFix.vue` `mode` has no `DID_NOT_FINISH` branch; its spec has no case for it.
- Review gap: yes, mine. Round 1 reviewed this component (C-11) against the same requirement, and the missing state is visible in the source. The component is unchanged since `9fcfb69aa9`.
- Required action: when the row's operation is `SIGN_IN` / `DID_NOT_FINISH`, show Studio's failure text (reuse `settings.agentRuntimes.signIn.failed`, as `AgentRuntimeRow` does) with the button to try again. Add a spec case.

### CR-005 — The sign-in button is refused on a node that has not checked its runtimes (F2; Design Impact)

- Requirement: AC-006 ("starts Studio's sign-in"), SCN-004.
- Origin: the reviewed design. Design spec l.388 prescribes the mechanism: "`ApplicationRuntimeSignInFix` takes a first reading (`useAgentRuntimes` `refresh()`) before starting sign-in (… review note of ARCH-REV-002)". The implementation does exactly that. The existing server contract, which this ticket did not change, accepts a sign-in only for a checked runtime: `requireIdleInstalledRow` needs `installed`, and rows start `installed: false` until `checkAll()` or the background check runs. A read cannot satisfy that.
- Why Design Impact rather than Local Fix: the fix needs a design decision with a trade-off. Options are (a) the sign-in fix calls `useAgentRuntimes.check()` before `signIn` when the row is unchecked, or (b) the server's `startSignIn` reads the installed version itself. Option (a) has the application page start a runtime check, which clears finished results on every row and starts version reads. `useAgentRuntimes` documents that some surfaces must not start checks (`checkOnRebind: false`, Notification Center). Option (b) changes a service this ticket does not own. Also to decide: whether the notice says anything when a sign-in is refused (C-18).
- Review gap: partly. It was not detectable from the web source alone. It needs the server's sign-in precondition and the node's first-check timing, and both the architecture review and my round 1 accepted "a first reading" without tracing into `startSignIn`.
- Required action: the Solution Designer chooses the mechanism, corrects design spec l.388, and returns the package to implementation with CR-004 and CR-006. The test must exercise the refusal, which the current component spec cannot do because it fakes `useAgentRuntimes`.

### CR-006 — The notice offers "choose another runtime or model" for a stale saved choice whose fields are disabled (F3; Local Fix, implementation)

- Requirement: REQ-005 (a) "shown only when the agent lets the user choose"; AC-008 (stale choice → Reset to defaults / choose again), AC-028.
- Origin: implementation defect. `choosable` includes every slot named by any issue and asks only `slotLetsUserChoose(view)`, which reads the manifest. A slot whose issue is a `SAVED_*` stale choice has no baseline, so its runtime and model fields are disabled. TXT-FIX-SAVED already gives its fix.
- Review gap: yes, mine. Round 1 inspected `slotLetsUserChoose` (C-12) and established the stale-choice premise (CR-P1), but I did not trace that premise through the CHOOSE fix. The function is unchanged since `9fcfb69aa9`.
- Required action: count a slot as choosable only for capability issues (issues with a `cause`), or only when its view has a baseline. Do not count it for a slot whose issues are only `SAVED_*`. Add a builder spec case: a stale saved choice alone gives no CHOOSE fix, only TXT-FIX-SAVED.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Design Impact`: CR-005 (F2), the design's prescribed mechanism.
- `Local Fix` (implementation): CR-004 (F1), CR-006 (F3).
- The failing scenarios represent approved behavior; the tests and reproductions are valid. Nothing here is API/E2E-owned.

## Recommended Recipient

- `/solution_designer`: the rule for Design Impact. One correction needs the design first, and the package then returns to implementation with all three: CR-005 per the revised design, plus CR-004 and CR-006 as Local Fixes. After the fixes, source review (CR-004..CR-006) and API/E2E rerun API-11, API-12 and API-16.

## Residual Risks

- Once CR-005 is fixed, a sign-in refused for another reason (busy) is still silent unless the design adds a line (C-18).
- The API/E2E observation about TXT-KEY-PROVIDER ("a Anthropic model") is wording for the Solution Designer; it is not reviewed here.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: N/A (failure-origin round; no scorecard)
- Failure Origin: F2 — design (Design Impact, CR-005); F1, F3 — implementation (Local Fix, CR-004, CR-006); review gaps recorded for CR-004 and CR-006 (mine) and partly for CR-005
- Recommended Recipient: `/solution_designer`
- Notes: the API/E2E reproductions are accurate. Each one matches the code path exactly.
