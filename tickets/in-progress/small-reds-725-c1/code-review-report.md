# Code Review Report — small-reds-725-c1 (autobyteus-725 C1, phase C-2)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-C1, REQ-C2; DEC-C1, DEC-C4, DEC-C5, DEC-C8, DEC-C9); the original rule's requirements (idle-shutdown-background-tasks SR-003, AC-004) by reference
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-011)
- Design Spec Reviewed As Context: `design-spec.md` (the policy table, spines, removal, bounds, risks)
- Supplemental Task Artifacts Reviewed As Context: `design-for-founder-c1.md` (context only)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-001 Pass, AR-001…AR-004)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001 (`10ac5c086b`)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation complete, Medium / High (DEC-C4). Branch `codex/small-reds-725-c1` @ `10ac5c086b` on `origin/personal` @ `cfd111ac9a`.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: Confirmed. Four product files change the idle lifecycle of every delegated run and delegated Team run, a concurrency-sensitive path (timers against the run's or Team's gate).

## Review Scope

- Product (Read):
  - `task-execution-idle-shutdown-schedule.ts` (the policy);
  - `delegated-run-idle-shutdown.ts`;
  - `delegated-team-idle-shutdown.ts`;
  - `root-team-run.ts` (`shutDownIfQuiet` outcome, `isAdmitting`).
- Callers searched in `src` and `tests`: `shutDownIfQuiet`'s only callers are the Team owner and the root's own wiring (`:208`). No other user of the schedule's former public `arm`/`cancel`.
- Tests:
  - both rule files (red first: 4 failed / 12 passed; then all pass);
  - `remote-child-output-projection.test.ts`;
  - the UC-003 read in `mixed-task-delegation-approval-and-team.e2e.test.ts` (DEC-C9).
- Checks rerun: none. IMP-C1-01…13 ran on the reviewed commit, covering the red first, rules and owners 30/30, 1215 unit tests including `tests/architecture`, the typecheck, the scripted lifetime suite, 701's two gates, 702's suites and UC-003. No finding needed a check nobody ran.
- Explicit exclusions:
  - the two-server file (not edited; autobyteus-16);
  - RC-12 (DEC-C8);
  - Round C's other items (their own tree).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood. REQ-C1: one owner per signal, the same rules for the delegated run and the delegated Team run; AC-004's timing kept (one grace period after a task's end); 701's gates, 702's suites and the lifetime suite stay green. DEC-C1's rules:
  - (1) only a change into quiet arms;
  - (2) a task's end arms;
  - (3) a not-quiet fire arms once more;
  - (4) a failed attempt does not arm.
- Design-spec behavior map verified against the implementation: Yes, row by row (table below).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None.

| Policy row (design) | Code | Status |
| --- | --- | --- |
| started → arm | `start()`: clears the last statuses, arms. The agent calls it at `watch`, before subscribing; the Team at construction. | Confirmed |
| into quiet from running, initializing or unseen, per key → arm | `observeStatus`: `previous === undefined \|\| isActiveStatus(previous)`. Key = the run's ID, or the member's run ID. | Confirmed |
| quiet after quiet → nothing | the same branch | Confirmed |
| running / initializing → cancel | `observeStatus` → private `cancel` | Confirmed |
| task ended → arm | `observeTaskEnded` (agent: `BACKGROUND_TASK_UPDATED` not running; Team: the member's) | Confirmed. Live: AGY task end → offline 60.3 s (IMP-C1-09); Claude 60.6 s. |
| fire → `not_quiet` → arm unless a signal arrived during the fire | `signals` counter (arms and cancels only) compared at the answer; `!disposed` | Confirmed; tests for running and task end during the fire |
| fire → `not_applicable` / `shut_down` / `failed` (a throw counts as failed) → nothing | `fire()`; the agent's inactive or disposed → `not_applicable`; the Team's `termination \|\| !isAdmitting()` → `not_applicable` | Confirmed |
| the agent's schedule survives an idle shutdown; a restored run's watch starts afresh | `watch` → `start` per new run instance; after `shut_down`, the old instance's `offline` follows `idle` (quiet after quiet: no arm) | Confirmed; test "restored run starts afresh" |
| `RootTeamRun.shutDownIfQuiet(): Promise<boolean>` removed | now `Promise<IdleShutdownFireOutcome>` | Confirmed |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | REQ-C1, AC-004 | System | Delegated run | Finish work and be released | Turn end / background task end | Normal | Agent spine (design) | Shut down one grace period after quiet or the task end; never while working | 701 gates; lifetime suite | Supported Normal Scenario | Use |
| SC-2 | REQ-C1 | System | Delegated Team run | The same for a Team, as a whole | Member events through the Team publisher | Normal | Team spine (design) | Team shut down as a whole; members' offline spread ≤ 1 s | UC-003 (61.3 s, 60.6 s) | Supported Normal Scenario | Use |
| SC-3 | REQ-C2 (candidate), DEC-C1 rule 3 | System | Delegated run or Team | A quiet run whose quiet signal was missed after a not-quiet fire | Fire answers not quiet | Explicit Edge (under load) | Rule 3 re-arms | Released at most one grace period later | RC-12 history; DEC-C8 (candidate, not proven) | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | Could an agent's schedule re-arm a timer on a run that was shut down (the schedule survives the shutdown)? | SC-1 | Idle shutdown | After `shut_down` no timer is pending. The shutdown's `offline` follows `idle` (quiet after quiet, no arm). A fire on an inactive run answers `not_applicable` without re-arming. | code; rule tests | Reject | — | Not reachable. |
| CAND-2 | `watch` now calls `start` before subscribing (it armed after subscribing before). | SC-1 | Restore | Either order arms once. A synchronous status during subscribe is "unseen → quiet" (arm, which replaces the timer) or active (cancel, as before). | code | Reject | — | No behavior difference. |
| CAND-3 | A closed root gate (the root terminating) is logged at `console.error` as a failed fire. | SC-1 | Root stop racing a fire | The same level as the base's catch. No re-arm, which is correct for a stopping root. | code; base | Reject | — | Unchanged. |
| CAND-4 | A Team fire while the Team is not admitting answers `not_applicable` (no re-arm). | SC-2 | A Team stopping, or one with an inactive root run | `isAdmitting()` = `lifecycle === "active" && rootRun.isActive()`, which only fails for a stopping, stopped or fail-stopped Team. A re-arm there would be a timer on a stopped run (MP-002). | `root-team-run.ts:498-500` | Reject | — | Correct by design. |
| CAND-5 | AGY gate run 1 hung on a follow-up turn. | SC-1 | Follow-up while a daemon runs | C1 only cancels or arms timers. The follow-up's `initializing` cancelled the timer, and no fire ran during the turn. The one earlier fire (not quiet) happens on the base too. The rerun passed. | IMP-C1-08/09 | Reject (as a C1 finding); recorded as follow-up FU-C1-002 | Follow-up | Cause outside C1 (AGY or the backend's turn end). |
| CAND-6 | `TOOL_LIST_UPDATE_APPLY_FAILED … MCP admission is closed` at a copy's idle shutdown (702). | SC-1 | Tool-list update racing a shutdown | A log line; the suite passed. Not checked on the base. | handoff | Reject | — | No consequence shown. A residual note for API/E2E. |
| CAND-7 | `root-team-run.ts` grows from 497 to 500 effective lines. | Size rule | — | At the limit, not over. | count | Reject | — | Within the rule (Residual Risks). |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | Duplicated policy plus an incidental path → one owner; done. | — |
| Implementation matches behavior-defining supplemental artifacts | Pass | The policy table matches row by row. | — |
| Data-flow spine inventory clarity and preservation | Pass | The agent, Team and schedule spines trace in code. | — |
| Ownership boundary preservation and clarity | Pass | The schedule owns which signal arms, cancels or re-arms. The owners map events and answer the quiet check in their gates. | — |
| Off-spine concern clarity | Pass | — | — |
| Existing capability/subsystem reuse | Pass | Extends the existing schedule; no new module. | — |
| Reusable owned structures | Pass | `IdleShutdownFireOutcome` is shared by both owners. | — |
| Shared-structure tightness | Pass | `ReferenceState`: a timer, the last status per key, a signal count; each has one meaning. | — |
| Repeated coordination ownership | Pass | The duplicated arm/cancel branching in both owners is removed (Principle 13). | — |
| Empty indirection check | Pass | — | — |
| Separation of concerns / file responsibility | Pass | — | — |
| Ownership-driven dependency check | Pass | The schedule imports the `AgentApiStatus` type only; `tests/architecture` is green (IMP-C1-04). | — |
| Visible dependencies (P16) | Pass | Timers injected as before; `runInGate` passed in (now generic). | — |
| Authoritative Boundary Rule | Pass | The owners use only the schedule's public surface; `cancel` is private. | — |
| File placement | Pass | — | — |
| Flat-vs-over-split layout | Pass | — | — |
| Interface/API boundary clarity | Pass | Four explicit outcomes replace the ambiguous boolean. `observeStatus(reference, key, status)` names its key. | — |
| Naming / one vocabulary (P15) | Pass | "delegated run" / "delegated Team run" in code, comments and test names (AR-004). | — |
| No unjustified duplication | Pass | — | — |
| Patch-on-patch complexity control | Pass | A clean replacement of the owners' branching. | — |
| Dead code removed in touched files (P7) | Pass | The owners' private `arm` and the old fire catch are gone; no unused export. | — |
| Test scenarios and assertions requirement-aligned | Pass | Red first (4 failed). The new cases cover rule 3 with a signal during the fire, failed, a throw, a closed gate, not_applicable, restore and dispose, on both owners. | — |
| Test fixtures/helpers reusable and coherent | Pass | Time-aware fake clock; a deferred answer for in-flight fires. | — |
| No stale/duplicated/compatibility-only tests | Pass | The `it.fails` cases are now `it`; the projection fake follows the new interface. | — |
| API/E2E readiness | Pass | IMP evidence; RC-12 and the two-server file are noted as not run. | — |

## Source File Size And Structure Audit

| Source File | Lines Before (base, effective) | Lines After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `task-execution-idle-shutdown-schedule.ts` | ~60 | ~125 | Pass | Pass (+124 raw, mostly the policy and its doc) | Pass | Pass | Pass | — |
| `root-team-run.ts` | 497 | 500 | Pass (at the limit) | Pass | Pass | Pass | Pass | — (the next growth must go to an owned file) |
| `delegated-run-idle-shutdown.ts` | — | small | Pass | Pass | Pass | Pass | Pass | — |
| `delegated-team-idle-shutdown.ts` | — | small | Pass | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention | Pass | The incidental "quiet after quiet re-arms" path is removed. |
| Dead code removed in touched files | Pass | — |
| Persisted-data transition decision followed | Pass | Not affected. |
| No version-specific dual reads/writes | Pass | — |
| Transition mechanics match design | Pass | N/A |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `No` beyond the code docs. The policy is documented once on the schedule class; the owners' docs point to it. The founder's plain-words document exists. Delivery may check that the module docs on idle shutdown still describe "re-arms on every quiet status".

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (a cancel is always followed by a change into quiet on traced paths) | Confirmed | Unchanged code paths; the live gates and the lifetime suite are green |
| MP-002 (no timer on a stopped run) | Confirmed | `not_applicable` → no re-arm |
| Rule 3 as RC-12's cause | Confirmed as a candidate only (DEC-C8) | Not run here |

## Review Scorecard (Mandatory)

- Overall score: 9.5 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | Both spines and the schedule's bounded spine trace one to one. | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | One owner of the policy; `arm`/`cancel` are private. | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.6 | Four outcomes replace an ambiguous boolean. | — | — |
| 4 | Separation of Concerns and File Placement | 9.3 | — | `root-team-run.ts` is at 500 lines. | Move code out before it grows again. |
| 5 | Shared-Structure Tightness | 9.5 | — | — | — |
| 6 | Naming Quality and Local Readability | 9.5 | The policy is written once, as a list, on the class. | — | — |
| 7 | API/E2E Readiness | 9.4 | Broad live evidence. | The two-server RC-12 run is still open (DEC-C8); one AGY gate hang (FU-C1-002). | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | Signals during a fire handled; dispose and late answers handled; AC-004 timing shown live. | Earlier idle-out than today where idle-time events restarted the countdown (accepted design risk). | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | — | — | — |
| 10 | Cleanup Completeness | 9.5 | — | — | — |

## Findings

None.

## Follow-ups

- Follow-ups this review added: FU-C1-002 (an AGY follow-up turn did not complete while a background step ran; not C1; not urgent).

## Classification

- None (Pass).

## Recommended Recipient

- API/E2E engineer (implementation-review pass). The implementation engineer gets the informational notice.

## Residual Risks

- A delegated run or Team may idle out earlier than today, where idle-time events used to restart the countdown (accepted design risk).
- Rule 3 is the candidate fix for RC-12, not proven (DEC-C8). The two-server run is still open.
- `root-team-run.ts` sits at exactly 500 effective lines.
- An unexplained AGY follow-up turn hang (FU-C1-002).
- The `TOOL_LIST_UPDATE_APPLY_FAILED` log line at an idle shutdown was not checked on the base.
- Release: a beta soak only (DEC-C5).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5 average; every category ≥ 9.3.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes: the one idle policy matches the reviewed design row by row, and the in-flight-signal rule makes rule 3 safe against stale answers. Red-first and live evidence cover both owners.
