# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/requirements-doc.md` (SR-002, Approved)
- Investigation Notes: `.../investigation-notes.md`
- Solution Revision Record: `.../solution-revision-record.md` (SR-001, SR-002)
- Design Spec (required on every route): `.../design-spec.md` (SR-002, Ready)
- Supplemental Task Artifacts: `.../probes/prb-001-json-text-array.test.ts` (PRB-001); `.../handoff-implementation-sr-001.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `.../implementation-handoff.md` (IR-001)
- Implementation Revision Record: `.../implementation-revision-record.md`
- Code Review Report: `N/A — not applicable` (direct route, `Small` / `Low`)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `.../api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 2; round 1 was `API-REV-001`)
- Current Investigation Round: 2
- Trigger: round 1 — implementation handoff IR-001 (direct route), commit `2c0bf5b821` (code `99b5d5457e`); round 2 — implementation handoff IR-003 (SR-004), HEAD `120e583136` (code `7919927519`, `afc4f61649`)
- Prior Investigation Reviewed: round 1 (this file before the Round 2 section, committed in `a8fdb54033`)
- Latest Authoritative Investigation: this file

(`.../` is `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/`.)

## Current Requirement And Design Basis

On the native runtime `BaseTool` is the one owner of argument coercion and validation for every tool that goes through it. The approved change:

- REQ-001 / AC-001, AC-002, AC-005: a string for an array (or object) parameter whose trimmed text is JSON of that type is replaced by the parsed value, then coerced like a value that arrived parsed (nested object properties, array items). Any other string stays as it is and is refused as before.
- REQ-002 / AC-003: validation unchanged; every refusal reaches the model as one plain message (`<tool> was not run: its arguments do not fit.`, one line per problem with what it must be, a JSON example for list/object, what was sent, "Send the list itself, not text", `Call <tool> again with corrected arguments.`), without the `Error preparing tool … Error:` prefix; a `call_tool` call still gets the schema appended; the log and the diagnostic event keep the full text.
- REQ-003 / AC-004: nothing else changes (string parameters keep JSON-looking text, integer/float/boolean coercion, real arrays and objects).
- REQ-004 / AC-006: `send_message_to`'s `reference_files` example is a JSON list.
- Implementation facts that shape the plan (from the handoff and my reading of commit `99b5d5457e`): five source files; `BaseTool` collects problems and `tool-argument-feedback.ts` words them; `ToolPhase.prepareToolExecution` answers a `ToolArgumentsError` with its message alone. Application tools (`ApplicationAgentTool`) override `prepareExecution`, skip `BaseTool` coercion and keep their own refusal in `_execute` (wording and acceptance unchanged by design: scope is "every tool whose arguments go through `BaseTool`"). `ConfiguredMcpRegistryToolAdapter` and `McpGatewayToolExecutor` call `BaseTool.execute` directly, so configured MCP tools reached from the other runtimes' Agent Tools MCP surface get the same acceptance and the new text (a boundary the design's FU-001 text does not mention; it only concerns configured MCP tools, whose tools are `GenericMcpTool`).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002, UC-003, UC-004.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - RS-1 (UC-002, UC-003): any real registered tool, whatever its schema, refuses a wrong value with the plain message, and a model that writes an array/object argument as text for any real tool's list/object parameter gets it accepted. Trigger: a model's tool call; entered by calling every registered tool's `prepareExecution` with the argument shapes a model writes.
  - RS-2 (UC-001, UC-002): a configured MCP server's tool (`GenericMcpTool`, JSON-Schema-derived parameters, array items as JSON Schema) on the native runtime: the real MCP server receives the parsed array/object; a refusal is worded from the JSON Schema. Trigger: a model's call of a tool the user configured an MCP server for.
  - RS-3 (UC-002): what the user's own surfaces read after a refused call: the stream event `TOOL_EXECUTION_FAILED` that the tool card shows, and the run's persisted trace that history reads. Trigger: a model's refused tool call on a built node.
  - RS-4 (UC-003): a model that writes `reference_files` as a real JSON array (what almost every call does) still delivers its file on the built node.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): tools that run their own parser before `BaseTool` (found by the API-06 sweep: the project-task, computer and memory tools, plus the application tools) keep their own refusal wording and do not accept JSON text for their list/object parameters (FU-007); configured MCP tools reached through the other runtimes' MCP surface now accept JSON text and word refusals the same way; an MCP tool whose array-of-objects item properties have no description crashes in the schema builder, on the base as well (FU-008).
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): a comma-separated or single path string for an array parameter; array items written as JSON text; the Agent Tools MCP surface of the other runtimes for native server tools (FU-001).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | req UC-001; AC-001, AC-002; PRB-001 | Prove accepted as parsed: unit (reused), real-tool sweep (API-06), real MCP server (API-07), built server (API-09 AJT-E2E-001/002) |
| UC-002 | Changed (message) | req UC-002; AC-003; REQ-002 | Prove exact message per refusal kind (reused unit), for every real tool schema (API-06), as the model reads it (API-09 AJT-E2E-003), as the stream/history read it (API-08) |
| UC-003 | Passing through | req UC-003; AC-004; REQ-003 | Prove unchanged: unit (reused), whole suites (reused), a real array on the built node (API-08 AJT-E2E-004), whole E2E suite (API-09), application tools preserved (reused IMP-10) |
| UC-004 | Changed | req UC-004; AC-005, AC-006 | Prove on the built server locally and to a peer node (API-09 AJT-E2E-001/002); the schema example (reused unit) |
| Boundary: configured MCP tools (`GenericMcpTool`) | Changed (in scope by the guardrail: "every tool whose arguments go through `BaseTool`") | design Change Scope | API-07 |
| Boundary: Agent Tools MCP surface (other runtimes) | Passing through for native server tools (FU-001); reached for configured MCP tools | `configured-mcp-registry-tool-adapter.ts:44` | Existing unit coverage of the adapter (whole server unit suite, reused); recorded in Ambiguities |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? (`Yes`/`No`) | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `BaseTool` coercion and validation; `tool-argument-feedback.ts`; `ParameterSchema` helpers; `ToolPhase` answer | unit tests (183 + 35), whole suites | Real tool schemas the unit tests do not enumerate (a wording failure would turn a refusal into another error for that tool); real MCP-derived schemas | Probes API-06, API-07 |
| API / transport / contract | Yes (text of a tool result; the `reference_files` description) | the tool result error text the model reads; the stream's `TOOL_EXECUTION_FAILED.error` | built-server e2e (AJT-E2E-003) reads what the model read | The text on the user's stream event and the persisted trace | API-08 |
| Frontend component / state | No | none (no web source changed; the web shows the event's `error` text as it is; no code reads the old text, searched) | web typecheck + guards (reused) | The tool card's look for a refused call | Not required: no web code changed; the event payload is proven at the stream (API-08) |
| Browser integration / user journey | No | — | — | — | None |
| Authentication / session / permissions | No | — | — | — | None |
| Desktop renderer / web-equivalent UI | No | — | — | — | None |
| Desktop shell / Electron-specific integration | No | — | — | — | None |
| Process / lifecycle | No | the built server runs the changed library in a child process | built-server e2e | — | API-09 |
| Persisted-data transition | No (`Not Affected`; the text of a persisted tool error changes for new refusals only) | — | — | The persisted trace holds the new text | API-08 |
| Worker / queue / distributed coordination | Yes (a peer node receives the delivered files) | `send_message_to` delivery to a peer after the argument is accepted | AJT-E2E-002 (two paired built nodes) | — | API-09 |
| External integration | Yes (configured MCP servers; the model provider is scripted) | `GenericMcpTool` receives the parsed array/object | unit (`tool.test.ts`, mocked client) | A real MCP server's receipt | API-07 |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text`, branch `codex/tool-array-argument-json-text`, HEAD `2c0bf5b821` (code `99b5d5457e`; every file changed since is under `tickets/`), base `origin/personal` `0d5ff8db68`
- Project type and runtime stack: pnpm monorepo, TypeScript, Node v22.23.5 (Linux container, uid 0), vitest
- Project testing guideline path(s), or `None found`: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/TESTING.md` (root; no closer `TESTING*.md` between the root and `autobyteus-ts` / `autobyteus-server-ts`). `Created`: no (exists)
- Conflicting, missing, or unclear project instructions: none blocking. Environment facts: no `pnpm` on `PATH` (a `corepack pnpm` shim, as TESTING.md's GraphQL row describes); the machine runs as uid 0 in a container, so tests that rely on file modes or on container detection fail on the base too (FU-002..FU-006, recorded by implementation).
- Changed build-input paths (the guideline's list compared with `git diff --name-only <base>...HEAD`): `None` (no `package.json`, lockfile, tsconfig, script, workflow, Prisma, generated or contract path; no new import of another workspace package). No fresh-start build case.
- Required environment variables or secrets available: `N/A` (the model is scripted; no provider key; the E2E runs under `env -i` with a temporary `HOME`).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` — "Whole suites run once per ticket": `autobyteus-ts` source → the whole server E2E suite `pnpm test:e2e` under `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR"` (API/E2E) | which suites I run | whole server E2E suite is mine; unit/integration/typecheck are implementation's, reused by impact |
| `TESTING.md` — "A behavior removed or replaced: … a refusal, … a message": find every test asserting the old behavior in every layer (gated files included) by what it asserts | stale-test search | static search case API-10 |
| `TESTING.md` — "Both typechecks, whatever the change touches", "Cheap gates" | cheap gates | reused (IMP-05, IMP-06): no file the typechecks read changed since `99b5d5457e` |
| `TESTING.md` — "Clean environment elsewhere", "Machine load", "Serialize builds" | how E2E runs | `env -i` with a temp `HOME`; one heavy run at a time; load was 2.5 on 10 cores at start |
| `TESTING.md` — Rule 9 (find the cause of every failure; a base run only when the cause is not found) and `reusing-test-results.md` | failure handling | each failing E2E test gets its cause read; urgent follow-up when it also fails on the base |
| `autobyteus-server-ts/package.json` | scripts | `test` = `vitest`; root `pnpm test:e2e` = `pnpm --filter autobyteus-server-ts test --run tests/e2e`; `build` = clean + tsc + smoke |
| `autobyteus-ts/tests/integration/tools/mcp/mcp-test-server-launcher.ts`, `tests/fixtures/mcp-stdio-fixture-server.mjs` | tiny real MCP server | Node implementation always available; its tools take scalars only, so API-07 uses its own small server |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build (`dist/`) | worktree | `pnpm -C autobyteus-server-ts build` (done this round, `/tmp/api88/build.log`: 0 TS errors, bootstrap smoke passed) | current `dist` of `autobyteus-ts` and the server | build log ends with "Sanitized built-module/bootstrap smoke passed" | n/a |
| Whole server E2E suite | worktree | `env -i PATH="/tmp/api88-bin:$PATH" HOME=<temp> TMPDIR=/tmp pnpm test:e2e` (background, log to `/tmp/api88/e2e.log`) | each file starts its own nodes/ports/data roots | per-file | tests clean their own roots; I remove my temp `HOME` |
| Scripted model + two built nodes | built by the durable e2e file | within the vitest file | `LMSTUDIO_HOSTS=<test endpoint>` | `/rest/health` | file's `afterAll` |
| Real MCP server (API-07) | `autobyteus-ts` | probe spawns its own small Node MCP server over stdio (`@modelcontextprotocol/server`, already a dev dependency) | child process of the probe | MCP `listTools` | probe closes the server |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Test nodes, data roots, ports, credentials | the e2e helpers (`builtServerLaunchEnvironment`, `pairNodes`) | test-owned roots under `os.tmpdir()`; no user data; credentials never printed | the file removes its root |
| Scripted model | the file's own fake LM Studio endpoint | no provider call, no credit | closed in `afterAll` |
| Probe temp files (API-06, API-07) | `os.tmpdir()` temp dirs | no user data | removed by the probe; probe sources kept under `tickets/.../probes/` |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (requirements "Data Continuity: Not affected"; design Data Contract N/A).
- Design-spec and implementation-handoff references: `design-spec.md` Data Contract; `implementation-handoff.md` Persisted Data Transition Check (`Not Affected`).
- Representative existing-data setup and required behavior: none required; a new refusal's text is what the run's trace stores from now on (observed, not migrated) in API-08.
- Evidence planned: API-08 reads the node's raw trace for the refused call.
- Migration-specific completion/recovery scenarios: `N/A`.
- Upstream ambiguity or reroute required: `No`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/tools/base-tool.test.ts` | JSON text accepted for array/object (recorded text, whitespace, `[]`, object, nested property, array items), exact refusals, preserved coercions | AC-001, AC-002, AC-003, AC-004 | Still Valid | read; IMP-02 | Reuse (API-02) |
| `autobyteus-ts/tests/unit/tools/tool-argument-feedback.test.ts` (new) | wording per type, example, preview cut, sent-as-text hint, enum, missing | AC-003, REQ-002 | Still Valid | read; IMP-02 | Reuse |
| `autobyteus-ts/tests/unit/agent/loop/tool-phase-arguments-mismatch.test.ts` | `ToolPhase` answers the message alone (seven refusal kinds, missing, several problems), tool not run, log and diagnostic event keep the prefix, `call_tool` schema line | AC-003 | Still Valid | read; IMP-02 | Reuse |
| `autobyteus-ts/tests/unit/agent/tool-search/agent-tool-search.test.ts`, `tests/integration/tools/file/{read,write}-file.test.ts`, `tests/integration/agent/runtime/agent-runtime.test.ts` | old refusal text rewritten to the new wording | REQ-002 | Still Valid (rewritten) | diff read; IMP-02/IMP-03 | Reuse |
| `autobyteus-server-ts/tests/unit/agent-tools/team-communication/send-message-to.test.ts` | `reference_files` example is a JSON list, and parses | AC-006 | Still Valid | read; IMP-02 | Reuse |
| `autobyteus-server-ts/tests/unit/agent-tools/published-artifacts/publish-artifacts-tool.test.ts` | refusal text rewritten | REQ-002 | Still Valid (rewritten) | diff read; IMP-07 | Reuse |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` (new) | AJT-E2E-001/002 (local and peer delivery, both call forms), 003 (the model reads the refusal, both forms, nothing delivered) | AC-005, AC-003, UC-004 | Still Valid; Needs Update (two assertions of the user-visible surface missing: stream event, persisted trace; no real-array case on the built node) | read; IMP-09 | Update in API-08 |
| `autobyteus-server-ts/tests/e2e/applications/native-application-tool-search.e2e.test.ts` | NAT-1..4: listed tool refusal gets the tool's own text alone; application tool refusals and `call_tool` schema line; gated `RUN_NATIVE_APP_TOOL_SEARCH_E2E=1` | UC-002, UC-003 | Still Valid (assertion (e) rewritten) | read; IMP-10 | Reuse (API-05) |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts` | application tool's own `Invalid arguments for tool 'x': …` text through `_execute` (not `BaseTool`) | UC-003 (preserved) | Still Valid (its code unchanged) | read; IMP-07 | Reuse |
| `autobyteus-ts/tests/integration/utils/parameter-schema.test.ts` | `validateConfig` keeps `Required parameter 'path' is missing` | UC-003 | Still Valid (`validateConfig` unchanged in output) | read; IMP-03 | Reuse |
| `autobyteus-ts/tests/unit/tools/mcp/tool.test.ts`, `tests/integration/tools/mcp/*` | `GenericMcpTool` and the registrar against a mocked client / real scalar-only MCP servers | UC-001 (configured MCP tools) | Still Valid; no case sends an array/object to a real server | read | Probe API-07; durable decision below |
| Every other test in the repository that asserts a refusal text (`Expected type compatible with`, `Required parameter '`, `Invalid arguments for tool`, `Error preparing tool`, `Invalid value for parameter`) | the old wording | REQ-002 | search result: none remain stale (the hits are the application tool's own text, `validateConfig`, and the new tests) | API-10 | Report in API-10 |

Decision rules are those of the template.

## Planned Cases

Narrowest first. All on commit `2c0bf5b821` (code `99b5d5457e`).

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001; REQ-001 | `BaseTool` coercion | Reused | IMP-01 | Ran on `99b5d5457e`; `git diff --name-only 99b5d5457e HEAD` holds only `tickets/` files; its log has header, command, commit and the red-on-base and green-on-fix lines |
| API-02 | UC-001..UC-003; AC-001..AC-004, AC-006 | unit: `BaseTool`, wording, `ToolPhase`, `send_message_to` schema | Reused | IMP-02 | Same reason; header and `Tests  183 passed (183)` / `Tests  35 passed (35)` visible |
| API-03 | all (cheap gates) | server typecheck, web typecheck, three web guards | Reused | IMP-05, IMP-06 | Same reason; both read the changed files, none changed since; counts equal baseline |
| API-04 | UC-003; REQ-003 | whole `autobyteus-ts` suite, server unit suite, server integration suite | Reused | IMP-03, IMP-07, IMP-08 | Same reason; the failures are FU-002..FU-006 with causes and base runs; none in a file this change touches |
| API-05 | UC-002, UC-003 | native runtime, application tools through a real application host (gated) | Reused | IMP-10 | Same reason; `Tests  4 passed (4)` |
| API-06 | UC-001, UC-002, UC-003; REQ-001..REQ-003; RS-1 | every real registered tool (autobyteus-ts built-ins and the server's native tools): `prepareExecution` with the shapes a model writes | Temporary Probe | a vitest probe in `autobyteus-server-ts` that registers the server's native tools in the default registry, then for each definition and parameter: array/object parameter given its valid JSON text → accepted; each of eight wrong values → `ToolArgumentsError` whose text starts/ends as specified and holds no `undefined`/`[object`/`NaN`; records the longest message | the unit tests cover the shapes; the sweep proves the real schemas (a throw in the wording would turn a refusal into another error); durable sweep not added: shapes are covered by unit tests and a sweep over the registry would couple the library test to the server's tool list |
| API-07 | UC-001, UC-002; RS-2 | `GenericMcpTool` against a real MCP server over stdio | Temporary Probe | a vitest probe in `autobyteus-ts` that starts a small real MCP server with `files: array<string>`, `items: array<object>`, `settings: object` tools, registers it with `McpToolRegistrar`, executes through the registry with JSON text and with wrong values, and reads what the server received | proves the receiver gets the parsed value and the refusal is worded from a real JSON Schema; durable decision after the run |
| API-08 | UC-002, UC-003; AC-003; RS-3, RS-4 | built server: the stream `TOOL_EXECUTION_FAILED` event, the persisted trace, a real-array call | Durable (update of the AJT e2e file) | add to `send-message-json-text-reference-files-built-server.e2e.test.ts`: in AJT-E2E-003 the sender's stream carries `TOOL_EXECUTION_FAILED` whose `error` is the plain message (no prefix) and the node's trace for the call holds it; new AJT-E2E-004: `reference_files` as a real array delivers its file locally; run the file alone first | the stream event and the trace are what the user's tool card and history read; the real array is the UC-003 behavior on the same boundary |
| API-09 | all; AC-005, AC-003, AC-004; UC-001..UC-004 | whole server E2E suite on the built server | Existing Test | `env -i PATH="/tmp/api88-bin:$PATH" HOME=<resolved temp> TMPDIR=/tmp pnpm test:e2e` (background, log `/tmp/api88/e2e.log`); includes AJT-E2E-001..004; failures: cause read; base run when the cause is not found | TESTING.md requires it for an `autobyteus-ts` source change; each suite reaches its node its own way |
| API-10 | UC-002, UC-003; REQ-002 | static: every layer's tests (gated included) and non-test consumers | Temporary Probe | `rg`/`grep` of the repository (tickets, `dist`, `node_modules` excluded) for each old text and for readers of the tool-result error text (`ToolArgumentsError`, `TOOL_PREPARE_EXCEPTION`, `ToolExecution.Prepare`, `Error preparing tool`) and for string-for-array fixtures | the stale-assertion rule of TESTING.md; a search, so no durable form |
| API-11 | AC-006; UC-004 | the built artifact's `send_message_to` description | Temporary Probe | `node` import of `autobyteus-server-ts/dist/agent-communication/services/send-message-to-tool-contract.js`; print and parse the `reference_files` example | the unit test reads source; the built `dist` is what a node runs; a one-line read, no durable form |
| API-12 | all (cheap gate) | server typecheck after API-08 changed a test file the typecheck reads | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | IMP-05 ran before my e2e-file change; the typecheck compiles test files, so it reruns; the web typecheck does not read that file (searched), so IMP-06 stands |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-08 | `autobyteus-server-ts/tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` (new case AJT-E2E-004 in the same file) | UC-003 on the built node: a real array still delivers its file (the unchanged path the fix sits beside) |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-08 | same file, AJT-E2E-003 | assert the sender's stream `TOOL_EXECUTION_FAILED` frame's `error` and the node trace hold the plain message and no `Error preparing tool` | proves the user-visible surfaces of REQ-002; the diagnostic event/log keep the prefix (unit-proven) |

API-07 stays a temporary probe (decision after the run): the logic it exercises is covered by unit tests (JSON-Schema items in `base-tool.test.ts` and `tool-argument-feedback.test.ts`); a durable case against a real MCP server needs a new tool in both twin fixture servers (Python via `uv` and Node), disproportionate to a `Small` / `Low` change. Its sources are kept in `probes/api-e2e/`.

## Durable Coverage To Remove

None. No existing test asserts behavior this change removed that is still unrewritten (API-10).

## Desktop Application Validation Plan (When Applicable)

`N/A — not applicable`: no desktop, web or shell source changed (web typecheck and guards only).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: build current (`pnpm -C autobyteus-server-ts build`), then API-06/07/08 narrow runs, then API-09 whole E2E (one heavy run at a time).
- Environment choices that materially affect the run: `env -i` with `PATH` (shim first), resolved temp `HOME`, `TMPDIR=/tmp`; uid 0 container (root-mode and container-detection tests fail on the base: FU-002..FU-006).
- Health / readiness checks: `/rest/health` (the e2e helpers), build smoke.
- Seed data / fixtures: created through each file's helpers and public GraphQL; scripted LM Studio endpoint.
- Test identities, authentication, permissions, or session state: node launch owner credential from the helpers; never printed.
- Requirement-linked journeys or scenarios: AJT-E2E-001..004 (AC-005, AC-003, UC-003).
- DOM, screenshot, log, API, process, or other evidence to capture: vitest logs with a header; the receipt JSON from the AJT file (`SEND_MESSAGE_JSON_TEXT_E2E_EVIDENCE_DIR`); sweep and MCP probe outputs.
- Owned processes and temporary state to clean up: probe temp dirs, my temp `HOME`, the background E2E process; the files' own nodes.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? (`Yes`/`No`) | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real model writing a stringified list | the model is scripted with the recorded shape; the provider-side tool-call parsing was investigated upstream as correct; a live run costs credit and the change does not alter a provider path | low: the failure was in `BaseTool`, reproduced by PRB-001 and by the built-server check | No | none |
| Tool card look for a refused call | no web source changed; the event's `error` is shown as it is | low; the event payload is proven at the stream (API-08) | No | none |
| Team and Org member run's refusal | members use the same `Agent` runtime, `ToolPhase` and `BaseTool`; no member-specific code in the path | low | No | none (recorded; not a gap by reading) |
| The Agent Tools MCP surface for native server tools (Claude Agent SDK, Codex, Antigravity, DeepSeek harness) | outside the approved scope (FU-001) | recorded upstream | No | FU-001 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Tools that run their own parser before `BaseTool` (API-06 sweep: 12 of 33 registered tools: 8 project-task, 3 computer, 1 memory; 9 list/object parameters) and the application tools. Application tools (`ApplicationAgentTool`) are `BaseTool` subclasses that override `prepareExecution` and skip its coercion; their refusal (`Error executing tool … Error: Invalid arguments for tool 'x': <AJV problems>`) is not the plain message and JSON text for their array parameters is still refused. Not in the approved scope ("every tool whose arguments go through `BaseTool`"; the implementer lists it as preserved) but REQ-002's words are "any native tool" | `Requirement Gap` (scope clarification, not a failure of an approved criterion); recorded as FU-007 (not urgent) | `application-agent-tool.ts:62-79,92-99`; `native-application-tool-search.e2e.test.ts:242,256` | Solution Designer: decide whether application tools join this behavior (a follow-up Task) or stay out |
| `BaseTool.buildSchemaFromJsonSchema` throws for an MCP tool whose array-of-objects item properties carry no description, for a real array and now for JSON text; the base source does the same for a real array | `Local Fix` outside the ticket (pre-existing; FU-008) | API-07 control on the fix and on the base source | Solution Designer (follow-up) |
| The implementation handoff and FU-001 describe the Agent Tools MCP surface as untouched; configured MCP tools served there reach `BaseTool.execute` and so accept JSON text and word refusals the new way | `Design Impact` (informational; behavior is consistent with REQ-001/002) | `configured-mcp-registry-tool-adapter.ts:44`, `mcp-gateway-tool-executor.ts:38` | Solution Designer: note in the docs/handoff; no change required |
| The model still reads `Error: ` before the refusal (the prompt renderers add it to every failed tool result) | `Requirement Gap` only if REQ-002's "no internal prefixes" covers it; the handoff left it | `native-tool-payload-format.ts:26`, `openai-chat-renderer.ts:189` | Solution Designer (judgement requested by implementation; my reading: `Error: ` is the shared plain label of any failed result, not an internal prefix; I do not fail on it) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (updated: one e2e file; possibly one integration case after API-07)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the two scope observations above are reported to the Solution Designer with the result; neither blocks validation of the approved criteria.

## Round 2 (IR-003 / SR-004): plan

Basis: SR-004 (requirements-doc and design-spec at SR-004; DEC-004). SR-003's change was withdrawn (it broke 8 project-task parity tests, IR-002). The code now has one owner of the JSON-text rule, `autobyteus-ts/src/tools/tool-argument-json-text.ts` (`jsonTextOfType`, `valueOrJsonText`), called by `BaseTool` (behavior unchanged) and applied first by the three parsers that run before `BaseTool` and are shared with the Agent Tools MCP adapters: `parseProjectTaskToolInput` (every list/object parameter), the computer contract (`sharedFolders`, `autobyteus`, `argv`) and `normalizeExplicitAgentCommunicationReferenceFiles` (`reference_files`). Text that is not JSON of the declared type reaches the existing checks unchanged. Application tools untouched (FU-012). `search_memory`: no list/object parameter, no change.

Files changed since the round 1 code (`git diff --name-only 99b5d5457e HEAD -- autobyteus-ts autobyteus-server-ts`): `base-tool.ts`, `tool-argument-json-text.ts` (new) and its test; `agent-communication-reference-files.ts`, `computer-tool-contract.ts`, `project-task-tool-contract.ts`; unit tests `computer-tool-contract.test.ts`, `project-task-tools.test.ts`, `send-message-to.test.ts`; `project-task-boundaries.e2e.test.ts` (E-006 rewritten) and the AJT e2e file (mine, already committed).

Use cases and status for this round: UC-001 / UC-004 `Changed` again (the tools whose own parser runs first now accept the text, native and MCP); UC-002 `Passing through` for those tools (their refusals keep their own wording: the plain message is `BaseTool`'s); UC-003 `Passing through` (`""` and non-JSON text refused as before, Date and non-plain values unchanged).

Real-use scenarios added this round (each with its real trigger): RS-5 a native agent's `create_task` / `update_task` / `create_project` / `update_project` call with a list written as JSON text (native tool path); RS-6 the same call from a Codex or Claude run through the Agent Tools MCP HTTP session (`tools/call`); RS-7 `create_computer` / `run_in_computer` and `send_message_to` over the same MCP session.

Existing durable coverage decisions (new or changed since round 1):

| Path / Test | Current Assertion Or Intent | Validity Decision | Action |
| --- | --- | --- | --- |
| `autobyteus-ts/tests/unit/tools/tool-argument-json-text.test.ts` (new) | the helper: array/object text, whitespace, non-JSON and wrong-type text left alone | Still Valid | Reused (IMP-12) |
| `autobyteus-server-ts/tests/unit/agent-tools/project-tasks/project-task-tools.test.ts` (parity cases rewritten) | `"[]"` and valid list text accepted, `""`, `"not json"`, `"{}"`, `"[1]"` refused with today's wording, Date/non-plain unchanged, native = MCP | Still Valid (judged: `""` stays refused, which is the parity test's real purpose) | Reused (IMP-13) |
| `computer-tool-contract.test.ts`, `send-message-to.test.ts` (accepted-text cases) | argv text accepted; `reference_files` text accepted through the MCP adapter | Still Valid | Reused (IMP-13) |
| `autobyteus-server-ts/tests/e2e/projects/project-task-boundaries.e2e.test.ts` E-006 | the `malformed` list no longer holds `"[]"`; `"[]"` clears links over MCP | Still Valid; Needs Update for `context_files` / `depends_on` (only `workspaces` is covered over both surfaces) | Update in API-13 |
| Every test of the three families that passes text where a list is declared and expects a refusal | search | none other (API-10 rerun) | API-10 |

Planned cases (round 2; case IDs of round 1 keep their meaning; `Reused` cases name their IMP check):

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 / API-02 | UC-001..UC-003; AC-001..AC-004, AC-006 | `BaseTool`, wording, `ToolPhase`, helper | Reused | IMP-12 (`autobyteus-ts` targeted `Tests  82 passed`, whole suite `2599 passed` + the 3 base-red) and IMP-13 (server by-impact unit set `168 files / 1461 tests`) at `afc4f61649` = the code under test (`git diff --name-only afc4f61649 HEAD` holds only `tickets/` files) | ran on the code I validate; headers and counts visible |
| API-03 | all (cheap gates) | server and web typecheck, web guards | Reused | IMP-15 (`afc4f61649`); the web guards of IMP-06 stand (no web source changed) | the typechecks ran on the code under test |
| API-04 | UC-003; REQ-003 | whole `autobyteus-ts` / server unit / integration suites | Reused | IMP-12, IMP-13; IMP-07 and IMP-08 stand for the unreached folders | rerun by impact (implementation's plan, which I checked: importers of the three parsers searched) |
| API-05 | UC-002, UC-003 | application tools (gated) | Reused | IMP-10 ran at `99b5d5457e`; `ApplicationAgentTool` and its path are unchanged (`git diff` shows no file there) | unchanged code |
| API-06 | UC-001, UC-002, UC-003; FU-007; DEC-004 | every registered tool, built dist | Temporary Probe (rerun) | the round 1 sweep probe on the rebuilt dist; expect the 9 list/object parameters of `create_project`, `update_project`, `create_task`, `update_task`, `create_computer`, `run_in_computer` to read `accepted`, the plain refusals unchanged, text kept for string parameters | the direct proof that FU-007 is covered |
| API-07 | UC-001, UC-002 | `GenericMcpTool` against a real MCP server | Reused | round 1 API-07 (no MCP client or `GenericMcpTool` code changed; `base-tool.ts` only calls the moved helper) | unchanged behavior; the sweep and AJT rerun reach `BaseTool` again |
| API-08 | UC-002, UC-003; AC-003 | built server: refusal, stream, trace, real array | Existing Test (rerun) | the AJT e2e file, in the by-impact set (API-15) | `BaseTool` source changed |
| API-10 | UC-002, UC-003 | static search | Temporary Probe (rerun) | search every layer for text-where-a-list-is-declared fixtures and assertions of `workspaces`, `context_files`, `depends_on`, `sharedFolders`, `autobyteus`, `argv`, `reference_files` refusals | a refusal became an acceptance for those inputs |
| API-13 | UC-001, UC-003; DEC-004; RS-5, RS-6 | `create_task` / `update_task` over the selected MCP session and natively, built from the in-process server of the project-task boundaries file | Durable (update of `project-task-boundaries.e2e.test.ts`) | new case JTX-E2E-001: `context_files` and `depends_on` as JSON text accepted natively and over MCP and equal to the real list's result; non-JSON text refused alike with nothing written | the implementation's E-006 covers only `workspaces`; these are the two list fields agents send most |
| API-14 | UC-001, UC-004; RS-7 | the other runtimes' Agent Tools MCP surface for `create_computer`, `run_in_computer` and `send_message_to` | Temporary Probe | a probe e2e file using the same in-process server and MCP session helper: `tools/call` with the text form and the real-list form; compare: the parse stage is passed (the answer is the domain stage's, e.g. an unknown computer / unknown recipient, not an argument error); non-JSON text refused with the argument error | proves the adapters accept on the MCP surface; the domain stage needs Docker / a live recipient, which a unit test already stubs |
| API-15 | all; AC-005, AC-003, AC-004 | e2e files that reach the changed code | Existing Test | `env -i … vitest run <the files>`: every `tests/e2e` file that drives the project-task, computer or send-message tools, the MCP tool matrix and the AJT file (search lists above), one run | TESTING.md: the whole E2E suite ran once at round 1 (API-09); a change that does not alter how the layer runs reruns the files it reaches |
| API-16 | all (cheap gate) | server typecheck after API-13 changes a test file | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | the typecheck compiles test files |

- Durable coverage to add or update: `project-task-boundaries.e2e.test.ts` (API-13, case JTX-E2E-001); and, added after reading the first MCP-surface probe's receipt (API-14), `autobyteus-server-ts/tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts` (AMJ-E2E-001 `send_message_to`, AMJ-E2E-002 `run_in_computer`) because those two tools' MCP-surface behavior had only unit coverage. `create_computer` stays a probe: a call that passes its argument stage starts a container on a host with Docker Desktop (TESTING.md: computers only from test-owned hosts).
- Durable coverage to remove: none.
- Not tested this round: as round 1 (live model; member runs; the card); the gated suites that drive the project-task tools through live runtimes, and the live computer suites (listed in the report's Not Tested); `create_computer`'s real container creation (needs macOS with Docker Desktop; the parse stage is the changed code and is covered by unit tests and the probe up to its platform check).
- Added during execution (round 2): API-04b (my own whole `autobyteus-ts` run: IMP-12 does not name its failures), API-14 durable part, and a rerun of API-07 (`BaseTool` changed).

