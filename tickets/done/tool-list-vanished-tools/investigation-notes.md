# Investigation Notes — autobyteus-741: configured tools announced "No longer available"

## Investigation Meta

- Package identifier: `tool-list-vanished-tools`
- Request / ticket: autobyteus-741 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from the Project Task Manager (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools`
- Repository mode: `Git`
- Task worktree / branch: the worktree above, branch `codex/tool-list-vanished-tools`
- Resolved base remote / branch / revision: `origin/personal` at `262545ca43242b4b19ca35819253ba80f6db1efe` (2026-12-06 10:19 CET)
- Finalization target remote / branch: `origin/personal`; no release (the founder decides a later beta)
- Bootstrap result: worktree created from the refreshed `origin/personal`; ticket folder `tickets/in-progress/tool-list-vanished-tools/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-002`
- Authorities read (requirements gate, 2026-12-06): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; (design gate, 2026-12-06): `references/architecture-design.md`, `references/design-principles.md`, the worktree's `DESIGN.md`, `TESTING.md` (rows "The tools a run gets", "A required input of a server owner", "Both typechecks")
- Investigation status: Complete for requirements and design

## Initial Request And Clarifications

- Original request: the founder's running Solution Designer of the website Task (autobyteus-735; team run `software_engineering_team_30a6f48a8595413895f624d24f1a3d5a`, member `solution_designer_ca9be9b04fb64a11bb4308c022fed923`, Claude runtime) got "Tools updated. No longer available: droplet_ssh_close_session, droplet_ssh_health_check, droplet_ssh_open_session, droplet_ssh_session_exec." although its definition still lists them. TO DO: (1) reproduce or explain the trigger; (2) decide whether the notice was true; (3) fix the cause; if a transient read can happen, the service must not announce or apply a removal it cannot confirm, and must announce the return of tools; (4) test as TESTING.md requires, red first; (5) say whether Codex, Grok, Antigravity and native runs can hit it.
- Clarifications received: the founder's comment, "dispatch immediately. I don't know why this happens recently. It seems it's a bug introduced recently." Added step: find out when it began. PM leads: `aaf76b73d1`, `41dc2ade92`, `f35b649a9a`, `4654dacd68`, `56b02294d0`, and the beta.11 restart restore path.
- User-supplied facts and constraints: do not touch the founder's running runs, MCP configuration or personal settings; no release; no rule-file change.
- Initial ambiguity: the PM's hypothesis (a pass read a definition without the personal-settings tools) was unproven. The evidence below shows that no pass caused it.

## Product And Domain Understanding

- Product area: tool-list updates (autobyteus-324). A running agent gets the tools its definition has now, and hears what changed. Configured MCP servers (Settings → MCP) supply tools by name to agent definitions.
- Affected actors or systems: every running agent whose definition lists a configured MCP tool; the person who relies on the agent having that tool.
- Existing purpose: an agent's tool list follows its definition without a restart, and the agent is told the truth about what it can call.
- Terms: **seen record** (`seen_tool_names.json`, the names the run was last told about); **Agent Tools session** (the per-run MCP session through which Claude, Codex, ACP-based runtimes and AGY list and call platform and configured tools); **configured MCP tool** (a tool registered in the tool registry by a configured MCP server, `ToolOrigin.MCP`, metadata `mcp_server_id`).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-06 | Runtime | `~/.autobyteus/server-data/logs/server.log` lines 3330307–3330313 | Order of startup events on 12-06 | E-01: "Restart resume resumed member run 'solution_designer_ca9be9b0…'" (and `api_e2e_engineer_1a46fb17…`) is logged **before** "Successfully registered tool definition: 'droplet_ssh_health_check'". Server listening 08:05:52 UTC | — |
| 2026-12-06 | Runtime | the run's `raw_traces_active.jsonl` rows 191, 200–201, 253–254 | What the run received, and when | E-02: row 191 (08:05:54 UTC) restart-resume reminder; row 200 (09:52:44 UTC = 10:52:44 CET) a message from `code_reviewer`; row 201 the tool-list notice, combined with that input; rows 253–254 (10:29 UTC) the founder asks, the run answers "No…" from the notice | — |
| 2026-12-06 | Data | the run's `seen_tool_names.json` (written 10:52:44 CET) | What the record holds now | E-03: 15 platform tools only; the record before held 19 names (the PM's evidence 2–3) | — |
| 2026-12-06 | Code | `autobyteus-server-ts/src/server-runtime.ts:255-259` | Startup order | E-04: `void restartResumer.resumeAfterRestart(previousSession).then(() => runningRunRestorer.restore())` runs **before** `scheduleStudioBackgroundTasks()`, which runs "MCP Tool Registration" | — |
| 2026-12-06 | Code | `src/startup/background-runner.ts:17`, `src/startup/mcp-loader.ts:8-16` | Who registers configured MCP tools at start | E-05: the background task calls `getMcpConfigService().loadAllAndRegister()` → `toolRegistrar.reloadAllMcpTools()` | — |
| 2026-12-06 | Code | `autobyteus-ts/src/tools/mcp/tool-registrar.ts:110-148` | How registration replaces tools | E-06: `reloadAllMcpTools` unregisters every MCP tool first, then registers server by server, sequentially; `registerServer` unregisters the server's tools, then rediscovers. Each request is bounded by the MCP SDK default (60 s; `@modelcontextprotocol/sdk` 1.32.1 `shared/protocol.js:8 DEFAULT_REQUEST_TIMEOUT_MSEC = 60000`) | — |
| 2026-12-06 | Code | `src/mcp-server-management/services/mcp-config-service.ts:149-166, 189-236, 250-274, 287-331, 338-379` | Every operation that changes configured MCP tools in the registry | E-07: `loadAllAndRegister` (startup), `configureMcpServer` (unregisters a server saved as disabled, l.207-210), `discoverAndRegisterToolsForServer` (unregister + rediscover, l.218-236), `deleteMcpServer` (l.256-259), `moveSecretsToVault` (re-registers changed servers, l.312-320), `importMcpServerConfigs` (through `configureMcpServer`). None tells anyone that tools changed | — |
| 2026-12-06 | Code | `autobyteus-ts/src/tools/registry/tool-registry.ts:20-40` | Does the registry announce changes? | E-08: `registerTool` / `unregisterTool` only; no change events | — |
| 2026-12-06 | Code | `src/agent-tools/mcp/agent-tool-mcp-session-service.ts:60-110` | How a run's Agent Tools session gets its tools | E-09: `activateForRun` resolves the exposure once and stores `enabledTools`/`toolRoutes`; `describeForRun` returns the stored state; only `replaceForRun` re-resolves (and always notifies the open GET streams) | — |
| 2026-12-06 | Code | `src/agent-tools/mcp/configured-mcp/configured-mcp-agent-tool-source-resolver.ts:25-58`; `agent-tool-mcp-catalog.ts:100-140` | What happens to a name not registered at resolution | E-10: a name missing from the registry yields diagnostic `configured_mcp_tool_missing` and no route; it is not enabled | — |
| 2026-12-06 | Code | `src/agent-execution/backends/claude/backend/claude-agent-run-backend.ts:197-207`; `codex/backend/codex-agent-run-backend.ts:257-275`; `acp/backend/acp-agent-run-backend.ts:207-225`; `antigravity/backend/agy-agent-run-backend.ts:154-166`; `autobyteus/autobyteus-agent-run-backend.ts:165-181` | Does a definition pass ever re-resolve when names are the same? | E-11: every backend returns `unchanged` (or `on_next_turn`) when `isSameRuntimeAgentToolExposure` (requested names and flags, `runtime-agent-tool-exposure.ts:57`) holds, **without re-resolving**. Grok and DeepSeek harness runs use the ACP backend (`backends/grok/`, `backends/deepseek-harness/` hold only factories and profiles) | — |
| 2026-12-06 | Code | `src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts:139-144` | Native runtime | E-12: a requested name not in the registry is skipped ("not found in registry. Skipping."); `getToolNames` is the keys of `toolInstances` | — |
| 2026-12-06 | Code | `src/tool-list-updates/services/tool-list-update-service.ts:78-125, 249-266` | Where the notice came from | E-13: a restored run is tracked with `seen = stored record`, `current = run.getToolNames()` (for Claude this activates the Agent Tools session at that moment); `takePreface` announces `diffToolNames(seen, current)` with the next external input, removals included, with no check that the removal is final | — |
| 2026-12-06 | Code | `src/tool-list-updates/tool-list-updates.ts:17-40`; `src/compositions/platform-notice-sources.ts:25-40` | What triggers passes | E-14: only `definitionChanges` triggers `onDefinitionsChanged`; nothing triggers a pass when tools are registered | — |
| 2026-12-06 | Code | `src/agent-tools/browser/register-browser-tools.ts:14-19`; `src/startup/agent-tool-loader.ts:44-62`; `src/agent-tools/mcp/agent-tool-mcp-adapter.ts` (`isAvailable`) | Are built-in tools (browser) racing too? | E-15: built-in tool units are registered by `AgentToolRegistryReadiness` in the application lifecycle before listen; browser support comes from the process environment (`BrowserBridgeConfigResolver.hasSupport(env)`), fixed per process. Not this race | FU-001 |
| 2026-12-06 | Runtime | `grep "No longer available: droplet"` over the founder's raw traces (memory folder) | When it began | E-16: the same droplet notice on 11-09, 11-10, 11-18, 11-20, 11-25, 12-01, 12-06; all except 11-09 come right after a restart-resume reminder | FU-002 |
| 2026-12-06 | Command | `git log` for `a9cc802d99` (autobyteus-324, 10-29), autobyteus-285 (restart resume, 11-01, v1.5.11), `ae1e36cded` (autobyteus-638, 11-24) and `aaf76b73d1` (autobyteus-710) | Which change introduced it | E-17: the mechanism exists since autobyteus-324 + autobyteus-285; autobyteus-638 widened the restored set to every running run a person started; `aaf76b73d1` changes only how `mcps.json` is written (not on this path). The other PM leads (`41dc2ade92`, `f35b649a9a`, `4654dacd68`, `56b02294d0`) touch neither the restore order nor tool resolution | — |
| 2026-12-06 | Code | `src/agent-execution/services/agent-run-manager.ts:140-188` (`beginActivation` → `factory.beginPreparation`, then `onPublished` → `runPublished`); `codex-thread-bootstrapper.ts:301`, `agy-agent-run-backend-factory.ts:173`, `acp-agent-run-backend-factory.ts:219` (ARCH-REV-001, verified) | When non-Claude runs resolve their tools | E-18: Codex, AGY, ACP and native resolve during preparation, before the run is published to `ToolListUpdateService`; Claude activates its session lazily at tracking | — |
| 2026-12-06 | Code | `tests/e2e/helpers/studio-runtime-test-server.ts:50-75` (ARCH-REV-001, verified) | Which hosts run the startup load | E-19: the in-process E2E host builds the Studio and listens without `scheduleStudioBackgroundTasks`; only `server-runtime.ts:260` schedules the load | — |
| 2026-12-06 | User | the founder's screenshot via the user interruption | Does this run also have the droplet tools? | This Solution Designer run (Claude Code session, not an AutoByteus-managed Agent Tools session) lists them; answered "yes" | — |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | App restart (update to a new beta, or a restart) with running runs | Restart resume / running-run restorer brings runs back → their runtime activates its tool exposure → **then** the background task registers configured MCP tools | The restored run's tools are resolved while its configured MCP tools are not registered: it lacks them for the rest of its life | E-01, E-04, E-05, E-09, E-10 | High (Read + Measured from logs + Reproduced at component level) |
| BEH-002 | System | The restored run's next external input | Its record (19 names) is compared with what it has (15) → "No longer available: droplet_…" → the record is overwritten with 15 names | The notice is true about the run's current session, but the cause is timing; nothing ever announces the return | E-02, E-03, E-13 | High |
| BEH-003 | System | Configured MCP tools become registered or re-registered (startup load, the user's re-discovery of a server, a server enabled, imported, its secrets moved) | Nothing tells running runs; a definition pass with the same names does not re-resolve | Running runs never get tools registered after their activation; new runs created in a window lack them silently | E-07, E-08, E-11, E-14 | High (Read) |
| BEH-004 | User | The user removes a tool from an agent definition (or adds one) | Definition change → `onDefinitionsChanged` → `applyDefinitionTools` → notice "Now available / No longer available" | Works; to be preserved | E-13, E-14; autobyteus-324 | High |
| BEH-005 | System | A configured MCP server is disabled or deleted by the user | Its tools are unregistered; running runs keep a route until a definition pass with changed names | A real removal is not applied to running runs nor announced | E-07, E-11 | High (Read) |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `ToolListUpdateService` | Tracks runs, diffs seen vs current, delivers notices | Must not announce a removal it cannot confirm; must announce the return | Needs a second trigger (configured tools changed) and a way to know whether a removal is confirmed |
| `McpConfigService` (process singleton via `getMcpConfigService()`) | Owns every registry change of configured MCP tools (E-07) | The natural owner of "configured MCP tools changed / are being replaced" | It is created lazily today (background task, GraphQL); the Studio composition would obtain it earlier |
| `AgentToolMcpSessionService.replaceForRun` | Re-resolves and replaces the session, always notifies streams | A pass must re-resolve even with the same requested names | Can own "did the resolution change?" so a pass with nothing new changes nothing |
| Five backends' `applyDefinitionTools` | Short-circuit on identical requested names (E-11) | Must re-resolve against what is available now | Remove the short-circuit; the session service (or native build) decides whether anything changed |
| `AgentDefinitionChangeSignal` | Listener set; no IDs | Pattern to mirror | A configured-MCP change signal of the same shape |
| Standalone application host (`start-standalone-application-host.ts:240`) | Builds the platform notices; runs no MCP registration | Its runs must not have removals held | It needs an explicitly settled, never-changing availability |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Files, records: `seen_tool_names.json` per run (unchanged shape: a list of names).
- Existing readers/writers: `SeenToolNamesStore`, written by `ToolListUpdateService` only.
- Evidence paths: E-03.

### Structural Surfaces

- Runtime modules: `ToolListUpdateService`, `createToolListUpdates`, `createPlatformNoticeSources`, `McpConfigService`, `AgentToolMcpSessionService`, five backends' `applyDefinitionTools`, Studio and standalone compositions.
- Existing surfaces that can support it: the coalesced pass of `ToolListUpdateService`; the signal pattern of `AgentDefinitionChangeSignal`; the stream notification of `replaceForRun`.
- Evidence paths: E-07, E-09, E-11, E-13, E-14.

### Potential Structural Impacts To Investigate

- API or external-contract change: none (no GraphQL, REST or tool contract change).
- Persistence schema or invariant change: none (`seen_tool_names.json` unchanged).
- Security or privacy boundary change: none.
- Concurrency or lifecycle change: present: a new event source into the tool-list pass, and a "settled" state of configured MCP tools across startup and re-registration.
- Deployment, migration, ownership-boundary change: a new signal owned by MCP server management and consumed by tool-list updates; shortcut removal in five backends.
- Confirmed absent, present, or unknown: as above.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| Component reproduction with the real `AgentToolMcpSessionService`, `AgentToolMcpCatalog`, resolver and a fake registry (copied from `tests/unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts`); run from `autobyteus-server-ts/tests/unit/tmp-repro/` with `pnpm exec vitest run tests/unit/tmp-repro/repro-741.test.ts --no-watch` | A session activated for `["droplet_ssh_health_check", "send_message_to"]` before the tool is registered | `describeForRun` lacks the droplet tool at restore **and after it is registered**; `isSameRuntimeAgentToolExposure` holds for a definition pass (so no backend re-resolves); `replaceForRun` with the same exposure includes it | Reproduced (the test passes: it asserts the current wrong behavior) | REQ-001, REQ-002 | `evidence/repro-741.test.ts` |
| Log and trace correlation | 12-06 restart | Resume before registration; notice at the next external input; record overwritten | Measured | REQ-003, REQ-004 | E-01, E-02, E-03 |
| Trace search across the founder's memory folder | 11-09 … 12-06 | Seven occurrences, six right after a restart-resume reminder | Measured | "When it began" | E-16 |

- Temporary diagnostics: None in product code. The reproduction test was placed under `tests/unit/tmp-repro/` only to run, then moved into this ticket's `evidence/` folder; nothing is left in the source tree.
- Reproduction for implementation to start from: `evidence/repro-741.test.ts` (it asserts today's behavior; the implementation turns its assertions around into the red-first tests named in the design spec, Guidance For Implementation).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder (via PM) | An agent must keep the configured tools its definition lists; a notice must be true; it "happens recently" | Screenshots, trace, seven occurrences | REQ-001…REQ-005 | None |
| PM | Not announce or apply a removal it cannot confirm; announce the return | Task text | REQ-003, REQ-004 | None |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| MCP SDK | `@modelcontextprotocol/sdk` 1.32.1 | Request timeout 60 s by default: one server's discovery is bounded | E-06 | A server that answers slowly delays "settled" by up to about 2 min per server (initialize + list) |
| Claude CLI / AGY / Codex / ACP agents | autobyteus-324 contract | Claude and AGY re-list over the GET stream on `tools/list_changed`; Codex and ACP agents take a new list when their session is reopened at the next turn start | autobyteus-324 design; backend comments | None new |

## Persisted Data And State Facts

- Affected stored subject: `seen_tool_names.json` per run. Its shape does not change; the change is only when it is written (an unconfirmed removal is not recorded).
- Current readers and writers: `SeenToolNamesStore` / `ToolListUpdateService`.
- Data that must be preserved: existing records are read as today.
- Acceptable loss: none needed.
- Remaining evidence gap: none. The founder's run's record (15 names) stays as it is (not touched); after the fix, the next pass that gives it the tools back announces "Now available".

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/repro-741.test.ts` | Solution Designer | Component reproduction of the stale session | REQ-001, REQ-002 | AC-001, AC-002 | Current | Evidence; no approval applies |
| `follow-ups.md` | Solution Designer | Problems found that this ticket does not fix | — | — | Current | — |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Why the browser tools were announced as removed on 11-10, 11-21, 12-03, 12-04 | A second cause of false-looking notices | FU-001 | Open (follow-up) |
| UNK-002 | Unknown | The 11-09 droplet notice had no restart-resume before it | Could be a re-discovery window (BEH-003) during a pass | Covered by REQ-003 if so; FU-002 records it | Open (follow-up) |
| RSK-001 | Risk | A configured MCP server that never answers keeps tools "not settled" for up to its timeouts | Removal notices wait that long | Bounded by E-06; accepted in DEC-002 | Accepted |
| RSK-002 | Risk | A call to a configured MCP tool during a re-registration window fails | User-visible tool error during the window | FU-003 | Open (follow-up) |

## Architecture Investigation Findings

- Entry points of the defect: startup order (E-04) and the lack of any registry-change notification (E-08, E-14).
- Owners: `McpConfigService` owns every configured MCP registry change (E-07); `AgentToolMcpSessionService` owns resolution of a run's Agent Tools session (E-09); the native backend owns its own tool instances (E-12); `ToolListUpdateService` owns passes and notices (E-13).
- Coupling: each backend repeats the same "same requested names → nothing to do" policy (E-11). That policy is the reason a re-registration can never reach a running run.
- Rejected alternative: making restart resume wait for MCP registration (E-04/E-06): registration is sequential, each server up to the SDK timeouts, so resume could wait minutes; it also leaves every other window (re-discovery, enable, import, move) unfixed.
- Premises checked: `McpConfigService`'s constructor does no I/O (`FileMcpServerConfigProvider` reads only on `getAll`, `file-provider.ts:253-260`), so the Studio composition can create it early; `registry.replaceToolExposure` (`agent-tool-mcp-session-registry.ts:63-77`) replaces the record without side effects, the stream notification is separate (`replaceForRun`), so a no-op check before both is safe.

## Requirement Implications

- The notice was true about the run's current session (the session really lacked the tools), but its cause was timing, and nothing would ever bring the tools back: so the fix is both "re-resolve when configured tools change" and "do not announce an unconfirmed removal".
- It is not a recent regression; restarts became frequent with the beta.6–beta.11 updates (12-01 … 12-06), so the founder saw it more often.
- Every runtime can lose tools this way (E-11, E-12); a notice appears only for a restored run whose record is older; a new run created in a window lacks the tools silently.

## Notes For Architecture Design

- Approved scenarios to realize: SCN-001 … SCN-005 (requirements doc).
- Constraints: no change to definitions, personal settings or MCP configuration; existing definition-change behavior (BEH-004) preserved; no blocking of restart resume on MCP registration.
- Technical facts verified: above.
