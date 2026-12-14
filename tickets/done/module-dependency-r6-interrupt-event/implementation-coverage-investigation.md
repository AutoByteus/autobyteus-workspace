# Implementation Coverage Investigation · autobyteus-99 (Task 98 Round 6)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `64ff07346d` (re-fetched just now: still the tip). Worktree HEAD at the time of writing `5f6b6a8806` (documents only). C = `autobyteus-ts`, S = `autobyteus-server-ts`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| C `src/memory/turn-interruption-trace.ts` (new): `AGENT_TURN_INTERRUPTED_SOURCE_EVENT = 'AgentTurnInterruptedEvent'`, no imports | Added file |
| C `agent-turn-runner.ts` :121 and :128, `memory-manager.ts` :393, `operation-boundary-trace.ts` :11: the literal becomes the constant | Modified (value identical) |
| S `agent-memory/domain/tool-result-interruption.ts` :24 uses the constant (import `autobyteus-ts/memory/turn-interruption-trace.js`); comment :12–14 corrected | Modified (value identical) |
| S new test: core's real `MemoryManager` → stored record → `isInterruptedToolResult` | Added test |
| Nothing removed or renamed: no exported name, option, setting, GraphQL field, route, status or error code leaves | — |

Preserved behavior boundary: the stored `source_event` bytes, the next prompt's cancellation note, replay "Stopped" and the journal's output stay identical. No build step, script, config or schema changes.

## 2. Impact trace (entry point → shared code → consumers → stored or displayed result)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 interrupted native turn, tool results | `AgentTurnRunner.run` catch → `MemoryManager.finalizePendingToolCallsForTurn(turnId, reason, { source })` → `ingestToolResults` → raw-trace store (`source_event`) | runner :121; manager default :393 |
| P2 interrupted native turn, boundary note | runner catch → `appendRawTrace({ traceType: operation_boundary, sourceEvent })` → store | runner :128 |
| P3 next prompt | `projectWorkingContextForNextLlm` → `getOperationBoundaryNoteContent(traces, turnId)` → note in the working context | `operation-boundary-trace.ts` :11 |
| P4 run replay | stored record → S `normalizeRawTraceRecords` (`source_event` → `sourceEvent`) → `raw-trace-to-historical-replay-events.ts:97` `isInterruptedToolResult({ sourceEvent, error })` → `interrupted` status → conversation, activity | S rule :24 |
| P5 work journal | stored record → `result-envelopes.ts:146` `isInterruptedToolResult({ error })` only | Not affected by the source event (E3, E15); same rule file, so its tests run |

Other consumers searched (all layers, gated tests included, `git grep` over C, S, web and `test-support`): `finalizePendingToolCallsForTurn` (10 files, listed in §3), `getOperationBoundaryNoteContent` (only `memory-manager.ts` and the reader; no test imports it), `isInterruptedToolResult` (rule, replay, journal, 2 tests, 3 docs), `OPERATION_BOUNDARY_TRACE_TYPE` (journal renderer, runner, reader, 2 docs), `buildOperationBoundaryNote` (5 files). The web has no source reader of the value (no hit in `autobyteus-web` source). Other packages and run kinds: Codex, Claude, Antigravity and ACP runtimes write their own `TOOL_EXECUTION_INTERRUPTED` / `TURN_INTERRUPTED` source events through the node's sequencer; the rule's first two entries are unchanged and those writers are untouched.

## 3. Hit classification of `AgentTurnInterruptedEvent` (before, `git grep` over C, S and web source, frozen migration copy excluded)

| Hit | Kind | After the change |
| --- | --- | --- |
| C `agent-turn-runner.ts` :121, :128 | Production write (two) | The constant |
| C `memory-manager.ts` :393 | Production default | The constant |
| C `operation-boundary-trace.ts` :11 | Production read | The constant |
| S `tool-result-interruption.ts` :24 | Production read | The constant |
| S `tool-result-interruption.ts` :13 | Comment (wrong premise) | Corrected, names `AGENT_TURN_INTERRUPTED_SOURCE_EVENT` |
| C `agent-events.ts:63`, `agent-turn-runner.ts:3,137`, `status-deriver.ts:8,67`, `status-update-utils.ts:6,42` | The event class and its `instanceof` users (E6) | Untouched |
| New C leaf | The one definition | One quoted spelling remains in C and S `src` |

Tests that spell the value (kept as independent literal oracles, unchanged): C `agent-turn-runner.test.ts` (4), `memory-manager.test.ts` (5), `status-deriver.test.ts` (3), `status-update-utils.test.ts` (2), `agent-runtime.test.ts` (2), `anthropic-conversation-prefix-flow.test.ts` (1), the event-sequence snapshot (8); S `tool-result-interruption.test.ts` (1).

## 4. Catalog groups (TEST-CATALOG.md)

| Group | Picked? | Why |
| --- | --- | --- |
| `ts-memory` | Picked | Changed C memory files (manager default, boundary reader, new leaf) |
| `ts-agent` | Picked | Changed C runner; event-sequence snapshot and runtime integration live here |
| `memory` | Picked | The new S test lives in `tests/unit/agent-memory/`; the changed rule is in `src/agent-memory` |
| `run-history` | Picked | Run replay is the rule's consumer; `stopped-tool-call-read-back.test.ts` drives the real C manager through replay |
| `work-journal` | Picked | The journal calls the same rule with the error only (AC-003) |
| `autobyteus-runtime` | Picked (its unit folder) | The native runtime uses the C runner and memory; value unchanged, cheap to run |
| `others` | Picked (always) | Includes the architecture tests and module-cycle scripts; plus `pnpm check:test-catalog` for the new test's place |
| `agent-runs`, `streaming`, `conversation-view`, `phone`, `teams`, `orgs`, `collaboration` ("run status, turn ends, stop", cross-reach item 4) | Not picked | No status, turn-end, stop or failure behavior changes: the written and read values are byte-identical, and the status classes are untouched. Their value reaches them only through the stored records, which the picked groups prove |
| `compaction`, `llm-providers`, `ts-llm`, `ts-tools`, `ts-other`, all other groups | Not picked | Do not read or write this source event. `anthropic-conversation-prefix-flow.test.ts` (in `ts-llm`) spells the value and calls `finalizePendingToolCallsForTurn`, so it runs as a search hit |
| `migrations` | Not picked | The frozen migration copy is untouched; no stored data changes (cross-reach item 6 does not apply: nothing about where data is stored or who owns it) |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| C `tests/unit/agent/loop/agent-turn-runner.test.ts` :140 and the other interrupt cases | Runner with a doubled memory manager: `finalizePendingToolCallsForTurn` called with `{ source: 'AgentTurnInterruptedEvent', appendToWorkingContext: false }`, `appendRawTrace` with `sourceEvent: 'AgentTurnInterruptedEvent'` | **Keep** | Literal oracle for runner :121 and :128; catches mutations (3) and (5) |
| C `tests/integration/agent/agent-loop-event-sequence.test.ts` + snapshot (8 literals) | Real runner and real memory; call arguments and stored boundary | **Keep**, no `-u` | Whole-path byte oracle for P1–P3 |
| C `tests/unit/memory/memory-manager.test.ts` :480ff (and the 5 literal sites) | Real manager + file store: default source, boundary note found and projected; helper spells the literal | **Keep** | Catches mutation (4) (reader) and (1) on the core side |
| C `tests/unit/memory/memory-manager-call-tool-records.test.ts` :141, :184 | `finalizePendingToolCallsForTurn` with and without `source` | **Keep** | Shared writer |
| C `tests/unit/llm/api/anthropic-conversation-prefix-flow.test.ts` :146–148 | Note and interrupted result reach the Anthropic prefix | **Keep** | Consumer of P1–P3 |
| C `tests/integration/agent/runtime/agent-runtime.test.ts` :788, :807 | Real runtime interrupt | **Keep** | Status and interruption flow |
| C `tests/unit/agent/status/status-deriver.test.ts`, `status-update-utils.test.ts` | The event class (E6) | **Keep** (unaffected, run with the group) | Class is untouched |
| S `tests/unit/agent-memory/tool-result-interruption.test.ts` :13 | Rule fed a literal record (native case `sourceEvent: "AgentTurnInterruptedEvent"`) | **Keep**, unchanged | Literal oracle for the rule's accepted set |
| S `tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts` :122–138 | Real C `MemoryManager.finalizePendingToolCallsForTurn(turnId, reason)` with the default source, reasons `user_interrupt` and `the run was shut down`, read back through real stores and replay | **Keep**, unchanged | AC-003. Its second reason is not a known interruption text, so it already depends on the default :393 reaching replay: a finding that refines E9 (see §6) |
| S work-journal rendering and result-envelope tests | The journal's error-only decision | **Keep** | AC-003 |
| S new `tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts` | Real manager + `FileMemoryStore` in a temp dir, reason `agreement-test-stop`, stored `tool_result` through S's normalizer, `isInterruptedToolResult({ sourceEvent, error })` true; guard `isInterruptedToolResult({ error })` false; spells no value, imports no constant | **Add** | AC-004 / REQ-004: the direct, minimal writer ↔ reader agreement test the Task asks for. It names the cause when the packages disagree (the existing read-back test fails further downstream) |
| Test files that replace literals with the constant | — | **Not done** | They stay independent oracles (design rejection log; E11) |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **E9 refined (no scope or route change).** The investigation notes say no test connects core's writer to the server's reader. `stopped-tool-call-read-back.test.ts` (native case, reason `the run was shut down`) does so through the whole read-back path for the **default** source (:393). It does not cover the runner's explicit `source` (:121), because the runner is not part of that test. The new test is still required (REQ-004: a direct test that names the disagreement), and the mutation runs will measure which tests catch each drift, so the record shows both the new test and the older one.
2. Mutation (5), runner :121: on the server side nothing reaches it; it is caught by core's `agent-turn-runner.test.ts` :140 (call arguments) and the event-sequence snapshot (as AC-004 expects).
3. Journal (P5) decides by error only; it cannot detect source-event drift. Nothing to add: unchanged by design (E3, E15, AR-002).
4. Core has no test-file typecheck gate (compile gate is `pnpm -C autobyteus-ts build`; its `tsc -p tsconfig.json --noEmit` shows 202 pre-existing test-file errors at the base, a documented baseline since Round 5). The server and web typechecks are the gates for the new S test (the new file must add no baseline error: the server test project's count must stay at 848 in 275 files).
5. No gated or live provider test reads this value (search above). Nothing needs the test vault.

## 7. Planned checks (what proves each acceptance criterion; run in a private loopback-only namespace with a scratch HOME)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state: `git grep` inventory of the value and the identifier; scope list | AC-001 (before) |
| IMP-02 | Before-state: C build, the picked C and S test files green at the base | Baseline for AC-002/003 |
| IMP-03 | Before-state: stored-record probe (core's real manager on built `dist`: default and explicit source, boundary note read back), masked ids and clock times, sha256 | REQ-002 (before) |
| IMP-04 | After-state inventory: one quoted spelling in C+S `src`, each remaining identifier hit classified | AC-001 |
| IMP-05 | C build (`pnpm -C autobyteus-ts build`) with the new subpath in `dist` | AC-001 |
| IMP-06 | C tests: runner unit, memory group, event-sequence + runtime integration, status tests, anthropic prefix flow; no snapshot written | AC-002 |
| IMP-07 | S tests: tool-result-interruption, read-back, the new agreement test, journal rendering | AC-003, AC-004 |
| IMP-08 | After-state stored-record probe equals IMP-03 bytes | REQ-002 |
| IMP-09 | `pnpm check:module-cycles --ticket` (baseline 94/231/265, expect 0 new) and `pnpm check:test-catalog` | AC-001 |
| IMP-10 | Five mutation runs, each with failing output, each reverted | AC-004 |
| IMP-11 | Picked groups on the server: `tests/unit/agent-memory`, `tests/integration/agent-memory`, `tests/unit/run-history`, `tests/agent-work-journal` (not the gated perf file), `tests/unit/agent-execution/backends/autobyteus` | AC-003 breadth |
| IMP-12 | Fresh start (DESIGN.md rule 12): clean `git clone --no-local`, `pnpm install --frozen-lockfile` only, then server typecheck, server build (with the sanitized bootstrap smoke), web typecheck | AC-001 |
| IMP-13 | Licensing, hygiene, scope oracle, secret gate (`scripts/check_secrets.sh <base>..HEAD`) | Scope, safety |

Not planned: `pnpm release:test` (no build step or gate changes; the reviewer's instruction), server E2E and browser probes (API/E2E's), Docker, desktop.

## 8. Execution notes (added after the checks ran; the decisions above were made before)

- IDs as run. Planned IMP-07 and IMP-11 (the picked server groups) ran as one command, **IMP-07**, over `tests/unit/agent-memory`, `tests/unit/run-history`, `tests/unit/agent-execution/backends/autobyteus`, `tests/agent-work-journal/rendering` and `tests/agent-work-journal/services`. Licensing and hygiene ran as IMP-11a and IMP-11b; the scope oracle as IMP-13a; the secret gate as IMP-13b.
- Added while running: IMP-02a (before-state build), IMP-05b (core `tsc` baseline count), IMP-05c (the new subpath in `dist`), IMP-07a (the new test alone, first run), IMP-12d and IMP-12e (built-path checks on the fresh clone).
- The server integration file `tests/integration/agent-memory/user-attachment-history.integration.test.ts` was not run: it needs `test:integration:prepare` and does not read the interruption source event.
- The E9 refinement in §6 was measured: mutations (1) and (2) are killed by the new test **and** by the existing `stopped-tool-call-read-back.test.ts` native case (reason `the run was shut down`); mutation (2) is also killed by `tool-result-interruption.test.ts`; mutations (3) to (5) are killed by core's runner test and the event-sequence integration test, mutation (4) also by three `memory-manager.test.ts` cases. See `evidence/IMP-10-*.log`.
