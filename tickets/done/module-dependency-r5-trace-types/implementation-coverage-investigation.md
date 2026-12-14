# Implementation Coverage Investigation · module-dependency-r5-trace-types

Written before the change and before any check ran (TESTING.md "Choosing the path", step 3). Base `origin/personal` `a3492e07f0`. Reviewed design SR-002, architecture review `ARCH-REV-001` Pass (9.95/10; AR-001 Low, in passing). Standing user rules DEC-004 (independent architecture and code review) and DEC-005 (finalize without asking, no release) apply. S = `autobyteus-server-ts`, C = `autobyteus-ts`.

## 1. What changes, and what must still work

| Item | Change |
| --- | --- |
| `C/src/memory/llm-request-recovery-trace.ts` (new) | Leaf owner of `LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery'`, no imports, unannotated `const`, doc comment |
| `C/src/memory/llm-request-recovery.ts:97` | `traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE` (import from `./llm-request-recovery-trace.js`) |
| `S/src/agent-work-journal/rendering/non-tool-record-lines.ts` `:70,:72,:73` | `case` labels use core's `SYSTEM_INSTRUCTION_TRACE_TYPE`, `LLM_REQUEST_RECOVERY_TRACE_TYPE`, `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE` |
| `S/src/agent-memory/domain/models.ts:41–42` | `typeof SYSTEM_INSTRUCTION_TRACE_TYPE` / `typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT`, `import type` from `autobyteus-ts/memory/models/system-instruction-trace.js` |

- Behavior that must stay identical: the stored record of a rolled-back LLM request (`trace_type` `llm_request_recovery`, content, `source_event`, `correlation_id`); the Work Journal file of any memory (each of the three hidden types omitted as "runtime machinery", same counts, same text); `MemoryRunTraceEvent` accepts exactly the values it accepts today.
- Disappears: one core literal, three journal literals, two type literals (REQ-001).
- Build input: a new core file whose built `dist` the server build, the server typecheck and the web typecheck's cross-package project must resolve (DESIGN.md rule 12 → fresh-start proof). No `package.json`, `tsconfig*.json`, script or workflow changes.

## 2. Path trace

- **Writer (UC-002):** LLM phase failure → `LlmRequestRecoveryBoundary.restore` (`C/src/memory/llm-request-recovery.ts`) → `host.appendRawTrace({ traceType, … })` → `MemoryManager` → raw-trace store. Only writer of this type (E3).
- **Journal (UC-003):** `WorkJournalFileRenderer.render` → `nonToolRecordLine(record)` → `switch (record.traceType)` → omitted with `RUNTIME_MACHINERY`. The switch's discriminant is `string` for turn records, so a wrong label compiles and falls into `default` (shown with its content). That is why the proof for a case label is behavior (a journal render), not typecheck.
- **Read model (UC-004):** run-scope raw record → `raw-trace-record-normalizer` → `MemoryRunTraceEvent` → journal and replay. The type change is type-only.
- **Values never change.** The constants hold the existing strings, so stored files, snapshots and every test literal stay valid.

## 3. Hits of the four values over C and S `src` (the AC-001 classification, before the change)

`git grep -nE "llm_request_recovery|output_limit_recovery|'system_instruction'|\"system_instruction\"|SYSTEM_INSTRUCTIONS_SUPPLIED"` over `autobyteus-ts/src` and `autobyteus-server-ts/src` (frozen migrations excluded) was run before the change (evidence IMP-01) and again after (IMP-07). Classification of every hit:

| Hit | Class | Action |
| --- | --- | --- |
| `C/src/memory/models/system-instruction-trace.ts:1–2`, `output-limit-recovery-trace.ts:5` | The owners (existing) | Keep |
| `C/src/memory/llm-request-recovery.ts:97` | Literal copy of the new owner's value | Replace (REQ-001) |
| `S/…/non-tool-record-lines.ts:70,72,73` | Literal copies | Replace |
| `S/…/agent-memory/domain/models.ts:41,42` | Literal type copies | Replace with `typeof` |
| `C/src/memory/index.ts:36–37`, `store/run-memory-file-store.ts:11,140` | Imports and uses of the owner constants | Keep |
| `C/src/memory/memory-manager.ts:437` | Doc comment | Keep |
| Replay kind `kind: "system_instruction"`: `run-history/projection/historical-replay-event-types.ts:121,143`, `history-run-events.ts:35`, `transformers/raw-trace-to-historical-replay-events.ts:216`, `services/agent-streaming/agent-stream-snapshot.ts:33`, `application-agent-communication/services/application-agent-conversation-mapper.ts:58` | Separate contract: the history replay kind, shared with the web (E6) | Keep |
| Run-event type `AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED`: `agent-execution/domain/agent-run-event.ts:4`, `system-instructions-supplied-event.ts:11,20`, `agent-memory/services/runtime-memory-event-accumulator.ts:113`, `services/agent-streaming/agent-run-event-message-mapper.ts:110,113`, `runtime-event-debug.ts:33` | Separate contract: the server's run-event type (E6) | Keep |
| Claude session event `ClaudeSessionEventName.SYSTEM_INSTRUCTIONS_SUPPLIED = "system/instructionsSupplied"` and its users (`claude-session-event-name.ts:2`, `claude-session-event-converter.ts:220,226`, `claude-system-instruction-capture.ts:21`) | The Claude session's own event name (a different string value) | Keep |
| **AR-001 (five hits the design's E6 did not list):** `agent-collaboration/execution/events/agent-presentation-event.ts:109`, `agent-presentation-message-projector.ts:43`, `collaboration-agent-presentation-adapter.ts:298`, `agent-team-execution/domain/team-agent-event.ts:92`, `services/agent-streaming/models.ts:11` | Run, stream and presentation event-type contracts; wire vocabularies shared with the web, separate from the stored `source_event` | Keep, classified here per the architecture reviewer |
| `tool_continuation` (historical, no writer, journal `:75`) | E7 | Keep, no owner needed |

After the change the only production code values of the three trace types and the stored source event are in their core owner modules; every other hit is in a row above.

## 4. Candidate tests, searched across layers (including gated and e2e files)

Search terms: the four values, the new constant name, `non-tool-record-lines`, `MemoryRunTraceEvent`, `LlmRequestRecoveryBoundary`. Catalog groups picked: `ts-memory`, `ts-agent` (the loop event-sequence snapshot), `work-journal`, `memory`, `run-history`, `build-release` (module graph, fresh start), `others`. Not picked, with the one-line reason: runtime groups (`*-runtime`, no runtime behavior changes; their e2e tests that spell `system_instruction` read stored values that do not change), `app-*`, `web-shell`, `phone`, … (nothing they read changes).

| Candidate | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `C/tests/unit/memory/llm-request-recovery.test.ts:64,101` | Boundary writes `trace_type` `llm_request_recovery` (literal oracle) | **Keep, run (IMP-04)** | Catches a mistyped constant value; literal oracle must stay (E9) |
| `C/tests/unit/memory/` (46 files) | Memory manager, stores, recovery, system instruction capture | **Keep, run (IMP-04)** | Same folder as the new module; cheap |
| `C/tests/integration/agent/agent-loop-event-sequence.test.ts` + snapshot (4 × `"traceType": "llm_request_recovery"`) | Whole agent loop incl. recovery; snapshot of the stored type | **Keep, run (IMP-05)** | Proves the end-to-end record is unchanged; snapshot must not change (`git diff` empty) |
| `S/tests/agent-work-journal/rendering/work-journal/work-journal-file-renderer.test.ts:105,169–171` | All three hidden types omitted, counts, `not.toMatch` of their text (literals) | **Keep, run (IMP-08)** | Catches a wrong or non-matching `case` label (the label falls to `default` and the record shows) |
| `S/tests/agent-work-journal/` (20 files; also `synthetic-run-traces.ts`, `services/work-journal-reading.test.ts:233`) | Journal rendering, reading, restore; a run-scope `system_instruction` | **Keep, run (IMP-08)** | UC-003 |
| Before/after journal probe (new, evidence only, not committed as a test) | The real renderer on one fixed memory holding all three hidden types as turn and run-scope records, plus visible ones; output bytes compared | **Add as evidence (IMP-03, IMP-09)** | AC-003's before/after byte comparison |
| `S/tests/unit/agent-memory/` (25) and `S/tests/integration/agent-memory/` (1), e.g. `raw-trace-record-normalizer.test.ts:17–29` | Normalizer builds the run-scope record with the same two values | **Keep, run (IMP-10)** | UC-004 consumer |
| `S/tests/unit/run-history/` (65) | Replay from raw traces (replay kind stays a literal) | **Keep, run (IMP-10)** | Reader of the same stored records |
| S e2e tests spelling `system_instruction` / `SYSTEM_INSTRUCTIONS_SUPPLIED` (memory, run-history, runtime-switch, context-files e2e) | Stored values through a running server | **Keep, not run here** | Values are unchanged; left to API/E2E's own pick |
| `S/tests/architecture/others/*`, `scripts/module-cycles/check.mjs` | Whole-code-base rules, import graph | **Run the graph check (IMP-06)**; the architecture tests are left to API/E2E (catalog: `others` every ticket) | A same-folder core edge cannot form a pair, measured anyway |

Typecheck proof (compile-time, not a test): C typecheck/build, S typecheck gate (narrowing of `case` labels against `string`, `typeof` types), S build (resolves the new subpath from built `dist`), web typecheck (its cross-package project compiles server code).

No test is added, updated or removed (the design: literal oracles stay). The tests above already carry literal oracles for all four values, so no coverage gap is left for the change itself. To show those tests would catch the relevant mistakes, I run mutation checks on the changed tree (IMP-11): a wrong constant value, a wrong `case` label, a swapped `typeof` source, each expected to fail the right test and nothing else.

## 5. Checks (final numbering; commits, commands and key lines are in the handoff's Checks Run table)

| Check | Proves |
| --- | --- |
| IMP-01, IMP-07 | AC-001 inventory before and after, classified (§3) |
| IMP-02 | `prepare:source` on the unchanged tree (setup; builds core, contracts, backend SDK, Prisma) |
| IMP-03, IMP-09a/b | AC-003: journal bytes before and after (`cmp`) |
| IMP-04a/b/c, IMP-05, IMP-05b | AC-002: core build, core `tsc -p tsconfig.json` classified, memory unit folder, recovery tests, loop event-sequence, snapshot untouched |
| IMP-06 | AC-001: `pnpm check:module-cycles --ticket` (baseline 94/231/265, expect 0 new) |
| IMP-08, IMP-10 | AC-003/AC-004: server journal tests; agent-memory and run-history tests |
| IMP-11 | Mutations killed for the right reasons, all reverted |
| IMP-12a–g | Rule 12 fresh start: clean clone, `pnpm install --frozen-lockfile` only; server typecheck, server build, built-path probe, web typecheck; core `tsc -p tsconfig.json` error count at the product commit and at the base |
| IMP-13, IMP-14, IMP-15, IMP-16 | Licensing, hygiene, scope oracle, secret gate |

## 6. Gaps and what is not covered

- Server e2e suites and the `others` architecture tests are not run by me; they read stored values that do not change (left to API/E2E).
- The wider stored trace vocabulary (typed vocabulary of all trace types, journal literals for server-owned types) stays out of this round (follow-up FU-001 of this ticket).
- Not run: `pnpm release:test`. The design records the build-only release run as not applicable (no build step or gate changes); the architecture reviewer accepted it ("No release run is needed").
