# Code Review Report — autobyteus-98 Round 5 `module-dependency-r5-trace-types`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `a3492e07f0..c12461563f` outside `tickets/`: four files, all in commit `bfbb10975f`.
- Trigger: the user's standing rule DEC-004 requires independent code review before merge. This is a user-selected review, not a reclassification. API/E2E runs on the direct route in parallel.
- Reviewed:
  - `requirements-doc.md` (UC/REQ/AC-001..004, Scope Guardrail), `design-spec.md`, `design-review-report.md` (ARCH-REV-001, 9.95, AR-001 Low)
  - `implementation-handoff.md` (IR-001), `implementation-coverage-investigation.md` §3
  - evidence IMP-01..IMP-16
  - the code: both core owner modules, the journal switch, `models.ts`, the history-replay transformer, and the remaining literal hits
- Classification: Small / Low (confirmed: +19/-6, one new 5-line leaf file).

### Use Cases And Behavior Basis

| UC | Status | Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | Each of the four values is now written once as code, in its core owner (see the grep below). The new `llm-request-recovery-trace.ts` has no imports. The journal and `models.ts` name core's constants through core's public subpaths, which `"./*": "./dist/*"` covers; a fresh clone resolves them into core's built `dist` (IMP-12d). |
| UC-002 | Confirmed | `LlmRequestRecoveryBoundary.restore` (`llm-request-recovery.ts:98`) writes `traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE` = `'llm_request_recovery'`, the same value. The other fields are unchanged. Core recovery tests and the 41-test loop sequence pass with the literal oracles and an untouched snapshot (IMP-04c, IMP-05, IMP-05b). |
| UC-003 | Confirmed | The three case labels carry `'system_instruction'`, `'llm_request_recovery'` and `'output_limit_recovery'`. They keep the same group, order and omit reason (`RUNTIME_MACHINERY`). A fixed memory with all three types renders to the identical journal: 1270 bytes, sha256 `35d337ed…`, before and after (IMP-03, IMP-09b). The built journal omits all three and still shows an unnamed type (IMP-12d). |
| UC-004 | Confirmed | `SYSTEM_INSTRUCTION_TRACE_TYPE` and `SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT` are `as const` (`system-instruction-trace.ts:1-2`), so the two `typeof` types are exactly the former literals and accept the same values. The import is `import type`, adding no runtime edge. Server typecheck passes (IMP-12b). |

### The Four Requested Checks

1. **Exact stored values.**
   - The new constant is `'llm_request_recovery'`.
   - The case labels resolve to `'system_instruction'` (`as const`), `'llm_request_recovery'` and `'output_limit_recovery'`. An unannotated `const` string still has the literal type.
   - IMP-11: a mistyped constant fails both the core recovery tests and the journal renderer test.
2. **Same accepted values in `models.ts`:** yes (UC-004).
3. **Only four files:** IMP-15. The product diff and the whole branch outside `tickets/` are exactly the design's four files (one new, three modified).
4. **No production spelling left.** `git grep` over C and S `src` (frozen migrations excluded):
   - `llm_request_recovery`: only its new core owner.
   - `output_limit_recovery`: its core owner and one doc comment (`memory-manager.ts:437`).
   - `system_instruction`: its core owner, one doc comment (`turn-failure-records.ts:15`), and the history-replay `kind` (`historical-replay-event-types.ts`, `raw-trace-to-historical-replay-events.ts:216`, `history-run-events.ts:35`, `agent-stream-snapshot.ts:33`, `application-agent-conversation-mapper.ts:58`). The replay kind is a separate wire contract (E6).
   - `SYSTEM_INSTRUCTIONS_SUPPLIED`: its core owner and the run, stream and presentation event types (`agent-run-event.ts:4`, `agent-streaming/models.ts:11`, `agent-presentation-event.ts:109`, `team-agent-event.ts:92`, `agent-presentation-message-projector.ts:43`, `collaboration-agent-presentation-adapter.ts:298`). These are separate event vocabularies shared with the web (E6, AR-001, coverage §3). They do not have to follow the stored `source_event`.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The journal switch keeps literals for `"provider_compaction_boundary"`, `"tool_continuation"`, `"user"` and others | Reject | These are server-owned or historical types, outside the Scope Guardrail. Typed vocabulary is FU-001 in the Task 98 plan |
| C-2 | The new constant is unannotated, while the system-instruction ones are `as const` | Reject | A `const` string already has the literal type. The style matches the existing `OPERATION_BOUNDARY_TRACE_TYPE` and `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE` |
| C-3 | The new file's doc says the record is "never shown as chat or journal work" | Reject (accurate) | History replay skips unlisted types (`raw-trace-to-historical-replay-events.ts:273` `continue`), and the journal omits it (UC-003) |
| C-4 | `models.ts` imports value constants only for their types | Reject | `import type` with `typeof` adds no runtime edge and gives one owner for the type. This is the design's choice |

### Structural Checks

- **Runtime correctness (category 1):** Pass. UC table above.
- **Data contract and persistence (category 2):** Pass. Stored values and journal bytes are identical, so no migration is needed.
- **Spines (category 3):** Pass. Same writer, same switch order.
- **Ownership and duplication (category 4, Principle 10):** Pass.
  - Core memory owns all four stored values. The new leaf sits beside its writer, like the existing `*-trace.ts` leaves.
  - The server names them and keeps its own decisions (omit and reason).
  - No wrapper and no shared predicate.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-06: totals 94 / 231 / 265, `new reciprocal folder pairs: 0`, `review: no finding`.
  - The new edges are core `memory` → `memory` (same folder) and server → core leaves. That package direction already existed, and the leaves have no imports.
- **Interfaces, files, naming (categories 6–8):** Pass. One clearly named leaf file and constant, following the existing convention.
- **Legacy and cleanup (categories 9–10):** Pass. All literal copies are replaced, with no alias or fallback.
- **Tests and readiness (category 11):** Pass.
  - Test literals and the loop snapshot are deliberately untouched, so they still check the stored values independently.
  - IMP-11: five mutations, each failing tests for the right reason, then reverted.
  - Server journal, agent-memory and run-history tests pass (IMP-08, IMP-10).
  - Rule 12 fresh start passes: server typecheck 848/275 (the baseline), server build, a probe of the built journal, web typecheck 85/35 (IMP-12).
  - Not running `pnpm release:test` follows the design and the architecture review: no build step or gate changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (typed vocabulary of stored trace types) stays in the Task 98 plan. `AgentTurnInterruptedEvent` is the next round.

### Recipient

`/api_e2e_engineer` (primary; its validation continues). `/implementation_engineer` (informational).
