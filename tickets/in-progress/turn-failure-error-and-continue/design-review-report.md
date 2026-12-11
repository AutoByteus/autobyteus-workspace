# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-010; DEC-020; behavior unchanged since SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md` (rows "Failure record in raw traces (SR-009)", "Tail read cost (SR-009)")
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-010, commits `ae0c32ffd9`, `7b45b05263`; "SR-010 revision" wins over SR-009's "Derived facts", SR-009 over the earlier sections)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr-010.md`, `handoff-architecture-review-sr-009.md`; Product UI/UX spec (Approved, `0ac618ab`; unaffected); probes (PRB-001 frame order)
- Relevant Solution Revision IDs: SR-001..SR-010
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: `7`
- Trigger: SR-010, answers to ARCH-REV-006 (AR-014, AR-015)
- Prior Review Round Reviewed: 6 (`ARCH-REV-006`, Fail on SR-009)
- Latest Authoritative Round: 7
- Current-State Evidence Basis: branch at `23077c41a4` (merged base `5fb7eccc55`). Opened: `agent-turn-failures.ts`, `lifecycle-status-event-transformer.ts`, `runtime-memory-event-accumulator.ts`, `external-runtime-memory-writer.ts`, `run-memory-file-store.ts` (append, rotate for switch, prune), `standalone-agent-run-lifecycle-service.ts:299-330`, `configured-agent-switch-attempt.ts`, `late-usage-limit-classification.ts` with its three runtimes, `memory-ingest-input-processor.ts:62-103`, the current `turn-failure-records.ts` fold, `historical-replay-event-identity.ts`, PRB-001's frame order. Module edges between `agent-memory`, `agent-execution` and `agent-execution/turn-failures` listed by import.
- Round 7 evidence: `run-memory-file-store.ts:182-190` (the two named archive methods exist and are public); `autobyteus-ts/src/memory/store/jsonl-log-file.ts` (`scanJsonlRecordsFromStart`, `readLastJsonlRecord`, private `splitLines`/`parseCompleteRecord`); `usage-limit-switch-listener.ts:138` (R-18 notice has no turn id); the sender list in `system-task-notification-senders.ts`.
- Review scope: SR-009 changes only where the failure is kept and how "open", "closed" and "continued" are read. Everything else of SR-008 (passed in ARCH-REV-005) is unchanged and was not reopened.

## Round 7 Summary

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

`Fail` (AR-016): the backward line reader duplicates the line rule owned by autobyteus-ts `jsonl-log-file.ts`. Otherwise Pass. "Turn failed" has one decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`). The native runtime does not get a second copy of the rule, a point the user and I discussed in the ARCH-REV-003 round. A native file still has one writer at any moment: all writes are synchronous in one process.

## Dependency Graph Verdict

Pass. SR-010 states the edge `agent-execution/turn-failures` → `autobyteus-ts/memory/store`, a package dependency that cannot form a cycle (autobyteus-ts imports nothing from the server). The new edges are:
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

`Fail`. Classification: `Design Impact` (AR-016).

## Findings

### AR-016 (Medium, Design Impact): the backward reader duplicates the JSONL line rule of an existing owner

- Protects: UC-007 / REQ-004 (the not-live status reads the tail), UC-011 / AC-015 (the claims after a restart), and DS-005. Principle 10: reuse the existing owner. ticket-scope: "the new code duplicates logic that belongs to an existing owner" is this ticket's problem.
- Evidence: SR-010 adds `readJsonlRecordsBackwards(filePath)` "beside the reader in `agent-execution/turn-failures/`", "skipping a damaged end line under `jsonl-log-file.ts`'s line rule", and says "Nothing else reads backwards today".
  - autobyteus-ts `memory/store/jsonl-log-file.ts` owns the run's JSONL reading. It has the chunked forward visitor `scanJsonlRecordsFromStart(filePath, visit)` (`:167-208`, 64 KB chunks).
  - It already reads backwards: `readLastJsonlRecord` (`:212-235`) reads growing windows from the end, handles the partial first line, and skips a damaged end. `RunMemoryFileStore.readLastActiveRawTraceId` uses it.
  - The rule's helpers (`splitLines`, `parseCompleteRecord`) are not exported. A server copy would re-implement the line rule, which gives two owners of how a record is read and a damaged line is treated.
- Required response:
  - Add the backward visitor to its owner: `scanJsonlRecordsFromEnd(filePath, visit)` in `jsonl-log-file.ts`, beside `scanJsonlRecordsFromStart`, sharing `splitLines` and `parseCompleteRecord`. `readLastJsonlRecord` may become one use of it.
  - Expose it through `RunMemoryFileStore` for the active file and for a complete segment by file name (for example `scanActiveRawTracesFromEnd(visit)` and `scanArchiveSegmentFromEnd(fileName, visit)`), as `scanActiveRawTraces` is today. Then `turn-failure-records.ts` reads the active file and the segments through the same store it already uses for the manifest, and its only new edge stays `agent-execution/turn-failures` → `autobyteus-ts/memory/store`.
  - Remove `readJsonlRecordsBackwards` from the server file table, and correct "Nothing else reads backwards today".

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-016 |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.8/10. Pass bar (9.5 in every category): not met (category 5 at 8).

## Classification

`Design Impact`: a placement inside the approved behavior. No requirement changes.

## Recommended Recipient

Solution Designer.

## Residual Risks

- **R-18's notice under a newer turn** (round 7 walk): after a restart, a Continue on T from a client left open across the restart could get "Already continued." instead of "can no longer be continued". Both texts refuse, and a reloaded card has no buttons. To remove it, the rule could match the continue input's notice rather than every notice from `USAGE_LIMIT_NOTICE_SENDER_ID`; this is not required.
- **The work journal and the hand-over.** The journal shows the record as "Record (turn_failure): <message>" (`non-tool-record-lines.ts:78`), so a model switched in reads that the previous model failed. The design states this, and it fits the user's model of the raw traces. Implementation should confirm the hand-over still reads cleanly.
- **`seq` of the native failure record.** A new `ExternalRuntimeMemoryWriter` starts its own `seqByTurn`, so the record may repeat a `seq` the native runtime used in the same turn. Ordering uses `ts` first and identity uses `id`, so this is harmless. The design may simply say so.
- **Tail reads on Team snapshots.** A dormant member's flag is now a tail read (about 0.56 ms median), on the paths the previous informal check named (`RunningAgents.statusesOf` every 2 s). Measure if Teams are large.
- **Earlier residual risks** still apply: turn-end rendering per runtime, per-row reads in lists, the Model Routing release, and the implementer's module-graph comparison.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass` (MP-009..MP-011 `Reachable`, answered by SR-010)
- Score: overall 9.8/10; category 5 at 8 (AR-016); all others 10
- Notes: AR-014 and AR-015 are resolved. AR-016 is new in this round, so it is not recurring. AR-001..AR-013 remain resolved.
