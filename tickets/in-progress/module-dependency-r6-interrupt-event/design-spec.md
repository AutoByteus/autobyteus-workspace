# Design Spec · Round 6 · One owner for the interruption source event

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–005, AC-001–004, DEC-001–005). Task autobyteus-99.
- Evidence: investigation-notes.md E1–E14.
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

When a native turn is interrupted, `AgentTurnRunner` asks memory to close the turn's open tool calls and then writes an operation-boundary note. Both kinds of record carry `source_event` `AgentTurnInterruptedEvent`. Core's boundary-note reader selects the note by type and that source event for the next prompt. The server's `isInterruptedToolResult` recognizes native stopped calls by it when run replay passes the source event; the journal decides by error only (E3, E15). Each of the four sites spells the value, and the server's comment wrongly says it cannot get it from core (E1–E4).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One new one-constant core leaf; five literal sites in four files become the name (runner :121 and :128, memory-manager :393, operation-boundary-trace :11, server tool-result-interruption :24); one server comment corrected; one new server test.
- **architectural_risk: Low.** No behavior, data or API change. Existing dependency directions only (E13). The new core subpath's built resolution is proven by a fresh start.
- Route: Small/Low matches the direct rule. Per the standing user rule (DEC-004), the Architecture Reviewer comes first, and the implementation gets an independent code review before merge.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1–E3 | runner :121, :128; memory-manager :393; operation-boundary-trace :11; S tool-result-interruption :24 | Two writers, two readers, all literals | One constant, all five sites | — |
| E4 | S tool-result-interruption :12–14 | Comment's premise is wrong (S can import C) | S reads from C; fix the comment | — |
| E6 | agent-events.ts:63, status users | Class matched by `instanceof`; stored value equals the class name | Keep a literal owner; do not derive from `.name` | — |
| E7 | NATIVE_INPUT_TRACE_SOURCE_EVENT, SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT; memory leaf modules | Naming and placement pattern | `memory/turn-interruption-trace.ts`, `AGENT_TURN_INTERRUPTED_SOURCE_EVENT` | — |
| E8 | runner test :140; snapshot :4346, :4685 | Call arguments are recorded | Keep the method's options (DEC-003) | — |
| E9, E10 | event-sequence snapshot; S tool-result-interruption test; S tests using C MemoryManager | Core writer↔reader covered; core writer↔S reader not | New S agreement test | — |
| E13 | imports | No new pair expected | Ticket graph check | Measured in validation |

## Intended Change

1. **New core owner** `autobyteus-ts/src/memory/turn-interruption-trace.ts`. It has no imports and exports `AGENT_TURN_INTERRUPTED_SOURCE_EVENT = 'AgentTurnInterruptedEvent'`. Its doc comment says: the stored `source_event` of the records memory writes because a turn was interrupted (the operation-boundary note and the interrupted results of the turn's open tool calls). It equals the runtime event's class name, but it is stored data: kept as a literal so a class rename cannot change stored records. Readers: core's boundary-note reader and the server's interrupted-tool-result rule.
2. **Core writers.** `agent-turn-runner.ts:121` passes `source: AGENT_TURN_INTERRUPTED_SOURCE_EVENT`, and `:128` writes `sourceEvent: AGENT_TURN_INTERRUPTED_SOURCE_EVENT`. `memory-manager.ts:393` defaults with `options.source ?? AGENT_TURN_INTERRUPTED_SOURCE_EVENT`.
3. **Core reader.** `operation-boundary-trace.ts:11` compares with the constant (same-folder import).
4. **Server reader.** `tool-result-interruption.ts` imports the constant from `autobyteus-ts/memory/turn-interruption-trace.js`, uses it in `INTERRUPTION_SOURCE_EVENTS`, and the comment's native bullet says the memory manager writes core's `AGENT_TURN_INTERRUPTED_SOURCE_EVENT`, which this rule reads by name.
5. **New server test** (location suggestion: `autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts`; the implementer may fold it into the existing tool-result-interruption test file). It uses core's real `MemoryManager` with `FileMemoryStore` in a temp dir: start a turn, `ingestToolIntents` one call, then `finalizePendingToolCallsForTurn(turnId, 'agreement-test-stop')`. The reason must be non-empty and in neither `INTERRUPTION_ERRORS` value: `user_interrupt` or an empty reason (which becomes `Tool execution interrupted.`) would let the error decide, and the test could not fail (E15, ARCH-REV-001 AR-001). It reads the stored `tool_result` record back from the store and calls `isInterruptedToolResult` with run replay's shape, `{ sourceEvent, error }`, taken from the stored record (through the server's raw-trace normalizer where practical), and asserts true. A guard assertion checks that `isInterruptedToolResult({ error })` for the same record is false, so the source event is what decided. It must not import the constant, and it spells no source-event value, so it fails whenever core's writer and the server's reader disagree.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-ts/src/memory/turn-interruption-trace.ts` (new) | Owner constant, doc comment | REQ-001 |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | :121, :128 use the constant; import | REQ-001, REQ-002 |
| `autobyteus-ts/src/memory/memory-manager.ts` | :393 default uses the constant; import | REQ-001, REQ-002 |
| `autobyteus-ts/src/memory/operation-boundary-trace.ts` | :11 uses the constant; import | REQ-001, REQ-002 |
| `autobyteus-server-ts/src/agent-memory/domain/tool-result-interruption.ts` | :24 uses the constant; comment :12–14; import | REQ-001, REQ-003, REQ-005 |
| new server test (see Intended Change 5) | Writer↔reader agreement | REQ-004 |

Not changed: the event class and its `instanceof` users, `finalizePendingToolCallsForTurn`'s signature (DEC-003), existing tests and snapshots (literal oracles), `TOOL_EXECUTION_INTERRUPTED_TEXT`, rule files, the frozen migration copy, other source events. Docs (E12) stay true; delivery's doc sync may name the constant.

## Terminology

- **Interruption source event:** the stored `source_event` of records written because a turn was interrupted. No new domain word; GLOSSARY unchanged.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Four literal spellings (E2–E4) | One owner; five uses | DS-001 |
| UC-002 | Refactored | Interrupt → `AgentTurnRunner` catch → `finalizePendingToolCallsForTurn(…, { source: literal })` → `ingestToolResults` → store; → `appendRawTrace({ traceType: OPERATION_BOUNDARY_TRACE_TYPE, sourceEvent: literal })` → store | Same with the constant | DS-002 |
| UC-003 | Refactored | Next request → `projectWorkingContextForNextLlm` → `getOperationBoundaryNoteContent` (literal) → note in prompt | Same with the constant | DS-003 |
| UC-004 | Refactored | Run replay → `isInterruptedToolResult({ sourceEvent, error })` (raw-trace-to-historical-replay-events.ts:97; literal set) → "Stopped" | Same with core's constant. The journal (error only, result-envelopes.ts:146) is untouched | DS-004 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause: one stored value with four independent spellings across a writer package and a reader package, without a test that ties the two packages together. The fix puts every spelling at the owner and adds the missing cross-package test. That is the same remedy as Rounds 3–5, plus the agreement test the Task asks for.
- No new abstraction beyond the one constant.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Stored raw-trace records: unchanged value, unchanged field.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Bounded local | UC-001 | DS-002–004 | Need for the value | The value | `turn-interruption-trace.ts` | One definition |
| DS-002 | Primary | UC-002 | — | Turn interrupted | Interrupted results and boundary note stored | `AgentTurnRunner` (when), `MemoryManager` (records) | The writes |
| DS-003 | Primary | UC-003 | — | Next LLM request prepared | Note in prompt | `MemoryManager` with `getOperationBoundaryNoteContent` | What the model is told |
| DS-004 | Primary | UC-004 | — | Run replay reads a tool result | "Stopped" vs failed | `isInterruptedToolResult` | What users see in replay |

## Primary Execution Spine(s)

DS-002 to DS-004 as above. Only the value's source changes.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

DS-001.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | A user stops a native turn. The runner has memory close the open calls as interrupted, then appends the boundary note; both records name core's interruption source event | runner, memory manager, store | runner (when), memory (records) | value (leaf) |
| DS-003 | Preparing the next request, memory finds the latest boundary note of the turn by type and source event and adds it to the prompt | memory manager, boundary reader | memory | value (leaf) |
| DS-004 | Run replay asks whether a stored result is an interruption, passing its source event and error. A native one matches core's source event, which decides whenever the error is not a known interruption text | replay transformer, `isInterruptedToolResult` | server agent-memory domain | value (core leaf) |

## Spine Actors / Main-Line Nodes

`AgentTurnRunner`, `MemoryManager.finalizePendingToolCallsForTurn` / `appendRawTrace` / `projectWorkingContextForNextLlm`, `getOperationBoundaryNoteContent`, `isInterruptedToolResult`.

## Ownership Map

- Core memory owns the stored value (new leaf). The runner owns when to write, the memory manager owns the records, core's reader owns selecting the note, and the server agent-memory domain owns the interruption rule, which reads core's value.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if misplaced |
| --- | --- | --- | --- | --- | --- |
| Interruption source event value | DS-002–004 | writers, readers | the stored string | one definition | lost cancellation note; stopped call shown as failed (E5) |
| Agreement test | DS-002, DS-004 | maintainers | prove C writer ↔ S reader where only the source event decides | the packages were untied (E9); known error texts mask the source event (E15) | drift passes every test |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| A constant for the value | `AgentTurnInterruptedEvent`, `SOURCE_EVENT` | C and S src | none (only the class) | New leaf owner |
| Real MemoryManager in a server test | `autobyteus-ts/memory/memory-manager` in S tests | 5 files (E10) | yes | Reuse the pattern |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Interruption source event | `AGENT_TURN_INTERRUPTED_SOURCE_EVENT` in `memory/turn-interruption-trace.ts` | Yes | Matches `*_SOURCE_EVENT` (E7) | Low | none |

## Dependency Rules

- S → C only. The new leaf imports nothing. C agent/loop → C memory already exists, and memory → memory is same-folder. No new folder pair (E13).

## Interface Boundary Mapping

- Public subpath `autobyteus-ts/memory/turn-interruption-trace.js` (new), covered by C's `./*` export (as in Round 5).

## Interface Boundary Check

- Only the exported constant is imported.

## Subsystem / Capability-Area Allocation

C memory (owner); C agent loop (writer); S agent-memory domain (reader); S tests.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None introduced.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `turn-interruption-trace.ts` | The interruption source event value |
| other changed files | Unchanged responsibilities |
| new server test | C writer ↔ S reader agreement |

## Applied Patterns

- Leaf owner module per stored trace fact (E7); a cross-package test through real objects (E10).

## Target Subsystem / Folder / File Mapping

New file in `autobyteus-ts/src/memory/`, beside `operation-boundary-trace.ts`.

## Folder Boundary Check

Unchanged.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

- Literal copies are removed. The server comment's wrong premise is removed.

## Removal / Decommission Plan (Mandatory)

- Five literals and one comment sentence; nothing else.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| `AgentTurnInterruptedEvent.name` | Ties stored data to a class name (E6) |
| Put the constant in operation-boundary-trace.ts | The value also marks tool results; the server's tool-result rule should not import the boundary module |
| A shared contract package for S to read | Core already owns the stored raw-trace contract; no new package for one string |
| Narrow `finalizePendingToolCallsForTurn` | Changes recorded call arguments and the runner test without behavior gain (DEC-003) |
| Replace test literals with the constant | Tests would stop being independent oracles (E11) |

## Concrete Examples / Shape Guidance

```ts
// autobyteus-ts/src/memory/turn-interruption-trace.ts
/**
 * Stored `source_event` of the records memory writes because a turn was interrupted: the operation-boundary
 * note and the interrupted results of the turn's open tool calls. It equals the runtime event's class name
 * (`AgentTurnInterruptedEvent`) but is stored data, so it stays a literal here: renaming the class must not
 * change stored records. Read by `getOperationBoundaryNoteContent` and the server's `isInterruptedToolResult`.
 */
export const AGENT_TURN_INTERRUPTED_SOURCE_EVENT = 'AgentTurnInterruptedEvent';
```

## Change / Refactor Sequence

1. Core leaf and its four core uses. 2. Server rule and comment. 3. New server test. 4. Proofs.

## DESIGN.md Rule 12 Obligations

- **What the gates read:** core's built `dist`, now including `memory/turn-interruption-trace.js`. It is built by the existing single owner `prepare:source` → `prepare:shared` (server `pretypecheck` / `prebuild`, and the web `prepare:shared-types`, which runs it). Unchanged.
- **Fresh-start proof:** clean clone, `pnpm install --frozen-lockfile` only, then server typecheck, server build and web typecheck.
- **Build-only release run:** not applicable. No build step or gate changes (as in Round 5, accepted by ARCH-REV-001 there).

## Key Tradeoffs

- One more tiny core module vs. a constant in an existing module. The leaf names the fact and keeps the server's imports minimal.

## Risks

- None beyond built resolution (fresh start). The values are identical.

## Design Walk (Mandatory)

- A user stops a turn with an open tool call. The runner closes it and writes the boundary, both with the constant. The stored bytes and the event-sequence snapshot are unchanged.
- Next request: the reader finds the note by the constant, and the prompt is unchanged.
- Run replay of a call stopped for any reason: the server's rule matches core's constant, so the call reads "Stopped". The journal still decides by error, unchanged.
- Someone writes a different literal in one place: the new server test (C writer ↔ S reader, with a reason only the source event can decide) or the existing core tests (C writer ↔ C reader, and the runner's two writes) fail, as AC-004's five mutations prove.

## Guidance For Implementation

- Keep the product diff to the six files above. Do not change existing tests or snapshots.
- Proofs to record: AC-001 (`git grep` for the quoted value and the identifier over C/S `src`, every hit classified; `pnpm check:module-cycles --ticket`; fresh-start server typecheck, server build and web typecheck); AC-002 (core runner, memory-manager, agent-runtime and event-sequence tests, no snapshot update); AC-003 (server tool-result-interruption, run-history replay and work-journal tests); AC-004 (the new test with its guard assertion, plus the five mutation runs with their failing output, all reverted; mutation (5) is runner :121, the production tool-result write).
- No user nodes, no real data, no release.
