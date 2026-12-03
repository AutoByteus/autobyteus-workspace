# Code Review Report

## Latest Round: Implementation Review, round 2 (CRR-002) — Pass

- Review Entry Point: `Implementation Review`
- Review Scope: `Targeted Delta Review`. IR-002 `1c5bb8da07` (diff from `9974d1381a`) touches only the files of CR-001: `agent-run-input-admission-state.ts`, `agent-run-input-contract.ts`, `acp-agent-run-backend.ts` (one field dropped), their two test files, and the two module docs. `7746d2df83` is documents and evidence. No spine, shape or reader beyond CR-001 changed.
- Basis: SR-003 (the refused-start wait removed; the lifecycle reconcile holds the requeued start), ARCH-REV-003 Pass; IR-002
- Execution note: the quiet window is still in force, so this round ran nothing. Read, git, and the recorded IMP-07b, IMP-09..IMP-12 (all at `1c5bb8da07`, finished 13:16).

Checks:
- **CR-001 resolved.**
  - `blockingTurnId`, `waitsForTerminalOf`, `claimTerminalsSeen`, `observeTurnEnd`, the missing-field failure branch and the head-of-line stop are removed. My grep over `src`, `tests` and `docs` finds none of these names.
  - `requiredString` is still used elsewhere in the file (L106, L235), so it is not dead.
- **Kept, correctly:**
  - an undelivered start is requeued at its FIFO place, only when the claim saw no input-origin start (R-1). With an input-origin start the result falls through to the existing failure (REQ-002).
  - The ACP refusal still sends `undeliveredRetryAsStart: true` when the session's own provider turn is active. Every other refusal is unchanged.
  - The contract doc and code comments now say that AgentRun's lifecycle, reconciled from the backend snapshot before every claim, holds the entry (MP-001 as reclassified in CRR-001).
- **Tests.** The wait-only admission cases are removed (they tested the removed mechanism, rule 11). The loud-failure case became "requeues an undelivered start_turn at its FIFO place, before a later input". AC-005 no longer expects `blockingTurnId`.
- **Proof.** IMP-11: with the start requeue removed, AC-005 fails both variants, so the integration test is still the behavioral proof. IMP-09 (163 input, ACP and AgentRun tests, including the repro, AC-004, R-1 and AC-005), IMP-10 (typecheck at the 969 baseline), IMP-12 (288 files, 2761 tests) and IMP-07b (8 integration files) pass.
- **Rerun plan.** It follows `reusing-test-results.md`: the converter cases and IMP-08 stand, because IR-002 did not reach the producers.
- **Size:** `agent-run-input-admission-state.ts` 465 → 480 non-empty lines; the compressed comments were restored.
- **Scorecard** (round 1's categories re-scored where CR-001 weighed):

| # | Category | Score | Note |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.5 | DS-002 now: refusal → requeue → the lifecycle holds |
| 2 | Ownership / Boundaries | 9.5 | One owner for "the agent's turn is running" |
| 3 | API / Interface | 9.4 | No field without a reader |
| 4 | Separation / Placement | 9.3 | — |
| 5 | Data-Model Tightness | 9.4 | — |
| 6 | Naming / Readability | 9.3 | — |
| 7 | API/E2E Readiness | 9.3 | AC-006 live remains |
| 8 | Runtime Correctness | 9.4 | — |
| 9 | No Backward Compatibility | 9.5 | — |
| 10 | Cleanup | 9.4 | Machinery and its tests removed; headroom restored |

- Overall: `9.40`. Findings: none open. Follow-ups: none.
- Result: `Pass`. Recommended Recipient: API/E2E engineer (`/api_e2e_engineer`), for AC-006 (live Claude wake, then a message; Team member variant) and independent validation of AC-001..AC-005 and AC-007. Then the informational notice to the implementation engineer.

---

## Earlier Round: Implementation Review, round 1 (CRR-001) — Fail (Design Impact)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec Reviewed As Context: `design-spec.md` (Ready, SR-002; Data Contract, DS-001/DS-002)
- Supplemental Task Artifacts Reviewed As Context: `probe/claude-self-started-turn-input.repro.test.ts`, `evidence/repro-run-base-45d6be03be.txt`
- Relevant Solution Revision IDs: SR-001, SR-002
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002, Pass; MP-001, MP-002)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001; Checks IMP-01..IMP-08)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review` of `45d6be03be..9974d1381a` (fix `4ee91427f6`, test-event fix `9974d1381a`); documents `8fc0e1fd3f`
- Trigger: implementation engineer, IR-001, 2026-12-02
- Execution note: a machine-wide quiet window (688's timing probes) was in force. This review ran no build, typecheck, test or probe. It is based on reading the code, git, and the implementer's recorded checks and mutation evidence (`IMP-05b`).

## Routing Classification Review

- Task size: `Medium`; Architectural risk: `High` (a shared runtime event contract plus input-admission concurrency). Confirmed.
- Selected route: `Implementation Review`. Independent source review required: `Yes`.

## Review Scope

- Reviewed: the `TURN_STARTED` origin contract and reader; the five producers; the admission's attribution rule; the undelivered-start path with its wait (`blockingTurnId`, `waitsForTerminalOf`, `claimTerminalsSeen`); the ACP refusal; the docs; the new and changed tests.
- Also read, to judge the premise behind the wait: `AgentRun.claimNextInput` and `reconcileRecovery`, `AgentTurnLifecycleState.reconcileRuntimeSnapshot`, and `AcpAgentRunBackend.getLifecycleSnapshot`, both at head and at base `45d6be03be`.

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior | Status | Evidence |
| --- | --- | --- |
| BEH-001..003 / REQ-001 | Confirmed | Each producer sets `origin` (Claude from the tracker's origin through the converter; ACP from `ActivePrompt.origin`; Codex, AGY and native `"input"`). `resolveAgentRunTurnStartOrigin` throws on a missing or unknown value. `observeTurnStarted(turnId, origin)` returns at once for `provider`, so the backend result decides. The repro is red on base (2 of 3) and green now (IMP-01/02) |
| BEH-005 / REQ-002 | Confirmed | Input-origin starts keep the conflict check; AC-004 cases. Mutation C (the base rule restored) fails 5 cases |
| BEH-004 / REQ-003 | Confirmed (behavior) / premise of the mechanism Contradicted (below) | ACP refuses a start into the agent's own turn as undelivered, and the admission requeues it at its place (no failed fact). AC-005 passes. Mutation A (refusal back to a failure) fails it |
| BEH-006 / REQ-005 | Confirmed | Codex, AGY and native converters `"input"`; existing suites pass (IMP-04, IMP-07, IMP-08) |

## Supported Product Scenario And Reachability Gate

| Scenario | Validity | Use |
| --- | --- | --- |
| SCN-001 (Claude self-started turn and a message) | Supported Normal | Use |
| SCN-002 (Grok self-started turn and a message) | Supported Normal | Use |
| SCN-003 (identity integrity) | Supported Explicit Edge (contract) | Use |

### Additional Material Premise Validation

#### MP-001 — reclassified from ARCH-REV-002 MP-001 ("after a refused start, AgentRun's drain claims again from an idle lifecycle and is refused again")

- Origin: `Reclassified from ARCH-REV-002 MP-001` (the premise that justified SR-002's wait).
- Claimed path, step 3: "AgentRun's `claimNextInput` decides from `lifecycleState.activeTurn` only. It does not consult `backend.getLifecycleSnapshot()`."
- Current and base code:
  - `claimNextInput` calls `this.reconcileRecovery()` before `claimNext` (`agent-run.ts` L360; identical at base `45d6be03be` L360).
  - `reconcileRecovery` is `lifecycleState.reconcileRuntimeSnapshot(backend.getLifecycleSnapshot())` (L470-471).
  - For ACP, `getLifecycleSnapshot()` reports `currentTurn: IDENTIFIED(session.activeTurnId)` synchronously from the session (`acp-agent-run-backend.ts` L107-113). That is the same session fact that triggers the refusal (`activeTurnId` with `activeTurnOrigin === "provider"`).
  - `reconcileRuntimeSnapshot` opens that turn (`agent-turn-lifecycle-state.ts` L131-135). `claimNext` then finds an IDENTIFIED turn on a runtime without append (`activeTurnAppend` unsupported) and returns `null` (`agent-run-input-admission-state.ts` L183-196).
  - The lifecycle keeps an IDENTIFIED turn open until its terminal is observed (L138-141: an open turn stays `running` while the snapshot reads NONE).
- Consequence: after the one refusal, AgentRun cannot claim the entry again before the agent's turn ends, with or without the admission's wait. The "terminal-first" variant behaves the same, because the lifecycle reads NONE once the turn has ended.
- Evidence (Read and recorded measurement): the code above, and the implementer's mutation B (`IMP-05b`). With `claimNext` ignoring `waitsForTerminalOf`, the AgentRun + ACP integration test (both variants) still passes; only the admission's isolated unit cases fail.
- Reachability of the state the wait guards (a second dispatch of a refused start before the blocking turn's terminal): `Not Reachable` through AgentRun.
- Review consequence: the wait and its supporting fields are machinery for an unreachable premise (CR-001).

### Candidate Finding And Mechanism Gate

| Candidate | Observation | Scenario / Contract | Evidence | Disposition | Scope | Response |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | The refused-start wait (`blockingTurnId` on the dispatch-result contract, required with its loud-failure branch; `waitsForTerminalOf` on entries; `claimTerminalsSeen` on the claim; `observeTurnEnd`; the head-of-line stop in `claimNext`) guards a state AgentRun's lifecycle reconcile already excludes | SCN-002 / REQ-003 (AC-005 "refused at most once per agent turn"); MP-001 reclassified | MP-001 above; IMP-05b mutation B | Promote | This ticket (`Design Impact`: SR-002 and ARCH-REV-002 mandated it) | See CR-001 |
| C-02 | `agent-run-input-admission-state.ts` 465 → 499 non-empty lines, kept under 500 by merging comment lines | size rule | count at base and head | Reject as its own finding | — | Under the limit. Most of the +34 is C-01's machinery; resolving CR-001 restores headroom |
| C-03 | `origin` reaches the single-run web stream through the mapper's payload spread, with no reader | ARCH-REV-002 R-2 | design | Reject | — | Existing pattern; harmless |
| C-04 | Claude converter writes `origin: payload.origin` without its own check | contract | The domain reader throws on a missing or unknown value at AgentRun (the designed loud failure); the tracker always sets it | Reject | — | One validation point, by design |
| C-05 | The undelivered-start path accepts the result only when no input-origin start was observed (R-1); otherwise the existing protocol-violation failure applies | REQ-002 | code L231-241 and the fall-through to `!result.forwarded` | Reject (correct) | — | — |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment preserved | Pass | Missing invariant (who started a turn) carried on the event | — |
| Matches behavior-defining artifacts | Pass | Implements SR-002 as reviewed, including the wait | — |
| Data-flow spine | Pass | DS-001: producer origin → admission rule. DS-002: refusal → requeue | — |
| Ownership boundary preservation and clarity | Fail | "The agent's own turn is running and blocks a start" is owned by the backend snapshot and AgentRun's lifecycle (reconciled before every claim). The admission's `waitsForTerminalOf` / `claimTerminalsSeen` derive the same fact a second time from the refusal and the terminal events (Principle 11: each fact derived by one owner). In every reachable sequence the second derivation changes nothing (MP-001) | CR-001 |
| Off-spine concerns | Pass | — | — |
| Capability reuse | Pass | Reuses the undelivered path and `notInto` | — |
| Reusable owned structures | Pass | `AgentRunTurnStartOrigin` replaces `ClaudeTurnOrigin` | — |
| Shared-structure / data-model tightness | Fail | `blockingTurnId` is a new contract field whose only reader is the redundant wait. A field with no needed reader stays out (Principle 17) | CR-001 |
| Repeated coordination | Pass | — | — |
| Empty indirection | Pass | — | — |
| Separation of concerns / file responsibility | Pass | — | — |
| Ownership-driven dependency / visible dependencies | Pass | Origin rides the event; no lookups | — |
| Authoritative boundary rule | Pass | The admission holds no runtime knowledge | — |
| File placement / layout | Pass | — | — |
| Interface clarity | Pass | `observeTurnStarted(turnId, origin)`; `converter.startTurn(turnId, origin)`; `activeTurnOrigin` | — |
| Naming / one vocabulary | Pass | `origin: "input" \| "provider"` everywhere ("self-started turn" in prose) | — |
| No unjustified duplication | Fail | as Ownership (C-01) | CR-001 |
| Patch-on-patch control | Pass | — | — |
| Dead code in touched files | Pass | `ClaudeTurnOrigin` and the append-only condition removed | — |
| Tests requirement-aligned | Pass | Repro (AC-001..003), AC-004, AC-005 (both variants), converter origin per runtime. The admission unit cases for the wait test the mechanism CR-001 questions | Follow CR-001's outcome |
| Test fixtures / no stale tests | Pass | Hand-built `TURN_STARTED` events in AgentRun-feeding tests gain `origin: "input"` | — |
| API/E2E readiness | Fail until CR-001 is settled | — | — |

## Source File Size And Structure Audit

| File | Before | After | `>500` | `>220` delta | Note |
| --- | --- | --- | --- | --- | --- |
| `input/agent-run-input-admission-state.ts` | 465 | 499 | Pass (at the limit) | Pass | Headroom kept by merging comments; most of the growth is the wait (CR-001) |
| `backends/claude/session/claude-session.ts` | 483 | 484 | Pass | Pass | — |
| others | small | small | Pass | Pass | +112/−31 over 13 source files |

## Legacy / Backward-Compatibility Verdict

Pass: `origin` is required with no default (rule 9). `ClaudeTurnOrigin` and the append-only undelivered condition are removed. Persisted data `Not Affected` (live events; stored readers ignore the field).

## Dead / Obsolete / Legacy Items Requiring Removal

None beyond CR-001's outcome.

## Docs-Impact Verdict

- `Yes`, already in the change (`agent_execution.md`, `grok_build_runtime.md`). The refused-start wait text follows CR-001's outcome.

## Review Scorecard

- Overall: `9.15/10`

| # | Category | Score | Why / Weak / Improve |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | DS-001 clean; DS-002 carries an extra hold |
| 2 | Ownership / Boundaries | 8.8 | The admission re-derives "the agent's turn blocks" that the lifecycle already owns (CR-001) |
| 3 | API / Interface | 9.2 | Clear signatures; `blockingTurnId` has no needed reader |
| 4 | Separation / Placement | 9.3 | — |
| 5 | Data-Model Tightness | 8.9 | A contract field and two state fields for a redundant guarantee (CR-001) |
| 6 | Naming / Readability | 9.3 | — |
| 7 | API/E2E Readiness | 9.1 | Strong unit and integration evidence. Weak: CR-001 open; AC-006 live pending |
| 8 | Runtime Correctness | 9.4 | Attribution rule correct; the identity check kept; refusal undelivered; FIFO kept |
| 9 | No Backward Compatibility | 9.5 | — |
| 10 | Cleanup | 8.6 | Machinery for an unreachable state; the admission at 499/500 |

## Findings

### CR-001 — The refused-start wait guards a state AgentRun's lifecycle already excludes (design premise MP-001 does not hold)

- Candidate C-01 (Promote); premise MP-001 reclassified `Not Reachable`.
- Basis: REQ-003 / AC-005 (its stated guard: at most one refusal per agent turn); the review rule against concurrency or lifecycle machinery for an unreachable premise; Principle 11 (one owner per fact); Principle 17 (no field without a needed reader).
- Problem it causes:
  - The admission gains a second, independent derivation of "the agent's own turn is running", which the backend snapshot and AgentRun's lifecycle already own: a required contract field (`blockingTurnId`) with a loud-failure branch, entry state (`waitsForTerminalOf`), claim state (`claimTerminalsSeen`), `observeTurnEnd`, and a head-of-line stop in `claimNext`.
  - In every reachable sequence it changes nothing. Mutation B shows the integrated behavior is identical without it.
  - It adds concurrency surface to the admission and fills its file to 499/500 lines. Two owners of one fact can also drift: a terminal the admission does not attribute by turn id would hold a message the lifecycle considers free.
- Evidence: MP-001 above (`agent-run.ts` L360 and L470-471, unchanged since base; `acp-agent-run-backend.ts` L107-113; `agent-turn-lifecycle-state.ts` L131-141; `agent-run-input-admission-state.ts` L183-196); `IMP-05b` mutation B.
- Why it is a `Design Impact`, not a Local Fix:
  - SR-002 and ARCH-REV-002 decided the wait on MP-001's claim that AgentRun claims from an idle lifecycle without the snapshot. The implementer kept the reviewed design, correctly, and reported the observation.
  - New evidence shows the stated reason does not hold ("Rulings hold … unless new evidence shows a problem", The Approach). Removing a contract field and an admission rule the design mandated is the design owner's call.
- Proportionate direction, for the Solution Designer:
  - Either keep the undelivered-start requeue and drop the wait and its contract field (the refusal and the lifecycle snapshot come from the same session fact, so the requeued entry cannot be claimed before that turn ends);
  - or name a reachable sequence the reconcile does not cover and record it, in which case this review reconsiders.
  - Either way, the AC-005 integration test stays the behavioral proof. The isolated admission wait cases follow the decision.

## Follow-ups

- None added.

## Classification

- `Design Impact` (CR-001).

## Recommended Recipient

- Solution Designer (`/solution_designer`).

## Residual Risks

- AC-006 (live Claude wake then a message; Team variant) is for API/E2E after the design question is settled.
- Everything else in IR-001 reviewed clean: the origin contract, the five producers, the attribution rule with REQ-002 kept, the ACP undelivered refusal, R-1, the tests, the docs. It can carry forward unchanged into the next round apart from CR-001's parts.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Fail` (MP-001's premise does not hold; the wait guards an unreachable state)
- Score Summary: 9.15 average; Ownership 8.8, Data-Model 8.9, Cleanup 8.6 below 9.2 because of CR-001
- Recommended Recipient: Solution Designer
- Notes: The fix for the founder's error (attribution by origin) is correct and well tested. Only the wait mechanism needs the design owner's decision.
