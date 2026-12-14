# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/module-dependency-r6-interrupt-event/requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md` (E1–E15)
- Solution Revision Record: `solution-revision-record.md` (SR-001 requirements, SR-002 design, SR-003 design revision after ARCH-REV-001)
- Design Spec (required on every route): `design-spec.md` (SR-003)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md` (FU-001 from the code reviewer: the Work Journal decides by error only; pre-existing, outside this round)
- Design Review Report: `design-review-report.md` (ARCH-REV-001 Fail → ARCH-REV-002 Pass 10.0/10)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001; last implementation commit `c261b2da56`; product commit `560aae86da`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10, no findings; review commit `7c57d3bb8e`; it runs in parallel on the direct route because of the standing DEC-004 rule)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 from `/implementation_engineer` (direct route, Small / Low)
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved.
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (repository root) and `TEST-CATALOG.md`; package `AGENTS.md` files (server: `vitest run … --no-watch`); `DESIGN.md` rule 12 (fresh start). No closer `TESTING*.md`.
- Commit validated: `7c57d3bb8e` (HEAD of the branch when I started; it adds only the code-review documents to `c261b2da56`). The product tree equals the product commit `560aae86da`: `git diff --name-only 560aae86da 7c57d3bb8e -- . ':!tickets'` from the repository root is empty. Base `origin/personal` `64ff07346de643917c4cc99997f19f278c03044e`.

## Current Requirement And Design Basis

When a native turn is interrupted, core memory writes two kinds of record whose `source_event` is `AgentTurnInterruptedEvent`: the operation-boundary note and the interrupted results of the turn's still-open tool calls. The value had four literal copies: two writers in core (`agent-turn-runner.ts` twice and the manager's default of `finalizePendingToolCallsForTurn`) and two readers (core's `getOperationBoundaryNoteContent` and the server's `isInterruptedToolResult` source-event set). This round gives it one owner, a new core leaf `autobyteus-ts/src/memory/turn-interruption-trace.ts` (`AGENT_TURN_INTERRUPTED_SOURCE_EVENT`), and adds one server test that ties core's real writer to the server's reader.

- REQ-001 / UC-001 / AC-001: exactly one production definition of the quoted value in core memory; the runner's two writes, the manager's default, the boundary reader and the server rule use it; no production literal copy in core or server `src` (frozen migrations excepted); identifier hits left are the class and its `instanceof` users and comments, each classified; no new two-way module pair (`pnpm check:module-cycles --ticket`); core, server and web typechecks pass on a fresh start (clean clone, `pnpm install --frozen-lockfile` only) and the server build resolves the new module.
- REQ-002 / UC-002, UC-003 / AC-002: an interrupted native turn stores the same records and the next prompt carries the same note; existing core tests (runner unit test, memory-manager tests, agent-runtime integration, event-sequence integration with its unchanged snapshot) pass unchanged.
- REQ-003 / UC-004 / AC-003: a native interrupted tool result still reads as interrupted in run replay even when its error is not a known interruption text; the rule accepts exactly the same records; the journal is unchanged (it decides by error only). Existing server tool-result-interruption, replay and journal tests pass unchanged.
- REQ-004 / AC-004: a test fails if a reader and the writer disagree. The new server test `native-interrupted-tool-result-agreement.test.ts` uses core's real `MemoryManager` + `FileMemoryStore`, reason `agreement-test-stop` (neither known interruption text), reads the stored record through the server's normalizer, asserts the guard `isInterruptedToolResult({ error })` is false and `isInterruptedToolResult({ sourceEvent, error })` is true, and spells no value nor imports the constant. Five mutations, each caught and reverted (design AC-004).
- REQ-005 / UC-001: the server rule's comment says the value comes from core.
- Change Scope (design): six files. New `autobyteus-ts/src/memory/turn-interruption-trace.ts` (leaf, no imports, unannotated `const`), the runner (two writes), the memory manager (default), `operation-boundary-trace.ts` (reader), the server `tool-result-interruption.ts` (set entry and comment), and the new server test. Not changed: the `AgentTurnInterruptedEvent` class and its `instanceof` users, `finalizePendingToolCallsForTurn`'s options (DEC-003), existing tests and snapshots, `TOOL_EXECUTION_INTERRUPTED_TEXT`, rule files, frozen migrations, other source events.
- Decisions in force: DEC-001 (user direction), DEC-002 (leaf in core memory, a literal), DEC-003 (keep the method's options), DEC-004 (arch + code review "no matter how small"; CRR-001 ran in parallel), DEC-005 (finalize without asking; no release: delivery's work). Persisted data: `Not Affected`; no compatibility shim.
- DESIGN.md rule 12: the new core file is built by each gate's own prepare (`prepare:source` → `prepare:shared`, unchanged); the design requires a fresh-start proof (server typecheck, server build, web typecheck) and says the build-only release run (`pnpm release:test`) does not apply.
- Durable test added by this ticket (the implementer's, not mine): `autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts`. I judge its validity and sensitivity myself (Planned Cases API-12) rather than rely on the implementer's mutation record.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - A maintainer or the release runner clones the commit and runs the server typecheck, the server build and the web typecheck with only the frozen install: core's `dist` is built by their own prepare and must contain the new module, and the server's built rule module must import it (UC-001).
  - The shipped server is a `pnpm deploy --prod --legacy` package (desktop `prepare-server.mjs`, `Dockerfile.monorepo`): the deployed server's built `tool-result-interruption.js` must resolve `autobyteus-ts/memory/turn-interruption-trace.js` in that layout, not only in the workspace (UC-001/UC-004; trigger: the packagers' deploy command; the same kind of layout proved in Round 4 and Round 5).
  - A native run's turn is interrupted with an open tool call by the user, a shutdown or a runtime stop, with a reason other than `user_interrupt` (`post_tool_interrupt`, `post_llm_interrupt`, `runtime_stop`): the real runner closes the call and writes the boundary note, both with the source event; the next request carries the cancellation note; run replay reads the call as Stopped; the journal reads it by its error only (UC-002, UC-003, UC-004; trigger: the runner's interrupt path through a real `MemoryManager` and `FileMemoryStore`).
  - A silent drift guard: a mistyped source event in one site is not a type error (all strings). A writer or reader drift makes the next prompt lose its note, or a stopped call read as failed in replay. The proof is behavior and mutation, not typecheck (E5, E15). I mutate each of the five former sites in my own clone to see which tests notice.
  - A stale core `dist`: the server test reads core through built `dist` (`autobyteus-ts/memory/memory-manager.js`), so a core mutation reaches it only after core is rebuilt. My mutation runs for core sites rebuild core before the server test (ENV note below).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): the code reviewer's FU-001 is the journal reading by error only for reasons like `runtime_stop` (a pre-existing difference, not changed by this ticket; requirements UC-004 states the journal decides by error only). `None` otherwise.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): deriving the value from the class name; narrowing the method's options (DEC-003).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the diff paths (five `src` files and one new server test; no existing test, config, snapshot or package file), `TEST-CATALOG.md` ("Changes that reach other features" and each group's Code/Folders), and my own searches:

- The changed files and their consumers (read from `src`): `getOperationBoundaryNoteContent` is called only by `memory-manager.ts` (`projectWorkingContextForNextLlm`); `finalizePendingToolCallsForTurn` has one production caller (the runner); `isInterruptedToolResult` is called by run replay (`raw-trace-to-historical-replay-events.ts:97`, with `{ sourceEvent, error }`) and by the work journal (`result-envelopes.ts:146`, `{ error }` only); `runtime-tool-trace-sequencer.ts` and `history-run-events.ts` import only `TOOL_EXECUTION_INTERRUPTED_TEXT` from the same module.
- Tests that spell `AgentTurnInterruptedEvent` or name `finalizePendingToolCallsForTurn`, `getOperationBoundaryNoteContent`, `isInterruptedToolResult`, `tool-result-interruption`, `operation-boundary-trace`, `turn-interruption-trace`, `agent-turn-runner`, `memory-manager.js`, `buildOperationBoundaryNote` (searched with `git grep` over all `*test*`/`*spec*` files outside `tickets/`; 54 files), mapped to catalog groups by folder prefix with `pnpm test-catalog:files <group>`:
  - `ts-memory` 13 files (`memory-manager*.test.ts`, `llm-request-recovery`, `output-limit-recovery-note`, `memory-tool-continuation-reasoning`, `pending-compaction-executor`, …), `ts-agent` 24 files (`agent-loop-event-sequence.test.ts` + snapshot, `agent-turn-runner.test.ts`, `agent-runtime.test.ts`, `agent-worker.test.ts`, `status-deriver`, `status-update-utils`, the recovery and memory flows, …; two are live-provider tests that skip without a key), `ts-llm` 4 files (the Anthropic conversation-prefix and signed-continuation files call `finalizePendingToolCallsForTurn`), `memory` 2 files (`tool-result-interruption.test.ts`, the new agreement test), `run-history` 3 files (`stopped-tool-call-read-back.test.ts`, `preface-notice-order.test.ts`, `recent-run-projection-graphql.e2e.test.ts`), `skills` 1 file (`native-skill-notice-history.integration.test.ts`), `migrations` 1 file (`migrate-native-working-context-snapshots-v5-migration.test.ts`: the frozen migration copy, untouched), `others` 1 file (`test-support/conversation-order/history-frames-writers.integration.test.ts`); plus two journal files that name the rule or the boundary type (`work-journal-file-renderer.test.ts`, `synthetic-run-traces.ts`).
- Catalog rule 4 ("Run status, turn ends, stop or failure"): this change does not change what a run reports when it ends, fails or is stopped (stored bytes unchanged), so the groups it lists are not needed for a behavior change; the groups that read stored interrupted records are.
- No architecture guard reads these files' imports. No release workflow, build script, tsconfig or package file changed; core's `exports` (`./*` → `./dist/*`) and `files: ["dist"]` cover the new file, as in Round 5.
- The module graph (`pnpm check:module-cycles`) and the three gates that compile or build the changed files: server typecheck, server build, web typecheck.

Picked groups, with what I run from each:

| Group | Why picked | Files / checks I run |
| --- | --- | --- |
| `ts-memory` | The writer (manager default), the boundary reader and the new leaf are in core memory | all 46 files of the group |
| `ts-agent` | The runner writes both records; the event-sequence snapshot records the call arguments; worker/status read the event | the whole group (125 files; the live-provider tests skip without a key) |
| `ts-llm` | Two Anthropic files call `finalizePendingToolCallsForTurn` | the whole group (108 files; live tests skip) |
| `memory` (server) | The rule, its test and the new agreement test live here; normalizer builds the record | `tests/unit/agent-memory/` (incl. the new test), `tests/integration/agent-memory/`, the group's other folders by layer key |
| `run-history` | Replay is the one reader that passes the source event | `tests/unit/run-history/`, `tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts` |
| `work-journal` | The journal also calls the rule (error only) and must be unchanged | `autobyteus-server-ts/tests/agent-work-journal/` and the real-pipeline e2e `work-journal-neutral-vocabulary` |
| `autobyteus-runtime` (unit and integration folders) | The server's native backend drives core's runner and its interrupt/stop flows | `tests/unit/agent-execution/backends/autobyteus/`, `tests/integration/agent-execution/autobyteus-runtime/` (not the live-model e2e) |
| `skills` (1 file), `migrations` (1 file) | named by my search; cheap | the two files above |
| `others` (always) | Every ticket; includes boundary guards, catalog check, module-cycle tests and the `test-support` harnesses that use the memory writers | all `others` folders by layer key; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing; hygiene |
| Fresh-start build proof (TESTING.md "Fresh-start build": a new import of a new module of a workspace package in a file the build type-checks) | the new core module is built only by the gates' own prepare and read through `exports` | clean clone, `pnpm install --frozen-lockfile` alone, then `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web typecheck`; plus the `pnpm deploy --prod --legacy` layout probe |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| `build-release` | No build step, script, workflow, tsconfig or package file changed; the build is exercised by the fresh-start proof; no release path runs a changed gate (design: `pnpm release:test` not applicable) |
| `agent-runs`, `streaming`, `conversation-view`, `teams`, `orgs`, `collaboration`, `app-runtime`, `phone`, `runtime-switch`, the other `*-runtime` groups | Catalog rule 4 reaches them for a change in what a run reports on stop or failure; stored bytes and every status are unchanged here; the Codex, Claude, AGY, Grok and DeepSeek runtimes do not use core's runner or memory manager |
| `compaction`, `token-usage`, `run-settings`, `composer`, `background-tasks`, `agent-tools`, `mcp-and-tool-lists`, `agent-definitions`, `agent-packages`, `app-*`, `computers`, `node-access`, `remote-*`, `llm-providers`, `extensions`, `settings`, `updates`, `server-lifecycle`, `message-gateway`, `*-app`, `desktop-shell`, `web-shell`, `stream-contracts`, `ts-tools`, `ts-other`, `memory-sync`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `projects`, web groups | Not on the path of the changed files; no stored value, API, schema, startup order or contract changed |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

Recorded after the section above was written and saved. The implementer's `implementation-coverage-investigation.md` (111 lines) picks `ts-memory`, `ts-agent`, `memory`, `run-history`, `work-journal`, `autobyteus-runtime` (its unit folder), `others` (left to me, always) and the fresh start, runs five mutations, and classifies every hit of the identifier. It leaves out `ts-llm`, `migrations` and the browser/E2E layers, and keeps the other run-status groups (catalog rule 4) unrun because the written and read values are byte-identical. It also refines the notes' E9: `stopped-tool-call-read-back.test.ts` (native case, reason `the run was shut down`) already connects core's default source (the manager's :393) to replay; it does not reach the runner's explicit source (:121).

| Source | Groups / checks |
| --- | --- |
| Mine | `ts-memory`, `ts-agent` (whole), `ts-llm` (whole), `memory`, `run-history` (+ one in-process e2e), `work-journal` (+ the real-pipeline e2e), `autobyteus-runtime` (unit + integration folders), `skills` and `migrations` (one file each), `others` (all), fresh start, deploy layout probe |
| Implementer's | `ts-memory`, `ts-agent`, `memory`, `run-history`, `work-journal`, `autobyteus-runtime` (unit), `others` (left to me), mutations, fresh start |
| Union I work from | everything in my column |

Differences and decisions:

- They do not run `others`, the whole `ts-llm` group, the `autobyteus-runtime` integration folder, the two single files from `skills` and `migrations`, the in-process e2e files (`recent-run-projection-graphql`, `work-journal-neutral-vocabulary`) or a deployed-layout probe: I run all of them (API-09, API-11, API-13, API-05).
- I add what no check of theirs does: a real native run (real `AgentFactory` agent, scripted LLM, a tool call blocked open) stopped with reasons that are not `user_interrupt`, compared with the base core files: the stored records and the next request's cancellation note (API-07), and then read back by the server's replay and journal in a 2 × 2 comparison of candidate and base files (API-08). Their probe (IMP-03/08/12e) drives `MemoryManager` directly on built `dist`; I do not use it.
- I measure the new durable test's sensitivity myself, rebuilding core's `dist` before the server test for the core mutations, because the server test reads core through `dist` (API-12). They ran five mutations; I run my own six (the five sites plus the leaf's own value) and also name which existing tests notice each.
- Reuse: the implementer's results ran on `560aae86da` or later documents-only commits; the product tree is the same in `7c57d3bb8e`. I rerun AC-001..AC-004 myself in my own clone as the implementer asked; I do not reuse IMP-05b (core `tsc` classification: 202 pre-existing test-file errors, not a gate), and mark it `Not Run by me`.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 one definition, in core | Changed | requirements-doc UC-001/AC-001, design Change Scope | My own `git grep` inventory over core and server `src`, every hit classified (API-06); my own fresh-start gates (API-02..05); module graph (API-10) |
| UC-002 an interrupted native turn stores the same records | Refactored | requirements-doc UC-002/AC-002 | A real interrupted native run, candidate vs base core files, byte level (API-07); existing core tests and snapshot (API-09) |
| UC-003 the next prompt carries the same note | Refactored | requirements-doc UC-003/AC-002 | The same real run's next LLM request (API-07); core memory tests (API-09) |
| UC-004 run replay reads a native interrupted tool result as Stopped; the journal reads by error only | Refactored | requirements-doc UC-004/AC-003 | The stored runs of API-07 read back by the server's real replay and journal, candidate vs base rule (API-08); server rule, replay and journal tests (API-11) |
| REQ-004 a test fails if a reader and the writer disagree | New durable test | requirements-doc AC-004 | The new test's validity and my own mutation runs (API-12) |
| Built path (new core module through `dist`, the server's built rule module, a deployed package) | Changed (structural) | design rule 12 obligations | API-02, API-03, API-04, API-05 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | where the stored source-event value is defined and which sites name it (two core writers, one default, two readers) | core memory and loop tests, the event-sequence snapshot, server rule/replay/journal tests, the new agreement test | a drift is not a type error; the new test reads core through `dist`; built-path resolution of the new subpath | real-run differentials (API-07/08), mutation runs with a `dist` rebuild (API-12), built and deployed layout probes |
| API / transport | No | no route, schema, GraphQL field or stream event changed | n/a | none | none |
| Frontend / browser / desktop shell | No | no web file changed (the web typecheck compiles the changed server source) | n/a | none | none |
| Persisted data | No (stored bytes unchanged) | the stored `source_event` value is the same | API-07 compares stored records with the base's | none | none |
| Process lifecycle / runtime stop and shutdown | Passing through | the runner's interrupt path runs for user stop, runtime stop and shutdown | API-07 runs a real stop and a real runtime stop | the live providers' own interrupt behavior (not core's) | none |

## Existing Durable Coverage Inventory

| Test / Path | What it proves | Requirement / AC | Validity Decision | Planned Action | Executed |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/agent/loop/agent-turn-runner.test.ts` (:140 and the interrupt cases) | the runner calls `finalizePendingToolCallsForTurn` with `{ source: 'AgentTurnInterruptedEvent', … }` and appends the boundary with that `sourceEvent`, literal oracle | REQ-002, AC-002 | Still Valid | run (API-09) | pending |
| `autobyteus-ts/tests/integration/agent/agent-loop-event-sequence.test.ts` + snapshot | real runner and memory; call arguments, boundary and next request in one recorded sequence | REQ-002, AC-002 | Still Valid; the snapshot must stay unchanged | run (API-09), `git status` after | pending |
| `autobyteus-ts/tests/unit/memory/memory-manager.test.ts` (:480ff) and `memory-manager-call-tool-records.test.ts` | real manager + file store: default source, boundary note found, projected | REQ-002, AC-002 | Still Valid (literal oracles) | run (API-09) | pending |
| `autobyteus-ts/tests/integration/agent/runtime/agent-runtime.test.ts` :788, :807 | real runtime interrupt | REQ-002 | Still Valid | run (API-09) | pending |
| `autobyteus-server-ts/tests/unit/agent-memory/tool-result-interruption.test.ts` | the rule fed a literal record | REQ-003, AC-003 | Still Valid (the oracle must stay literal) | run (API-11) | pending |
| `autobyteus-server-ts/tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts` (native, reasons `user_interrupt` and `the run was shut down`) | the real manager's default source through real stores to replay "Stopped" | REQ-003, AC-003 | Still Valid; its second reason is not a known interruption text, so it already depends on the default | run (API-11) | pending |
| `autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts` (new) | core's real writer's default source, through the stored record and the server's normalizer, is read as interrupted by the rule, with the error-only guard | REQ-004, AC-004 | New, valid by reading: non-interruption reason, guard, no value spelled, no constant imported; I measure its sensitivity (API-12) | run (API-11) and mutate (API-12) | pending |
| Journal rendering tests (`tests/agent-work-journal/`) | the journal decides by error only; output unchanged | REQ-003, AC-003 | Still Valid | run (API-11) | pending |
| `others` group files, including the `test-support` harnesses | whole-repo architecture and helper checks | none | Out Of Scope for behavior; run because the group is always run | catalog | pending |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 start state | fresh clone | Existing Test | clone of `7c57d3bb8e`; assert no `node_modules`, no `dist`, no `.nuxt`, status clean; core `dist` lacks `turn-interruption-trace.js` | the start state the proof names |
| API-02 | UC-001, UC-004 / AC-001, AC-004 | server type gate in a fresh clone | Existing Test | `pnpm install --frozen-lockfile` alone, then `pnpm -C autobyteus-server-ts typecheck`; core `dist` has the new module after prepare; test-file errors stay at the baseline (the new test adds none) | fresh start (rule 12) |
| API-03 | UC-001, UC-004 / AC-001, AC-003 | server build | Existing Test | `pnpm -C autobyteus-server-ts build`; a built-path probe: the built rule module imports the core subpath and classifies records (source event alone decides for a native record; error alone for the known texts; a failed call stays a failure) | the built server resolves the new module |
| API-04 | UC-001 / AC-001 | web type gate | Existing Test | `pnpm -C autobyteus-web typecheck` (its cross-package project compiles the changed server source); expect the baseline | TESTING.md "Both typechecks" |
| API-05 | UC-001, UC-004 / AC-001 | the shipped `pnpm deploy --prod --legacy` layout | Temporary Probe | deploy offline into a temp folder; the probe inside it imports the built rule module and core's leaf | what packagers ship |
| API-06 | UC-001 / AC-001; scope | source inventory and scope | Existing Test | my own `git grep` of the quoted value and the identifier over core and server `src` (frozen migrations excluded) at the base and at HEAD, every hit classified; the diff is six files; the leaf has no imports and an unannotated `const`; tests, snapshots, configs, frozen migrations and the class unchanged | AC-001's source condition |
| API-07 | UC-002, UC-003 / AC-002 | a real interrupted native run, byte level | Temporary Probe | a temporary core vitest builds a real agent (`AgentFactory`, scripted LLM, a tool blocked open) and stops it three ways with reasons that are not `user_interrupt`: `agent.interrupt({ reason: 'post_tool_interrupt' })` with a tool call open, `agent.stop()` with a tool call open (`runtime_stop`), and an interrupt mid-stream with no call open; then posts a next message and records the stored raw-trace lines (ids, clocks, random tokens masked) and the next LLM request's messages; run at the candidate and with the base `agent-turn-runner.ts`, `memory-manager.ts` and `operation-boundary-trace.ts`; compare; controls: mutate the reader's value, the manager default and each runner site and see the probe notice | the real trigger of UC-002/003, independent of the implementer's `MemoryManager`-only probe |
| API-08 | UC-004 / AC-003 | run replay and the journal over the stored runs of API-07 | Temporary Probe | a temporary server vitest reads each stored run folder through `LocalMemoryRunViewProjectionProvider` (replay frames: tool status) and renders it through the journal (`WorkJournalFileRenderer`); 2 × 2: the runs written by the candidate and by the base core files, read with the candidate rule and with the base rule; compare all four; control: the rule's entry mutated, the replay's native stopped call must change to failed | the real consumers of the stored records |
| API-09 | UC-002, UC-003 / AC-002 | core | Existing Test | core vitest: the whole `ts-memory`, `ts-agent` and `ts-llm` groups; the snapshot file unchanged (`git status`); API-09d (added during execution): the runner, manager, worker and event-sequence files run verbose so their pass lines are in the evidence | AC-002 |
| API-10 | UC-001 / AC-001 | module graph, catalog, licensing, hygiene | Existing Test | `pnpm check:module-cycles --ticket` (base ref set), `pnpm check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py` | cheap gates |
| API-11 | UC-004 / AC-003, AC-004 | server | Existing Test | `vitest run` of `memory` (unit, integration after `test:integration:prepare`, converters, the six in-process GraphQL e2e files), `run-history` (unit + integration + the in-process e2e `recent-run-projection-graphql` and `run-projection-toolcalls-graphql`), `work-journal` (all + the neutral-vocabulary e2e), `autobyteus-runtime` (unit + integration), the `skills` and `migrations` single files | AC-003, AC-004 |
| API-12 | REQ-004 / AC-004 | the new durable test under my own mutations | Temporary Probe | six mutations, each reverted: M1 manager default, M2 server rule entry, M3 runner `source:` (:122), M4 runner `sourceEvent:` (:129), M5 boundary reader (:12), M6 the leaf's value; for each, core's `dist` rebuilt where the server test reads core, then the new test, `tool-result-interruption.test.ts`, `stopped-tool-call-read-back.test.ts` (server) and the runner test, `memory-manager.test.ts`, the event-sequence test (core); record which fail | "a test fails if a reader and the writer disagree" |
| API-13 | `others` group | repository guards | Existing Test | each layer key of `pnpm test-catalog:files others` | group always run |
| API-14 | secrets | commit range | Existing Test | `scripts/check_secrets.sh 64ff07346d..HEAD`, `gitleaks dir` of the ticket folder | cheap gate |
| API-15 | cleanliness | clone state | Existing Test | tracked changes 0, no probe leftovers | all temporary edits reverted |

- Test progress log needed (more than one case, or a long case): `Yes`

## Durable Coverage To Add

None. The existing literal-oracle tests and the implementer's new agreement test are the durable checks; the real-run, replay/journal and byte differentials are temporary because they compare with the base tree, which a repository test cannot do.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| `pnpm release:test` (desktop build-only release run) | design: not applicable (no build step or gate changes) | none identified | No | none |
| Live-provider and live-runtime e2e (native or other) | gated: need a provider key or a live runtime; core's runner and memory run with a scripted LLM in API-07 | low | No | none |
| Codex, Claude, AGY, Grok, DeepSeek interrupt flows | they do not use core's runner or memory manager and write their own source events; the rule's first two entries are unchanged | none | No | none |
| Work journal showing "failed: runtime_stop" for a native call stopped by a runtime stop while replay shows "Stopped" | pre-existing and recorded by the code reviewer as FU-001; this ticket preserves the journal (AC-003); API-08 shows both outputs are the same before and after | the difference exists today | No | FU-001 (code reviewer; not urgent) |
| Browser, desktop, web feature tests | no web or UI file changed | none | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| In API-08 a native call that was in flight when the turn was interrupted (its result written by the tool phase, error text `Tool '…' failed: operation did not complete or was interrupted before a result was recorded`) reads `error` in replay and in the journal, before and after this change | Observation, not a defect of this ticket: existing behavior (text from `working-context-tool-protocol-repairer.ts:22`, asserted by `llm-request-assembler.test.ts:254`); no requirement states it should read Stopped | `evidence/API-08-replay-journal-differential.log` | none (noted in the report; the code reviewer's FU-001 is the related, already recorded difference) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the union with the implementer's plan is recorded under "Union After Reading The Implementer's Plan".
