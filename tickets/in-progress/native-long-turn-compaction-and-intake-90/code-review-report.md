# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/native-long-turn-compaction-and-intake-90/requirements-doc.md` (UC-001..UC-016, REQ-001..REQ-013, AC-001..AC-012)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (the parts the design and handoff cite)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (DS-001..DS-006, AR-001..AR-012, Change Inventory, Dependency Rules)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`, `evidence/` (IMP-08, IMP-09b, IMP-13, IMP-18..IMP-21 logs)
- Relevant Solution Revision IDs: `SR-002`, `SR-004`..`SR-007`
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003` (Pass), `ARCH-REV-004` (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): `N/A`
- Trigger: implementation engineer's IR-001 handoff (code `12f8bcf506`..`651551827b`, handoff `e09c10f595`); reviewed at HEAD `2fa773aff6` (later commits are docs only)
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Coverage Investigation Reviewed (failure-origin entry point): `N/A`
- Execution Coverage Report Reviewed (failure-origin entry point): `N/A`
- API/E2E Revision Record Reviewed (failure-origin entry point): `N/A`
- Relevant API/E2E Revision IDs: `N/A`
- Delivery Revision Record Reviewed (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- Failing Case IDs (with their acceptance-criteria IDs): `N/A`
- Exact Failing Commands / Execution Mode: `N/A`
- Failure Evidence Paths: `N/A`

## Routing Classification Review

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Selected route (`Implementation Review`/`API/E2E Failure-Origin Review`): `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. About 45 source files change across `autobyteus-ts` (agent loop, memory/compaction), `autobyteus-server-ts` (backend, admission, recovery) and the presentation contracts. The changes cover the request boundary, intake concurrency and the recovery contract. No correction.

## Review Scope

- Changed implementation and behavior reviewed: every source commit `3c3c1dc497..651551827b` (Steps 1-5, SR-005, Step 4a), the handoff's deviations 1-7, the docs commit `5b95529d66`, and the durable tests the ticket changed.
- Files / areas reviewed:
  - `autobyteus-ts/src/agent/**`: loop, LLM phase, compaction step, request assembler, turn intake, turn, runtime, agent, input pipeline, memory ingest processor, event inbox/scheduler.
  - `autobyteus-ts/src/memory/**`: budget strategy, planner, validator, threshold gate, coordinator, executor, summarizer and port, accepted-input media, request recovery, memory manager.
  - `autobyteus-ts/src/llm/errors/context-length-refusal.ts`.
  - `autobyteus-server-ts/src/agent-execution/**`: autobyteus backend, backend contract, admission state, compaction recovery, preface dispatch, termination, agent run.
  - `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts` and its dependents.
  - `autobyteus-ts/docs/agent_memory_design.md` and the server docs.
- Explicit exclusions:
  - The live runs AC-002 and AC-009 and the server E2E suite. They belong to API/E2E and were not run at implementation.
  - The branch not being updated with `personal`. Delivery integrates it.

## Use Cases And Behavior Basis

- Approved requirements basis understood: `Yes`. Native turns compact at every request boundary, from the latest calibrated observation. A failed compaction holds a turn only when its next request cannot fit. A provider size refusal is compacted and resent once. Messages sent to a running native turn are taken in at the next boundary. Accepted inputs survive a failed request.
- Design spec's use cases and production paths verified against the implementation: `Yes`. Each DS-001..DS-006 spine was traced in code; see the table.
- Design review report and round confirmed: `ARCH-REV-004` Pass (SR-005, SR-006 on top of the ARCH-REV-003 pass).
- Behavior-basis status: `Confirmed`. CR-004 is one implementation deviation from REQ-003 on a supported edge path. The approved basis itself is clear.
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status (`Confirmed`/`Contradicted`/`Unclear`/`Newly Discovered`) | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Response N observation → `evaluateAfterResponse` request → runner tool step → next `LlmPhase.run` → `runRequestBoundary` → `call.compaction.executeBeforeRequest` (`llm-phase.ts`), before take/assemble. Golden test "a compaction requested mid-turn runs before the next request of the same turn (AC-001)" | — |
| UC-002 | Confirmed | `LlmCallCompaction.projectNextRequest`: a projection ≥ `inputBudget` → `requestHardCapCompaction`, executed at once. The threshold gate checks the hard cap before `failed_awaiting_growth` (`compaction-threshold-gate.ts`) | — (CR-002 concerns where the projection formula lives, not the outcome) |
| UC-003 | Confirmed | `latestBudget` re-plans; `calibrationScale` = max(1,(observed−overhead)/estimate), images at 1,600; planner `normal`/`no_recent`/`partial`/`cannot_fit` (`working-context-message-window-planner.ts`); validator bounds per shape | — |
| UC-004 | Confirmed | `settleFailedAttempt`: a projection that still fits → `failed_continue`, op cleared, episode `failed_awaiting_growth`; growth gate at 10% of T | — |
| UC-005 | Confirmed | A hard cap that cannot be sent → `awaiting_user_retry` block with `heldTurnId`; the user message goes through `claimAdmission`, which re-plans from the latest budget; `cannot_fit` ends the turn with `compactionCannotFitMessage` | — |
| UC-006 | Confirmed, with CR-004 | `classifyContextLengthRefusal` → restore with `'keep'` → `requestAfterSizeRefusal` → `size_refused` → runner `consecutiveSizeRefusals`. With compaction the path matches the design; without a token budget or compaction it resends anyway (CR-004) | REQ-003 "When that is not possible … the turn ends" vs `llm-phase-compaction.ts:253` + `agent-turn-runner.ts:79-84` |
| UC-007, UC-008 | Confirmed | Server `append_to_active_turn` → backend `appendToActiveTurn` → `Agent.appendToActiveTurn` → `TurnInputIntake` pending → boundary `takeInputsAndAssemble` (non-abortable, `finally settleClaimed`) → forwarded. History projection replays the user traces in trace order, so the taken message shows inside its turn (`raw-trace-to-historical-replay-events.ts`) | — |
| UC-009 | Confirmed | One dispatch at a time (`activeInputDispatch`); a second offer waits and is taken at that boundary or the next | — |
| UC-010 | Confirmed | Turn settle closes the intake → `turn_ended` refusal → `AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT` + `undeliveredRetryAsStart` → `notInto` requeue → start after the terminal | — |
| UC-011 | Confirmed | Boundary order: compaction step, then take+process+append+assemble in one uncut section | — |
| UC-012 | Confirmed | Stop: the compaction step's `onAbort` → `abandonCompactionAttempt`, op stays pending; interrupt closes the intake → pending offers refused → requeue; `stop()` closes with `runtime_stopped` | — |
| UC-013 | Confirmed | Idle `start_turn` → inbox → turn unchanged | — |
| UC-014 | Confirmed | Turn start is a boundary like the others; after-final keeps `executeAfterFinalResponse` (projected `null`) | — |
| UC-015 | Confirmed | Claude/Codex append paths are unchanged (IMP-18) | — |
| UC-016 | Confirmed | Restore unchanged; live compaction state is not restored | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind (`User`/`System`/`Operational`/`Contract`) | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape (`Normal`/`Explicit Edge`) | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity (`Supported Normal Scenario`/`Supported Explicit Edge Scenario`/`Technically Possible but Unsupported/Contrived`/`Unclear`) | Review Use (`Use`/`Investigate`/`Reject`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001..UC-006 | User | User of a native agent | A long tool loop on a model whose context it outgrows | Native run in the app | Normal | DS-001/002/003/004/005 as traced above | Compaction at the boundary; held only when needed; refusal → compact + resend once | Requirements Task screenshots; design walk | Supported Normal Scenario | Use |
| S-02 | UC-006, REQ-003 | User | User of a native agent on a model with no context-window metadata (OpenAI-compatible endpoint without advertised limits, LM Studio without `max_context_length`, Ollama whose details fetch failed) | Same long conversation | Native run with such a model | Explicit Edge | `resolveLlmRequestCapacity` returns `null` (`token-budget.ts:43-80`) → no token budget → provider size refusal → `requestAfterSizeRefusal` returns early (`llm-phase-compaction.ts:253`) → runner resends (`agent-turn-runner.ts:83`) | REQ-003: compaction not possible → the turn ends with the size message | `openai-compatible-endpoint-model-metadata.ts:67,130` (`value: null` fallback), `lmstudio-provider.ts:119`, `ollama-provider.ts:180-197`; refusal classified by code/text (`context-length-refusal.ts`) | Supported Explicit Edge Scenario | Use |
| S-03 | UC-007..UC-012 | User / System | User or another agent | Send a message while a native turn runs a tool loop | Server `append_to_active_turn` | Normal | DS-006 as traced | Taken at the next boundary or started as the next turn, never lost or duplicated | Design DS-006; server integration (IMP-19) | Supported Normal Scenario | Use |
| S-04 | Contract: shared presentation contract `AgentInputState.recoverableBlock` | Contract | Contract packages that embed the block | The recovery block shape changes `position` → `heldTurnId` | `RootExecutionViewDtoSchema` in `autobyteus-collaboration-stream-contracts` | Normal | The collaboration contract parses root snapshots that carry the block | Every package's own suite passes with the new shape (TESTING.md: `pnpm -C <package> test`) | My run: collaboration-stream-contracts 36/38 at HEAD, 3/3 for that file at base | Supported Normal Scenario | Use |
| S-05 | Contract: design's one-owner estimate (design-spec `:277`, `:349`) and Principle 17 | Contract | — | One request-size projection owner; no dead code in touched files | — | Normal | — | — | design-spec rows cited | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition (`Promote`/`Hold for Evidence`/`Reject`) | Scope, if promoted (`This ticket`/`Follow-up`/`Requirement Gap`) | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Collaboration contract test still builds the old `position` block | S-04 | The contract change in `agent-input-state-dto.ts` | `RootExecutionViewDtoSchema.parse` rejects `position` → 2 of 38 fail; `pnpm -C autobyteus-collaboration-stream-contracts test` is red | `tests/compaction-input-state.test.mjs:5,17,19`; my runs at HEAD and base | Promote | This ticket (the change broke it) | CR-001: rewrite to `heldTurnId`, drop the `next_turn` case |
| C-02 | `projectWithLatestCalibration` restates the projection formula; the design's owner `projectRequestTokens` is used only by a test | S-05 | — | Two copies of "overhead + ceil(scale × estimate)" that must change together (scale rule, image cost, rounding) | `llm-phase-compaction.ts:267-270`; `message-budget-strategy.ts:65-76`; only caller of `projectRequestTokens`: `working-context-message-window-planner.test.ts:19,293` | Promote | This ticket | CR-002: one owner function in `message-budget-strategy.ts` |
| C-03 | Dead members in touched files | S-05 (Principle 17) | — | Nothing in the product reaches them | `memory-manager-compaction-coordinator.ts:197` `requirePending` (no caller at all); `memory-manager.ts:176` `getPendingCompactionRequest` (1 test), `:255` `ingestToolIntent`, `:316` `ingestToolResult` (tests only) | Promote | This ticket (touched files) | CR-003: remove; tests call the plural/owner methods |
| C-04 | A size refusal is resent although no compaction was requested | S-02, REQ-003 | Provider refuses a request as too long on a model with no token budget | `requestAfterSizeRefusal` returns before requesting anything → `size_refused` → runner resends the identical request → second refusal → size message. One extra full-size request that cannot succeed, against REQ-003's "not possible → ends" | `llm-phase-compaction.ts:253`; `agent-turn-runner.ts:79-84`; test `output-limit-recovery-flow.test.ts:350-363` pins `captures` = 2 with compaction off; handoff deviation 5 gives no reason | Promote | This ticket | CR-004 |
| C-05 | `contextWindowExceededMessage` still tells the user to "Compact or shorten the conversation, then try again." No turn ends with it now | Contract (`turn-failure-messages.ts` header: "The texts a native turn ends with") | — | The classifier always turns this coded error into `size_refused`. The text reaches only the failed segment's metadata, and its advice describes the removed behavior | `turn-failure-messages.ts:5-8`; `llm-phase.ts:48`; `context-length-refusal.ts` code match | Promote | This ticket | CR-005 (Low) |
| C-06 | `AgentRunCompactionRecovery.authorize` has identical try and catch bodies. Its comment still talks about acknowledgment, which the change removed | Contract (clean replacement) | — | Readability only: the comment describes a claim flag that no longer exists | `agent-run-compaction-recovery.ts:45-51`; base `:46-55` set `claim.acknowledged` | Promote | This ticket | CR-006 (Low) |
| C-07 | Deviation 1: only the accepted input's own media ranges are stripped from a merged message | S-01, REQ-013 | — | Correct: other constituents keep their media | `accepted-input-media.ts`; test "an input merged into an earlier user message loses only its own media"; mutation M16 (IMP-20) | Reject | — | Sound refinement |
| C-08 | Deviation 2: only in-turn inputs with recorded traces are sent | S-03 | — | Prevents sending an unrecorded input that the server would then start again (a duplicate) | `llm-phase.ts` `takeInputsAndAssemble`; test "a taken message memory could not record is refused and not sent" | Reject | — | Sound |
| C-09 | Deviation 3: a `context_window_exceeded` finish counts as a size refusal | S-01 | — | Matches DS-005/AR-009 (same fact as the provider error) | design naming table; test `output-limit-recovery-flow.test.ts:350` | Reject | — | Matches design |
| C-10 | Deviation 4: code `LLM_CONTEXT_WINDOW_EXCEEDED` on the second refusal | S-01 | — | Existing code for the condition | `agent-turn-runner.ts:289` | Reject | — | Fine |
| C-11 | Deviation 6: under the root-shutdown fence, an undelivered `start_turn` is also cancelled | S-03, AR-002 | Root shutdown while an input is offered | The design's fence rule is "nothing starts after the fence" | admission state `cancelUnforwarded` | Reject | — | Consistent with the design's AR-002 rule |
| C-12 | New module edge `agent/runtime → agent/message` (type only) | Dependency Rules | — | `appendToActiveTurn(turnId, message: AgentInputUserMessage)`; leaf data module; no cycle | parser graph `/tmp/cr90g/{base,head}-*.json` | Reject | — | Not a break |

## Structural / Design Checks

| Check | Category | Result (`Pass`/`Pass — deviation recorded, reason holds`/`Fail`/`N/A`) | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness: each confirmed use case's changed path, traced in the code, produces the approved outcome, its errors and refusals included; a passing test confirms the trace but does not replace it | 1 | Fail | UC-001..UC-016 trace above. UC-006 without a token budget resends with no compaction (CR-004) | Fix CR-004 |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | Size message text matches design `:540`; cannot-fit wording per REQ-007; `heldTurnId` per contract row `:489` | — |
| Data contract followed (Core Principle 3): each field is written and read as the design's contract says, with no mapping layer, recomputed fact, or second copy; `N/A` when no stored or exchanged shape changes | 2 | Pass | `agent-input-state-dto.ts`: strict schema with `heldTurnId`; server and web write/read it directly (IMP-22). The stale *test* is CR-001 (category 11) | — |
| Approved persisted-data transition decision followed (Core Principle 4): no unnecessary migration work; no version-specific dual reads/writes or request-time old-shape fallback; migration mechanics match the reviewed design, checked only when the decision is `Migration Required` | 2 | Pass | The block is runtime state, not persisted; the episode is runtime state (docs say so); no migration | — |
| Reusable owned structures check (repeated structures extracted into the right owned file instead of copied across files) | 2 | Pass | `AcceptedRequestInput`, `LlmRequestRestoreOptions`, `CompactionCannotFitError` each live in one file | — |
| Shared-structure/data-model tightness check (no kitchen-sink base, no overlapping parallel shapes, specialization/composition used meaningfully) | 2 | Pass | `inputRawTraceIds` removed from the assembly identity (per-event WeakMap); `LlmPhaseOutcome` gains one `size_refused` variant | — |
| Data-flow spine preserved: each use case's spine runs through the owners the design chose, in its order, and each secondary spine is reached where the design attaches it (a call, a publication or a registration at that node) | 3 | Pass | Boundary order prepare → compaction → uncut take/process/assemble → send (`llm-phase.ts` `runRequestBoundary`); resend count in the runner (AR-005); intake per turn (DS-006) | — |
| Off-spine concern clarity (off-spine concerns serve clear owners and stay off the main line) | 3 | Pass | Messages in `turn-failure-messages.ts`; classifier in `llm/errors`; media helper in memory | — |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | 4 | Pass | Handoff "Task Design Health Assessment Implementation Check"; the "one estimate owner" claim is partly unmet (CR-002) and is scored on the row below | — |
| Ownership boundary preservation and clarity: each decision, fact, identity, timer and publication stays in the owner the design chose; the change adds no second owner for one that already has an owner (Core Principle 10) | 4 | Fail | The request projection is computed in `llm-phase-compaction.ts:267-270` outside its owner `message-budget-strategy.ts` (CR-002) | Fix CR-002 |
| Existing capability/subsystem reuse check (no fresh helper where an existing subsystem should own it) | 4 | Pass | Tool-schema estimate moved to the strategy and reused by the summary port | — |
| Repeated coordination ownership check (shared policy has a clear owner instead of being repeated across callers) | 4 | Pass | Failure policy only in the coordinator; resend rule only in the runner | — |
| No unjustified duplication of code or repeated structures in changed scope; logic that repeats an owner's logic is a second owner | 4 | Fail | Same as CR-002 | Fix CR-002 |
| Empty indirection check (Core Principle 8): no pass-through-only boundary; no new interface, port, adapter or wrapper with one implementation that only forwards to an owner and solves no problem you can name. It fails even though it works | 4 | Pass | `TurnInputIntake` owns state transitions; `Agent.appendToActiveTurn` → runtime is the existing public API layering | — |
| Authoritative Boundary Rule check (callers do not depend on both an outer owner and that owner's internal manager/repository/helper/lower-level concern) | 4 | Pass | LlmPhase reaches memory through `MemoryManager` only; server through the backend contract | — |
| Dependency graph check (Core Principle 11): the changed area's real imports match the design's planned graph (Dependency Rules); the change adds or extends none of the common dependency breaks (a cycle, an edge pointing back against a spine, a shared or core module importing a feature, an edge no spine uses, a missing edge), found by comparing the module graphs of the base and the branch, built with the project's checker or an import parser, type-only imports included, with its output as evidence; a break the change only keeps is a follow-up | 5 | Pass | TS-AST import parser (`/tmp/cr90scripts/graph.cjs`, `compare.cjs`), module = directory, type-only included. autobyteus-ts: +1 edge `agent/runtime → agent/message` (type only, C-12). Removed: `agent/compaction → memory`, and the `agent/compaction ↔ agent/event-inbox` pair, so one two-way pair less. SCCs otherwise unchanged. Server: no module change. No new memory → agent edge | — |
| Visible dependencies check (Core Principle 13): each dependency the change adds is passed in, or reached through a lookup or an after-construction connection where nothing uses it before it is set, a missing one fails loudly, and no loop that tangles ownership hides behind it; no new `find…()?.… ?? fallback` lets a missing owner decide behavior; an older lookup the change only uses is a follow-up only when it causes one of those problems | 5 | Pass | Intake created by the turn; the compaction step is passed into the call; no new lookups | — |
| Interface/API/query/command/service-method boundary clarity (one subject, one responsibility, explicit identity shape) | 6 | Pass | `appendToActiveTurn(turnId, message)`; `assembleRequest(inputs, identity, tools)`; `settleFailedCompactionAttempt` | — |
| Scope-appropriate separation of concerns and file responsibility clarity (each file belongs to one owner) | 7 | Pass | New files each have one owner (intake, refusal classifier, media helper, failure messages) | — |
| File placement check (file/folder path matches owning concern or explicitly justified shared boundary) | 7 | Pass | As the Change Inventory | — |
| Flat-vs-over-split layout judgment (layout is readable for the scope and not artificially fragmented) | 7 | Pass | — | — |
| Naming quality and naming-to-responsibility alignment check (files, folders, APIs, types, functions, parameters, variables); each domain word keeps one meaning and each concept one name across the system (Core Principle 9) | 8 | Pass | `heldTurnId`, `size_refused`, `cannot_fit`, `failed_awaiting_growth` used consistently in code and docs; no stale `next_turn`/`isTurnContinuation` in src or docs | — |
| Patch-on-patch complexity control | 9 | Pass | Recovery dispatch and turn-admission policy removed rather than wrapped | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | 11 | Pass, with CR-004 | Golden sequences per AC; mutation runs IMP-09b and IMP-20. `output-limit-recovery-flow.test.ts:350` asserts the CR-004 behavior and changes with it | Update with CR-004 |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | 11 | Pass | Shared `CompactionAttempts` helper; scripted LLM harnesses | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | 11 | Fail | `autobyteus-collaboration-stream-contracts/tests/compaction-input-state.test.mjs` still uses `position` (CR-001) | Fix CR-001 |
| API/E2E readiness for the next workflow stage | 11 | Pass | AC-002, AC-009 and the server E2E suite are named as not run; the built server path exists | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines. "Delta" means changed lines (added + removed).

| Source File | Effective Non-Empty Lines Before Change (base branch) | Effective Non-Empty Lines After | `>500` Hard-Limit Check (`Pass` / `Fail — this change takes it over or grows it` / `Already over, not grown — follow-up`) | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` | 390 | 465 | Pass | Pass (155) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase-compaction.ts` | 211 | 299 | Pass | Pass (149) | CR-002 | Pass | Local Fix | CR-002 |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | 320 | 338 | Pass | Pass (25) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/llm-request-assembler.ts` | 140 | 146 | Pass | Pass (110) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/memory-manager.ts` | 499 | 496 | Pass | Pass (35) | Pass | Pass | — | CR-003 removes more |
| `autobyteus-ts/src/memory/memory-manager-compaction-coordinator.ts` | 391 | 394 | Pass | Pass (170) | Pass | Pass | — | CR-003 |
| `autobyteus-ts/src/memory/compaction/working-context-message-window-planner.ts` | 141 | 215 | Pass | Pass (106) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/compaction/pending-compaction-executor.ts` | 112 | 159 | Pass | Pass (81) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/compaction/message-budget-strategy.ts` | 80 | 96 | Pass | Pass (71) | Pass | Pass | — | CR-002 |
| `autobyteus-ts/src/memory/llm-request-recovery.ts` | 86 | 112 | Pass | Pass (36) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/accepted-input-media.ts` (new) | 0 | 81 | Pass | Pass (89) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/turn-input-intake.ts` (new) | 0 | 51 | Pass | Pass (62) | Pass | Pass | — | — |
| `autobyteus-ts/src/llm/errors/context-length-refusal.ts` (new) | 0 | 59 | Pass | Pass (67) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/loop/turn-failure-messages.ts` (new) | 0 | 38 | Pass | Pass (42) | Pass | Pass | — | CR-005 |
| `autobyteus-ts/src/agent/pipelines/agent-input-pipeline.ts` | 145 | 162 | Pass | Pass (33) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/agent-turn.ts`, `agent.ts`, `runtime/agent-runtime.ts`, `runtime/agent-worker.ts` | 316 / 167 / 218 / 335 | 314 / 175 / 229 / 329 | Pass | Pass (≤ 36) | Pass | Pass | — | — |
| Other `autobyteus-ts` memory/compaction files (validator, gate, budget, summarizer, port, proposal, builder, content builder, recovery) | ≤ 242 | ≤ 259 | Pass | Pass (≤ 28) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/event-inbox/*`, `compaction/*` (recovery controller, reporter) | ≤ 220 | ≤ 214 | Pass | Pass (≤ 16) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | 500 | 472 | Pass | Pass (39) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts` | 491 | 487 | Pass | Pass (33) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts` | 373 | 385 | Pass | Pass (45) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-compaction-recovery.ts` | 68 | 52 | Pass | Pass (32) | Pass | Pass | — | CR-006 |
| Server `agent-run-termination.ts`, `agent-run-input-preface-dispatch.ts`, `agent-run-backend.ts`, `agent-run-input-contract.ts` | 210 / 81 / 94 / 87 | 186 / 79 / 93 / 85 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts` | 36 | 34 | Pass | Pass (6) | Pass | Pass | — | — |
| Deleted: `agent/compaction/compaction-preparation-error.ts`, `compaction-retry-turn-admission-policy.ts` | — | — | — | — | — | — | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result (`Pass`/`Fail`) | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `position` is gone from the strict schema; there is no dual read |
| No legacy old-behavior retention in changed scope | Pass | Native "append unsupported", next-turn recovery and recovery dispatch are removed |
| Dead code removed in the touched files and modules (Core Principle 17) | Fail | CR-003 (and `projectRequestTokens` under CR-002) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type (`DeadCode`/`ObsoleteFile`/`LegacyBranch`/`CompatWrapper`/`UnusedHelper`/`UnusedTest`/`UnusedFlag`/`ObsoleteAdapter`/`DormantPath`) | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-ts/src/memory/memory-manager-compaction-coordinator.ts:197` `requirePending()` | DeadCode | No caller in `src` or `tests` | Touched file (Principle 17) | Remove |
| `autobyteus-ts/src/memory/memory-manager.ts:176` `getPendingCompactionRequest()` | UnusedHelper | One test caller, no product caller | Touched file | Remove; the test asserts through `hasPendingCompaction()` or the coordinator |
| `autobyteus-ts/src/memory/memory-manager.ts:255` `ingestToolIntent()`, `:316` `ingestToolResult()` | UnusedHelper | Product calls the plural `ingestToolIntents` / `ingestToolResults` only; the singular forms are used by tests only | Touched file | Remove; tests call the plural forms with one item |
| `autobyteus-ts/src/memory/compaction/message-budget-strategy.ts:75` `projectRequestTokens()` | UnusedHelper | Only `working-context-message-window-planner.test.ts:19,293` | New in this change; the design's named owner, bypassed | Make it the one projection used by `llm-phase-compaction.ts` (CR-002), or remove it |
| `autobyteus-ts/src/agent/loop/turn-failure-messages.ts:5-8` `contextWindowExceededMessage` advice text | DormantPath | No turn ends with it since the classifier takes the coded error | Its advice describes removed behavior | CR-005 |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the boundary order, calibrated estimate, plan shapes, failure policy, size refusal and in-turn intake are new behavior.
- Files or areas likely affected: `autobyteus-ts/docs/agent_memory_design.md`, `autobyteus-server-ts/docs/modules/agent_execution.md`, `agent_memory.md`, `skill_update_notices.md`. All are updated in `5b95529d66`. I read the memory design diff, and it matches the code: Request Boundary, Input Offered To A Running Turn, the failure policy, and the growth episode as runtime state. CR-004's fix may need one sentence there if the docs describe the resend.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status (`Confirmed`/`Reclassified`/`No Longer Relevant`) | Changed Evidence / Reason (Required For `Reclassified` Or `No Longer Relevant`) |
| --- | --- | --- |
| MP-004 (second size refusal after a turn whose input carried an image) | Confirmed | Restore with `'keep'` on both refusals; golden test at `agent-loop-event-sequence.test.ts:885` keeps the image and the pending hard-cap op |

### `CR-MP-01` — A size refusal can arrive when no compaction can be requested

- Origin: `New`
- Related approved requirement or established contract: REQ-003 ("When that is not possible or is refused again, the turn ends with a message …"), DEC-005
- Relevant use case(s): UC-006
- Coherent product goal or governing event: a user continues a long conversation on a model whose context window the runtime does not know
- Scenario validity: `Supported Explicit Edge Scenario`
- Initiating basis kind: `System`
- Independent product-supported initiating trigger or applicable governing contract: the provider refuses the request as too long (a code or text that `classifyContextLengthRefusal` recognises)
- Support evidence: OpenAI-compatible endpoint models whose metadata resolves to `value: null` (`openai-compatible-endpoint-model-metadata.ts:67,130`); LM Studio models without `max_context_length` (`lmstudio-provider.ts:119`); Ollama models whose details fetch failed (`ollama-provider.ts:173-197`). For these, `resolveLlmRequestCapacity` returns `null` (`token-budget.ts:74-76`), so the call has no token budget
- Forward current or approved target production caller/event path that exercises the initiating basis and reaches the claimed state: `LlmPhase.settleFailed` (`llm-phase.ts:386-391`) → `requestAfterSizeRefusal` returns at `llm-phase-compaction.ts:253` → `size_refused` → `agent-turn-runner.ts:79-84` count 1 → identical resend → count 2 → size message
- Lifecycle preconditions and material consequence at the claimed point: any turn whose request outgrew the model. One more full-size request is sent that cannot succeed, which adds latency and another refused provider call before the approved message
- Reachability: `Reachable`
- Review consequence / proportionate response: CR-004 (end at once when no compaction was requested)

## Review Scorecard (Mandatory)

| # | Category | From (Checks And Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | Use Cases And Behavior Basis, Supported Product Scenario Gate, Additional Material Premise, checks marked 1 (1, 2) | 7 | CR-004 (High) |
| 2 | `Data Contract And Data-Model Tightness` | checks marked 2: data contract, persisted data, shared and reusable structures (3, 4, 14) | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | checks marked 3: spines, off-spine concerns (5, 7) | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | checks marked 4: design health, owners, reuse, coordination, duplication, empty indirection, Authoritative Boundary Rule (6–8, 10) | 8 | CR-002 (Medium) |
| 5 | `Dependency Graph And Direction` | checks marked 5, with the checker's output (11, 13) | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | check marked 6 (12) | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | checks marked 7, Source File Size And Structure Audit (15) | 10 | — |
| 8 | `Naming Quality And Local Readability` | check marked 8 (9) | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | check marked 9, Legacy / Backward-Compatibility (16) | 10 | — |
| 10 | `Cleanup Completeness` | dead-code row, Dead / Obsolete / Legacy Items (17) | 8 | CR-003 (Medium), CR-005 (Low), CR-006 (Low) |
| 11 | `Tests And API/E2E Readiness` | checks marked 11 | 8 | CR-001 (Medium) |

- Overall: **9.2 / 10** (101 / 11).
- Pass bar: every category at 9.4 or higher. This is the user's standing bar, which is stricter than the template's 9.2. Categories 1, 4, 10 and 11 are below it, so the review fails.

## Findings

### CR-001 — The collaboration-stream contract suite fails: its test still builds the removed `position` block

- Severity / category: `Medium`, category 11
- Protects: contract S-04 (`AgentInputState.recoverableBlock`, design contract row `:489`); TESTING.md "a contract package's source → that package's `pnpm -C <package> test`"; candidate C-01
- Problem: `autobyteus-collaboration-stream-contracts/tests/compaction-input-state.test.mjs:5` builds `position:{kind:'held_turn',…}`, and `:17,19` add a `next_turn` case. The presentation contract is now strict with `heldTurnId`, so `RootExecutionViewDtoSchema.parse` throws "Unrecognized key: position". `node --test tests/*.test.mjs` in that package gives **36/38 pass at HEAD**, while the same file passes 3/3 against the base contracts. IMP-11 ran only the presentation contracts' own suite.
- Required action: rewrite the fixture to `heldTurnId: 'turn-A'` and delete the `next_turn` case, since that shape no longer exists. Then run `pnpm -C autobyteus-collaboration-stream-contracts test`, and the team/presentation contract suites as a check. Per project-documents.md, also extend TESTING.md's contract row so a change to a contract source also runs the suites of the contract packages that import it.
- Classification / owner: `Local Fix`, implementation

### CR-002 — The request-size projection has a second copy outside its owner, and the owner's function is test-only

- Severity / category: `Medium`, category 4
- Protects: design's one-estimate owner (design-spec `:277` "Owns: … `calibrationScale(budget)`, `projectRequestTokens(messages, budget)`"; `:349` "One owner"); the handoff's own claim "one estimate owner"; candidate C-02
- Problem:
  - `llm-phase-compaction.ts:267-270` `projectWithLatestCalibration` computes `requestOverheadTokens + ceil(scale × messageEstimateTokens)`. That is the projection formula `message-budget-strategy.ts:75-76` owns, plus a local rule "scale 1 before the first observation".
  - The owner's `projectRequestTokens` has no product caller (only `working-context-message-window-planner.test.ts:19,293`).
  - The threshold and hard-cap decision (UC-002) and the refusal planning size (UC-006) therefore use a formula the planner and validator do not share. A later change to the scale, rounding or image cost has to be made twice.
- Required action: give `message-budget-strategy.ts` one projection function that takes what the boundary has, a message estimate plus overhead and an optional latest budget (scale 1 when absent), and call it from `llm-phase-compaction.ts`. Reshape `projectRequestTokens` into it, or remove `projectRequestTokens` and have its test use the new function. This makes the owner the only place the formula is written, without new structure.
- Classification / owner: `Local Fix`, implementation. The design already names the owner; the implementation bypassed it.

### CR-003 — Dead members left in touched memory files

- Severity / category: `Medium`, category 10
- Protects: Principle 17 (dead code in touched files is removed in the change); candidate C-03
- Problem: nothing in the product reaches these members:
  - `memory-manager-compaction-coordinator.ts:197` `requirePending()` has no caller anywhere.
  - `memory-manager.ts:176` `getPendingCompactionRequest()` has one test caller.
  - `memory-manager.ts:255` `ingestToolIntent()` and `:316` `ingestToolResult()` are singular wrappers that only tests call; the product uses the plural forms.
  
  All of them sit in files this change edits.
- Required action: remove them. Move their test callers to `hasPendingCompaction()` / the plural ingest methods (a one-element array). autobyteus-ts is not published (RELEASE.md), so there is no external caller.
- Classification / owner: `Local Fix`, implementation

### CR-004 — A size refusal is resent even when no compaction can be requested

- Severity / category: `High`, category 1
- Protects: UC-006, REQ-003 ("When that is not possible or is refused again, the turn ends with a message …"), DEC-005 ("one compaction then one resend"); premise CR-MP-01; candidate C-04
- Problem:
  - When the call has no token budget, `requestAfterSizeRefusal` returns at `llm-phase-compaction.ts:253` without requesting anything. The same happens when compaction is off (`call.compaction` null).
  - `LlmPhase` still returns `size_refused`, and the runner (`agent-turn-runner.ts:79-84`) resends the identical request. That request is refused again for certain, and only then does the size message end the turn.
  - Server runs reach this with any model whose context window is unknown (OpenAI-compatible endpoints without advertised limits, LM Studio, Ollama details failure). For those models this refusal is the only size signal, since no proactive compaction runs.
  - The result is one wasted full-size provider request and its latency, in a case REQ-003 says should end at once.
  - Handoff deviation 5 records the behavior but gives no reason and says it "keeps the reviewed rule", which it does not. `output-limit-recovery-flow.test.ts:350-363` pins it (`captures` = 2 with compaction off).
- Required action:
  - Make `requestAfterSizeRefusal` say whether it requested a compaction.
  - Carry that on the `size_refused` outcome, e.g. `compactionRequested: boolean`.
  - Have the runner end the turn with the size message when none was requested, so the "one resend" rule stays in the runner (AR-005).
  - Update the DS-005 test to expect one request, and keep the compaction-on case (`agent-loop-event-sequence.test.ts:885`) as is.
  - The REQ-003 wording ("compacting did not free enough room") is the approved text for both branches. Keep it unless the Solution Designer wants it changed.
- Classification / owner: `Local Fix`, implementation

### CR-005 — `contextWindowExceededMessage` still gives turn-ending advice for a text no turn ends with

- Severity / category: `Low`, category 10
- Protects: `turn-failure-messages.ts` contract ("The texts a native turn ends with"); candidate C-05
- Problem: `turn-failure-messages.ts:5-8` says "Compact or shorten the conversation, then try again." It is only used to build the coded error at `llm-phase.ts:48`. The classifier always turns that error into `size_refused`, so the text never ends a turn. It now reaches only the failed segment's metadata and describes the behavior the change removed.
- Required action: make it a plain internal error description at `llm-phase.ts` (e.g. "The response stopped: the request exceeded the model's context window (provider reason: …)"), with no user advice, and drop it from `turn-failure-messages.ts`. Or reword it in place.
- Classification / owner: `Local Fix`, implementation

### CR-006 — `AgentRunCompactionRecovery.authorize`: identical try and catch bodies under a stale comment

- Severity / category: `Low`, category 10
- Protects: clean replacement of the acknowledgment logic; candidate C-06
- Problem: `agent-run-compaction-recovery.ts:45-51` runs the same `serialize(reconcile; changed)` in both branches. The comment "Unknown acknowledgment is not a forwarding/retry instruction. Keep the claim gated." refers to the `claim.acknowledged` flag the change removed (base `:46-55`).
- Required action: write it once, e.g. `try { await capability.authorize(...) } catch { /* the reconcile below decides from the block */ }` followed by one `serialize(...)`, with a comment that is true now.
- Classification / owner: `Local Fix`, implementation

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Local Fix` (implementation): CR-001..CR-006 are bounded code and test corrections within the reviewed design. No requirement or design change is needed.

## Recommended Recipient

- Owner of the classified outcome (skill: Classification Rules) and the recipient `get_handoff_rules` returned for it: implementation engineer (`Local Fix`), by the rule `get_handoff_rules` returns.

Routing note:
- Implementation-owned fixes return through implementation review and API/E2E again.
- API/E2E-owned fixes return to API/E2E execution; a later pass returns for the separate proportional test-code review before delivery.

## Residual Risks

- AC-002 and AC-009 (live, built server) and the server E2E suite have not run. API/E2E owns them.
- The branch is behind `personal` (e.g. autobyteus-88), and the native loop, memory and server admission may conflict. Delivery integrates and reruns where the two sides meet.
- After-final compaction is outside the turn's abortable scope, as on the base (handoff Known Risks).
- A single input larger than the input budget ends with the size message after one compaction and resend. This is accepted in the design (`:594`).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate (`Pass`/`Fail`/`Blocked`): `Pass`
- Material-Premise Gate (`Pass`/`Fail`/`Blocked`): `Pass`
- Score: overall `9.2/10`. Category 1 = 7 (CR-004); category 4 = 8 (CR-002); category 10 = 8 (CR-003, CR-005, CR-006); category 11 = 8 (CR-001). All other categories are 10.
- Failure Origin (when applicable): `N/A`
- Recommended Recipient (when applicable): implementation engineer (`Local Fix`)
- Notes:
  - Deviations 1, 2, 3, 4, 6 and 7 are accepted (C-07..C-11). Deviation 5 is CR-004.
  - Next round: a `Targeted Delta Review` if the fixes stay in the cited files.
