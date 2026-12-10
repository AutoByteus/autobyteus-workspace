# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements + Design | Task autobyteus-88 (FU-003 of autobyteus-83); the user's request to fix it at once | N/A | N/A | Approved; design Ready | UC-001..UC-004; REQ-001..REQ-003; AC-001..AC-005; DEC-001, DEC-002 | Small / Low; direct implementation |
| SR-002 | Requirements + Design | The user's direction (2026-12-10): a helpful refusal for any tool; the corrected evidence (direct call) | N/A | Approved SR-001; implementation in progress | Approved; design Ready | UC-002, UC-004; REQ-002 (rewritten), REQ-004 (new); AC-003 (rewritten), AC-006 (new); DEC-003 | Small / Low; revision sent to implementation |
| SR-003 | Design | API/E2E FU-007: tools that run their own check before `BaseTool` | FU-007 | SR-002 implemented | Design Ready | Scope Guardrail; design-spec SR-003 | Small / Low; revision to implementation |
| SR-004 | Design | Implementation IR-002: SR-003 breaks the project-task parity tests | IR-002 | SR-003 designed | Design Ready | Scope Guardrail; DEC-004; design-spec SR-004 | Small / Low; revision to implementation |

## Revision Entries

### SR-001 — Accept array/object arguments written as JSON text

- Phase: Requirements and design, initial baseline
- Triggering evidence: the Product designer's two failed calls (traces), server log, PRB-001 (reproduced)
- Prior status: N/A; current: requirements Approved, design Ready
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction; user informed 2026-12-10
- Classification: `task_size` Small, `architectural_risk` Low
- Handoff: per handoff rules
- Remaining gaps: FU-001 (MCP surface)
- Next action: implementation

### SR-002 — A helpful refusal for every native tool; the evidence corrected

- Phase: Requirements and design
- Triggering evidence: the user's direction in the Solution Designer's conversation (2026-12-10): the message should say what is wrong and the correct way to send, for any tool; re-reading the designer's traces showed it called `send_message_to` directly, not through `call_tool` (SR-001's notes said `call_tool`; corrected)
- Prior status: SR-001 Approved, implementation in progress
- Current status: requirements Approved (SR-002, the user's direction), design Ready
- IDs affected: UC-002 (wider: every refusal kind), UC-004; REQ-002 rewritten; REQ-004 new; AC-003 rewritten; AC-006 new; DEC-003 new
- Canonical sections changed: requirements (status, outcome, UC-002, REQ-002, REQ-004, AC-003, AC-006, DEC-003, traceability); investigation notes (traces corrected, refusal text, measurement); design spec (current state, scope, ownership: `tool-argument-feedback.ts`, ToolPhase refusal text, examples, removal, sequence, walk)
- Intended behavior changed: Yes (the refusal text)
- Approval: the user's own direction, 2026-12-10
- Classification: still `Small` / `Low` (refusal text has no reader in code; the change of a test's asserted text is the only ripple)
- Handoff: revision to `/implementation_engineer`

### SR-003 — Tools that check their arguments before `BaseTool`

- Phase: Design (Design Impact), with a scope clarification
- Triggering evidence: API/E2E follow-up FU-007 (`evidence/API-06-real-tool-sweep.log`): 12 of 33 native tools refuse JSON text through their own parser before `BaseTool` coerces it
- Prior status: SR-002, implemented (`99b5d5457e`), API/E2E in progress
- Current status: design Ready (SR-003)
- IDs affected: Scope Guardrail (In Scope names the three tool families; Out Of Scope names application tools, FU-012); design-spec "SR-003 revision"
- Intended behavior changed: No (SR-002's "every native tool" now reaches the tools it missed)
- Approval: no renewed approval needed
- Classification: `Small` / `Low`
- Handoff: revision to `/implementation_engineer`; `/api_e2e_engineer` informed

#### Notes after SR-003 (2026-12-10)

- API/E2E round 1 on IR-001 (`99b5d5457e`, SR-002): Pass, 94.6 %, every critical criterion directly proven (`a8fdb54033`, `api-e2e-execution-coverage-report.md`); returned to the Solution Designer because SR-003 revises the validated code. Round 2 follows IR-002 through the normal route.
- Decision on the implementation engineer's question 1 (evidence-only, no requirement change): the "Error: " a model reads in front of a failed tool result comes from the prompt renderers' label for every failed tool result, not from `ToolPhase`; the stream event and the stored trace carry the plain message. It is not one of the internal prefixes REQ-002 removes; no change.

### SR-004 — The JSON-text rule in the tools' shared parsers

- Phase: Design (Design Impact from implementation IR-002), with a scope decision within the user's direction (DEC-004)
- Triggering evidence: `evidence/IMP-11-sr003-existing-tests.log` (8 project-task tests fail under SR-003's change: tested native/MCP parity and raw-input coercion)
- Prior status: SR-003 designed, not implemented (attempt reverted; code at `99b5d5457e`)
- Current status: design Ready (SR-004); SR-003's change withdrawn
- IDs affected: Scope Guardrail (In Scope, Out Of Scope), DEC-004; design-spec "SR-004 revision"
- Intended behavior changed: Yes, within the user's "any tool" direction: the project-task, computer and `send_message_to` tools now also accept JSON text on the other runtimes' MCP surface (only values refused today change)
- Approval: Solution Designer within the direction; user informed 2026-12-10
- Classification: `Small` / `Low`
- Handoff: revision to `/implementation_engineer`
