# Code Review Revision Record — Model Router leftovers (autobyteus-314)

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review (Full Review, round 1) / IR-001 | N/A | Pass, 10.0/10 (cat 8: 9.5) | CR-001 (Low, open) |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 F-314-01 | Pass (CRR-001) | Requirement Gap → Solution Designer | F-314-01; CR-001 unchanged |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-002 F-314-02 | Requirement Gap (CRR-002; resolved by D-25) | Design Impact → Solution Designer | F-314-02; CR-001 unchanged |
| CRR-004 | `code-review-report.md` | Implementation Review (Targeted Delta, round 4) / IR-002 (SR-015, ARCH-REV-003) | Design Impact (CRR-003) | Pass, 10.0/10 | F-314-02 resolved; CR-001 resolved |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-003 F-314-03, F-314-04 | Pass (CRR-004) | Local Fix → Implementation Engineer | F-314-03, F-314-04 |
| CRR-006 | `code-review-report.md` | Implementation Review (Targeted Delta, round 6) / IR-003 | Local Fix (CRR-005) | Pass, 10.0/10 | F-314-03 resolved; F-314-04 resolved |
| CRR-007 | `code-review-report.md` | Implementation Review (Full Re-Audit bounded to Contract F, round 7) / IR-004 (SR-016, SR-017; D-27) | Pass (CRR-006) | Pass, 10.0/10 | None |
| CRR-008 | `api-e2e-test-review-report.md` | Test-code review / API-REV-004 Pass (14 durable paths) | Pass (CRR-007) | Pass | None |

## Revision Entries

### CRR-001 — Initial full source review of IR-001: Pass

- Canonical review report updated: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-001, diff `d3474a7b99..5bed69f981`, evidence `9b404e7b5c`)
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass
- What changed in the review result and why: this is the baseline.
  - UC-001…UC-016 in scope were traced and confirmed.
  - Ten candidates were gated. One was promoted: CR-001, a Low, for misplaced TURN_FAILED doc comments. Nine were rejected with their reasons, including the three in-group edges from the cycle checker.
  - The test catalog check passed.
- Supported product scenario / material-premise basis changes: None. ARCH-REV-002 premises confirmed.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Low, category 8; open, does not block)
- Material score or classification changes: N/A (baseline)
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Remaining risks or uncertainty: see the report's Residual Risks. They are the early-card residual, publish reaching only active runs, ASM-001, AC-021, and the iOS demo build on a suitable host.

### CRR-002 — Failure-origin review of F-314-01 (AC-021): Requirement Gap

- Canonical review report updated: `code-review-report.md`, top section "Failure-Origin Review — Round 2 (CRR-002)", and Latest Authoritative Result.
- Review entry point and round: API/E2E Failure-Origin Review, round 2.
- Review scope: `N/A` (failure-origin).
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, F-314-01 (AC-021). Evidence: `evidence/API-01-live.log`. Tests `9ed50d9f91`, evidence `c8ed66cf2b`.
- Relevant solution revision IDs: SR-013. Relevant architecture-review revision IDs: ARCH-REV-002. Relevant implementation revision IDs: IR-001. Relevant API/E2E revision IDs: API-REV-001. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Pass (CRR-001).
- Current authoritative result: Requirement Gap, routed to the Solution Designer.
- What changed in the review result and why:
  - The real Kimi 429 on the only blocked model, native `kimi-k3`, was never classified: `error_kind` null, no `ERROR_CLASSIFIED`. As a result, there was no usage-limit event and no router request.
  - The native AutoByteus backend has no usage-limit classification: neither a structured signal nor `LateUsageLimitClassification`. This is pre-existing and unchanged on this branch. 646 left it out of scope, and 314's design left classification alone.
  - AC-021's precondition ("a model the live read reports blocked") does not exclude unclassified runtimes, and the requirement names no outcome for a native-only block.
  - Options for the Solution Designer:
    - (a) narrow the precondition, so a native-only block is Not Tested;
    - (b) make native classification a prerequisite or bring it into scope; this needs the founder's word because it reverses 646's out-of-scope line and touches FU-001.
- Supported product scenario / material-premise basis changes: none. The scenario is supported (D-10).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Open (Low), unchanged | IR-001 | No source change since CRR-001 |

- New or remaining finding IDs: F-314-01 (Requirement Gap); CR-001 (Low).
- Material score or classification changes: the source-review score is unchanged (failure-origin round, no scorecard).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty:
  - Whether other native providers' 429s mean "usage limit" is not assumed here.
  - Round 1 did not cross-check AC-021's precondition against the preserved classification boundary; noted as a review gap.

### CRR-003 — Failure-origin review of F-314-02 (UL-33): Design Impact

- Canonical review report updated: `code-review-report.md`, top section "Failure-Origin Review — Round 3 (CRR-003)", and Latest Authoritative Result.
- Review entry point and round: API/E2E Failure-Origin Review, round 3. Review scope: `N/A`.
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, F-314-02 (UL-33; AC-014, AC-017, AC-026). Evidence: `evidence/API-03-router-failure.log`. Tests `2c2608a91a`, `c9fb71d829`; evidence `6413b2f3e4`.
- Relevant solution revision IDs: SR-014 (D-25). Relevant architecture-review revision IDs: ARCH-REV-002. Relevant implementation revision IDs: IR-001. Relevant API/E2E revision IDs: API-REV-002. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Requirement Gap (CRR-002). D-25 resolved it: AC-021 is Not Tested.
- Current authoritative result: Design Impact, routed to the Solution Designer.
- What changed in the review result and why:
  - A native router turn fails with a diagnostic `ERROR`, then an error answer, then `TURN_COMPLETED`.
  - `AgentTurnFailures` (the one owner) publishes `TURN_FAILED` for it. The shared input lifecycle (`agent-run-input-lifecycle.ts`, unchanged) gives `completed`, because it makes `failed` only from a terminal or global `ERROR`. The router therefore records `NO_ANSWER` with null detail instead of `TURN_FAILED` with the provider message.
  - A router-side fix would be a second owner of the failure decision. The boundary fix touches about a dozen lifecycle consumers outside 314's Change Scope.
  - Options for the Solution Designer: (a) a design revision that aligns the input lifecycle's `failed` fact with `TURN_FAILED`, with no later `completed` override, listing the affected consumers; or (b) a prerequisite Task.
- Supported product scenario / material-premise basis changes: none. The scenario is supported (design :331).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-314-01 | Requirement Gap | Resolved upstream (D-25, SR-014) | API-REV-002 | API-01-D25.log: AC-021 Not Tested (only a native model is blocked) |
| CR-001 | Open (Low) | Open (Low), unchanged | IR-001 | No source change |

- New or remaining finding IDs: F-314-02 (Design Impact); CR-001 (Low).
- Material score or classification changes: none to CRR-001 in this round. The next implementation round re-scores category 1.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty:
  - Not verified: whether the input observer sees the transformed `TURN_FAILED` before `TURN_COMPLETED` in the same batch. This is for the design to settle.
  - Review gap: CRR-001 did not cross-check the lifecycle's `failed` fact against each runtime's failure shape.

### CRR-004 — Targeted review of IR-002 (SR-015): Pass

- Canonical review report updated: `code-review-report.md`, top section "Targeted Source Review — Round 4 (CRR-004)", and Latest Authoritative Result.
- Review entry point and round: Implementation Review, round 4.
- Review scope: `Targeted Delta Review`. Grounds:
  - The delta `6413b2f3e4..deeecc976c` touches only `ModelRouter.send`, its tests and fixtures, CR-001's comment moves with the rebuilt contracts `dist`, and two comment nits.
  - No shared interface, data shape, lifecycle or processor changed.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-002). Handoff and evidence `01b24e3bd9`, IMP-16…21. Findings F-314-02 and CR-001.
- Relevant solution revision IDs: SR-015. Relevant architecture-review revision IDs: ARCH-REV-003. Relevant implementation revision IDs: IR-002. Relevant API/E2E revision IDs: API-REV-002. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Design Impact (CRR-003).
- Current authoritative result: Pass, 10.0/10.
- What changed in the review result and why:
  - The router now takes `TURN_FAILED` from the run's own `TURN_FAILED` event for the carrying turn, read through `readTurnFailedPayload`. It subscribes before posting and unsubscribes on settle.
  - The session settles once, so a later `completed` changes nothing, and queue release stays with the lifecycle's terminal fact.
  - This matches SR-015 and the dependency rule (`design-spec.md:619`). Regression tests are red before the fix and green after.
  - CR-001 is fixed at every mirror.
- Supported product scenario / material-premise basis changes: none. ARCH-REV-003's ordering and association premises are confirmed in code.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-314-02 | Design Impact | Resolved | SR-015, ARCH-REV-003, IR-002 | `model-router.ts:326-347`; `runtime-switch-request.test.ts` "UL-33"; `model-router.test.ts` forwarded-turn test; IMP-16 red → IMP-17 green |
| CR-001 | Open (Low) | Resolved | IR-002 | `agent-run-event.ts:47-54`, presentation-contracts src and `dist`, `models.ts`, `team-agent-event.ts`, web `messageTypes.ts`; `collaborator-launch-resolver.ts:112,313` |

- New or remaining finding IDs: none.
- Material score or classification changes: categories 1, 3, 4, 5, 8 and 11 re-scored to 10. Overall 10.0.
- Recommended recipient: `/api_e2e_engineer` (rebuild, UL-33 first), then `/implementation_engineer` (informational).
- Remaining risks or uncertainty:
  - A runtime that published `TURN_STARTED` and `TURN_FAILED` in one source batch would fall back to the lifecycle fact. No supported runtime does (ARCH-REV-003).
  - FU-005 covers the input lifecycle's own gap.

### CRR-005 — Failure-origin review of F-314-03 and F-314-04: Local Fix (implementation)

- Canonical review report updated: `code-review-report.md`, top section "Failure-Origin Review — Round 5 (CRR-005)", and Latest Authoritative Result.
- Review entry point and round: API/E2E Failure-Origin Review, round 5. Review scope: `N/A`.
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-003), F-314-03 and F-314-04. Evidence: `API-06-icons.log`, `API-05-decisions.log` (mrd3), `API-05-cards.log` (sw1, sw2). Tests `1c1928b67b`, `f62fbeabab`, `3b759c0392`; evidence `7c8f83a6be`.
- Relevant solution revision IDs: SR-015. Relevant architecture-review revision IDs: ARCH-REV-003. Relevant implementation revision IDs: IR-002. Relevant API/E2E revision IDs: API-REV-003. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Pass (CRR-004).
- Current authoritative result: Local Fix, implementation-owned.
- What changed in the review result and why:
  - **F-314-03.** `heroicons:minus-circle-solid` (`ModelRoutingRequestRow.vue:62`) and `heroicons:sparkles-solid` (`TurnFailureRouterLine.vue:4`) are new in 314. The tracked local icon bundle was not regenerated, so `icons:check` fails and the built clients log missing assets. Fix: run `icons:build` and commit the bundle.
  - **F-314-04.** The read-once watcher (`TurnFailureSegment.vue:154-161`) watches `active.activeRunRoot`, a computed that returns a new object on every target refresh, so the read re-runs. It also lacks the design's gates (`:767`): a usage-limit card with no switch-proposal state. Fix: gate on `open && isUsageLimit && !segment.switchProposal`, key on stable strings, and add a component test.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-314-02 | Resolved (CRR-004) | Resolved, confirmed live | API-REV-003 | `API-03-recheck.log`: UL-33 green ×3 after the rebuild |

- New or remaining finding IDs: F-314-03 (Local Fix), F-314-04 (Local Fix).
- Material score or classification changes: no scorecard in this round. The next targeted round re-scores categories 1, 10 and 11 for the fix.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty:
  - Review gaps on my side: CRR-001 checked neither the new icon names against the bundle nor the watcher's root identity and gates.
  - `TESTING.md` does not name `icons:check` among the web gates. Sent to the Solution Designer as feedback on the project document.

### CRR-006 — Targeted review of IR-003 (Local Fix): Pass

- Canonical review report updated: `code-review-report.md`, top section "Targeted Source Review — Round 6 (CRR-006)", and Latest Authoritative Result.
- Review entry point and round: Implementation Review, round 6.
- Review scope: `Targeted Delta Review`. The delta `e483416c1f..da9131d8f2` touches 3 files, all within the two findings.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-003). Evidence `7a0edd0f75`, IMP-22…30. Findings F-314-03 and F-314-04.
- Relevant solution revision IDs: SR-015 (unchanged). Relevant architecture-review revision IDs: ARCH-REV-003. Relevant implementation revision IDs: IR-003. Relevant API/E2E revision IDs: API-REV-003. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Local Fix (CRR-005).
- Current authoritative result: Pass, 10.0/10.
- What changed in the review result and why:
  - The icon bundle was regenerated with both new icons, and `icons:check` is current (run by me).
  - The card watcher is keyed on primitives and gated on an open usage-limit card with no state, or the open picker for other errors (UC-012).
  - Four regression tests were red before the fix and are green after.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-314-03 | Local Fix | Resolved | IR-003 | `phone-icon-bundle.json` at `da9131d8f2` holds both names (absent at `e483416c1f`); `icons:check` "the bundle is current"; IMP-24 |
| F-314-04 | Local Fix | Resolved | IR-003 | `TurnFailureSegment.vue:155-167`; `TurnFailureSegment.spec.ts` DS-009 block (4 tests); IMP-23 red → IMP-25 green |

- New or remaining finding IDs: none.
- Material score or classification changes: categories 1, 10 and 11 re-scored to 10. Overall 10.0.
- Recommended recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational).
- Remaining risks or uncertainty: none beyond the live recheck of read counts and the console on the rebuilt clients.

### CRR-007 — Contract F re-audit of IR-004 (SR-016, SR-017): Pass

- Canonical review report updated: `code-review-report.md`, top section "Source Review — Round 7 (CRR-007)", and Latest Authoritative Result.
- Review entry point and round: Implementation Review, round 7.
- Review scope: `Full Re-Audit`, bounded to Contract F, because a shared wire and data shape changed: `ask_ms_left` and the `revision` base, with GraphQL `Float`. All structural checks were re-run over the Contract F spine, and all categories were re-scored.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-004). Delta `7a0edd0f75..28a6f9bb97`, records `4f5cc32e95`, IMP-31…42. Trigger D-27, AC-030.
- Relevant solution revision IDs: SR-016, SR-017. Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005. Relevant implementation revision IDs: IR-004. Relevant API/E2E revision IDs: N/A (paused). Relevant delivery revision IDs: N/A.
- Prior authoritative result: Pass (CRR-006).
- Current authoritative result: Pass, 10.0/10.
- What changed in the review result and why:
  - The revision is now `startedAt × 1000 + n`, with the no-state answer at the base, so revisions compare across a restart.
  - `askMsLeft` is sent as a duration, both on the event and on the read.
  - The web merge has one rule: the highest revision wins, and on a tie `ready` replaces `asking`.
  - The card makes one settling read at `askMsLeft` + 3 s on the monotonic clock. It survives a remount, a newer state cancels it, and it is never repeated.
  - All of this matches SR-016 and SR-017, and the tests went red then green under fake timers.
- Supported product scenario / material-premise basis changes: none. CRR-001's residual (an early card stuck on "choosing") is closed by SR-016.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none.
- Material score or classification changes: none (10.0).
- Recommended recipient: `/api_e2e_engineer` (an explicit resume), then `/implementation_engineer` (informational).
- Remaining risks or uncertainty:
  - Three rejected candidates: a backwards clock step across a restart, no retry after a failed settling read, and a stored `asking` past the window. Each is either contrived or designed behavior.
  - The built-server literal revision assertions must be updated by API/E2E.

### CRR-008 — Proportional test-code review after API-REV-004: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new).
- Review entry point and round: Successful API/E2E Test-Code Review, round 1. Review scope: `N/A` (test review).
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-004). 14 durable paths, `d3474a7b99..68e3808e98`.
- Relevant solution revision IDs: SR-017. Relevant architecture-review revision IDs: ARCH-REV-005. Relevant implementation revision IDs: IR-004. Relevant API/E2E revision IDs: API-REV-004. Relevant delivery revision IDs: N/A.
- Prior authoritative result: Pass (CRR-007, source).
- Current authoritative result: Pass (test code).
- What changed in the review result and why:
  - The tests assert requirement-level outcomes. Revisions are asserted relatively.
  - Retired file oracles were replaced by requests, events and reads.
  - AC-030 uses a documented listener-hold fault injection.
  - AC-021 is gated and skips as Not Tested per D-25.
  - The decisions probe's environment is now an allowlist.
  - The test catalog check passes.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none.
- Material score or classification changes: N/A.
- Recommended recipient: `/delivery_engineer`.
- Remaining risks or uncertainty: the two observations in the report (the hard-coded list of classified runtimes, and the prototype-patch fixture). Neither is actionable now.
