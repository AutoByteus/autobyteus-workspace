# Implementation handoff · autobyteus-139 · Round 29

## IR-001 · Design Impact · DI-001

- Initial intake: [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution history](solution-revision-record.md) SR-001–003, [design](design-spec.md), [solution handoff](solution-handoff.md), [architecture review](design-review-report.md) and [review history](architecture-review-revision-record.md) ARCH-REV-001 → ARCH-REV-002 Pass. [Implementation history](implementation-revision-record.md). CRR, API-REV, DR, triggering rework: N/A.
- **Small / Low** retained per design classification. Route: Solution Designer before source changes. The dependency-direction refactor is still needed. The removal plan conflicts with the Scope Guardrail now that the gate is touched.
- UC-001 / REQ-001: SR-003 step 3 moves two header functions into `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-access.ts`. Unlike SR-002, this is no longer an untouched sibling. Yet **Out Of Scope**, DEC-005, E12 and [FU-001](follow-ups.md) defer its dead `McpGatewayAccessDecision` export, which the removal plan expressly leaves. Principle 17 and shared ticket-scope require removal in a touched file.
- UC-002 / REQ-002: keep the type itself (return type of `validateRequest`), remove only its `export ` under a revised step 3. This is type-only; retain the JS comparison and declaration emit check. Reduce FU-001 to untouched siblings; FU-002 unaffected. No change to behavior, persistence, route policy or classification proposed.
- Scope respected. No code change, shim, frontend, data transition, base merge or direct-route self-review. AC-001–003, tests and gates not run on an implementation: awaiting scope correction. Independent Code Review still required after implementation (DEC-006).

## Checks run

| ID | Command / commit / environment | Scope | Result | Evidence |
| --- | --- | --- | --- | --- |
| IMP-01 | git grep for type and module path, package manifest inspection; 9714fcdab6, Linux arm64, Node 22.23.5 | UC-001, step 3 | Confirms DI-001: 2 type references, both local. Three named module import sites, no barrel or consumer of the type. Private server; erased type, not a dynamic entry point. | [Search and SD-02 corroboration](evidence/IMP-01-access-export.log) |

## Test Impact Plan · IR-002 · before code

Basis: [SR-004](solution-revision-record.md) at 2ebfca107a and [ARCH-REV-003](design-review-report.md) at 94b7ba4f7d, against fc9a8c2d01. No source changes between IMP-01 and intake: its local-only finding stands. The trial diffs aren't the implementation commit. S = `autobyteus-server-ts`.

Read TEST-CATALOG.md; enumerated with `pnpm test-catalog:files mcp-and-tool-lists remote-access node-access server-lifecycle migrations projects remote-collaboration app-runtime agent-tools others`. Searched across tests and fixtures (including gated ones) for /mcp/gateway, MCP_GATEWAY_TOKEN_REQUIRED, McpGatewayAccess*, registerMcpGatewayRoutes, the route/helper/access module paths, build-studio-server, readSingleHeader, extractBearerToken and the local alias. No additional import users of the two moved files. No route, test location, exposure list, permission or bootstrap changes.

| Scope / criteria | Coverage decision |
| --- | --- |
| UC-001 / AC-001 | Keep ticket cycle check after committing, compare both reviewed edges groups with SD-02. Check no reverse import, old path or alias, git rename history, exports and changed-file scope. |
| UC-002 / AC-002 | Compare four emitted ESM diffs against SD-02 and verify header bodies and SR-004 type erasure. Check actual declaration emit for the local alias. Both TS gates, catalog, licensing, artifact and secret checks. Rule 12 not triggered (only relative imports). |
| mcp-and-tool-lists, remote-access / AC-003 | Update **only** the static import in mcp-gateway-routes.integration (stdio, SDK negotiation, token/network refusals) and dynamic import in remote-access-host-gate (Host check precedes gateway). Keep paths and assertions. Keep token E2E (NAS-25, wrong/absent/owner vs real gateway credential, no secret logging) and redirect/transport E2E on built server (real call through /mcp/gateway). No new behavior: no cases added, replaced or removed. |
| server-lifecycle and migrations / AC-003 | Keep E9's studio-application-profile-order, studio-file-watch-exit, studio-preclose-order and server-runtime-app-data-migration-gate: Studio composition loads/mocks unchanged. Keep studio-server-http-contract.integration for OPTIONS, CORS, origin and POST. |
| node-access, app-runtime, agent-tools | Keep node-route-permissions for tool endpoint classification and studio-agent-tools-listener.integration for separate listener, token refusal and ping. Token storage, REST, agent-tools, catalog and protocol logic unchanged. |
| others (always), build-release | Rerun tests/architecture (source moved; includes composition, credential and import guards). Track known NAS-80 missing test separately (827 B). Keep unchanged helper/guard coverage; API/E2E owns remaining once-per-ticket checks. |
| Catalog cross-feature rule 9 | Also considered projects, remote-collaboration, app-runtime: composition import path only, same buildStudioServer export, order and dependency arguments. Project and Codex fixtures access the unchanged build-studio-server output. No change to project mutation, remote startup, apps or migration execution. |
| Remaining hits and groups | Keep existing tests unchanged. Additional remote-access origin E2E overlaps Host + Studio CORS; API/E2E can check combined path. Vault/auth, process cleanup and live GitHub MCP use the same gateway; no change to proxy, sessions, remote services or secrets. Web panel shows the same URL. Claude/context hits are comments. No new caller inputs or shared harness changes: no whole-server, live provider, browser, runtime, CLI, UI, device, persistence, release or unrelated feature suites for this move. |

One heavy job at a time; clean environment and private loopback for all server runs. E2E validation and sign-off belong to API/E2E.
