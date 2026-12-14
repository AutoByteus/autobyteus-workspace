# Investigation Notes · autobyteus-98 Round 4 · module-dependency-r4-trace-id

## Investigation Meta

- Package: `module-dependency-r4-trace-id`, umbrella Task autobyteus-98 (project_f34a9537-07d7-449a-b78f-16368f1aa619), Round 4.
- Owner: Solution Designer, 2026-12-13 UTC.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r4-trace-id`, branch `codex/module-dependency-r4-trace-id`, created with `git worktree add --no-track -b … origin/personal` after `git fetch origin personal`. Base `origin/personal` fba99dbaf6e470abb655c6aec567ff6674514f23 (the Round 3 merge record). Finalization target `personal`, only with the user's separate permission.
- Authorities read: solution-designer SKILL.md; references/requirements-engineering.md, ticket-scope.md, finding-the-cause.md, handoff.md, project-documents.md; repository AGENTS.md. Task 98 read in full (3 comments, unchanged since Round 3).
- Paths are relative to the repository root at fba99dbaf6. C = `autobyteus-ts`, S = `autobyteus-server-ts`.

## Initial Request And Clarifications

- After Round 3, I proposed Round 4 as the second half of plan item 3 (tickets/done/module-dependency-analysis/analysis.md, rank 3: "use the existing operation-boundary constant; separately reuse the raw-trace ID generator"). User: "Yeah you will plan according to your own planning you know go ahead".
- Standing user rule since 2026-12-13 (Round 3): "in the future all the designs should go through architecture reviewer and the code reviewer … no matter how small". Recorded in the Solution Designer's semantic memory `autobyteus-refactoring-reviews.md`.
- Origin of the item: autobyteus-90 FU-007 (tickets/done/native-long-turn-compaction-and-intake-90/follow-ups.md:11), merged into Task 98 group C: "Have external-runtime-memory-writer.ts call createRawTraceId() … so the raw-trace ID format has one owner. No behavior change."

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | C/src/memory/models/raw-trace-item.ts:50–54 defines `createRawTraceId(observedAtMs = Date.now())` → `` `rt_${observedAtMs}_${randomUUID()}` ``. Its doc comment gives the reason: several traces can be written in one millisecond, and a compaction refuses duplicate IDs. Introduced by a3afdbeb06 (autobyteus-90 ESC-001), which also added C/tests/unit/memory/raw-trace-id.test.ts. Core users: memory-manager.ts:424, raw-trace-ingestion.ts:22,155, store/run-memory-file-store.ts:7. | Read |
| E2 | S/src/agent-memory/store/external-runtime-memory-writer.ts:59 builds the same generic format itself: `id: input.id ?? `rt_${Date.now()}_${randomUUID()}``, with `import { randomUUID } from "node:crypto"` at :1, used nowhere else in the file. The same file already imports `RawTraceItem` (a class, a value import) from `autobyteus-ts/memory/models/raw-trace-item.js` at :2. The literal dates from e3e0533a67 (2026-04-30), before ESC-001. 195 lines. | Read (`git grep`, `git log -S`) |
| E3 | Other `rt_` formats in active sources are different facts, not copies of the generic one: C/src/memory/raw-trace-ingestion.ts:86,132 (`rt_<ms>_<turn>_<toolCall>_call` / `_result`, unique by tool-call identity), C/src/memory/memory-manager-tool-protocol-safety.ts:71 (`rt_recovery_<turn>_<toolCall>_<ms>`), S/src/agent-execution/domain/runtime-switch.ts:32 (`rt_runtime_switch_<sha256 prefix>`, deterministic so a switch marker is idempotent; pinned by S/tests/unit/agent-memory/runtime-switch-recorder.test.ts:56). The first two live inside the ID owner's own module (memory). | Read |
| E4 | No production code parses a raw-trace ID's parts (grep for `rt_(`, `^rt`, `id.split`, `.id.slice` over active sources found none). IDs are compared as opaque strings: tool-call/result pairing (S runtime-tool-trace-sequencer.ts:166–198 keeps `trace.id`), compaction boundary marker (`findActiveRawTraceByCorrelationId(...).id`), the runtime-switch watermark (`readLastActiveRawTraceId`, `removeActiveRawTracesAfter`), and compaction's duplicate-ID refusal. | Read |
| E5 | Who writes through the server writer (S/src/agent-memory/services/agent-run-memory-recorder.ts:31–60): every record of a Codex or Claude run (through runtime-memory-event-accumulator.ts and runtime-tool-trace-sequencer.ts), the provider compaction boundary marker (provider-compaction-boundary-recorder.ts:41), and a native (AutoByteus) run's failure record (`appendTurnFailure`, appended into the native file). The runtime-switch marker (runtime-switch-recorder.ts:24) passes its own `id` to `buildRawTrace`. All other callers pass no `id`. | Read |
| E6 | Tests that pin the format: S/tests/unit/agent-memory/external-runtime-memory-writer.test.ts:85 (`/^rt_\d+_/`), S/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts:341 (`/^rt_\d+_[0-9a-f-]{36}$/`, native user traces), S/tests/e2e/memory/codex-live-memory-persistence.e2e.test.ts:383 (`/^rt_/`), C/tests/unit/memory/raw-trace-id.test.ts:30,43. All stay true for `createRawTraceId()`. | Read |
| E7 | Feasibility probe (scratch `/tmp/sd98r4.*`, removed): compiled the worktree's C/src/memory/models/raw-trace-item.ts with the repository's pinned TypeScript (`--module nodenext`) and imported the output in Node 22 under `env -i`. With `Date.now` fixed at 1720000000123, two calls gave `rt_1720000000123_8b01c908-…` and `rt_1720000000123_2113e3e4-…`: different, both matching `^rt_1720000000123_[0-9a-f-]{36}$`; `RawTraceItem.toDict()` kept the ID unchanged. The emitted declaration is `createRawTraceId: (observedAtMs?: number) => string`. The main checkout's `autobyteus-ts/dist` predates ESC-001 and lacks the export; the server build's `prepare:shared` rebuilds core first (Round 3 A2), so the built path must be shown by validation, not assumed. | Measured |
| E8 | Dependency graph: the change adds a named import to an import statement that already exists (E2). No new file, folder or package edge, and `node:crypto` is an external module outside the graph. The graph should stay at 94/231/265 pairs (Round 3 DR-002). | Read; to be measured by `pnpm check:module-cycles --ticket` |
| E9 | Time part: the server literal uses `Date.now()` when the record is built, not the caller's `ts` (which is seconds or milliseconds and may come from the provider). `createRawTraceId()` without an argument does the same. | Read |

## Persisted Data And State Facts

- Raw traces are JSONL in the run's memory folder (`raw_traces*.jsonl`); `id` is a string field. Existing records keep their IDs; the new IDs have the same shape. No reader depends on the shape (E4). No migration question.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- Risk (low): the built server must resolve `createRawTraceId` from the built core package. E7 shows the export compiles; the full prepared build and a clean install are for validation.
- No prerequisite: nothing outside this change blocks it. Known unrelated issue: the clean server typecheck fails on the base because of the Brief Studio frontend SDK declaration (Round 2 FU-001 / Round 3 FU-001, already reported). It is not caused by this change, and the prepared typecheck passes.

## Requirement Implications

- One owner for the generic raw-trace ID format (UC-001); the server writer's generated IDs keep the same shape, time source and uniqueness (UC-002, UC-003); caller-supplied IDs pass through unchanged (UC-004).
- E3's other formats are deliberate, different facts. Out of scope; not follow-ups.

## Notes For Architecture Design

- Use cases UC-001–UC-004. Design questions: confirm the single owner; confirm no new edge; remove the dead `randomUUID` import; decide whether a server test should newly assert same-millisecond uniqueness (the core test proves the function; the server test proves the writer uses it).

## Architecture Investigation Findings · SR-002

Reconfirmed SR-001 approved at f38a7ad4dd, worktree and branch as above. Design reading gate read 2026-12-13: references/design-principles.md (full), repository DESIGN.md (full), references/design-examples.md Example 12.

| ID | Finding | How established |
| --- | --- | --- |
| A1 | Resolution paths differ by consumer. Server tests and the source typecheck resolve `autobyteus-ts/*` to `../autobyteus-ts/src/*` (S/tsconfig.json:21–24, vitest.config.ts:2,5 `vite-tsconfig-paths`). The server build uses `paths: {}` (S/tsconfig.build.json:8), so it reads core's built `dist` through the `./*` export; `prepare:source` → `prepare:shared` builds core first (S/package.json:15–20). Both paths already serve the existing `RawTraceItem` import from the same module (7 server `src` files import `autobyteus-ts/memory/models/raw-trace-item.js`). | Read |
| A2 | DESIGN.md rule 12 (a gate reads another package's build output): the change adds a named export to an import statement the server gate already compiles, from a module whose `dist` the gate's own prepare step already builds. No new package, output or prepare step. A fresh-start proof is still the honest check for the built path (E7 showed the main checkout's `dist` is stale). | Read |
| A3 | Uniqueness also matters to complete-corpus reads, which dedupe by raw-trace ID (S/docs/modules/run_history.md:1176), besides compaction (E1) and tool pairing (E4). | Read |
| A4 | Docs that describe the writer: S/docs/modules/agent_memory.md:332, :723; codex_integration.md:342; run_events.md:123. None states the ID format; agent_memory.md:332 is where a reader would look for who makes the IDs. | Read |
| A5 | DESIGN.md rule 2 (fresh UUID allocation without historical collision scans) is satisfied as today: `createRawTraceId` is time plus `randomUUID`, with no scan. | Read |
