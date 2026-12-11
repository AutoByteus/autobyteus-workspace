# Implementation Revision Record — autobyteus-90

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 pass; ARCH-REV-004 pass (SR-005, SR-006); SR-007 | N/A | `Initial Baseline` | SR-002, SR-004..SR-007, ARCH-REV-003, ARCH-REV-004 | Steps 1-5, SR-005 and Step 4a implemented; CRR-001 failed it (Local Fix) |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail, 9.2) | CR-001..CR-006 | `Local Fix` | CRR-001; SR-007; ARCH-REV-004 | All six fixed; CRR-002 resolved them and found CR-007 |
| IR-003 | Code Reviewer, `code-review-report.md`, CRR-002 (Fail, 9.8) | CR-007 | `Local Fix` | CRR-002; SR-007 | Unused imports removed; CRR-003 Pass (10/10), on to API/E2E |
| IR-004 | Delivery Engineer, `release-deployment-report.md` (Escalation), DR-001 (Blocked) | ESC-001 | `Local Fix` | DR-001; CRR-003; API-REV-002; SR-007 | Unique raw-trace ids; same-millisecond tests; CRR-006 Pass (10/10), on to API/E2E |

## Revision Entries

### IR-001 — Boundary compaction with a calibrated estimate, partial plans, accepted inputs, size refusal and in-turn input (Steps 1-5)

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-003 (pass, 10/10) and ARCH-REV-004 (pass, 9.95, SR-005 and SR-006); `/solution_designer` SR-007 (wording: the design depends on no other ticket)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented and checked. Code commits `12f8bcf506`, `61e4cd1342`, `74afc5942d`, `12516feb7f` (Steps 1-3), `77c95d23cc` (SR-005), `d4a5aea418` (Step 4a), `b898061c3e` (Step 4), `4aa5f5cc9c` and `a325dcb0ea` (Step 5), `a21a83e00a` (comment), `651551827b` (AC-012 test); docs `5b95529d66`
- Related solution revision IDs: SR-002 (requirements), SR-004 (design), SR-005, SR-006 (REQ-013, AC-012), SR-007
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation of the design; the round paused after Steps 1-3 while SR-005..SR-007 were decided, then continued in the same round
- Approved behavior or requirement IDs affected: UC-001..UC-012, UC-016; REQ-001..REQ-013; AC-001, AC-003..AC-008, AC-010, AC-012 (AC-002, AC-009: API/E2E)
- Implementation delta: see `implementation-handoff.md` "Current Implementation Summary"; design deviations and refinements in "Important Assumptions" (merged-message media in Step 4a; only recorded in-turn inputs are sent; the `context_window_exceeded` finish is a size refusal; `LLM_CONTEXT_WINDOW_EXCEEDED` for the size message; resend without compaction; AR-002 for undelivered starts too; per-input trace ids)
- Changed files or areas: `autobyteus-ts/src/memory/compaction/*`, `memory-manager*.ts`, `llm-request-recovery.ts`, `accepted-input-media.ts` (new), `llm/errors/context-length-refusal.ts` (new), `agent/turn-input-intake.ts` (new), `agent-turn.ts`, `agent.ts`, `runtime/agent-runtime.ts`, `pipelines/agent-input-pipeline.ts`, `memory-ingest-input-processor.ts`, `agent/loop/*`, `llm-request-assembler.ts`, native runtime/worker/scheduler/inbox; server `agent-execution` recovery gate, `agent-run.ts`, termination, admission state, AutoByteus backend; presentation contract (`heldTurnId`) and dists; web test fixtures; `agent_memory_design.md`, server `agent_execution.md`, `skill_update_notices.md`, `agent_memory.md`
- Local validation and result: see `implementation-handoff.md` "Checks Run" (IMP-09b, IMP-13..IMP-22: suites, typechecks, guards, secrets scan, 20 mutations all caught)
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: the branch is not updated with `personal`; after-final compaction is outside the turn's abortable scope (as on base); a single input above the input budget ends the turn with the size message; see "Known Risks"

### IR-002 — CRR-001 local fixes: size refusal without compaction, one projection owner, dead members, stale contract test

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (commit `045d64c8ae`), CRR-001 (Fail, 9.2/10)
- Triggering finding IDs: CR-001, CR-002, CR-003, CR-004, CR-005, CR-006
- Classification: `Local Fix`
- Prior authoritative result: IR-001, failed in CRR-001
- Current authoritative result: fixed and checked. Code commits `00c6c1b56b`, `1a8b6f3cb7`, `4cbd4ea9b1`, `5a76876c70` (test waits); docs `7a6f74f053`
- Related solution revision IDs: SR-007 (unchanged basis)
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the code review's Local Fix findings
- Approved behavior or requirement IDs affected: REQ-003 / UC-006 (CR-004); DS-001 one estimate owner (CR-002); contract S-04 test (CR-001)
- Implementation delta:
  - CR-004: `LlmCallCompaction.requestAfterSizeRefusal` returns whether it requested a compaction; `size_refused` carries `compactionRequested`; `AgentTurnRunner` ends the turn at once with the size message when none was requested (compaction off, or no token budget). Handoff deviation 5 is withdrawn. `output-limit-recovery-flow.test.ts` now expects one request; new loop tests for compaction off and for compaction on without a token budget; the two IR-001 tests that relied on the resend without compaction (AC-012 refusal half; a taken message resent once) now run with compaction and a seeded history the refused size matches.
  - CR-002: `projectRequestTokens(estimate, budget | null)` in `message-budget-strategy.ts` is the one projection; `llm-phase-compaction.ts` calls it for the boundary hard-cap check and the refusal planning size; `projectWithLatestCalibration` removed; new `request-size-projection.test.ts`.
  - CR-003: removed `requirePending`, `getPendingCompactionRequest`, `ingestToolIntent`, `ingestToolResult`, and the coordinator's `getPending` (its only product caller was `getPendingCompactionRequest`). Test callers (11 autobyteus-ts files, 1 server file) use `ingestToolIntents` / `ingestToolResults`, `hasPendingCompaction()`, `getPendingGate()` and `captureState()`.
  - CR-001: `autobyteus-collaboration-stream-contracts/tests/compaction-input-state.test.mjs` builds `heldTurnId`, drops the `next_turn` case, and checks that the retired `position` field is rejected. TESTING.md: a contract source change also runs the dependent contract packages' suites.
  - CR-005: the context-window stop error is an internal description in `llm-phase.ts`; `contextWindowExceededMessage` removed.
  - CR-006: `AgentRunCompactionRecovery.authorize` reconciles once after the authorization, with a comment that is true now.
- Changed files or areas: `autobyteus-ts/src/agent/loop/{agent-turn-runner,llm-phase,llm-phase-compaction,turn-failure-messages}.ts`, `src/memory/{memory-manager,memory-manager-compaction-coordinator}.ts`, `src/memory/compaction/message-budget-strategy.ts`; server `agent-run-compaction-recovery.ts`; tests listed above; `autobyteus-ts/docs/agent_memory_design.md` §8.2; `TESTING.md`
- Local validation and result: `implementation-handoff.md` "Checks Run", IMP-23..IMP-32 (suites, typechecks, contracts, guards, secrets scan; 23 mutations incl. new M18-M20 all caught). The first server typecheck and unit run found a missed caller of the removed `ingestToolIntent`, fixed in `1a8b6f3cb7`
- Next recipient or routing: `/code_reviewer` (targeted delta review)
- Remaining limitations or risks: the size message keeps the approved REQ-003 wording "Compacting it did not free enough room" also when no compaction ran; the branch is not updated with `personal`

### IR-003 — CRR-002 local fix: unused imports in touched files

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (commit `32514ac7de`), CRR-002 (Fail, 9.8/10)
- Triggering finding IDs: CR-007
- Classification: `Local Fix`
- Prior authoritative result: IR-002; CRR-002 resolved CR-001..CR-006 and failed on CR-007
- Current authoritative result: fixed and checked. Code commit `cad6c0be93`
- Related solution revision IDs: SR-007 (unchanged basis)
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-001, CRR-002
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the code review's Local Fix finding (Core Principle 17)
- Approved behavior or requirement IDs affected: none (imports only; no behavior change)
- Implementation delta: removed the imports `type PendingCompactionRequest` (its reader went in IR-002; the `export type` re-export stays) and `OPERATION_BOUNDARY_TRACE_TYPE` from `autobyteus-ts/src/memory/memory-manager.ts`, and `ShutdownRequestedEvent` from `autobyteus-ts/src/agent/runtime/agent-worker.ts`
- Changed files or areas: the two files above
- Local validation and result: `implementation-handoff.md` "Checks Run", IMP-33 (unused-name sweep of every touched `src` file in `autobyteus-ts` and the server: empty; before the fix it listed the three names) and IMP-34 (tsc 202, 0 in `src`; focused memory/agent tests 969/969)
- Next recipient or routing: `/code_reviewer` (targeted delta review of CR-007); CRR-003 passed it (10/10) and sent the package to `/api_e2e_engineer`
- Remaining limitations or risks: as IR-002 (REQ-003 wording when no compaction ran; 20 s waits in the seeded loop tests, for API/E2E to watch; the branch is not updated with `personal`)

### IR-004 — DR-001 local fix: raw-trace ids written in one millisecond repeated

- Triggering role, report path, and round: `/delivery_engineer`, `release-deployment-report.md` (Escalation ESC-001) and `delivery-revision-record.md` DR-001 (Blocked), commit `b22790cb1a`; evidence `DEL-07*`, `DEL-16-seeded-test-stall/`, `DEL-17-same-millisecond-repro/`
- Triggering finding IDs: ESC-001
- Classification: `Local Fix`
- Prior authoritative result: IR-003, passed CRR-003 and API/E2E (API-REV-002); delivery blocked on ESC-001
- Current authoritative result: fixed and checked on the merged branch (`479c19d9c0`). Code commit `a3afdbeb06`
- Related solution revision IDs: SR-007 (unchanged basis)
- Related architecture-review revision IDs: ARCH-REV-004
- Related code-review revision IDs: CRR-001..CRR-003; CRR-004, CRR-005 (test code)
- Related API/E2E revision IDs: API-REV-001, API-REV-002
- Related delivery revision IDs: DR-001
- Why this implementation revision is recorded: a defect of this ticket found by delivery: the intake records several inputs at one request boundary (AC-008, AC-012), so two user traces made in one millisecond got the same id `rt_<ms>`, and every compaction selecting them failed ("Active raw traces contain duplicate ID"), holding the turn (REQ-006/REQ-007 forbid that stuck state)
- Approved behavior or requirement IDs affected: none changed; restores AC-008, AC-010, AC-012 and REQ-006/REQ-007 on that path
- Implementation delta: new `createRawTraceId(observedAtMs = Date.now())` in `memory/models/raw-trace-item.ts` (`rt_<ms>_<uuid>`), the one owner of time-based raw-trace ids. Used by `buildNativeUserMessageTrace` (was `rt_<ms>`: the defect), `buildNativeAssistantResponseTraces` (same shape before), `MemoryManager.appendRawTrace`'s default id (was `rt_<ms>_<turnId>_<traceType>`: two notice traces of one turn, as two taken inputs presented as notices make, could repeat it too) and the store's system-instruction trace (same shape before). Tool call/result traces and the interrupted-call repair keep their per-call ids (written once per call). Tests: new `tests/unit/memory/raw-trace-id.test.ts` (3); new loop test "both inputs recorded in the same millisecond keep distinct trace ids, so the compaction that selects them runs (ESC-001)" (delivery's DEL-17 case, durable: clock frozen from the boundary to the refused request); `run()` returns the turn id and takes a `beforeRelease` hook; the 20 s waits of `5a76876c70` return to the default 10 s (the stall was this defect, not load)
- Changed files or areas: `autobyteus-ts/src/memory/{models/raw-trace-item,raw-trace-ingestion,memory-manager}.ts`, `src/memory/store/run-memory-file-store.ts`; `tests/unit/memory/raw-trace-id.test.ts`, `tests/integration/agent/agent-loop-event-sequence.test.ts`
- Local validation and result: `implementation-handoff.md` "Checks Run", IMP-35..IMP-40: both mutations caught and the new tests fail on the unfixed source; delivery's step-07 batch 451/451 twice; loop file 41/41 five times at the default wait; three typechecks pass; server own + trace readers 925 passed; secrets scan passes
- Next recipient or routing: `/code_reviewer` (Large / High: source review); CRR-006 passed it (10/10) and sent it to `/api_e2e_engineer`
- Remaining limitations or risks: the REQ-003 wording point (IR-002) stands; the 20 s-wait risk of IR-002/CRR-002 is withdrawn
