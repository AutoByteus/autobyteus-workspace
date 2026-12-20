# Investigation Notes · autobyteus-139 (Task 98 Round 29) · mcp-gateway-routes-to-api

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/mcp-gateway-routes-to-api`, branch `codex/mcp-gateway-routes-to-api`, created right after `git fetch origin personal` from origin/personal `fc9a8c2d015e12302a2170f15dfe9cd009eb42e8` (includes Round 28 and autobyteus-137).
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md, repository `DESIGN.md` (rules 11, 12), `TESTING.md`. Precedents: Rounds 27 and 28 (a file moved to its owner; whole-file and whole-folder dead-code checks; untouched siblings → follow-up).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide, same approach, slowly and steady"); 2026-12-16: "Let's continue".
- **Task autobyteus-139** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (verbatim, with SD-01 attached). Done when: merged on personal, verified with my gates, cleaned up, follow-ups recorded; no release (hold until #882 merges). The Project Task Manager recorded the suggested later "dead-exports sweep" round on the Task as a candidate, timing my call. My run cannot read part Tasks; the text is as pasted (2026-12-20).

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **The pair.** mcp-gateway → api: 3 lines, all in `S/src/mcp-gateway/mcp-gateway-routes.ts`: `:16` `logRequestRefusal` from `../api/security/request-refusal.js`, `:21` `getNodeBrowserAccess` from `../api/security/node-browser-access.js`, `:22–25` `createToolEndpointOriginPolicy`, `type RequestOriginPolicy` from `../api/security/remote-access-request-origin.js`. No other mcp-gateway file imports api. api → mcp-gateway: `S/src/api/rest/mcp-gateway-token.ts:2–5` (the owner REST route of the gateway token, registered inside `registerRestRoutes`, `api/rest/index.ts:30`, `:68`). | grep, rank scan |
| E2 | **The file.** `mcp-gateway-routes.ts` (198 lines) exports only `registerMcpGatewayRoutes(app, deps)`, which registers `/mcp/gateway` (`MCP_GATEWAY_ROUTE`) on the Fastify app: MCP Streamable HTTP request handling (method and content-type checks, protocol version, access gate, origin policy, refusal logging, JSON-RPC dispatch through the method dispatcher and result mapper). Its other imports are its mcp-gateway siblings: `./mcp-gateway-http-helpers.js` (:2–10), `./mcp-gateway-result-mapper.js` (:11–14), `type … from "./mcp-gateway-access.js"` (:15), `./mcp-gateway-method-dispatcher.js` (:17–20). | Read |
| E3 | **Route registration on the main server** (`S/src/compositions/build-studio-server.ts`): `registerRemoteAccessHostGate` (:18, `api/security`), `registerNodeAccessPlugin` (:19, `api/security`), `registerMobileWebStaticRoutes` (:21, `api/static`), `registerRestRoutes` (:22, `api/rest`), `registerWebsocketRoutes` (:23, `api/websocket`), `registerGraphql` (:24, `api/graphql`) all come from `api/`; `registerMcpGatewayRoutes` (:17, called :394) is the only one from a feature module. | Read |
| E4 | **The owner.** `S/src/api/` holds the HTTP entry points by protocol: `graphql/`, `rest/`, `websocket/`, `static/`, plus `security/` (the gates they share) and `fastify-runtime-config.ts`. An MCP Streamable HTTP endpoint is one more protocol surface; `api/mcp/` follows that layout. mcp-gateway keeps the protocol's logic (dispatcher, catalog, executor, result mapper, access gate, token service); the route-only HTTP helpers go with the routes (E14, SR-003). | Read (`ls`) |
| E5 | **Users of the file:** `S/src/compositions/build-studio-server.ts:17`; `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts:15`; `S/tests/unit/remote-access/remote-access-host-gate.test.ts:15` (dynamic `import()`). No `vi.mock` of its path. | grep |
| E6 | **Measured on this base** (evidence/SD-01-measure.log, throwaway worktree on `fc9a8c2d01`): `check.mjs --ticket` → server d1 83/666/65 → 83/665/64; d2 109 and d3 129 unchanged; totals 79→78, 221, 255; 0 new pairs; gone: `api <-> mcp-gateway` (d1). Review: 1 entry per depth 2 and 3, "enlarged or merged … members that were in no cyclic group: api/mcp", with edges api/mcp → api/security (the file's :16/:21/:25), api/mcp → mcp-gateway (its sibling imports), compositions → api/mcp (:17). Variant `src/api/mcp-gateway-routes.ts` (api root): same totals, same kind of entry (the api root node joins). | Run (SD-01) |
| E7 | Typecheck production 0; tests 848 in 275 = baseline, PASS. Declaration emit: no error. | Run (SD-01) |
| E8 | **Emitted JavaScript** (`ts.transpileModule`, `module: ESNext`, comments removed): the moved file differs from the base only in its 6 runtime import specifiers (the `import type` line is erased); `build-studio-server.ts` only in line 17's specifier. | Run (SD-01) |
| E9 | **Tests, by path** (every test file importing a touched source file), all under S: `tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts`, `tests/unit/compositions/studio-application-profile-order.test.ts`, `tests/unit/compositions/studio-file-watch-exit.test.ts`, `tests/unit/compositions/studio-preclose-order.test.ts`, `tests/unit/migrations/server-runtime-app-data-migration-gate.test.ts`, `tests/unit/remote-access/remote-access-host-gate.test.ts`: 6 files, 35 tests passed. Through the studio server's `/mcp/gateway` (via `tests/e2e/helpers/studio-runtime-test-server.ts`, which imports build-studio-server): `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` passed; `tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts` failed `TEST_SERVER_BUILD_REQUIRED` (it needs a built server; environment cause in the throwaway worktree). | Run (SD-01) |
| E10 | **No build input:** relative paths only; no workspace-package import, script, config, `docker/**` or workflow; `git grep` of the file's path outside `tickets/` and `test-results/` finds only E5's users and a docs line naming the integration test (`docs/modules/mcp_server_management.md:287`, unchanged: the test stays). DESIGN.md rule 12 not triggered. | git grep |
| E11 | **Docs.** `S/docs/modules/mcp_gateway.md:29–34` "TS Source": `- \`src/mcp-gateway\`` (:31) and `- route registration in \`src/server-runtime.ts\`` (:32). The second is stale on the base: registration is `compositions/build-studio-server.ts:394`. | Read, grep |
| E12 | **Whole-folder dead-code check** (every file of `src/api/mcp`, `src/mcp-gateway`, `src/compositions`; `grep -oE "^export …"` then `grep -rlw` over S/src and S/tests excluding the file): the moved file's only export has users (E5); `build-studio-server.ts` has no unused export. Untouched siblings: `src/mcp-gateway`: `mcp-gateway-access.ts` `McpGatewayAccessDecision`; `mcp-gateway-method-dispatcher.ts` `MCP_GATEWAY_SERVER_NAME`, `McpGatewayDispatchResult`, `McpGatewayMethodDispatchInput`; `mcp-gateway-token-service.ts` `MCP_GATEWAY_TOKEN_ENV_VAR`, `McpGatewayTokenSource`, `McpGatewayToken`; `mcp-gateway-tool-catalog.ts` `McpGatewayToolDefinition`, `McpGatewayToolResolution`; `mcp-gateway-tool-executor.ts` `ExecuteMcpGatewayToolCallInput` (10 exports used only in their file); dead functions called by nothing: `resetMcpGatewayMethodDispatcherForTests` (`mcp-gateway-method-dispatcher.ts:193`), `resetMcpGatewayToolCatalogForTests` (`mcp-gateway-tool-catalog.ts:76`), `resetMcpGatewayToolExecutorForTests` (`mcp-gateway-tool-executor.ts:49`); `src/compositions`: `collaboration-composition.ts` `TaskSide`, `late-application-host.ts` `LateApplicationHost`, `live-agent-root-of.ts` `StandaloneMemoryDirs`, `restart-resume-composition.ts` `RunningRunsRestart`. → FU-001. | grep (SD-01) |
| E13 | **Requirement-change test** (restated SR-003): a change to the MCP protocol's methods, results or tool catalog touches mcp-gateway only; a change to how the endpoint is exposed over HTTP (path, allowed methods, CORS headers, content and accept checks, admission order, origin policy, refusal logging) touches `api/mcp` and api/security only; a change to how the gateway token is read from a request touches `mcp-gateway-access.ts` only. | Analysis |
| E14 | **The HTTP helpers** (SR-003; ARCH-REV-001 AR-001): `S/src/mcp-gateway/mcp-gateway-http-helpers.ts` (55 lines, imports only Fastify types) exports 8 functions. `handleGatewayOptions` (preflight, CORS), `sendGatewayMethodNotAllowed` (405 with `allow`), `sendGatewayHttpError`, `isSupportedGatewayRouteMethod`, `isGatewayJsonContentType`, `accepts` are used only by the routes file; private `ALLOWED_METHODS` (:3) and `applyCorsHeaders` (:48) serve them. `readSingleHeader` (:23) is used by the routes (:118, :128), by `accepts` and `handleGatewayOptions`, and by `mcp-gateway-access.ts:32`; `extractBearerToken` (:28) only by the access gate (:32). No test imports the file. Revised trial (evidence/SD-02-revised-measure.log): same graph result (79→78, 2 review entries of the same kind), typecheck baseline, declaration emit clean, emitted-JS diffs as AC-002, 7 test files 39 tests passed (the 6 of E9 and the token e2e). | Read, grep, run (SD-02) |
| E15 | **Found along the way:** agent-tools' MCP endpoint keeps its own copies of the same HTTP helpers: `S/src/agent-tools/mcp/agent-tools-mcp-http-gate.ts` (`sendHttpError`, `readSingleHeader` :48, `isSupportedRouteMethod`, `isJsonContentType`, `accepts`, `applyCorsHeaders` :87), and a stricter private `readSingleHeader` in `agent-tools-mcp-local-access.ts:43` (a repeated header reads as absent). Not touched by this round → FU-002. | grep, Read (SD-02) |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Candidates, variants, trial diff, cycle check with review block and disposition, ES-module emitted JS, typecheck, declaration emit, tests listed by path, whole-folder dead-code check, docs | Evidence only (first proposal) |
| `evidence/SD-02-revised-measure.log` | SR-003 trial: diff, cycle check with its 2 review entries, typecheck, declaration emit, ES-module emitted JS as unified diffs, export check of the changed files, 7 test files, the agent-tools duplication grep | Evidence only (current cut) |

## Assumptions, Unknowns And Risks

- None. A file move with identical emitted JS apart from specifiers (E8).

## Requirement Implications

- One file moved; 1 source importer, 2 tests and 1 docs block updated.

## Notes For Architecture Design

- A piece in the wrong module (design principle 11): an HTTP entry point kept in a feature module, which therefore reaches into api for the gates every HTTP route shares. It moves to the HTTP layer; the protocol logic stays.
