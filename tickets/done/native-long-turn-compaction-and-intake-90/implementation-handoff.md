# Implementation Handoff — autobyteus-90

State: **IR-004: delivery's Local Fix ESC-001 (DR-001) is fixed and checked on the merged branch
(`479c19d9c0`, `origin/personal` `526161cb80`).** Raw-trace ids written in one millisecond no longer repeat, so
a compaction that selects two inputs taken at one boundary runs. Ready for source review of the fix. IR-002 and
IR-003 passed code review (CRR-003). All five Change Sequence steps, SR-005 and Step 4a were implemented in IR-001. The design
stands on its own (SR-007): no code from autobyteus-83 was copied or merged.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → architecture review selected; ARCH-REV-003 passed the base design, ARCH-REV-004 (9.95) passed SR-005 and SR-006; SR-007 is wording only.
- Requirements doc: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery/tickets/in-progress/native-long-turn-compaction-and-intake-90/requirements-doc.md` (SR-007; REQ-013 / AC-012 added in SR-006)
- Investigation notes: `.../native-long-turn-compaction-and-intake-90/investigation-notes.md`
- Solution revision record: `.../native-long-turn-compaction-and-intake-90/solution-revision-record.md` (SR-007)
- Design spec (required on every route): `.../native-long-turn-compaction-and-intake-90/design-spec.md` (SR-007)
- Supplemental task artifacts: `probes/`, `follow-ups.md`
- Design review report: `.../native-long-turn-compaction-and-intake-90/design-review-report.md`
- Architecture review revision record: `.../native-long-turn-compaction-and-intake-90/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `.../native-long-turn-compaction-and-intake-90/release-deployment-report.md` (Escalation ESC-001), `delivery-revision-record.md` (DR-001, Blocked, Local Fix), `evidence/DEL-07*`, `DEL-16-seeded-test-stall/`, `DEL-17-same-millisecond-repro/` (commit `b22790cb1a`). Earlier rounds: CRR-002 (CR-007, `32514ac7de`), CRR-001 (`045d64c8ae`)

## Current Implementation Summary

- Implementation cycle: `Local Fix`
- Implementation revision record: `.../native-long-turn-compaction-and-intake-90/implementation-revision-record.md`
- Current implementation revision ID: `IR-004` (prior: IR-003, IR-002, IR-001)
- Related solution revision IDs: SR-002 (requirements), SR-004 (design), SR-005 (summary input bound), SR-006 (REQ-013, failed-call input rule), SR-007 (no dependency on 83)
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Related code-review revision IDs: CRR-001, CRR-002, CRR-003 (Pass); CRR-004, CRR-005 (API/E2E test code)
- Related API/E2E revision IDs: API-REV-001, API-REV-002 (Pass)
- Related delivery revision IDs: DR-001
- Triggering finding IDs: ESC-001 (IR-004); CR-007 (IR-003); CR-001..CR-006 (IR-002)

Commits on `codex/compaction-target-unattainable-recovery` (base `3c3c1dc497`), code first:

| Commit | What |
| --- | --- |
| `12f8bcf506` | Steps 1-3 in `autobyteus-ts`: calibrated estimate owner, planner shapes and `cannot_fit`, coordinator failure policy and latest budget, growth gate, request boundary in `LlmPhase`, split assembler, next-turn removal in the native runtime |
| `61e4cd1342` | A Stop interrupts the boundary compaction step at once and releases its attempt |
| `74afc5942d` | Next-turn removal in contracts, server and web fixtures; docs |
| `12516feb7f` | AC-005 loop test (cannot-fit ends the turn) |
| `77c95d23cc` | SR-005: `partial` plan shape bounded by the summary request's transcript capacity; `cannot_fit` names the oversized unit |
| `d4a5aea418` | Step 4a (REQ-013): accepted inputs appended before the checkpoint; a restore keeps them as text without their media |
| `b898061c3e` | Step 4 (DS-005): size-refusal classifier, hard-cap compaction and one resend; the size message |
| `4aa5f5cc9c` | Step 5 (DS-006) in `autobyteus-ts`: `TurnInputIntake`, per-input trace ids, `Agent.appendToActiveTurn` |
| `a325dcb0ea` | Step 5 on the server: native backend append; AR-002 cancel under the root-shutdown fence |
| `a21a83e00a` | Stale comment on the response stop error |
| `5b95529d66` | Docs: `agent_memory_design.md`, server `agent_execution.md`, `skill_update_notices.md` |
| `651551827b` | AC-012 test: a message taken with the turn input into a failing call |
| `00c6c1b56b` | IR-002, CRR-001 fixes CR-001..CR-006 (code and tests) |
| `7a6f74f053` | IR-002 docs: §8.2 size refusal without compaction; TESTING.md dependent contract suites |
| `1a8b6f3cb7` | IR-002: a server unit test still called the removed `ingestToolIntent` (found by IMP-26/IMP-27) |
| `4cbd4ea9b1` | IR-002: loop test for compaction on with no token budget (mutation M19 survived without it) |
| `5a76876c70` | IR-002: longer turn-end waits for the seeded size-refusal loop tests (timed out once in a loaded batch) |
| `cad6c0be93` | IR-003, CRR-002 CR-007: unused imports removed from `memory-manager.ts` and `agent-worker.ts` |
| `a3afdbeb06` | IR-004, DR-001 ESC-001: `createRawTraceId` (time + random UUID) for every native time-based raw-trace id; same-millisecond loop and unit tests; seeded loop tests back to the default wait |

What the code does now:

- **Estimate owner (Step 1).** `message-budget-strategy.ts` owns one request-size estimate: image units count
  1,600 tokens; the request overhead is the tool-schema estimate; the calibration scale is
  `max(1, (observed − overhead) / observed message estimate)` from the latest observation. The planner,
  builder, validator and summary-fit check all use the calibrated estimate. `projectRequestTokens(estimate,
  budget | null)` is the one request-size projection (scale 1 before the first observation); the boundary's
  hard-cap check and the refusal's planning size call it (CR-002). The planner computes
  `mandatory = system + protected + overhead + reserve`: `≥ input budget` → `cannot_fit`; `≥ target` →
  `no_recent`; otherwise `normal`.
- **Summary input bound (SR-005).** `transcriptCapacity = inputBudget − calibrated(summary prompt +
  TRANSCRIPT_FRAME_TEXT) − replacement reserve`. When the compactable units exceed it, the planner keeps the
  oldest prefix that fits (`partial`) and moves the rest to the retained recent units; the validator rejects a
  `partial` result that is not smaller than the context before (`partial_compaction_no_progress`). When the
  oldest prefix that fits has no raw-backed unit, `CompactionCannotFitError` names that unit ("the call and
  result of tool 'read_file'", "a user message", ...) and its cost, and `compactionCannotFitMessage` shows it.
- **Failure policy (Step 2).** Latest budget on every observation; `settleFailedAttempt` → `cannot_fit`, `held`
  (only `before_parent_request` with projected ≥ input budget) or `failed_continue` (growth gate). A Stop is not
  a failure. `retireTurn` drops the held turn's block and operation.
- **Request boundary (Step 3, completed by Step 5).** `LlmPhase.runRequestBoundary`: `prepareForRequest` →
  compaction step (projection = stored context + turn input + the intake's waiting inputs) → in one section a
  Stop does not cut, `takeInputsAndAssemble`: `inputIntake.take()`, `processInTurnInput` for each, append the
  turn input and every taken input whose raw trace was recorded, `assembleRequest(inputs, …)`; each claimed
  offer is settled in `finally`.
- **Accepted inputs on a failed call (Step 4a, REQ-013).** `assembleRequest` appends the inputs, then captures
  the checkpoint with `acceptedInputs` (message index + composed-user constituent indexes,
  `accepted-input-media.ts`). `restoreLlmRequestRecoverySnapshot(snapshot, { acceptedInputMedia })` replaces
  each accepted input with a copy without its image/audio/video (`'drop'`, the default) or keeps it (`'keep'`).
  Role, content, metadata and provenance are unchanged; in a merged message only that input's media ranges go.
- **Size refusal (Step 4, DS-005).** `classifyContextLengthRefusal` (Anthropic, Gemini, OpenAI wordings and
  codes, nested messages; prompt/limit counts when given; the `context_window_exceeded` finish via its coded
  error). `LlmPhase.settleFailed` restores with `'keep'`, calls `requestAfterSizeRefusal` (observed size =
  refusal's N, else M + 1, else window + 1, never below the calibrated projection) and returns `size_refused`
  with `compactionRequested`. `AgentTurnRunner` resends once only when a compaction was requested; with none
  (compaction off, or no token budget because the model's context window is unknown) it ends the turn at once
  (CR-004). A second refusal in a row ends the turn the same way: `LLM_CONTEXT_WINDOW_EXCEEDED` and
  `contextTooLongMessage` ("… (13,000 tokens > 12,000) …" when sizes are known). A tool step or a compaction
  block resets the count. The context-window stop's own error text is now an internal description (CR-005).
- **In-turn intake (Step 5, DS-006).** `TurnInputIntake` per `AgentTurn`: `offer` (pending) → `take`
  (claimed) → `settleClaimed` (`taken` when the input's raw trace was recorded against its
  `UserMessageReceivedEvent`, else `refused: turn_ended`); `close(reason)` refuses pending and later offers,
  never claimed ones. Closers: `AgentTurn.interrupt` / `settle` (`turn_ended`), `AgentRuntime.stop()`
  (`runtime_stopped`, before shutdown). `AgentRuntime.appendToActiveTurn` refuses `runtime_stopped` when the
  worker is not running and `turn_not_active` on a mismatch or settled turn.
- **Server (Step 5).** `AutoByteusAgentRunBackend`: `activeTurnAppend: "supported"`; an append dispatch publishes
  the pending system instruction, then calls `agent.appendToActiveTurn`; `taken` → `{ forwarded: true,
  turnId }`; `refused` → `{ forwarded: false, code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT", message: "Turn
  '<id>' ended before it took this message.", turnId: null, undeliveredRetryAsStart: true }`.
  `AgentRunInputAdmissionState.applyDispatchResult` cancels an undelivered input under the root-shutdown fence
  (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`, AR-002), sharing `cancelUnforwarded` with the fence.
- **Server/contracts/web (Step 2 removal list).** `CompactionRecoveryBlockDto.position` → `heldTurnId`; the
  next-turn recovery dispatch machinery and the `delivery` result field are removed (unchanged since the
  Steps 1-3 handoff).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the change spans the native loop, memory, the native runtime API, server dispatch and admission, and a contract; concurrency between offers, Stop and turn end.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` (the deviations below stay within the reviewed design's rules)

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Threshold compaction runs at the next request boundary of the same turn | `llm-phase.ts` `runRequestBoundary` → `llm-phase-compaction.ts` `executeBeforeRequest` → `pending-compaction-executor.ts` | Done (AC-001) |
| UC-002 | A tool step that would exceed the input budget compacts first | `llm-phase-compaction.ts` `projectNextRequest` → `requestHardCapCompaction` | Done; the projection counts the waiting inputs (test "waiting messages count toward the boundary projection") |
| UC-003 | Plans use numbers consistent with the provider count | `message-budget-strategy.ts`, planner, builder, validator, summary ports | Done (AC-004) |
| UC-004 | A failure whose next request fits continues the turn | coordinator `failed_continue`; gate `failed_awaiting_growth` | Done (AC-006) |
| UC-005 | Hard cap + failure holds the turn; user retry re-plans; infeasible → cannot-fit message; history too large for one summary → `partial` | coordinator `held`/`cannot_fit`; planner `partial` (SR-005); `turn-failure-messages.ts` | Done (AC-005, AC-007, SR-005 loop test) |
| UC-006 | Provider size refusal → hard-cap compaction → resend once → else the size message | `context-length-refusal.ts` → `LlmPhase.settleFailed` → `requestAfterSizeRefusal` (returns whether it requested; `size_refused.compactionRequested`); `AgentTurnRunner` resends only when requested and at most once (`consecutiveSizeRefusals`) | Done (AC-003; AC-012 refusal half; CR-004: no compaction requested ends the turn at once) |
| UC-007 | A message during a tool call is in the turn's next request | server `claimNext` → backend `appendToActiveTurn` → `AgentRuntime.appendToActiveTurn` → `TurnInputIntake.offer` → `takeInputsAndAssemble` | Done (AC-008 ts + server integration) |
| UC-008 | Agent and user messages alike | same path; `SenderType.AGENT` and `USER` | Done (AC-008: both, in order, once each) |
| UC-009 | Several messages: one dispatch at a time, each at the first boundary after its offer | server `activeInputDispatch` unchanged; intake FIFO | Done (intake order unit test; AC-008 two offers) |
| UC-010 | Offer pending at the turn's end → refused → requeued → next turn | `AgentTurn.settle` → `close('turn_ended')` → backend undelivered → `applyDispatchResult` `notInto` requeue | Done (AC-010 ts; server "refused because a Stop ended it starts the next turn") |
| UC-011 | Boundary order: compaction, then take | `runRequestBoundary` then `takeInputsAndAssemble` | Done (AC-008 summary-then-messages test; mutation M14) |
| UC-012 | Stop during a mid-turn compaction: stopped, nothing applied; waiting message refused; Stop while taken offers are processed: they finish, taken | abortable compaction step; `AgentTurn.interrupt` closes the intake; non-abortable take section with `finally` settle | Done (AC-010 Stop tests; "Stop while a taken message is processed") |
| UC-013..UC-015 | Passing through | — | Existing suites (Checks Run) |
| UC-016 | Terminate / Team stop / server stop with an offer pending → cancelled; runtime stop → `runtime_stopped` | `fenceForRootShutdown` + `applyDispatchResult` AR-002; `AgentRuntime.stop()` closes the intake | Done (server AR-002 integration + unit; ts `runtime_stopped` test) |
| REQ-013 | Accepted inputs of a failed call stay as text; media kept only for a size refusal | `accepted-input-media.ts`, `llm-request-recovery.ts`, `llm-request-assembler.ts` | Done (AC-012: turn input alone, and turn input + taken message in one call) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-ts/src/memory/compaction/` (estimate, budget, planner incl. `partial`, builder, validator, executor, gate)
- `autobyteus-ts/src/memory/models/raw-trace-item.ts` (`createRawTraceId`, IR-004), `raw-trace-ingestion.ts`, `store/run-memory-file-store.ts`
- `autobyteus-ts/src/memory/accepted-input-media.ts` (new), `llm-request-recovery.ts`, `memory-manager.ts`, `memory-manager-compaction-coordinator.ts`
- `autobyteus-ts/src/llm/errors/context-length-refusal.ts` (new)
- `autobyteus-ts/src/agent/turn-input-intake.ts` (new), `agent-turn.ts`, `agent.ts`, `runtime/agent-runtime.ts`, `pipelines/agent-input-pipeline.ts`, `input-processor/memory-ingest-input-processor.ts`
- `autobyteus-ts/src/agent/loop/llm-phase.ts`, `llm-phase-compaction.ts`, `agent-turn-runner.ts`, `turn-failure-messages.ts`; `src/agent/llm-request-assembler.ts`
- `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.ts`, `input/agent-run-input-admission-state.ts` (+ Steps 1-3 server files)
- Docs: `autobyteus-ts/docs/agent_memory_design.md` §3, §8, §8.2; `autobyteus-server-ts/docs/modules/agent_execution.md`, `skill_update_notices.md`

## Important Assumptions

Steps 1-3 (unchanged): the finalized size excludes the overhead (counted once, in the validator); the
summary-fit overhead is the estimate of the tools actually sent; no disabled gate on
`requestHardCapCompaction`; `cannot_fit` ends the turn as a final error answer.

Design deviations and refinements decided during implementation (each keeps the reviewed rule):

1. **Step 4a, merged messages.** The design assumed a plain append never merges messages. The
   `WorkingContextFinalizer` does merge adjacent user messages into a `composed_user` message with media ranges
   per constituent. The snapshot therefore records each accepted input as message index + constituent indexes,
   and the helper removes only that input's media ranges and recomputes the rest. A message without composed
   provenance loses all its media. Test: "an input merged into an earlier user message loses only its own media".
2. **Step 5, only recorded inputs are sent.** The input pipeline swallows processor errors, so a taken input
   whose trace memory did not record could otherwise be sent and refused (and then started again: a duplicate).
   The boundary appends only in-turn inputs with recorded trace ids; the rest are refused. Test: "a taken
   message memory could not record is refused and not sent". A taken input whose request assembly then throws
   stays `taken` (its trace is the turn's), finished by the turn's failed terminal.
3. **`context_window_exceeded` finish is a size refusal.** Its coded error goes through `settleFailed` and the
   classifier, so it is handled like a provider error refusal: compacted and resent once when a compaction
   can be requested (design DS-005 names provider refusals; this finish is the same fact). Accepted in CRR-001.
4. **Second refusal code.** The size message carries `LLM_CONTEXT_WINDOW_EXCEEDED`, the existing code for this
   condition.
5. **Withdrawn in IR-002 (CR-004).** IR-001 resent a size refusal even when no compaction could be requested;
   REQ-003 says the turn ends then. The turn now ends at once with the size message. Its text keeps the
   approved REQ-003 wording ("Compacting it did not free enough room"), as CRR-001 asked, although no
   compaction ran in this branch; the Solution Designer may reword it.
6. **AR-002 for an undelivered start too.** Under the root-shutdown fence, any input a backend proves
   undelivered is cancelled, not only appends, since nothing may start after the fence.
7. **Per-input trace ids.** The processor records trace ids against its triggering event (`WeakMap` on the
   turn), for the turn input and in-turn inputs alike; `LlmRequestAssemblyIdentity` no longer carries them.

## Known Risks

- **Base:** delivery merged `origin/personal` `526161cb80` (autobyteus-88) as `479c19d9c0`; IR-004 is on top of it.
- **Raw-trace ids (IR-004).** Native traces with a time-based id now carry a random UUID. The tool call and
  result traces keep `rt_<ms>_<turnId>_<toolCallId>_call|_result` and the interrupted-call repair keeps
  `rt_recovery_…`: each is written once per tool call, so it cannot repeat. No code reads an id's shape (searched
  `autobyteus-ts`, server and web `src`); existing ids on disk stay valid.
- **After-final compaction is not in the turn's abortable scope** (as on the base): a Stop then waits for the
  summary request to honour the abort signal, which real providers do.
- **A single input larger than the input budget** is sent, refused, compacted (history only), resent, refused
  again, and ends the turn with the size message. It is not split or shortened (out of scope). With
  compaction off or no token budget, the first refusal ends the turn with the same message (CR-004).
- **Partial compaction residual bound.** The transcript estimate is conservative against the rendered
  transcript (probe: compacted cost ≈ 17,279 vs rendered ≈ 12,234 for 700 small tool calls); the planner
  residual-risk test pins the bound at scales 1, 1.3 and 2.5.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: refactor + behavior change
- Reviewed root-cause classification: `Missing Invariant` and `Ownership Overlap`
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes` (one estimate owner; one boundary owner; one intake owner per turn)
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the local tool-schema estimate in `llm-phase-summary-port.ts` was removed in favour of the shared one.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (the native "append unsupported" branch and its test are removed)
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (next-turn recovery, turn-admission policy, `claimFirstMatching`, `didCompact`, `isTurnContinuation`, `minRecentNaturalUnits`, `delivery`, uncertain recovery dispatch, `inputRawTraceIds` on the assembly identity; IR-002: `requirePending`, `getPendingCompactionRequest`, `ingestToolIntent`, `ingestToolResult`, `projectWithLatestCalibration`, `contextWindowExceededMessage`, and the coordinator's `getPending`, which lost its only product caller with `getPendingCompactionRequest`; IR-003 (CR-007): the unused imports `PendingCompactionRequest` and `OPERATION_BOUNDARY_TRACE_TYPE` in `memory-manager.ts` and `ShutdownRequestedEvent` in `agent-worker.ts`. A `--noUnusedLocals --noUnusedParameters` sweep of every touched `src` file in `autobyteus-ts` and the server is now empty: IMP-33)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (`LlmRequestRestoreOptions` replaces the provenance type; `AcceptedRequestInput` is two fields)
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Effective non-empty lines: `memory-manager.ts` 489 (base 499), `agent-run-input-admission-state.ts` 487 (base 491), server `agent-run.ts` 472 (base 500), `llm-phase.ts` 468, `memory-manager-compaction-coordinator.ts` 387, backend 385, `llm-phase-compaction.ts` 297. Largest deltas: coordinator 170, `llm-phase.ts` 155, `llm-phase-compaction.ts` 149 changed lines.
- Notes: FU-001 counted total lines; by the 500 effective-line rule all files are under the limit.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes` (stored shapes unchanged; the recovery snapshot, intake and block are live only; a restore persists the working context as before)

## Environment Or Dependency Notes

- pnpm from `/tmp/sm-bin`; `NODE_ENV=production` in the shell (install with `env -u NODE_ENV`).
- Server tests need `pnpm -C autobyteus-server-ts prepare:source` first.
- No real provider keys were used; every model is scripted.

## Checks Run

Evidence in `evidence/` of the ticket folder; each file has a header (check id, command, commit, environment,
date). Environment for all: Linux container (root), pnpm 10.28.2, scripted LLMs, no provider keys. IMP-01..IMP-12
are the Steps 1-3 round; the rows that later changes reached were rerun as IMP-09b and IMP-13..IMP-22.
IMP-23..IMP-32 are the IR-002 round (CRR-001 fixes); they supersede IMP-09b, IMP-11 and IMP-13..IMP-21. No web
source or web spec changed in IR-002, so IMP-22 is reused. IMP-33 and IMP-34 are the IR-003 round (CR-007, imports
only): the other IR-002 rows still hold. IMP-35..IMP-40 are the IR-004 round (ESC-001), on the merged branch; they
follow delivery's rerun plan (`release-deployment-report.md`, Initial Delivery Integration Refresh): its steps
01-06 and 08-15 at `479c19d9c0` stand for every file the fix does not touch; the fix's reach is rerun here.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-08 | the failing autobyteus-ts and server files on a base worktree | `3c3c1dc497` | as above | — | — | Same failures on base | `IMP-08-base-autobyteus-ts-failures.log`, `IMP-08b-base-server-unit-failures.log` | base failure lists |
| IMP-09b | Steps 1-3 mutations M1..M6 rerun: no `cannot_fit`; every failure holds; no boundary compaction; no calibration; no growth gate; server dispatches while blocked | `651551827b` | as above | planner, coordinator, boundary, estimate, server gate | AC-001, AC-004..AC-007 | Pass (every mutation caught) | `IMP-09b-mutation-checks-steps-1-3-final.log` | every `== M*` line `exit=1` |
| IMP-11 | `pnpm -C autobyteus-agent-presentation-contracts test`; `pnpm check:contract-dist` | `12516feb7f` | as above | contract + 3 dists | — | Pass (reused: no contract change after) | `IMP-11-contracts.log` | `PASS: the tracked dist/ of 3 contract packages matches their source.` |
| IMP-13 | `pnpm -C autobyteus-ts test` | `5b95529d66` | as above | whole library | AC-011 | Pass (failures not caused: IMP-13b, IMP-08) | `IMP-13-autobyteus-ts-suite-final.log`, `IMP-13b-isolated-reruns.log` | `Tests  11 failed \| 2603 passed`; failing files = LM Studio, run-bash/pty as root (base), MCP wrong-token and memory flows pass alone |
| IMP-14 | `pnpm -C autobyteus-web typecheck`; web guards | `5b95529d66` | as above | web + cross-package tests over server `src` | — | Pass | `IMP-14-web-typecheck-final.log`, `IMP-14b-web-guards-final.log` | `[typecheck] PASS`; three `exit=0` |
| IMP-15 | `scripts/check_secrets.sh 3c3c1dc497..HEAD` | `651551827b` | as above | 20 branch commits | — | Pass | `IMP-15-secrets-scan-final.log` | `secret gate: PASS (no secrets found)` |
| IMP-16 | `tsc --noEmit` in `autobyteus-ts` | `5b95529d66` | as above | all of `autobyteus-ts` | — | Pass | `IMP-16-autobyteus-ts-tsc-final.txt` | `errors: 202` (base 204, IMP-01), `errors in src/: 0` |
| IMP-17 | `pnpm -C autobyteus-server-ts typecheck` (baseline shrunk 870 → 869 in `a325dcb0ea`) | `5b95529d66` | as above | server `src` + tests | — | Pass | `IMP-17-server-typecheck-final.log` | `[typecheck] PASS`, `production errors: 0` |
| IMP-18 | `pnpm -C autobyteus-server-ts test:unit` | `a325dcb0ea` | as above | whole server unit suite | AC-011, AR-002 | Pass (5 failing files fail on base: IMP-08b) | `IMP-18-server-unit-suite-final.log` | `Tests  5 failed \| 10213 passed` |
| IMP-19 | `pnpm -C autobyteus-server-ts test:integration` | `a325dcb0ea` | as above | server integration incl. `autobyteus-active-turn-append.integration.test.ts` (real native runtime + `AgentRun`) | AC-008, AC-010, UC-016 | Pass | `IMP-19-server-integration-suite-final.log` | `Tests  598 passed \| 73 skipped` |
| IMP-20 | 14 mutations: M15 no `partial`; M16 no media strip; M17 checkpoint before append; M7 no classification; M8 refusal drops media; M9 resend limit 3; M10 all offers taken; M11 no peek in projection; M12 unrecorded input sent; M13 settle only on success; M14 take before compaction; S1 no AR-002; S2 append unsupported; S3 refusal not undelivered | `651551827b` | as above | planner, recovery, assembler, `llm-phase.ts`, runner, intake, admission state, backend | SR-005, AC-003, AC-008, AC-010, AC-012, UC-016 | Pass (every mutation caught) | `IMP-20-mutation-checks-steps-4-5.log` | each `== ` line `exit=1` |
| IMP-21 | loop file + intake unit tests | `651551827b` | as above | loop, boundary, intake, recovery | SR-005, AC-003, AC-008, AC-010, AC-012 | Pass | `IMP-21-loop-and-intake-final.log` | `Tests  41 passed (41)` |
| IMP-22 | the 3 web specs this ticket changed (`NUXT_TEST=true`) | `651551827b` | as above | web fixtures (`heldTurnId`) | AC-007 | Pass | `IMP-22-web-changed-specs.log` | `Tests  24 passed (24)` |
| IMP-23 | `pnpm -C autobyteus-ts test` | `7a6f74f053` | as above | whole library | AC-011 | Pass (failures not caused: IMP-23b, IMP-08) | `IMP-23-autobyteus-ts-suite-r2.log`, `IMP-23b-memory-flows-alone-r2.log` | `Tests  9 failed \| 2613 passed`; failing files = LM Studio flows, run-bash/isolated-pty as root (base, IMP-08), memory flows pass alone |
| IMP-24 | `tsc --noEmit` in `autobyteus-ts` | `7a6f74f053` | as above | all of `autobyteus-ts` | — | Pass | `IMP-24-autobyteus-ts-tsc-r2.txt` | `errors: 202`, `errors in src: 0` |
| IMP-25 | the 3 contract package suites; `pnpm check:contract-dist` | `7a6f74f053` | as above | contracts incl. `compaction-input-state.test.mjs` (CR-001) | AC-007 | Pass | `IMP-25-contracts-r2.log` | `# pass 24`, `# pass 38`, `# pass 11`; dist `PASS` |
| IMP-26 | `pnpm -C autobyteus-server-ts typecheck` | `4cbd4ea9b1` | as above | server `src` + tests | — | Pass (the first run at `7a6f74f053` failed on a missed `ingestToolIntent` caller, fixed in `1a8b6f3cb7`) | `IMP-26-server-typecheck-r2.log` | `[typecheck] PASS`, `production errors: 0`, baseline 869 |
| IMP-27 | `pnpm -C autobyteus-server-ts test:unit` | `7a6f74f053` | as above | whole server unit suite | AC-011, AR-002 | Pass after IMP-27b (6 failing files fail on base: IMP-08b; `stopped-tool-call-read-back` fixed in `1a8b6f3cb7`) | `IMP-27-server-unit-suite-r2.log`, `IMP-27b-server-fixed-file-and-agent-execution-r2.log` | `Tests  9 failed \| 10209 passed`; IMP-27b `Tests  2092 passed` |
| IMP-28 | `pnpm -C autobyteus-server-ts test:integration` | `7a6f74f053` | as above | server integration incl. compaction recovery (CR-006) and active-turn append | AC-008, AC-010, UC-016 | Pass | `IMP-28-server-integration-suite-r2.log` | `Tests  598 passed \| 73 skipped` |
| IMP-29 | `pnpm -C autobyteus-web typecheck`; web guards | `7a6f74f053` | as above | web + cross-package tests over server `src` | — | Pass | `IMP-29-web-typecheck-guards-r2.log` | `[typecheck] PASS`; three `exit=0` |
| IMP-30 | every mutation of IMP-09b and IMP-20 rerun, plus M18 runner resends without a requested compaction, M19 refusal claims a compaction without a token budget, M20 projection ignores the calibration | `5a76876c70` | as above | planner, coordinator, boundary, estimate/projection, recovery, assembler, `llm-phase.ts`, runner, intake, server gate and backend | AC-001, AC-003..AC-008, AC-010, AC-012, CR-002, CR-004 | Pass (23 mutations, every one caught) | `IMP-30-mutation-checks-r2.log` | each `== ` line `exit=1` |
| IMP-31 | `npx vitest run` loop, runner, intake, projection, planner, output-limit flow, `tests/unit/{agent,memory,llm}`, `tests/integration/memory` | `5a76876c70` | as above | the files IR-002 changed or that cover them | AC-001, AC-003, AC-008, AC-010, AC-012, CR-002..CR-004 | Pass | `IMP-31-autobyteus-ts-focused-r2.log` | `Tests  1576 passed (1576)` |
| IMP-32 | `scripts/check_secrets.sh 3c3c1dc497..HEAD` | `5a76876c70` | as above | every branch commit | — | Pass | `IMP-32-secrets-scan-r2.log` | `secret gate: PASS (no secrets found)` |
| IMP-33 | `tsc --noEmit --noUnusedLocals --noUnusedParameters` filtered to the `src` files the branch touched (`autobyteus-ts` with `tsconfig.json`, server with `tsconfig.build.json`) | `cad6c0be93` | as above | 38 `autobyteus-ts` and 8 server touched files | CR-007 | Pass (before the fix it listed exactly the three CR-007 names) | `IMP-33-unused-names-sweep-r3.log` | both `hits in touched files: 0` |
| IMP-34 | `tsc --noEmit` in `autobyteus-ts`; `npx vitest run tests/unit/memory tests/unit/agent` + loop + `tests/integration/memory` | `cad6c0be93` | as above | `memory-manager.ts`, `agent-worker.ts` and their callers | CR-007 | Pass | `IMP-34-autobyteus-ts-tsc-and-focused-r3.log` | `errors: 202`, `errors in src: 0`; `Tests  969 passed (969)` |
| IMP-35 | 2 mutations: M21 user trace id without a unique part; M22 `appendRawTrace` default id per turn and type only | `a3afdbeb06` | as above | `raw-trace-ingestion.ts`, `memory-manager.ts` | ESC-001 (AC-008, AC-012, REQ-006/007) | Pass (both caught; the new tests also fail on the unfixed source) | `IMP-35-mutation-checks-r4.log` | each `== ` line `exit=1` |
| IMP-36 | delivery step 07 batch: the 44 own `autobyteus-ts` spec files + 3 incoming + `raw-trace-id.test.ts`, twice | `a3afdbeb06` | as above | loop, intake, memory, compaction, tool phase | ESC-001, AC-001..AC-012 (scripted) | Pass | `IMP-36-ts-own-batch-r4-run1.log`, `-run2.log` | `Tests  451 passed \| 6 skipped (457)` both runs |
| IMP-37 | `agent-loop-event-sequence.test.ts` five times, seeded tests at the default 10 s wait | `a3afdbeb06` | as above | the seeded size-refusal tests delivery saw stall + the new ESC-001 test | ESC-001, AC-012 | Pass | `IMP-37-loop-file-5x-r4.log` | `Tests 41 passed (41)` ×5 |
| IMP-38 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `autobyteus-ts` `tsc --noEmit`; unused-name sweep of the 4 changed `src` files | `a3afdbeb06` | as above | all three packages | — | Pass | `IMP-38-typechecks-r4.log` | two `[typecheck] PASS` (869 / 85 baselines), `errors: 202`, `errors in src: 0`, `unused names in changed files: 0` |
| IMP-39 | delivery step 10's 13 own server files + `tests/unit/agent-memory`, `tests/unit/run-history`, `tests/agent-work-journal` | `a3afdbeb06` | as above | server code that reads native raw traces | ESC-001 | Pass | `IMP-39-server-own-and-trace-readers-r4.log` | `Tests  925 passed \| 4 skipped (929)` |
| IMP-40 | `scripts/check_secrets.sh 3c3c1dc497..HEAD` | `a3afdbeb06` | as above | every branch commit | — | Pass | `IMP-40-secrets-scan-r4.log` | `secret gate: PASS (no secrets found)` |

Superseded and kept for history: IMP-01..IMP-07, IMP-09, IMP-10, IMP-12; and, by IMP-23..IMP-32, the round-1 rows
IMP-09b, IMP-11, IMP-13..IMP-21 above.

- Base merged this round: `No` by implementation; IR-004 is on delivery's merge `479c19d9c0` (`origin/personal` `526161cb80`). Rerun plan after that merge: delivery's (see above); the fix's reach was rerun as IMP-35..IMP-40. Not rerun because the fix does not reach them: contract suites and `check:contract-dist`, server architecture folder, built-server E2Es (LT90 live, AJT, NAT), `scripts/tests`
- Not run, and why: AC-002 and AC-009 (built server, live provider: API/E2E); server E2E `pnpm test:e2e` (API/E2E per `TESTING.md`); `test:nuxt`, `test:conversation-order` and the phone probe (no web source changed); the LM Studio suites (no LM Studio here)

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: the web change is test fixtures only (`position` → `heldTurnId`); no rendered surface changed.

## Downstream Coverage Hints / Suggested Scenarios

- Live provider size refusal (Anthropic "prompt is too long", OpenAI `context_length_exceeded`): the turn
  compacts and resends once; the classifier's wording list comes from provider docs, not live calls.
- Built server, native agent in a team: a teammate's message during a long `run_bash` reaches the same turn
  (UI shows it in that turn); a message during the final answer starts the next turn.
- Team stop while a teammate message waits: the message is cancelled, no new turn.
- Image input on a request that fails with a provider error: the next turn still sees the text, not the image.
- Hard cap with a long tool loop (designer-shaped history): `partial` compaction runs and the turn goes on.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-002 and AC-009 (built server, live provider) are left to API/E2E, with the scenarios above.
