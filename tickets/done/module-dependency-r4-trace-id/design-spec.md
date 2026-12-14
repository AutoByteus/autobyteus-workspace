# Design Spec · Round 4 · The server writer uses core's raw-trace ID

## Solution And Approval Basis

- Current solution revision: SR-002.
- Approved requirements: SR-001 (f38a7ad4dd), UC/REQ/AC-001–004, DEC-001–004; approved by the Solution Designer within the user's direction, user informed in the conversation.
- Behavior-defining supplements: none.
- User approval of the design: not required by the direction. The user's standing rule (DEC-004) requires an independent architecture review before implementation and an independent code review before merge.
- Design status: Ready.
- Investigation notes: [investigation-notes.md](investigation-notes.md) (E1–E9, A1–A5).
- Authorities read 2026-12-13: references/design-principles.md; repository DESIGN.md (rules 2, 5, 11, 12 apply); references/design-examples.md Example 12. Data Migration Guideline: not needed (no stored shape changes; see Persisted Data).
- Conflicts or discrepancies: none.

## Current-State Read

Core memory owns the raw-trace record (`RawTraceItem`) and, since autobyteus-90 ESC-001, the function that makes a new ID (`createRawTraceId`, C/src/memory/models/raw-trace-item.ts:50–54; E1). The server's `ExternalRuntimeMemoryWriter` writes raw traces for Codex and Claude runs and a native run's failure record (E5) and, when the caller supplies no ID, builds the ID with its own template string (S/src/agent-memory/store/external-runtime-memory-writer.ts:59; E2). The values agree today. Nothing parses an ID (E4); IDs must be unique (compaction, tool pairing, corpus dedupe: E1, E4, A3). The writer already imports `RawTraceItem` from the owning module (E2:2).

## Task Size And Architectural Risk (Mandatory)

- Task size: **Small**. One production file changes (one import line, one expression, one import removed) plus one focused test file; no new owner, file or API.
- Architectural risk: **Low**. No contract, stored shape, persistence, concurrency, security, deployment or ownership-boundary change; the dependency already exists (A1, E8). The only uncertainty, the built server resolving the export, is covered by an existing build step and checked in validation (A2).
- Escalation trigger: if the built server cannot resolve `createRawTraceId`, if any reader is found that parses ID parts, or if any test needs a fixture or format change, stop and return a `Design Impact`.
- Route note: by size and risk this is the direct route; the user's standing rule adds architecture review before implementation and code review before merge (DEC-004).

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | C/src/memory/models/raw-trace-item.ts:50–54 | `createRawTraceId(observedAtMs = Date.now())` → `rt_<ms>_<uuid>` | Core is the owner to reuse | — |
| E2 | S/src/agent-memory/store/external-runtime-memory-writer.ts:1,2,59 | Copy of the format; `randomUUID` imported only for it; module already imported | Replace the copy; drop the import | — |
| E3 | raw-trace-ingestion.ts:86,132; memory-manager-tool-protocol-safety.ts:71; runtime-switch.ts:32 | Different formats for different facts | Leave them (DEC-003) | — |
| E4, A3 | sequencer, store, run_history.md:1176 | IDs are opaque; uniqueness required | No format or parsing change | — |
| E6 | writer test :85, live e2e :341, codex e2e :383, core test | Format-pinning tests all stay true | No fixture change | — |
| E7 | scratch compile and run | Same format, unique in one ms, optional parameter | `createRawTraceId()` with no argument | Built server path (A2) |
| E8, A1 | import graph, tsconfig | No new edge; two resolution paths already used | No graph change expected | Confirm with the ticket check |

## Intended Change

`ExternalRuntimeMemoryWriter.buildRawTrace` uses `input.id ?? createRawTraceId()`, imported from `autobyteus-ts/memory/models/raw-trace-item.js` beside `RawTraceItem`; the `node:crypto` import goes. A writer test proves the server path keeps the shape and same-millisecond uniqueness and keeps a supplied ID.

## Change Scope (Mandatory)

- In scope: UC-001–UC-003 (UC-004 preserved). Areas: the server's raw-trace writer (`autobyteus-server-ts/src/agent-memory/store/`) and its unit test.
- Derived consumers: N/A. No stored or shared structure changes; readers of IDs (sequencer, store, compaction, history, journal) see the same shape.
- Deliberately left alone: core's tool `_call`/`_result` and `rt_recovery_` IDs and the server's `rt_runtime_switch_` ID (different facts, E3); the writer's timestamp helper `toTimestampSeconds` (its own rule, not an ID); trace-type and event-name literals (Round 3 FU-002); the Brief Studio clean-typecheck issue (Round 2/3 FU-001).
- Follow-ups: none found.

## Terminology

- **Raw-trace ID:** the `id` of a stored raw-trace record. The **generic** ID is `rt_<ms>_<uuid>`, made by `createRawTraceId`. The words match GLOSSARY.md's "raw traces" (line 259); no new domain word.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Two definitions: core `createRawTraceId`, server literal (E1, E2) | One definition in core; the server calls it | DS-001 |
| UC-002 | Refactored | Codex/Claude event → `AgentRunMemoryRecorder` → `RuntimeMemoryEventAccumulator` / `RuntimeToolTraceSequencer` / `ProviderCompactionBoundaryRecorder` → `ExternalRuntimeMemoryWriter.appendRawTrace` → `buildRawTrace` (literal ID) → `RunMemoryFileStore.appendRawTrace` (E5) | Same, with `buildRawTrace` → `createRawTraceId()` | DS-002 |
| UC-003 | Refactored | Native `TURN_FAILED` → `AgentRunMemoryRecorder` failure listener → `appendTurnFailure` → `appendRawTrace` → `buildRawTrace` (literal ID) → store (agent-run-memory-recorder.ts:49–60) | Same, with `createRawTraceId()` | DS-003 |
| UC-004 | Passing through | Runtime switch → `RuntimeSwitchRecorder.record` → `buildRawTrace({ id: markerTraceId })` → rotate (runtime-switch-recorder.ts:19–35) | Unchanged: the supplied ID wins | DS-004 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: Refactor.
- Current design issue found: Yes.
- Structural triggers that fire: **Ownership overlap** (two definitions of how a raw-trace ID is made; E1, E2) → one owner, core memory (Principle 10). **Capability-area reuse** → reuse the existing core function, create nothing (Principle 7). Triggers ruled out: Data contract and Persisted-data transition (no stored shape changes, E4, E7); Backward dependency (the server → core edge already exists and points down, A1); Empty indirection (no new layer; the server calls the owner directly); Hidden dependency (a static named import, typed).
- Deliberate deviations: none.
- Root cause classification: Ownership Overlap.
- Refactor needed now: Yes (this round is the refactor).
- Evidence: E1, E2, E7, A1.
- Design response: the server writer calls `createRawTraceId()`; the copy and its `randomUUID` import are removed.
- Refactor rationale: a future change to ID generation (as ESC-001 was) would otherwise have to find and change the server copy too.
- Deferrals and residual risk: none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

**Not Affected.** The stored raw-trace record keeps every field; `id` keeps the same shape `rt_<ms>_<uuid>` and the same time source. Example before and after (fixed clock 1720000000123):

```json
{"id":"rt_1720000000123_8b01c908-2984-4517-8216-5e2eb2e368ac","ts":1720000000.123,"turn_id":"turn-1","seq":1,"trace_type":"user","content":"hello","source_event":"test-user"}
```

## Persisted Data / State Transition Decision

**Not Affected.** Existing raw-trace files are not read differently and not rewritten; new IDs have the same shape; nothing parses IDs (E4). No migration.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Bounded local | UC-001 | DS-002, DS-003 at `ExternalRuntimeMemoryWriter.buildRawTrace` | ID needed, none supplied | ID string | `createRawTraceId` (core memory) | The one place the generic format is made |
| DS-002 | Primary | UC-002 | - | Codex/Claude run event | Record stored in the run's raw traces | `AgentRunMemoryRecorder` → `ExternalRuntimeMemoryWriter` | Most server-written records |
| DS-003 | Primary | UC-003 | - | Native turn fails | Failure record stored in the native file | `AgentRunMemoryRecorder` → `ExternalRuntimeMemoryWriter` | Native path through the same writer |
| DS-004 | Primary | UC-004 | - | Runtime switch recorded | Marker stored with its own ID | `RuntimeSwitchRecorder` | Supplied ID must pass through |

**Area:** external-runtime-memory-writer.ts (modified), raw-trace-item.ts (`createRawTraceId`, kept), agent-run-memory-recorder.ts, runtime-memory-event-accumulator.ts, runtime-tool-trace-sequencer.ts, provider-compaction-boundary-recorder.ts, runtime-switch-recorder.ts, run-memory-file-store.ts (all kept), the writer's unit test (modified).

## Primary Execution Spine(s)

- DS-002: `Codex/Claude run event -> AgentRunMemoryRecorder (record) -> RuntimeMemoryEventAccumulator / RuntimeToolTraceSequencer / ProviderCompactionBoundaryRecorder -> ExternalRuntimeMemoryWriter.appendRawTrace -> buildRawTrace [DS-001] -> RunMemoryFileStore.appendRawTrace -> returned RawTraceItem (its id kept by the sequencer)`
- DS-003: `Native TURN_FAILED -> AgentRunMemoryRecorder (failure listener) -> ExternalRuntimeMemoryWriter.appendTurnFailure -> appendRawTrace -> buildRawTrace [DS-001] -> RunMemoryFileStore.appendRawTrace`
- DS-004: `Runtime switch -> RuntimeSwitchRecorder.record -> ExternalRuntimeMemoryWriter.buildRawTrace({ id }) -> rotateActiveRawTracesForRuntimeSwitch -> RunMemoryFileStore`

## Return Or Event Spine(s)

DS-002's return: `buildRawTrace` returns the record, `appendRawTrace` returns it to the caller; the sequencer stores `trace.id` for pairing (runtime-tool-trace-sequencer.ts:166–198). Unchanged.

## Bounded Local / Internal Spines

DS-001, attached at DS-002 and DS-003 at `ExternalRuntimeMemoryWriter.buildRawTrace`: `input.id present? -> keep it : createRawTraceId() -> Date.now() + randomUUID() -> "rt_<ms>_<uuid>"`.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | A Codex or Claude run publishes an event; the recorder hands it to the accumulator, which asks the writer to append a record; the writer builds it, taking a new ID from core when the caller gave none, and the store appends it | recorder, accumulator, writer, store | writer (record shape) | sequence numbers (writer), ID making (core) |
| DS-003 | A native turn fails; the recorder's failure listener asks the writer to append the failure record, built the same way | recorder, writer, store | writer | as DS-002 |
| DS-004 | A runtime switch builds its marker with a deterministic ID and the writer keeps it | switch recorder, writer, store | switch recorder (ID), writer (record) | — |

## Spine Actors / Main-Line Nodes

`AgentRunMemoryRecorder`, `RuntimeMemoryEventAccumulator`, `RuntimeToolTraceSequencer`, `ProviderCompactionBoundaryRecorder`, `RuntimeSwitchRecorder`, `ExternalRuntimeMemoryWriter`, `RunMemoryFileStore`.

## Ownership Map

```text
createRawTraceId (autobyteus-ts/src/memory/models/raw-trace-item.ts:50–54; existing, kept)
- Decides: the generic raw-trace ID format: rt_ + time in ms + _ + random UUID; default time Date.now()
- Holds or writes: none (checked: pure function)
- Creates: new raw-trace IDs
- Starts: none
- Publishes to: none
- Used by: core memory (memory-manager.ts:424, raw-trace-ingestion.ts:22,155, run-memory-file-store.ts), and after: DS-001 for the server writer
- Does not own: when a record needs an ID, or a supplied ID (the caller); other ID formats (E3)

ExternalRuntimeMemoryWriter (autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts; existing, modified)
- Decides: the record's shape per trace type (:57–106); sequence numbers per turn (:174–194); timestamp in seconds (:12–17)
  Now: also how a new ID looks (:59, its own template string)
  After: nothing about the ID's format; uses a supplied ID or asks createRawTraceId()
- Holds or writes: seqByTurn map (:21); raw-trace records through RunMemoryFileStore (:20, :34)
- Creates: RawTraceItem records
- Starts: none
- Publishes to: none (returns records to callers)
- Used by: UC-002 DS-002, UC-003 DS-003, UC-004 DS-004
- Does not own: the ID format (core), the file layout and rotation (RunMemoryFileStore), deterministic IDs (their callers)
```

## Thin Entry Facades / Public Wrappers

N/A: none added or changed.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if misplaced |
| --- | --- | --- | --- | --- | --- |
| ID making (`createRawTraceId`) | DS-002, DS-003 | the writer | a new unique generic ID | one format, one place | a second copy drifts (today's problem) |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| make a new generic raw-trace ID | `rt_`, `createRawTraceId`, `randomUUID` | all active `src` of every package, web included (E3) | raw-trace-item.ts:54 | Reuse |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| raw-trace ID maker | `createRawTraceId` | Yes | Yes | Low | none |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner chosen / reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | generic raw-trace ID format | raw-trace-item.ts:54; external-runtime-memory-writer.ts:59 | One owner | same value from the same inputs; ESC-001-style changes would need both edited → core `createRawTraceId` | server calls it; literal and `randomUUID` import removed |
| 1 | tool `_call`/`_result`, `rt_recovery_`, `rt_runtime_switch_` IDs | raw-trace-ingestion.ts:86,132; memory-manager-tool-protocol-safety.ts:71; runtime-switch.ts:32 | Separate owners | different inputs and rules: tool identity in the ID; deterministic hash so a switch marker is idempotent (runtime-switch-recorder.test.ts:56). A change to the generic format (e.g. a longer random part) would not touch these | none |
| 1 | record timestamp | writer `toTimestampSeconds` (:12–17) | One owner already | not an ID; out of scope | none |
| 2 | — | — | Nothing new | — | — |

## Ownership Boundaries

Core memory owns the raw-trace record model and its ID format; the server's writer is a consumer that builds records for runtimes the server records. The server depends on core; core does not know the server.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | If too thin |
| --- | --- | --- | --- | --- |
| `autobyteus-ts/memory/models/raw-trace-item.js` | record fields, serialization, ID format | core memory, server writer and 6 other server files | rebuilding the format in a caller | add to the core module, not to callers |

## Dependency Rules

| From | To | Used by | Status |
| --- | --- | --- | --- |
| S: agent-memory/store/external-runtime-memory-writer.ts | C: memory/models/raw-trace-item.ts (`RawTraceItem`, `RawTraceItemOptions`, now `createRawTraceId`) | DS-001–004 | Allowed, existing edge (A1) |
| S: external-runtime-memory-writer.ts | `node:crypto` | — | Removed (no spine needs it after the change) |
| C: memory/** | S: anything | — | Forbidden (core never depends on the server) |

Contracts: `RawTraceItem` owned by C/src/memory/models/raw-trace-item.ts, imported by the writer; unchanged. Collaborators: the writer gets `RunMemoryFileStore` by construction (:23–29), unchanged; no process-wide binding added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity shape | Notes |
| --- | --- | --- | --- | --- |
| `createRawTraceId(observedAtMs?)` | raw-trace ID | make a new generic ID | returns string | existing; server calls it with no argument (DEC-002) |
| `ExternalRuntimeMemoryWriter.buildRawTrace(input & { id? })` | raw-trace record | build a record | optional caller ID | signature unchanged |

## Interface Boundary Check

| Interface | Singular? | Identity explicit? | Ambiguity risk | Action |
| --- | --- | --- | --- | --- |
| `createRawTraceId` | Yes | Yes | Low | none |
| `buildRawTrace` | Yes | Yes | Low | none |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| core memory model (`autobyteus-ts/src/memory/models`) | record model, ID format | DS-001 | Reuse |
| server agent-memory store (`autobyteus-server-ts/src/agent-memory/store`) | the external writer | DS-002–004 | Extend (use the owner) |

## Draft File Responsibility Mapping

Same as the final mapping: no file is added, split or moved.

## Reusable Owned Structures Check

| Repeated logic | Shared file | Owner | Why shared | Notes |
| --- | --- | --- | --- | --- |
| generic ID template | raw-trace-item.ts (existing) | core memory | one meaning, must change together | already extracted by ESC-001; the server copy is the leftover |

## Shared Structure Tightness Check

N/A: no shared structure changes.

## Final File Responsibility Mapping

| File | Area | Owner | Concern |
| --- | --- | --- | --- |
| autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts | server agent-memory store | `ExternalRuntimeMemoryWriter` | builds and appends records for externally recorded runs; IDs from core |
| autobyteus-ts/src/memory/models/raw-trace-item.ts | core memory model | `RawTraceItem`, `createRawTraceId` | record model and ID format |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must not contain |
| --- | --- | --- | --- | --- | --- |
| autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer.ts | File | Modify | `ExternalRuntimeMemoryWriter` | `id: input.id ?? createRawTraceId()`; import from the existing core module line; drop `node:crypto` | any copy of the ID format |
| autobyteus-server-ts/tests/unit/agent-memory/external-runtime-memory-writer.test.ts | File | Modify | writer tests | add AC-002/AC-003 cases (below) | mocks of `createRawTraceId` |
| autobyteus-ts/src/memory/models/raw-trace-item.ts | File | Keep | `createRawTraceId` | unchanged | — |
| callers on DS-002–004, RunMemoryFileStore | Files | Keep | — | unchanged | — |
| autobyteus-server-ts/docs/modules/agent_memory.md (:332) | File | Modify (docs sync) | docs | one clause: new IDs come from core's `createRawTraceId` | the format spelled out again |

## Folder Boundary Check

N/A: no folder changes.

## Derived Layering

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: the server's template string for the ID and its `randomUUID` import.
- Compatibility wrappers, dual paths or fallbacks kept: None.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by |
| --- | --- | --- |
| `` `rt_${Date.now()}_${randomUUID()}` `` at writer :59 | copy of the owner's format | `createRawTraceId()` |
| `import { randomUUID } from "node:crypto"` at writer :1 | Dead after the change: its only use is :59 (`git grep randomUUID` in the file, E2) | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| keep the literal as a fallback | none needed: IDs are opaque | Rejected | `createRawTraceId()` |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| using the owner | `import { createRawTraceId, RawTraceItem, type RawTraceItemOptions } from "autobyteus-ts/memory/models/raw-trace-item.js";` … `id: input.id ?? createRawTraceId(),` | a server-side `makeTraceId()` wrapper, or `createRawTraceId(input.ts)` | a wrapper is empty indirection (Principle 8); passing `ts` changes the time source (DEC-002) |
| testing the server path | fix `Date.now` with `vi.spyOn(Date, "now").mockReturnValue(ms)`; append two records without IDs; expect different IDs, both `^rt_<ms>_<uuid>$`; `buildRawTrace({ id: "rt_runtime_switch_abc", … }).id` is that ID | mocking `createRawTraceId` and asserting it was called | observable outcome, not the call; the source check proves the owner |

## Change / Refactor Sequence

1. Change the import line and line 59; remove the `node:crypto` import.
2. Add the writer test cases; run the writer, accumulator, sequencer, recorder and switch-recorder unit tests and core's raw-trace-id test.
3. Prepared server typecheck; `pnpm check:module-cycles --ticket`.
4. Built-path proof (A2): a built server resolves the export (fresh clone `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts build`, then load the built writer and build a record), as API/E2E decides by TESTING.md.

## Key Tradeoffs

Calling `createRawTraceId()` without the caller's `ts` keeps the ID's time source exactly as today (DEC-002); passing the observed time would align with core's ingestion but changes behavior for no requirement.

## Risks

Low: a stale core `dist` on a developer machine would fail the server build loudly (missing export), not silently; the gate's own prepare step rebuilds it (A2).

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-001 | Pass | after the change, `git grep` finds the generic template only at raw-trace-item.ts:54 |
| UC-002 (user, assistant, tool call/result, compaction marker) | Pass | each `appendRawTrace` without ID → `createRawTraceId()`; sequencer keeps `trace.id`; store appends; same-ms records distinct |
| UC-003 (native failure) | Pass | `appendTurnFailure` passes no ID → same path |
| UC-004 (supplied ID) | Pass | `input.id ??` keeps the switch marker's ID |
| Ownership overlap | Pass | settled in pass 2 |
| Dependencies | Pass | only the existing server → core model edge; `node:crypto` removed with its only use |
| Change inventory | Fixed | first draft missed the docs clause at agent_memory.md:332; added as docs sync |

## Guidance For Implementation

- Reproduction to start from: `git grep -n 'rt_${' -- autobyteus-server-ts/src` shows writer :59 (UC-001). After the change it shows nothing in the server.
- Do not touch the other ID formats (E3), the timestamp helper, or any fixture.
- Tests: the cases under Concrete Examples; keep existing assertions (they stay true).
- Gates: prepared server typecheck, ticket module-cycle check, licensing and artifact hygiene per TESTING.md; a built-path check (A2).
- Review: the user requires an independent code review of this implementation before merge (DEC-004); send the implementation handoff to the code reviewer as well as on the normal route.
