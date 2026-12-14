# Investigation Notes · autobyteus-98 Round 5 · module-dependency-r5-trace-types

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types`, branch `codex/module-dependency-r5-trace-types`, created right after `git fetch origin personal` from origin/personal `a3492e07f06088b07ef7995d60f57806c3dcda52`.
- Abbreviations: C = `autobyteus-ts`, S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- Task autobyteus-98 (re-read 2026-12-14, unchanged): group C "one owner instead of copies"; analysis plan, repeated trace facts.
- Source item: Round 3 FU-002 (`tickets/done/module-dependency-r3-trace/follow-ups.md`, code review CRR-002 C-3/C-4). It covers two facts, to be done one at a time: (1) the journal spells core-owned trace types as literals, and `llm_request_recovery` has no constant; (2) the interruption source event `AgentTurnInterruptedEvent` is repeated. This round is fact (1). Fact (2) stays for the next round.
- User direction: "Yeah you will plan according to your own planning you know go ahead" (Round 4), and on 2026-12-14, after the urgent ticket: "afterwards we continue to work". Worktree on the latest base.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | S/src/agent-work-journal/rendering/non-tool-record-lines.ts:68–76 decides each non-tool record's journal line by `record.traceType`. It already uses core's `OPERATION_BOUNDARY_TRACE_TYPE` (Round 3, line 1 import, line 68). It spells three other core-owned types as literals in the "runtime machinery (D5)" omit group: `"system_instruction"` (:70), `"llm_request_recovery"` (:72), `"output_limit_recovery"` (:73). `MemoryTraceEvent.traceType` is `string` for turn records (S/src/agent-memory/domain/models.ts:7), so a drifted literal compiles and the record falls through to `default`, which shows it as `Record (<type>)` with its content. For a system instruction, that would put the full prompt into the journal. | Read |
| E2 | Core owners. `SYSTEM_INSTRUCTION_TRACE_TYPE = 'system_instruction' as const` and `SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT = 'SYSTEM_INSTRUCTIONS_SUPPLIED' as const` are in C/src/memory/models/system-instruction-trace.ts:1–2, with `SystemInstructionTraceRecord` typed from them. `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE = 'output_limit_recovery'` is in C/src/memory/output-limit-recovery-trace.ts:5, a leaf module with no imports, used by memory-manager.ts:439. | Read |
| E3 | `llm_request_recovery` has no owner constant. C/src/memory/llm-request-recovery.ts:97 writes `traceType: 'llm_request_recovery'` as a literal in `LlmRequestRecoveryBoundary.restore`. No other production writer or reader (`git grep` over all src). That module imports WorkingContext, compaction state and helpers (lines 1–12), so it is not a leaf. | Read |
| E4 | Core's pattern for a trace-type owner is a small leaf module per type, which the server imports: `operation-boundary-trace.ts` (Round 3), `output-limit-recovery-trace.ts`, `turn-failure-trace.ts` (S imports it in three files), `models/system-instruction-trace.ts` (S/src/agent-execution/turn-failures/turn-failure-records.ts:2 imports it). The `autobyteus-ts/memory/*.js` subpaths already resolve in every server consumer (source paths for tests and dev; built `dist` through `./*` for the build). | Read |
| E5 | S/src/agent-memory/domain/models.ts:38–46 types the run-scope record (`MemoryRunTraceEvent`) with literal types `traceType: "system_instruction"` and `sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED"`. That is the server's view of core's `SystemInstructionTraceRecord` (E2), a second spelling of the same two values. models.ts already imports types from C (`ContextFileReference`, `RawTraceMedia`). | Read |
| E6 | Other `system_instruction` spellings in S are not this fact. They are the **replay event kind** (`kind: "system_instruction"` in run-history/projection/*, services/agent-streaming/agent-stream-snapshot.ts:33, application-agent-communication/...conversation-mapper.ts:58), a separate contract of the history replay shared with the web (autobyteus-web runActivityPresentation.ts:32 and others). `AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED` (S/src/agent-execution/domain/agent-run-event.ts:4) is the server's run-event type, also a separate contract. So are the other `"SYSTEM_INSTRUCTIONS_SUPPLIED"` event-type spellings, which name that run or stream event, not the stored `source_event`: agent-collaboration/execution/events/agent-presentation-event.ts:109, agent-presentation-message-projector.ts:43, collaboration-agent-presentation-adapter.ts:298, agent-team-execution/domain/team-agent-event.ts:92 and services/agent-streaming/models.ts:11 (`ServerMessageType`). Claude's `ClaudeSessionEventName.SYSTEM_INSTRUCTIONS_SUPPLIED` ("system/instructionsSupplied") is a different value (ARCH-REV-001 AR-001). S/src/app-data-migrations/frozen/** holds a frozen copy of core by design. turn-failure-records.ts:15 is a comment. | Read (`git grep`) |
| E7 | `tool_continuation` (journal :75) is a historical type. Core no longer writes it ("New runs do not append a coordination-only raw trace with type `tool_continuation`. Existing generic historical traces remain readable and inert", C/docs/api_tool_call_streaming_design.md:198–200), so the journal keeps its case for stored data. It has no owner constant and needs none for writing. Not this fact. | Read |
| E8 | Server-written types (`user`, `assistant`, `reasoning`, `tool_call`, `tool_result`, `provider_compaction_boundary`, `system_task_notification`, `turn_failure`) are listed in S's own `RuntimeMemoryTraceType` union (S/src/agent-memory/domain/memory-recording-models.ts:5–13). The journal's switch spells several of them as unchecked literals because `traceType` is `string` (E1). Wider than this round: there is no single typed vocabulary of stored trace types across C and S. Recorded as a follow-up candidate (FU-001), not a defect here. | Read |
| E9 | Test oracles that spell the values independently and must stay as literals: S/tests/agent-work-journal/rendering/work-journal/work-journal-file-renderer.test.ts:112,169 (records `tool_continuation`, `llm_request_recovery`); C/tests/unit/memory/llm-request-recovery.test.ts:64,101; C/tests/integration/agent/__snapshots__/agent-loop-event-sequence.test.ts.snap (4 × `"traceType": "llm_request_recovery"`). The stored value must not change, or these and every stored record would break. | Read |
| E10 | Dependency graph: the journal already imports from C's memory folder (E1, line 1), and models.ts already imports C types (E5). A new C leaf module in `src/memory/` imported by `llm-request-recovery.ts` adds a same-folder edge in C. No new folder pair or package edge is expected. Round 4's delivery measured 94/231/265 reciprocal pairs. | Read; to be measured by `pnpm check:module-cycles --ticket` |
| E11 | DESIGN.md rule 12: the change adds an import from a workspace package (C) into code the server gate, the server build and the web's cross-package tests compile, from a module whose `dist` the gates' own prepare steps already build (`prepare:source` → `prepare:shared`; web `prepare:shared-types`). There is no new prepare step and no build-step change, but the new C file must exist in the built `dist`. A fresh-start proof (Rounds 3 and 4, A2) is the honest check. | Read |

## Persisted Data And State Facts

- Stored values unchanged: `trace_type` `system_instruction`, `output_limit_recovery`, `llm_request_recovery`, and `source_event` `SYSTEM_INSTRUCTIONS_SUPPLIED`. No migration.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- Built resolution of a new C module from the server build and the web cross-package typecheck: to be proven on a fresh start (E11).

## Requirement Implications

- One production definition per core-owned hidden trace type. The server names them through core. Stored values and journal output stay identical, and the test oracles keep their literals.

## Notes For Architecture Design

- Give `llm_request_recovery` its own leaf module (E4 pattern), not an export from llm-request-recovery.ts. The server then imports a constant without pulling the recovery machinery (E3), as Round 3 did with `operation-boundary-trace.ts` ("the exported module has no runtime dependencies").
- Type the server's run-scope record from core's constants (`typeof`), a type-only import.
