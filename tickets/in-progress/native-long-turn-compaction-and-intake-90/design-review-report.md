# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002, Approved; unchanged in SR-003 and SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-003, SR-004 entries)
- Reviewed Design Spec: `design-spec.md` at commit `dba0d30f8d` (SR-004)
- Supplemental Task Artifacts Reviewed: `probes/calibrated-plan.ts`, `probes/plan-at-failure.ts`, `probes/thinking-probe.ts`, `probes/estimate.ts` (read in round 1, unchanged; not re-run: they need the private designer snapshot), `follow-ups.md` (FU-001), `handoff.md`
- Relevant Solution Revision IDs: `SR-001`..`SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: `3`
- Trigger: Solution Designer's SR-004 revision for ARCH-REV-002
- Prior Review Round Reviewed: `ARCH-REV-002` (Fail, 9.8)
- Latest Authoritative Round: `ARCH-REV-003`
- Current-State Evidence Basis: worktree code at base `0d5ff8db68` (unchanged since round 1); the autobyteus-83 branch diff read in round 1; the round-1 module graph of `autobyteus-ts/src` (`/tmp/ar90/graph.cjs`, `ts2.json`), reused because the base is unchanged.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged from round 1 (three runtime mechanisms across `autobyteus-ts`, the server and the contracts; concurrency in the offer lifecycle; a changed cross-package contract; ordering dependency on autobyteus-83).
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Round 3: AR-010 and AR-011 rechecked against the SR-004 diff (`git diff 5818d6ab25 dba0d30f8d`: DS-005 media clause, DS-003/DS-004 facade calls, executor and `MemoryManager` interface rows, two walk rows), and the second-refusal path walked again against the coordinator's `retireTurn` (`memory-manager-compaction-coordinator.ts:298-308`). Rounds 1-2: prior findings first (AR-001..AR-009), each checked against the current spec and the code at its lines; then the SR-003 additions (executor abort handling, root-shutdown cancel, per-shape acceptance, media on the resend, the runner's resend count). Most time went to the offer lifecycle against the server's termination paths, and to the size-refusal path end to end.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes (SR-002 unchanged).
- Relevant existing behavior and evidence confirmed: Yes. Opened in this round: `agent-run-termination.ts:60-200` (`fenceForRootShutdown` at `:93-109`, `prepareTerminationOnce` at `:144-161`), `agent-run-input-admission-state.ts:205-262,400-470` (`rootShutdownFenced` at `:76`, set at `:416`), `agent-run-manager.ts:274-315`, `agent-runtime.ts:155-240`, `pending-compaction-executor.ts:40-108`, `memory-manager-compaction-coordinator.ts:195-323`, `memory-ingest-input-processor.ts:55-105`, `agent-factory.ts:122-123`, `agent-run-input-preface-dispatch.ts:1-45`.
- Scope guardrail confirmed: unchanged.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: None in the requirements.
- Use cases missing from the design: None. Terminate / Team stop / server stop and runtime stop with a pending offer are now walked (Data Contract Validation, Design Walk).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed / New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass (per-shape acceptance on the calibrated size, AR-003) | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass (per-site rule, AR-008) | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-006 | Changed | Pass | Pass | Pass (every classified refusal restores with media kept; the runner alone counts, AR-010) | Confirmed | — |
| UC-007..UC-011 | New / Changed | Pass | Pass | Pass | Confirmed | — |
| UC-012 | New | Pass | Pass | Pass (claimed state, `finally` settle; executor Stop keeps the op pending) | Confirmed | — |
| UC-013..UC-016 | Passing through | Pass | Pass | Pass (root-shutdown cancel, runtime stop closes the intake) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Probes, `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — (unchanged since round 1) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Design spec section | — |
| Root cause explicit and evidence-backed | Pass | Missing Invariant + Ownership Overlap | — |
| Refactor decision explicit | Pass | Refactor now | — |
| Supported by the design sections | Pass | The one-estimate response now lists every reader (`llm-phase-summary-port.ts:48-49,73-82,90-97,122-123`, `accepted-compaction-builder.ts:31`) | — |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader | Identities, Lifecycle Explicit | Flows Walked With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Offer / `ActiveTurnAppendResult` / native dispatch result | Pass (`stopped` removed; every `refused` maps to `undeliveredRetryAsStart`; `delivery` removed with its only reader) | Pass (`pending → claimed → taken \| refused`; the point an offer becomes the turn's is its recorded raw trace; `finally` settle; `close` refuses only pending; closers named incl. `AgentRuntime.stop()`) | Pass (UC-012 Stop in each state, processor throw, Terminate, runtime stop) | Pass: the memory-ingest processor is always installed (`agent-factory.ts:122-123`), and every input it processes records at least one trace (`memory-ingest-input-processor.ts:66-103`; a preface's `originalContent` is always the input's string, `agent-run-input-preface-dispatch.ts:35`) | Pass | Pass |
| Root-shutdown rule in `applyDispatchResult` | Pass | Pass | Pass | Pass: `terminateAgentRun` and `stopAllAgentRuns` call the fence first (`agent-run-manager.ts:279-280,306`), which sets `rootShutdownFenced` (`agent-run-input-admission-state.ts:416`); graceful `quiesce()` (`agent-run-termination.ts:149`) does not, so it keeps requeue | Pass | Pass |
| `CompactionPlanningBudget`, `PendingCompactionRequest`, `failed_awaiting_growth`, `CompactionRecoveryBlock.heldTurnId` | Pass | Pass | Pass | Pass | Pass | Pass |
| Recovery snapshot `acceptedInputs` + `acceptedInputMedia: 'keep'` | Pass | Pass (keep for every classified size refusal; 83's rule for every other failure) | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Working-context snapshot, raw traces | Not Affected | Pass | Pass | N/A | Pass | Unchanged from round 1 |

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001..DS-004, DS-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemoryManager` | Pass | Pass | Pass | Pass | The executor reaches the coordinator only through the facade (`latestCompactionBudget`, `settleFailedCompactionAttempt`, `abandonCompactionAttempt`) |
| `AgentTurn` / `TurnInputIntake` | Pass | Pass | Pass | Pass | `offer/take/settleClaimed/close` |
| `AgentRuntime` / `Agent` | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Request size estimate | Pass | Pass | N/A | Pass | AR-004 resolved |
| Failure texts | Pass | Pass | Pass | Pass | Held hint beside the block in `memory/compaction`; turn-ending texts in `agent/loop` (AR-006 resolved) |
| Others (append, classifier, per-input traces) | Pass | Pass | Pass | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes |
| --- | --- | --- | --- | --- |
| Request size estimate | `message-budget-strategy.ts` only; every reader uses `projectRequestTokens` with the attempt's budget | One owner | Pass | — |
| "One resend per size refusal" | `AgentTurnRunner` count and reset; `LlmPhase` only classifies | One owner | Pass (as `consecutiveOutputLimitStops`, `agent-turn-runner.ts:59-84`) | — |
| Offer settle after `take()` | `TurnInputIntake.settleClaimed` decides; `LlmPhase` calls it in `finally` | One owner | Pass | — |
| Restore mode of a classified size refusal | `LlmPhase` alone, from the classification | One owner | Pass | — (AR-010 resolved) |
| Hold decision, offer outcome, latest observation, trace ids, boundary vs after-final | as round 1 | — | Pass | — |

## Dependency Graph Verdict

Reused the round-1 graph (base unchanged). New edges in the planned graph:

| Edge | Module pair exists today? | Reverse reach? | Verdict |
| --- | --- | --- | --- |
| `agent/loop/llm-phase.ts → llm/errors/context-length-refusal.ts` | Yes (`llm-phase.ts → llm/errors/provider-error.ts`) | No (`llm/**` imports nothing from `agent/**`) | Pass |
| `agent/loop/llm-phase.ts → agent/pipelines/agent-input-pipeline.ts` | Yes (`agent-turn-runner.ts`) | Yes, through `agent` (existing `agent ↔ agent/loop`) | Pass: no new module pair; the existing cycle is unchanged |
| `agent/loop/llm-phase.ts → memory/compaction/message-budget-strategy.ts` | Yes (`llm-phase-compaction.ts`, summary port) | Existing | Pass: no new pair |
| `agent/loop/* → agent/loop/turn-failure-messages.ts`; `agent/agent-turn.ts → agent/turn-input-intake.ts`; builder/validator → `message-budget-strategy.ts` | Same module | — | Pass |
| server backend → `autobyteus-ts/agent/turn-input-intake.js` | Package edge in the existing direction | — | Pass |

Claims about imports: `Pass`. The `memory/** → agent/**` row now lists today's edges, and they match the graph exactly: `memory-manager.ts` and `raw-trace-ingestion.ts` (→ `agent/tool-invocation.ts`, `agent/events`, `agent/tool-search`, `agent/message`), `memory/models/raw-trace-item.ts` and `raw-trace-attachments.ts` (→ `agent/message`), `compaction-planning-budget.ts` (→ `agent/token-budget.ts`), `pending-compaction-executor.ts` (→ `agent/compaction/*`). The coordinator adds none.

| Common Dependency Break | Change Adds Or Extends It? | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle, back edge, lower → higher | No | Above | Pass |
| Boundary bypass, hidden dependency, unused or missing edge | No | Each edge is used by a spine step | Pass |

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `Agent.appendToActiveTurn`, `TurnInputIntake`, assembler steps, `classifyContextLengthRefusal` | Pass | Pass | Pass | Low | Pass |
| `PendingCompactionExecutor.execute({ site, turnId, signal, projectedNextRequestTokens })` | Pass | Pass | Pass | Low | Pass (`LlmPhase` computes it at DS-002 step 2; `null` at the after-final site, which never holds) |
| `MemoryManager` compaction methods | Pass | Pass | Pass | Low | Pass (`abandonCompactionAttempt` listed) |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent/loop`, `agent` (turn), `memory/compaction`, `llm/errors`, server `agent-execution` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tool-schema estimate, calibrated projection → `message-budget-strategy.ts` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field | Redundant Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `CompactionPlanningBudget`, `CompactionRecoveryBlock`, `CompactionPlanBudgetAssessment` (+ `planShape`, `calibrationScale`, `requestOverheadTokens`) | Pass | Pass | Pass | N/A | Pass | — |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Mapping table | Pass | Pass | N/A | Pass | Builder, validator, `agent-run-termination.ts`, `agent-run-input-preface-dispatch.ts`, the input contract and the recovery snapshot are now listed |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent/loop/turn-failure-messages.ts`; held hint in `memory/compaction/compaction-recovery.ts` | Pass | Pass | Low | Pass | — |
| Others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `next_turn` in autobyteus-ts (coordinator, `retireTurn`, admission policy, runtime revokes) | Pass | Pass | Pass | Pass | — |
| `next_turn` on the server (termination pieces, `settleUndeterminedDispatchAfterTermination`, `delivery` + writers, `acknowledged`/`dispatched`, `isRecoveryDispatch`) | Pass | Pass | Pass | Pass | Census rerun: no other `next_turn` / `position.*` reader in `autobyteus-ts/src`, server `src`, web or contracts (the server's `on_next_turn` hits are the unrelated tool-list result) |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Recovery block shape, native append, `delivery` | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1-3, 6 | Pass | Pass | Pass | Pass |
| Steps 4-5 (after 83) | Pass | Pass | Pass | Pass (AR-009 resolved) |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Boundary order, calibration, two messages, size refusal | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. My walks:

- Pass: UC-012 Stop while offers are pending (intake closed → refused → requeue → next turn) and while they are claimed (non-abortable section, `finally` settle → taken, finished by the interrupted terminal); a processor throw after `take()`; Terminate / Team stop / server stop with a pending offer (`fenceInputAndInterruptForRootShutdown` sets the fence before the interrupt, so the refusal is cancelled, not requeued; `drainInput` finds nothing); graceful quiesce (requeue, delivered by `drainInput` as today's queued input); runtime stop (`AgentRuntime.stop()` closes the intake before `worker.stop`, `agent-runtime.ts:159-169`); AC-005 `no_recent` plan accepted at ≤ input budget; after-final `hard_input_cap` failure (no block, next turn's first boundary re-requests); Stop during a boundary compaction (status `stopped`, `abandonAttempt`, op pending; the next turn's boundary re-plans with new inputs, so no attempt repeats on unchanged inputs); Stop during a user-retry attempt (abandoned to ready, so `getRecovery()` is null and `retireTurn` has no block to clear; the next turn's boundary runs the op automatically, which is consistent with REQ-007's "new attempt from the current context"); Stop while held (`retireTurn` clears the block, drops the op); size refusal, first resend with media kept; refusal without numbers; second size refusal with an image (round 3): `LlmPhase` restores with the image kept and records the hard-cap request, the runner (count 2) ends the turn with the size message, `retireTurn` finds no block so the request stays pending (as a request does across turns today), and the next turn's first boundary compacts with the higher calibration scale from the refusal's observation.

## Material Premise Validation

### MP-004 — A second consecutive size refusal after a turn whose input carried an image

- Related requirement: REQ-003, UC-006, AC-003 (refused again)
- Initiating basis kind: `User` (a message with an image, supported input) and `System` (the provider refuses twice)
- Trigger: a user message with an image on a context near the model's limit; Anthropic refuses ("prompt is too long"), and after the hard-cap compaction refuses again (the design's own walk row, `design-spec.md:587`, and the AC-003 "refused again" branch).
- Forward path: call 1 accepts the user's input (with its image) → refused → `LlmPhase` classifies and restores with `acceptedInputMedia: 'keep'` (DS-005; `LlmPhase` "has no flag: it returns `size_refused` for every classified refusal") → runner count 1 → continuation with `llmUserMessage: null` → boundary hard-cap compaction → call 2 accepts no turn input ("the size-refusal resend carries no input", `design-spec.md:55`) → refused → `LlmPhase` again restores; it cannot know this is the second refusal → runner count 2 → size message.
- Consequence: the spec's rule "the second refusal restores with 83's rule (media dropped)" (`:203`) and its walk ("second refusal restores with 83's rule (image dropped)", `:587`) cannot happen as designed: (1) the restore mode is chosen by `LlmPhase`, but whether a refusal is the second is known only to the runner, the owner AR-005 settled on; (2) even applied, 83's rule strips the media of the failing call's own accepted inputs (the trailing N messages, step 5), and call 2 accepted none, so the image from call 1 is not touched. Implementation would have to choose between bringing back a per-call flag on `LlmPhase` (the two-owner shape AR-005 removed) and ignoring the rule.
- Reachability: `Reachable` (the design walks it itself)
- Review consequence: AR-010 (resolved in SR-004)

## Unresolved Approved-Behavior Or Current-State Gaps

None in the requirements.

## Review Decision

`Pass`.

## Findings

### Prior findings (ARCH-REV-001, ARCH-REV-002)

| ID | Status | Verified In |
| --- | --- | --- |
| AR-001 | Resolved | Data Contract `design-spec.md:142-148`; DS-002 `:211`; `TurnInputIntake` `:226`; Ownership Map; Interface table `:389`. Checked against `memory-ingest-input-processor.ts:66-103` and `agent-factory.ts:122-123` (every processed input records a trace), `agent-runtime.ts:159-169` |
| AR-002 | Resolved | `:149`, `:166`; mapping `:481`. Checked: `agent-run-manager.ts:279-280,306` fence first; `agent-run-input-admission-state.ts:76,416`; `agent-run-termination.ts:149` (quiesce does not fence) |
| AR-003 | Resolved | DS-003 acceptance per plan shape `:214-217`; builder and validator Modify `:468-469` |
| AR-004 | Resolved | Overlap row `:343`; reuse row `:325`; every `ConversationSummaryPort` method takes the attempt's budget |
| AR-005 | Resolved | DS-005 `:202`; runner owns count and reset; `LlmPhase` has no flag. (The restore-mode rule added for AR-009 conflicted with this: AR-010, resolved in round 3) |
| AR-006 | Resolved | Dependency rules `:375-377`, off-spine rows `:317-318`; graph check above |
| AR-007 | Resolved | Removal plan `:504-517`; mapping `:475-482`; census rerun |
| AR-008 | Resolved | DS-004 per site and retryable set `:218-225`; walk `:586` |
| AR-009 | Resolved | Step 4 after 83 `:541`; first resend keeps media `:203`; observation without numbers `:204` |
| AR-010 | Resolved (round 3) | DS-005 media clause `:203` (keep for every classified refusal; `LlmPhase` needs no count); walk rows `:574`, `:587` |
| AR-011 | Resolved (round 3) | Executor interface row `:391` (`projectedNextRequestTokens`, `null` after final); `MemoryManager` row `:392` (`abandonCompactionAttempt`); DS-003 `:213`, DS-004 `:219`, Ownership Map `:266` call through `memoryManager.*` |

No open findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10. Pass bar 9.5 in every category: met.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer; informational notice to the Solution Designer.

## Residual Risks

- RISK-001 (non-Anthropic mid-turn shapes): reduced; converter tests per provider are the check.
- QR-001's one-at-a-time cost also holds a platform notice (preface) with a pending offer for a tool step (recorded in the spec's Risks).
- The non-abortable take-to-append section relies on input processors finishing; today's processors do (no unbounded waits seen); a future processor that waits on I/O would delay Stop by that long.
- autobyteus-83 remains unmerged; steps 4-5 wait for it (RISK-003).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001..MP-004 reachable; each resolved by the design)
- Score: overall 10 / 10; every category 10
- Notes: AR-001..AR-011 resolved and verified against the code and the current spec. Steps 4-5 start only after autobyteus-83 is merged into `personal` and this branch is updated (Change Sequence).
