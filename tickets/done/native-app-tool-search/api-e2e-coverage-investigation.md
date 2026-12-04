# API/E2E Coverage Investigation — native-app-tool-search (autobyteus-54)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/requirements-doc.md` (approved, SR-001)
- Investigation Notes: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/investigation-notes.md`
- Solution Revision Record: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/solution-revision-record.md`
- Design Spec (required on every route): `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/design-spec.md`
- Supplemental Task Artifacts: `evidence/API-27-*.log` (before-state of AC-005), `evidence/prerequisite-task-proposals.md`, `follow-ups.md` (FU-001..FU-004)
- Design Review Report: `N/A — not applicable` (Medium / Low direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/implementation-handoff.md`
- Implementation Revision Record: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A` (not a delivery re-entry)
- API/E2E Revision Record: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/api-e2e-revision-record.md` (created with the first completed result)
- Current API/E2E Revision ID: `N/A` before the result; `API-REV-001` when the round completes
- Current Investigation Round: 1
- Trigger: implementation handoff of `implementation_engineer_6d09b65fb6544105adf1da8c9616a730`, direct route (`task_size = Medium`, `architectural_risk = Low`)
- Prior Investigation Reviewed: `N/A` (first round)
- Latest Authoritative Investigation: this file
- Code under validation: worktree `/home/autobyteus/workspace/autobyteus-54`, branch `autobyteus-54-native-app-tool-search`, base `origin/personal` `8340b9069a`. Production source is unchanged since `2a07accdb8` and test files since `59190665fe` (`git diff --stat 59190665fe HEAD -- . ':!tickets'` and `git diff --stat 2a07accdb8 HEAD -- '*/src/*'` are empty); `HEAD` moves only by ticket documents (the Solution Designer also commits follow-up rows here), so each case records the `HEAD` it ran on.

## Current Requirement And Design Basis

On the native AutoByteus runtime the agent's tool search described each searchable tool by asking the node-wide `defaultToolRegistry` by name. A per-run application tool is never registered, so `search_tools` answered "No searchable tool matches …", a null-listed request left the tool out, and a wrong `call_tool` call to an application tool answered only "Application tool arguments do not satisfy the declared input schema." (API-27: qwen gave up, gemma looped for 600 s).

The implementation (IR-001): `AgentToolSearch` takes each tool's definition from the agent's own tool instance and the registry only for an instance without one; `ApplicationAgentTool` carries its declaration as its `definition`; the new `ToolArgumentsError` is thrown by `BaseTool.prepareArguments` and by `ApplicationAgentTool` (mapping the gateway's `APPLICATION_TOOL_INVALID_INPUT`, with the AJV text from `cause`); `ToolPhase.withArgumentsHelp` appends that one tool's definition to the error result of a call made through `call_tool`. The shared gateway, the validator and the Codex / Claude / Antigravity paths are not in the diff.

What must be proven (acceptance criteria of `requirements-doc.md`):

| AC | What must be proven | Directness needed |
| --- | --- | --- |
| AC-001 / AC-002 | `search_tools` finds a per-run tool by exact name and by words and returns its description and argument schema; the no-match list names it; a per-run tool shadows a registered name | unit (library, server composer-built tool) and a real node |
| AC-003 | a `call_tool` call with unfitting arguments answers the problems and that tool's `{name, description, parameters}`, for an application tool and for a registered searchable tool; fitting calls, other failures and direct calls keep today's text | unit through the real tool phase, and a real node with a real model |
| AC-004 | `listedToolNames: null` sends per-run tools in every request | unit |
| AC-005 (critical) | with a real tool-capable model on the native runtime the exchange shows `search_tools` returning the application tool's schema and a successful application tool call through `call_tool`; both models' logs are kept | live run, logging proxy, no owner keys |
| AC-006 | request bytes of registered tools identical to the base in both list modes; search answers and errors unchanged | `IMP-15` (base vs head), existing byte-identity E2E on a real node |
| AC-007 | the shared gateway and the Codex / Claude / Antigravity runtimes unchanged, with their texts | the gateway and runtime suites unchanged and green; the diff holds no file of them |
| QR-001 / QR-002 | request tool set stable and byte-identical; the answer carries one tool's definition only | existing byte-identity tests, a unit count of `"name":"` in the answer, the live exchange |

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (agent finds and calls an application tool), SCN-002 (recovers from a wrong first call), SCN-003 (library default `listedToolNames: null`).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **SCN-A1** An application's agent on the native runtime started through the application's own backend command (`context.agentExecution.startAgent`), with a model that calls `call_tool` before searching (API-27 qwen did) and then corrects itself. Real trigger: the application command; real path: application host → orchestration → native runtime → real gateway → application worker. (Case API-10.)
  - **SCN-A2** Two applications declare a tool of the same name with different schemas; each agent is told its own schema and the other application's tool is not found (DEC-001's reason for not registering application tools). Real trigger: two application commands on one host. (Case API-10.)
  - **SCN-A3** Lead Radar, a real release with six declared tools and nested array schemas, run by a real tool-capable model through the user's own path (the application's setup slot moved to the native runtime with a model). (Cases API-11, API-12.)
  - **SCN-A4** Run history of a mismatch answer: the answer is the tool result a run records and a restored run replays, so a longer text must not break the stored result. (Checked in API-10 through the application events and, for registered tools, the history projection of `NTS-E2E-005`.)
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded. A bare library instance with neither an own nor a registered definition is the design's explicit "left out with a warning" rule and is covered by unit test, not by a product path.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 `search_tools` finds per-run tools | Changed | requirements BEH-001, design DS-001, P-01 | unit (exists), server unit with the real composer (exists), real node (API-10), real model (API-11/12) |
| BEH-002 schema on a `call_tool` argument mismatch | Added | requirements BEH-002, DS-002 | unit through `ToolPhase` (exists), server unit through the real gateway (exists), real node (API-10), real model (API-11/12) |
| BEH-003 null-listed request carries per-run tools | Changed | requirements BEH-003, DS-003 | unit (exists); no product path produces it (the server always lists); no E2E needed |
| BEH-004 other runtimes unchanged | Preserved | requirements BEH-004, AF-06 | the diff holds none of their files; gateway and runtime suites (API-02, API-06) |
| QR-001 request bytes of registered tools | Preserved | IMP-15, `NTS-E2E-001/002` | reuse IMP-15; rerun the real-node byte-identity E2E (API-07) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `AgentToolSearch`, `ToolPhase`, `BaseTool`, `ApplicationAgentTool` | library and server unit tests, mutation checks `IMP-12/13` | none in the units; whether a real model uses the answer | Live API (API-11/12) |
| API / transport / contract | Yes (model-facing text and request tool set) | provider request `tools`, tool-result text | request-byte comparison `IMP-15`; `NTS-E2E-*` on the real server | OpenAI-compatible (LM Studio) request path is not exercised by `NTS-E2E` (it scripts Anthropic) | Live API through the logging proxy; scripted OpenAI-compatible host (API-10) |
| Frontend component / state | No | none | — | — | None |
| Browser integration / user journey | No | none (backend runtime text) | — | — | None: no rendered or UI change (requirements: UI `Applicable: No`) |
| Authentication / session / permissions | No | search stays limited to the agent's own tools (DEC-002) | unit (`gives nothing for a tool the agent does not have`) | cross-application leakage on a real host | API-10 (SCN-A2) |
| Desktop renderer / shell | No | none | — | — | None |
| Process / lifecycle | Yes (light) | the tool instance's definition lives with the instance; restore/replaceTools | `NTS-E2E-002..004` (restore, definition edits) | none new | API-07 |
| Persisted-data transition | No | none (design: `Not Affected`) | design spec | the mismatch answer is longer text in history | API-10 / API-07 read history |
| Worker / queue / distributed coordination | Yes (reads) | the application worker is reached through the gateway on a call | gateway unit and integration suites | worker error shape reaching the mapping in a real host | API-10 |
| External integration | Yes | LM Studio models (OpenAI-compatible) | none | model behavior with the new answers | API-11/12 |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/autobyteus-54`
- Project type and runtime stack: TypeScript monorepo (pnpm via a corepack shim), Node 22.23.5, Linux arm64 container as root; vitest; built server `autobyteus-server-ts/dist`.
- Project testing guideline path(s): `/home/autobyteus/workspace/autobyteus-54/TESTING.md` (root; no closer `TESTING*.md` on the changed paths). Instructions also read: `AGENTS.md`, `autobyteus-server-ts/AGENTS.md`, `DESIGN.md` (via the design spec), the Lead Radar worktree's `TESTING.md` (live runs; read only).
- Conflicting, missing, or unclear project instructions: none blocking. TESTING.md "Choosing the path" asks for the whole server unit and integration suites only when a row applies (the tools a run gets; a required input of an owner; a removed behavior); the "Cheap gates and whole suites" table asks, for server source and for `autobyteus-ts` source, the whole server unit suite and `test:integration` (implementation) and the whole server E2E suite under `env -i` (API/E2E). The implementation handoff ran neither whole server suite, so this round runs them (API-05, API-06, API-08).
- Changed build-input paths (`git diff --name-only 8340b9069a...HEAD` against the guideline's list): none (no `package.json`, lockfile, tsconfig, scripts, workflow, prisma or contract package is in the diff) — no fresh-start build case needed. The new test files this round adds import no other workspace package beyond what the neighbouring server tests import.
- Required environment variables or secrets available: `LMSTUDIO_HOSTS` (the shell's LM Studio host) `Yes`; `AUTOBYTEUS_TEST_VAULT` `Not needed` (no provider keys; AC-005 uses local models; no owner keys are used or read).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Test layers", "Choosing the path", "Cheap gates and whole suites" | which layers prove what | core library tests + server tests for integration; both typechecks after any TS change (reused from `IMP-10/11/17`, rerun if a new server test file is added); whole server unit/integration/E2E once per ticket |
| `TESTING.md` "Environments, credentials and data" | isolation | E2E and live runs under `env -i PATH HOME=<temp> TMPDIR`; one heavy run at a time; local model servers: at most one run using a local model at a time; built outputs from `pnpm -C autobyteus-server-ts build` |
| `TESTING.md` Rule 9, `reusing-test-results.md` | failures not caused by the change | run the failing test on the base; same failure = urgent follow-up (done for five by implementation, FU-002..FU-004) |
| `autobyteus-server-ts/AGENTS.md` | server commands | `pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch`; `test:integration:prepare` once per worktree |
| `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/TESTING.md` + `tests/e2e/live/live-run.mjs`, `lm-proxy.mjs` (read only, on hold, no commits there) | the real-model run (AC-005) | `AUTOBYTEUS_WORKTREE=<this worktree> node live-run.mjs <extracted release> <LM host> <model> <target> <seconds>`; the proxy is copied into this ticket's `probes/` so the exchange is recorded in full |
| `autobyteus-server-ts/tests/e2e/shutdown/busy-application-terminate-fixture.mjs` | existing pattern: a real standalone application host with a fixture application and a scripted OpenAI-compatible LM Studio host | basis for API-10 |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build of this worktree | worktree root | `pnpm -C autobyteus-server-ts build` (done, `exit=0`, `dist/app.js` 2026-12-04 01:47Z) | needed by AC-005 and the built-server suites; never run `typecheck` while a built-server run is active (it rebuilds shared packages) | `dist/app.js` exists | none |
| Built node for AC-005 | started by `live-run.mjs` through `startBuiltTestServer` (own runtime root, own port, `APP_ENV=test`, launch owner credential) | `AUTOBYTEUS_WORKTREE=/home/autobyteus/workspace/autobyteus-54 node <probe copy of live-run.mjs> …` | LM Studio host reached through the proxy; no `~/.autobyteus`, not port 8000 | `server up` line, `import` mutation result | the script stops the node and removes its runtime root, home, workspace and CODEX_HOME |
| Logging proxy | `probes/` | `node probes/lm-proxy-full.mjs http://192.168.2.158:1234 <port> <jsonl>` | records each chat request (tools, messages without truncation) and each reply | `proxy up` | `kill <pid>` of the pid started by this run |
| LM Studio host `$LMSTUDIO_HOSTS` | external (the environment's shared host) | none | serves `qwen/qwen3.6-35b-a3b` and `google/gemma-4-26b-a4b`; at most one run using it at a time (guideline) | `/v1/models` lists both | unload nothing (not loaded by this run beyond JIT); recorded |
| Standalone application host for API-10 | `autobyteus-server-ts` | child process importing `dist/index.js` (`startStandaloneApplicationHost`) | scripted OpenAI-compatible host on a loopback port; own data folder under a mkdtemp root | `ready` IPC message | host `close` message, then removal of the temp root |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Lead Radar package | `release/lead-radar-1.0.0.tar.gz` of the Lead Radar worktree (read only), extracted into a fresh folder under `/root/.autobyteus-e2e/a54/`; `sha256` recorded | synthetic prompts only; no Tavily key (the script sets none), no Nebius key, no vault | extracted folder removed after the runs; the tarball is not modified |
| Fixture applications for API-10 | written by the test into its own temp package root (`application.json` with `agentTools`, `agents/<id>/agent.md` + `agent-config.json`, `backend/bundle.json` + `entry.mjs`), the same shape as the `busy-application-terminate` fixture | no credentials; scripted model; own data folder | temp root removed in `finally` |
| Synthetic model prompts | the script's own prompts (`cal.com` target) | synthetic | none |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec "Persisted Data / State Transition Decision"; implementation handoff "Persisted Data Transition Check": no stored shape changes).
- Evidence planned: none needed beyond reading what a run records. API-10 reads the application event stream and the run history for the mismatch answer (a longer text) to show it is recorded and readable; `NTS-E2E-005` reads the history projection of registered tools.
- Implementation handoff `Legacy / Compatibility Removal Check`: `None` introduced, `No` legacy retained. Observed in the diff: no version-specific branch, dual read/write or retained old path (the name-only registry lookups are gone; the registry is used only as the fallback for an instance that carries no definition, which the design states as the rule for a directly constructed registered tool). No mismatch.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/agent/tool-search/agent-tool-search.test.ts` (rewritten; AC-001/002/004/006 and mismatch-help blocks) | request tool set, search, per-run tools, shadowing, byte identity to registry formatting, help guard | AC-001, AC-002, AC-004, AC-006, QR-002 | Still Valid | read; the instance-map signatures match the design's interface table; mutation checks `IMP-12/13` | rerun (API-01) |
| `autobyteus-ts/tests/unit/agent/loop/tool-phase-arguments-mismatch.test.ts` (new) | both catch sites, listed/direct/other failures, QR-002 | AC-003, DEC-003 | Still Valid | read: asserts exact text, includes the "no line" negatives | rerun (API-01) |
| `autobyteus-ts/tests/unit/tools/base-tool.test.ts` | `BaseTool` throws `ToolArgumentsError`, text unchanged | AC-003, AC-006 | Still Valid | read: `String(error)` equals today's text | rerun (API-01) |
| `autobyteus-ts/tests/integration/tools/file/write-file.test.ts`, `read-file.test.ts` | text "Invalid arguments for tool '…'" | AC-006 | Still Valid (the text is preserved; the class changed) | grep of all old texts (API-03) | runs in the whole library suite (reused IMP-03) |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | adapter preparation (unchanged), own definition, found by a real `AgentToolSearch`, mapping, through the real `ToolPhase` | AC-001, AC-003, AC-004, AC-007 | Still Valid; one assertion moved from `code` to `cause.code` (the adapter now throws `ToolArgumentsError`, the gateway's code lives on its `cause`) — that change follows the design's mapping | read; the shared gateway test still asserts `code` directly | rerun (API-02) |
| `autobyteus-server-ts/tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts`, `…-worker-invoker.test.ts` | the shared gateway's error contract, unchanged | AC-007 | Still Valid, unchanged | not in the diff | rerun (API-02) |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.test.ts`, `…/autobyteus-agent-run-backend-factory.test.ts` | tool resolution, "not found in registry. Skipping." of the resolver (a different message from `ToolSchemaProvider`'s) | AC-007 | Still Valid | grep (API-03) | rerun (API-02) |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-tool-search.e2e.test.ts` (`NTS-E2E-001..005`) | a real studio server, scripted Anthropic replies: request tools = base tools + `search_tools` + `call_tool`, byte-identical across restore and definition edits, history names real tools | AC-006, QR-001, REQ-005 | Still Valid, unchanged | read; ran green on the implementation commit (`IMP-18`) | rerun (API-07) and again inside the whole E2E suite (API-08) |
| `autobyteus-server-ts/tests/integration/application-backend/*agent-tool*`, `agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts` | application tools for Codex / Claude through MCP | AC-007 | Still Valid, unchanged | not in the diff | the whole `test:integration` (API-06) |
| `autobyteus-server-ts/tests/e2e/shutdown/busy-run-stop-now.e2e.test.ts` (gated `RUN_BUSY_STOP_NOW_E2E`) with its application fixture | a real standalone application host, scripted OpenAI-compatible LM Studio host, native runtime, no application tools | pattern for API-10 | Out Of Scope (different behavior) | read | pattern reused |
| `autobyteus-server-ts/tests/e2e/projects/get-project-task-worker-scope.e2e.test.ts` (gated: built server, scripted AGY, emulated LM Studio) | project-task tools reach the worker | the handoff lists it as skipped | Out Of Scope for the changed behavior (the diff touches no project-task tool; domain parsers refuse before `BaseTool`'s check, left as they are by the design); runs when its gate is set | read headers | run once with its gate if cheap (API-09) |

Tests this ticket's change made untrue: none beyond the one assertion the implementation already rewrote. The scan for the removed or renamed behavior (the old text `Application tool arguments do not satisfy…` as a native answer, the old signatures `search(query, names)` / `requestToolSchemas(names, provider)`, `Invalid arguments for tool` as `Error`) covers `autobyteus-ts`, `autobyteus-server-ts` (unit, integration, e2e, gated files), `test-support`, `autobyteus-web` and `applications` (API-03).

## Planned Cases

Narrowest first. IDs are reused in the report's Cases table.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001–AC-004, AC-006, QR-002 | library units: tool search, loop phases, `BaseTool`, context | Existing Test (rerun) | `pnpm -C autobyteus-ts exec vitest run tests/unit/agent/tool-search tests/unit/agent/loop tests/unit/tools/base-tool.test.ts tests/unit/agent/context` | independent rerun at the head; seconds |
| API-02 | AC-001, AC-003, AC-007 | server native adapter, gateway, runtime backends, application platform, agent tools, architecture guards | Existing Test (rerun) | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution tests/unit/application-agent-tools tests/unit/application-platform tests/unit/agent-tools tests/architecture --no-watch` | `IMP-05` had one 5 s timeout under load; rerun alone |
| API-03 | AC-006, scan for stale tests | all test layers | Temporary Probe (static) | `grep` of old texts and old signatures, listed above | tests made untrue by this change are this ticket's work |
| API-04 | AC-006 | whole library suite | Reused | `IMP-03`, `IMP-04`, `IMP-06`, `IMP-07` | production unchanged since `2a07accdb8` and tests since `59190665fe` (the later diff is empty); the evidence names each failure; read the three "pass alone" failures' text to judge their cause (Rule 9) — a rerun if their cause is not clear from it |
| API-05 | AC-006, AC-007 | whole server unit suite | Existing Test | `env -i PATH HOME TMPDIR … pnpm -C autobyteus-server-ts test:unit` | TESTING.md "once per ticket" for server and `autobyteus-ts` source; not run by implementation |
| API-06 | AC-007 | whole server integration suite | Existing Test | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `test:integration` | same |
| API-07 | AC-006, QR-001 | real studio server, scripted Anthropic, request bytes, restore, history | Existing Test (rerun) | `env -i … vitest run tests/e2e/runtime/autobyteus-native-tool-search.e2e.test.ts --no-watch` | narrow real-node proof of the preserved request bytes |
| API-08 | AC-006, AC-007 | whole server E2E suite | Existing Test | `env -i PATH HOME TMPDIR pnpm test:e2e` (one file at a time as the guideline's suite runs them) | TESTING.md: API/E2E runs it once per ticket for server source |
| API-09 | AC-007 | gated `get-project-task-worker-scope.e2e` | Existing Test (gated) | its gate and command from its header | skipped by implementation; cheap; part of "tools a run gets" family |
| API-10 | AC-001, AC-003, AC-006, SCN-A1, SCN-A2, SCN-A4 | a real standalone application host: two fixture applications declaring tools with `agentTools`, native runtime, scripted OpenAI-compatible LM Studio model, real gateway and worker | Durable (new) | new `tests/e2e/applications/native-application-tool-search.e2e.test.ts` + a fixture, gated and run from a built server like `busy-run-stop-now` | the repository has no E2E through a real application host for application tools on the native runtime; the unit test drives the real composer and gateway but not the host, the orchestration, the model request path or two applications |
| API-11 | AC-005, AC-001, AC-003, SCN-A3 | real model `qwen/qwen3.6-35b-a3b`, Lead Radar release, native runtime, proxy | Journey | `AUTOBYTEUS_WORKTREE=… node live-run.mjs <release> <proxy host> qwen/qwen3.6-35b-a3b cal.com 600`, proxy log kept | critical AC |
| API-12 | AC-005 | real model `google/gemma-4-26b-a4b` | Journey | same with gemma | critical AC; one local model at a time |
| API-13 | secrets / licensing | repository gates | Existing Test | `scripts/check_secrets.sh origin/personal..HEAD`; `scripts/check_licensing.py`; scan of my evidence | evidence files and documents were added |
| API-14 | typechecks | server and web | Reused (`IMP-10`, `IMP-11`, `IMP-17`); rerun the server typecheck after API-10 adds a server test file | `pnpm -C autobyteus-server-ts typecheck` once, with no built-server run active | every change after `628fbd2e53` is in `autobyteus-ts` tests, outside both typechecks |
| API-15 | AC-006, QR-001 | request bytes base vs head | Reused (`IMP-15`) | `IMP-15` | production unchanged since; the real-set comparison against the base stands; API-07/API-11 add the real-node view |
| API-16 | cheap gates | web guards named by TESTING.md for any ticket | Existing Test | `pnpm -C autobyteus-web run guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | added during execution: TESTING.md's "anything" row names them for every ticket and the implementation did not run them |

- Test progress log needed (more than one case, long cases): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10 | `autobyteus-server-ts/tests/e2e/applications/native-application-tool-search.e2e.test.ts` (and its fixture next to the busy-stop fixtures' style) | the one product path nothing in the repository covers end to end: an application's declared tool reaching a native-runtime model through `search_tools` / `call_tool` on a real host, and recovering from a wrong call; with two applications declaring the same tool name |

Added during execution (the plan above stands; these follow from what the runs showed):

- `API-10-NEG`: five one-line mutations of the built output (`probes/api-mutation-checks.sh`) to show the new E2E fails when each guarded behavior is removed; added because a new durable test is only as good as the failure it can show.
- `API-05-BASE`: the five unit-suite failing files run alone on HEAD and on a detached base worktree at `1034a79d13` (TESTING.md Rule 9: a failure the change did not cause is checked on the base).
- `API-12` attempt 1 ended with no reply from the model host; attempt 1 and a replay of its recorded request are kept, attempt 2 is the result.
- `API-02` is a subset of `API-05` (same folders, same commit, one run): it is reported from API-05's per-file lines instead of a second run.

## Durable Coverage To Update

None planned. If API-01/API-02 show an assertion that pins old behavior, it is updated here before the case passes.

## Durable Coverage To Remove

None planned (no stale test found in the scan).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: (1) build done; (2) extract the Lead Radar release into a fresh folder, record its `sha256`; (3) start the logging proxy in front of `$LMSTUDIO_HOSTS` on a free loopback port with the log file in `/root/.autobyteus-e2e/a54/`; (4) run `live-run.mjs` (from a copy kept in `probes/`, unchanged except a log hook if needed) with `LMSTUDIO_HOSTS` = the proxy, model, target `cal.com`, 600 s; (5) the same for the second model after the first has ended; (6) stop the proxy.
- Environment choices that materially affect the run: `LIVE_RUN_SERVER_LOG` set so the node's console is kept; clean environment (`env -i` with PATH, HOME, TMPDIR and the script's own variables); `AUTOBYTEUS_WORKTREE` = this worktree; the Codex login link the script makes is harmless (a throwaway `CODEX_HOME` with a symlink to `~/.codex/auth.json`; the run uses the native runtime and never contacts Codex).
- Health / readiness checks: `server up`, `import {...applicationCount: 1}`, `catalog models` lists the two models, `put slot 200`, `configuration state` ready.
- Seed data / fixtures: the Lead Radar release; the script's own `startSearch` command with target `cal.com`.
- Requirement-linked journeys: SCN-001/SCN-002 through the Lead Radar backend commands (the user's start path).
- Evidence to capture: the proxy's per-request log (tools of each request, every message, the first request's system prompt and tool definitions), the script's output, the node's console, and a derived excerpt that quotes: the `search_tools` call and its result with the application tool's `parameters`; each `call_tool` call and its result; the first schema line after a mismatch; the later accepted call; the final search state.
- Owned processes and temporary state to clean up: the node (the script stops it), the proxy (killed by pid), extracted release folder, temp roots.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A Nebius model's own tool use | No key may be used (requirements DEC-004; the request path is the same OpenAI-compatible one as LM Studio, ASM-001) | A Nebius model might behave differently from qwen/gemma; the platform's request and answer text do not depend on the provider | No (needs a key the user assigns; autobyteus-36's DEC-018) | none here |
| Live Codex / Claude Agent SDK / Antigravity application run | The diff reaches none of their files (AF-06); their gateway and backend suites are the evidence; a live run would spend quota and needs signed-in CLIs | Unchanged text of the gateway message on those runtimes | No | none |
| MCP reconfiguration (R-02) | Accepted in the design (instance-first) | The search describes the instance the agent keeps | No | none |
| System-prompt guidance for `search_tools` (FU-001) | Out of scope | A model may still call before searching; REQ-003 recovers it | No | FU-001 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at the start of the round | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one E2E added: API-10)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: the live runs (API-11/12) run first among the heavy cases because they carry the one critical criterion AC-005 and the largest uncertainty (a model's behavior); the whole suites follow one at a time.
