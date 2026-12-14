# Design Spec · Round 5 · Core owns its hidden trace types; the server names them through core

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ/AC-001–004, DEC-001–005).
- Evidence: investigation-notes.md E1–E11.
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

Core memory owns the stored raw-trace record and writes four hidden record kinds: system instruction, output-limit recovery, LLM-request recovery, operation boundary. Three already have leaf owner modules; LLM-request recovery does not (E2–E4). The server's Work Journal decides per trace type whether a record is shown. It imports core's constant for `operation_boundary` (Round 3) but spells the other three again (E1). The server's memory domain type for the run-scope system-instruction record spells that record's type and source event again (E5).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One new 1-constant core leaf module; one core literal replaced; three journal `case` labels and two type literals replaced by imported names.
- **architectural_risk: Low.** No behavior, data or contract change; dependency direction S → C already exists for both server files (E1, E5); no new folder pair (E10). The one structural addition is a new core module that the server's built path must resolve (E11), proven by a fresh start.
- Route: Small/Low matches the direct rule. Per the standing user rule (DEC-004), the Architecture Reviewer comes first, and the implementation gets an independent code review before merge.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | S/src/agent-work-journal/rendering/non-tool-record-lines.ts:1,68–76 | Uses core's operation-boundary constant; three literals for other core types; `traceType` is `string` | Replace the three literals with core's names | — |
| E2 | C/src/memory/models/system-instruction-trace.ts:1–2; C/src/memory/output-limit-recovery-trace.ts:5 | Owners exist | Reuse | — |
| E3 | C/src/memory/llm-request-recovery.ts:97 | Only writer; literal; module is not a leaf | New leaf owner module | — |
| E4 | operation-boundary-trace.ts, turn-failure-trace.ts, S imports | One leaf module per trace type; S already imports `autobyteus-ts/memory/*.js` | Follow the pattern | — |
| E5 | S/src/agent-memory/domain/models.ts:38–46 | Run-scope record typed by literals | `typeof` core constants | — |
| E6–E8 | replay kinds, run events, web, frozen, `tool_continuation`, server-owned types | Other contracts or out of this fact | Leave unchanged | FU-001 for the wider vocabulary |
| E9 | journal renderer test, core recovery test, loop snapshot | Literal oracles | Keep unchanged | — |
| E10, E11 | graph; prepare steps | No new pair expected; new `dist` file must resolve | Ticket graph check; fresh-start proof | Measured in validation |

## Intended Change

1. **Core, new owner module** `autobyteus-ts/src/memory/llm-request-recovery-trace.ts`. It has no imports and exports `LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery'`, with a doc comment: the trace type of the hidden note recorded when an LLM request is rolled back (`LlmRequestRecoveryBoundary.restore`), not shown as chat or journal work.
2. **Core writer** `llm-request-recovery.ts:97` uses `traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE` (imported from `./llm-request-recovery-trace.js`).
3. **Server journal** `non-tool-record-lines.ts` imports `SYSTEM_INSTRUCTION_TRACE_TYPE` (`autobyteus-ts/memory/models/system-instruction-trace.js`), `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE` (`autobyteus-ts/memory/output-limit-recovery-trace.js`) and `LLM_REQUEST_RECOVERY_TRACE_TYPE` (`autobyteus-ts/memory/llm-request-recovery-trace.js`). Lines 70, 72 and 73 become `case` labels with those names. Group, order and the omit reason are unchanged.
4. **Server record type** `models.ts:41–42`: `traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE; sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT;` with an `import type` of both from `autobyteus-ts/memory/models/system-instruction-trace.js`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` (new) | Owner constant, doc comment, no imports | REQ-001 |
| `autobyteus-ts/src/memory/llm-request-recovery.ts` | Use the constant at :97; add the import | REQ-001, REQ-002 |
| `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts` | Three case labels → core names; imports | REQ-001, REQ-003 |
| `autobyteus-server-ts/src/agent-memory/domain/models.ts` | Two literal types → `typeof` core constants; type import | REQ-001, REQ-004 |

Not changed: tests (literal oracles stay, E9), snapshots, the frozen migration copy, replay kinds, run-event types, the web, server-owned trace types, `tool_continuation`, `AgentTurnInterruptedEvent` (next round), rule files. Docs: C/docs/agent_memory_design.md:523 names the value and stays true. Delivery's doc sync may add the constant's name where a doc lists trace-type owners.

## Terminology

- **Hidden trace type:** a raw-trace type that core writes as runtime machinery, not shown as chat or journal work (the journal's D5 group). Matches GLOSSARY "raw traces"; no new domain word in code.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Owners plus copies (E1–E5) | One owner each; uses import it | DS-001 |
| UC-002 | Refactored | LLM phase rollback → `LlmRequestRecoveryBoundary.restore` → `host.appendRawTrace({ traceType: 'llm_request_recovery', … })` → MemoryManager → store (E3) | Same with `LLM_REQUEST_RECOVERY_TRACE_TYPE` | DS-002 |
| UC-003 | Refactored | Journal writer → `nonToolRecordLine(record)` → `switch (record.traceType)` → literal cases → omitted (E1) | Same with core's names | DS-003 |
| UC-004 | Passing through | Memory read → `MemoryRunTraceEvent` (literal types) (E5) | Same values, derived types | DS-003 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause: the value of a fact owned by core memory is spelled in a consumer, so the two can drift silently (a `string`-typed switch, E1). The fix moves every production spelling to the owner, which is the same cause and remedy as Rounds 3 and 4.
- No workaround, no new abstraction beyond one owner constant that follows the existing pattern (E4).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Stored raw-trace record: unchanged. `trace_type` values and `source_event` are the same strings; the constants hold the existing values.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Bounded local | UC-001 | DS-002 at the writer; DS-003 at the journal switch and record type | Need for a hidden trace type's value | The value | Core memory owner modules | One definition per type |
| DS-002 | Primary | UC-002 | — | LLM request rolled back | Recovery trace stored | `LlmRequestRecoveryBoundary` | Core's only writer of this type |
| DS-003 | Primary | UC-003, UC-004 | — | Journal written from a run's memory | Journal line or omission | `nonToolRecordLine` | What the reader sees |

## Primary Execution Spine(s)

DS-002 and DS-003 above; unchanged except for where the value comes from.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

DS-001.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | An LLM request is rolled back; the recovery boundary restores the context and asks memory to append a hidden trace, typed with core's recovery constant | recovery boundary, memory manager, store | recovery boundary | type value (leaf owner) |
| DS-003 | The journal reads each record and, by its type, shows or omits it. System-instruction and both recovery records are matched by core's names and omitted as runtime machinery | journal writer, `nonToolRecordLine` | journal rendering | type values (core owners) |

## Spine Actors / Main-Line Nodes

`LlmRequestRecoveryBoundary`, `MemoryManager.appendRawTrace`, `nonToolRecordLine`, `MemoryRunTraceEvent`.

## Ownership Map

- Core memory owns the hidden trace types and the system-instruction record's identity (E2, new leaf for E3). The journal owns which types are shown (D5). The server memory domain owns its read model (`MemoryTraceEvent`), whose run-scope variant now derives its literal types from core.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if misplaced |
| --- | --- | --- | --- | --- | --- |
| Trace-type values | DS-002, DS-003 | writer, journal, read model | the stored string | one definition | drift shows hidden records, including prompts (E1) |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| System-instruction type and source event | `system_instruction`, `SYSTEM_INSTRUCTIONS_SUPPLIED` | C and S src | C system-instruction-trace.ts:1–2 | Reuse |
| Output-limit recovery type | `output_limit_recovery` | C and S src | C output-limit-recovery-trace.ts:5 | Reuse |
| LLM-request recovery type | `llm_request_recovery` | C and S src, tests, docs | none | New leaf owner (DEC-003) |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| LLM-request recovery trace type | `LLM_REQUEST_RECOVERY_TRACE_TYPE` in `llm-request-recovery-trace.ts` | Yes | Matches `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE` / `output-limit-recovery-trace.ts` | Low | none |

## Dependency Rules

- S → C only. The new C module imports nothing. `llm-request-recovery.ts` → `llm-request-recovery-trace.ts` is a same-folder edge. No C → S edge, no new folder pair (E10).

## Interface Boundary Mapping

- Public subpaths used: `autobyteus-ts/memory/llm-request-recovery-trace.js` (new), `autobyteus-ts/memory/output-limit-recovery-trace.js`, `autobyteus-ts/memory/models/system-instruction-trace.js`. All are covered by C's existing `./*` export (E4).

## Interface Boundary Check

- Only exported constants are imported; no internal machinery.

## Subsystem / Capability-Area Allocation

C memory (owner), S agent-work-journal rendering and S agent-memory domain (consumers).

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

- One new constant; no shared structure.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `llm-request-recovery-trace.ts` | The LLM-request recovery trace type |
| `llm-request-recovery.ts` | Request recovery snapshots and rollback (unchanged responsibility) |
| `non-tool-record-lines.ts` | The journal line of each non-tool record (unchanged responsibility) |
| `models.ts` | Server memory read model (unchanged responsibility) |

## Applied Patterns

- Leaf owner module per trace type (E4).

## Target Subsystem / Folder / File Mapping

New file in `autobyteus-ts/src/memory/`, beside `output-limit-recovery-trace.ts`.

## Folder Boundary Check

Unchanged.

## Derived Layering

Unchanged: server consumers above core memory.

## Legacy Removal Policy (Mandatory)

- The literal copies are removed, not kept beside the constants.

## Removal / Decommission Plan (Mandatory)

- Remove three journal literals, two type literals and one core literal; nothing else.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Export the constant from `llm-request-recovery.ts` | The server would import the recovery machinery for a string (E3); breaks the leaf pattern (E4) |
| Leave models.ts literals | Keeps a second spelling of the same record identity (DEC-002) |
| Replace test literals with the constants | Tests would stop being independent oracles of the stored value (E9) |

## Concrete Examples / Shape Guidance

```ts
// autobyteus-ts/src/memory/llm-request-recovery-trace.ts
/**
 * Raw-trace type of the hidden note recorded when an LLM request is rolled back
 * (`LlmRequestRecoveryBoundary.restore`). Runtime machinery: never shown as chat or journal work.
 */
export const LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery';
```

```ts
// non-tool-record-lines.ts (switch excerpt)
case SYSTEM_INSTRUCTION_TRACE_TYPE:
case "provider_compaction_boundary":
case LLM_REQUEST_RECOVERY_TRACE_TYPE:
case OUTPUT_LIMIT_RECOVERY_TRACE_TYPE:
  return { kind: "omitted", reason: RUNTIME_MACHINERY };
```

```ts
// models.ts
traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE;
sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT;
```

Keep the constant unannotated like `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE`. A `const` binding already has the literal type, so the `case` label keeps type-narrowing behavior.

## Change / Refactor Sequence

1. Add the core leaf module; use it in the core writer.
2. Update the journal and models.ts.
3. Run the checks below.

## DESIGN.md Rule 12 Obligations

- **What the gates read:** core's built `dist`, now including `memory/llm-request-recovery-trace.js` and `.d.ts`. It is built by each gate's own prepare: server `pretypecheck` / `prebuild` → `prepare:source` → `prepare:shared`, and the web `prepare:shared-types`, which runs that same `prepare:source` (autobyteus-web/package.json:23). That is one owner, unchanged. Core's `exports` `./*` and `./*/*` → `./dist/*` cover the new subpath (autobyteus-ts/package.json:52–53).
- **Fresh-start proof:** clean clone of the ticket branch, `pnpm install --frozen-lockfile` only, then `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build` (built server resolves the new module) and `pnpm -C autobyteus-web typecheck`.
- **Build-only release run:** not applicable. No build step or gate changes. This is a source import of the kind Rounds 3 and 4 shipped, through prepare steps that already build core.

## Key Tradeoffs

- One more tiny core module vs. a constant inside the machinery module. The leaf keeps the server's import light and matches the existing owners.

## Risks

- Built resolution of the new subpath (covered by the fresh-start proof). Otherwise none: the values are identical.

## Design Walk (Mandatory)

- Rollback: the boundary appends the same record → the stored trace is identical → the snapshot is unchanged.
- Journal of a run with all three types: each matches its core name → omitted as runtime machinery → the journal is identical.
- A future rename in core: changes the constant → the journal and type follow automatically, and the tests' literal oracles flag the stored-value change.

## Guidance For Implementation

- Keep the diff to the four files. No test literal or snapshot changes.
- Proofs to record: AC-001 (`git grep` output for the four values over C/S `src`, every remaining hit classified; `pnpm check:module-cycles --ticket`; core and server typecheck; fresh start as above); AC-002 (core `tests/unit/memory/llm-request-recovery.test.ts`, the agent-loop event-sequence integration test, unchanged snapshot); AC-003 (server `tests/agent-work-journal` suites; a before/after byte comparison of a journal rendered from a fixed memory containing the three types); AC-004 (server typecheck; focused agent-memory and run-history tests).
- No user nodes, no real data, no release.
