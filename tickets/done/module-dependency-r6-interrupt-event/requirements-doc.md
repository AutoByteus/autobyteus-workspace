# Round 6 · One owner for the interruption source event

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-99** (part of autobyteus-98), project_f34a9537-07d7-449a-b78f-16368f1aa619. Source item: Round 3 FU-002, second fact. Base origin/personal `64ff07346d`.
- Evidence: investigation-notes.md E1–E14.

## Problem And Desired Outcome

When a turn is interrupted, core memory writes two kinds of record with `source_event` `AgentTurnInterruptedEvent`: the operation-boundary note and the interrupted results of the turn's open tool calls (E1). The value is spelled as a literal in core's two writers (the runner, and the memory manager's default) and in two readers (core's boundary-note reader and the server's interrupted-tool-result rule) (E2, E3). If one copy drifts, the next prompt loses its cancellation note, or a stopped native tool call reads as failed in run replay when its error is not a known interruption text (E5, E15). No test connects core's writer to the server's reader (E9).

Desired: one production definition, in core memory, used by every writer and reader. Stored values and behavior stay unchanged, and a test fails if a reader and the writer disagree (autobyteus-99 done-when).

## Stakeholders, Actors And Outcomes

- Maintainers of core memory and the server's replay and journal: one place to change the value.
- Users: unchanged behavior. A stopped turn's next prompt still carries the note, and a stopped call still reads "Stopped" in run replay.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Contract · Changed | Maintainer follows where the interruption source event is defined | Four literal copies: two writers, two readers (E2–E4) | One definition in core memory; all four use it. No new dependency direction or cycle | Supported Normal Scenario · 99 done-when; R3 FU-002 |
| UC-002 | System · Refactored | A native turn is interrupted (user stop or shutdown) | Runner closes open calls with interrupted results and writes the boundary note, both with `source_event` `AgentTurnInterruptedEvent` (E2) | Same records, same bytes | Supported Normal Scenario · E2, E9, E11 |
| UC-003 | System · Refactored | The next LLM request of that run is prepared | `getOperationBoundaryNoteContent` finds the note by type and source event, and the note is in the prompt (E3, E9) | Same | Supported Normal Scenario · E3, E9 |
| UC-004 | System · Refactored | Run replay reads a native interrupted tool result | `isInterruptedToolResult({ sourceEvent, error })` matches the source event (or a known interruption error), so the call reads "Stopped". The work journal decides by error only (E3, E15) | Same | Supported Normal Scenario · E3, E15 |

### Rejected Or Unclear Scenarios

- Changing or deriving the stored value from the event class name: rejected (E6).
- Narrowing `finalizePendingToolCallsForTurn`'s options so the method always writes the value: rejected for this round (DEC-003).
- `TOOL_EXECUTION_INTERRUPTED_TEXT`: a different fact (E14). Not touched.

## Scope Guardrail (Mandatory)

### In Scope

- C: a new leaf owner constant. Runner :121 and :128, memory-manager :393 and operation-boundary-trace :11 use it.
- S: `tool-result-interruption.ts` :24 uses core's constant, and its comment (:12–14) is corrected.
- A new server test connecting core's real writer to the server's reader through a stored record.

### Out Of Scope

- The `AgentTurnInterruptedEvent` class and its `instanceof` users (E6); other source events; `TOOL_EXECUTION_INTERRUPTED_TEXT` (E14); existing test literals and snapshots (E11); rule files; the frozen migration copy.

### Non-Goals

- Any change to stored data, to what the model is told, or to replay and journal output.

### Preserved Behavior Boundary

- Stored records for a fixed interrupted turn are byte-identical (apart from today's random IDs and clock times). The event-sequence snapshot is unchanged. Replay and journal output are unchanged.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): an independent architecture review before implementation and an independent code review before merge.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Exactly one production definition of the stored source event `AgentTurnInterruptedEvent`, in core memory. Core's runner (both writes), the memory manager's default, core's boundary-note reader and the server's interrupted-tool-result rule use it; no production literal copy remains in C or S `src` (frozen migrations excepted). Dependencies point from the server to core; no new two-way module pair (the 98 check passes). | E2–E4, E7, E13 · DEC-002 |
| REQ-002 | UC-002, UC-003 | An interrupted native turn stores the same records as today, and the next prompt carries the same note. | E2, E3, E9, E11 |
| REQ-003 | UC-004 | A native interrupted tool result still reads as interrupted in run replay, including when its error is not a known interruption text; the server's rule accepts exactly the same records as today, and the journal is unchanged. | E3, E11, E15 |
| REQ-004 | UC-001–004 | A test fails if a reader and the writer disagree: core's writer against core's reader, and core's writer against the server's reader. | 99 done-when; E9, E10 |
| REQ-005 | UC-001 | The server rule's comment states where the value comes from (core), replacing the claim that it must keep its own literal. | E4 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 · UC-001 | `git grep` over C and S `src` (excluding `app-data-migrations/frozen`) finds the string `'AgentTurnInterruptedEvent'` / `"AgentTurnInterruptedEvent"` once, in the core owner module. Remaining hits of the identifier are the class and its `instanceof` users (E6) and comments, each classified. `pnpm check:module-cycles --ticket`: no added pair. Core, server and web typechecks pass on a fresh start (clean clone, `pnpm install --frozen-lockfile` only), and the server build resolves the new module. | Source inspection, graph check, fresh-start gates (DESIGN.md rule 12) |
| AC-002 | REQ-002 · UC-002, UC-003 | Existing core tests pass unchanged, with literal oracles and an unchanged event-sequence snapshot: the runner unit test, memory-manager tests, agent-runtime integration and event-sequence integration. | Core tests, no snapshot update |
| AC-003 | REQ-003 · UC-004 | Existing server tool-result-interruption, replay and journal tests pass unchanged. | Server tests |
| AC-004 | REQ-004 · UC-001–004 | A new server test builds core's real `MemoryManager` with a file store in a temp dir, opens a tool call, and calls `finalizePendingToolCallsForTurn(turnId, 'agreement-test-stop')`: a non-empty reason in neither `INTERRUPTION_ERRORS` value, so only the source event can decide (E15). It reads the stored tool-result record back, calls `isInterruptedToolResult` with the shape run replay uses, `{ sourceEvent, error }`, and asserts true. A guard assertion checks that `isInterruptedToolResult({ error })` alone is false for that record, so the test proves the source event decided. The test spells no source-event value and does not import the constant. Mutation proofs, each reverted: (1) core memory-manager's default (:393) set to another literal → the new test fails; (2) the server rule's entry set to another literal → the new test fails; (3) core runner's boundary `sourceEvent` (:128) set to another literal → an existing core test fails (event-sequence snapshot or runner test); (4) core's boundary reader set to another literal → an existing core test fails (memory-manager interrupted-projection test); (5) core runner's tool-result `source` (:121, the production write) set to another literal → an existing core test fails (runner test :140 or the event-sequence snapshot). | New test plus recorded mutation runs (ARCH-REV-001 AR-001, AR-003) |

## UI, Interaction, And Experience Requirements

None.

## Quality And Non-Functional Requirements

- The new core module has no imports (leaf).

## Data Continuity And Acceptable Loss

No data change; existing records read the same.

## External Contracts And Dependencies

- The stored raw-trace record format (core memory) is unchanged.

## Supplemental Artifacts

None.

## Assumptions

- The new `autobyteus-ts/memory/*.js` subpath resolves like Round 5's (E7; proven by AC-001's fresh start).

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "ask a project task manager to create a relevant task for you and then you continue the next round". The Task is autobyteus-99, and its done-when, direction and constraints are adopted as written (investigation-notes "Initial Request"). This does not cover a release. | User · Decided |
| DEC-002 | The owner is a leaf module in core memory, `memory/turn-interruption-trace.ts`, exporting `AGENT_TURN_INTERRUPTED_SOURCE_EVENT` (E7 naming). It is not in operation-boundary-trace.ts, because the value also marks tool results and the server's tool-result rule should not depend on the boundary module. The value stays a literal there, not derived from the class name (E6). The server reads it from core, the writer's package (E4), not from a shared contract package: core already is the contract owner of stored raw traces. | Solution Designer · Decided |
| DEC-003 | Keep `finalizePendingToolCallsForTurn`'s options; the runner and the default both name the constant. Narrowing the method to always write the value would remove a redundant argument. But it would change the event-sequence snapshot's recorded call arguments and the runner test (E8) without changing behavior, and the done-when asks that existing tests show behavior unchanged. | Solution Designer · Decided |
| DEC-004 | Standing user rule (2026-12-13): every design goes through the architecture reviewer and the code reviewer, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule (2026-12-14): a round that passes its reviews and validation is finalized without asking: archive, `--no-ff` merge and push to `personal`, checkout update, cleanup. No release. Per autobyteus-99: re-fetch before the merge, and tell the Project Task Manager the merge commit. | User; Task 99 · Applies |

## Traceability

UC-001 → REQ-001, REQ-005 → AC-001; UC-002/003 → REQ-002 → AC-002; UC-004 → REQ-003 → AC-003; all → REQ-004 → AC-004.

## Architecture Phase Input

- Owner placement and naming (DEC-002), API kept (DEC-003), the cross-package agreement test (AC-004), rule 12's fresh start.

## Readiness Check

### Content Ready For Approval

- Every spelling located and classified (E2–E6, E14); test coverage gap identified (E9); graph effect known (E13).

### Approved Basis Ready For Design

- Yes. SR-001.
