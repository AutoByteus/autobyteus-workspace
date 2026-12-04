# Investigation Notes

## Investigation Meta

- Package identifier: `native-app-tool-search` (Project Task `autobyteus-54`)
- Request / ticket: autobyteus-54 (prerequisite P-1 of autobyteus-36, Lead Radar)
- Workspace root: `/home/autobyteus/workspace/autobyteus-54`
- Repository mode: `Git`
- Task worktree / branch: `/home/autobyteus/workspace/autobyteus-54`, branch `autobyteus-54-native-app-tool-search` (`branch.<b>.pushRemote = no_push`)
- Resolved base remote / branch / revision: `origin/personal` at `8340b9069a` (fetched 2026-12-04)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created. The first `git worktree add` was interrupted by the user while it ran and left a directory without git metadata; that directory (only my checkout) was removed and the worktree re-added on the same branch, then fast-forwarded from `5838dae16b` to `8340b9069a`.
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; 2026-12-04): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; repository `AGENTS.md`, `TESTING.md` (test layers)
- Investigation status: requirements investigation complete; architecture findings below

## Initial Request And Clarifications

- Original request: Project Task autobyteus-54 (from `/project_task_manager`): on the native runtime `search_tools` must find the tools the agent has, per-run application tools included, with schemas; a `call_tool` schema mismatch should return the expected schema. Done when a real tool-capable model finds an application tool through `search_tools` and calls it; tests cover per-run tools not in the default registry.
- Clarifications received: briefing from the autobyteus-36 Solution Designer (run `solution_designer_da2bebd2cbba4a6bbc734e255c71a05d`): reproduction commands (Lead Radar live script, LM Studio models), no owner keys, do not commit in the on-hold Lead Radar worktree, commit only own paths, tell it the merged commit.
- User-supplied facts and constraints: Ryan: Lead Radar must work with Nebius and other API-key models (autobyteus-36 DEC-009). Existing agents, global tools and the other runtimes behave as before; Lead Radar unchanged.
- Initial ambiguity: the three open points of the Task (source of definitions; MCP/skills interaction; tools the agent lacks) are decided in requirements DEC-001 to DEC-003.

## Product And Domain Understanding

- Product area: AutoByteus native agent runtime (`autobyteus-ts` agent loop, tool search) and the server's native backend for application agent tools.
- Affected actors or systems: application agents on the native runtime; library users of `autobyteus-ts`.
- Existing user or operational purpose: tool search (autobyteus-515, commit `8065d773e0`) keeps native requests small: four listed base tools plus `search_tools`/`call_tool`; every other tool is searchable.
- Relevant terminology: GLOSSARY.md *Listed tool*, *Searchable tool*, *Tool search*. "Per-run tool": a tool instance built for one run (not created from the global registry by name), such as an application tool.

## Source Log

| ID | Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- | --- |
| S-01 | 2026-12-04 | Runtime | `evidence/API-27-*.log` (autobyteus-36, 2026-12-03) | Symptom | Model is sent run_bash, read_file, edit_file, write_file, search_tools, call_tool; `search_tools` description names submit_profile … report_search_failure; every search answers "No searchable tool matches … Searchable tools: search_web, read_url, search_memory."; `call_tool` mismatch: "Application tool arguments do not satisfy the declared input schema." | — |
| S-02 | 2026-12-04 | Code | `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts` | Cause | Constructor and description use the instance names (`Object.keys(toolInstances)`); `search()` maps each name through `defaultToolRegistry.getToolDefinition(name)` and silently drops names without one | — |
| S-03 | 2026-12-04 | Code | same file, `requestToolSchemas` → `ToolSchemaProvider.buildSchema(names)` (registry lookup) | Second use of the registry | Null-listed mode resolves every tool through the registry; unknown names are dropped with "Tool '…' not found in registry." | REQ-004 |
| S-04 | 2026-12-04 | Code | `autobyteus-ts/src/tools/usage/providers/tool-schema-provider.ts` | Formatting | `buildSchema` (registry) and `formatDefinitions(definitions)` (given definitions) share the per-provider formatter | Design: use `formatDefinitions` |
| S-05 | 2026-12-04 | Code | `autobyteus-server-ts/src/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool-composer.ts`, `application-agent-tool.ts` | Application tools | `ApplicationAgentTool` is constructed per run from the route's declaration snapshot; instance `getName`, `getDescription`, `getArgumentSchema` (projected faithfully from the JSON schema); its `definition` stays `null`; never registered | Design: give it its definition |
| S-06 | 2026-12-04 | Code | `autobyteus-agent-tool-resolver.ts`; `agent-tools/**` (`createBound*`) | Other per-run tools | send_message_to, get_handoff_rules, list_available_agents, list_peer_nodes, list_running_agents, get_project_task are bound per run but each registers a static definition and sets `tool.definition` to it; delegate tools and the rest come from `defaultToolRegistry.createTool`, which sets `instance.definition = def` | Explains why only application tools fail |
| S-07 | 2026-12-04 | Code | `application-agent-tool.ts` `prepareExecution` override; `application-agent-tools/services/application-agent-tool-payload-validator.ts` `validateInput` | Mismatch error | `ApplicationAgentTool` skips `BaseTool` argument coercion/validation; the shared gateway validates with AJV (strict, no coercion) and throws `ApplicationAgentToolError("APPLICATION_TOOL_INVALID_INPUT", "Application tool arguments do not satisfy the declared input schema.", {cause: Error(ajv errorsText)})` inside `_execute` | The detail is in `cause` |
| S-08 | 2026-12-04 | Code | `autobyteus-ts/src/tools/base-tool.ts` `prepareArguments`; `src/agent/loop/tool-phase.ts` (`prepareToolExecution`, execute catch) | Registered tools' mismatch | `BaseTool` throws plain `Error("Invalid arguments for tool 'x': …")` in prepare; the tool phase answers "Error preparing tool …" / "Error executing tool …: <String(error)>". No typed signal for "arguments do not fit". `ToolInvocation.calledThrough` is available there | Design: typed error |
| S-09 | 2026-12-04 | Doc | `autobyteus-server-ts/docs/modules/agent_tools.md` (§ native tool exposure), `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8, GLOSSARY.md | Contract | Docs already promise that application tools are searchable on the native runtime; Claude Agent SDK and Codex keep their own searches | The defect breaks a documented contract |
| S-10 | 2026-12-04 | Code | `grep -rli nebius autobyteus-ts/src autobyteus-server-ts/src` (no match); `llm/api/lmstudio-llm.ts`, `openai-compatible-endpoint-llm.ts` | Nebius path | No Nebius provider: Nebius runs as an OpenAI-compatible endpoint; both it and LM Studio extend `OpenAICompatibleLLM`; tool formatter is OpenAI for both | ASM-001 |
| S-11 | 2026-12-04 | Command | `curl $LMSTUDIO_HOSTS/v1/models` | Real-model evidence feasibility | Serves google/gemma-4-26b-a4b, qwen/qwen3.6-35b-a3b; `~/.codex/auth.json` exists (Lead Radar live script needs it for its default slot) | AC-005 |
| S-12 | 2026-12-04 | Code | `autobyteus-ts/src/tools/mcp/tool-registrar.ts`; `agent/bootstrap-steps/mcp-server-prewarming-step.ts` | MCP interaction | MCP tools are registered per server and created through the registry, so the instance carries the registry definition; prewarming reads `tool.definition.category === MCP` | Unchanged by DEC-001 |
| S-13 | 2026-12-04 | Code | `agent/agent.ts` `replaceTools`; `agent/context/agent-tool-instances.ts` | Lifecycle | Tools keyed by instance name; `replaceTools` keeps an existing instance when its name stays | The instance is what the agent calls |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | Application agent on native runtime searches its tool | `search_tools` → registry lookup by name | Per-run application tools never found | S-01, S-02, P-01 | High (reproduced) |
| BEH-002 | System | Call through `call_tool` with wrong arguments | Gateway validation → generic error | No problems, no schema | S-01, S-07 | High (reproduced in API-27) |
| BEH-003 | Contract | Library default `listedToolNames: null` | `buildSchema` registry lookup | Per-run tool left out of request | S-03, P-01 | High (reproduced) |
| BEH-004 | Contract | Other runtimes | Own tool search and MCP bridge | Unaffected | S-09 | High (read) |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `autobyteus-ts/src/agent/tool-search/agent-tool-search.ts` | Owns listed/searchable split, request tool set, search | REQ-001, REQ-002, REQ-004 | One lookup "definition of an agent's tool" from the instance |
| `autobyteus-ts/src/tools/base-tool.ts` | `definition` field ("Injected by registry"); argument validation | REQ-003 | Typed argument error |
| `autobyteus-ts/src/agent/loop/tool-phase.ts` | Formats tool errors into tool results | REQ-003 | Adds the definition for `calledThrough === 'call_tool'` argument errors |
| `autobyteus-server-ts/.../application-agent-tools/application-agent-tool.ts` | Native adapter of an application tool | REQ-001, REQ-003 | Carries its definition; maps INVALID_INPUT to the typed error |
| `autobyteus-server-ts/src/application-agent-tools/**` | Shared gateway, validator (all runtimes) | AC-007 | Not changed |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Files, records, documents, catalogs, fixtures, or generated payloads: the `search_tools` answer text and the tool-error text sent to the model; no stored data.
- Existing readers, writers, or contracts that consume them: the model; run history records tool results as text.
- Evidence paths: S-01, S-02, S-08.

### Structural Surfaces

- Runtime modules, shared interfaces, routes, APIs, persistence boundaries, security/concurrency controls, deployment configuration, or ownership boundaries: `AgentToolSearch` (library), `BaseTool` (library public class), tool phase (library), `ApplicationAgentTool` (server native adapter).
- Existing structural surfaces that can support the approved behavior: `BaseTool.definition`; `ToolSchemaProvider.formatDefinitions`; `ToolInvocation.calledThrough`.
- Evidence paths: S-04, S-05, S-06, S-08.

### Potential Structural Impacts To Investigate

- API or external-contract change: a new exported error class in `autobyteus-ts` (additive).
- Persistence schema or invariant change: none.
- Security or privacy boundary change: none; search stays limited to the agent's own tools (DEC-002).
- Concurrency or lifecycle change: none.
- Deployment, migration, ownership-boundary, architectural-pattern, or structural-refactoring change: none.
- Confirmed absent, present, or unknown: confirmed absent except the additive error class.

## Runtime, Probe, Or Reproduction Findings

| ID | Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- | --- |
| P-01 | Temporary vitest probe in the worktree: an `AgentToolSearch(['run_bash'], ['run_bash','submit_profile'])` whose `submit_profile` instance carries its own `ToolDefinition` and is not registered; `corepack pnpm exec vitest run tests/unit/agent/tool-search/probe-per-run-tool.test.ts` (from `autobyteus-ts`) | SCN-001, SCN-003 | `search('submit_profile')` → "There are no searchable tools."; null-listed `requestToolSchemas` → `[]` with "Tool 'submit_profile' not found in registry." | Reproduced | REQ-001, REQ-004 | Probe removed; described here |
| P-02 | API-27 live runs (autobyteus-36 API/E2E, 2026-12-03), real LM Studio models through a logging proxy | SCN-001, SCN-002 | qwen: failed, "tools not available"; gemma: 50+ search/call steps, timeout at 600 s | Reproduced (by autobyteus-36) | REQ-001, REQ-003, REQ-006 | `evidence/API-27-*.log` |

- Temporary diagnostics: the probe file `autobyteus-ts/tests/unit/agent/tool-search/probe-per-run-tool.test.ts` (to reproduce P-01), never committed; removed before handoff.
- Reproduction for implementation to start from: AC-001's unit test is P-01's setup (a tool instance with its own `ToolDefinition`, not registered) asserting the search finds it; it fails on the base revision. The real-model reproduction is the Lead Radar live script: `AUTOBYTEUS_WORKTREE=<this worktree> node /home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/tests/e2e/live/live-run.mjs <extracted Lead Radar release> <LM Studio host> qwen/qwen3.6-35b-a3b cal.com 600` (and gemma), with `tests/e2e/live/lm-proxy.mjs` in front of the host to see the exchange.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan via autobyteus-36 DEC-009 | Nebius and API-key models must work | Strong (user decision) | REQ-006 | — |
| autobyteus-36 designer briefing | No owner keys; separate worktree; tell the merged commit | Strong | DEC-004; handoff | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| OpenAI-compatible function calling | LM Studio, Nebius endpoint | Same request path | S-10 | Model quality only |

## Persisted Data And State Facts

- Affected stored or external subject: none. Run history keeps recording the real tool and `called_through`; only the text of a mismatch error result changes.
- Remaining evidence gap: none.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. Other fields N/A.

## Product Design Findings

- N/A — no Product Design request.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/API-27-live-native-real-model.log`, `evidence/API-27-model-exchange-qwen.log`, `evidence/API-27-model-exchange-gemma.log` | autobyteus-36 API/E2E (copied) | Symptom evidence | P-02 | REQ-001, REQ-003, REQ-006 | Final | Evidence only |
| `evidence/prerequisite-task-proposals.md` | autobyteus-36 Solution Designer (copied) | Original proposal | Task basis | all | Final | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| R-01 | Risk | A local model may still fail Lead Radar's whole workflow after finding the tools | AC-005 asks only for a found tool and a successful application tool call | Recorded as model quality unless the exchange shows a platform defect | Open (validation) |
| R-02 | Risk | MCP tool instance whose server was re-registered keeps its old definition; with DEC-001 search shows the instance's definition rather than the newer registry one | Minor visible change in a rare reconfiguration case | The instance is what the agent calls, so its definition is the correct answer (DEC-001) | Accepted |

## Architecture Investigation Findings

See the design spec for target decisions. Findings (2026-12-04, all `Read` unless marked):

- AF-01: `AgentToolSearch` is created once per agent by `AgentFactory.createRuntimeWithId` with the instance names; `search_tools` runs with `context.toolInstances` names (`SearchToolsTool._execute`). The instances are therefore reachable from the search; only the name list is passed today.
- AF-02: `llm-phase.ts` calls `toolSearch.requestToolSchemas(Object.keys(context.toolInstances), provider)`; the instances are on the same context.
- AF-03: For a registry-created tool, `instance.definition` is the very object the registry holds (`ToolRegistry.createTool`), so formatting it gives byte-identical output; for the six bound platform tools, `ensure…Registered()` returns the registered object and the factory assigns it (S-06). A registered definition that is replaced later (MCP reconfiguration, `register-browser-tools` unregister/register) makes the instance's object differ from the registry's; R-02.
- AF-04: The `search_tools` description is built from instance names (unchanged by this ticket).
- AF-05: Tool errors reach the model as the `ToolResultEvent` error text built in `tool-phase.ts` at two places: prepare (`Error preparing tool …`) and execute (`Error executing tool …`). `toolInvocation.calledThrough` is set for calls converted from `call_tool` (`call-tool.ts` `toCalledToolInvocation`).
- AF-06: `ApplicationAgentTool` lives only in the native backend (`backends/autobyteus/application-agent-tools/`); Codex/Claude reach the gateway through other adapters, so changes there do not reach other runtimes (AC-007).
- AF-07: `ParameterSchema` → JSON via `toJsonSchema()`; the native schema projector already checks the projection is faithful to the declared JSON schema, so the schema the model sees is the declared one.
- AF-08: File sizes: `agent-tool-search.ts` 134 lines, `tool-phase.ts` 416, `base-tool.ts` 338, `application-agent-tool.ts` 72 (all under 500).

## Side Question: node-pty `spawn-helper` On linux-arm64 (FU-003; asked by `/project_task_manager`, 2026-12-04)

Not part of this ticket; answered for the result. Worktree at `b1fed2e0ae`, linux-arm64 container, node v22.23.5, node-pty 1.1.0.

- **Read:** node-pty creates and uses `spawn-helper` only on macOS. `binding.gyp` builds the `spawn-helper` target only under `OS=="mac"`. In `src/unix/pty.cc` (`pty.fork`), `helper_path` is used inside `#if defined(__APPLE__)` (`posix_spawn` of the helper); every other platform takes `forkpty(3)` and `execvp`, and ignores the path.
- **Read:** this install has no linux prebuild (`prebuilds/` holds darwin and win32 only), so node-pty was compiled here: `build/Release/pty.node`, and no `spawn-helper`. That is the correct Linux layout.
- **Measured:** `node scripts/fix-node-pty-permissions.mjs` prints `[node-pty-fix] skipped: no spawn-helper found`, which is correct for Linux (nothing to repair). A raw `node-pty` `spawn('/bin/sh', …)` printed its output and exited 0.
- **Read:** at runtime, `ensureNodePtySpawnHelperExecutable()` (`autobyteus-ts/src/tools/terminal/node-pty-bootstrap.ts:241-252`) returns `false` when no helper is found, and `PtySession.start` / `IsolatedPtySession.start` continue (`pty-session.ts:68`, `isolated-pty-session.ts:66`). The `resolutionError` "selected node-pty spawn-helper is missing" (`node-pty-bootstrap.ts:184`) is only used in a diagnostic after a failed start (`isolated-pty-session.ts:242`). On Linux that text would wrongly name the helper as a cause; it is cosmetic.
- **Measured:** `vitest run tests/integration/tools/terminal/pty-session.test.ts`: 5/5 pass. A temporary probe (`IsolatedPtySession` started in a temp folder, `echo PROBE_$((40+2))`) saw `PROBE_42` with `isAlive` true. The probe was deleted after the run and never committed.
- **Conclusion:** the script and the terminal tools work on linux-arm64. FU-003 is a test defect: `isolated-pty-session.test.ts` "repairs non-executable node-pty spawn-helper" assumes a helper exists on Linux. Suggested fix for autobyteus-16: run that case only on macOS. Optionally, stop reporting a missing helper as a resolution error off macOS.

## Requirement Implications

- The defect is a lookup by node-wide name for a per-run thing: REQ-001/REQ-004 and DEC-001.
- API-27 shows models call before searching: REQ-003 (schema on mismatch).
- Nebius shares the OpenAI-compatible path: DEC-004.

## Notes For Architecture Design

- Map SCN-001, SCN-002, SCN-003.
- Keep QR-001 (byte-identical requests for registered tools) and AC-007 (other runtimes unchanged).
