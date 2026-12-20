# Investigation Notes · autobyteus-141 (Task 98 Round 31) · dead-exports-sweep-1

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-1`, branch `codex/dead-exports-sweep-1`, created right after `git fetch origin personal` from origin/personal `4452aedf72b287adb90d2fb36a465a7dfbedc974` (includes Round 30).
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, ticket-scope.md, design-principles.md (17: no dead code), repository `DESIGN.md` (rule 11: production keeps nothing only tests use; rule 12), `TESTING.md`. Sources of the items: `tickets/done/host-name-rule-owner/follow-ups.md` FU-003 (Round 27), `tickets/done/address-helpers-owner/follow-ups.md` FU-002 (Round 28), `tickets/done/mcp-gateway-routes-to-api/follow-ups.md` FU-001 (Round 29).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide … follow the same approach and do it slowly and steady").
- **Task autobyteus-141** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (pasted verbatim 2026-12-20; log attached, copied here as evidence/SD-01-measure.log). Done when: merged on personal; verified (typecheck at baseline, the 26 test files green apart from the two container-environment failures, cycle counts re-measured); ticket and worktree cleaned; follow-ups recorded. The Project Task Manager asks for the receipt and the follow-ups file at merge.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **Why this round.** The rank scan on this base (SD-01 "Why now") finds no remaining depth-1 pair cut by moving one file: each 1-edge pair needs a design change (credential alias names in config's generic-settings policy; the central server-settings registry; a singleton default in skills; file-explorer and workspaces' path rules; work-journal file names in agent-memory; a duplicated result validation in the application worker; AgentLaunchConfiguration's 31+ importers). | rank scan, reads (SD-01) |
| E2 | **Round 27 FU-003, 13 declarations** in `S/src/node-access/`, each used in its file and nowhere else in S/src or S/tests (`git grep -lw`): `domain/access-code.ts:12` `AccessCodeFields`; `domain/client-address.ts:3` `NormalizedClientAddress`; `domain/node-access-refusal.ts:5` `NodeAccessRefusalCode`, `:26` `HeldBackRefusalCode`; `launch-credential-intake.ts:8` `LAUNCH_OWNER_CREDENTIAL_ENV_VAR`; `node-access-cli-command.ts:4` `NODE_ACCESS_CLI_USAGE`; `services/access-code-service.ts:14` `CreatedAccessCode`; `services/local-control-socket.ts:20` `ACCESS_CODE_REQUEST`, `:23` `AccessCodeParts`, `:29` `LocalControlSocketPath`; `services/owner-credential-service.ts:19` `OWNER_CREDENTIAL_PREFIX`, `:26` `OwnerCredentialSummary`, `:36` `OwnerControllerSummary`. Outside S: only `autobyteus-web/utils/accessCode.ts:11` and `autobyteus-web/stores/thisNodeAccessStore.ts:15`, the web's own declarations of `AccessCodeFields` and `CreatedAccessCode` (no import of the server's). | git grep (SD-01) |
| E3 | **Round 28 FU-002** in `S/src/memory-sync/hub/`: `imported-memory-explorer-adapter.ts` (9 lines, 2 exported functions `createImportedAgentMemoryExplorerService`, `createImportedTeamMemoryExplorerService`) is imported by nothing; its path appears nowhere outside `tickets/` and `test-results/` build logs. `memory-hub-connection-info-service.ts:6` `MemoryHubConnectionInfo` and `:32` `MemoryHubConnectionInfoService` are used only in their file (readers use `getMemoryHubConnectionInfoService`, :54). | git grep (SD-01) |
| E4 | **Round 29 FU-001** in `S/src/mcp-gateway/`: `mcp-gateway-method-dispatcher.ts:16` `MCP_GATEWAY_SERVER_NAME`, `:18` `McpGatewayDispatchResult`, `:22` `McpGatewayMethodDispatchInput`; `mcp-gateway-token-service.ts:5` `MCP_GATEWAY_TOKEN_ENV_VAR`, `:9` `McpGatewayTokenSource`, `:11` `McpGatewayToken`; `mcp-gateway-tool-catalog.ts:6` `McpGatewayToolDefinition`, `:12` `McpGatewayToolResolution`; `mcp-gateway-tool-executor.ts:9` `ExecuteMcpGatewayToolCallInput`: used only in their file. Dead functions, called by nothing: `resetMcpGatewayMethodDispatcherForTests` (`mcp-gateway-method-dispatcher.ts:193–196`), `resetMcpGatewayToolCatalogForTests` (`mcp-gateway-tool-catalog.ts:76–79`), `resetMcpGatewayToolExecutorForTests` (`mcp-gateway-tool-executor.ts:49–52`). In `S/src/compositions/`: `collaboration-composition.ts:118` `TaskSide`, `late-application-host.ts:9` `LateApplicationHost`, `live-agent-root-of.ts:60` `StandaloneMemoryDirs`, `restart-resume-composition.ts:22` `RunningRunsRestart`: used only in their file. | git grep (SD-01) |
| E5 | **Found in measurement:** the static `resetInstance()` of `McpGatewayMethodDispatcher` (:44–46), `McpGatewayToolCatalog` (:29–31) and `McpGatewayToolExecutor` (:25–27) are called only by the three dead functions of E4 (no test, no other source), so they are dead with them. Each class keeps its `instance` field and `getInstance()`. | git grep (SD-01) |
| E6 | **Measured** (SD-01, throwaway worktree `/tmp/exp-r31` on `4452aedf72`): server files 2397 → 2396; d1 83/664/63 → 83/663/62; d2 306/1963/109 → 306/1961/108; d3 398/2513/129 → 398/2511/128; totals 77→76, 221→220, 255→254; 0 new pairs; gone: `agent-memory <-> memory-sync` (d1), `agent-memory/services <-> memory-sync/hub` (d2, d3): the dead file was memory-sync's only import of agent-memory; **review: no finding**. | run (SD-01) |
| E7 | **Typecheck and declaration emit** (SD-01): production 0; tests 845 in 274 (baseline 845 in 274); PASS. Declaration emit exit 0. | run (SD-01) |
| E8 | **Emitted JavaScript** (SD-01, per modified file, unified diff): the 4 compositions files, 4 node-access files (`access-code.ts`, `client-address.ts`, `node-access-refusal.ts`, `access-code-service.ts`) and `mcp-gateway-tool-executor.ts`'s type drop emit identically; `export` removed from the 6 constants (`MCP_GATEWAY_SERVER_NAME`, `MCP_GATEWAY_TOKEN_ENV_VAR`, `LAUNCH_OWNER_CREDENTIAL_ENV_VAR`, `NODE_ACCESS_CLI_USAGE`, `ACCESS_CODE_REQUEST`, `OWNER_CREDENTIAL_PREFIX`) and the class `MemoryHubConnectionInfoService` (values and bodies unchanged); the 3 reset functions and 3 `resetInstance` methods removed. No other line differs. (The proposal's "7 constants" was a miscount: 6 constants and 1 class.) | run (SD-01) |
| E9 | **Whole-file check after the cut** (every touched file): no export without an outside user. Exports whose only outside users are tests: `MCP_GATEWAY_EXECUTION_SCOPE_ID`, `ACCESS_CODE_PREFIX`, `localControlSocketPath`, `LAUNCH_CREDENTIAL_ID`: production values used in their files that tests assert against (kept: tests follow the code). `resetMemoryHubConnectionInfoServiceForTests` (`memory-hub-connection-info-service.ts:59`) is a `…ForTests` hook, one of the pattern of Round 27 FU-002 (open; autobyteus-135): not this round. | grep (SD-01) |
| E10 | **Tests** (SD-01): every unit, integration and architecture test file importing a touched file (22) plus 4 e2e suites (`tests/e2e/node-access/node-access-model.e2e.test.ts`, `tests/e2e/memory-sync/memory-sync-api.e2e.test.ts`, `tests/e2e/projects/projects/projects-graphql.e2e.test.ts`, `tests/e2e/projects/projects/project-task-boundaries.e2e.test.ts`): 26 files, 280 passed, 2 failed. The 2 (`node-access-model.e2e` NAS-07/NAS-11 and NAS-29) fail identically on the base, also in the clean environment its header prescribes. | run on trial and base (SD-01) |
| E11 | **Cause of E10's 2 failures:** `S/src/node-access/services/network-admission.ts:111` `return snapshot.runsInContainer;`: by the contract (`S/docs/design/node_access_model.md:118`, NA-4) a node in a container admits every arrival. This host is a container (`/.dockerenv`, read by `S/src/server-addressing/runs-in-container.ts` through `remote-access/services/node-network-service.ts`), so `203.0.113.9` is admitted (200) and NAS-29's refusal line is missing. The suite assumes a node not in a container. Environment → FU-001. The flag's doc comment (`runs-in-container.ts`: "It decides only the loopback hint, never a request") is stale since NA-4 → FU-002. | Read, run (SD-01) |
| E12 | **Build inputs and docs:** none of the removed names or the deleted path appears in `docker/`, `scripts/`, any `package.json` or `.md` outside `tickets/`. DESIGN.md rule 12 not triggered. | git grep |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Why now, item re-verification, trial diff, cycle check, typecheck, declaration emit, emitted JS per file, whole-file check, tests on trial and base, the container cause | Evidence only |

## Assumptions, Unknowns And Risks

- None. Deletions of code nothing uses and `export` keywords nothing imports; typecheck proves no user remains.

## Requirement Implications

- 17 files edited, 1 deleted; no behaviour change.

## Notes For Architecture Design

- Dead code (principle 17, rule 11) recorded by three earlier rounds as follow-ups of untouched files; this round consumes those three lists only.
