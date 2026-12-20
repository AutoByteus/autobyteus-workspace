# Design Spec · Round 29 · The MCP gateway's HTTP routes move to api

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised SR-003 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–007). Task autobyteus-139.
- Evidence: investigation-notes.md E1–E16. Design: SR-002; revised SR-003 for ARCH-REV-001 (AR-001 Design Impact, AR-002 wording); SR-004 for implementation's DI-001, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md` (rule 12 checked: not triggered, E10), ticket-scope.md; precedents Rounds 27 and 28 (a file moved to its owner).

## Current-State Read

- `/mcp/gateway`'s HTTP routes live in `mcp-gateway/`, and are the only main-server routes registered from a feature module (E3); to apply the gates every HTTP route shares, they import three `api/security` helpers, mcp-gateway's only imports of api (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two files moved together; two one-line helper functions move, bodies unchanged, into the access gate; 3 one-line import paths; 2 docs lines (21 insertions, 22 deletions in source and tests, SD-02).
- **architectural_risk: Low.** Emitted JS differs only in imports and in where the two functions are defined (AC-002, SD-02); nothing stored; no build input (E10).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E2, E5 | mcp-gateway-routes.ts; its users | The only api imports; one export, 3 users | Move the file |
| E3, E4, E13 | build-studio-server.ts:17–24; api/ layout | Every other route comes from api; folders by protocol | Owner: api/mcp (DEC-002) |
| E6–E9 | SD-01 | First proposal: pair gone; typecheck baseline; JS specifiers only; tests pass | Shape of the move |
| E14 | mcp-gateway-http-helpers.ts; SD-02 | 6 of 8 helpers route-only; 2 shared with the access gate; revised trial: pair gone, 2 review entries (d2, d3), typecheck baseline, JS diffs as AC-002, 7 files 39 tests pass | Move the route-only helpers too; the 2 shared ones to the gate (DEC-007) |
| E15 | agent-tools/mcp | Parallel copies of the same helpers | FU-002 |
| E11 | mcp_gateway.md:31–32 | Stale registration line | Correct it |
| E12, E16 | whole-folder check; IMP-01, SD-03 | Dead code in untouched siblings, and one dead export in the now-touched access gate | Access gate's export removed here; the rest FU-001 (DEC-005) |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

1. `git mv autobyteus-server-ts/src/mcp-gateway/mcp-gateway-routes.ts autobyteus-server-ts/src/api/mcp/mcp-gateway-routes.ts`; in it, only the imports change:
   - the helpers import (`:2–10`) keeps `"./mcp-gateway-http-helpers.js"` (both files move) and drops `readSingleHeader`;
   - `:14` `"./mcp-gateway-result-mapper.js"`, `:20` `"./mcp-gateway-method-dispatcher.js"` → `"../../mcp-gateway/<same file>"`;
   - `:15` becomes `import { readSingleHeader, type McpGatewayAccessGate, type McpGatewayAccessRefusal } from "../../mcp-gateway/mcp-gateway-access.js";`;
   - `:16` `"../api/security/request-refusal.js"`, `:21` `"../api/security/node-browser-access.js"`, `:25` `"../api/security/remote-access-request-origin.js"` → `"../security/<same file>"`.
2. (SR-003) `git mv autobyteus-server-ts/src/mcp-gateway/mcp-gateway-http-helpers.ts autobyteus-server-ts/src/api/mcp/mcp-gateway-http-helpers.ts`; in it:
   - add `import { readSingleHeader } from "../../mcp-gateway/mcp-gateway-access.js";` after the Fastify type import;
   - delete `readSingleHeader` (:23–26) and `extractBearerToken` (:28–32); the other 6 exports, `ALLOWED_METHODS` and `applyCorsHeaders` unchanged.
3. (SR-003) `S/src/mcp-gateway/mcp-gateway-access.ts`: delete `import { extractBearerToken, readSingleHeader } from "./mcp-gateway-http-helpers.js";` and, after the `McpGatewayTokenService` type import, add the two functions with their bodies unchanged: `export const readSingleHeader` and `const extractBearerToken` (module-private; only the gate uses it). (SR-004) At `:15`, `export type McpGatewayAccessDecision = …` becomes `type McpGatewayAccessDecision = …`; the type stays (E16).
4. Users:
   - `S/src/compositions/build-studio-server.ts:17`: `"../mcp-gateway/mcp-gateway-routes.js"` → `"../api/mcp/mcp-gateway-routes.js"`;
   - `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts:15` and `S/tests/unit/remote-access/remote-access-host-gate.test.ts:15`: `"../../../src/mcp-gateway/mcp-gateway-routes.js"` → `"../../../src/api/mcp/mcp-gateway-routes.js"`.
5. `S/docs/modules/mcp_gateway.md` "TS Source": keep `- \`src/mcp-gateway\`` and replace `- route registration in \`src/server-runtime.ts\`` with `- the \`/mcp/gateway\` HTTP routes in \`src/api/mcp/mcp-gateway-routes.ts\`, registered by \`src/compositions/build-studio-server.ts\``.

- The exact trial diff (steps 1–4) is in `evidence/SD-02-revised-measure.log` (SD-01 holds the first proposal's).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/mcp-gateway/mcp-gateway-routes.ts` → `S/src/api/mcp/mcp-gateway-routes.ts` | Rename; import lines only (step 1) | REQ-001 |
| `S/src/mcp-gateway/mcp-gateway-http-helpers.ts` → `S/src/api/mcp/mcp-gateway-http-helpers.ts` | Rename; one import added, two functions removed (step 2) | REQ-001, DEC-007 |
| `S/src/mcp-gateway/mcp-gateway-access.ts` | Helpers import replaced by the two functions; `McpGatewayAccessDecision` no longer exported (step 3) | REQ-001, DEC-007, DEC-005 |
| `S/src/compositions/build-studio-server.ts` | Import path (:17) | REQ-001 |
| `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts` | Import path (:15) | REQ-002 |
| `S/tests/unit/remote-access/remote-access-host-gate.test.ts` | Import path (:15) | REQ-002 |
| `S/docs/modules/mcp_gateway.md` | "TS Source" line 32 | REQ-003 |

Deliberately left alone (Keep): `api/rest/mcp-gateway-token.ts`; the rest of mcp-gateway; api/security; agent-tools' MCP helpers (E15); the tests' locations (DEC-003). Follow-ups: FU-001, FU-002 (not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: studio start → `build-studio-server.ts:394` `registerMcpGatewayRoutes(app, { accessGate })` → `/mcp/gateway` handlers → access gate, origin policy (`api/security`), dispatcher and result mapper (mcp-gateway). Registration order and arguments unchanged; only the file's location changes.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: an HTTP entry point kept in a feature module (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- api owns the main server's HTTP entry points (REST, GraphQL, websocket, static, now MCP: the `/mcp/gateway` routes with their HTTP helpers) and the gates they share; mcp-gateway owns the MCP protocol's logic, its access gate (with the header reading it needs) and token service.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the HTTP exposure of `/mcp/gateway` (api/mcp), the shared HTTP gates (api/security), the protocol logic (mcp-gateway), the gateway token's owner REST route (api/rest). Requirement-change test (E13, restated SR-003) separates them. The MCP-specific HTTP helpers were split by user (E14, AR-001): the 6 only the routes use move with them to api/mcp; `readSingleHeader` and `extractBearerToken`, which the access gate needs to read the token, go into the gate's file, so no helper has two homes and no mcp-gateway file imports api. One definition each in the gateway; agent-tools' own copies (E15) are outside this round, FU-002. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- api/security's gates are reused as before; no new helper.

## Dependency Rules

- mcp-gateway must not import api (this round's outcome); the cycle check enforces it.
- Removed module edge: mcp-gateway → api. compositions → mcp-gateway stays, through `compositions/node-access-composition.ts:4–5` (the access gate and token service); build-studio-server's import of the routes file now points at api. New file edges: api/mcp → api/security (routes), api/mcp → mcp-gateway (routes → result mapper, dispatcher, access gate; HTTP helpers → access gate), compositions → api/mcp, all in existing module directions (api → mcp-gateway exists, E1). The file edge mcp-gateway/access → helpers is removed; mcp-gateway's files import nothing in api/mcp.

## Interface Boundary Mapping / Check

- `registerMcpGatewayRoutes`'s signature is unchanged.

## Empty Indirection Check (Principle 8)

- No new layer; `api/mcp/` holds the file itself.

## Folder Boundary Check

- 0 new pairs. 2 review entries (SD-02), one at depth 2 and one at depth 3, the same in both, dispositioned together: `api/mcp` is the folder that now holds the two moved files, and joins the existing group; its three edges (api/mcp → api/security, api/mcp → mcp-gateway, compositions → api/mcp) are the moved files' own edges re-homed, in module directions that exist, so the group gains a folder and no new dependency; depth-1 edges 666 → 665.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the old path (no re-export).
- Removed: `extractBearerToken`'s export (one user, now in its file); the helpers file's copies of the two functions (no duplicate left).
- Removed (SR-004): `McpGatewayAccessDecision`'s `export` (used only in its file; the type stays, E16).
- Dead code: after that, none in the touched files (E12, SD-02 export check, E16); untouched siblings → FU-001 (DEC-005).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from `mcp-gateway/mcp-gateway-routes.ts` | Keeps a second path and the edge for whoever uses it |
| `src/api/mcp-gateway-routes.ts` (api root) | Same graph, breaks api's protocol-folder layout (DEC-002) |
| Move `api/rest/mcp-gateway-token.ts` into mcp-gateway | `api/rest/index.ts` still imports it; the pair stays |
| Move `api/security` out of api | Multi-file, Medium; not one round |
| Routes alone, helpers left in mcp-gateway (SR-002) | Splits the route's HTTP layer over two modules (AR-001) |
| Inline the 6 route helpers into the routes file | Loses the helpers' `git mv` history; a longer routes file for no owner gain |
| A third mcp-gateway file for `readSingleHeader`, `extractBearerToken` | A file with no owner of its own; the gate is their user |
| Re-export the two functions from the old helpers path | No old path remains (REQ-001) |

## Change / Refactor Sequence

1. One commit: the two renames with their edits, the access gate's two functions, 3 import paths, the docs line.
2. Cycle check (commit first) with its review block; AC-001 grep and git checks; typecheck; declaration emit; ES-module emitted-JS comparison; the tests of AC-003 (the redirect e2e on a built server).

## DESIGN.md Rule 12 Obligations

- Not triggered (E10). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of folder.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 78, 0 new pairs, 2 review entries = re-homed edges (measured, SD-02).
- UC-002: JS differs only in imports and the two functions' place (AC-002); the routes' integration test, the Host-gate test, the 4 composition/migration tests and the token e2e pass, 39 tests (measured, SD-02); the redirect e2e on a built server is for implementation.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). `mcp-http-redirect-and-transport.e2e.test.ts` needs the server built (`TEST_SERVER_BUILD_REQUIRED` otherwise). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed (a `.cjs` script with `NODE_PATH` at the server's `node_modules`).
- No user nodes or real data; no release, publish, version or tag (the lifted #882 hold authorizes none). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
