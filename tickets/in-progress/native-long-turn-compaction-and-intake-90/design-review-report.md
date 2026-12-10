# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002, Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at commit `06588967f0` (includes the designer's step-5 media clarification sent during the review)
- Supplemental Task Artifacts Reviewed: `probes/calibrated-plan.ts`, `probes/plan-at-failure.ts`, `probes/thinking-probe.ts`, `probes/estimate.ts` (read, not re-run: they need the private designer snapshot), `follow-ups.md` (FU-001), `handoff.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Architecture Design Complete, Large / High (handoff rule 1)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: `ARCH-REV-001`
- Current-State Evidence Basis: worktree code at base `0d5ff8db68` (the spec's cited lines); autobyteus-83 branch `codex/turn-failure-error-and-continue` (`git diff 0d5ff8db68...` of `llm-request-assembler.ts`, not merged into `origin/personal` `526161cb80`); a TypeScript-AST module graph of `autobyteus-ts/src` at two folder levels (`/tmp/ar90/graph.cjs`, type-only imports included).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three runtime mechanisms across `autobyteus-ts`, the server and the presentation contracts; concurrency (an offer resolved at a boundary or refused at turn end); a changed cross-package contract; ordering dependency on autobyteus-83.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Followed the design path. Most time went to the offer lifecycle against the server's dispatch and termination code, the compaction failure policy against the coordinator, and the planned graph against the AST graph.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` (the approved basis is clear; the gaps below are design gaps, not requirement gaps)
- Approved requirements / intended behavior understood: Yes. UC-001..UC-016, REQ-001..REQ-012, DEC-001..DEC-011.
- Relevant existing behavior and evidence confirmed: Yes. Opened the cited code at its lines: `llm-request-assembler.ts:46-93`, `llm-phase.ts:90-115,192-219,311-382`, `agent-turn-runner.ts:49-92,178-183`, `memory-manager-compaction-coordinator.ts:104-323`, `pending-compaction-executor.ts:41-108`, `message-budget-strategy.ts:27-83`, `working-context-message-window-planner.ts:34-107`, `agent-turn.ts:83-95,318-328`, server `agent-run.ts:242-461`, `agent-run-input-admission-state.ts:162-262,371-376,464-474`, `agent-run-compaction-recovery.ts`, `autobyteus-agent-run-backend.ts:217-256`. The design's statements about them hold, with the exceptions recorded in the findings.
- Scope guardrail confirmed: In Scope UC-001..UC-012; Out Of Scope non-native runtimes, the card's look, summary content; Preserved UC-013..UC-016 and the listed invariants; Review Authority as stated.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: None in the requirements.
- Use cases missing from the design: **termination and root shutdown (Terminate a run, Stop of a Team, server stop) while a native offer is pending** is a passing-through flow (UC-016 names "Stop of a team"; `agent-run-manager.ts:279`: "Stop now: interrupt the active turn and cancel unstarted queued input") that the design's new offer lifecycle changes and does not walk (AR-002).
- Statements about existing code opened at their lines: the "one request-size estimate" claim (AR-004), the "`memory/**` → `agent/**` forbidden except agent/compaction" rule (AR-006) and the `next_turn` census (AR-007) are incomplete or false against the code; the rest hold.

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass (probe reviewed) | Fail: the no-recent fallback is refused by the validator | Needs Correction | AR-003, AR-004 |
| UC-004 | Changed | Pass | Pass | Fail: after-final hard-cap failure holds a finishing turn | Needs Correction | AR-008 |
| UC-005 | Changed | Pass | Pass | Fail: fallback acceptance (AR-003); "retryable" undefined (AR-008) | Needs Correction | AR-003, AR-008 |
| UC-006 | Changed | Pass | Pass | Fail: resend's input depends on 83; media dropped on the resend | Needs Correction | AR-005, AR-009 |
| UC-007, UC-008 | New | Pass | Pass | Fail: offer lifecycle has an unowned state | Needs Correction | AR-001 |
| UC-009 | New | Pass | Pass | Pass | Confirmed | — |
| UC-010 | Changed | Pass | Pass | Pass (server `requeue` clears the stale terminal, `agent-run-input-admission-state.ts:464-474`) | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass | Confirmed | — |
| UC-012 | New | Pass | Pass | Fail: Stop between take and append (AR-001) | Needs Correction | AR-001 |
| UC-013..UC-015 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-016 | Passing through | Pass | Pass | Fail: Team stop / Terminate with a pending offer not walked | Needs Correction | AR-002 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/calibrated-plan.ts` | Pass | Pass | Pass | Pass (real `count_tokens`, six cases; observed values are assumed points, not the run's own reading, which the notes say) | Pass | — |
| `probes/plan-at-failure.ts`, `estimate.ts`, `thinking-probe.ts` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Design spec "Task Design Health Assessment" | — |
| Root cause explicit and evidence-backed | Pass | Missing Invariant + Ownership Overlap; probes and code | — |
| Refactor decision explicit | Pass | Refactor now: boundary owner, one estimate, failure policy, intake | — |
| Supported by the design sections | Fail | The "one estimate" response leaves three raw-estimate readers (AR-004) | AR-004 |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader | Identities, Lifecycle Explicit | Flows Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Offer / `ActiveTurnAppendResult` / native dispatch result | Fail: `stopped` has no server mapping; the refused example carries `delivery`, whose only reader is removed (AR-007) | Fail: no state between `take()` and `markTaken()` (AR-001) | Pass for pending/taken/refused | Pass (server append contract exercised by Claude/Codex) | Pass | Fail |
| `CompactionPlanningBudget` (+2 live fields), `PendingCompactionRequest` (−budget) | Pass | Pass | Pass | Pass (probe) | Pass | Pass |
| `CompactionThresholdEpisode.failed_awaiting_growth` | Pass | Pass | Pass | N/A | Pass | Pass |
| `CompactionRecoveryBlock.heldTurnId` | Pass | Pass | Pass | Pass (census) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Working-context snapshot, raw traces | Not Affected | Pass | Pass | N/A | Pass | Recovery block and compaction state are live only (`compaction-recovery.ts:1`) |

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 at `LlmPhase.run`) | Pass |
| DS-003 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass (its rule set is AR-008) |
| DS-005 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Pass | Pass | Pass (`Agent` facade → `AgentRuntime` → `AgentTurn`) | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemoryManager` | Pass | Pass | Pass | Pass | — |
| `AgentTurn` / `TurnInputIntake` | Pass | Pass | Pass | Pass | `offer/take/close` is the intake's whole surface |
| `AgentRuntime` / `Agent` | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Append to a running turn | Pass | Pass | Pass (inbox serves the worker between turns) | Pass | — |
| Request size estimate | Fail | Fail | N/A | Fail | Census missed three readers (AR-004) |
| Context-length classifier | Pass | Pass | Pass | Pass | — |
| Failure texts | Pass | Fail: placement creates a back edge (AR-006) | Pass | Fail | AR-006 |
| Per-input trace ids | Pass | Pass | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes |
| --- | --- | --- | --- | --- |
| Request size estimate | `message-budget-strategy.ts`; also `accepted-compaction-builder.ts:31`, `llm-phase-summary-port.ts:79-81,89-96,122` | One owner | Fail | The validator's target check and the summary output-limit room keep the raw estimate (AR-003, AR-004) |
| "One resend per refusal" | `AgentTurnRunner` (consecutive size-refusal count) and `LlmPhase` (`afterSizeRefusal` flag) | Not checked | Fail | One decision, two owners (AR-005) |
| Hold decision | coordinator; server reads the block | One owner | Pass | — |
| Offer outcome | runtime intake; server records | Separate | Pass (different rule and subject, cited lines hold) | — |
| Latest observation | coordinator `latestBudget` | One owner | Pass | — |
| Input trace ids | processor writes, `AgentTurn` holds per input, pipeline result carries | One owner | Pass | — |
| Pre-request vs after-final compaction | boundary / after-final | Separate | Pass (`llm-phase-compaction.ts:217`: the answer stands) | — |

## Dependency Graph Verdict

Module graph: `/tmp/ar90/graph.cjs` (TypeScript 5.9.3 AST, all import forms, type-only included) over `autobyteus-ts/src` at base `0d5ff8db68`, modules at two folder levels. Two-way pairs in the area today: `memory/compaction ↔ agent/compaction` (`pending-compaction-executor.ts:2-3` ↔ `compaction-recovery-controller.ts:3`), `agent ↔ agent/loop` (`agent-turn.ts:3` ↔ 13 files), `memory ↔ memory/compaction`, `agent/compaction → memory` (only `compaction-retry-turn-admission-policy.ts`, removed by this design). `memory → agent/compaction`: none today. `memory → agent`: `memory-manager.ts`, `raw-trace-ingestion.ts` (→ `agent/tool-invocation.ts`), `memory/compaction/compaction-planning-budget.ts` (→ `agent/token-budget.ts`).

The planned graph is explicit: `Fail` (AR-006).

| Common Dependency Break | Change Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Yes | Coordinator (`memory/`) writes the held hint, which the mapping moves to `agent/compaction/compaction-failure-messages.ts`: new `memory → agent/compaction`, closing `memory → agent/compaction → memory/compaction → memory` | The held hint is a fact of the recovery block, which `memory/compaction/compaction-recovery.ts` owns; the texts were placed in the higher module | Fail (AR-006) |
| Back edge against a spine | Yes | same edge | same | Fail (AR-006) |
| Lower module → higher | Yes | same edge | same | Fail (AR-006) |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | No lookups added | — | Pass |
| Edge no spine uses / missing edge | Yes | The coordinator → failure-texts edge is not in the planned graph | — | Fail (AR-006) |

Claims about imports: `Fail`. "`memory/**` → `agent/**` forbidden except the existing `agent/compaction/*` imports" is already broken by three files (above), one of which the design modifies.

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `Agent.appendToActiveTurn(turnId, message)` | Pass | Pass | Pass | Low | Pass |
| `TurnInputIntake.offer/take/close` | Pass | Pass | Pass | Low | Pass (lifecycle gap is AR-001) |
| `LLMRequestAssembler.prepareForRequest/assembleRequest` | Pass | Pass | Pass | Low | Pass |
| `PendingCompactionExecutor.execute` outcome | Pass | Pass | Pass | Low | Pass |
| `classifyContextLengthRefusal` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass` (no new port or wrapper; `Agent.appendToActiveTurn` is the package's public facade, as `postUserMessage`).

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent/loop`, `agent` (turn), `memory/compaction`, `llm/errors`, server `agent-execution` | Pass | Pass | Pass | Pass | Failure-texts placement is AR-006 |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool-schema estimate → `message-budget-strategy.ts` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `CompactionPlanningBudget`, `CompactionRecoveryBlock`, `CompactionPlanBudgetAssessment` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed: `Pass` for the recovery block (admission projection, dispatch gate, snapshots, web hint); the assessment's readers are AR-003/AR-004.
Vocabulary: `Pass` ("request boundary", "in-turn input", "intake" vs "inbox" kept apart).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Mapping table rows | Pass | Pass | N/A | Pass | `agent-run-termination.ts`, `accepted-compaction-builder.ts` and the output validator's target rule are missing or marked Keep (AR-003, AR-007) |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent/compaction/compaction-failure-messages.ts` | Pass | Fail (a `memory` owner reads it) | Medium | Fail | Scored under AR-006 |
| Others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `next_turn` in autobyteus-ts | Pass | Pass | Fail: `retireTurn`'s change appears only in the walk | Fail | AR-007, AR-008 |
| `next_turn` on the server | Fail | — | Fail | Fail | `agent-run-termination.ts` recovery fence and uncertain claim, `settleUndeterminedDispatchAfterTermination`, `delivery` field and writers, `claim.acknowledged` (AR-007) |
| `isTurnContinuation`, untracked overhead, input-trace singleton, `planningBudget` copy | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Recovery block shape, native append | No | Pass | Pass | Contract changes are clean cuts (DESIGN.md rule 9) |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1-3, 5-6 | Pass | Pass | Pass | Pass |
| Step 4 (size refusal) | Fail: relies on 83's failed-call rule but may start before 83 | Fail | Pass | Fail (AR-009) |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Boundary order, calibration, two messages, size refusal | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`. My walks against the code break at: UC-012 Stop between `take()` and `markTaken()` (AR-001); Team stop / Terminate with a pending offer (AR-002); AC-005's first context, where the no-recent plan is refused by the validator (AR-003); after-final hard-cap failure (AR-008); size refusal before 83 and with media (AR-009). The other walks (UC-001, UC-002, UC-004 mid-turn, UC-005 held + retry with a pending offer — no deadlock, because `claimAdmission`/`authorize` do not wait for the active dispatch, `agent-run.ts:257,267` — UC-009, UC-010 stale turn and final-answer refusal, UC-011, UC-013..UC-015) pass.

## Material Premise Validation

### MP-001 — Stop or an error between the boundary's `take()` and `markTaken()`

- Related requirement: REQ-008, REQ-009, REQ-011; UC-007, UC-012
- Initiating basis kind: `User` (Stop) and `System` (an error thrown during assembly)
- Trigger: the user presses Stop in the run's input bar (UC-012, approved); or `assembleRequest` throws after the take (today's `prepareRequest` already restores and rethrows, `llm-request-assembler.ts:86-91`).
- Forward path: DS-002 step 3 `take()` removes the offers from the pending queue → `await processInTurnInput` (awaits each input processor, `agent-input-pipeline.ts:108-122`; the memory-ingest processor writes the raw trace, `memory-ingest-input-processor.ts:71`) → `await assembleRequest` (`await sanitizeMediaInputMessages`) → `markTaken`. An abort or throw inside those awaits ends the turn; `close()` refuses only offers still pending.
- Consequence: the taken offers are neither resolved nor refused; `AgentRun.executeInputDispatch` awaits `backend.dispatchUserInput` forever, so `activeInputDispatch` and `activeClaim` never clear (`agent-run.ts:377-403`, `agent-run-input-admission-state.ts:162`): the run dispatches no further input and `prepareTerminationOnce` waits forever (`agent-run-termination.ts:141-160`). Refusing them instead would replay a message whose user trace is already written.
- Reachability: `Reachable` (narrow window, real awaits; consequence permanent)
- Review consequence: AR-001

### MP-002 — Terminate a run / stop a Team / stop the server while a native offer is pending

- Related requirement: UC-016 (Stop of a team, passing through), REQ-012, REQ-009
- Initiating basis kind: `User` (Stop on a Team, Terminate run) and `Operational` (server stop)
- Trigger: `AgentRunManager.terminateAgentRun` → `fenceInputAndInterruptForRootShutdown` ("Stop now: interrupt the active turn and cancel unstarted queued input", `agent-run-manager.ts:279`); `configured-agent-execution-handle.ts:236` for Team members; `stopAllAgentRuns` (`agent-run-manager.ts:306`).
- Forward path: a member's message is pending in the native intake during a long tool step (the engineer's case: 1,189 s). The fence cancels only `committed`/`queued` entries (`agent-run-input-admission-state.ts:414-431`); the claimed entry stays. The interrupt ends the turn, the intake refuses the offer, `applyDispatchResult` requeues it as `queued` (`:217-221`, `:464-474`). `claimNext` has no `accepting` check (`:162-198`) and the execution admission fence is still open (closed only at `agent-run.ts:148`), and `prepareTerminationOnce` calls `drainInput()` (`agent-run-termination.ts:158`): the message starts a new turn during termination, which then waits for that turn (the fence interrupts at most once).
- Consequence: Stop / Terminate restarts the agent instead of stopping it. Today the native entry is still `queued` at the fence and is cancelled.
- Reachability: `Reachable`
- Review consequence: AR-002

### MP-003 — After-final compaction with `hard_input_cap` that fails

- Related requirement: UC-004, DEC-010
- Initiating basis kind: `System`
- Trigger: a final answer whose observed prompt is ≥ the input budget (871,744 of 1,000,000 here; the engineer's turn reached 992k), so pressure is `hard_input_cap` (`compaction-threshold-gate.ts:40-46`) and the request runs after the answer (`llm-phase.ts:371-380`); the summary fails transiently.
- Consequence: DS-004 as written (`hard_input_cap & retryable → awaiting_user_retry, heldTurnId = execution turn`) holds a turn that is finishing; the server stops dispatching (`canDispatch = !block`) and the hint says "send a message to retry" until `retireTurn` runs.
- Reachability: `Reachable`
- Review consequence: AR-008

## Unresolved Approved-Behavior Or Current-State Gaps

None in the requirements.

## Review Decision

`Fail` — Design Impact.

## Findings

### AR-001 — The offer lifecycle has an unowned state between `take()` and `markTaken()`
- Type: Design Impact. Severity: `High`. Category 2 (Data Contract).
- Protects: REQ-008, REQ-009, REQ-011; UC-007, UC-012; AC-010.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: DS-002 removes offers at step 3 and resolves them at step 4 after awaited work (processors, raw trace write, media sanitizing). The contract lists only `pending → taken | refused`, and `close()` refuses only pending offers. A Stop or a throw in that window leaves the taken offers unresolved: the server's active dispatch never settles, so the run takes no further input and termination hangs (MP-001). The `{ kind: 'stopped' }` result has no mapping to a server dispatch result, and a runtime shutdown with offers pending is not assigned to `close()`.
- Required update: complete the offer lifecycle in the Data Contract: name the point at which an offer becomes part of the turn (for example, when its user trace is written: from then on it resolves `taken`, and the turn's interrupt or failure terminal finishes it on the server; before that it is refused), who resolves it in each exit (Stop, throw, runtime shutdown), and the server result for `stopped`. Walk UC-012 through it.
- Proportionate: one rule in the existing owner (`AgentTurn` / `TurnInputIntake`); no new machinery.
- Recipient: Solution Designer.

### AR-002 — Terminate / Team stop with a pending native offer restarts the agent
- Type: Design Impact. Severity: `High`. Category 1 (Use Cases).
- Protects: UC-016 (Stop of a team, passing through), REQ-012; the preserved "Stop now … cancel unstarted queued input" (`agent-run-manager.ts:279`).
- Scope: Within Approved Scope. Changes approved behavior: No (restores the preserved one).
- Problem: MP-002. Resolve-at-take keeps a native offer claimed for a whole tool step, so the root-shutdown fence no longer cancels it; the refusal at the interrupt requeues it and `drainInput` starts a new turn during termination.
- Required update: walk Terminate, Team stop and server stop with a pending offer, and state the owner and rule: when the admission state is fenced for root shutdown (not accepting), an undelivered append is cancelled (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`) instead of requeued. Owner: `AgentRunInputAdmissionState.applyDispatchResult`. Add the file to the mapping.
- Recipient: Solution Designer.

### AR-003 — The no-recent fallback is refused by the output validator the design keeps
- Type: Design Impact. Severity: `High`. Category 11 (Design Walk).
- Protects: REQ-005, AC-005 (first context), UC-003, UC-005.
- Problem: a `no_recent` plan exists exactly when mandatory ≥ target, so its planned prompt is ≥ target. The validator rejects any finalized context whose estimate exceeds the target (`working-context-compaction-output-validator.ts:106-113`, `post_compaction_target_exceeded`), and the mapping changes the validator only for renamed fields. Also the finalized size it checks is computed with the raw, uncalibrated estimate (`accepted-compaction-builder.ts:31`, marked Keep), so its result is not the calibrated size the plan used. DEC-006's reasoning ("shortening would need a validator exception") assumes the no-recent plan needs none; it does.
- Required update: state the acceptance rule for each plan shape (normal: ≤ target; `no_recent`: ≤ input budget, or as the designer decides) and compute the finalized size with the calibrated estimate; list the validator and the builder as Modify. Walk AC-005 through it.
- Recipient: Solution Designer.

### AR-004 — The "one request-size estimate" census misses three readers
- Type: Design Impact. Severity: `Medium`. Category 5 (Ownership Overlap).
- Protects: REQ-004, UC-003.
- Problem: besides the planner and the fit check, the raw estimate is read by `accepted-compaction-builder.ts:31` (the validator's finalized size, AR-003), by `llm-phase-summary-port.ts:89-96` (the cached summary's output limit is sized from `estimateCachedRequest`, so with a calibrated fit it can ask for more output than the context has room for, a plausible UNK-001 cause), and by the transcript check at `:122`. The design's reuse row lists only `:46-47, 69-79`.
- Required update: decide for each reader whether it uses the calibrated projection, and record it in the overlap check and mapping.
- Recipient: Solution Designer.

### AR-005 — "One resend per size refusal" has two owners
- Type: Design Impact. Severity: `Medium`. Category 5.
- Protects: REQ-003, UC-006.
- Problem: `AgentTurnRunner` gains "consecutive size refusals" (Holds) while `LlmPhase` decides from an `afterSizeRefusal` flag carried on the turn input whether a second refusal ends the call. One decision, two owners; the flag is also not in the Data Contract (it is a new field on `AgentInputPipelineResult`), and when it resets (after a successful call?) is not stated.
- Required update: one owner for the rule and its reset, the other reads its result.
- Recipient: Solution Designer.

### AR-006 — Planned dependency graph: a missing edge that closes a cycle, and a forbidden row the code already breaks
- Type: Design Impact. Severity: `Medium`. Category 6.
- Protects: REQ-007 (the held message), REQ-003.
- Problem: the held hint moves to `agent/compaction/compaction-failure-messages.ts`, but its writer is the coordinator in `memory/` (`memory-manager-compaction-coordinator.ts:319-322`). That edge is not in the planned graph and closes `memory → agent/compaction → memory/compaction → memory`. The forbidden row "`memory/**` → `agent/**` except agent/compaction" is already broken by `memory-manager.ts`, `raw-trace-ingestion.ts` and `compaction-planning-budget.ts` (modified here).
- Ownership cause: the held hint belongs to the recovery block (`memory/compaction/compaction-recovery.ts`); the size and cannot-fit texts belong to the runtime that ends the turn. Keep the held text with the block (or put the texts file in `memory/compaction`), and write the forbidden row as the real current set plus "no new edge".
- Recipient: Solution Designer.

### AR-007 — The `next_turn` removal census misses the server's termination and delivery machinery
- Type: Design Impact. Severity: `Medium`. Category 10.
- Protects: UC-004 / DEC-010 (removal of the next-turn path).
- Problem: with the recovery dispatch gone, these become dead or meaningless and are not in the removal plan or mapping: `agent-run-termination.ts` `uncertainClaim`/`clearUncertain` options, `recoveryShutdownFenced`, `gateWithoutTurn`, `isFencedRecoveryWithoutTurn` (all require a block with no active turn, i.e. `next_turn`); `AgentRunInputAdmissionState.settleUndeterminedDispatchAfterTermination`; the dispatch result's `delivery` field (only reader `agent-run.ts:408`) with its writers (`autobyteus-agent-run-backend.ts:223,233,251`) and the design's own refused example; `AgentRunCompactionRecovery` `claim.acknowledged` (read only by the `next_turn` branch of `canDispatch`). The coordinator's `retireTurn` (today converts to `next_turn`, `:298-308`) changes only in the walk, not in its owner description.
- Required update: add these to the removal plan with evidence, add `agent-run-termination.ts` to the mapping, and describe `retireTurn`'s new rule under the coordinator.
- Recipient: Solution Designer.

### AR-008 — DS-004's failure policy leaves the site and "retryable" undecided
- Type: Design Impact. Severity: `Medium`. Category 11.
- Protects: UC-004, DEC-010, REQ-006, REQ-007.
- Problem: MP-003. The rule branches on request kind only, so an after-final `hard_input_cap` failure holds a finishing turn, contrary to "a failure after a final answer never blocks the next turn" and to the design's premise that a block exists only when a retry can work. "Retryable" is not defined (presumably every failure except `cannot_fit` and `stopped`). The episode set after an after-final failure is not stated.
- Required update: state the rule per site (before a request / after a final answer) and the retryable set; walk the after-final hard-cap case.
- Recipient: Solution Designer.

### AR-009 — Step 4 (size refusal) depends on autobyteus-83, and the resend drops the input's media
- Type: Design Impact. Severity: `Medium`. Category 11.
- Protects: REQ-003, UC-006, AC-003(b).
- Problem: DS-005's "restore snapshot (accepted inputs stay)" holds only with 83's rule. On the base the turn's input is appended after the snapshot (`llm-request-assembler.ts:71-80`), so a refusal on a turn's first request restores it away and the continuation resend no longer carries the user's message; yet only step 5 waits for 83. With 83, the failed-call rule strips the current input's media (step 5 note), so the resend is not "the same request" REQ-003 asks for, although 83's reason for stripping (refusal of media vs usage limit indistinguishable) does not apply to a classified size refusal. The budget to plan with when the refusal carries no numbers (OpenAI code only, finish reason) is not stated.
- Required update: make step 4 wait for 83 (or state its own rule), decide whether a classified size refusal keeps the input's media for its one resend, and state the planning budget without numbers.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 7 | AR-002 |
| 2 | Data Contract And Persisted Data | 7 | AR-001 |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-004, AR-005 |
| 6 | Dependency Graph | 8 | AR-006 |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 8 | AR-007 |
| 11 | Design Walk | 7 | AR-003, AR-008, AR-009 |

Overall: 8.6 / 10. Pass bar 9.5 in every category: not met.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer.

## Residual Risks

- RISK-001 (non-Anthropic mid-turn shapes) is reasonably reduced by the existing shapes; the planned converter tests are the right check.
- QR-001's one-at-a-time cost is approved; note that it also holds a platform notice (preface) with a pending offer for the length of a tool step.
- Suggestion, not a finding: `LlmPhase` creating its own `AgentInputPipeline` beside the runner's is fine while the pipeline is stateless.
- autobyteus-83 is still unmerged (`origin/personal` `526161cb80`); the step-5 media note was checked against its branch diff and holds.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001..MP-003 reachable, each with a forward-traced witness)
- Score: overall 8.6 / 10; category 1 = 7 (AR-002), 2 = 7 (AR-001), 5 = 8 (AR-004, AR-005), 6 = 8 (AR-006), 10 = 8 (AR-007), 11 = 7 (AR-003, AR-008, AR-009)
- Notes: the direction (boundary order, calibration, hold only at hard cap, resolve at take) is sound; the findings are missing rules and census gaps, not a different structure.
