# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-006` (design revisions after ARCH-REV-001/002 and IR-001; requirements SR-006: REQ-013 after autobyteus-83 was paused)
- Approved requirements baseline: `requirements-doc.md` at SR-006 (SR-001 approved by the Solution Designer within the direction, user informed 2026-12-10; SR-002 and SR-006 are refinements within the direction, recorded in `solution-revision-record.md`)
- Behavior-defining supplements: None
- User approval of the design: `Not required` (the Task asks for the user only on product choices; DEC-001 was presented to him with the option to object)
- Design status: `Ready`
- Canonical investigation-notes path: `investigation-notes.md` (this folder)
- Authorities read (2026-12-10): `.claude/skills/solution-designer/references/design-principles.md`; `DESIGN.md` (repository root; no closer `DESIGN*.md` under `autobyteus-ts` or `autobyteus-server-ts`); `design-examples.md` Example 6 (runtime with an internal loop); `docs/design-cases.md` cases on compaction (34, 41) and on input admission (autobyteus-540, autobyteus-695 entries); my lessons (`design-lessons.md`, `regression-causes-2026-12.md`: census readers and writers before a rule change; walk Claude, Codex and native turn shapes).
- Project design-principle conflicts or discrepancies: None.

## Current-State Read

The native turn is one `while (true)` in `AgentTurnRunner.run` (`autobyteus-ts/src/agent/loop/agent-turn-runner.ts:61-92`): LLM phase → tool step → next LLM phase, until a final answer. Three facts make long work fail (evidence: `investigation-notes.md`):

1. **Compaction runs only at a turn's first model request.** `LLMRequestAssembler.prepareRequest` passes no executor when `identity.isTurnContinuation` (`llm-request-assembler.ts:57-67`); `LlmPhase` sets it from `turn.isContinuation` (`llm-phase.ts:200`). After a final answer, `finishCall` runs after-final compaction (`llm-phase.ts:371-380`). A tool loop therefore never compacts; the request (`compaction_requested`, execution turn `null`) waits for the next turn (case 2: turn_0020 → turn_0021, turn_0021 → turn_0022).
2. **Planning treats the estimator's error as fixed context, and retries freeze it.** `EstimatedMessageBudgetStrategy` estimates chars/4 + 12 per message, counts an image as its URL string, and counts the whole `observed − estimate` gap as `estimatedUntrackedOverheadTokens` in the mandatory part (`message-budget-strategy.ts:30-58`, `:69-84`); the planner throws `target_unattainable` when mandatory ≥ target (`working-context-message-window-planner.ts:37-52`). The pending request freezes its `planningBudget` (`memory-manager-compaction-coordinator.ts:155-170`), a failure moves it to `awaiting_user_retry` (`:229-246`), and a user message grants one retry of the same operation with the same budget (`:254-262`; `agent-runtime.ts:64-70`). Case 1 failed for every observed prompt ≥ the trigger (`probes/plan-at-failure.ts`).
3. **The native runtime does not take input into a running turn.** The server's admission queue appends only for backends with `activeTurnAppend: "supported"` (`agent-run-input-admission-state.ts:162-197`); the native backend declares `"unsupported"` and refuses `append_to_active_turn` (`autobyteus-agent-run-backend.ts:128`, `:217-226`). Every message (agent or user) waits for the turn's end.

Also relevant:
- A failed after-final compaction creates a `next_turn` recovery block (`memory-manager-compaction-coordinator.ts:319-323`); then no turn may start without a user's retry permit (`compaction-retry-turn-admission-policy.ts`; server `agent-run-compaction-recovery.ts:58-62`). Messages from agents cannot start a turn until the user writes.
- A provider "prompt is too long" refusal reaches `LlmPhase.settleFailed` as a generic error (`anthropic-llm.ts:429` rethrows `Error in Anthropic streaming: ${e}`); the turn ends with that text (`llm-phase.ts:311-342`).
- Only Anthropic keeps prefix-bound reasoning; compaction strips it from retained messages (`provider-native-history.ts:40-56`, `anthropic-native-history-policy.ts:15-16`). OpenAI Responses and Gemini keep their native tool-call context on the tool call (`openai-responses-renderer.ts:131-230`, `gemini-prompt-renderer.ts:102-142`), which compaction does not change.
- autobyteus-83 (paused by the user on 2026-12-10; may not be done; this ticket now carries its failed-call rule, REQ-013) changed `prepareRequest` on its branch so an accepted input is appended and persisted before the recovery snapshot, and a failed call keeps it without its media (83 REQ-006, DEC-019; its branch diff of `llm-request-assembler.ts`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: three runtime mechanisms change together across two packages plus the shared contract: the native turn loop and request boundary (`autobyteus-ts/src/agent/**`), compaction planning, failure and recovery (`autobyteus-ts/src/memory/**`), the native backend's input dispatch and the server's recovery bookkeeping (`autobyteus-server-ts/src/agent-execution/**`), and the recovery block in `autobyteus-agent-presentation-contracts`. About 30 files.
- Architectural risk: `High`
- Risk rationale: concurrency (a message offered into a running turn, resolved at a boundary or refused at the turn's end), a changed cross-package contract (native backend now appends; the recovery block loses `next_turn`), the request prefix and tool protocol sent to every native provider mid-turn, and an ordering dependency on autobyteus-83.
- Escalation trigger: a native provider refusing the mid-turn shapes (QR-003); an append dispatch that does not resolve when a turn ends; an 83 change to `prepareRequest` other than its REQ-006/DEC-019 rule.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `agent-turn-runner.ts:61-92`, `llm-phase.ts:90-115`, `:192-219`, `:345-382` | Turn loop; one LLM call per `LlmPhase.run`; compaction evaluated after each response, executed only at turn start or after a final answer | Boundary step per model request (DS-002) | — |
| Code | `llm-request-assembler.ts:46-93` | Order: system prompt → protocol-safe → (compaction) → bind prefix → snapshot → append input → render | Split into "prepare for request" and "assemble" around the in-turn take | — |
| Code | `memory-manager-compaction-coordinator.ts:104-170`, `:194-323` | Frozen budget; attempt states; `held_turn` / `next_turn` recovery; permits | Latest budget; failure policy; `next_turn` removal | — |
| Code | `compaction-threshold-gate.ts`, `compaction-policy.ts:18-27` | Episodes `ready` / `awaiting_below_observation` / `inadequate_reduction_suppressed`; pressure `hard_input_cap` when prompt ≥ input budget | New episode `failed_awaiting_growth` (QR-002) | — |
| Code | `pending-compaction-executor.ts:41-108` | Plans from `pending.planningBudget`; any failure → `retainCompactionFailure` and `CompactionPreparationError` | Outcome by failure class | — |
| Code | `llm-phase-summary-port.ts:68-79`, `compaction-summarizer.ts:46-71` | `fitsInputBudget` uses chars/4 + tool schema estimate; cached ×2 then transcript ×3 | Calibrated fit check | UNK-001 |
| Code | `agent-runtime.ts:58-91`, `agent-worker.ts:240-275`, `agent-event-inbox.ts:193-247` | Inputs enter only as turn-start inbox entries; retry permit bound at turn start | `appendToActiveTurn` path on the turn | — |
| Code | `agent-input-pipeline.ts:51-130`, `memory-ingest-input-processor.ts:28-104`, `agent-turn.ts:83-95` | External input: processors, raw trace; input trace ids recorded once per turn (`recordInputRawTraceIds`) | Per-input trace ids | — |
| Code | server `agent-run.ts:242-272`, `:354-456`; `agent-run-input-admission-state.ts:162-262`; `agent-run-compaction-recovery.ts` | One dispatch at a time (`activeInputDispatch`); `undeliveredRetryAsStart` on append requeues with `notInto`; recovery claim, `bindDispatch`, `revokeUndelivered` | Native append with resolve-at-take / refuse-at-end; dead recovery-dispatch branches | — |
| Code | server `claude-agent-run-backend.ts:97-125`, `codex-agent-run-backend.ts:140-168`, `codex-thread-input-submission.ts:70-103` | Claude appends (refuses a mismatched turn as undelivered); Codex `turn/steer` (refuses a not-active turn as undelivered) | Same contract for native | — |
| Census | `grep "next_turn\|position\.kind\|position\.turnId"` over `autobyteus-ts/src`, `autobyteus-server-ts/src`, `autobyteus-web`, contracts | Readers of the recovery position: 7 sites (listed in Removal plan); web reads only `recoverableBlock.state` (`AgentUserInputTextArea.vue:4`) | `heldTurnId` replaces `position` | — |
| Probe | `probes/plan-at-failure.ts` (run 2026-12-10) | Current planner fails `target_unattainable` for every observed prompt ≥ 697,395 on the designer's context | AC-004 reproduction | — |
| Probe | `probes/calibrated-plan.ts` (run 2026-12-10, test-vault key, `count_tokens`) | Calibrated planner (scale = (observed − tool schema tokens) / estimate, images 1,600 each) succeeds for observed 697,395 / 750,000 / 800,000 and tool schemas 0 / 20,000: planned 302,366–305,102 ≤ 305,110; Anthropic's count of system + 8,192-token summary stand-in + retained messages: 211,565–249,744 (+ tool schemas: ≤ 260,324) | REQ-004 calibration rule | Tool schema tokens of the designer's run not measured (bounded by the two runs) |
| Probe | `probes/thinking-probe.ts` C, D, E, F (2026-12-10) | Summary + tool_use without thinking + tool_result accepted; kept thinking after a changed prefix refused; user text after tool results accepted (same or separate message) | Mid-turn compaction strips reasoning (as today); in-turn input after tool results | Non-Anthropic providers: shapes exist today (below) |
| Code | `llm-request-assembler.ts:73-80` (a tool continuation with context files appends a user message after tool results); `accepted-compaction-builder.ts` (retained tool groups without prefix-bound reasoning after turn-start compaction) | Both mid-turn shapes are already sent today on every native provider: a user message after tool results, and a retained tool group after a summary | RISK-001 reduced to "trailing" position; converter tests per provider (QR-003) | Live checks only where the vault has keys |
| Code | 83 branch `git diff origin/personal...HEAD -- autobyteus-ts/src/agent/llm-request-assembler.ts` | 83 appends the accepted input and persists it before the snapshot; a failed call keeps its text, drops its media | Accepted inputs (trigger and in-turn) are kept on a failed call; the size-refusal resend carries no input | Merge order (RISK-003) |

## Intended Change

Make every model request of a native turn a **request boundary** with one fixed order: run a due compaction (planned from the latest observation, calibrated), then take in the messages that arrived during the turn, then send. A failed compaction holds the turn only when its next request cannot fit and a retry can help; a provider size refusal is compacted and resent once. The native backend takes `append_to_active_turn` like Claude and Codex: the offer resolves when the runner takes the message at a boundary, or is refused when the turn ends, and the server then starts the next turn with it.

## Change Scope (Mandatory)

- In scope: UC-001..UC-012 (requirements SR-002). Areas: the native turn loop, LLM phase and request assembler; compaction budget, planner, threshold gate, coordinator, executor and summary fit; turn input intake and input pipeline; native runtime and agent API; the provider size-refusal classifier; the native backend's dispatch; the server's compaction-recovery bookkeeping, the dead recovery-dispatch branches in `AgentRun` and `AgentRunTermination`; the admission state's handling of an input returned undelivered under the root-shutdown fence (the fence's existing "cancel unstarted input" rule, needed because a native offer can now be claimed while a turn runs); the recovery block in the presentation contracts; `autobyteus-ts/docs/agent_memory_design.md`.
- Derived consumers: the recovery block (`CompactionRecoveryBlock` / `compactionRecoveryBlockSchema`) feeds the server's held-input projection (`agent-run-input-admission-state.ts:372-376`: reads `heldTurnId`), the server's dispatch gate (`agent-run-compaction-recovery.ts:58-62`: becomes `!block`), the lifecycle snapshot and status projectors (pass the block through unchanged), and the web input hint (`AgentUserInputTextArea.vue:4`: reads `state` only; unchanged, its text stays true because a block now exists only when a retry can work). The token-usage event's `context_compaction_threshold_tokens` is unchanged.
- Deliberately left alone: Claude, Codex, ACP, Antigravity, Grok and DeepSeek-harness runtimes; the summary prompt and parser; the trigger ratio and target formula; the web compaction card; 83's failure card and Continue (this change only emits the texts the card shows).
- Follow-ups: FU-001 (`follow-ups.md`).

## Terminology

- **Request boundary**: the point before each model request of a native turn (the first one and every continuation). No project glossary entry exists for it; it is used only in this design and `agent_memory_design.md`.
- **In-turn input**: a message (user, agent or system notice) the server appends to a running native turn.
- **Calibration scale**: `max(1, (observedPromptTokens − requestOverheadTokens) / observedMessageEstimateTokens)` from the latest observation.
- **Projected request tokens**: `requestOverheadTokens + scale × estimate(messages of the next request)`.
- No project glossary entry is added: `GLOSSARY.md` has no compaction terms (checked); these are internal.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Response N observes ≥ trigger → `evaluateAfterResponse` requests → tool step → next `LlmPhase.run` with `isTurnContinuation` → no compaction (`llm-request-assembler.ts:59`) | Next request boundary runs it (DS-002 step 2) | DS-001, DS-002, DS-003 |
| UC-002 | New | none | Boundary projects the next request; ≥ input budget → hard-cap request, runs at once | DS-002 |
| UC-003 | Changed | Frozen budget, chars/4 overhead → `target_unattainable` | Latest budget, calibrated costs, then no-recent fallback | DS-003 |
| UC-004 | Changed | Any failure → `awaiting_user_retry`; held turn (before request) or blocked next turn (after final) | Next request fits → failure reported, turn continues, op cleared, episode `failed_awaiting_growth` | DS-003, DS-004 |
| UC-005 | Changed | Held turn; user message re-runs the frozen plan | Hard cap and retryable failure → held turn; the user's message re-plans from latest numbers; infeasible → turn ends with the cannot-fit message | DS-003, DS-004 |
| UC-006 | Changed | Provider refusal → generic error, turn ends | Classified → hard-cap compaction → resend once → else the size message | DS-001, DS-005 |
| UC-007, UC-008 | New | Server queues while the turn runs (native `unsupported`) | Server dispatches append → native turn intake → taken at next boundary → dispatch resolves forwarded | DS-006, DS-002 |
| UC-009 | New | FIFO queue, one per turn start | Server dispatches one at a time in FIFO; each taken at the first boundary after it was offered | DS-006 |
| UC-010 | Changed | Queued until the turn ends, then starts the next turn | Offer pending at the turn's end → refused → server requeues (`notInto`) → starts next turn | DS-006 |
| UC-011 | New | — | Boundary order: compaction, then take | DS-002 |
| UC-012 | New | Stop during pre-dispatch compaction → `stopped` | Same; Stop closes the intake → pending offers refused → next turn | DS-002, DS-006 |
| UC-013 | Passing through | Idle → `start_turn` → inbox → turn | Same | DS-006 |
| UC-014 | Passing through | Turn-start and after-final sites | Turn start is a boundary like the others; after-final keeps its site | DS-002, DS-003 |
| UC-015 | Passing through | Other runtimes | Unchanged | — |
| UC-016 | Passing through | Restore: live compaction state not restored | Same | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/plan-at-failure.ts` | Reproduces case 1 | AC-004 | The failing test is built in its shape (synthetic fixture) | Evidence |
| `probes/calibrated-plan.ts` | Validates the calibration rule with real counts | REQ-004 | Premise of DS-003 | Evidence |
| `probes/thinking-probe.ts` | Anthropic shapes | REQ-001, REQ-008 | Premise of DS-002 | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` and `Behavior Change`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - *Data contract* (native backend append; recovery block): designed and walked below.
  - *Behavior by absence*: compaction skipped because `isTurnContinuation` (a flag meaning "not the first call" decides "no compaction"): replaced by an explicit boundary rule.
  - *Ownership overlap*: two estimators of request size (planner's chars/4 with overhead; summary port's chars/4 with tool schemas) → one calibrated estimate in `message-budget-strategy.ts`; the tool-schema estimate moves there.
  - *Split sequence*: the request boundary's order spans the assembler (compaction) and the runner (input pipeline). One owner, `LlmPhase`, drives the boundary and calls each mechanism itself; no callback passed into the assembler.
  - *Legacy cleanup*: `next_turn` recovery, the turn-admission policy, `bindDispatch`/`revokeUndelivered`, the uncertain recovery dispatch: removed.
  - *Several kinds or forms*: inputs from user, agent and system notice; dispatch forms `start_turn` and `append_to_active_turn`; providers Anthropic, OpenAI Responses, Chat-Completions family, Gemini, Mistral: each traced (Design Walk).
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant` (compaction and input intake must happen at every model request; a retry must re-plan) and `Ownership Overlap` (two request-size estimators).
- Refactor needed now: `Yes`
- Evidence: Current-State Read 1-3.
- Design response: the boundary sequence (DS-002), one calibrated estimate, failure policy in the coordinator, turn intake.
- Refactor rationale: adding mid-turn compaction without the boundary owner would put a second compaction site in the runner; adding intake without per-input trace ids would overwrite the turn's first-input link (`agent-turn.ts:93`).
- Intentional deferrals: None.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the server-side input contract is `autobyteus-server-ts/src/agent-execution/input/agent-run-input-contract.ts` (unchanged); the recovery block is `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts`.
- Shown to the user: in the result message (contract first).

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `AgentRunBackendInputDispatch` `append_to_active_turn` (existing) | server `AgentRun` → native backend | `turnId`, `message` | Append this message to that running turn | `AgentRunInputAdmissionState.claimNext` | `AutoByteusAgentRunBackend.dispatchUserInput` |
| `AgentRunBackendInputDispatchResult` (existing) | native backend → `AgentRun` | `forwarded: true`, `turnId` | The runner took the message into `turnId` at a boundary | native backend | `applyDispatchResult` |
| same | same | `forwarded: false`, `undeliveredRetryAsStart: true`, `code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT"` | The turn ended (or is not the named turn, or the runtime stopped) before the message became the turn's; nothing of it was recorded or sent | native backend | `applyDispatchResult`: requeue with `notInto`; under the root-shutdown fence, cancel (AR-002 rule below) |
| same (field removed) | — | `delivery` (`"not_delivered" \| "uncertain"`) | Removed: its only reader is the recovery branch of `AgentRun.executeInputDispatch` (`agent-run.ts:408`), which this design removes; writers `autobyteus-agent-run-backend.ts:223,233,251` drop it | — | — |
| `ActiveTurnAppendResult` (new, autobyteus-ts) | `Agent.appendToActiveTurn` → native backend | `{ kind: 'taken'; turnId }` \| `{ kind: 'refused'; reason: 'turn_not_active' \| 'turn_ended' \| 'runtime_stopped' }` | Outcome of one offer. Backend mapping: `taken` → `forwarded: true, turnId`; every `refused` → `forwarded: false, undeliveredRetryAsStart: true` | `TurnInputIntake` via `AgentRuntime` | native backend |
| `CompactionPlanningBudget` (modified, live only) | memory (not persisted) | `observedMessageEstimateTokens` (new) | Estimate of the messages of the request that produced the observation | `LlmCallCompaction.evaluateAfterResponse` | calibration (planner, projection, summary fit) |
| same | same | `requestOverheadTokens` (new) | Estimate of the request's tool schemas | same | same |
| `PendingCompactionRequest` (modified, live only) | coordinator | `planningBudget` (removed) | — (attempts read the latest budget) | — | — |
| `CompactionThresholdEpisode` (modified, live only) | coordinator | `failed_awaiting_growth { budgetKey, failedOperationId, failedAtObservedPromptTokens }` | A proactive attempt failed; wait for growth | coordinator | threshold gate |
| `CompactionRecoveryBlock` / `compactionRecoveryBlockSchema` (modified) | native runtime → server → web (input state) | `heldTurnId` replaces `position` | The turn waiting for the user's retry | coordinator | admission state (held projection), recovery controller |

- Identities and relationships: an offer belongs to one turn (`turnId`); the server's input entry keeps its `sequence`; the runtime does not see server sequences. One offer per server dispatch; the server sends one dispatch at a time.
- Invariants and lifecycle of an offer (ARCH-REV-001 AR-001):
  - States: `pending` (in the intake's queue) → `claimed` (removed by the boundary's `take()`) → `taken` or `refused`. Every offer reaches `taken` or `refused` exactly once; its promise resolves then.
  - **The point where an offer becomes the turn's** is when the memory-ingest processor records its user raw trace (`memory-ingest-input-processor.ts:71`, recorded against that input's event). Before that point it was never recorded or sent, so it may be refused and started again; after it, it is part of the turn's history and must not be replayed.
  - Who resolves each exit: the boundary processes each claimed offer inside `try/finally` (owner `LlmPhase`, via `TurnInputIntake.settleClaimed(entry)`): when the entry's input has a recorded raw trace → `taken`; otherwise → `refused (turn_ended)`. This covers success, a processor or assembly throw, and an interrupt. The section from `take()` to the last append is not abortable (no `runAbortable` or `throwIfAborted` inside; Stop takes effect at the next check after it), so Stop cannot cut it in the middle; the `finally` is the guarantee for throws.
  - `close(reason)` refuses every `pending` offer and every later `offer()`; it never touches `claimed` entries (their boundary settles them). Closers: `AgentTurn.settle` (`turn_ended`), the turn's interrupt (`turn_ended`), and `AgentRuntime.stop()` / shutdown, which closes the active turn's intake (`runtime_stopped`) before it stops the worker.
  - A `taken` offer whose turn then fails or is interrupted is finished on the server by that turn's terminal, as any forwarded input (`agent-run-input-admission-state.ts` terminal handling, unchanged).
  - An intake opens with the turn and closes exactly once.
- Server rule under root shutdown (AR-002): `AgentRunInputAdmissionState.applyDispatchResult`: when the admission state is fenced for root shutdown (`rootShutdownFenced`), an input the backend proved undelivered (`undeliveredRetryAsStart`) is cancelled with `AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD` (the fence's own rule for unstarted input, `:414-431`) instead of requeued. Graceful quiesce (`quiesce()`, not fenced) keeps requeue, so its `drainInput` still delivers the message.
- Examples:
  - taken: `{ forwarded: true, turnId: "turn_0021", platformAgentRunId: "implementation_engineer_…" }`
  - refused: `{ forwarded: false, code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT", message: "Turn 'turn_0021' ended before it took this message.", turnId: null, undeliveredRetryAsStart: true }`
  - held block: `{ operationId: "compaction_operation_…_3", failureEpoch: 2, heldTurnId: "turn_0036", state: "awaiting_user", code: "generation_failure", message: "Compaction failed — send a message to retry" }`

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-007 | Agent message during a tool call: `claimNext` → append → offer pending → boundary takes → forwarded | active turn id | offer, forwarded result | Yes |
| UC-009 | Second message during the same tool call: waits for the first dispatch (`activeInputDispatch`), then offered; taken at that or the next boundary | — | — | Yes (QR-001 refined in SR-002) |
| UC-010 | Offer pending when the turn completes → settle closes intake → refused → `notInto` requeue → start after terminal | `undeliveredRetryAsStart` | requeue | Yes |
| UC-010 | Server's active turn is stale (turn already ended) → runtime: no active turn or mismatch → refused at once | — | — | Yes |
| UC-012 | Stop while offers are `pending`: the interrupt closes the intake → refused → requeue → next turn | — | — | Yes |
| UC-012 | Stop while the boundary processes claimed offers: the section is not abortable; it finishes, each entry with a recorded trace resolves `taken`; the interrupt takes effect at the next check; the turn's interrupted terminal finishes them on the server | recorded trace ids | taken | Yes |
| UC-012 | A processor or `assembleRequest` throws after `take()`: `finally` settles each claimed entry: recorded trace → `taken` (finished by the turn's failed terminal), none → `refused` → requeue | recorded trace ids | — | Yes |
| UC-016 | Terminate / Team stop / server stop while an offer is `pending` (MP-002): `fenceForRootShutdown` cancels queued entries; the interrupt closes the intake → refused → `applyDispatchResult` sees `rootShutdownFenced` → cancelled (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`), not requeued; `drainInput` finds nothing; termination proceeds | `rootShutdownFenced` | cancelled | Yes |
| UC-016 | Runtime stopped (backend terminate, restore) with an offer `pending`: `AgentRuntime.stop()` closes the intake (`runtime_stopped`) → refused → requeue or cancel as above | — | — | Yes |
| UC-005 | Held turn: server `canDispatch` false while a block exists, so no append; after the retry succeeds the block clears and the queued message is appended | `heldTurnId`, `state` | — | Yes |
| UC-004 | After-final failure: no block; next turn starts normally | episode | `failed_awaiting_growth` | Yes |

- Checks run: the probes above; the server's append contract is already exercised by Claude and Codex (`undeliveredRetryAsStart` paths cited). The native offer resolution is new code, covered by AC-008/AC-010 tests.
- Contract changes the validation caused: the dispatch resolves at take, not at offer (an offer resolved at arrival would have been completed by the server at the turn's terminal although the model never saw it, losing it on Stop or error). ARCH-REV-001: the `claimed` state and its settle rule; `stopped` removed (an interrupt is `refused`); the root-shutdown cancel rule; `delivery` removed.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: the working-context snapshot and raw traces (written as today; in-turn inputs write the same user-message traces under the running turn's id).
- Change: none to stored shapes. The compaction state and the recovery block are live only (`compaction-recovery.ts:1`).
- Decision: `Not Affected`.
- Rationale: stored records keep their shapes; a restore starts compaction state fresh (UC-016).

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001..006, UC-011, UC-014 | - | `AgentTurnRunner.run` | provider response settled | `AgentTurnRunner` | The turn loop |
| DS-002 | Bounded Local | UC-001, 002, 007-012, 014 | DS-001 at `LlmPhase.run` | boundary start | request sent | `LlmPhase` | The one fixed order: compaction, take, send |
| DS-003 | Bounded Local | UC-001-005 | DS-002 at `PendingCompactionExecutor.execute` | latest budget | accepted compaction or classified failure | `PendingCompactionExecutor` | Calibrated plan, fallback, failure class |
| DS-004 | Bounded Local | UC-004, 005 | DS-003 at failure | failure class | episode or held block | `MemoryManagerCompactionCoordinator` | Failure policy |
| DS-005 | Return-Event | UC-006 | DS-001 at `LlmPhase.settleFailed` | provider error | resend or size message | `LlmPhase` → `AgentTurnRunner` | Size refusal recovery |
| DS-006 | Primary End-to-End | UC-007-010, 012, 013 | - | `AgentRun.postUserMessage` | dispatch resolved | `AgentRun` (server) / `TurnInputIntake` (runtime) | In-turn intake |

**Area:** `AgentTurnRunner`, `LlmPhase`, `LLMRequestAssembler`, `LlmCallCompaction`, `LlmPhaseSummaryPort`, `CompactionSummarizer`, `PendingCompactionExecutor`, `WorkingContextMessageWindowPlanner`, `EstimatedMessageBudgetStrategy`, `CompactionPlanningBudget`, `CompactionThresholdGate`, `MemoryManagerCompactionCoordinator`, `MemoryManager`, `CompactionRecoveryController`, `AgentTurn`, `TurnInputIntake` (new), `AgentInputPipeline`, `MemoryIngestInputProcessor`, `AgentRuntime`, `Agent`, `AgentWorker`, `AgentEventScheduler`, `CompactionRetryTurnAdmissionPolicy` (removed), context-length classifier (new); server `AutoByteusAgentRunBackend`, `AgentRun`, `AgentRunInputAdmissionState`, `AgentRunCompactionRecovery`, `AgentRunTermination`, `AgentRunBackend` types and input contract; `AcceptedWorkingContextCompactionBuilder`, `WorkingContextCompactionOutputValidator`, the request recovery snapshot; contracts `agent-input-state-dto.ts`; `CompactionRecoveryData` streaming copy.

## Primary Execution Spine(s)

- DS-001: `AgentWorker.startTurnRunner -> AgentTurnRunner.run -> AgentInputPipeline.processExternalTrigger -> [loop] LlmPhase.run (DS-002) -> provider stream -> LlmPhase.settle -> AgentTurnRunner (tool step | final | held wait | size resend)`
- DS-006: `AgentRun.postUserMessage -> AgentRunInputAdmissionState.claimNext (append_to_active_turn) -> AutoByteusAgentRunBackend.dispatchUserInput -> Agent.appendToActiveTurn -> AgentRuntime.appendToActiveTurn -> AgentTurn.inputIntake.offer -> (pending) -> taken by DS-002 step 3 | refused by AgentTurn.settle/interrupt -> AgentRun.applyDispatchResult`

## Return Or Event Spine(s) (If Applicable)

- DS-005 (attached at DS-001 `LlmPhase.settleFailed`): `provider error -> classifyContextLengthRefusal -> restore snapshot with the accepted inputs' media kept -> MemoryManager.requestHardCapCompaction(refusal observation) -> outcome size_refused { promptTokens?, limitTokens? } -> AgentTurnRunner.handleSizeRefused`.
  - **One owner for "one resend" (AR-005): `AgentTurnRunner`.** It counts `consecutiveSizeRefusals` like `consecutiveOutputLimitStops` (`agent-turn-runner.ts:59-84`): +1 on `size_refused`; reset to 0 on `tool_invocations`, `final` and `compaction_blocked`. Count 1 → continue with a runner-built continuation input (`llmUserMessage: null`, as `handleOutputLimited` does), so the next `LlmPhase.run` compacts at its boundary and resends. Count 2 → the runner ends the turn with the size message (REQ-003) through `completeWithFinalResponse(…, isError: true)` after emitting the error output, as `completeWithOutputLimitExhausted` does. `LlmPhase` has no flag: it returns `size_refused` for every classified refusal.
  - **Media on the resend (AR-009):** a classified size refusal is told apart from a media refusal, so 83's reason for dropping the accepted inputs' media (DEC-019) does not apply to it. The recovery snapshot keeps the accepted inputs' original messages (`acceptedInputs: { index, message }[]`, owner: `LlmRequestRecoverySnapshot` in memory); `restoreLlmRequestRecoverySnapshot(snapshot, { acceptedInputMedia: 'keep' })` puts them back with their media. **Every classified size refusal restores this way, the first and the second alike** (ARCH-REV-002 AR-010): `LlmPhase` decides from the classification alone and needs no count. Every other failure restores with 83's rule (media dropped). After a second refusal, the media stays in the context together with the hard-cap request `LlmPhase` recorded for that refusal. The next turn's first boundary compacts from that refusal's fresh observation (a higher calibration scale, so never the same inputs), which may summarize the media or keep it if it fits.
  - **Observation when the refusal has no numbers (AR-009):** observed prompt = the refusal's N when given; else M + 1 when only the limit M is given; else the model's context window + 1 (an OpenAI `context_length_exceeded` code or the `context_window_exceeded` finish reason without numbers). The request's message estimate and tool-schema estimate come from the failed `LlmCall` (DS-002 records them for every call), so the calibration scale is `max(latest scale, (observed − S) / estimate)`. That observation is ≥ the input budget, so the request is `hard_input_cap`.
  - The accepted inputs are in the snapshot because `assembleRequest` appends them before capturing it (REQ-013, Change Sequence step 4a). Every other failure restores with REQ-013's media rule (media dropped).
- Compaction status events (`requested/started/completed/failed/stopped`) keep their existing path through `CompactionRuntimeReporter`; a mid-turn compaction carries `execution_turn_id` = the running turn.

## Bounded Local / Internal Spines (If Applicable)

- **DS-002 request boundary** (attached at DS-001 `LlmPhase.run`; owner `LlmPhase`):
  `1 assembler.prepareForRequest (system prompt, protocol-safe, bind prefix) -> 2 compaction step: pending op, or projected request ≥ input budget → executor.execute -> {compacted | not_due | failed_continue | held | cannot_fit} (Stop: the interrupt propagates; the operation stays pending) -> 3 turn.inputIntake.take() -> inputPipeline.processInTurnInput (each) -> 4 assembler.assembleRequest([turn input?, ...in-turn inputs]) (append + persist before the snapshot) -> finally: settleClaimed(each) -> 5 snapshot, render -> stream`. Steps 3-4 are one non-abortable section.
  On `held`: return `compaction_blocked` (the runner waits; nothing taken). On `cannot_fit`: throw the cannot-fit error (turn ends with its text). Projection (step 2) includes the turn input and the pending (peeked, not taken) in-turn inputs.
- **DS-003 compaction attempt** (owner `PendingCompactionExecutor`): `begin attempt -> budget = memoryManager.latestCompactionBudget() -> planner.plan (calibrated; if mandatory ≥ target: plan with no recent units, planShape 'no_recent'; if mandatory ≥ input budget: cannot_fit) -> summarize (fit check, output-limit room and transcript check calibrated; each failed attempt logged with mode/attempt/code) -> build (finalized size calibrated) -> validate (acceptance rule per plan shape) -> commit | classify failure -> memoryManager.settleFailedCompactionAttempt(site, class, projectedNextRequestTokens)`. The executor reaches the coordinator only through the `MemoryManager` facade.
  - **Acceptance rule per plan shape (AR-003)**, owner `WorkingContextCompactionOutputValidator`; size = `calibratedFinalizedTokens + requestOverheadTokens`, where `calibratedFinalizedTokens` = the calibrated estimate of the finalized **messages only** (the overhead is added once, by the validator; SR-005 correction from IR-001), computed by `AcceptedWorkingContextCompactionBuilder` with the attempt's budget (replacing the raw `estimateMessagesTokens` at `accepted-compaction-builder.ts:31`):
    - `planShape: 'normal'`: size ≤ `postCompactionTargetTokens` (today's rule, calibrated).
    - `planShape: 'no_recent'`: size ≤ `inputBudgetTokens` (the plan exists because the target is out of reach; the request must still fit). Above it → `post_compaction_input_budget_exceeded`, classified retryable (a different summary may be shorter).
    - `planShape: 'partial'` (SR-005, below): size < the calibrated size of the context before the compaction (the compaction made progress); no target or input-budget bound. The next boundary re-evaluates and compacts again while the projection is still ≥ the input budget.
  - The assessment carries `planShape`, `calibrationScale` and `requestOverheadTokens` (renamed from `estimatedUntrackedOverheadTokens`).
  - **Summary input bound (SR-005, from IR-001's known risk).** The summarizer can only summarize what fits its own request. The transcript fallback renders the compactable units (tool values cut to `maxItemChars`, 2,000 by default; images dropped; user and assistant text in full, `compaction-conversation-history-renderer.ts:52-55`). When the compactable units do not fit one transcript request, the transcript attempt fails `input_budget_exceeded` (`llm-phase-summary-port.ts:122-123`), and every retry on the same history fails the same way. That breaks REQ-006/REQ-007 ("never the same failure on unchanged inputs") at the hard cap, which is exactly where this case occurs (a context at or above the input budget).
    - Rule, owner `WorkingContextMessageWindowPlanner`: `transcriptCapacity = inputBudgetTokens − calibrated(transcript prompt and system prompt) − reserve`. When the summed calibrated cost of the compactable units exceeds `transcriptCapacity`, the planner compacts only the **oldest** compactable units whose summed cost fits; the newer compactable units move, unchanged and in order, to the retained messages. Plan shape `partial`. A unit's calibrated cost bounds its rendered transcript (the rendering only cuts and drops), so the bound is conservative.
    - The cached attempt is skipped for a `partial` plan: it replays the whole conversation, which is larger than the capacity by construction (`fitsInputBudget` already says no).
    - If even the oldest compactable unit alone exceeds `transcriptCapacity`, the attempt is `cannot_fit` (deterministic), with the cannot-fit message naming the oversized message. This is reachable only with a single message of hundreds of thousands of tokens.
    - Convergence: each `partial` compaction replaces at least `transcriptCapacity − largest unit` of history with one summary, so a context reaches `normal` or `no_recent` within a few boundaries. Each boundary plans from the latest observation, never repeating a failed attempt on unchanged inputs.
- **DS-004 failure policy** (owner coordinator, `settleFailedAttempt(site, class, projectedNextRequestTokens)`; AR-008):
  - Failure classes: `cannot_fit` (planner: mandatory ≥ input budget; deterministic for these inputs) and `retryable` (every other attempt failure: summary generation or parse, validation including `post_compaction_input_budget_exceeded`, provider errors of the summary request). `stopped` is not a failure: the attempt returns to ready and the operation stays pending for the next boundary; the turn ends by its interrupt (status `stopped` as today). This changes today's catch, which records an aborted attempt as a failure (`pending-compaction-executor.ts:97-102`: `retainCompactionFailure` after `throwIfAborted`): the executor checks `signal.aborted` first and calls `memoryManager.abandonCompactionAttempt(operationId)` instead.
  - Site `before_parent_request` (a request boundary):
    - `cannot_fit` → clear the operation, episode `ready`; outcome `cannot_fit`: the turn ends with the cannot-fit message. No block.
    - `retryable` and the projected next request < input budget → clear the operation, episode `failed_awaiting_growth { failedAtObservedPromptTokens = latest observed }`; outcome `failed_continue` (status `failed` with its reason; the request is sent).
    - `retryable` and projected ≥ input budget → `awaiting_user_retry`, block `{ heldTurnId: execution turn }`; outcome `held`. The user's retry re-plans from the latest budget.
  - Site `after_final_response` (the answer stands, `llm-phase-compaction.ts:217`): any failure → clear the operation; `retryable` → episode `failed_awaiting_growth`; `cannot_fit` → episode `ready`. Never a block. The next turn's first boundary re-evaluates: at the hard cap it requests at once and is handled by the rule above (MP-003 walked).
  - `retireTurn(turnId)` (turn settled): if the block holds this turn → clear the block and drop the operation; episode `ready`, so the next observation or boundary re-requests from fresh numbers. Today it converts the block to `next_turn` (`:298-308`).
- **TurnInputIntake** (owner `AgentTurn`): `offer → pending (FIFO) → take() moves all pending to claimed, in order -> settleClaimed(entry): taken if its input's raw trace is recorded, else refused | close(reason) refuses all pending and every later offer (never claimed ones)`.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The runner loops model request → tool step; every model request goes through the boundary; a size refusal resends once after a hard-cap compaction | runner, LLM phase | `AgentTurnRunner` | status events |
| DS-002 | Before each request: settle the prefix, compact if due or if the projected request would not fit, then take waiting messages, append everything the request carries, persist, snapshot, send | LLM phase, assembler, intake | `LlmPhase` | input pipeline, projection |
| DS-003 | An attempt plans from the latest observation with calibrated costs, falls back to keeping nothing but the system prompt and current tool step, summarizes, commits | executor, planner, summarizer | `PendingCompactionExecutor` | budget strategy, reporter |
| DS-004 | A failed attempt continues the turn when the next request fits, holds it for the user only at the hard cap with a retryable failure, ends it when nothing can fit | coordinator | `MemoryManagerCompactionCoordinator` | recovery controller (publishes) |
| DS-005 | A provider's "too long" is compacted and resent once; otherwise a clear message | LLM phase, runner | `LlmPhase` | classifier |
| DS-006 | The server appends to a running native turn; the runtime resolves the offer when the runner takes it, or refuses it when the turn ends, and the server then starts a new turn with it | AgentRun, backend, runtime, intake | server `AgentRun` / runtime `AgentTurn` | input pipeline |

## Spine Actors / Main-Line Nodes

`AgentRun` (server), `AutoByteusAgentRunBackend`, `AgentRuntime`, `AgentTurn` + `TurnInputIntake`, `AgentTurnRunner`, `LlmPhase`, `LLMRequestAssembler`, `PendingCompactionExecutor`, `MemoryManagerCompactionCoordinator`.

## Ownership Map

```text
AgentTurnRunner (autobyteus-ts/src/agent/loop/agent-turn-runner.ts; existing, modified)
- Decides: Now: loop on LLM outcomes (output_limited, compaction_blocked, final, tool_invocations) (:68-91). After: + `size_refused`: the one-resend rule and its reset (DS-005); the second consecutive refusal ends the turn with the size message.
- Holds or writes: per-run locals (consecutive output-limit stops; After: + `consecutiveSizeRefusals`, reset on tool_invocations, final, compaction_blocked).
- Creates: none. Starts: none. Publishes to: status events (as today).
- Used by: DS-001.
- Does not own: the boundary order (LlmPhase), intake state (AgentTurn).

LlmPhase (agent/loop/llm-phase.ts; existing, modified)
- Decides: Now: one call's assembly, stream, settle (:89-115). After: + drives the request boundary (DS-002) in its fixed order, including the non-abortable take-to-append section and the `finally` that settles claimed offers; classifies a size refusal, restores with the inputs' media kept, records the refusal observation and returns `size_refused` (no flag, no count); maps the executor's `cannot_fit` to the cannot-fit error.
- Holds or writes: per-call `LlmCall` (After: + request message estimate and tool schema estimate for the observation).
- Creates: LlmCallCompaction, assembler (per call, as today).
- Publishes to: error output (cannot-fit message), token usage (as today).
- Used by: DS-001, DS-002, DS-005.
- Does not own: compaction policy (coordinator), intake (AgentTurn), input processing (AgentInputPipeline: it calls it).

LLMRequestAssembler (agent/llm-request-assembler.ts; existing, modified)
- Decides: Now: prepareRequest's whole order (:46-93). After: two steps: `prepareForRequest(requestTools, systemPrompt)` (system prompt, protocol-safe, bind prefix) and `assembleRequest(inputs, identity, requestTools)` (append each accepted input with its own trace ids, persist, snapshot, protocol-safe, render). With 83's rule: inputs appended before the snapshot; a failed call keeps them (83 strips their media).
- Does not own: when compaction runs (LlmPhase asks the executor), what is due (coordinator).

PendingCompactionExecutor (memory/compaction/pending-compaction-executor.ts; existing, modified)
- Decides: Now: authorize, plan with the frozen budget, summarize, commit; any failure → retain failure, throw (:41-108). After: plans with `memoryManager.latestCompactionBudget()`; returns an outcome (`compacted | not_due | failed_continue | held | cannot_fit`) after `memoryManager.settleFailedCompactionAttempt(site, class, input.projectedNextRequestTokens)`; a Stop is not a failure (status `stopped`, `memoryManager.abandonCompactionAttempt`, the interrupt propagates, the operation stays pending); logs each failed summary attempt (mode, attempt, code).
- Does not own: the failure policy (coordinator).

WorkingContextMessageWindowPlanner + EstimatedMessageBudgetStrategy (memory/compaction/; existing, modified)
- Decides: After: unit cost = ceil(scale × estimate), estimate counts each image as 1,600 tokens; mandatory = system + protected suffix + requestOverheadTokens + reserve; when mandatory ≥ target: plan with no recent units (`planShape: 'no_recent'`); when mandatory ≥ inputBudgetTokens: `cannot_fit` (new code), with the numbers in its message; when the compactable units exceed the transcript capacity: compact the oldest units that fit (`planShape: 'partial'`, SR-005).
- Owns: the one request-size estimate: `estimateMessagesTokens`, `estimateToolSchemaTokens` (moved from the summary port), `calibrationScale(budget)`, `projectRequestTokens(messages, budget)`.

MemoryManagerCompactionCoordinator (memory/memory-manager-compaction-coordinator.ts; existing, modified)
- Decides: After: latest observation (`latestBudget`, updated on every evaluation, also while an op is pending); request kind upgrade to hard_input_cap; failure policy per site (DS-004); permit for a held turn only; `retireTurn`: a settled held turn clears its block and drops the operation (episode `ready`).
- Holds: pending op (without budget), episode, latest budget.
- Writes the held hint text from `memory/compaction/compaction-recovery.ts` (the block's owner), as today's literal at `:321` (AR-006).
- Removed: next_turn position, canStartTurn, bindRetryTurn, revokeUnusedRetry, revokeRetry; `retireTurn`'s conversion to next_turn (`:298-308`).
- Used by: DS-003, DS-004.

AgentTurn + TurnInputIntake (agent/agent-turn.ts; agent/turn-input-intake.ts new)
- Decides: whether an offer is accepted (intake open) or refused; the offer lifecycle `pending → claimed → taken | refused` and the rule that an offer with a recorded raw trace is `taken`; closes the intake in `settle` and `interrupt`.
- Holds: pending and claimed offers (event + resolver), open/closed; per-input raw trace ids (keyed by the input's event), replacing the turn-level `inputRawTraces`.
- Used by: DS-002 step 3, DS-006.
- Does not own: processing (AgentInputPipeline), dispatch bookkeeping (server).

AgentInputPipeline + MemoryIngestInputProcessor (agent/pipelines/, agent/input-processor/; modified)
- After: `processInTurnInput(event, …)`: an external input (user, agent, system) processed within the running turn (processors, raw trace, system-notice notification), no turn-start checks; the result carries its own `inputRawTraceIds`. The processor records trace ids against its triggering event.

AgentRuntime / Agent (agent/runtime/agent-runtime.ts, agent/agent.ts; modified)
- After: `appendToActiveTurn(turnId, message): Promise<ActiveTurnAppendResult>`; `stop()` / shutdown closes the active turn's intake (`runtime_stopped`) before stopping the worker; removed `revokeUnusedCompactionRetry`, the no-turn `revoke` in `interrupt`.

AutoByteusAgentRunBackend (server; modified)
- After: `activeTurnAppend: "supported"`; append dispatch → `agent.appendToActiveTurn`; `taken` → `forwarded: true, turnId`; `refused` → `forwarded: false, undeliveredRetryAsStart: true`; publishes the pending system instruction first (as for `start_turn`); no `delivery` field in any result.

AgentRun + AgentRunCompactionRecovery + AgentRunTermination (server; modified)
- After: `canDispatch = !block`; the admission claim keeps only its retry request (no `acknowledged`, `dispatched`); removed the recovery-bound start dispatch (`bindDispatch`, `revokeUndelivered`, `uncertainInputDispatch`, the no-turn recovery interrupt).
- Termination keeps its `blocked` branch (a held turn waits for a user message forever, so termination fences and interrupts it; it now always has an active turn) and loses the no-turn pieces (AR-007, Removal plan).

AgentRunInputAdmissionState (server; modified)
- After: `applyDispatchResult`: an undelivered result under `rootShutdownFenced` → cancel (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`), else today's requeue (AR-002); the held projection reads `heldTurnId`; `settleUndeterminedDispatchAfterTermination` removed.
```

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `Agent.appendToActiveTurn` | `AgentRuntime` → `AgentTurn.inputIntake` | The package's public agent API (as `postUserMessage`) | Turn checks beyond forwarding |
| `MemoryManager` compaction methods | coordinator | Existing facade (`memory-manager.ts:148-195`) | Policy |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Context-length refusal classifier (`llm/errors/context-length-refusal.ts`, new) | DS-005 | LlmPhase | Recognize "too long" refusals per provider and extract the numbers | One rule for every provider's text | Patterns spread over call sites |
| Calibrated estimate (`message-budget-strategy.ts`) | DS-002, DS-003 | planner, LlmPhase, summary port | One request-size estimate | Two estimators drift | A second estimator again |
| CompactionRuntimeReporter (existing) | DS-003 | executor | Status and attempt logs | Existing | — |
| Turn failure texts (`agent/loop/turn-failure-messages.ts`, new) | DS-002, DS-005 | LlmPhase (cannot-fit), AgentTurnRunner (size) | The size and cannot-fit messages (REQ-003, REQ-007), built from the numbers they are given | One wording for the turn-ending texts | Texts copied per site |
| Held hint text (`memory/compaction/compaction-recovery.ts`, existing owner of the block) | DS-004 | coordinator | "Compaction failed — send a message to retry" moves from the coordinator's literal (`:321`) to a named constant beside the block type | The hint is a fact of the block (AR-006) | A `memory → agent` edge |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Append to a running turn | `append_to_active_turn`, `activeTurnAppend`, `steer`, `appendInput` | server backends, input | `agent-run-input-contract.ts`, Claude/Codex backends | Reuse server contract | Native side: `TurnInputIntake` new: the inbox (`agent-event-inbox.ts`) serves the worker between turns, not a running turn |
| Request size estimate | `estimate`, `Tokens(`, `fitsInputBudget`, `chars/4`, `length / 4`, `estimateMessagesTokens` | `autobyteus-ts/src` | `message-budget-strategy.ts:69-84`; `llm-phase-summary-port.ts:48-49` (tool schemas), `:73-76` (fit), `:79-82` (cached request), `:90-97` (output-limit room), `:122-123` (transcript check); `accepted-compaction-builder.ts:31` (finalized size) | Extend one owner, remove the copy; every reader uses the calibrated projection (overlap row) | — |
| Context-length error | `context_window_exceeded`, `prompt is too long`, `context_length`, `LLM_CONTEXT_WINDOW_EXCEEDED` | `autobyteus-ts/src/llm`, `agent/loop` | `llm-phase.ts:33-38` (finish reason only), `provider-error.ts` (evidence) | Create new beside `provider-error.ts` | No text classifier exists |
| Failure texts | `send a message to retry`, `Compact or shorten` | `autobyteus-ts/src`, web localization | `memory-manager-compaction-coordinator.ts:321`, `llm-phase.ts:36` | Held hint: constant beside the block (memory); turn-ending texts (size, cannot-fit, and today's `llm-phase.ts:36` context-window text): one file in `agent/loop` | Two owners by module: the coordinator must not import `agent/**` (AR-006) |
| Per-input trace ids | `inputRawTraceIds`, `recordInputRawTraceIds` | `autobyteus-ts/src` | `agent-turn.ts:83-95`, processor `:96`, `:102`, `llm-phase.ts:201` | Extend (per input) | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Intake on the turn | `TurnInputIntake` | Yes | Yes | "inbox" is the worker's queue | Keep distinct names |
| Offer result | `ActiveTurnAppendResult` | Yes | Yes (server says "append to active turn") | — | — |
| Recovery block field | `heldTurnId` | Yes | Yes (server already says "held") | — | — |
| Size refusal | `context_length_refusal` / `size_refused` outcome | Yes | Yes | `context_window_exceeded` finish reason means the same refusal | Classifier maps both to one outcome |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Request size estimate | `message-budget-strategy.ts:69-84`; `llm-phase-summary-port.ts:48-49,73-82,90-97,122-123`; `accepted-compaction-builder.ts:31` | One owner | `message-budget-strategy.ts` (`projectRequestTokens(messages, budget)`, `estimateToolSchemaTokens`) | Each reader (AR-004): fit check → calibrated projection of the cached request; output-limit room (`summaryOutputLimit`) → room from the calibrated input size, so the cached summary never asks for more output than the context leaves (a plausible UNK-001 cause: room from chars/4 overstated it); transcript check → calibrated (conservative, as the content is the same history as text); builder's finalized size → calibrated (validator, AR-003). Every `ConversationSummaryPort` method takes the attempt's `CompactionPlanningBudget` (`fitsInputBudget`'s third parameter; `SummaryRequestIdentity.budget` for the two request methods) |
| 1 | "One resend per size refusal" | `AgentTurnRunner` count; `LlmPhase` flag (first draft) | One owner | `AgentTurnRunner` (as the output-limit rule) | `LlmPhase` only classifies and reports (AR-005) |
| 1 | Offer settle after `take()` | `TurnInputIntake`; `LlmPhase` boundary | One owner of the rule | `TurnInputIntake.settleClaimed` decides taken/refused from the recorded trace; `LlmPhase` only calls it in `finally` | AR-001 |
| 1 | When compaction runs before a request | assembler (`:59-67`), after-final (`llm-phase-compaction.ts:191-219`) | Separate owners | Different sites with different consequences: before a request the turn may hold; after a final answer the answer stands (`llm-phase-compaction.ts:217`). A change to the hold rule touches only the boundary | Boundary moves to LlmPhase; after-final stays |
| 1 | Hold decision | coordinator `retainFailure` (`:229-246`); server `canDispatch` (`agent-run-compaction-recovery.ts:58`) | One owner | Coordinator decides; server reads the block | Server gate reduces to `!block` |
| 1 | Offer outcome | runtime intake; server admission entry | Separate owners | Runtime decides taken/refused; server records lifecycle from the result (`agent-run-input-admission-state.ts:211-262`) | — |
| 1 | Latest observation | planning budget in pending op; episode | One owner | Coordinator's `latestBudget` | Pending op loses its budget |
| 2 | Turn input trace ids | `AgentTurn.inputRawTraces`; processor | One owner | Processor writes, keyed by input; pipeline result carries them | Turn-level singleton removed |
| 2 | Re-check "after-final vs boundary" | — | Separate (unchanged reason) | — | — |
| 3 | Nothing new | — | — | — | — |

## Ownership Boundaries

`AgentRun` (server) owns admission order and dispatch; the native runtime owns what a turn takes. `LlmPhase` owns the boundary order and calls the assembler, the executor, the intake and the input pipeline itself. The coordinator owns compaction state and failure policy behind `MemoryManager`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass | Fix |
| --- | --- | --- | --- | --- |
| `MemoryManager` | coordinator, threshold gate | executor, LlmPhase, recovery controller | Calling the coordinator directly | Add methods to `MemoryManager` |
| `AgentTurn` | `TurnInputIntake` | `AgentRuntime`, `LlmPhase` | Server or runtime touching the intake queue | `offer`/`take`/`close` only |
| `AgentRuntime` | active turn | `Agent` | Backend reading `context.state.activeTurn` to append | `appendToActiveTurn` |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `agent/loop/llm-phase.ts` | `agent/pipelines/agent-input-pipeline.ts` | DS-002 step 3 | Allowed (new; the runner already imports it) |
| `agent/loop/llm-phase.ts` | `llm/errors/context-length-refusal.ts` | DS-005 | Allowed (new) |
| `agent/loop/llm-phase.ts` | `memory/compaction/message-budget-strategy.ts` | observation estimate | Allowed (new) |
| `agent/agent-turn.ts` | `agent/turn-input-intake.ts` | intake | Allowed (new) |
| `agent/llm-request-assembler.ts` | `agent/pipelines/*` | — | Forbidden (the assembler receives processed inputs) |
| `memory/**` | `agent/**` | — | No new edge. Today's edges stay as they are: `memory-manager.ts`, `raw-trace-ingestion.ts:2-6`, `memory/models/raw-trace-item.ts:1`, `raw-trace-attachments.ts:1,5`, `compaction-planning-budget.ts:1` (→ `agent/token-budget.ts`), `pending-compaction-executor.ts:2-3` (→ `agent/compaction/*`) (AR-006). The held hint stays in `memory/compaction`, so the coordinator adds none |
| `agent/loop/*` | `agent/loop/turn-failure-messages.ts` | DS-002, DS-005 | Allowed (new, same module) |
| `memory/compaction/accepted-compaction-builder.ts`, `working-context-compaction-output-validator.ts` | `memory/compaction/message-budget-strategy.ts` | calibrated finalized size | Allowed (same module) |
| `agent/loop/llm-phase-summary-port.ts` | `memory/compaction/message-budget-strategy.ts` | fit check | Allowed (existing edge) |
| server `autobyteus-agent-run-backend.ts` | `autobyteus-ts/agent/turn-input-intake.js` (type `ActiveTurnAppendResult`) | DS-006 | Allowed |
| server `input/*` | contracts `agent-input-state-dto` | recovery block | Allowed (existing) |

Shared contracts: `ActiveTurnAppendResult` (owner `agent/turn-input-intake.ts`); `CompactionRecoveryBlock` (owner `memory/compaction/compaction-recovery.ts`, mirrored by the zod schema in the contracts package as today). Collaborators: `LlmPhase` receives the turn and context per call (as today) and creates the input pipeline as a field (as the runner does); no process-wide lookups added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `Agent.appendToActiveTurn(turnId, message)` | a running turn | Offer one input | explicit `turnId` | Refuses a mismatched turn |
| `TurnInputIntake.offer(event) / take() / settleClaimed(entry) / close(reason)` | one turn's intake | FIFO offers | per turn | `take()` moves pending to claimed; `settleClaimed` resolves taken (input's raw trace recorded) or refused; `close` refuses pending only |
| `LLMRequestAssembler.prepareForRequest / assembleRequest` | one request | Two steps of request preparation | turn and request ids | — |
| `PendingCompactionExecutor.execute({ site, turnId, signal, projectedNextRequestTokens })` | pending op | One attempt | turn id | Returns an outcome instead of throwing for policy results. `projectedNextRequestTokens` is computed by `LlmPhase` (DS-002 step 2: projection of the next request, turn input and peeked in-turn inputs included). At the after-final site it is `null`, because an after-final failure never holds (AR-011) |
| `MemoryManager.latestCompactionBudget()`, `settleFailedCompactionAttempt(site, class, projectedNextRequestTokens)`, `abandonCompactionAttempt(operationId)`, `requestHardCapCompaction(observation)`, `restoreLlmRequestRecoverySnapshot(snapshot, { acceptedInputMedia })` | compaction state; request recovery | — | — | Replace removed next_turn methods |
| `classifyContextLengthRefusal(error)` | a provider error | `{ promptTokens, limitTokens } \| null` | — | Patterns: Anthropic "prompt is too long: N tokens > M"; OpenAI-family code `context_length_exceeded` or "maximum context length is M tokens … N tokens"; Gemini "input token count (N) exceeds the maximum number of tokens allowed (M)"; an error with code `LLM_CONTEXT_WINDOW_EXCEEDED` |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| `appendToActiveTurn` | Yes | Yes | Low | — |
| Executor outcome | Yes | Yes | Low | Exhaustive switch in LlmPhase |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Decision |
| --- | --- | --- | --- |
| `autobyteus-ts/src/agent/loop` | boundary, resend | DS-001, 002, 005 | Extend |
| `autobyteus-ts/src/agent` (turn) | intake, per-input traces | DS-002, 006 | Extend |
| `autobyteus-ts/src/memory/compaction` | calibration, plan fallback, failure classes | DS-003, 004 | Extend |
| `autobyteus-ts/src/llm/errors` | size refusal classifier | DS-005 | Extend |
| server `agent-execution` | native append, recovery gate | DS-006 | Extend |

## Draft File Responsibility Mapping

See the final mapping; no file holds two owners.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Shared File | Owner | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Tool schema token estimate | `message-budget-strategy.ts` | memory/compaction | Used by planner, projection, summary fit | Yes | Yes | A second calibration |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Risk | Action |
| --- | --- | --- | --- | --- |
| `CompactionPlanningBudget` | Yes | Yes (pending op no longer copies it) | Low | — |
| `CompactionRecoveryBlock` | Yes | Yes (`position.kind` with one value removed → `heldTurnId`) | Low | — |
| `CompactionPlanBudgetAssessment` | Yes | `estimatedUntrackedOverheadTokens` → `requestOverheadTokens`, + `calibrationScale`, `planShape` | Low | Rename at its readers (validator, reporter) |

## Final File Responsibility Mapping

As in the mapping below.

## Applied Patterns (If Any)

- Bounded queue with explicit close (`TurnInputIntake`), inside the turn owner.
- State machine (existing compaction attempt states; `next_turn` branch removed).

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | File | Modify | runner | `size_refused`: count, one resend, size message on the second | Boundary logic | — |
| `autobyteus-ts/src/agent/loop/turn-failure-messages.ts` | File | Add | — | Size and cannot-fit texts; today's context-window text (`llm-phase.ts:36`) moves here | — | Inline texts |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` | File | Modify | LlmPhase | Boundary order; non-abortable take-to-append section with `finally` settle; observation estimates; size-refusal classification and restore with media | Compaction policy; the resend count | — (if it passes 500 lines, move the boundary steps to `agent/loop/llm-request-boundary.ts`, owned by LlmPhase) |
| `autobyteus-ts/src/agent/loop/llm-phase-compaction.ts` | File | Modify | LlmCallCompaction | Observation with estimates; boundary execution; after-final as today without recovery publish | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase-summary-port.ts` | File | Modify | summary port | Calibrated fit, output-limit room and transcript check (budget passed in) | Its own estimator | `estimateToolSchemaTokens` moves out |
| `autobyteus-ts/src/agent/llm-request-assembler.ts` | File | Modify | assembler | Two steps; inputs with own trace ids; accepted inputs appended and persisted before the recovery snapshot; on a failed call each accepted input loses its media unless the restore keeps it (REQ-013) | Compaction gating flags | `isTurnContinuation` removed |
| `autobyteus-ts/src/agent/agent-turn.ts` | File | Modify | AgentTurn | Intake; per-input trace ids; close on settle/interrupt | — | `inputRawTraces` singleton |
| `autobyteus-ts/src/agent/turn-input-intake.ts` | File | Add | AgentTurn | Offer/take/settleClaimed/close; `pending → claimed → taken \| refused`; `ActiveTurnAppendResult` | Processing | — |
| `autobyteus-ts/src/agent/pipelines/agent-input-pipeline.ts` | File | Modify | pipeline | `processInTurnInput`; trace ids in result | — | — |
| `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts` | File | Modify | processor | Trace ids per input | — | — |
| `autobyteus-ts/src/agent/runtime/agent-runtime.ts` | File | Modify | runtime | `appendToActiveTurn`; `stop()` closes the active turn's intake (`runtime_stopped`) | — | `revokeUnusedCompactionRetry`, no-turn revoke |
| `autobyteus-ts/src/agent/agent.ts` | File | Modify | Agent | Public `appendToActiveTurn` | — | `revokeUnusedCompactionRetry` |
| `autobyteus-ts/src/agent/runtime/agent-worker.ts` | File | Modify | worker | — | — | `bindCompactionRetryTurn` call, admission policy wiring, `revoke()` |
| `autobyteus-ts/src/agent/event-inbox/agent-event-scheduler.ts` | File | Modify | scheduler | — | — | `turnAdmissionPolicy` parameter |
| `autobyteus-ts/src/agent/compaction/compaction-retry-turn-admission-policy.ts` | File | Remove | — | — | — | Nothing: no next-turn block exists |
| `autobyteus-ts/src/agent/compaction/compaction-recovery-controller.ts` | File | Modify | controller | authorize/wait/retire/publish | — | `revokeUnused`, `revoke` |
| `autobyteus-ts/src/agent/streaming/events/compaction-recovery-data.ts` | File | Modify | — | Copy `heldTurnId` | — | `position` copy |
| `autobyteus-ts/src/memory/compaction/compaction-recovery.ts` | File | Modify | — | Block with `heldTurnId`; the held hint text constant | — | `CompactionRecoveryPosition` |
| `autobyteus-ts/src/memory/compaction/compaction-planning-budget.ts` | File | Modify | — | + two observation fields | — | — |
| `autobyteus-ts/src/memory/compaction/message-budget-strategy.ts` | File | Modify | estimate owner | Calibration; image estimate; projection; tool schema estimate | — | Untracked overhead |
| `autobyteus-ts/src/memory/compaction/working-context-message-window-planner.ts` | File | Modify | planner | No-recent fallback; `cannot_fit` | — | — |
| `autobyteus-ts/src/memory/compaction/working-context-message-unit.ts` | File | Modify | — | Assessment fields | — | — |
| `autobyteus-ts/src/memory/compaction/compaction-threshold-gate.ts` | File | Modify | gate | `failed_awaiting_growth` | — | — |
| `autobyteus-ts/src/memory/compaction/pending-compaction-executor.ts` | File | Modify | executor | Outcomes; latest budget; attempt logs | Policy | — |
| `autobyteus-ts/src/memory/compaction/compaction-summarizer.ts`, `conversation-summary-port.ts` | File | Modify | — | Pass the attempt's budget to every port method | — | — |
| `autobyteus-ts/src/memory/compaction/working-context-compaction-output-validator.ts` | File | Modify | validator | Acceptance rule per plan shape (`normal` ≤ target, `no_recent` ≤ input budget, `partial` < pre-compaction size) on the calibrated size; `post_compaction_input_budget_exceeded` | — | Untracked-overhead sum (`:106-113`) |
| `autobyteus-ts/src/memory/compaction/accepted-compaction-builder.ts` | File | Modify | builder | Finalized size from `projectRequestTokens` with the attempt's budget | — | Raw `estimateMessagesTokens` (`:31`) |
| `autobyteus-ts/src/memory/` recovery snapshot (`LlmRequestRecoverySnapshot` and `restoreLlmRequestRecoverySnapshot`, in their current files) | File | Modify | memory | Keep the accepted inputs' original messages; restore option `acceptedInputMedia: 'keep'` | — | — |
| `autobyteus-ts/src/memory/memory-manager-compaction-coordinator.ts` | File | Modify | coordinator | Latest budget; failure policy | — | next_turn machinery |
| `autobyteus-ts/src/memory/memory-manager.ts` | File | Modify | facade | New/removed delegations | — | — |
| `autobyteus-ts/src/llm/errors/context-length-refusal.ts` | File | Add | — | Classifier | — | — |
| `autobyteus-ts/docs/agent_memory_design.md` | File | Modify | — | §3 latest budget; §6 boundary compaction and intake order; §8 failure policy | — | "deferred while a tool continuation is active" |
| `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts` | File | Modify | backend | Append; result mapping | — | Unsupported refusal; `delivery` in results (`:223,233,251`) |
| `autobyteus-server-ts/src/agent-execution/backends/agent-run-backend.ts` | File | Modify | types | Capability without `revokeUnused` | — | — |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-input-contract.ts` | File | Modify | contract | — | — | `delivery` field (`:35`) |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run-termination.ts` | File | Modify | termination | Keeps the `blocked` branch for a held turn | — | `uncertainClaim`/`clearUncertain` options, `recoveryShutdownFenced`, `gateWithoutTurn`, `isFencedRecoveryWithoutTurn`, the uncertain-claim checks (`:156`, `:182`, `:211-214`) |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run-input-preface-dispatch.ts` | File | Modify | — | `canCarryPreface(message)` | — | `isRecoveryDispatch` |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-compaction-recovery.ts` | File | Modify | — | `canDispatch = !block` | — | `bindDispatch`, `revokeUndelivered`, `acknowledged`, `dispatched` |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts` | File | Modify | admission state | `heldTurnId`; root-shutdown cancel of an undelivered result in `applyDispatchResult` | — | `settleUndeterminedDispatchAfterTermination` (`:438-444`) |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | File | Modify | AgentRun | — | — | recovery-bound dispatch, uncertain dispatch, no-turn recovery interrupt |
| `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts` | File | Modify | contract | `heldTurnId` | — | `position` |
| `autobyteus-web` (demo `runtime.ts`, tests constructing blocks) | Files | Modify | — | New block shape | — | — |
| Other files on the spines (`agent-event-inbox.ts`, `llm-response-stream-collector.ts`, renderers) | Files | Keep | — | — | — | — |

## Folder Boundary Check

All changes stay in their existing folders; one new file per new concern.

## Derived Layering (If Useful)

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: `next_turn` recovery and its admission gates; `isTurnContinuation` gating; untracked-overhead accounting; the turn-level input trace singleton; the native "unsupported append" refusal.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `CompactionRecoveryPosition` `next_turn`, coordinator `canStartTurn`, `bindRetryTurn`, `revokeUnusedRetry`, `revokeRetry`; `MemoryManager` delegations | Dead: after-final failures no longer create a block (DS-004) | `failed_awaiting_growth` | — |
| `compaction-retry-turn-admission-policy.ts`, scheduler parameter, worker `bindCompactionRetryTurn` | Dead: every turn may start | — | — |
| Runtime/Agent `revokeUnusedCompactionRetry`, backend capability `revokeUnused`, controller `revokeUnused`/`revoke`, runtime no-turn revoke | Dead: only the next_turn dispatch used them | — | — |
| Server `bindDispatch`, `revokeUndelivered`, `claim.dispatched`, `uncertainInputDispatch` + `reconcileUncertainDispatch`, `ClaimedInputDispatch.recovery`, `interrupt`'s no-turn block branch | Dead: a start dispatch never happens while a block exists | `canDispatch = !block` | `agent-run.ts` also changed by 83 (RISK-003) |
| `canCarryPreface`'s `isRecoveryDispatch` parameter (`agent-run-input-preface-dispatch.ts:15`) | Always false once the recovery dispatch is gone | `canCarryPreface(message)` | An appended native input carries its platform notice as a turn-start input does |
| `isTurnContinuation` identity field | Replaced by the boundary rule | DS-002 | — |
| `estimatedUntrackedOverheadTokens` | Replaced by calibration | `requestOverheadTokens` + scale | — |
| `AgentTurn.inputRawTraces` / `recordInputRawTraceIds(ids)` | Replaced by per-input ids | pipeline result | Also fixes a context-file continuation linking the first input's traces (`llm-phase.ts:201`) |
| `PendingCompactionRequest.planningBudget` | Replaced by the latest budget | coordinator `latestBudget` | — |
| `agent-run-termination.ts`: `uncertainClaim`/`clearUncertain` options (`:28-29`), `recoveryShutdownFenced` (`:48`, `:97`, `:148`, `:171`), `gateWithoutTurn` (`:102`, `:106`), `isFencedRecoveryWithoutTurn` (`:189-194`) and its uses (`:156`, `:182`) | Each needs a block with no active turn (`next_turn`) or an uncertain recovery dispatch; neither exists | The `blocked` branch keeps fence + interrupt for a held turn | AR-007 |
| `AgentRunInputAdmissionState.settleUndeterminedDispatchAfterTermination` (`:438-444`) and its call (`agent-run-termination.ts:211-214`) | Only the uncertain recovery dispatch reached it | — | AR-007 |
| `AgentRunBackendInputDispatchResult.delivery` (`agent-run-input-contract.ts:35`) and its writers (`autobyteus-agent-run-backend.ts:223,233,251`) | Only reader is `agent-run.ts:408` (recovery branch, removed); Claude and Codex do not write it | `undeliveredRetryAsStart` alone | AR-007 |
| `AgentRunCompactionRecovery` `AdmissionClaim.acknowledged` / `dispatched` (`:9`, `:38`, `:49`, `:61`) | Read only by the `next_turn` branch of `canDispatch` | `canDispatch = !block` | AR-007 |
| Coordinator `retireTurn`'s conversion to `next_turn` (`:298-308`) | No next-turn block | Clears the block and drops the operation (Ownership Map) | AR-007 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep `position` with one kind | Fewer edits | Rejected | `heldTurnId` |
| Keep the frozen budget for the first attempt | Smaller change | Rejected | Latest budget always |
| Keep "unsupported" append for some native providers | Caution | Rejected | Converter tests per provider (QR-003) |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Boundary order | `prepareForRequest → execute compaction → [non-abortable: intake.take() → processInTurnInput → assembleRequest([trigger?, ...taken]) → finally settleClaimed] → send` | Take before compaction (the summary swallows new messages); resolve offers at arrival (lost on Stop) | DEC-003; no loss |
| Calibration | observed 697,395, tools 20,000, estimate 388,307 → scale 1.744; a 10,000-estimate unit costs 17,440 | Counting 309,088 of untracked overhead as unremovable | REQ-004 |
| Two messages in one tool call | A at t=1 s is dispatched and pending; B waits in the server queue until A is taken; B is offered then and taken at that boundary if not yet passed, else the next one | Holding both offers open in the runtime with the server unaware | One dispatch at a time is the server's existing rule |
| Size refusal | refusal → restore with the inputs' media kept → hard-cap compaction at the next boundary → resend with continuation input → 2nd refusal (runner count 2) → "The conversation is too long for this model (1,002,286 tokens > 1,000,000). Compacting it did not free enough room. Send a message to try again, or start a new run with a model that has a larger context window." | Showing "Error in Anthropic streaming: Error: 400 …" first | REQ-003 |

## Change / Refactor Sequence

1. Calibration and estimate owner (budget fields, strategy, planner fallback, `cannot_fit`), with the AC-004 test first (fails today).
2. Coordinator: latest budget, failure policy, `failed_awaiting_growth`; remove next_turn across ts, server, contracts, web fixtures; AC-006/AC-007 tests first.
3. Boundary in LlmPhase and the split assembler; remove `isTurnContinuation`; AC-001 test first.
4a. **Accepted inputs kept on a failed call (REQ-013, SR-006; replaces the wait for autobyteus-83).** In `assembleRequest`, append and persist each accepted input (turn input and taken in-turn inputs, each its own message with its own trace ids) **before** `captureRecoverySnapshot`; the snapshot records `acceptedInputs: { index, message }[]` (originals, with media). A failed call restores the snapshot and replaces each accepted input with its media-free copy; `acceptedInputMedia: 'keep'` (classified size refusal) leaves the originals. The media-free copy follows 83's `withoutAcceptedInputMedia` (83 commit `1d8ea66ca6`, `llm-request-assembler.ts`, a reference, not a merge): a plain append never merges messages, so each accepted input is a `single`-provenance message and loses all its media; earlier messages are untouched. AC-012 test first (fails today: the input leaves the context).
4. Size-refusal classifier and resend; AC-003 tests first. Builds on 4a.
5. Turn intake, per-input traces, `appendToActiveTurn`; native backend append; AC-008/AC-010 tests first. Builds on 4a: inputs taken in mid-turn are accepted inputs of their call. Media already removed by a failed call stays removed when a later compaction merges those messages.

No step waits for autobyteus-83 (paused by the user, 2026-12-10).
6. Docs (`agent_memory_design.md`), built-server checks (AC-002, AC-009).

## Key Tradeoffs

- **Resolve the offer at take (chosen) vs at arrival**: at take, a second message waits for the first to be taken (it may miss one boundary); at arrival, a Stop or error after arrival would lose messages the server already counted as delivered.
- **Hold only at hard cap**: an agent past the trigger keeps working on a failed proactive compaction; its context grows until the next attempt (10 % of the trigger later) or the hard cap.
- **No-recent fallback instead of shortening tool results**: enough for any context whose system prompt, tools and current tool step fit the input budget. It needs its own size bound in the validator (`no_recent` ≤ input budget, AR-003) but no change to retained content; shortening would break the validator's rule that retained content is unchanged (`changed-retained-context`), for a case not observed (SR-002).

## Risks

- RISK-001 (provider shapes): reduced; the shapes exist today in other positions; converter tests per provider; live Anthropic.
- RISK-002 (cost): bounded by QR-002; a mid-turn cached summary request may answer with a tool call (it continues the agent's work); the transcript fallback covers it, and attempt codes are now logged (UNK-001).
- RISK-003 (83): 83 is paused and may not be done. If it resumes, it rebases onto this ticket: the failed-call rule then already exists in `assembleRequest` (REQ-013), and 83 drops its own copy; `agent-run.ts` is edited by both.
- A long tool step delays every waiting message (DEC-002, accepted); a pending offer also holds its platform notice (preface) for that time (review note).
- A `no_recent` compaction can leave a context close to the input budget; the next boundary may compact again at the hard cap. Each such compaction removes the finished tool step, so it progresses; only contexts whose system prompt and tools nearly fill the budget reach it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 engineer turn_0020 (Anthropic): response 140 observes 700k → requested; tool step; boundary → executor (latest budget, scale) → plan protects the trailing tool group → cached summary fits (calibrated) → commit → take inputs → request with summary + stripped tool_use + tool_result | Pass | — |
| UC-001 OpenAI Responses / Gemini / Mistral / Chat-Completions: trailing tool group keeps its native context (no prefix-bound policy) | Pass | — |
| UC-002 large tool result: projection ≥ budget → `requestHardCapCompaction` → runs now | Pass | — |
| UC-003 designer turn_0036 shape | Pass (probe) | Fixed: first draft kept the untracked overhead with a smaller multiplier; replaced by scale + tool overhead |
| UC-004 proactive failure mid-turn: executor `failed_continue` → status `failed`, error output, turn continues; next attempt only at +10 % or hard cap | Pass | — |
| UC-004 after-final failure: no block; next turn (agent message) starts | Pass | Fixed: found the next_turn gate blocks agent messages; removed |
| UC-005 hard cap + transient summary failure: held; user message → server claimAdmission → authorize → runner retries with latest budget; the block clears; the server then appends the user's message to the same turn (taken at the next boundary, or refused at a final answer → next turn) | Pass | Fixed: today that message waited for the turn's end; with append it joins the held turn |
| UC-005 system + tools + current step ≥ input budget: `cannot_fit` → turn ends with the message; no hold | Pass | Fixed: a held hint here would be false |
| UC-006 refusal → resend once; second refusal → size message (runner count); its hard-cap request stays for the next turn | Pass | — |
| UC-007/008 agent and user message during `sleep 240` | Pass | — |
| UC-007 during a model stream: offer pending; taken at the next boundary (after the tool step), or refused at the final answer → next turn | Pass | — |
| UC-009 three messages | Pass | — |
| UC-010 server's active turn stale | Pass | — |
| UC-011 compaction due and two waiting messages | Pass | — |
| UC-012 Stop during boundary compaction: executor `stopped`; interrupt closes intake → refused → next turn | Pass | — |
| UC-012 Stop while the boundary processes taken offers (MP-001): non-abortable section finishes; `finally` settles each (trace recorded → taken); the interrupt then ends the turn; the server finishes them by the interrupted terminal | Pass | Fixed (AR-001): `claimed` state and settle rule |
| A processor throws after `take()` for the second of two offers: first (trace recorded) → taken; second (no trace) → refused → requeued → next turn | Pass | Fixed (AR-001) |
| UC-016 Terminate / Team stop / server stop with an offer pending during `sleep 280` (MP-002): fence cancels queued; interrupt → intake closed → refused → `applyDispatchResult` under `rootShutdownFenced` → cancelled; no new turn | Pass | Fixed (AR-002) |
| Runtime stopped with an offer pending: `AgentRuntime.stop()` closes the intake → refused | Pass | Fixed (AR-001) |
| AC-005 first context: normal plan's mandatory ≥ target → `no_recent` plan → summary → calibrated size ≤ input budget → accepted (validator rule per shape) → turn continues | Pass | Fixed (AR-003) |
| Hard cap with a history whose transcript exceeds the summarizer's input budget (IR-001 known risk): planner → `partial` (oldest units that fit) → cached skipped → transcript fits → accepted (smaller than before) → the next boundary compacts again if still ≥ input budget; a held retry plans from fresh numbers and gets a different, smaller plan | Pass | Fixed (SR-005): today the transcript fails `input_budget_exceeded`, and so does every retry |
| A generic provider error on a request carrying the turn input (with an image) and a taken in-turn message: restore → both inputs stay as text without media; the turn ends with the error; the server finishes the taken message by the failed terminal (AC-012) | Pass | New (SR-006, REQ-013): today the inputs leave the context |
| A turn input that alone exceeds the input budget (IR-001 known risk): compaction cannot shrink it; it is sent, the provider refuses, and Step 4 resends once and then shows the size message | Pass | Accepted: nothing can make that input fit; the REQ-003 message names what happened and what to do |
| After-final `hard_input_cap` failure (MP-003): answer stands; op cleared; episode `failed_awaiting_growth`; no block; the next turn's first boundary requests at once (hard cap) and applies the boundary rule | Pass | Fixed (AR-008) |
| Size refusal with an image in the user's input: restore keeps the image; compaction; resend carries the image; a second refusal also restores with the image kept, `LlmPhase` records its hard-cap request, and the runner (count 2) ends the turn with the size message; the next turn's first boundary compacts from the new observation | Pass | Fixed (AR-009; AR-010: no rule needs the count in `LlmPhase`) |
| Size refusal without numbers (OpenAI code only): observed = context window + 1 → hard cap → compaction → resend | Pass | Fixed (AR-009) |
| Held turn, then Terminate: `blocked` branch fences and interrupts; `retireTurn` clears the block | Pass | Checked (AR-007: the branch stays) |
| UC-012 Stop while held | Pass | `retireTurn` clears the block and drops the op (episode `ready`; the next boundary re-evaluates) |
| UC-013..016 | Pass | — |
| System notice (background task end) appended in-turn | Pass | Same pipeline as a turn start; `notifyAgentDataSystemTaskNotificationReceived` as today |
| Platform input preface on an appended input | Pass | Fixed: trace ids per input |
| Claude/Codex append unaffected (server code paths unchanged except recovery) | Pass | — |
| Overlap check settled; dependencies each used by a step; inventory covers the area | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `probes/plan-at-failure.ts` (shape for the AC-004 synthetic fixture; the designer's snapshot is private run data and is not committed); AC-001, AC-006, AC-007, AC-008 tests fail on the base commit.
- Do not message, resume or change the designer's or the engineer's runs (Task constraint).
- Built-server checks with the test vault (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`), `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` small enough to cross the trigger in a short tool loop.
