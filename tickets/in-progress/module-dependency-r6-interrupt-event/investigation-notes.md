# Investigation Notes · autobyteus-99 (Task 98 Round 6) · module-dependency-r6-interrupt-event

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r6-interrupt-event`, branch `codex/module-dependency-r6-interrupt-event`, created right after `git fetch origin personal` from origin/personal `64ff07346de643917c4cc99997f19f278c03044e`.
- Abbreviations: C = `autobyteus-ts`, S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- The user, 2026-12-14: "ask a project task manager to create a relevant task for you and then you continue the next round". The Project Task Manager created **autobyteus-99** (part of autobyteus-98, IN_PROGRESS for this team) and sent its text. Done-when, verbatim: "One production definition of the source event; writers and readers use it; behaviour and stored values unchanged (shown by the existing tests and a test that fails if a reader and the writer disagree); no new two-way module pair (the 98 check passes). Merged on origin/personal, docs synced where they name it, worktree and branches cleaned up, follow-ups recorded." Constraints: no change to stored data or to what the model is told; rule files only with the user's yes; no user nodes or real data; re-fetch before the merge and tell the Project Task Manager the merge commit.
- Source item: Round 3 FU-002, second fact (code review CRR-002 C-4).

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The stored `source_event` value `AgentTurnInterruptedEvent` marks two kinds of record that memory writes because a turn was interrupted: (a) the **operation-boundary note** (trace type `operation_boundary`), and (b) the **interrupted results of the turn's still-open tool calls**. | Read |
| E2 | Writers, all literals: C/src/agent/loop/agent-turn-runner.ts:121 passes `source: 'AgentTurnInterruptedEvent'` to `memoryManager.finalizePendingToolCallsForTurn` (b); :128 writes the boundary with `sourceEvent: 'AgentTurnInterruptedEvent'` (a). C/src/memory/memory-manager.ts:393 defaults `source: options.source ?? 'AgentTurnInterruptedEvent'` in `finalizePendingToolCallsForTurn` (b). | Read |
| E3 | Readers, both literals: C/src/memory/operation-boundary-trace.ts:11 (`getOperationBoundaryNoteContent`, used by memory-manager.ts:60) picks the latest boundary of the turn by type **and** source event (a). The result becomes the next prompt's cancellation note. S/src/agent-memory/domain/tool-result-interruption.ts:24 lists it in `INTERRUPTION_SOURCE_EVENTS` for `isInterruptedToolResult` (b). **Only run replay passes the source event**: raw-trace-to-historical-replay-events.ts:97 calls the rule with `{ sourceEvent: terminal.sourceEvent, error }`, so a stopped call reads "Stopped". The work journal calls it with the error only (agent-work-journal/rendering/result-envelopes.ts:146 `isInterruptedToolResult({ error })`). runtime-tool-trace-sequencer.ts and run-history history-run-events.ts import only `TOOL_EXECUTION_INTERRUPTED_TEXT` and do not call the rule (corrected per ARCH-REV-001 AR-002). | Read |
| E4 | The server copy is deliberate but rests on a wrong premise. Its comment (:12–14) says the native memory manager "writes `source: "AgentTurnInterruptedEvent"`. That package cannot import this file, so it keeps its own literal". Core indeed cannot import the server, but the server can import core, and already does from the same folder (S/src/agent-memory/domain/models.ts imports C types). The owner belongs in core (the writer), with the server reading it. | Read |
| E5 | Drift effects. If (a)'s writer and reader drift, the boundary note is not found and the next prompt misses the cancellation note (the model may resume the stopped request). If (b)'s writer and the server reader drift, a stopped native tool call whose error is neither `user_interrupt` nor `Tool execution interrupted.` reads as a failure in run replay (E15). The journal is unaffected, because it decides by error only (E3). | Read (E3) |
| E6 | Not the same fact: the class `AgentTurnInterruptedEvent` (C/src/agent/events/agent-events.ts:63; used by status-deriver, status-update-utils, and the runner :137) is a runtime event, matched by `instanceof`, not by string. The stored value happens to equal the class name. Deriving it with `AgentTurnInterruptedEvent.name` would tie stored data to a class name (a rename or minifier would change stored records), so the value stays a literal in one place. | Read |
| E7 | Core's pattern for a stored source-event value is an exported constant beside its record kind: `NATIVE_INPUT_TRACE_SOURCE_EVENT` (agent/input-processor/memory-ingest-input-processor.ts:19), `SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT` (memory/models/system-instruction-trace.ts:2). Trace facts live in leaf modules in `memory/` (operation-boundary-trace.ts, output-limit-recovery-trace.ts, turn-failure-trace.ts, llm-request-recovery-trace.ts from Round 5). | Read |
| E8 | `finalizePendingToolCallsForTurn` has one production caller (the runner, E2), which passes exactly the default. Tests call it with and without `source` (memory-manager.test.ts:495,585; memory-manager-call-tool-records.test.ts:141,184; anthropic-conversation-prefix-flow.test.ts:146). The agent-loop event-sequence snapshot records the call's arguments (`"source": "AgentTurnInterruptedEvent"`, .snap:4346, :4685), and the runner unit test asserts them (agent-turn-runner.test.ts:140). Narrowing the method's options would change both without changing behavior. | Read |
| E9 | Writer/reader agreement already tested on the core side: the agent-loop event-sequence integration test runs the real runner and memory. Its snapshot shows the boundary written with `sourceEvent` `AgentTurnInterruptedEvent` and the note reaching the next request (.snap:4110–4111, :4181). memory-manager.test.ts:480ff reads a boundary written by a test helper (:33–43, literal oracle). **No test connects core's writer to the server's reader**: S/tests/unit/agent-memory/tool-result-interruption.test.ts:13 feeds a literal record. A core writer drift would pass every server test. | Read |
| E10 | Precedent for a server test using core's real `MemoryManager`: 5 server test files import `autobyteus-ts/memory/memory-manager` (e.g. tests/unit/run-history/projection/preface-notice-order.test.ts). Core's own test builds one with `new MemoryManager({ store: new FileMemoryStore(tempDir, …) })`, `ingestToolIntents`, then `finalizePendingToolCallsForTurn` (memory-manager.test.ts:482–495). | Read |
| E11 | Test oracles that spell the value and must stay literal: core agent-turn-runner.test.ts (4), memory-manager.test.ts (5), status tests, agent-runtime.test.ts:788,807, anthropic-conversation-prefix-flow.test.ts:148, the event-sequence snapshot (8); server tool-result-interruption.test.ts:13. | Read (`git grep -c`) |
| E12 | Docs naming the value: C/docs/agent_runtime_loop_and_interrupt.md:435,473 (the event and the boundary's source event); S/docs/modules/run_history.md:1024 ("the native memory manager's `AgentTurnInterruptedEvent`"). They stay true; delivery's doc sync may name the constant. | Read |
| E13 | Dependency graph: C runner (agent/loop) already imports C memory (operation-boundary-trace.js); memory-manager.ts and operation-boundary-trace.ts would import a same-folder leaf; S agent-memory/domain already imports C. No new folder pair or package edge is expected. Round 5's delivery measured 94/231/265. | Read; to be measured by `pnpm check:module-cycles --ticket` |
| E15 | How the rule decides (ARCH-REV-001 AR-001). `isInterruptedToolResult` returns true if the source event is in `INTERRUPTION_SOURCE_EVENTS` **or** the trimmed error is in `INTERRUPTION_ERRORS` = {`user_interrupt`, `Tool execution interrupted.`} (tool-result-interruption.ts:27–30). `finalizePendingToolCallsForTurn` stores its `reason` as the result's error, and an empty reason becomes `Tool execution interrupted.` (memory-manager.ts:381 → ToolResultEvent error → raw-trace-ingestion.ts:130 `toolError`). So for reasons such as `user_interrupt` the error alone decides, and the source event matters exactly for other reasons. The runner passes the interrupt's reason (agent-turn-runner.ts:108, :120), for example `post_llm_interrupt` or `post_tool_interrupt` in its tests. An agreement test must use such a reason, or it cannot fail. | Read (reviewer's evidence verified) |
| E14 | A related but separate fact: S's `TOOL_EXECUTION_INTERRUPTED_TEXT = "Tool execution interrupted."` (tool-result-interruption.ts:19) equals core's default reason in memory-manager.ts:381, but the server comment ties it to the server sequencer's own default text. Different writer, so not this fact; noted only. | Read |

## Persisted Data And State Facts

- Stored `source_event` `AgentTurnInterruptedEvent` on boundary notes and interrupted tool results: unchanged. Existing records read the same.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None beyond built resolution of one more core subpath (same as Round 5, proven by a fresh start).

## Requirement Implications

- One owner constant in core memory. Core's two writers and its reader use it, and so does the server's reader. A new server test proves that core's writer and the server's reader agree through a stored record.

## Notes For Architecture Design

- A leaf module `memory/turn-interruption-trace.ts` exporting `AGENT_TURN_INTERRUPTED_SOURCE_EVENT`, named like E7's constants. Not in operation-boundary-trace.ts: the value also marks tool results, and the server's tool-result rule should not import the boundary module.
- Keep `finalizePendingToolCallsForTurn`'s options (E8).
