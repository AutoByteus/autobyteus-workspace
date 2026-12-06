# API/E2E Coverage Investigation — autobyteus-741 (tool-list-vanished-tools)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001, approved)
- Investigation Notes: `tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md` (SR-003)
- Design Spec: `tickets/in-progress/tool-list-vanished-tools/design-spec.md` (SR-003)
- Supplemental Task Artifacts: `evidence/repro-741.test.ts`, `follow-ups.md` (FU-001…FU-003)
- Design Review Report: `tickets/in-progress/tool-list-vanished-tools/design-review-report.md` (ARCH-REV-002 Pass, ARCH-REV-003 addendum Pass)
- Architecture Review Revision Record: `tickets/in-progress/tool-list-vanished-tools/architecture-review-revision-record.md`
- Implementation Handoff: `tickets/in-progress/tool-list-vanished-tools/implementation-handoff.md` (IR-001; checks IMP-01…IMP-11)
- Implementation Revision Record: `tickets/in-progress/tool-list-vanished-tools/implementation-revision-record.md`
- Code Review Report: `tickets/in-progress/tool-list-vanished-tools/code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `tickets/in-progress/tool-list-vanished-tools/code-review-revision-record.md`
- Delivery Revision Record: N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `tickets/in-progress/tool-list-vanished-tools/api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `N/A` (API-REV-001 when this round completes)
- Current Investigation Round: 1
- Trigger: `/code_reviewer` handoff after CRR-001 Pass; reviewed source `690eaaed10`, review commit `9c8d6e9062`
- Prior Investigation Reviewed: None (first round)
- Latest Authoritative Investigation: this document, round 1 (updated during execution: CMR-BASE added; the live prompt of the suite changed after the CMR-01-CODEX diagnosis, see the report)

## Current Requirement And Design Basis

A running agent gets every configured MCP tool its definition lists as soon as the tool is registered. It is told "Now available" when its list grows, and it is never told a tool is gone while configured MCP tools are not settled (REQ-001…REQ-005). A pass that changes nothing gives the runtime nothing new and posts no notice (REQ-006). Restart resume does not wait for MCP registration (REQ-007).

The design (SR-003):
- `McpConfigService` drives a `ConfiguredMcpToolChangeSignal`. It is not settled from `declareStartupLoad()` until the startup load ends, nor during each replacement. Disable and delete notify.
- `ToolListUpdateService` runs its coalesced pass on that signal. A removal is announced and recorded only when the run is *confirmed*: settled, and re-resolved since the last change. Every newly tracked run is re-resolved once (DS-006).
- `replaceForRun` is a no-op when nothing changed.
- The five backends lost their early return:
  - Claude, AGY and native apply at once;
  - Codex and ACP reopen at the next turn start.

## Supported Scenarios And Real Usage

- **Designer scenarios covered:**
  - SCN-001: a restart with running runs and a background MCP load, including the failed-server alternate;
  - SCN-002: a new run during the load;
  - SCN-003: re-discovery;
  - SCN-004: a definition change (preserved);
  - SCN-005: disable and delete.
- **Real-use scenarios added**, each with its real trigger:
  - **SC-05 (code review):** a definition save while a server is re-discovering (the user saves an agent while a slow server is being re-discovered). Trigger: the GraphQL `updateAgentDefinition` mutation during `discoverAndRegisterMcpServerTools`.
  - **RX-01:** the restored run's own first input while the load is still running, sent by the person. This is the founder's exact sequence: an update restart, the run comes back, and its next input is sent while the MCP server is still starting. Trigger: the run's WebSocket `SEND_MESSAGE`.
  - **RX-02:** the restarts that the existing gated restart suites drive (graceful and kill, native and AGY, with no configured MCP server). These must stay notice-free, now that every restored run is re-resolved at tracking (DS-006).
- **Designer scenarios recorded as Technically Possible but Unsupported/Contrived:**
  - SCN-006 (an input exactly during a user's re-discovery, as a workflow of its own). It is not tested on its own; SC-05 covers its state.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001: a run restored before the load gets the tools after it | Changed | REQ-001, REQ-002, AC-001 | Real restart of the built server with a real stdio MCP server whose start is held, so the load ends after the restore |
| BEH-002: no removal announced or recorded while unsettled | Changed | REQ-003, AC-003, AC-004 | The restored run's input in the held window: no notice, and `seen_tool_names.json` unchanged. Then the failed-server alternate: a confirmed removal after settling |
| BEH-003: tools registered after a run started reach it, with "Now available" | Changed | REQ-001, REQ-004, AC-002, AC-005 | New run during the window; re-discovery after a failure; enable plus discover |
| BEH-004: definition changes as before; a no-op pass changes nothing | Preserved | REQ-006, AC-007 | Re-discovery without a list change gives no notice; the gated restart suites post nothing; live definition-change suites on real runtimes |
| BEH-005: disable and delete reach running agents | Changed | REQ-005, AC-006 | Configure (disabled) and delete through GraphQL: "No longer available" and the tool gone from the session |
| REQ-007: the restore does not wait for the load | Preserved | AC-008 | The restored run answers while the MCP load is still held (its completion line absent from the server log) |
| Five backends' `applyDefinitionTools` (always re-resolve) | Changed | design Removal plan | Real runtimes: Claude and Codex (live) and AGY (scripted) for the restart; definition-change live suite per runtime |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Signal, `McpConfigService`, `ToolListUpdateService`, `replaceForRun`, five backends | IMP-01…IMP-07 (unit and integration, with fakes for the registrar and the runtimes) | The real startup order and the real background load; a real MCP server start; real runtimes taking the lists | A built-server restart with a real stdio MCP server; live runtimes |
| API / transport / contract | Yes | GraphQL MCP mutations (`configureMcpServer`, `discoverAndRegisterMcpServerTools`, `deleteMcpServer`) now signal; Agent Tools MCP `tools/list_changed` only on change | IMP-06 (Agent Tools MCP routes, the SDK probe) | The mutations through the real server reaching a running agent | Built server, through GraphQL and the run's WebSocket |
| Frontend component / state | No | — (no web source changed; the Tools page calls the same three mutations, `autobyteus-web/graphql/mutations/mcpServerMutations.ts`) | IMP-09 | — | — |
| Browser integration / user journey | No | Notice card rendering unchanged (autobyteus-324 TLU-001) | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | Embedded server runs the same `server-runtime.ts` | — | — | — |
| Process / lifecycle | Yes | `server-runtime.ts` declares the startup load before restore; restored runs re-resolved at tracking | IMP-05 (source-order architecture test) | The real process start, restore and background task timing | Built-server restarts (new suite and the existing gated restart suites) |
| Persisted-data transition | No (decision `Not Affected`) | `seen_tool_names.json` written later, same shape | Integration AC-003 | The real file after a real restart | Read the file in the built-server cases |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Real MCP servers (stdio) and real runtime CLIs (Claude, Codex; AGY scripted) | Unit tests with fakes | The real MCP server start timing; real runtimes | As above |

## Project Execution Discovery

- Assigned task worktree / workspace: my own worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools-api-e2e`, branch `codex/tool-list-vanished-tools-741-api-e2e`, at `9c8d6e9062` (source `690eaaed10`). The ticket worktree is not used for runs (OWN WORKTREE RULE).
- Project type and runtime stack: pnpm monorepo; Node 22 (`v22.23.1`); Fastify, GraphQL and WebSocket server (`autobyteus-server-ts`); runtimes Claude Agent SDK, Codex app-server, Antigravity CLI, ACP (Grok, DeepSeek harness), native `autobyteus-ts`.
- Project testing guideline paths: `TESTING.md` (worktree root); no closer `TESTING*.md` under `autobyteus-server-ts`.
- Conflicting, missing, or unclear project instructions: None.
- Changed build-input paths: `None`. `git diff --name-only 262545ca43...690eaaed10` lists:
  - `GLOSSARY.md`;
  - the module doc;
  - files under `autobyteus-server-ts/src`;
  - files under `autobyteus-server-ts/tests`;
  - ticket files.
  None of these is a manifest, a tsconfig, scripts, generated code, prisma, a workflow or a contract package. The new imports are server-internal only. So no fresh-start build case is due.
- Required environment variables or secrets available:
  - the test vault: `Yes` (status checked before the live cases, values never read);
  - Codex: `Yes`, through the host's `~/.codex/auth.json`, linked into a throwaway `CODEX_HOME`;
  - AGY: scripted, so none is needed.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Choosing the path, row "The tools a run gets" | Required suites | Whole unit, `test:integration` and server E2E suites, plus a search of the gated suites (IMP-04, IMP-06, IMP-10, IMP-11) |
| `TESTING.md` § Cheap gates and whole suites | Whole suites once per ticket | The server E2E suite is API/E2E's own, under `env -i`. IMP-10 ran it at `690eaaed10` under `env -i`, and the code is unchanged since, so it is reused (see API-05) |
| `TESTING.md` § Environments: Machine load, Clean environment, Gates, Test-only runtime CLI settings | Safety | One heavy run at a time; `env -i` with an allowlist; throwaway `HOME`, `CLAUDE_CONFIG_DIR` and `CODEX_HOME`; `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` with the vault; live Codex model `gpt-6.1-terra` |
| `TESTING.md` § Fresh-start build | Build-input list | No match (above) |
| `autobyteus-server-ts/tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts` | Pattern for built-server restarts per runtime | `startBuiltTestServer`, `stop()` (SIGTERM), the restore summary line, `getAgentRunResumeConfig.isActive` |
| `autobyteus-server-ts/tests/e2e/runtime/mcp-run-session-cleanup.e2e.test.ts`, `mcp-runtime-tool-matrix.e2e.test.ts` | Pattern for a configured stdio MCP server | `autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs`; `configureMcpServer` plus `discoverAndRegisterMcpServerTools`; prefixed tool names |
| `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` (`linked_skills`) | Scripted runtime | `LIST_TOOLS` gives the run's Agent Tools session tools; `CALL_TOOL:{…}` calls a real tool; `ECHO_INPUT` |
| `autobyteus-server-ts/tests/e2e/runtime/live-tool-list-updates.e2e.test.ts` | Live definition-change suite (autobyteus-324) | `RUN_LIVE_TOOL_LIST_E2E=1 LIVE_TOOL_LIST_RUNTIME LIVE_TOOL_LIST_MODEL`, in-process server, vault for native and Claude |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Workspace install | worktree root | `CI=true pnpm install --frozen-lockfile --offline` (falls back to online), then `pnpm -C autobyteus-server-ts prebuild` and `test:integration:prepare` where needed | Heavy; started only when the load allows | exit 0 | Worktree removed after delivery |
| Built server | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` | One build; serialized | `dist/app.js` present | — |
| Built-server node per case group | test-owned runtime root under `testRuntimeRoot` | `startBuiltTestServer` (sanitized env, own launch credential) | Restarted in place with SIGTERM | listening, plus the restore summary line | `stop()` and then `removeOwnedTestRuntime` |
| Real stdio MCP server | runtime root | A test-written wrapper `node <root>/gated-mcp-server.mjs`. It holds its start while `<root>/mcp-gate/hold` exists, exits 1 while `fail` exists, then imports the repository fixture | Holding is bounded by the MCP 60 s request timeout; the test releases it well before | the server log line `Background task 'MCP Tool Registration' completed successfully.` | Process ends with its session or server |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| MCP configuration | GraphQL `configureMcpServer` on the test node | Test DB under the test runtime root; never the user's `mcps` | Removed with the runtime root |
| Agent definitions, runs | GraphQL `createAgentDefinition`, `createAgentRun` | Test-owned | Removed with the runtime root |
| Runtime CLI homes | Throwaway `HOME`, `CLAUDE_CONFIG_DIR`, `CODEX_HOME` (with a link to `auth.json`) | `~/.claude`, `~/.codex` config and `~/.autobyteus` are never touched | Removed with the runtime root |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (design § Persisted Data). The implementation handoff check is clean.
- Planned evidence: the built-server cases read `memory/agents/<runId>/seen_tool_names.json`:
  - unchanged while a removal is held (CMR-01, CMR-02, CMR-05);
  - without the removed name once it is confirmed (CMR-02, CMR-05).
  The shape is `{version: 1, toolNames}`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Unit: signal, `McpConfigService` tool changes, session service, three backend files (IMP-01, IMP-03) | Settled state; writers; no-op replace; the backends without the early return | AC-001, AC-002, AC-006, AC-007, AR-002, AR-003 | Still Valid | Read in CRR-001; the code is unchanged since `690eaaed10` | Reuse |
| `tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts` | AC-003…AC-005, AR-001 a/b/c, BEH-004, `McpConfigService` → running agents | REQ-003…REQ-006 | Still Valid | IMP-02 red, IMP-03 green | Reuse |
| `tests/architecture/studio-start-declares-mcp-startup-load.test.ts` | Declaration before restore | AC-008 | Still Valid | IMP-05 | Reuse |
| `tests/e2e/runtime/live-tool-list-updates.e2e.test.ts` (gated, live) | Definition change on a real runtime: "Now available", "No longer available", the seen record | BEH-004 on the changed backends | Still Valid (IMP-11: it asserts no apply count or early return) | IMP-11 | Run (LTU-*) |
| `tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts` (`RUN_RUNNING_RUNS_E2E`) | Restored runs come back without any model call or posted input (native, scripted LM) | REQ-007; DS-006 must post nothing | Still Valid | Its header | Run (G-01) |
| `tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts` (`RUN_RESTART_REMINDER_E2E`) | The model's exact input after restarts (native, AGY) | DS-006 and the declaration must add no notice | Still Valid | Its header | Run (G-02) |
| `tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts` AGY part (`RUN_AGY_FAILURE_E2E`) | A restored AGY run, conversation unchanged | DS-006 on AGY | Still Valid | Its header | Run (G-03) |
| `tests/e2e/runtime/mcp-run-session-cleanup.e2e.test.ts` (`RUN_AGY_FAILURE_E2E`) | Configured stdio MCP server calls through Agent Tools; sessions end with runs | Configured MCP tools through the changed `replaceForRun` | Still Valid | Its header | Run (G-04) |
| `tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts` (`RUN_AGY_FAILURE_E2E`) | A running agent takes a personal-tools change (`LIST_TOOLS`) | Changed AGY apply path | Still Valid | Its header | Run (G-05) |
| `tests/e2e/runtime/mcp-runtime-tool-matrix.e2e.test.ts`, `mcp-http-auth-agent-tool-call.e2e.test.ts` (AGY part) | Configured MCP tools across runtimes | Same | Unclear, because they are known base reds (705 FU-002, autobyteus-707) | Memory lesson | Run the AGY part. When red, run it on the base build too and compare (G-06) |
| Every other test file IMP-11 lists | Exact tool lists at activation | — | Still Valid | IMP-11 § Assessment | Reuse (the ungated ones ran in IMP-10) |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-009 | Red first | Reused | IMP-01, IMP-02 | The base's red results do not depend on later commits |
| API-02 | AC-001…AC-008 | Targeted unit, integration and architecture | Reused | IMP-03, IMP-07 | Ran at `690eaaed10`; `git diff --name-only 690eaaed10 9c8d6e9062` touches only `tickets/` |
| API-03 | REQ-008 | Whole server unit suite, architecture with tracked imports | Reused | IMP-04 (one tracked-imports failure, then untracked), IMP-05 at `690eaaed10` | Same commit for the code; the tracked-imports failure is cleared by IMP-05 |
| API-04 | REQ-008 | Whole `test:integration` | Reused | IMP-06 at `ce87e38d4a`, plus IMP-07 for the one test `690eaaed10` changed | `690eaaed10` changed only that test file |
| API-05 | REQ-008 | Whole server E2E suite under `env -i` | Reused | IMP-10 at `690eaaed10` | Same code; `env -i` with a temp `HOME` as TESTING.md says; the one hook timeout (`gemini-3-8-catalog-http` `afterAll` under load) was rerun alone and passed |
| API-06 | TESTING.md "Both typechecks", web guards | Typechecks | Reused | IMP-08, IMP-09 | Same commit |
| API-07 | REQ-008 | Search of the gated suites | Reused | IMP-11 | Same commit. The gated suites it names that drive the changed paths are run below (G-*) |
| CMR-01 | AC-001, AC-003, AC-004, AC-005, AC-008; REQ-002, REQ-007; SCN-001, SCN-002, RX-01 | Built server, real restart, real stdio MCP server held at start, scripted AGY | Durable | New gated suite (below): a run calls the configured tool → SIGTERM → start with the MCP server held → the run is restored → its input in the window (`LIST_TOOLS`: tool absent; no notice; the seen record keeps the tool; the load not finished) → a new run R2 in the window → release → the load completes → R1 `LIST_TOOLS` lists the tool with no notice, and the call works → R2 hears "Now available" and the call works | The real start order, the background load and the restore can only be proven on the built server |
| CMR-02 | AC-004 alternate; REQ-003 | Same, with the server failing after the hold | Durable | SIGTERM → start, held, then fail → R1 input in the window: no notice, the record keeps the tool → release → R1 input: "No longer available: <tool>.", the record without it | A confirmed removal after settling, through the real loader's failure path |
| CMR-03 | AC-002, AC-007; REQ-001, REQ-004, REQ-006; SCN-003 | GraphQL re-discovery on a running agent | Durable | Re-discover after the failure → "Now available"; re-discover again with no list change → no notice, and the call works | The user's re-discovery path through the real mutation |
| CMR-04 | AC-006; REQ-005; SCN-005 | GraphQL configure (disabled) and delete | Durable | Disable → "No longer available", tool absent from `LIST_TOOLS` → enable plus discover → "Now available" → delete → "No longer available" | Disable and delete through the real mutations |
| CMR-05 | REQ-003; SC-05 (RSK-001) | Definition save during a held re-discovery | Durable | Re-discovery held → definition save removing `list_projects` → R1 input in the window: no "No longer available", the record keeps both names → release → R1 input: "No longer available: list_projects." only | The removal is held until settled, on the real server |
| CMR-BASE | Validity of the new suite | The new suite on a build of the base `262545ca43` | Durable (same file) | The same command in a detached base worktree | A regression test must fail on the code that had the defect |
| CMR-01-CLAUDE | AC-001, AC-003, AC-004, AC-005 on Claude (applies at once) | Built server, the real `claude` CLI (vault key, api-key mode, haiku) | Durable (live gate) | CMR-01 with natural-language turns: in the window "Reply only OK" (no notice); after the load the model calls the tool (a successful `tool_call` entry); R2 hears "Now available" and the call works | Real runtime acceptance of the re-resolved list after a restart |
| CMR-01-CODEX | Same, on Codex (next turn start) | Built server, real `codex` app-server (`gpt-6.1-terra`) | Durable (live gate) | As CMR-01-CLAUDE | Codex takes the new list only at its next turn start (reopen) |
| G-01 | REQ-007; DS-006 posts nothing | Gated built-server restarts, native (scripted LM) | Existing Test | `RUN_RUNNING_RUNS_E2E=1 … vitest run tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts` | Restored runs are now re-resolved at tracking: they must still post nothing |
| G-02 | Same, with the model's exact input | Gated built-server restarts (native, AGY) | Existing Test | `RUN_RESTART_REMINDER_E2E=1 ANTIGRAVITY_CLI_COMMAND=… vitest run tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts` | A stray tool notice would show in the model's exact input |
| G-03 | DS-006 on AGY | Gated, AGY scripted | Existing Test | `RUN_AGY_FAILURE_E2E=1 … running-runs-external-runtimes.e2e.test.ts` (AGY part) | Conversation unchanged by the restore |
| G-04 | Configured MCP through `replaceForRun` | Gated, AGY scripted, in-process | Existing Test | `RUN_AGY_FAILURE_E2E=1 … mcp-run-session-cleanup.e2e.test.ts` | Configured stdio MCP tools on runs |
| G-05 | Changed AGY apply path | Gated, AGY scripted | Existing Test | `RUN_AGY_FAILURE_E2E=1 … personal-tools-in-runs.e2e.test.ts` | A running agent takes a tool change |
| G-06 | Configured MCP across runtimes (AGY part) | Gated, AGY scripted | Existing Test | `RUN_AGY_FAILURE_E2E=1 … mcp-runtime-tool-matrix.e2e.test.ts`, `mcp-http-auth-agent-tool-call.e2e.test.ts`; on a red, the same on the base build | Known base reds; this separates a change-caused failure from the base |
| LTU-CLAUDE | BEH-004 on Claude (changed backend) | Gated live, in-process | Existing Test | `RUN_LIVE_TOOL_LIST_E2E=1 LIVE_TOOL_LIST_RUNTIME=claude_agent_sdk LIVE_TOOL_LIST_MODEL=<haiku>` with the vault, a throwaway `CLAUDE_CONFIG_DIR` and api-key mode | A real runtime takes add and remove through the new always-re-resolve path |
| LTU-CODEX | BEH-004 on Codex (reopen at turn start) | Gated live | Existing Test | `… LIVE_TOOL_LIST_RUNTIME=codex_app_server LIVE_TOOL_LIST_MODEL=gpt-6.1-terra`, throwaway `CODEX_HOME` | Same |
| LTU-NATIVE | BEH-004 on native (instances rebuilt and kept) | Gated live | Existing Test | `… LIVE_TOOL_LIST_RUNTIME=autobyteus` with a cheap vault model | Native now rebuilds on every pass |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| CMR-01…CMR-05, CMR-01-CLAUDE, CMR-01-CODEX | `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` (gates: `RUN_AGY_FAILURE_E2E` for the scripted cases; `RUN_CLAUDE_E2E` and `RUN_CODEX_E2E` for the live ones) | No test runs the real startup load after a real restore. The integration test drives the signal by hand. The founder's defect lived exactly in that start order and timing, so a regression there would pass every other layer |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- **Startup order and commands:**
  1. Install and build (one heavy run at a time, gated on `uptime`).
  2. Each gated file runs alone, under `env -i PATH HOME=<temp or real HOME for CLI discovery> USER LOGNAME TMPDIR` plus its gate.
- **Environment choices:**
  - AGY: scripted (`AGY_FAKE_CASE=linked_skills`), with its own `HOME`;
  - Claude: throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, the vault through `testVaultSetting`;
  - Codex: throwaway `CODEX_HOME` with a link to `auth.json`.
- **Readiness:** the restore summary line, `isActive`, and the MCP registration completion line in the server log.
- **Seed data:** everything is created through GraphQL on the test node.
- **Evidence to capture:**
  - per case: the replies, the notices (history entries from `system.tool_list_update_notifier`) and the seen records;
  - the server log lines (restore summary, MCP registration completion) as JSON under `evidence/` (`CMR_E2E_EVIDENCE_DIR`), with paths replaced by a placeholder;
  - vitest output logs.
- **Owned processes and temporary state:**
  - built-server children (stopped by the suite);
  - runtime roots (removed by the suite);
  - the install and build output in my worktree.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| ACP (Grok, DeepSeek harness) on a real CLI | ACP's next-turn reopen is the same mechanism as Codex. IMP-10 proves it with the scripted ACP agent (`tool-list-reopen-failure.e2e.test.ts`, ungated) and the unit test `acp-tool-list-reopen`. A live Grok run spends the user's Grok plan and adds nothing to the Codex proof | Low | No | None |
| A busy run's immediate delivery (AR-001 c) on a real runtime | Proven by integration (IMP-03). A scripted turn ends at once, so the timing a busy run needs cannot be produced without contrived holds | Low | No | None |
| The Tools page UI itself | No web change; the page calls the same three mutations the suite calls (`mcpServerMutations.ts`). The card rendering was proven by autobyteus-324 TLU-001 | Low | No | None |

## Ambiguities Or Reroute Triggers

None at planning time.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one new gated suite)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: test code goes in its own commit on `codex/tool-list-vanished-tools-741-api-e2e`, for the branch owner to cherry-pick.
