# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-012; DEC-020; behavior unchanged since SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md` (rows "Failure record in raw traces (SR-009)", "Tail read cost (SR-009)")
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-012, commit `3e5d3cc822`; "SR-012 revision" wins over the earlier Dependency Rules, "SR-011 revision" over SR-010, "SR-010 revision" over SR-009's "Derived facts", SR-009 over the earlier sections)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr-012.md`; `code-review-report.md` (CRR-001: CR-002 Design Impact; CR-001, CR-003..CR-005 Local Fixes); `evidence/code-review/CRR-001-module-graph*`; `handoff-architecture-review-sr-011.md`, `handoff-architecture-review-sr-010.md`, `handoff-architecture-review-sr-009.md`; Product UI/UX spec (Approved, `0ac618ab`; unaffected); probes (PRB-001 frame order)
- Relevant Solution Revision IDs: SR-001..SR-012
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-009`
- Current Review Round: `9`
- Trigger: SR-012, answer to code review CRR-001 CR-002 (Design Impact: two new depth-2 module pairs)
- Prior Review Round Reviewed: 8 (`ARCH-REV-008`, Pass on SR-011)
- Latest Authoritative Round: 9
- Current-State Evidence Basis: branch at `23077c41a4` (merged base `5fb7eccc55`). Opened: `agent-turn-failures.ts`, `lifecycle-status-event-transformer.ts`, `runtime-memory-event-accumulator.ts`, `external-runtime-memory-writer.ts`, `run-memory-file-store.ts` (append, rotate for switch, prune), `standalone-agent-run-lifecycle-service.ts:299-330`, `configured-agent-switch-attempt.ts`, `late-usage-limit-classification.ts` with its three runtimes, `memory-ingest-input-processor.ts:62-103`, the current `turn-failure-records.ts` fold, `historical-replay-event-identity.ts`, PRB-001's frame order. Module edges between `agent-memory`, `agent-execution` and `agent-execution/turn-failures` listed by import.
- Round 9 evidence: a simulation of SR-012 on the implementation head `a10128e8e6`. The domain import was removed from `agent-run.ts`; `failed-turn-continuation.ts` was moved to `agent-collaboration/execution/services/` with its six importers re-pointed. The code reviewer's AST graph (`CRR-001-module-graph.cjs`, depth 2) was run for base `5fb7eccc55`, head and the simulation. Also read: `agent-turn-lifecycle-state.ts:53,307-326,364-368` (open failure set by `declareTurnFailure`/`restoreOpenTurnFailure`, cleared at a new turn); `agent-run.ts:213,511` (today's `turnFailedOf` calls).
- Round 8 evidence: `run-memory-file-store.ts:182-188` (archive list and segment path), `:250-261` (`readLastActiveRawTraceId` over `readLastJsonlRecord`; `scanActiveRawTraces` over `scanJsonlRecordsFromStart`, the pattern the two new store methods follow); SR-010's withdrawn reader marked in place (design-spec.md:950).
- Round 7 evidence: `run-memory-file-store.ts:182-190` (the two named archive methods exist and are public); `autobyteus-ts/src/memory/store/jsonl-log-file.ts` (`scanJsonlRecordsFromStart`, `readLastJsonlRecord`, private `splitLines`/`parseCompleteRecord`); `usage-limit-switch-listener.ts:138` (R-18 notice has no turn id); the sender list in `system-task-notification-senders.ts`.
- Review scope: SR-009 changes only where the failure is kept and how "open", "closed" and "continued" are read. Everything else of SR-008 (passed in ARCH-REV-005) is unchanged and was not reopened.

## Round 9 Summary

SR-012 answers the code review's CR-002, two new depth-2 module pairs. Both came from this design's own Dependency Rules, which my rounds 6–8 passed without a graph run on the SR-009 edges. That one is on me.

The fix is two moves, verified by simulation:

| Comparison | Two-way pairs | Result |
| --- | --- | --- |
| head (implementation) | 116 | +2 against base: `agent-execution/domain ↔ turn-failures`, `agent-collaboration/execution ↔ turn-failures` |
| SR-012 simulated | 114 | the two pairs removed, no new pair; equal to base (114) |

- **`AgentRun`'s flag comes from its lifecycle state.** It uses `openTurnFailureId` for `offline` and `status === "error"` otherwise, the same answer `turnFailedOf` gives for a live status. The open failure is set by `TURN_FAILED`, restored from the traces at attach, and cleared when a new turn starts. Once the run has stopped, this is the run's own memory of the same fact the traces hold.
- **`FailedTurnContinuation` moves beside `LiveAgentRoots`**, the roots it drives. `turn-failures` then imports only `agent-execution/domain`, `agent-execution/input` and autobyteus-ts.

**Kept cycle (FU-005, not a finding).** In the simulation, `turn-failures` still belongs to the big strongly connected component. The shortest path is `turn-failures → agent-execution/domain → agent-collaboration/execution → turn-failures`, and another runs through `agent-execution/events`. These cycles close only through two edges that already exist at base: `agent-run-config.ts → agent-collaboration/execution/domain/member-execution-context.ts` (type) and `domain → events` (`agent-run-interrupt-state.ts` and others). The change's own edges point the right way: the leaf imports domain constants, and the consumers import the leaf. SR-012 already sends such a path to FU-005. The implementer's "turn-failures enters no cycle" check will therefore show it inside the component. Record that path under FU-005 rather than chase it.

**The four Local Fixes** (CR-001, CR-003, CR-004 with `openTurnFailureId` kept, CR-005) are implementation scope and listed in SR-012. CR-001's rule is set: one source for the memory directory, the directory the handler resolved. Of the two mechanisms SR-012 allows, I recommend passing that directory over `ensureAgentReady`. The latter would start a member on its failed runtime just to claim, or before a switch.

No finding remains. The design is ready for the implementation round.

### Round 8 summary (kept for context)

SR-011 resolves AR-016:
- The backward scan goes to its owner, autobyteus-ts `jsonl-log-file.ts`, as `scanJsonlRecordsFromEnd(filePath, visit)`, beside `scanJsonlRecordsFromStart` and sharing its private line rule. Its contract mirrors the forward scan: 64 KB chunks, visitor-bounded, a split line joined, a damaged end skipped as `readLastJsonlRecord` does, damage before it ending the scan, a missing file visiting nothing.
- `RunMemoryFileStore` exposes it as `scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`, as `scanActiveRawTraces` is exposed today.
- `turn-failure-records.ts` reads only through the store, so its one new edge stays `agent-execution/turn-failures` → `autobyteus-ts/memory/store`. The server reader is withdrawn, and the wrong sentence is corrected in place.
- The R-18 refusal-text note is recorded in the design as an accepted residual, with its reason.

No finding remains. With SR-009..SR-011, the failure is a `turn_failure` raw trace (the user's decision, DEC-020):
- one decider and one writer;
- facts read by turn identity;
- the archive walked newest first;
- one owner of JSONL reading.

The design is ready for implementation.

### Round 7 summary (kept for context)

SR-010 resolves AR-014 and AR-015:
- **AR-014:** every derived fact is now defined by turn id. A `turn_failure` of another turn never opens that turn; it only updates its fields. "Continued" looks for a continue sender's notice among the next turn's records. The replay folds by turn id into the turn's group. The backward read has no cap. I walked the new rows against the rules, plus the native next-input race from round 6 (`user(T2)` written before `turn_failure(T)`): L = T2, so the failure is not open, which is correct.
- **AR-015:** the fallback walks the complete segments from newest to oldest. The two store methods it names exist and are public (`run-memory-file-store.ts:182-190`). The two-switch and late-classification-after-a-switch rows hold.

One new finding, AR-016 (Medium, Design Impact). The design adds a backward JSONL reader inside the server (`agent-execution/turn-failures/readJsonlRecordsBackwards`), "under jsonl-log-file.ts's line rule", and says "Nothing else reads backwards today". But autobyteus-ts `jsonl-log-file.ts` already owns chunked JSONL reading:
- the forward visitor `scanJsonlRecordsFromStart`;
- `readLastJsonlRecord`, which already reads backwards in growing windows;
- its line rule (`splitLines`, `parseCompleteRecord`), which is private.

So a server copy would have to re-implement that rule.

### Round 6 summary (kept for context)

The storage choice is sound, and the user's decision is respected. Three points I was asked to check first:

1. **The server appending into the native file: Pass.** Every native store operation is synchronous in the same process (`appendFileSync`; rewrites read the file again and filter by id, `run-memory-file-store.ts:334`). The switch already writes there (`RuntimeSwitchRecorder`). Compaction selects by working-context ids, so it never selects the record. After a native failure, the native runtime writes only `llm_request_recovery` and similar types, and the stop rule skips them.
2. **The reader's stop rule and the after-a-switch fallback: Fail.** The rules decide by where a record stands in the file, not by its turn (AR-014). The fallback reads only the newest archive segment (AR-015).
3. **"Continued" from the notice sender, and R-18: mostly Pass.** The Continue and Model Routing notices are recorded under the new turn by both writers. R-18's notice is recorded under the failed turn or not at all, so it closes nothing. One gap, in AR-014(c): the rule "the first record of the newer turn" misses a Continue notice when a recorded preface notice comes first.

Two Medium findings, both `Design Impact`. Each needs a precise rule, not a new structure.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed (a stored record type in every run's raw traces, a second writer into native files, and readers on the status, Continue and history paths). Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. DEC-020 changes storage only; REQ-001..REQ-013 and UC-001..UC-015 are unchanged.
- Material ambiguity: none in the requirements.

## Supplemental Artifact Coherence Verdict

| Artifact | Consistent With Core | Notes |
| --- | --- | --- |
| Product UI/UX spec | Pass | Not affected: the card, status, buttons and refusal texts are unchanged |
| Requirements (DEC-020), investigation notes, revision record | Pass | DEC-020 records the user's decision and its reasoning; the tail-read measurement is in the notes |

## Task Design Health Assessment Verdict

Pass. SR-009 removes a file format, a writer class and the replay merge. It reuses the run's own record and its existing writer.

## Data Contract Verdict

Pass (AR-014 resolved by SR-010: facts by turn id). Round 6 text: The record's fields pass: each has a meaning, a writer and a reader. It follows the `preface` precedent (the field exists on its own trace type only) and appends the later classification. The derived facts do not pass: "open", "continued" and a turn's replay position are defined by record order in the file, and the record of an older turn can be written after a newer turn's records. AR-014 has the cases.

## Persisted-Data Transition Verdict

Pass: `Directly Usable — No Migration`. The record type is additive in existing files, and old traces read as "no failures". `turn_failures.jsonl` never shipped (branch unmerged), so nothing reads it any more.

## Spine Inventory Verdict

Pass with the findings below. DS-003 now runs through `AgentRunMemoryRecorder`'s queue for every runtime. DS-004's second source is gone. DS-005 and DS-007 read through `turn-failure-records.ts`.

## Boundary Encapsulation Verdict

Pass. `turn-failure-records.ts` is the one reader of the record (the open failure, the fold, the derived facts). `TurnFailureClaims` holds memory only. `AgentRunMemoryRecorder` is the one writer.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses the existing per-run memory recorder queue, the accumulator's segment flush, `ExternalRuntimeMemoryWriter`, the trace-field pattern of `preface`, the history transformer's per-type cases, and the replay's grouping by turn (`buildReplayTurnGroupId`).

## Ownership Overlap Verdict

Pass (round 8): AR-016 resolved. JSONL reading, forward and backward, has one owner, `jsonl-log-file.ts`, reached through `RunMemoryFileStore`. "Turn failed" has one decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`). The native runtime does not get a second copy of the rule, a point the user and I discussed in the ARCH-REV-003 round. A native file still has one writer at any moment: all writes are synchronous in one process.

## Dependency Graph Verdict

Pass (round 9): SR-012's rewritten Dependency Rules make `agent-execution/turn-failures` a leaf. Domain → turn-failures is forbidden, and the continuation lives in `agent-collaboration/execution/services`. Simulated graph: no new two-way pair against base; the remaining component membership comes through base edges (FU-005, see the Round 9 Summary). SR-010 states the edge `agent-execution/turn-failures` → `autobyteus-ts/memory/store`, a package dependency that cannot form a cycle (autobyteus-ts imports nothing from the server). The new edges are:
- `agent-memory/services` → `agent-execution/domain` (the `TURN_FAILED` payload), an existing direction (15 imports today);
- `agent-memory/store` and `autobyteus-ts/memory` (the trace type and fields);
- `agent-execution/turn-failures` → `agent-memory/services` (`whenPersisted`); `agent-memory` imports only `agent-execution/domain`, so this adds no pair;
- `run-history/projection/transformers` → `autobyteus-ts/memory` (the constant).

The archive read is named in SR-010 (AR-015 resolved).

## Interface Boundary Verdict

Pass. The reader keeps its exported signatures (`turnFailedOf`, `openTurnFailureOf`, `flagOnFirstRead`), so the about 11 not-live status callers are unchanged. `readTurnFailures` takes the trace list history already reads. Empty indirection check: Pass.

## Subsystem / Structures / File Mapping / Placement Verdicts

Pass. The SR-009 file table covers the writer, the reader, the claims, the replay and the wiring.

## Removal / Legacy / Change Safety / Examples Verdicts

Pass. These are removed and nothing is left behind: `TurnFailureRecorder`, `turn-failures-into-replay.ts`, the merge in the provider, the store's file queue, the `closed`/`continued` lines and the `AgentMemoryService` comment.

## Design Walk Verdict

`Pass` (round 7). SR-010's seven rows check out against the rules. I added two of my own:
- the native next-input race (`user(T2)` before `turn_failure(T)`): L = T2, not open;
- R-18's notice after a typed T2: it is recorded under T2 with `USAGE_LIMIT_NOTICE_SENDER_ID` (`usage-limit-switch-listener.ts:138` passes no turn id; the accumulator takes `activeTurnId`), so after a restart, Continued(T) would answer "Already continued." instead of "can no longer be continued". Only a client left open across the restart can click: the reloaded card has no buttons because it is not the latest turn. This is a residual, not a finding.

Round 6 walk (superseded where marked):
- **UC-001/002 (Codex):** ERROR, then `TURN_FAILED` (emitted before the ERROR, `lifecycle-status-event-transformer.ts:45-52`). The accumulator flushes and appends. PRB-001 shows no records of the turn after the first ERROR. Pass.
- **UC-003 (native):** the error answer, then `TURN_FAILED`, then the failure-only listener. The native runtime writes `llm_request_recovery` before it notifies the error (investigation notes). Its later types are skipped by the stop rule. Pass.
- **UC-007 (stopped run):** a tail read. Pass when the last turn record belongs to the latest turn. Fails in AR-014(a).
- **UC-012 (Continue fails again) on Claude, Antigravity, Grok or ACP:** fails (AR-014(a)).
- **UC-013 / UC-015 (switch):** one switch: Pass. A second switch after `switched_not_continued`: fails (AR-015).
- **UC-004/005/011 (second click), after a restart:** Pass, except when a recorded preface notice comes first (AR-014(c)).
- **UC-008 (Model Routing) and R-18:** Pass.
- **Restart attach and QR-003:** Pass.

## Material Premise Validation

| ID | Premise | Trigger, traced forward | Status |
| --- | --- | --- | --- |
| MP-009 | A `turn_failure` of turn T is appended after records of a newer turn T2 | Claude, Antigravity, Grok and ACP classify a usage limit late. `LateUsageLimitClassification.classify` reads the runtime's limits, detached, after the turn's terminal ERROR (`readRuntime` → the strategy's external read). `AgentTurnFailures.classify` re-emits `TURN_FAILED` for T whenever T's kind is still null, with no check for a newer turn (`agent-turn-failures.ts:113-120`). Meanwhile T2 starts from the user's Continue on the unclassified card, a queued input or a teammate's message. | `Reachable` |
| MP-010 | The active file holds no turn record while the newest archive segment holds none either | A switch writes the marker once the candidate is prepared ("From here the marker is in the file", `standalone-agent-run-lifecycle-service.ts:313-316`; `ConfiguredAgentSwitchAttempt.record`). The Continue notice can then be refused (`switched_not_continued`, an approved outcome). A second Switch model takes the watermark = the last record (`readLastActiveRawTraceId`) and archives that era (marker 1, plus `system_instruction` if written) as its own segment (`run-memory-file-store.ts:300-312`). | `Reachable` |
| MP-011 | The newer turn's first record is not the Continue notice | A recorded preface (`recordAsNotice` not false, e.g. the restart notice on the first input after a restart) is written as its own `system_task_notification` before the input's notice (`memory-ingest-input-processor.ts:79-87`; the server publishes it as its own notice for external runtimes) | `Reachable` (impact: refusal text only) |

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Status |
| --- | --- |
| U-001 | As before: implementation reproduces it first |

## Review Decision

`Pass`.

## Findings

None open. Resolved across rounds: AR-001..AR-016, and CRR-001 CR-002 via SR-012 (see the revision record). No `Low` finding to fix in passing.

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

Overall: 10/10. Pass bar (9.5 in every category): met.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (primary pass handoff); Solution Designer informed.

## Residual Risks

- **Cycle membership through base edges** (round 9): `turn-failures` sits in the big component through `domain → agent-collaboration/execution` and `domain → events`, both at base. Record this under FU-005.
- **A stopped run's own flag against the traces** (round 9): `AgentRun`'s ending `offline` frame reads its lifecycle state, while not-live carriers read the traces. They differ only if a turn started and was stopped before writing any record. That is not observed in practice (a turn's input row follows `TURN_STARTED`, PRB-001); the next status read corrects it.
- **R-18's notice under a newer turn** (round 7 walk; accepted in SR-011): after a restart, a Continue on T from a client left open across the restart could get "Already continued." instead of "can no longer be continued". Both texts refuse, and a reloaded card has no buttons. To remove it, the rule could match the continue input's notice rather than every notice from `USAGE_LIMIT_NOTICE_SENDER_ID`; this is not required.
- **Server storage rework.** The storage built at `23f5931e34` (`turn_failures.jsonl`, `TurnFailureRecorder`, the replay merge) is replaced by SR-009..SR-011. Tests of the removed file format are rewritten to the trace record or removed with the reason.
- **The work journal and the hand-over.** The journal shows the record as "Record (turn_failure): <message>" (`non-tool-record-lines.ts:78`), so a model switched in reads that the previous model failed. The design states this, and it fits the user's model of the raw traces. Implementation should confirm the hand-over still reads cleanly.
- **`seq` of the native failure record.** A new `ExternalRuntimeMemoryWriter` starts its own `seqByTurn`, so the record may repeat a `seq` the native runtime used in the same turn. Ordering uses `ts` first and identity uses `id`, so this is harmless. The design may simply say so.
- **Tail reads on Team snapshots.** A dormant member's flag is now a tail read (about 0.56 ms median), on the paths the previous informal check named (`RunningAgents.statusesOf` every 2 s). Measure if Teams are large.
- **Earlier residual risks** still apply: turn-end rendering per runtime, per-row reads in lists, the Model Routing release, and the implementer's module-graph comparison.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10
- Notes: SR-012 resolves CRR-001 CR-002; the Local Fixes CR-001, CR-003, CR-004 (adjusted), CR-005 go to implementation in the same round. No `Low` finding.
