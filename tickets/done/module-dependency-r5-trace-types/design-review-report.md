# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/module-dependency-r5-trace-types/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/module-dependency-r5-trace-types/investigation-notes.md` (E1–E11)
- Upstream Solution Revision Record: `tickets/in-progress/module-dependency-r5-trace-types/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/module-dependency-r5-trace-types/design-spec.md` (SR-002, commit `89c94822ad`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/module-dependency-r5-trace-types/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. The task is Small/Low and is reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `a3492e07f0`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types`, branch `codex/module-dependency-r5-trace-types`, HEAD `89c94822ad` (ticket documents only);
  - C = `autobyteus-ts`, S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one new constant-only core module, one core literal, three journal `case` labels and two type literals. The S → C edges already exist, and no stored value changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: one production definition each of `system_instruction`, `output_limit_recovery`, `llm_request_recovery` and `SYSTEM_INSTRUCTIONS_SUPPLIED`, all in core. Core's writer and the server's journal and run-scope type use them.
  - REQ-002: stored record unchanged.
  - REQ-003: journal output unchanged.
  - REQ-004: the run-scope type accepts the same values.
  - Decisions: DEC-002 includes `models.ts`; DEC-003 puts the new constant in a leaf module.
- Relevant existing behavior and evidence confirmed at the cited lines:
  - `S/…/non-tool-record-lines.ts:1` already imports core's `OPERATION_BOUNDARY_TRACE_TYPE`. Lines `:70`, `:72` and `:73` are literal cases in the omit group. The `default` branch shows `Record (<type>)` with the record's content, so a drifted literal compiles and would show a hidden record, which for a system instruction is the full prompt (E1). The data-exposure risk the design names is real.
  - `S/…/agent-memory/domain/models.ts:41–42` holds the literal types; `MemoryTraceEventBase.traceType` is `string` (`:7`).
  - `C/…/models/system-instruction-trace.ts:1–2` (constants with `as const`) and `C/…/output-limit-recovery-trace.ts:5`: neither module has any import.
  - `C/…/llm-request-recovery.ts:97` writes the literal, and `:1–12` import the compaction coordinator, the threshold gate, `WorkingContext` and accepted-input media, so it is not a leaf (E3).
  - `S/…/raw-trace-record-normalizer.ts:107–124`, the only builder of `MemoryRunTraceEvent`, already compares with core's `SYSTEM_INSTRUCTION_TRACE_TYPE` and fills `traceType`/`sourceEvent` from `parseSystemInstructionTraceRecord`, which core types as `typeof` the same constants. Deriving the server type from them (DEC-002) therefore matches its one writer exactly.
- Scope guardrail confirmed:
  - In scope: the four C/S files.
  - Out of scope: replay kinds, run-event types, the web, the frozen copy, `tool_continuation`, server-owned types (FU-001), and `AgentTurnInterruptedEvent` (next round).
  - Test literals are kept as oracles (E9).
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none blocking. See AR-001 (Low) for an incomplete evidence list.
- Use cases missing from the design: none. `llm_request_recovery` has one writer and one reader. The system-instruction record's reader paths (normalizer → read model → journal or replay) are covered by UC-003/004, and replay kinds are a separate contract.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (see AR-001 for the incomplete classification list) | Pass (DS-001) | Confirmed | AR-001, in passing |
| UC-002 | Refactored | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-003 | Refactored | Pass | Pass | Pass (DS-003) | Confirmed | None |
| UC-004 | Passing through | Pass | Pass | Pass (DS-003) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `follow-ups.md` FU-001 (typed vocabulary of stored trace types) | Pass | Pass (E8) | Pass | Pass | Pass (kept in the Task 98 plan) | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec "Task Design Health Assessment" | None |
| Root cause explicit | Pass | A core-owned value is spelled again in consumers behind a `string`-typed switch (E1) | None |
| Decision explicit | Pass | Move every production spelling to its owner | None |
| Decision supported | Pass | E2–E5, E10; the same remedy as Rounds 3 and 4 | None |

## Data Contract Verdict

| Record / Message | Field Meaning/Writer/Reader | Identity/Lifecycle | Flows Walked | Checked Against Existing Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Stored raw trace (`trace_type`, `source_event`) | Pass. The values are unchanged; core writes them, and the normalizer and journal read them. | Pass | Pass (DS-002, DS-003) | Pass. The test oracles (E9) and the snapshot stay literal. | Pass. The read model's run-scope type is now derived from core's constants, not copied. | Pass |

## Persisted-Data Transition Verdict

`N/A`. No stored value changes.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 (value of a hidden trace type) | Pass | Pass | N/A | Pass | Pass | Pass | Pass (at the writer and at the journal switch and type) | Pass |
| DS-002 (rollback → recovery trace stored) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 (memory → normalizer → journal line or omission) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Core memory trace-type owners | Pass | Pass | Pass | Pass | The server imports constants only. With the leaf, it never reaches `LlmRequestRecoveryBoundary` or the compaction machinery for a string (DEC-003). |
| Journal show/omit policy (D5) | Pass | Pass | Pass | Pass | The policy stays in the journal; core supplies only the values. That is the right split, since replay decides its own projection separately. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| System-instruction type and source event | Pass | Pass (reuse) | N/A | Pass | `system-instruction-trace.ts` has no imports, and `turn-failure-records.ts:2` and the normalizer already import it. |
| Output-limit recovery type | Pass | Pass (reuse) | N/A | Pass | |
| LLM-request recovery type | Pass (my grep finds no constant anywhere) | Pass | Pass (DEC-003) | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| `system_instruction` / `SYSTEM_INSTRUCTIONS_SUPPLIED` record identity | C `system-instruction-trace.ts:1–2`; copies at S journal `:70` and `models.ts:41–42` | One owner (C) | Pass. The normalizer already fills the type from core's parsed record. | None after the change |
| `output_limit_recovery` | C `output-limit-recovery-trace.ts:5`; copy at S journal `:73` | One owner | Pass | None after the change |
| `llm_request_recovery` | C writer `:97` literal; S journal `:72` literal; no owner | New leaf owner | Pass | None after the change |
| Replay `kind: "system_instruction"`; run, stream and presentation event type `SYSTEM_INSTRUCTIONS_SUPPLIED` | `run-history/projection/*`, `agent-run-event.ts:4`, `services/agent-streaming/models.ts:11`, `agent-presentation-event.ts:109`, `team-agent-event.ts:92`, `agent-presentation-message-projector.ts:43`, `collaboration-agent-presentation-adapter.ts:298` | Separate owners (E6) | Pass. These are wire and event vocabularies shared with the web. A change to the stored `source_event` would not require them to change, nor the other way round. | None. E6 names only some of them (AR-001). |

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs --ticket`, run by me at `89c94822ad` after `corepack pnpm install --frozen-lockfile --ignore-scripts`. Results: S `src` 77/114/134, C `src` 3/42/47, total 94/231/265 reciprocal folder pairs, 0 new, exit 0. This matches E10's baseline.

Planned edges:
- C `memory/llm-request-recovery.ts` → C `memory/llm-request-recovery-trace.ts`: same folder at every depth (`memory`), so it cannot form a folder pair. The new module imports nothing, so it can close no cycle.
- S journal → C `memory/models/system-instruction-trace.js`, `memory/output-limit-recovery-trace.js` and `memory/llm-request-recovery-trace.js`: the S → C package direction already exists (the journal `:1` and `models.ts:2–3` already import C). Two of the three targets are leaves with no imports, and the new one is a leaf too.
- S `models.ts` → C `system-instruction-trace.js`: an `import type`.

The planned graph is explicit: `Pass`. No process-wide binding is introduced.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | The new module is a leaf; same-folder edge; the checker reports 0 new pairs | — | Pass |
| Back-edge against a spine | No | S → C, downward | — | Pass |
| Shared/lower depending on higher | No | Core gains no edge to the server | — | Pass |
| Boundary bypass | No | Only constants are imported, from their owner modules | — | Pass |
| Hidden dependency | No (removes one) | The journal's correctness no longer depends on a matching hand-typed string | The value moves to its owner | Pass |
| Unused or missing edge | No | Each edge serves DS-002 or DS-003 | — | Pass |

The import claims were checked with grep, `sed` and the checker: the new module has "no imports", `system-instruction-trace.ts` and `output-limit-recovery-trace.ts` have no imports, and `llm-request-recovery.ts` "is not a leaf". Result: `Pass`.

### DESIGN.md rule 12 (the point you asked about)

- **Applicability:** it applies through "an import from one workspace package into code another package's gate compiles". The server gate, the server build and the web's cross-package typecheck compile S source that will now import a *new* C file through C's built `dist`.
- **What the gates read and who builds it:** named. The single builder is C's `dist`, made by `prepare:source` → `prepare:shared`; the web's `prepare:shared-types` runs the same chain. The new subpath is covered by C's `./*` export (`autobyteus-ts/package.json:52`).
- **Fresh-start proof:** planned. A clean clone with `pnpm install --frozen-lockfile` only, then the server typecheck, the server build and the web typecheck. This is the case that matters, because the main checkout's `dist` would lack the new file.
- **Build-only release run:** not required. The rule asks for it "for a change to a build step or gate", and here no script, tsconfig or workflow changes. The class of release failure that rule 12 records (a `dist` missing on the runner) is reproduced by the clean-clone proof, because that proof runs the same prepare chain the runner runs. This is the same posture Round 3 used when it added `operation-boundary-trace.ts`.
- Verdict: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `LLM_REQUEST_RECOVERY_TRACE_TYPE` (new; unannotated `const`, so it has a literal type, like `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE`) | Pass | Pass | Pass | Low | Pass |
| `MemoryRunTraceEvent.traceType` / `sourceEvent` as `typeof` core constants | Pass | Pass | Pass (`'system_instruction'` / `'SYSTEM_INSTRUCTIONS_SUPPLIED'`, unchanged; REQ-004) | Low | Pass |

Empty indirection check: `N/A`. No wrapper is added.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| C memory (owner) | Pass | Create one leaf; reuse two | Pass | Pass | The new file sits beside `output-limit-recovery-trace.ts`, the same pattern as E4. |
| S journal rendering and S memory domain (consumers) | Pass | Extend | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`. One constant; no shared structure.

## Shared Structure Tightness Verdict

`N/A`. Principle 9 (one name per concept): `Pass`. `LLM_REQUEST_RECOVERY_TRACE_TYPE` and `llm-request-recovery-trace.ts` follow the naming of the existing owners.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `C/src/memory/llm-request-recovery-trace.ts` (new) | Pass | Pass | N/A | Pass | |
| `C/src/memory/llm-request-recovery.ts` | Pass | Pass | Pass (no longer spells the value) | Pass | |
| `S/src/agent-work-journal/rendering/non-tool-record-lines.ts` | Pass | Pass | Pass | Pass | |
| `S/src/agent-memory/domain/models.ts` | Pass | Pass | Pass | Pass | |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Mixed/Over-split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `C/src/memory/llm-request-recovery-trace.ts` | Pass | Pass | Low | Pass | One file per trace type is the established core pattern (E4), so this is not over-splitting. |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| C literal `:97`; S literals at journal `:70/:72/:73` and `models.ts:41–42` | Pass | Pass | Pass | Pass | Nothing kept alongside them |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Trace-type values | No | Pass | Pass | `tool_continuation` is a reader of historical stored data (E7). The design leaves it alone, and it is not a compatibility wrapper for this change. |

## Change / Refactor Sequence Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Core leaf and writer → server journal and type → proofs | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Leaf module, switch excerpt, `typeof` fields | Yes | Pass | Pass (constant exported from the machinery module; replacing test literals) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Rollback (UC-002):** `restore` appends `{ traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE }`, so the value and the stored bytes are the same, and the snapshot's four literal oracles hold.
- **Journal (UC-003):** the `case` labels with literal-typed constants match the same strings in the same group, with the same reason, so the journal output is unchanged.
- **Read model (UC-004):** the normalizer assigns `parsed.trace_type` and `parsed.source_event`, typed `typeof` core's constants, to fields now typed the same way. This is assignable with no cast.
- **Future rename in core:** the journal and the type follow automatically, and the test literals flag the change to the stored value.

No rule is left for implementation to decide. AR-001 concerns only the evidence list.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — E6 does not name five remaining `SYSTEM_INSTRUCTIONS_SUPPLIED` hits that AC-001 requires to be classified

- Type: `Design Impact` (writing only)
- Severity: `Low`. It lowers category 1, Use Cases And Behavior Basis.
- Protects: AC-001 / REQ-001 ("Hits that remain are other contracts (E6) … each named in the evidence").
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: AC-001's grep over C and S `src` will return five `SYSTEM_INSTRUCTIONS_SUPPLIED` hits that E6 does not name:
  - `agent-collaboration/execution/events/agent-presentation-event.ts:109`
  - `agent-collaboration/execution/events/agent-presentation-message-projector.ts:43`
  - `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts:298`
  - `agent-team-execution/domain/team-agent-event.ts:92`
  - `services/agent-streaming/models.ts:11`

  E6 names only `AgentRunEventType` (`agent-run-event.ts:4`). These five are the same class: run, stream and presentation event types, which are separate contracts. The design's "Not changed: … run-event types" already covers them, so nothing different would be built. However, the evidence that AC-001 relies on is incomplete, and an implementer or code reviewer meeting unexplained hits could wrongly treat them as copies.
- Evidence: `git grep -nE "['\"\`]SYSTEM_INSTRUCTIONS_SUPPLIED['\"\`]" -- autobyteus-ts/src autobyteus-server-ts/src ':!**/app-data-migrations/frozen/**'` at `89c94822ad`.
- Required update (in passing; not blocking):
  - In the AC-001 evidence, classify these five as run, stream and presentation event-type contracts (separate from the stored `source_event`), and leave them unchanged.
  - If the Solution Designer revises the package anyway, it can add them to E6.
- Why proportionate: it fixes the record and changes no code.
- Recommended recipient: `/implementation_engineer` (fix in passing, in the AC-001 log); the Solution Designer is informed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-001 (Low) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.9 / 10** (9.95, 11 categories). Every category is at least 9.5.

## Classification

N/A (Pass with one Low).

## Recommended Recipient

`/implementation_engineer`, fixing AR-001 in passing in the AC-001 evidence. An independent code review is required before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- Built resolution of the new C subpath. It is covered by the planned fresh-start proof (server typecheck, server build, web typecheck).
- FU-001 (no typed vocabulary of stored trace types): the journal's server-owned cases stay unchecked literals until that round.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10 (9.95). Category 1 is 9.5 (AR-001, Low).
- Notes:
  - DEC-003 (the leaf module) is right: `llm-request-recovery.ts` imports the compaction and working-context machinery.
  - DEC-002 (`models.ts`) is right: the run-scope record's only builder already fills those fields from core's typed parse.
  - The exclusions E6–E8 hold. E6 is incomplete only as a list (AR-001).
  - The rule 12 section holds.
