# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/module-dependency-r5-trace-types/requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md` (E1–E11)
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md` (FU-001, the wider trace-type vocabulary, outside this round)
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 9.95/10, AR-001 Low)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001, last commit `c12461563f`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10, no findings; it runs in parallel on the direct route because of the standing DEC-004 rule)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 from `/implementation_engineer` (direct route, Small / Low)
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved.
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Core memory writes four hidden raw-trace kinds (runtime machinery the reader should not see as work). Three of them are checked by the server's Work Journal: `system_instruction` and `output_limit_recovery` have owner constants in core but are spelled again in the journal; `llm_request_recovery` has no constant and is a literal in core's one writer and in the journal. The run-scope server record type `MemoryRunTraceEvent` also repeats `system_instruction` / `SYSTEM_INSTRUCTIONS_SUPPLIED` (E1–E5). Approved behavior (requirements-doc.md, design-spec.md):

- REQ-001 / UC-001 / AC-001: each of the four values has one production definition, in core memory. Core's recovery writer, the journal's three `case` labels and the run-scope record type use it; no production literal copy remains in core or server `src` (frozen migrations excepted; other contracts and the historical `tool_continuation` stay and are named); no new dependency pair (`pnpm check:module-cycles --ticket`); server, core and web typechecks pass; on a fresh start (clean clone, `pnpm install --frozen-lockfile` only) the server typecheck and server build resolve the new core module through the built `dist`.
- REQ-002 / UC-002 / AC-002: a rolled-back LLM request stores the same record, including `trace_type` `llm_request_recovery`. Existing core recovery tests and the agent-loop event-sequence snapshot pass unchanged.
- REQ-003 / UC-003 / AC-003: the journal omits the three record types exactly as today (same reason, same bytes); existing renderer tests pass unchanged; a journal of a fixed memory holding all three types is byte-identical before and after.
- REQ-004 / UC-004 / AC-004: `MemoryRunTraceEvent` accepts the same values; the server typecheck passes with the type derived from core's constants; existing memory and history tests pass.
- Change Scope (design): four files. New `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` (leaf, no imports, unannotated `const`), `autobyteus-ts/src/memory/llm-request-recovery.ts` (uses it), `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts` (three case labels, three imports), `autobyteus-server-ts/src/agent-memory/domain/models.ts` (two `typeof` types, type-only import). Not changed: tests (literal oracles stay), snapshots, replay kinds, run-event types, web, server-owned types, `tool_continuation`, frozen migration copy, `AgentTurnInterruptedEvent` (next round).
- Decisions in force: DEC-001 (user direction), DEC-002 (include the run-scope type), DEC-003 (own leaf module), DEC-004 (arch + code review "no matter how small"; CRR-001 ran in parallel), DEC-005 (finalize without asking, no release: delivery's work). Persisted data: `Not Affected`; no compatibility shim (design and handoff agree with the diff I read).
- DESIGN.md rule 12: the new core file is built by each gate's own prepare (`prepare:source` → `prepare:shared`, one owner, unchanged); the design requires a fresh-start proof and says the build-only release run (`pnpm release:test`) does not apply (no build step or gate changes).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - A maintainer or the release runner clones the commit and runs the server typecheck, the server build and the web typecheck with only the frozen install, so core's `dist` is built by their own prepare and must contain the new module (UC-001, AC-001).
  - The shipped server is a `pnpm deploy --prod --legacy` package (desktop `prepare-server.mjs`, Docker `Dockerfile.monorepo`): the deployed server's built journal module must resolve `autobyteus-ts/memory/llm-request-recovery-trace.js` in that layout, not only in the workspace (UC-001/UC-003; real trigger: the deploy command the packagers run). I proved the same kind of layout for a core-built module in autobyteus-98 Round 4.
  - A native LLM phase fails and the loop rolls back the request: the stored raw-trace record must be the same bytes as before (UC-002; trigger: `LlmRequestRecoveryBoundary.restore` through `MemoryManager.appendRawTrace` into the run's raw-trace file).
  - A run's Work Journal is written (`WorkJournalFileRenderer.render` over a memory holding hidden and visible records of turn and run scope) and read back through the real journal service (UC-003; trigger: the journal writer).
  - A silent drift guard: if a case label were wrong, the record would fall through to the journal's catch-all and be shown with its content (for `system_instruction`, the whole prompt). The proof of the labels is behavior, not the typecheck (design E1). I mutate each label in my own clone to see the probe notice.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): replay event kinds, run-event types and web activity kinds that spell the same words are other contracts (E6) and are not tested for change; `tool_continuation` has no writer (E7).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the diff paths (four `src` files, no test, no config, no package file), `TEST-CATALOG.md` ("Changes that reach other features" and each group's Code/Folders), and my own searches:

- The changed files and their consumers: `non-tool-record-lines.ts` is imported only by `work-journal-file-renderer.ts`; `models.ts` (`MemoryRunTraceEvent`) is used by the agent-memory read side (`raw-trace-record-normalizer`, `runtime-handover-reader`, `runtime-switch-recorder`, the memory-view converter) and the run-history projection; `llm-request-recovery.ts` is used by core's agent loop and `MemoryManager`.
- Tests that spell one of the four values or name the changed modules (searched `llm_request_recovery`, `output_limit_recovery`, `system_instruction` with trace words, the three core constants, `LlmRequestRecovery`, `MemoryRunTraceEvent`, `nonToolRecordLine` over `autobyteus-ts`, `autobyteus-server-ts`, `test-support`; docs and other packages listed separately), mapped to catalog groups by folder prefix:
  - `ts-memory`: `autobyteus-ts/tests/unit/memory/{llm-request-recovery,output-limit-recovery-note,system-instruction-trace}.test.ts`
  - `ts-agent`: `autobyteus-ts/tests/integration/agent/{agent-loop-event-sequence.test.ts, its snapshot, output-limit-recovery-flow.test.ts}`, `tests/unit/agent/{llm-request-assembler,loop/llm-phase-tool-protocol-recovery,bootstrap-steps/system-prompt-processing-step}.test.ts`
  - `ts-llm`: `tests/unit/llm/api/anthropic-{conversation-prefix-flow,signed-tool-continuation}.test.ts` (they call `restoreLlmRequestRecoverySnapshot`)
  - `work-journal`: `autobyteus-server-ts/tests/agent-work-journal/rendering/work-journal/work-journal-file-renderer.test.ts`, `services/work-journal-reading.test.ts`, plus `tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts` (real journal service on synthetic traces, no provider)
  - `memory`: `tests/unit/agent-memory/{raw-trace-record-normalizer,runtime-handover-reader,runtime-switch-recorder,agent-conversation-activity-inspector}.test.ts`, `tests/unit/api/graphql/converters/memory/memory-view-converter.test.ts`, `tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts` (in-process, deterministic), `codex-live-memory-persistence.e2e.test.ts` (live: gated)
  - `run-history`: `tests/unit/run-history/projection/{raw-trace-to-historical-replay-events,local-memory-run-view-projection-provider,user-file-attachment-projection}.test.ts`, `tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts`
  - Other contracts that only spell the same words (replay kinds, run-event types): `agent-runs`, `runtime-switch`, the runtime groups, `collaboration`, `context-files` and the web `*` groups. They read other values (E6) and nothing they read changed.
- No architecture guard reads these files' imports (searched `autobyteus-server-ts/tests/architecture`, `scripts/module-cycles`, `test-support`: only unrelated memory/journal path lists). No release workflow, build script or tsconfig changed; core's `exports` map (`./*` → `./dist/*`) and `files: ["dist"]` already cover a new file.
- The module graph (`pnpm check:module-cycles`) and the three gates that compile or build the changed files: server typecheck, server build, web typecheck (its cross-package project compiles server source).

Picked groups, with what I run from each:

| Group | Why picked | Files / checks I run |
| --- | --- | --- |
| `ts-memory` | The core writer module changed and a new core module was added | all of `autobyteus-ts/tests/unit/memory/` (the group's one folder) |
| `ts-agent` | The loop produces the recovery record and the snapshot names it | the six `ts-agent` files above (event-sequence + snapshot, output-limit flow, assembler, recovery protocol, system-prompt step) |
| `ts-llm` (2 files) | They roll back the request through the changed boundary | the two Anthropic files above |
| `work-journal` | The changed journal switch | `autobyteus-server-ts/tests/agent-work-journal/` (renderer, services, restore) and the e2e `work-journal-neutral-vocabulary` (real pipeline); not the scripted-AGY, restore-transport and live-runtime e2e (gated; need AGY or live providers; the journal switch they touch is the same file) |
| `memory` (server) | `MemoryRunTraceEvent` changed type and the normalizer builds it | `tests/unit/agent-memory/`, `tests/integration/agent-memory/`, `tests/unit/api/graphql/converters/memory/`, `tests/e2e/memory/memory/memory-view-graphql.e2e.test.ts`; not `codex-live-memory-persistence` (live) |
| `run-history` | Replay from stored raw traces reads these record types | `tests/unit/run-history/`, `tests/e2e/run-history/recent-run-projection-graphql.e2e.test.ts` |
| `others` (always) | Every ticket; includes the boundary guards, catalog check, module-cycle tests and the `test-support` harnesses that use the memory writers | all `others` folders by layer key from `pnpm test-catalog:files others`; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing; hygiene |
| Fresh-start build proof (TESTING.md "Fresh-start build": a new import of a new module of a workspace package in files the build type-checks) | the new core module is built only by the gates' own prepare and read through `exports` | clean clone, `pnpm install --frozen-lockfile` alone, then `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web typecheck`; plus the `pnpm deploy --prod --legacy` layout probe above |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| `build-release` | No build step, script, workflow, tsconfig or package file changed (REQ scope, diff of four `src` files); the build itself is exercised by the fresh-start proof; no release path runs a changed gate (design: `pnpm release:test` not applicable) |
| `agent-runs`, `runtime-switch`, the `*-runtime` groups, `streaming`, `conversation-view`, `collaboration`, `teams`, `orgs`, `context-files` | They spell `system_instruction` / `SYSTEM_INSTRUCTIONS_SUPPLIED` as run-event or replay-kind vocabulary (E6), which this change does not touch; no value they read changed |
| `agent-tools`, `mcp-and-tool-lists`, `skills`, `agent-definitions`, `agent-packages`, `app-*`, `computers`, `node-access`, `remote-*`, `llm-providers`, `extensions`, `settings`, `updates`, `migrations`, `server-lifecycle`, `message-gateway`, `phone`, `*-app`, `desktop-shell`, `web-shell`, `stream-contracts` | Not on the path of the changed files; no stored value, API, schema, startup order or contract changed (catalog "Changes that reach other features" rules 1 to 10 not met: no owner input, tool list, status, schema, storage location or startup change) |
| `memory-sync`, `ts-llm` (other files), `ts-tools`, `ts-other` | Own different record vocabularies; the memory-sync names do not include these four types |
| `compaction`, `token-usage`, `run-settings`, `composer`, `background-tasks` | They read compaction, token or turn data, not the hidden record types; the compaction boundary type `provider_compaction_boundary` is unchanged |
| `projects`, `user-files`, `file-explorer`, `workspaces`, `terminal` | No file or workspace behavior touched |
| Web groups (all) | No web file changed; the web typecheck is run only because it compiles the changed server source |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

Recorded after the section above was written and saved. The implementer's `implementation-coverage-investigation.md` (84 lines) picks `ts-memory`, `ts-agent` (the loop snapshot), `work-journal`, `memory`, `run-history`, `build-release` (it means the module-cycle check and the fresh start) and `others` (left to me, always), and runs 46 core memory files, the loop event-sequence, 20 journal files, 91 memory/history files, five mutations and a fresh-start set (IMP-12a to g). It keeps the server e2e tests that spell `system_instruction` as "not run here" (values unchanged) and classifies every `git grep` hit (AR-001 included).

| Source | Groups / checks |
| --- | --- |
| Mine | `ts-memory`, `ts-agent`, `ts-llm` (2 files), `work-journal` (+ the real-pipeline e2e), `memory` (+ one in-process e2e), `run-history` (+ one in-process e2e), `others` (all), fresh start, deploy layout probe |
| Implementer's | `ts-memory`, `ts-agent`, `work-journal`, `memory`, `run-history`, `build-release` (graph and fresh start only), `others` (left to me), mutations |
| Union I work from | everything in my column; plus their `build-release` reading is already inside my `others` (the module-cycle tests and `pnpm check:module-cycles --ticket`) and the fresh start |

Differences and decisions:

- They do not run `others`, the two Anthropic `ts-llm` files, the three in-process e2e files (`work-journal-neutral-vocabulary`, `memory-view-graphql`, `recent-run-projection-graphql`) or a deployed-layout probe: I run all of them (API-08, API-11, API-12, API-13, API-05).
- They keep the runtime-switch and context-files e2e tests (built-server scripts, replay-kind and run-event vocabulary, E6) unrun. I agree: nothing they read changed, and the stored-record byte differential (API-09) and the real-renderer differential (API-07) are the direct proofs. Not run, recorded under Not Tested.
- I repeat their AC-003 comparison with my own memory fixture and my own scripts (not their `journal-probe.test.ts`), and add a base-vs-candidate differential for the stored rollback record (API-09), which they do not have (they rely on the literal oracle and the snapshot).
- Reuse: the implementer's IMP checks ran on `bfbb10975f` or on evidence-only commits; `git diff --name-only bfbb10975f c12461563f 759e537556 -- ':!tickets'` is empty, so any of them could be reused. I rerun AC-001..AC-004 myself in my own clone as asked; I do not Reuse IMP-04b/12f/12g (core `tsc` classification; 202 pre-existing test errors, not a gate) and mark that as Not Run by me.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 one definition each, in core | Changed | requirements-doc UC-001/AC-001, design Change Scope | My own `git grep` inventory over core and server `src` classifying every hit (API-06); my own fresh-start gates (API-02..05); module graph (API-10) |
| UC-002 rolled-back LLM request stores the same record | Refactored | requirements-doc UC-002/AC-002 | Existing core recovery tests and snapshot (API-08) plus my own base-vs-candidate differential on the stored record bytes (API-09) |
| UC-003 journal omits the three types exactly as before | Refactored | requirements-doc UC-003/AC-003 | Existing journal tests (API-11) plus my own base-vs-candidate journal differential on a memory I build, label mutations to prove sensitivity (API-07) |
| UC-004 `MemoryRunTraceEvent` accepts the same values | Passing through | requirements-doc UC-004/AC-004 | Server typecheck (API-02), memory/history tests (API-11/12) |
| Built path (new core module through `dist` and a deployed package) | Changed (structural) | design rule 12 obligations | API-02, API-03, API-04, API-05 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | core recovery writer value source; journal switch labels; read-model type | core memory/agent tests, journal tests, memory/history tests | a mistyped label falls through silently to the shown default (not caught by typecheck); built-path resolution of the new subpath | differential journal and stored-record probes; built and deployed layout probes |
| API / transport / contract | No | none (stored record and journal text unchanged) | n/a | none | none |
| Frontend component / state | No | none | n/a | none | none |
| Browser integration / user journey | No | none | n/a | none | none |
| Authentication / session / permissions | No | none | n/a | none | none |
| Desktop renderer / web-equivalent UI | No | none | n/a | none | none |
| Desktop shell / Electron-specific integration | No | none (the shipped server layout is `pnpm deploy --legacy --prod`: probed) | n/a | none | `deploy --prod` probe only |
| Process / lifecycle | No | none | n/a | none | none |
| Persisted-data transition | No (`Not Affected`) | none: the constants hold the stored strings | existing stored-record and snapshot tests | none | byte differential on the stored record |
| Worker / queue / distributed coordination | No | none | n/a | none | none |
| External integration | No | none | n/a | none | none |
| Build / package boundary (the changed boundary) | Yes | a new file in core's built `dist`, read by the server and the web gate through `exports` | the gates themselves | the claim "fresh start" holds only in a clone with no build output | fresh clone gates + deploy layout probe |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types` (branch `codex/module-dependency-r5-trace-types`); validation clone: a fresh `git clone --no-local` of `c12461563f` under `/tmp/api98r5`.
- Project type and runtime stack: pnpm monorepo, TypeScript, Node v22.23.5, pnpm 10.28.2, vitest, Prisma 5.22 (Linux aarch64).
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types/TESTING.md` (root; no closer `TESTING*.md` in `autobyteus-ts` or `autobyteus-server-ts`), `TEST-CATALOG.md`, `autobyteus-server-ts/AGENTS.md` (use `vitest run … --no-watch`), `DESIGN.md`, `RELEASE.md`.
- Conflicting, missing, or unclear project instructions: none new. Known environment points from the earlier ticket: in my offline sandbox one `others` test needs an offline pnpm on PATH, web tests need `nuxt prepare`, and one python test is not meaningful inside a user namespace; I plan those from the start.
- Changed build-input paths (`git diff --name-only a3492e07f0..HEAD -- ':!tickets'`): none of the listed path patterns (`*/package.json`, `**/tsconfig*.json`, `scripts/**`, `*/scripts/**`, workflows). The fourth rule applies ("a new import of another workspace package in any file the build type-checks"): the server's two files import a new core module. Fresh-start build case: API-01..API-05.
- Required environment variables or secrets available: `N/A` (no provider, no vault; `AUTOBYTEUS_TEST_VAULT` unset on purpose).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` (Test layers, Using the test catalog, Cheap gates, Fresh-start build, Environments) | Project testing rules | `env -i`, temporary HOME, one heavy run at a time with `uptime` first, fresh clone + frozen install, the layer-key commands |
| `autobyteus-server-ts/package.json` | typecheck, build, test scripts | `pretypecheck`/`prebuild` → `prepare:source` → `prepare:shared` (core, SDK contracts, backend SDK, Prisma) |
| `autobyteus-ts/package.json` | core exports | `./*`, `./*/*` → `./dist/*`; `files: ["dist"]` |
| `autobyteus-web/package.json` | web gate | `prepare:shared-types` → server `prepare:source`; `nuxt prepare`; `typecheck` |
| `autobyteus-web/scripts/prepare-server.mjs`, `autobyteus-server-ts/docker/Dockerfile.monorepo` | the shipped server layout | `pnpm deploy … --legacy --prod` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Isolated sandbox (loopback-only network namespace, uid 65534, `env -i`, disposable HOME) | `/tmp/api98r5` | recreated from the `evidence/API-scripts/` of server-typecheck-frontend-sdk (clone, prepare, fresh, run) | clone about 11 to 15 GB, 2 min | clone assertions; engine sha256 | `rm -rf /tmp/api98r5` |
| Server and web gates, core and server tests | clone root | per case commands | one heavy run at a time | each runner's `PASS` / exit code | none |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A fixed memory with all three hidden types and visible ones, turn and run scope (API-07) | a temporary vitest probe that builds raw-trace records and calls the real renderer, written in the clone only | no user data; temp folders | removed with the clone; probe text kept in evidence |
| A rolled-back request through the real boundary (API-09) | a temporary vitest probe in core driving `LlmRequestRecoveryBoundary.restore` with a real `MemoryManager` over a temp store | no provider | same |
| Mutated label / constant (API-07 controls) | `sed` in the clone, reverted by a trap with a repository-root path | clone only | verified clean tree |
| Deployed layout (API-05) | `pnpm --filter autobyteus-server-ts deploy <tmp> --legacy --prod` offline | clone only | removed |

## Persisted Data Transition Coverage Basis (When Applicable)

Omitted: `Not Affected`. The design spec and implementation handoff agree; the stored record is checked by the byte differential (API-09) and the unchanged snapshot (API-08).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/memory/llm-request-recovery.test.ts` | rollback appends a hidden trace with the literal `llm_request_recovery` | REQ-002, AC-002 | Still Valid (literal oracle, independent of the constant) | read | run (API-08) |
| `autobyteus-ts/tests/integration/agent/agent-loop-event-sequence.test.ts` + snapshot | the loop's whole event/trace sequence, four `llm_request_recovery` records | REQ-002, AC-002 | Still Valid | read | run (API-08), snapshot file must be unchanged |
| `autobyteus-ts/tests/integration/agent/output-limit-recovery-flow.test.ts`, `tests/unit/memory/output-limit-recovery-note.test.ts`, `system-instruction-trace.test.ts` | the other two hidden types in core | REQ-001 (owners unchanged) | Still Valid | read | run (API-08) |
| `autobyteus-server-ts/tests/agent-work-journal/rendering/work-journal/work-journal-file-renderer.test.ts` | literal record types for each hidden type omitted | REQ-003, AC-003 | Still Valid (the oracle must stay literal) | read | run (API-11) |
| `autobyteus-server-ts/tests/unit/agent-memory/raw-trace-record-normalizer.test.ts` and siblings | normalizer builds `MemoryRunTraceEvent` | REQ-004, AC-004 | Still Valid | read | run (API-11) |
| `autobyteus-server-ts/tests/unit/run-history/projection/raw-trace-to-historical-replay-events.test.ts` and siblings | replay from raw traces | REQ-004 | Still Valid | read | run (API-12) |
| `autobyteus-server-ts/tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts` | real journal pipeline on synthetic traces | REQ-003 | Still Valid | read | run (API-11) |
| `others` group files, including `test-support` harnesses | whole-repo architecture and helper checks | none | Out Of Scope for behavior; run because the group is always run | catalog | run (API-13) |
| Replay-kind / run-event tests (agent-runs, runtime-switch, runtimes, web) | other contracts | E6 | Out Of Scope | searched | not run |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 start state | fresh clone | Existing Test | `bin/clone` of `c12461563f`, assert no `node_modules`, no `dist`, no `.nuxt`, status clean; core `dist` lacks `llm-request-recovery-trace.js` | the start state the proof names |
| API-02 | UC-001, UC-004 / AC-001, AC-004 | server type gate in a fresh clone | Existing Test | `pnpm install --frozen-lockfile` alone, then `pnpm -C autobyteus-server-ts typecheck`; core `dist` has the new module after prepare | fresh-start (rule 12) |
| API-03 | UC-001, UC-003 / AC-001 | server build | Existing Test | `pnpm -C autobyteus-server-ts build`; then a built-path probe: the built journal module omits all three types and the core subpath resolves into core's built `dist` | the built server resolves the new module |
| API-04 | UC-001 / AC-001 | web type gate | Existing Test | `pnpm -C autobyteus-web typecheck` (its cross-package project compiles the changed server source); expect 85 in 35 = baseline | TESTING.md "Both typechecks" |
| API-05 | UC-001, UC-003 / AC-001 | the shipped `pnpm deploy --prod --legacy` layout | Temporary Probe | `pnpm --filter autobyteus-server-ts deploy <dir> --legacy --prod` offline; a node probe in the deployed folder imports the server's built `non-tool-record-lines.js` and core's `llm-request-recovery-trace.js` and classifies three records | what packagers ship; Round 4's built-layout probe pattern |
| API-06 | UC-001 / AC-001 | source inventory and scope | Existing Test | my own `git grep` of the four values over core and server `src` (frozen migrations excluded) with every hit classified; the diff is four files; the new module has no imports and an unannotated `const`; tests, snapshots and configs unchanged | AC-001's source condition |
| API-07 | UC-003 / AC-003 | the real journal renderer | Temporary Probe | a temporary vitest in the clone builds one fixed memory (turn and run scope: all three hidden types plus user, assistant, reasoning, compaction, `tool_continuation`, `operation_boundary`, an unknown type) and renders it with the real `WorkJournalFileRenderer`; run at the candidate and at the base files (`git show a3492e07f0:` for the three server/core files in a scratch copy of the clone); compare sha256 and counts; controls: mistype each of the three case labels / the constant and see the probe notice | byte identity, independent of the implementer's probe |
| API-08 | UC-002 / AC-002 | core memory and agent loop | Existing Test | core vitest: all of `tests/unit/memory`; the six `ts-agent` files and two `ts-llm` files; the snapshot file unchanged (`git diff`) | AC-002 |
| API-09 | UC-002 / REQ-002 | the stored raw-trace record | Temporary Probe | a temporary core vitest drives `LlmRequestRecoveryBoundary.restore` (via `MemoryManager.appendRawTrace` into a temp raw-trace file) and prints the stored JSONL line; run on the candidate and with the base core files; compare lines after normalizing id/ts | "same record, same bytes" |
| API-10 | UC-001 / AC-001 | module graph, catalog, licensing, hygiene | Existing Test | `pnpm check:module-cycles --ticket` (base ref set), `pnpm check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py` | cheap gates |
| API-11 | UC-003, UC-004 / AC-003, AC-004 | server journal and memory | Existing Test | `vitest run` of `tests/agent-work-journal`, e2e `work-journal-neutral-vocabulary`, `tests/unit/agent-memory`, `tests/integration/agent-memory`, `tests/unit/api/graphql/converters/memory`, e2e `memory-view-graphql` | AC-003, AC-004 |
| API-12 | UC-004 / AC-004 | run-history replay | Existing Test | `vitest run tests/unit/run-history` and e2e `recent-run-projection-graphql` | replay from stored traces |
| API-13 | `others` group | repository guards | Existing Test | each layer key of `pnpm test-catalog:files others` | group always run |
| API-14 | AC-001 (web test infra not needed) | web typecheck | Reused | IMP-12e only if API-04 cannot run | fallback only |
| API-15 | secrets | commit range | Existing Test | `scripts/check_secrets.sh a3492e07f0..HEAD`, `gitleaks dir` of the ticket folder | cheap gate |
| API-16 | cleanliness | clone state | Existing Test | tracked changes 0, no probe leftovers | all temporary edits reverted |
| API-17 | UC-001, UC-003, UC-004 / AC-001..AC-004 (sensitivity) | the unchanged durable tests under mutation (added during execution) | Temporary Probe | the journal rendering tests + `work-journal-neutral-vocabulary` e2e, the core `llm-request-recovery.test.ts` and server `tsc` run unmutated and then under M1..M5 (labels, constant value, read-model type); each mutation must fail | the journal switch is on `string`, so a wrong label has no type error: direct evidence that the existing tests are the durable guard |

- Test progress log needed (more than one case, or a long case): `Yes`

## Durable Coverage To Add

None. The existing literal-oracle tests are the durable checks; the stored-record and journal differentials, the mutation controls and the deploy-layout probe are temporary because they compare against the base tree, which a repository test cannot do. REQ scope (design) excludes new tests.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| `pnpm release:test` (desktop build-only release run) | design: not applicable (no build step or gate changes); the architecture reviewer agreed | none identified | No | none |
| Live-provider, scripted-AGY, restore-transport and live-runtime work-journal e2e, `codex-live-memory-persistence` | gated: need AGY, a provider or a live runtime; the journal switch they exercise is the same file the unit and real-pipeline e2e cover | low | No | none |
| Replay-kind / run-event contracts, web | not changed (E6) | none | No | none |
| `web-probe` `autobyteus-web/tests/e2e/others/native-video-node.mjs` (`others` group) | a helper node for the phone apps' native-video UI tests: needs a built server and mobile bundle, ffmpeg and a device or emulator; prints a ready line and serves until stopped; nothing it reads changed | none | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None yet | n/a | n/a | n/a |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the union with the implementer's plan is recorded under "Union After Reading The Implementer's Plan".
