# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial baseline and any later implementation delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package SR-002; Architecture Reviewer Pass `ARCH-REV-001` (round 1, `design-review-report.md`) | AR-001 (Low, in passing: evidence list only) | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001; CRR-\*, API-REV-\*, DR-\* N/A | Core owns `llm_request_recovery` in a new leaf module; the server journal and the run-scope record type name core's constants; stored values, journal bytes and snapshots are unchanged |

## Revision Entries

### IR-001 — Core owns its hidden trace types; the server names them through core

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/module-dependency-r5-trace-types/design-review-report.md`, round 1 (Pass 9.95/10). Design: `design-spec.md` (SR-002).
- Triggering finding IDs: AR-001 (Low), handled in passing: the five `SYSTEM_INSTRUCTIONS_SUPPLIED` hits that the design's E6 does not list are classified in the AC-001 evidence (`implementation-coverage-investigation.md` §3, `evidence/IMP-01`, `IMP-07`). No code change.
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: Each core-owned hidden trace type (`system_instruction`, `output_limit_recovery`, `llm_request_recovery`) and the source event `SYSTEM_INSTRUCTIONS_SUPPLIED` has exactly one production definition, in a core owner module. The recovery boundary and the server's journal and run-scope record type use them. A journal rendered from a fixed memory is byte-identical before and after; the loop event-sequence snapshot is untouched; a clean clone passes the server typecheck, the server build and the web typecheck.
- Related solution revision IDs: SR-001 (approved requirements), SR-002 (design)
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: First implementation round of Round 5 (autobyteus-98, source item Round 3 FU-002, first fact). Under the standing user rule DEC-004 it goes to an independent code review before merge as well as to API/E2E.
- Approved behavior or requirement IDs affected: UC-001–UC-004; REQ-001–REQ-004; AC-001–AC-004
- Implementation delta:
  - New `autobyteus-ts/src/memory/llm-request-recovery-trace.ts`: `export const LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery';` with its doc comment, no imports, unannotated.
  - `autobyteus-ts/src/memory/llm-request-recovery.ts`: imports it; `traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE` at the one writer.
  - `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts`: three imports from core; the `case` labels of the three hidden types use them (group, order and omit reason unchanged).
  - `autobyteus-server-ts/src/agent-memory/domain/models.ts`: `import type` of the system-instruction constants; `traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE`, `sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT`.
- Changed files or areas: the four files above (commit `bfbb10975f`). Ticket documents and `evidence/IMP-*` are committed separately.
- Local validation and result: see `implementation-handoff.md` Checks Run (IMP-01 … IMP-16). All pass; five mutations are each killed for the right reason (IMP-11).
- Next recipient or routing: `/api_e2e_engineer` (Small / Low direct route) and, under DEC-004, `/code_reviewer`.
- Remaining limitations or risks: stored trace types still have no single typed vocabulary (follow-up FU-001 of this ticket); the interruption source event `AgentTurnInterruptedEvent` stays for the next round. The journal's switch discriminant stays a plain `string`, so a mistyped label for a type the server owns compiles; for the three core-owned types it now cannot drift from core.
