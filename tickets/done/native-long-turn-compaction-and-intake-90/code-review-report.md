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
- Relevant Implementation Revision IDs: `IR-001`..`IR-004`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: `4`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): round 4: the delta `b22790cb1a..154ba024f6` (code `a3afdbeb06`) on top of delivery's merge `479c19d9c0` (`origin/personal` `526161cb80`). It changes only raw-trace ID creation in 4 `autobyteus-ts/src/memory` files, plus 2 tests. It adds no spine step, shared interface or new module edge: `node:crypto` moves from `raw-trace-ingestion.ts` to `models/raw-trace-item.ts`, and the memory files import `createRawTraceId` from their own `models` module. Round 3: the delta `32514ac7de..6b299cecb9` (code `cad6c0be93`) removes three import names in `memory-manager.ts` and `agent-worker.ts` (CR-007's files only). Round 2: the delta `045d64c8ae..81f9ab7c9f` (code `00c6c1b56b`, `1a8b6f3cb7`, `4cbd4ea9b1`, `5a76876c70`; docs `7a6f74f053`) changes only the files of CR-001..CR-006 plus test callers of the removed members (11 autobyteus-ts test files, 1 server test file) and two doc rows. No shared interface or data shape changes beyond `size_refused.compactionRequested` (runner/LlmPhase only), no new spine step, no fix layered on a fix. Checks unaffected by the delta carry forward from CRR-001.
- Trigger: delivery's Local Fix ESC-001 (DR-001, `release-deployment-report.md` Escalation), fixed in the implementation engineer's IR-004; reviewed at HEAD `154ba024f6`. Round 3: IR-003 at `6b299cecb9`. Round 2: IR-002 at `81f9ab7c9f`; round 1: IR-001 at `2fa773aff6`
- Prior Review Round Reviewed: `3` (CRR-003, Pass, 10/10)
- Latest Authoritative Round: `4`
- Coverage Investigation Reviewed (failure-origin entry point): `N/A`
- Execution Coverage Report Reviewed (failure-origin entry point): `N/A`
- API/E2E Revision Record Reviewed (failure-origin entry point): `N/A`
- Relevant API/E2E Revision IDs: `N/A`
- Delivery Revision Record Reviewed (delivery re-entry only): `delivery-revision-record.md`; `release-deployment-report.md` (Escalation ESC-001); `evidence/DEL-17-same-millisecond-repro/README.txt`
- Relevant Delivery Revision IDs: `DR-001`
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

- Changed implementation and behavior reviewed: round 1, every source commit `3c3c1dc497..651551827b` (Steps 1-5, SR-005, Step 4a), the handoff's deviations 1-7, the docs commit `5b95529d66` and the durable tests the ticket changed. Round 2, the IR-002 delta `045d64c8ae..81f9ab7c9f`: each CR-001..CR-006 fix, its tests, the moved test callers, the TESTING.md and memory-design doc rows, and an unused-symbol sweep of every file the branch touched (`tsc --noUnusedLocals --noUnusedParameters`).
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
- Behavior-basis status: `Confirmed`. CR-004 (round 1's deviation from REQ-003) is resolved in IR-002.
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status (`Confirmed`/`Contradicted`/`Unclear`/`Newly Discovered`) | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Response N observation → `evaluateAfterResponse` request → runner tool step → next `LlmPhase.run` → `runRequestBoundary` → `call.compaction.executeBeforeRequest` (`llm-phase.ts`), before take/assemble. Golden test "a compaction requested mid-turn runs before the next request of the same turn (AC-001)" | — |
| UC-002 | Confirmed | `LlmCallCompaction.projectNextRequest`: `projectRequestTokens(estimate, latestBudget)` ≥ `inputBudget` → `requestHardCapCompaction`, executed at once. The threshold gate checks the hard cap before `failed_awaiting_growth` (`compaction-threshold-gate.ts`) | — |
| UC-003 | Confirmed | `latestBudget` re-plans; `calibrationScale` = max(1,(observed−overhead)/estimate), images at 1,600; planner `normal`/`no_recent`/`partial`/`cannot_fit` (`working-context-message-window-planner.ts`); validator bounds per shape | — |
| UC-004 | Confirmed | `settleFailedAttempt`: a projection that still fits → `failed_continue`, op cleared, episode `failed_awaiting_growth`; growth gate at 10% of T | — |
| UC-005 | Confirmed | A hard cap that cannot be sent → `awaiting_user_retry` block with `heldTurnId`; the user message goes through `claimAdmission`, which re-plans from the latest budget; `cannot_fit` ends the turn with `compactionCannotFitMessage` | — |
| UC-006 | Confirmed | `classifyContextLengthRefusal` → restore with `'keep'` → `requestAfterSizeRefusal` returns whether it requested a compaction (`llm-phase-compaction.ts:250-267`) → `size_refused { compactionRequested }` (`llm-phase.ts:391-394`) → runner ends at once when none was requested, else resends once (`agent-turn-runner.ts:79-85`). CR-004 resolved | — |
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
| C-13 (round 2) | Unused imports in files the branch touched | S-05 (Principle 17) | — | Nothing reads them; one is orphaned by the CR-003 fix, two were already unused on the base | `tsc --noEmit --noUnusedLocals --noUnusedParameters` filtered to the branch's touched files: `memory-manager.ts(33,8) 'PendingCompactionRequest'` (read by the removed `getPendingCompactionRequest`; still re-exported at `:45` by its own `export type … from`), `memory-manager.ts(61,43) 'OPERATION_BOUNDARY_TRACE_TYPE'` (unused at base), `agent/runtime/agent-worker.ts(9,3) 'ShutdownRequestedEvent'` (unused at base). Touched server and contract files: none | Promote | This ticket (touched files) | CR-007: delete the three imports |
| C-15 (round 3) | `OPERATION_BOUNDARY_TRACE_TYPE` export has no importer outside its module; the runner writes the same value as a bare string (`agent-turn-runner.ts:125`), and the server journal matches it again | Contract: one owner per trace type | — | Pre-existing (base `agent-turn-runner.ts:113`); the ticket works without it | grep; base file | Promote | Follow-up (FU-003) | Old design debt in a touched file: a follow-up per ticket-scope.md |
| C-16 (round 4) | ESC-001: two inputs recorded at one boundary in the same millisecond got the same user-trace ID (`rt_${Date.now()}`), so compaction refused the selection ("Active raw traces contain duplicate ID") and the turn stayed held | UC-007, UC-006/UC-012 path; REQ-006, REQ-007, REQ-013; AC-008, AC-012 | A taken input and the turn input recorded at one boundary: the normal DS-006 path | Two `buildNativeUserMessageTrace` calls in one ms → same ID → planner/validator rejects → held turn REQ-007 rules out | DEL-17 repro; the ID builder dates from before this branch (`git log -S`), and this ticket made several user traces per boundary reachable | Promote (fixed in IR-004) | This ticket | Verified fixed: `createRawTraceId` = `rt_<ms>_<uuid>` (`raw-trace-item.ts:36-40`), used by the user trace (`raw-trace-ingestion.ts:153-155`), `appendRawTrace`'s default (`memory-manager.ts:424`), the assistant traces (`:22`) and the store's system-instruction trace (`run-memory-file-store.ts:135`). Tool call/result IDs stay per tool-call ID (`raw-trace-ingestion.ts:86,132`), unique per call. Nothing parses the ID shape (grep `rt_` in ts/server/web src) |
| C-17 (round 4) | The server's external-runtime writer keeps its own copy of the ID format | Contract: one owner of the raw-trace ID format | — | Unique (UUID), so correct; file not touched by this ticket | `external-runtime-memory-writer.ts:39` | Promote | Follow-up (FU-007) | Pre-existing duplication in an untouched file |
| C-18 (round 4) | Unused parameter `context` in `tool-phase.ts:350` | Principle 17 | — | Came in with `personal` `526161cb80`; not in this ticket's commits | `tsc --noUnusedParameters`; `git diff --name-only 3c3c1dc497 c13e437d99` excludes the file | Promote | Follow-up (FU-008) | Dead code outside the ticket's touched files |
| C-14 (round 2) | The size message keeps "Compacting it did not free enough room" when no compaction ran | REQ-003 | — | REQ-003 prescribes that content for both "not possible" and "refused again"; wording is permitted variation within it | requirements `:104`, `:143`; handoff IR-002 remaining risks | Reject | — | Not a code finding; the engineer flagged it for the Solution Designer |

## Structural / Design Checks

| Check | Category | Result (`Pass`/`Pass — deviation recorded, reason holds`/`Fail`/`N/A`) | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness: each confirmed use case's changed path, traced in the code, produces the approved outcome, its errors and refusals included; a passing test confirms the trace but does not replace it | 1 | Pass | UC-001..UC-016 trace above; CR-004 resolved: no resend without a requested compaction; loop tests for compaction off and for no token budget (`agent-loop-event-sequence.test.ts`, round 2), runner unit test, M18/M19 mutations (IMP-30) | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | Size message text matches design `:540`; cannot-fit wording per REQ-007; `heldTurnId` per contract row `:489` | — |
| Data contract followed (Core Principle 3): each field is written and read as the design's contract says, with no mapping layer, recomputed fact, or second copy; `N/A` when no stored or exchanged shape changes | 2 | Pass | `agent-input-state-dto.ts`: strict schema with `heldTurnId`; server and web write/read it directly (IMP-22). The stale *test* is CR-001 (category 11) | — |
| Approved persisted-data transition decision followed (Core Principle 4): no unnecessary migration work; no version-specific dual reads/writes or request-time old-shape fallback; migration mechanics match the reviewed design, checked only when the decision is `Migration Required` | 2 | Pass | The block is runtime state, not persisted; the episode is runtime state (docs say so); no migration | — |
| Reusable owned structures check (repeated structures extracted into the right owned file instead of copied across files) | 2 | Pass | `AcceptedRequestInput`, `LlmRequestRestoreOptions`, `CompactionCannotFitError` each live in one file | — |
| Shared-structure/data-model tightness check (no kitchen-sink base, no overlapping parallel shapes, specialization/composition used meaningfully) | 2 | Pass | `inputRawTraceIds` removed from the assembly identity (per-event WeakMap); `LlmPhaseOutcome` gains one `size_refused` variant | — |
| Data-flow spine preserved: each use case's spine runs through the owners the design chose, in its order, and each secondary spine is reached where the design attaches it (a call, a publication or a registration at that node) | 3 | Pass | Boundary order prepare → compaction → uncut take/process/assemble → send (`llm-phase.ts` `runRequestBoundary`); resend count in the runner (AR-005); intake per turn (DS-006) | — |
| Off-spine concern clarity (off-spine concerns serve clear owners and stay off the main line) | 3 | Pass | Messages in `turn-failure-messages.ts`; classifier in `llm/errors`; media helper in memory | — |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | 4 | Pass | Handoff "Task Design Health Assessment Implementation Check"; the "one estimate owner" claim is partly unmet (CR-002) and is scored on the row below | — |
| Ownership boundary preservation and clarity: each decision, fact, identity, timer and publication stays in the owner the design chose; the change adds no second owner for one that already has an owner (Core Principle 10) | 4 | Pass | CR-002 resolved: `projectRequestTokens(estimate, budget | null)` (`message-budget-strategy.ts:74-79`) is the one formula; `llm-phase-compaction.ts:231,259` call it; `projectWithLatestCalibration` removed; M20 mutation caught (IMP-30) | — |
| Existing capability/subsystem reuse check (no fresh helper where an existing subsystem should own it) | 4 | Pass | Tool-schema estimate moved to the strategy and reused by the summary port | — |
| Repeated coordination ownership check (shared policy has a clear owner instead of being repeated across callers) | 4 | Pass | Failure policy only in the coordinator; resend rule only in the runner | — |
| No unjustified duplication of code or repeated structures in changed scope; logic that repeats an owner's logic is a second owner | 4 | Pass | Same as above (CR-002 resolved) | — |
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
| Relevant test scenarios and assertions are clear and requirement-aligned | 11 | Pass | Golden sequences per AC; mutation runs IMP-09b, IMP-20, IMP-30 (23 mutations). `output-limit-recovery-flow.test.ts:350` now expects one request. The two IR-001 tests that relied on a resend without compaction now run with compaction on and a seeded history matching the refused size, a setup real use produces (a long conversation refused) | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | 11 | Pass | Shared `CompactionAttempts` helper; scripted LLM harnesses | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | 11 | Pass | CR-001 resolved: the fixture builds `heldTurnId`, the `next_turn` case is gone, and `position` is asserted rejected. My run: 38/38 | — |
| API/E2E readiness for the next workflow stage | 11 | Pass | AC-002, AC-009 and the server E2E suite are named as not run; the built server path exists | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines. "Delta" means changed lines (added + removed).

| Source File | Effective Non-Empty Lines Before Change (base branch) | Effective Non-Empty Lines After | `>500` Hard-Limit Check (`Pass` / `Fail — this change takes it over or grows it` / `Already over, not grown — follow-up`) | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` | 390 | 468 | Pass | Pass (155) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/loop/llm-phase-compaction.ts` | 211 | 297 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | 320 | 339 | Pass | Pass (25) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/llm-request-assembler.ts` | 140 | 146 | Pass | Pass (110) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/memory-manager.ts` | 499 | 488 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/memory-manager-compaction-coordinator.ts` | 391 | 387 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/compaction/working-context-message-window-planner.ts` | 141 | 215 | Pass | Pass (106) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/compaction/pending-compaction-executor.ts` | 112 | 159 | Pass | Pass (81) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/compaction/message-budget-strategy.ts` | 80 | 99 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/llm-request-recovery.ts` | 86 | 112 | Pass | Pass (36) | Pass | Pass | — | — |
| `autobyteus-ts/src/memory/accepted-input-media.ts` (new) | 0 | 81 | Pass | Pass (89) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/turn-input-intake.ts` (new) | 0 | 51 | Pass | Pass (62) | Pass | Pass | — | — |
| `autobyteus-ts/src/llm/errors/context-length-refusal.ts` (new) | 0 | 59 | Pass | Pass (67) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/loop/turn-failure-messages.ts` (new) | 0 | 35 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/pipelines/agent-input-pipeline.ts` | 145 | 162 | Pass | Pass (33) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/agent-turn.ts`, `agent.ts`, `runtime/agent-runtime.ts`, `runtime/agent-worker.ts` | 316 / 167 / 218 / 335 | 314 / 175 / 229 / 329 | Pass | Pass (≤ 36) | Pass | Pass | — | CR-007 (`agent-worker.ts`) |
| `autobyteus-ts/src/memory/raw-trace-ingestion.ts`, `models/raw-trace-item.ts`, `store/run-memory-file-store.ts` (round 4) | — | 160 / 146 / 432 | Pass | Pass (≤ 8 changed lines each) | Pass | Pass | — | — |
| Other `autobyteus-ts` memory/compaction files (validator, gate, budget, summarizer, port, proposal, builder, content builder, recovery) | ≤ 242 | ≤ 259 | Pass | Pass (≤ 28) | Pass | Pass | — | — |
| `autobyteus-ts/src/agent/event-inbox/*`, `compaction/*` (recovery controller, reporter) | ≤ 220 | ≤ 214 | Pass | Pass (≤ 16) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | 500 | 472 | Pass | Pass (39) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts` | 491 | 487 | Pass | Pass (33) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts` | 373 | 385 | Pass | Pass (45) | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/input/agent-run-compaction-recovery.ts` | 68 | 51 | Pass | Pass | Pass | Pass | — | — |
| Server `agent-run-termination.ts`, `agent-run-input-preface-dispatch.ts`, `agent-run-backend.ts`, `agent-run-input-contract.ts` | 210 / 81 / 94 / 87 | 186 / 79 / 93 / 85 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-agent-presentation-contracts/src/agent-input-state-dto.ts` | 36 | 34 | Pass | Pass (6) | Pass | Pass | — | — |
| Deleted: `agent/compaction/compaction-preparation-error.ts`, `compaction-retry-turn-admission-policy.ts` | — | — | — | — | — | — | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result (`Pass`/`Fail`) | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `position` is gone from the strict schema; there is no dual read |
| No legacy old-behavior retention in changed scope | Pass | Native "append unsupported", next-turn recovery and recovery dispatch are removed |
| Dead code removed in the touched files and modules (Core Principle 17) | Pass | CR-003 and CR-007 resolved. Round 3: `tsc --noUnusedLocals --noUnusedParameters`, filtered to every `src` file the branch touched, gives 0 hits (my run). `tsc` in `src` gives 0 errors |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None open.
- Resolved in round 2 (CRR-002): `requirePending`, `getPending`, `getPendingCompactionRequest`, `ingestToolIntent` and `ingestToolResult` are removed; `projectRequestTokens` is now the product's one projection; `contextWindowExceededMessage` is removed.
- Resolved in round 3 (CRR-003): the unused imports `PendingCompactionRequest` and `OPERATION_BOUNDARY_TRACE_TYPE` (`memory-manager.ts`) and `ShutdownRequestedEvent` (`agent-worker.ts`) are removed. The names are still used where they are owned (`ShutdownRequestedEvent` in `agent-runtime.ts` and the lifecycle handler; the constant inside `operation-boundary-trace.ts`).
- The trace type's bare-string writer predates the branch and is FU-003.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the boundary order, calibrated estimate, plan shapes, failure policy, size refusal and in-turn intake are new behavior.
- Files or areas likely affected: `autobyteus-ts/docs/agent_memory_design.md`, `autobyteus-server-ts/docs/modules/agent_execution.md`, `agent_memory.md`, `skill_update_notices.md`. All are updated in `5b95529d66`. I read the memory design diff, and it matches the code: Request Boundary, Input Offered To A Running Turn, the failure policy, and the growth episode as runtime state. Round 2: `agent_memory_design.md` §8 now says a refusal with no compaction to request ends the turn at once; TESTING.md's contract row adds the dependent contract suites. Both match the code.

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

Round 4 (`Targeted Delta Review`, delivery re-entry):
- Categories 1, 2, 4, 5, 10 and 11 are rechecked against the ESC-001 delta.
- Categories 3, 6, 7, 8 and 9 are carried from CRR-003; their code did not change.

Evidence for the rechecks:
- Category 1: the trace in C-16.
- Category 2: the ID field keeps its meaning. It is still an opaque string, and stored IDs remain valid.
- Category 4: one ID builder, used by every time-based trace writer in `autobyteus-ts`. The server copy is FU-007.
- Category 5: no new module edge.
- Category 10: the unused-symbol sweep of the branch's touched `src` files finds only `tool-phase.ts:350`, which is incoming (FU-008).
- Category 11: the new unit and loop tests. The ESC-001 loop test freezes `Date.now` from release until the refused request (restored by `vi.restoreAllMocks`, which is in `afterEach`). The seeded tests are back at 10 s. My run: 44/44.

| # | Category | From (Checks And Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | Use Cases And Behavior Basis, Supported Product Scenario Gate, Additional Material Premise, checks marked 1 (1, 2) | 10 | — (ESC-001 fixed, C-16) |
| 2 | `Data Contract And Data-Model Tightness` | checks marked 2: data contract, persisted data, shared and reusable structures (3, 4, 14) | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | checks marked 3: spines, off-spine concerns (5, 7) | 10 (carried from CRR-003) | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | checks marked 4: design health, owners, reuse, coordination, duplication, empty indirection, Authoritative Boundary Rule (6–8, 10) | 10 | — (server copy of the ID format: FU-007; trace-type string: FU-003) |
| 5 | `Dependency Graph And Direction` | checks marked 5, with the checker's output (11, 13) | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | check marked 6 (12) | 10 (carried from CRR-001) | — |
| 7 | `Separation Of Concerns And File Placement` | checks marked 7, Source File Size And Structure Audit (15) | 10 (sizes rechecked) | — |
| 8 | `Naming Quality And Local Readability` | check marked 8 (9) | 10 (carried from CRR-001) | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | check marked 9, Legacy / Backward-Compatibility (16) | 10 (carried from CRR-001) | — |
| 10 | `Cleanup Completeness` | dead-code row, Dead / Obsolete / Legacy Items (17) | 10 | — (FU-008 is outside the touched files) |
| 11 | `Tests And API/E2E Readiness` | checks marked 11 | 10 | — |

- Overall: **10 / 10**.
- Pass bar: every category at 9.4 or higher (the user's standing bar). It is met, with no open finding.

## Findings

None open.

- Round 1-3 findings CR-001..CR-007 are resolved (CRR-002, CRR-003).
- Round 4 reviewed delivery's ESC-001 fix (C-16): it is correct and complete within this ticket's scope.

## Follow-ups

- Follow-ups this review added:
  - FU-003 (CRR-003)
  - FU-007: the server writer's copy of the raw-trace ID format
  - FU-008: an unused parameter in `tool-phase.ts`, which came in with `personal`

## Classification

- `Pass`: no classification.

## Recommended Recipient

- Owner of the classified outcome (skill: Classification Rules) and the recipient `get_handoff_rules` returned for it:
  - the API/E2E engineer (`/api_e2e_engineer`, primary pass rule);
  - then the implementation engineer (`/implementation_engineer`), informational.

Routing note:
- Implementation-owned fixes return through implementation review and API/E2E again.
- API/E2E-owned fixes return to API/E2E execution; a later pass returns for the separate proportional test-code review before delivery.

## Residual Risks

- API/E2E owns the rerun after this fix. The live suites recorded user traces with the old ID builder, so the built-server cases that take several inputs at one boundary (LT90-E2E-002) are where the change meets the live path.
- The branch now includes `personal` (`479c19d9c0`). Delivery's other rerun steps at that merge are reported as unaffected by this fix, which touches only the four memory files above.
- After-final compaction is outside the turn's abortable scope, as on the base.
- A single input larger than the input budget ends with the size message after one compaction and resend (accepted, design `:594`).
- The REQ-003 wording point (C-14) still stands.
- The IR-002 20 s waits are withdrawn: the seeded tests are back at 10 s, and their stalls were this defect.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate (`Pass`/`Fail`/`Blocked`): `Pass`
- Material-Premise Gate (`Pass`/`Fail`/`Blocked`): `Pass`
- Score: overall `10/10`; no category below 10
- Failure Origin (when applicable): `N/A`
- Recommended Recipient (when applicable): API/E2E engineer
- Notes:
  - ESC-001 is fixed at the owning builder.
  - My runs: the new unit and loop tests pass 44/44, and the unused-symbol sweep shows only the incoming FU-008.
  - FU-007 and FU-008 were added.
