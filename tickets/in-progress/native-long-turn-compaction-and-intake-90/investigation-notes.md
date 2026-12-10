# Investigation Notes

## Investigation Meta

- Package identifier: `native-long-turn-compaction-and-intake-90`
- Request / ticket: Project Task `autobyteus-90` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), with the three PTM comments of 2026-12-10 (second compaction case; the same engineer again; the merged message-intake problem)
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery`
- Repository mode: `Git`
- Task worktree / branch: the root above, branch `codex/compaction-target-unattainable-recovery`
- Resolved base remote / branch / revision: `origin/personal` at `0d5ff8db689e60ccb7a866249f15f9736a5fa954` (fetched 2026-12-10)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from `origin/personal` (exit 0)
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; file and date): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md` (2026-12-10); the project's `AGENTS.md`; `autobyteus-ts/docs/agent_memory_design.md` §§ 3, 4, 6, 8
- Investigation status: Complete for requirements; architecture investigation continues in this file.

## Initial Request And Clarifications

- Original request (Task description): analyse the traces and logs of the UI/UX designer run whose compaction failed with `target_unattainable`; "continue" failed the same way; only Stop plus a new message recovered it. Find the cause, fix it so a failed compaction never leaves the agent stuck, with a reproduction test on the native runtime and a built-server check.
- Clarifications received (Task comments):
  1. A second case: the implementation engineer ran one 49-minute turn (154 tool calls) up to 992k of 1M context; "auto-compacts at 697,395" was never applied; Anthropic refused with "prompt is too long: 1002286 tokens > 1000000"; compaction ran only when the user sent a new message.
  2. The same engineer again 90 minutes later: requested during turn_0021, run at turn_0022.
  3. Scope merged by the user: "when the agent is running and then there's one message from another agent, the agent should take in this message, like the other runtimes: either stop and take in the other agent's message, or immediately take it in as an in-turn message". Done-when added: no loss or duplication, order kept, ordering of compaction and intake stated, a failing test first, built-server check during a long tool call and during a model stream; check whether the user's own messages behave the same.
- User-supplied facts and constraints (in this conversation, 2026-12-10): "the compaction has to be made as robust as possible, because when the compaction doesn't work it very much influences the user experience"; he described the three experiences: no compaction then the error; a failed compaction his message did not fix; Stop plus a new message worked. He pointed to the test vault (`~/.autobyteus-test/vault`, Claude API key) for real tests.
- Constraint: read only on both runs (they belong to autobyteus-83's ongoing work).
- Initial ambiguity: whether the other runtimes take in a message mid-turn (the user's view): verified below.

## Product And Domain Understanding

- Product area: the native AutoByteus agent runtime (`autobyteus-ts`): its turn loop, its working-context compaction, and the server's input admission for native runs (`autobyteus-server-ts/src/agent-execution`).
- Affected actors: the user; every native-runtime agent (standalone, Team member, Org unit); agents that message a native agent.
- Terms: **turn** (one external input and the model requests and tool steps it causes, ending with a final answer); **model request boundary** (the point after a tool step, before the turn's next model request); **compaction** (the native runtime replaces older working context with a summary made by the agent's own model); **trigger** (80 % of the input budget, here 697,395); **planning budget** (the target the compaction plan must reach, frozen at the request).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-10 | Runtime | `/home/autobyteus/data/logs/server.log` 931515-931535, 932100-932300 (`grep -a`; the file contains binary bytes) | Case 1 timeline | compaction_requested turn_0035 (execution null); compaction_failed at turn_0036 `[target_unattainable]`; agent_error_output_generation; agent_compaction_blocked; agent_compaction_resumed ×2; the same failure (same operation id `compaction_operation_mxhem2o6_1`); "requesting runtime interrupt"; turn interrupted; a second interrupt; "Removing agent …"; the agent restored; the next input (content length 9 = " continue") ran normally | — |
| 2026-12-10 | Data | designer `raw_traces_active.jsonl` (884 rows), `raw_traces_manifest.json` | Case 1 turns | turn_0035 started 10:17:43 (user); turn_0036 10:30:57 (the Solution Designer's message); turn_0036 interrupted 10:33:17 (user_interrupt); turn_0037 10:33:24 " continue". The first "continue" (sent before Stop) has no raw trace | — |
| 2026-12-10 | Data | `production.db` (read-only) `token_usage_run_records` for the designer | Prompt sizes | latest prompt 600,521 → 613,444; threshold 697,395. The per-call ledger has no rows for this run | — |
| 2026-12-10 | Code | `autobyteus-ts/src/agent/token-budget.ts`, `memory/compaction/compaction-planning-budget.ts` | The budget numbers | input budget 871,744 = 1,000,000 − 128,000 output − 256 margin; trigger floor(0.8 × B) = 697,395; target = min(floor(0.35 × B) = 305,110, T − ceil(0.1 T) = 627,655) = 305,110; reserve 8,192 | — |
| 2026-12-10 | Code | `memory/compaction/working-context-message-window-planner.ts`, `message-budget-strategy.ts` | Why "unattainable" | mandatory = system + protected suffix + **(observed − estimated)** + reserve; ≥ target → `target_unattainable`. The estimate is chars/4 + 12 per message; images count as their URL string; prefix-bound reasoning in message metadata is not counted | — |
| 2026-12-10 | Code | `memory/memory-manager-compaction-coordinator.ts`, `memory/compaction/pending-compaction-executor.ts`, `agent/compaction/compaction-recovery-controller.ts`, `agent/runtime/agent-runtime.ts` | Why "continue" repeated it | a failure keeps the same pending operation with its frozen planning budget (`awaiting_user_retry`); a later user message (`SenderType.USER`) grants one permit; the retry re-plans the same frozen budget on the same context → the same error. The recovery is live only ("No recovery permission is reconstructed from saved history") | — |
| 2026-12-10 | Code | `agent/llm-request-assembler.ts` l.57-67; `agent/loop/llm-phase-compaction.ts` `executeAfterFinalResponse`; doc `agent_memory_design.md` § 6 "Compaction is deferred while a tool continuation is active" | Case 2 | compaction runs only on a turn's first model request (`isTurnContinuation` → no executor) or after a final answer; never between the model requests of a tool loop | — |
| 2026-12-10 | Runtime | server.log 941888-941895, 943984-944100, 946826-946838, 948868-948955 | Case 2 timeline | requested in turn_0020 / turn_0021 (execution null); started and **completed** at turn_0021 / turn_0022 (304 / 316 blocks), invocation ids `…_3` both times | — |
| 2026-12-10 | Code | `memory/compaction/compaction-summarizer.ts` (2 cached + 3 transcript attempts), `agent/loop/llm-phase-summary-port.ts` `fitsInputBudget` | Why `_3` | the cached summary request is chosen when its chars/4 estimate fits the input budget; attempt 3 is the first transcript attempt, so both cached attempts failed in both runs. Inference (failure codes are not logged): the cached request (whole ~994k conversation + instruction) exceeded the provider limit while the estimate said it fit | Architecture: confirm with a log or probe |
| 2026-12-10 | Code | `autobyteus-ts/src/llm/api/anthropic-llm.ts:429`; `agent/loop/llm-phase.ts:35-36,238` | The error card text | an Anthropic 400 "prompt is too long" is rethrown as a generic `Error in Anthropic streaming: …`; only the finish reason `model_context_window_exceeded` maps to the typed `LLM_CONTEXT_WINDOW_EXCEEDED` | — |
| 2026-12-10 | Code | `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts` `claimNext`; `input/agent-run-input-contract.ts`; backends `codex`, `claude`, `autobyteus`, `antigravity`, `acp` | Message intake | one FIFO admission queue for every input of a run (user and other agents, `member_input:` dedupe keys). While a turn is active an input is dispatched only when the backend declares `activeTurnAppend: "supported"`: Codex (`turn/steer`) and Claude (Agent SDK streaming input) do; AutoByteus, Antigravity and ACP do not. The native backend refuses `append_to_active_turn` ("AutoByteus does not support active-turn input append") | — |
| 2026-12-10 | Code | `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | Where a native turn could take in input | one `while (true)` loop per turn: LLM phase → tool step → continuation; the only same-turn insertion today is the output-limit recovery note | — |
| 2026-12-10 | Code | `autobyteus-web/localization/messages/en/agentInput.generated.ts` (`compaction_retry`), `services/agentStreaming/agentStreamMessageProjector.ts`, `utils/compactionActivityPresentation.ts` | What the user saw | the input box says "Compaction failed — send a message to retry"; the compaction card / activity shows the failed phase with the error message | — |
| 2026-12-10 | Code / Doc | worktree of autobyteus-83 (`codex/turn-failure-error-and-continue`, not merged): `requirements-doc.md` UC-003, REQ-006, DEC-019; diff of `autobyteus-ts/src/agent/llm-request-assembler.ts` | Overlap | 83 shows one failure card for any failed turn (UC-003) with the runtime's message; its native change keeps the accepted input in `prepareRequest` before the recovery snapshot. 90 changes compaction gating in the same method | Merge-order risk (RISK-003) |
| 2026-12-10 | Doc | `tickets/done/compaction-card-placement-60/follow-ups.md` (source of autobyteus-76) | Overlap with autobyteus-76 | FU-001..FU-006: the card's look, a dead web field, history after reload, Activity panel overflow, phone Files screen, run_history docs. No overlap with the native engine | — |
| 2026-12-10 | Contract | Claude API skill (`claude-api`, model notes for Sonnet 5.x) | Provider facts | Sonnet 5.5 thinking is on (adaptive), display omitted by default (empty thinking text, billed in full); thinking blocks are bound to their conversation prefix; images up to 4,784 tokens each | — |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A native agent works in one long turn (tool loop) past the trigger | Each model response's prompt tokens are observed; above the trigger a compaction is requested; it waits for the next turn's first request | The turn keeps growing to the provider limit; Anthropic refuses ("prompt is too long"); the turn ends; the next message runs the compaction | Case 2 logs; assembler code | Reproduced by reading logs + code; high |
| UC-002 | System | A native agent's next turn starts with a requested compaction (or after a final answer) | Pre-dispatch compaction plans, summarizes, commits | Works when the plan is attainable (engineer: 304/316 blocks compacted) | Case 2 logs | High |
| UC-003 | System | Planning a compaction whose estimate undercounts | `target_unattainable` before any model call | Turn held; "Compaction failed — send a message to retry" | Case 1; planner probe | Measured |
| UC-004 | User | User sends a message to a held compaction | Permit → same operation, same frozen budget → same failure → held again | Stuck until Stop; Stop removed the runtime; the restore dropped the live operation; the next message ran with no compaction | Case 1 logs; coordinator code | High |
| UC-005 | System / Agent | Another agent's (or the user's) message arrives during a running native turn | Queued in the server admission; dispatched when the turn ends | Waited 1,189 s and 121 s in the engineer's run | PTM comment 3; `claimNext` | High (code); timings from the PTM, not re-measured |
| UC-006 | System | Anthropic refuses a request on size | Generic error; turn ends | The user sees "Error in Anthropic streaming: Error: 400 … prompt is too long" | Screenshot 2 (Task); anthropic-llm.ts:429 | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `autobyteus-ts/src/agent/llm-request-assembler.ts` | Runs pending compaction only when `!isTurnContinuation` | Mid-turn compaction must run at the model-request boundary of a tool loop | Remove the gate, or a runner-owned boundary step; keep the prefix binding and the recovery checkpoint order |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | The turn loop | The boundary where waiting input and compaction are applied | Owner of the in-turn intake queue; how a pending input is drained (and when the gate closes at a final answer) |
| `memory/compaction/message-budget-strategy.ts` | chars/4 per message; `untracked = observed − estimate` | Planning must not treat removable message content as fixed overhead | Calibrate unit costs to the observed prompt, keep only tool schemas (estimated) as fixed overhead; count images and prefix-bound reasoning |
| `memory/compaction/working-context-message-window-planner.ts` | Protects the trailing tool-protocol group; fails closed | A fallback plan (keep fewer recent units) before failing | Ladder: normal → no recent retention → fail with a precise reason |
| `memory/memory-manager-compaction-coordinator.ts` | One pending operation with a frozen budget; failure → `awaiting_user_retry` | A retry re-plans from current numbers; a proactive failure does not hold a turn that still fits | Refresh the planning budget on retry; split proactive vs hard-cap failure handling; bound automatic attempts |
| `agent/loop/llm-phase-summary-port.ts` `fitsInputBudget` | chars/4 estimate decides the cached summary mode | Same estimator fix | Use the calibrated estimate |
| `llm/api/anthropic-llm.ts` | Generic rethrow of provider errors | A size refusal must be recognizable | Typed classification of provider "prompt is too long" / context-length errors |
| `autobyteus-server-ts/.../autobyteus-agent-run-backend.ts` | `activeTurnAppend: "unsupported"`; refuses append | Native must accept an append into the active turn | `supported`, forward to a new autobyteus-ts agent method; `undeliveredRetryAsStart` when the turn has passed its last intake point |
| `agent_memory_design.md` § 4 | Documents the retry rules this ticket changes | Docs sync | Delivery updates § 4 and § 6 |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Working-context snapshot (`working_context_snapshot.json`) and raw traces: unchanged shape; a mid-turn compaction writes the same records a turn-start compaction writes.
- Compaction status frames (`COMPACTION_STATUS`, `COMPACTION_BLOCKED/RESUMED`): existing; a mid-turn compaction reports with `execution_turn_id` = the running turn.
- Existing readers: web conversation (compaction card placement, autobyteus-60/681: a compaction card mid-turn already exists for Claude), run history projection.

### Structural Surfaces

- autobyteus-ts agent API (`Agent` / `AgentRuntime`): a new "append input to the active turn" entry.
- Server backend capability flag and dispatch for AutoByteus.
- Turn loop and compaction coordinator.

### Potential Structural Impacts To Investigate

- API or external-contract change: the native agent gains an in-turn input method; server capability flips to `supported` for AutoByteus.
- Persistence schema or invariant change: none expected (same snapshot and raw-trace records).
- Concurrency or lifecycle change: yes: input arriving concurrently with the turn runner; the intake gate at a final answer; interrupt during compaction mid-turn.
- Confirmed absent: data migration.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| `node <vite-node> probes/plan-at-failure.ts <designer snapshot> turn_0035` (from `autobyteus-ts/`) | The real planner on the designer's context as it was at the failure (messages of turns ≤ turn_0035, read from the current snapshot by provenance) | estimate 334,392; system 4,998; 34 images; target 305,110; reserve 8,192. For every observed prompt ≥ 697,395 the plan fails: overhead ≥ 363,003, mandatory ≥ 376,193. It could pass only below 626,312, which is below the trigger: compaction could never succeed for this run | Reproduced (real code, real context) | REQ-004 | `probes/plan-at-failure.ts` |
| `node <vite-node> probes/estimate.ts <designer snapshot>` | Estimate vs provider count on the current context | estimate 362,328 vs provider 600,521 (DB, same time ±3 min): the estimator sees 60 %. Metadata 669k chars (native turns: tool_use inputs duplicating tool payloads, 6 thinking blocks with empty text and signatures) | Measured | REQ-004 | `probes/estimate.ts` |
| Image size formula over the 34 images (long edge ≤ 2576, w·h/750, ≤ 4,784) | What the images cost | ≈ 60,481 tokens; the estimator counts ≈ 30 per image (their path) | Measured (formula from the Claude API reference; not count_tokens) | REQ-004 | this file |
| `env -u ANTHROPIC_API_KEY AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node> probes/thinking-probe.ts` | Live `claude-sonnet-5-5`, adaptive thinking, effort high | A: thinking + tool_use. B control: OK, 895 input tokens. **C summary + tool_use without its thinking + tool_result: OK.** **D summary + tool_use with its original thinking: 400 "Invalid signature … bound to a different conversation".** **E tool_result + appended text in one user message: OK. F tool_result then a separate user message: OK.** G strip thinking only: OK, 500 input tokens: one thinking block with empty text costs ~395 input tokens | Reproduced against the real provider | REQ-001 (mid-turn compaction is valid in the stripped shape the builder already produces), REQ-007 (in-turn append is valid), REQ-004 (thinking is billed input the estimator cannot see) | `probes/thinking-probe.ts` |

- Temporary diagnostics: None (probes are standalone scripts outside the source; no source edits).
- Reproduction for implementation to start from: `probes/plan-at-failure.ts` (planner on a recorded shape). The failing tests to write are listed in the requirements' Verification Intent; the designer's snapshot is private run data and must not be committed as a fixture: a synthetic context with the same shape (images, JSON-heavy tool payloads, an observed prompt ≈ 2× the estimate) reproduces it.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| User (Task, comments, this conversation) | Compaction as robust as possible; never stuck; no "prompt is too long" as the first sign; messages taken in mid-turn like the other runtimes | Direct | REQ-001..REQ-011 | None |
| PTM | Hypothesis: one cause for late compaction and waiting messages | Verified: both wait for the turn boundary (assembler gate; `activeTurnAppend: "unsupported"`) | One design for both | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Anthropic Messages API, `claude-sonnet-5-5` | live 2026-12-10 | Kept thinking after a changed prefix → 400; stripped → OK; extra user text after tool results → OK; empty-text thinking billed as input | thinking-probe | Other native providers (OpenAI Responses reasoning items, Gemini thought signatures, DeepSeek) not probed: RISK-001 |
| Codex app-server `turn/steer` | server code | Appends into the active turn | `codex-thread-input-submission.ts` | — |
| Claude Agent SDK streaming input | server code | `activeTurnAppend: "supported"` | `claude-agent-run-backend.ts` | — |

## Persisted Data And State Facts

- Affected stored subject: the working-context snapshot and raw traces (same shapes); the live compaction recovery state (not persisted, by design).
- Required semantics to preserve: an accepted compaction is never rolled back; raw traces stay durable; tool protocol stays valid.
- Acceptable loss: none new.
- Remaining evidence gap: None for requirements.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. No new screen; existing cards and hints carry the outcome.

## Product Design Findings

- N/A.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/plan-at-failure.ts` | Solution Designer | Reproduce `target_unattainable` with the real planner | Case 1 | REQ-004, AC-004 | Current | Evidence, not behavior-defining |
| `probes/estimate.ts` | Solution Designer | Estimate vs provider count | Case 1 | REQ-004 | Current | Evidence |
| `probes/thinking-probe.ts` | Solution Designer | Live Anthropic premises (mid-turn compaction shape, in-turn append, thinking billing) | Cases 1, 2, intake | REQ-001, REQ-004, REQ-007 | Current | Evidence |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RISK-001 | Risk | Other native providers' rules for a kept tool call whose reasoning was stripped, and for user text after tool results, are not probed | Mid-turn compaction and in-turn append run on every native provider | Architecture: read each provider converter; deterministic converter tests; live check where the vault has a key | Open |
| RISK-002 | Risk | Each compaction calls the model (cost); retries at every boundary could multiply cost | Robustness must not become a cost storm | Bounded attempts (REQ-006, QR-002) | Open |
| RISK-003 | Risk | autobyteus-83 (not merged) changes `llm-request-assembler.ts` `prepareRequest`, the method this ticket changes | Merge conflict; both define what a failed call keeps | Inform 83's Solution Designer; whichever merges second rebases; in-turn appended inputs follow 83's REQ-006 (kept on a failed call) | Open |
| UNK-001 | Unknown | Why both cached summary attempts failed in the engineer's runs | Cost and latency of every compaction | Architecture: log attempt failure codes; the estimator fix addresses the likely cause | Open |
| UNK-002 | Unknown | Where the designer's first "continue" went (no raw trace) | No message loss | Read: it was the retry permit and stayed queued; the runtime was removed by the second Stop. Not reproduced | Recorded; covered by REQ-008 for the new path |

## Architecture Investigation Findings

Recorded 2026-12-10 during design (SR-002).

- **Calibrated planner (probe `probes/calibrated-plan.ts`, test-vault key, Anthropic `count_tokens`).** Rule: scale = max(1, (observed − tool-schema tokens) / estimate of the request's messages); each image estimated at 1,600 tokens; unit cost = ceil(scale × estimate); mandatory = system + protected suffix + tool schemas + reserve (no untracked overhead). On the designer's snapshot up to turn_0035 (estimate 388,307 with images, 34 images):

  | Tool schemas | Observed | Scale | Planned | Anthropic count of the compacted request (incl. tool schemas) |
  | --- | --- | --- | --- | --- |
  | 0 | 697,395 | 1.796 | 305,102 | 249,744 |
  | 0 | 750,000 | 1.931 | 302,366 | 233,643 |
  | 0 | 800,000 | 2.060 | 304,351 | 219,568 |
  | 20,000 | 697,395 | 1.744 | 302,608 | 260,324 |
  | 20,000 | 750,000 | 1.880 | 303,459 | 243,729 |
  | 20,000 | 800,000 | 2.009 | 305,061 | 231,565 |

  Every plan succeeds and every real prompt is under the 305,110 target (summary stood in by 8,192 tokens; reasoning stripped as the builder does). Today's planner fails for every observed prompt ≥ the trigger.
- **Mid-turn shapes on non-Anthropic providers (RISK-001).** Only Anthropic has a prefix-bound native-history policy (`anthropic-native-history-policy.ts`); OpenAI Responses keeps reasoning and function-call items in `nativeToolCallContext.responseOutputItems` and Gemini replays `functionCallPart`; compaction does not change either. Both mid-turn shapes already occur today: a retained tool group after a summary (turn-start compaction with a trailing tool group), and a user message after tool results (`llm-request-assembler.ts:73-80`, context-file continuation). Residual: no live check where the vault has no key.
- **Recovery position census.** `next_turn` is read only by the coordinator and the server's `canDispatch`. `position` is read at `compaction-recovery.ts:20`, coordinator l.259/268/303/314, `compaction-recovery-controller.ts:17`, `streaming/events/compaction-recovery-data.ts:9`, `agent-run-input-admission-state.ts:373`, `agent-run-compaction-recovery.ts:60`. The web reads only `recoverableBlock.state` (`AgentUserInputTextArea.vue:4`).
- **Server dispatch.** One dispatch at a time (`activeInputDispatch`); `append_to_active_turn` only for `activeTurnAppend: "supported"` (`agent-run-input-admission-state.ts:162-197`); an append refused with `undeliveredRetryAsStart` is requeued with `notInto` and then starts the next turn (Claude and Codex already use it). `AgentRunCompactionRecovery.canDispatch` allows a start dispatch during a block only for `next_turn` with a permit; with `next_turn` gone it is `!block`, and `bindDispatch`, `revokeUndelivered`, the uncertain recovery dispatch (`agent-run.ts:408-460`) and `canCarryPreface`'s recovery flag become dead.
- **Per-turn input trace ids.** `AgentTurn.recordInputRawTraceIds` keeps one set per turn (`agent-turn.ts:83-95`), so several inputs in one turn need per-input ids (`memory-ingest-input-processor.ts:96-102`, `llm-phase.ts:201`).
- **autobyteus-83 overlap.** 83 appends and persists the accepted input before the recovery snapshot and keeps it on a failed call without its media (83 REQ-006, DEC-019). 90's in-turn inputs and size-refusal resend need that rule, so the intake step is built after 83 merges.
- **File sizes.** `memory-manager.ts` 560 and `agent-run.ts` 551 lines (both over 500 before this ticket; this ticket removes code from both; FU-001).

## Requirement Implications

- Case 1's cause is an estimate that sees about half of what the provider counts, combined with a rule that counts the whole difference as unremovable. It is deterministic: no retry with the same budget can succeed.
- Case 2's cause is a deliberate gate: compaction never runs inside a tool loop. The live probe shows Anthropic accepts the compaction shape the builder already produces mid-turn.
- Intake: the native runtime is the odd one out; Claude and Codex append. Anthropic accepts the appended shape.
- A size refusal is not recognized as one, so neither the runtime nor the card can act on it.

## Notes For Architecture Design

- Approved use cases: see requirements UC-001..UC-012.
- Verify per native provider (RISK-001); keep the request prefix binding and the recovery checkpoint order (`agent_memory_design.md` § 6, § 8).
