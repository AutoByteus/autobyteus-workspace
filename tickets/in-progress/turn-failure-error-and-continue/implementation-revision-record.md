# Implementation Revision Record

Ticket: autobyteus-83 `turn-failure-error-and-continue`. Branch `codex/turn-failure-error-and-continue`, worktree
`/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`.

The current code and `implementation-handoff.md` remain authoritative. This record gives the initial baseline and, later,
one entry per implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, the approved package at `SR-008` (design review `ARCH-REV-005` Pass); first implementation handoff, resumed after the base refresh onto autobyteus-90 | N/A | `Initial Baseline` | `SR-001`..`SR-008`, `ARCH-REV-001`..`ARCH-REV-005`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | The full approved SR-008 scope is implemented and checked locally; ready for source review (Large / High) |
| IR-002 | Solution Designer's design change `SR-009` (the user's decision `DEC-020`, 2026-12-11: the failure record moves into the run's raw traces) and the Architecture Reviewer's `ARCH-REV-008` Pass on `SR-011`, which released the held server storage work | N/A | `Design Change` (rework of the storage; behavior unchanged) | `SR-009`, `SR-010`, `SR-011`; `ARCH-REV-006`..`ARCH-REV-008`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | A failed turn is a `turn_failure` raw trace written by the run's memory recorder and read back by turn id; the old file, recorder and store are removed; first handoff of the ticket to source review |

## Revision Entries

### IR-001 — The failed turn: one card, Error status, Continue, Switch model, "Show the full message"

- Triggering role, report path, and round: Solution Designer (`solution_designer`), the approved design package
  (`design-spec.md` at `SR-008`, `design-review-report.md` `ARCH-REV-005` Pass). Round 1. The Solution Designer cancelled an
  earlier scope narrowing on 2026-12-11 ("we are almost done right? If we are almost done, don't change"): the scope is the full SR-008.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-001`..`SR-008` (the design is `SR-008`; the requirements are at `SR-004`)
- Related architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-005` (the implementation follows the answers to ARCH-REV-001..004 as recorded in the design spec's SR-005..SR-008 sections)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: it is the first implementation handoff. The implementation was done by an earlier run of this role
  (steps 1-6 core, native kept input, Continue on three streams, the card), interrupted by a request to pause and then to
  resume on a refreshed base; this run carried it to the full scope: the merged base (`d7f2015d3f`, autobyteus-90), the picker,
  the shown preface, the checks and these documents.
- Approved behavior or requirement IDs affected: REQ-001..REQ-011; UC-001..UC-015; AC-001..AC-017.
- Implementation delta:
  - Step 1: the in-place runtime switch primitive and `LiveAgentRoots` (cause nullable).
  - Steps 2-3: one `TURN_FAILED` per failed turn from the lifecycle state; `turn_failures.jsonl` (`failure`, `closed`, `continued`) with its recorder and store; replay at the failed turn.
  - Step 4: `last_turn_failed` beside `status` on every status that reaches a client; the web's `displayedRunStatus`.
  - Step 5: `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams (`FailedTurnContinuation`, one continue per failure), the shared continue sentence, the `fallbackLaunchSuggestion` query; step 5a: a failed native call keeps its accepted input.
  - Step 5b (this run): `preface` on the input's row (`prefaceShownWithInput` rule in autobyteus-ts; live row, external-runtime recorder, native writer, replay, presentation and contract; the web's one `FullMessageToggle` on the person's message, notice rows and an agent's message).
  - Step 6: the web fold (`TurnFailureSegment`, `turnFailureHandler`), `TurnFailureSwitchPicker` over the product's `ChatModelMenu` fed by the node's runtimes reading, `continueFailedTurn`, phone rules, the demo build's failed-turn scenario, probes.
  - Step 7: glossary and module docs.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas".
- Local validation and result: see `implementation-handoff.md`, "Checks Run" (each row names its commit and evidence file in `evidence/`).
- Next recipient or routing: `Code Review` (Large / High), by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" and "Not run".

### IR-002 — A failed turn is a `turn_failure` raw trace (SR-009..SR-011)

- Triggering role, report path, and round: Solution Designer (`solution_designer`), the design change `SR-009` after the user's decision `DEC-020` (2026-12-11), revised by `SR-010` and `SR-011` after the architecture review (`design-review-report.md`, `architecture-review-revision-record.md`); released by the Architecture Reviewer's `ARCH-REV-008` Pass on `SR-011`. Round 2 of implementation (the first handoff of the ticket to review).
- Triggering finding IDs: N/A (design change; the review findings `AR-014`..`AR-016` were answered in the design, and their rows are covered by tests, below)
- Classification: `Design Change`
- Prior authoritative result: `IR-001`: the failure was stored in `turn_failures.jsonl` beside the raw traces (`TurnFailureRecorder`, `TurnFailureStore`), with `failure`, `closed` and `continued` lines.
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-009`, `SR-010`, `SR-011` (over `SR-001`..`SR-008`)
- Related architecture-review revision IDs: `ARCH-REV-006`, `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the user decided the failure belongs with the run's raw traces, not in a file of its own. The server storage work was held while the design was revised and reviewed, then rebuilt on the reviewed design. Intended behavior, scope, wire contracts, the web and the outcomes of Continue are unchanged.
- Approved behavior or requirement IDs affected: REQ-001..REQ-005, REQ-007, REQ-008 (storage and reading of the failure only; the observable behavior is the same); UC-001, UC-002, UC-003, UC-007, UC-008, UC-010, UC-011, UC-012; AC-001, AC-002, AC-013.
- Implementation delta:
  - autobyteus-ts (`2b711fa092`): the `turn_failure` trace type (`memory/turn-failure-trace.ts`), its four fields on `RawTraceItem` (only on that type), `scanJsonlRecordsFromEnd` in `jsonl-log-file.ts` (the JSONL owner's backward scan; `readLastJsonlRecord` is re-expressed over it), `RunMemoryFileStore.scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`.
  - Writing (`aa64de5dba`): `AgentRunMemoryRecorder` is the only writer, in its per-run queue; `RuntimeMemoryEventAccumulator` flushes the turn's segments and then appends the record (`ExternalRuntimeMemoryWriter.appendTurnFailure`, the one place the record's shape is built); a native run gets a failure-only listener (silent without a memory directory); `memoryDirOf` names an attached run's directory; the supervisor takes the memory recorder (input `memoryRecorder`, replacing `turnFailureStore`).
  - Reading: `turn-failure-records.ts` rewritten as the one reader over `RunMemoryFileStore`'s backward scans (active file, then complete archive segments newest to oldest), every fact by turn id (latest turn, open failure, continued, closed, late classification, switch markers and `system_instruction` skipped); `turnFailedOf`, `flagOnFirstRead` and the restore at attach (`agent-run-resource-manager.ts`) use it.
  - Claims: `turn-failure-store.ts` became `turn-failure-claims.ts` (`TurnFailureClaims`: memory only, waits for `whenPersisted`, answers from the traces after a restart); `failed-turn-continuation.ts`, the usage-limit listener and the compositions follow.
  - Replay: `turn-failures-into-replay.ts` and the provider's merge removed; `turn-failure-replay-placement.ts` folds the records by turn id inside `raw-trace-to-historical-replay-events.ts`.
  - Removed: `turn_failures.jsonl`, `TurnFailureRecorder`, `TurnFailureStore`, `turn-failures-into-replay.ts`, `readTurnFailures`.
  - Tests: the three old-format test files were deleted or rewritten (see the handoff, Deviations And Notes 13); new tests over `RunTraceFixture` cover the SR-010 walk rows (late classification after a newer turn, UC-012 in both orders, restart preface before Continue, typed message after a failure, two switches after `switched_not_continued`, late classification after a switch), the recorder (native failure listener, `whenPersisted`, `memoryDirOf`, native-to-external switch), the accumulator (flush order, classification), the writer, the normalizer, the replay fold, the journal line and the hand-over reader. The `application-run-visibility` integration fixture was given the `statusPayload` the run history now reads.
  - Docs, glossary, the `conversation-order` harness and the desktop probe follow the new storage.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas" (storage of a failure).
- Local validation and result: see `implementation-handoff.md`, "Checks Run" (each row names its commit and evidence file in `evidence/`; checks that the change did not reach are marked as reused).
- Next recipient or routing: `Code Review` (Large / High), by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" and "Deviations And Notes" (the native record's order and `seq`, the journal line, R-18's refusal text after a restart, tail reads on Team snapshots, the module-graph comparison).
