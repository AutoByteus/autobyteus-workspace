# Round 5 · Core owns its hidden trace types; the server names them through core

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task autobyteus-98 (project_f34a9537-07d7-449a-b78f-16368f1aa619), re-read 2026-12-14, unchanged. Source item: Round 3 FU-002, first fact. Base origin/personal `a3492e07f0`.
- Evidence: investigation-notes.md E1–E11.

## Problem And Desired Outcome

Core writes four hidden trace types (runtime machinery the agent's reader should not see as work). Two of them, `system_instruction` and `output_limit_recovery`, have owner constants in core. The server's work journal spells them again as string literals (E1). The third, `llm_request_recovery`, has no constant at all: core writes it as a literal and the journal repeats it (E3). The server's type of the system-instruction record repeats that record's two identity values too (E5). Because the journal's `traceType` is a plain string, a drifted spelling compiles. The record then falls through to the journal's catch-all and is shown with its content, which for a system instruction is the whole prompt (E1).

Desired: each core-owned hidden trace type has exactly one production definition, in core. Core's writer and the server's journal and record type all use it. Nothing stored or shown changes.

## Stakeholders, Actors And Outcomes

- Maintainers of core memory and the server journal: one place to change a hidden trace type.
- Journal readers (users, agents reading Work Journals): unchanged output.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Contract · Changed | Maintainer follows where a hidden trace type is defined | `system_instruction` and `output_limit_recovery`: constant in core plus literal in the journal; `llm_request_recovery`: literals in core and the journal, no owner; run-scope record type repeats `system_instruction` / `SYSTEM_INSTRUCTIONS_SUPPLIED` (E1–E5) | One definition each, in core; every production use names it. No new dependency direction or cycle | Supported Normal Scenario · Task 98 group C; Round 3 FU-002 |
| UC-002 | System · Refactored | A native run's LLM request is rolled back (`LlmRequestRecoveryBoundary.restore`) | Stores a trace with `trace_type` `llm_request_recovery` (E3) | Same record, same bytes | Supported Normal Scenario · E3, E9 |
| UC-003 | System · Refactored | A Work Journal is written for a run whose memory holds `system_instruction`, `llm_request_recovery` or `output_limit_recovery` records | Each is omitted as runtime machinery (E1) | Same: omitted, same reason, same journal text | Supported Normal Scenario · E1, E9 |
| UC-004 | System · Passing through | The server reads a run-scope system-instruction record into `MemoryRunTraceEvent` | Typed by literals (E5) | Same values, typed from core's constants | Supported Normal Scenario · E5 |

### Rejected Or Unclear Scenarios

- Replay event kinds (`kind: "system_instruction"`), `AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED`, the web's activity kinds: separate contracts (E6). Not touched.
- `tool_continuation`: historical, no writer (E7). Not touched.
- A typed vocabulary of all stored trace types: a wider change (E8). Follow-up FU-001.

## Scope Guardrail (Mandatory)

### In Scope

- C: an owner constant for `llm_request_recovery`; core's writer uses it.
- S: the journal's three literals (non-tool-record-lines.ts:70, :72, :73) and the run-scope record type's two literals (models.ts:41, :42) name core's constants.

### Out Of Scope

- The interruption source event `AgentTurnInterruptedEvent` (Round 3 FU-002 second fact; next round). Server-owned trace types and `RuntimeMemoryTraceType`. Replay kinds, run-event types, the web, the frozen migration copy, docs beyond what delivery's doc sync finds stale, tests' literal oracles.

### Non-Goals

- Changing any stored value, journal text, replay output, or which records the journal shows.

### Preserved Behavior Boundary

- Stored raw traces byte-identical for fixed input (apart from IDs and times that are random or clock-based today). Journal files identical for the same memory. Snapshots unchanged.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): an independent architecture review before implementation and an independent code review before merge.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Exactly one production definition each for the trace types `system_instruction`, `output_limit_recovery` and `llm_request_recovery`, and the source event `SYSTEM_INSTRUCTIONS_SUPPLIED`, all in core memory. Core's `llm_request_recovery` writer and the server's journal and run-scope record type use them; no production literal copy remains in core or server `src` (frozen migrations excepted). Dependencies point from the server to core; no new cycle or folder pair. | E1–E5, E10 · DEC-002, DEC-003 |
| REQ-002 | UC-002 | A rolled-back LLM request stores the same record as today, including `trace_type` `llm_request_recovery`. | E3, E9 |
| REQ-003 | UC-003 | The journal omits the three record types exactly as today, with the same reason, and its output for any memory is unchanged. | E1, E9 |
| REQ-004 | UC-004 | `MemoryRunTraceEvent` accepts the same values as today. | E5 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep` over C and S `src` (excluding `app-data-migrations/frozen`) finds each of the four values written once as a code value, in its core owner module (doc comments such as C memory-manager.ts:437 aside). Hits that remain are other contracts (E6) and the historical `tool_continuation` case, each named in the evidence. `pnpm check:module-cycles --ticket`: no added pair, no finding. Server and core typechecks pass, and the web typecheck passes. On a fresh start (clean clone, `pnpm install --frozen-lockfile` only), the server typecheck and the server build resolve the new core module through built `dist`. | Source inspection, ticket graph check, fresh-start gates (DESIGN.md rule 12) |
| AC-002 | REQ-002 · UC-002 | Existing core recovery tests and the agent-loop event-sequence snapshot pass unchanged, with literal `'llm_request_recovery'` oracles. | Core unit and integration tests, no snapshot update |
| AC-003 | REQ-003 · UC-003 | Existing journal renderer tests pass unchanged, with their literal record types. A journal rendered from a fixed memory holding all three types is byte-identical before and after. | Server journal tests; before/after comparison |
| AC-004 | REQ-004 · UC-004 | Server typecheck passes with the run-scope type derived from core's constants; existing memory/history tests pass. | Typecheck, focused tests |

## UI, Interaction, And Experience Requirements

None.

## Quality And Non-Functional Requirements

- The new core module has no imports (leaf), like `output-limit-recovery-trace.ts`.

## Data Continuity And Acceptable Loss

No data change; no loss.

## External Contracts And Dependencies

- The stored raw-trace record format (core memory) is unchanged.

## Supplemental Artifacts

None.

## Assumptions

- The `autobyteus-ts/memory/*.js` subpath resolves for a new file exactly as for existing ones (E4). To be proven by AC-001's fresh start.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user asked me to plan the rounds and go ahead (Round 4), and on 2026-12-14 said to continue after the urgent ticket. The next item of the plan is Round 3 FU-002, one fact at a time; this round is its first fact. This direction does not cover a release. | User direction; Solution Designer · Decided |
| DEC-002 | Include the run-scope record type (models.ts:41–42). It is the server's spelling of the same core record identity (E5), costs a type-only import, and removing one copy of a fact while leaving the other would leave the drift in place. Replay kinds and run-event types are other contracts and stay out (E6). | Solution Designer · Decided |
| DEC-003 | `llm_request_recovery` gets its own leaf owner module in core memory, following E4's pattern, so the server imports a constant without importing the recovery machinery (E3). | Solution Designer · Decided |
| DEC-004 | Standing user rule (2026-12-13): every design goes through the architecture reviewer and the code reviewer, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule (2026-12-14): a round that passes its reviews and validation is finalized without asking: archive, `--no-ff` merge and push to `personal`, checkout update, cleanup. No release. | User · Applies |

## Traceability

UC-001 → REQ-001 → AC-001; UC-002 → REQ-002 → AC-002; UC-003 → REQ-003 → AC-003; UC-004 → REQ-004 → AC-004.

## Architecture Phase Input

- Owner module placement (DEC-003), the type derivation (DEC-002), and rule 12's fresh-start proof for a new core module (E11).

## Readiness Check

### Content Ready For Approval

- Every spelling classified (E1–E8), oracles identified (E9), graph and gate effects known (E10, E11).

### Approved Basis Ready For Design

- Yes. SR-001.
