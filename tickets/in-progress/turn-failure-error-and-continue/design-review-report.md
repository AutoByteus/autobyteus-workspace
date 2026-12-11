# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-009: DEC-020; behavior unchanged since SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md` (rows "Failure record in raw traces (SR-009)", "Tail read cost (SR-009)")
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-009, commit `23077c41a4`; the "SR-009 revision" section wins where it differs)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review-sr-009.md`; Product UI/UX spec (Approved, `0ac618ab`; unaffected); probes (PRB-001 frame order)
- Relevant Solution Revision IDs: SR-001..SR-009
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: `6`
- Trigger: SR-009, the user's storage decision DEC-020 (a failed turn is a `turn_failure` raw trace)
- Prior Review Round Reviewed: 5 (`ARCH-REV-005`, Pass on SR-008)
- Latest Authoritative Round: 6
- Current-State Evidence Basis: branch at `23077c41a4` (merged base `5fb7eccc55`). Opened: `agent-turn-failures.ts`, `lifecycle-status-event-transformer.ts`, `runtime-memory-event-accumulator.ts`, `external-runtime-memory-writer.ts`, `run-memory-file-store.ts` (append, rotate for switch, prune), `standalone-agent-run-lifecycle-service.ts:299-330`, `configured-agent-switch-attempt.ts`, `late-usage-limit-classification.ts` with its three runtimes, `memory-ingest-input-processor.ts:62-103`, the current `turn-failure-records.ts` fold, `historical-replay-event-identity.ts`, PRB-001's frame order. Module edges between `agent-memory`, `agent-execution` and `agent-execution/turn-failures` listed by import.
- Review scope: SR-009 changes only where the failure is kept and how "open", "closed" and "continued" are read. Everything else of SR-008 (passed in ARCH-REV-005) is unchanged and was not reopened.

## Round 6 Summary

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

`Fail` (AR-014). The record's fields pass: each has a meaning, a writer and a reader. It follows the `preface` precedent (the field exists on its own trace type only) and appends the later classification. The derived facts do not pass: "open", "continued" and a turn's replay position are defined by record order in the file, and the record of an older turn can be written after a newer turn's records. AR-014 has the cases.

## Persisted-Data Transition Verdict

Pass: `Directly Usable — No Migration`. The record type is additive in existing files, and old traces read as "no failures". `turn_failures.jsonl` never shipped (branch unmerged), so nothing reads it any more.

## Spine Inventory Verdict

Pass with the findings below. DS-003 now runs through `AgentRunMemoryRecorder`'s queue for every runtime. DS-004's second source is gone. DS-005 and DS-007 read through `turn-failure-records.ts`.

## Boundary Encapsulation Verdict

Pass. `turn-failure-records.ts` is the one reader of the record (the open failure, the fold, the derived facts). `TurnFailureClaims` holds memory only. `AgentRunMemoryRecorder` is the one writer.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses the existing per-run memory recorder queue, the accumulator's segment flush, `ExternalRuntimeMemoryWriter`, the trace-field pattern of `preface`, the history transformer's per-type cases, and the replay's grouping by turn (`buildReplayTurnGroupId`).

## Ownership Overlap Verdict

Pass. "Turn failed" has one decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`). The native runtime does not get a second copy of the rule, a point the user and I discussed in the ARCH-REV-003 round. A native file still has one writer at any moment: all writes are synchronous in one process.

## Dependency Graph Verdict

Pass. The new edges are:
- `agent-memory/services` → `agent-execution/domain` (the `TURN_FAILED` payload), an existing direction (15 imports today);
- `agent-memory/store` and `autobyteus-ts/memory` (the trace type and fields);
- `agent-execution/turn-failures` → `agent-memory/services` (`whenPersisted`); `agent-memory` imports only `agent-execution/domain`, so this adds no pair;
- `run-history/projection/transformers` → `autobyteus-ts/memory` (the constant).

The reader's archive read is not named yet. AR-015 asks for it.

## Interface Boundary Verdict

Pass. The reader keeps its exported signatures (`turnFailedOf`, `openTurnFailureOf`, `flagOnFirstRead`), so the about 11 not-live status callers are unchanged. `readTurnFailures` takes the trace list history already reads. Empty indirection check: Pass.

## Subsystem / Structures / File Mapping / Placement Verdicts

Pass. The SR-009 file table covers the writer, the reader, the claims, the replay and the wiring.

## Removal / Legacy / Change Safety / Examples Verdicts

Pass. These are removed and nothing is left behind: `TurnFailureRecorder`, `turn-failures-into-replay.ts`, the merge in the provider, the store's file queue, the `closed`/`continued` lines and the `AgentMemoryService` comment.

## Design Walk Verdict

`Fail` (AR-015; the AR-014 cases are also missing from the design's walk). My walks against the code:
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

`Fail`. Classification: `Design Impact`.

## Findings

### AR-014 (Medium, Design Impact): the derived facts are defined by record position; a failure record can stand after a newer turn

- Protects: REQ-004 / AC-002 (Error only while the latest failure is open); UC-010 and AC-015 (one continue per failure; no continue after a newer turn); UC-012 (a continue that fails again is the open one); the approved refusal texts (AR-006 mapping).
- Evidence: SR-009 "Derived facts" defines "open" as "the run's latest turn ended with a `turn_failure` record, and no record of a newer turn follows it". The reader "stops at a `turn_failure` (open)" when reading backwards. Replay places each turn's latest record "where it stands". In the file, a record's position is its write time, not its turn's place. MP-009 shows that a late classification of T is appended after T2's records. The old fold handled this explicitly: `closed` was sticky per turn (`turn-failure-records.ts`, `closed: known?.closed`). SR-009 drops that fold and does not replace the rule.
- Consequences:
  - **(a)** UC-012, Claude at its limit, Model Routing off. T fails with no kind yet, so the card shows the generic text and the user clicks Continue. T2 fails again, and `turn_failure(T2)` is written. Then T's classification arrives, and `turn_failure(T, usage_limit)` is appended last. The reader's first stop is T's record, so it answers "T open". T2's Continue then gets `claim(runId, T2)` refused as "This turn can no longer be continued." T's card, with its buttons hidden, is the open one. When T2 succeeds instead, a stopped run reads Error, and after a restart T can be claimed again (the in-memory `markContinued` is gone), against AC-015.
  - **(b)** Replay: the turn group is keyed by turn id (`historical-replay-event-identity.ts:25`), so the card probably stays in T's group. But "where it stands" does not say that. State it.
  - **(c)** "Continued" reads only "the first record of the newer turn" (MP-011). After a restart, a second click on a Continue whose input carried a recorded preface answers "can no longer be continued" instead of "Already continued.".
- Required response (proportionate; no new structure): define the derived facts by turn identity in `turn-failure-records.ts`.
  - The latest turn is the turn of the last record that is not a `turn_failure`, a switch marker or a `system_instruction`.
  - The open failure is that turn's latest `turn_failure` record, if it has one.
  - Continued: the turn after the failed one has a `system_task_notification` from a continue sender among its records, not only as its first record.
  - Replay keeps a turn's failure in its turn group with the latest record's fields.
  - Alternatively, the decider stops emitting a classification once a newer turn has started (`AgentTurnFailures` sees `TURN_STARTED`). But that also loses `usage_limit` on the stored card. If chosen, say that this is accepted.
  - In both cases, say that the backward read continues chunk by chunk until it finds the latest turn's records, so "64 KB at most" is a measurement, not a cap.
  - Add these cases to the SR-009 walk: a late classification after a newer turn, both orders of UC-012, a restart preface before Continue.

### AR-015 (Medium, Design Impact): the after-a-switch fallback reads only the newest archive segment

- Protects: UC-013 and UC-015 (switch, then Continue); REQ-004 (Error until a newer turn); REQ-009/REQ-010 (Continue from the card after a switch); the `switched_not_continued` outcome's follow-up.
- Evidence: SR-009 says that when the active file holds no turn record, the reader "reads the end of the latest archive segment". MP-010 shows that after a switch whose Continue was refused, a second switch archives the first switch's era as the newest segment, holding only marker 1 (and possibly `system_instruction`). The fallback then finds no turn record and answers "no open failure": the status shows Stopped and Continue is refused, although no turn has run since the failure. The SR-009 walk row "Switch without Continue" covers one switch only.
- Required response:
  - The fallback walks segments from newest to oldest, by the manifest order, until it finds a turn record.
  - Name the code that reads the manifest and the segments (autobyteus-ts `RawTraceArchiveManager` / `RunMemoryFileStore`, or a stated equivalent), so this edge is in the dependency graph.
  - Add the two-switch row to the walk.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 8 | AR-014 |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-015 |

Overall: 9.6/10. Pass bar (9.5 in every category): not met (categories 2 and 11 at 8).

## Classification

`Design Impact`: both findings are precise reading rules inside the approved behavior. No requirement changes.

## Recommended Recipient

Solution Designer.

## Residual Risks

- **The work journal and the hand-over.** The journal shows the record as "Record (turn_failure): <message>" (`non-tool-record-lines.ts:78`), so a model switched in reads that the previous model failed. The design states this, and it fits the user's model of the raw traces. Implementation should confirm the hand-over still reads cleanly.
- **`seq` of the native failure record.** A new `ExternalRuntimeMemoryWriter` starts its own `seqByTurn`, so the record may repeat a `seq` the native runtime used in the same turn. Ordering uses `ts` first and identity uses `id`, so this is harmless. The design may simply say so.
- **Tail reads on Team snapshots.** A dormant member's flag is now a tail read (about 0.56 ms median), on the paths the previous informal check named (`RunningAgents.statusesOf` every 2 s). Measure if Teams are large.
- **Earlier residual risks** still apply: turn-end rendering per runtime, per-row reads in lists, the Model Routing release, and the implementer's module-graph comparison.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass` (MP-009..MP-011 `Reachable`)
- Score: overall 9.6/10; category 2 at 8 (AR-014), category 11 at 8 (AR-015); all others 10
- Notes: neither finding is recurring (both new in this round). AR-001..AR-013 remain resolved; SR-009 does not reopen them.
