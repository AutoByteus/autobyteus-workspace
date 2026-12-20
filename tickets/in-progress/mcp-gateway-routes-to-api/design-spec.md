# Design Spec · Round 29 · The MCP gateway's HTTP routes move to api

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–006). Task autobyteus-139.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md` (rule 12 checked: not triggered, E10), ticket-scope.md; precedents Rounds 27 and 28 (a file moved to its owner).

## Current-State Read

- `/mcp/gateway`'s HTTP routes live in `mcp-gateway/`, and are the only main-server routes registered from a feature module (E3); to apply the gates every HTTP route shares, they import three `api/security` helpers, mcp-gateway's only imports of api (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One file moved (its 6 specifier lines); 3 one-line import paths; 2 docs lines.
- **architectural_risk: Low.** Emitted JS identical apart from specifiers (E8); nothing stored; no build input (E10).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E2, E5 | mcp-gateway-routes.ts; its users | The only api imports; one export, 3 users | Move the file |
| E3, E4, E13 | build-studio-server.ts:17–24; api/ layout | Every other route comes from api; folders by protocol | Owner: api/mcp (DEC-002) |
| E6–E9 | SD-01 | Pair gone; 1 review entry (re-homed edges); typecheck baseline; JS specifiers only; tests pass | Shape confirmed on this base |
| E11 | mcp_gateway.md:31–32 | Stale registration line | Correct it |
| E12 | whole-folder check | Dead code only in untouched siblings | FU-001 (DEC-005) |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

1. `git mv autobyteus-server-ts/src/mcp-gateway/mcp-gateway-routes.ts autobyteus-server-ts/src/api/mcp/mcp-gateway-routes.ts`; in it, only the specifiers change:
   - `:10` `"./mcp-gateway-http-helpers.js"`, `:14` `"./mcp-gateway-result-mapper.js"`, `:15` `"./mcp-gateway-access.js"`, `:20` `"./mcp-gateway-method-dispatcher.js"` → `"../../mcp-gateway/<same file>"`;
   - `:16` `"../api/security/request-refusal.js"`, `:21` `"../api/security/node-browser-access.js"`, `:25` `"../api/security/remote-access-request-origin.js"` → `"../security/<same file>"`.
2. Users:
   - `S/src/compositions/build-studio-server.ts:17`: `"../mcp-gateway/mcp-gateway-routes.js"` → `"../api/mcp/mcp-gateway-routes.js"`;
   - `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts:15` and `S/tests/unit/remote-access/remote-access-host-gate.test.ts:15`: `"../../../src/mcp-gateway/mcp-gateway-routes.js"` → `"../../../src/api/mcp/mcp-gateway-routes.js"`.
3. `S/docs/modules/mcp_gateway.md` "TS Source": keep `- \`src/mcp-gateway\`` and replace `- route registration in \`src/server-runtime.ts\`` with `- the \`/mcp/gateway\` HTTP routes in \`src/api/mcp/mcp-gateway-routes.ts\`, registered by \`src/compositions/build-studio-server.ts\``.

- The exact trial diff (steps 1–2) is in `evidence/SD-01-measure.log`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/mcp-gateway/mcp-gateway-routes.ts` → `S/src/api/mcp/mcp-gateway-routes.ts` | Rename; 7 specifier lines (6 runtime, 1 type-only) | REQ-001 |
| `S/src/compositions/build-studio-server.ts` | Import path (:17) | REQ-001 |
| `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts` | Import path (:15) | REQ-002 |
| `S/tests/unit/remote-access/remote-access-host-gate.test.ts` | Import path (:15) | REQ-002 |
| `S/docs/modules/mcp_gateway.md` | "TS Source" line 32 | REQ-003 |

Deliberately left alone (Keep): `api/rest/mcp-gateway-token.ts`; the rest of mcp-gateway; api/security; the tests' locations (DEC-003). Follow-up: FU-001 (not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: studio start → `build-studio-server.ts:394` `registerMcpGatewayRoutes(app, { accessGate })` → `/mcp/gateway` handlers → access gate, origin policy (`api/security`), dispatcher and result mapper (mcp-gateway). Registration order and arguments unchanged; only the file's location changes.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: an HTTP entry point kept in a feature module (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- api owns the main server's HTTP entry points (REST, GraphQL, websocket, static, now MCP) and the gates they share; mcp-gateway owns the MCP protocol's logic, its access gate and token service.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the HTTP exposure of `/mcp/gateway` (api/mcp), the shared HTTP gates (api/security), the protocol logic (mcp-gateway), the gateway token's owner REST route (api/rest). Requirement-change test (E13) separates them; the MCP-specific HTTP helpers (`mcp-gateway-http-helpers.ts`) stay in mcp-gateway because `mcp-gateway-access.ts` also uses them (`extractBearerToken`, `readSingleHeader`). Nothing else found.

## Existing Capability / Subsystem Reuse Check

- api/security's gates are reused as before; no new helper.

## Dependency Rules

- mcp-gateway must not import api (this round's outcome); the cycle check enforces it.
- Removed module edge: mcp-gateway → api. compositions → mcp-gateway stays, through `compositions/node-access-composition.ts:4–5` (the access gate and token service); build-studio-server's import of the routes file now points at api. New file edges: api/mcp → api/security and → mcp-gateway, compositions → api/mcp, all in existing module directions (api → mcp-gateway exists, E1).

## Interface Boundary Mapping / Check

- `registerMcpGatewayRoutes`'s signature is unchanged.

## Empty Indirection Check (Principle 8)

- No new layer; `api/mcp/` holds the file itself.

## Folder Boundary Check

- 0 new pairs. Review entry (E6), dispositioned: `api/mcp` is the folder that now holds the moved file; its three edges are the file's own edges re-homed, so the group gains a folder and no new dependency; depth-1 edges 666 → 665.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the old path (no re-export).
- Dead code: none in the moved file or `build-studio-server.ts` (E12); untouched siblings → FU-001 (DEC-005).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from `mcp-gateway/mcp-gateway-routes.ts` | Keeps a second path and the edge for whoever uses it |
| `src/api/mcp-gateway-routes.ts` (api root) | Same graph, breaks api's protocol-folder layout (DEC-002) |
| Move `api/rest/mcp-gateway-token.ts` into mcp-gateway | `api/rest/index.ts` still imports it; the pair stays |
| Move `api/security` out of api | Multi-file, Medium; not one round |

## Change / Refactor Sequence

1. One commit: rename with specifiers, 3 import paths, the docs line.
2. Cycle check (commit first) with its review block; AC-001 grep and git checks; typecheck; declaration emit; ES-module emitted-JS comparison; the tests of AC-003 (the redirect e2e on a built server).

## DESIGN.md Rule 12 Obligations

- Not triggered (E10). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of folder.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 78, 0 new pairs, review entry = re-homed edges (measured).
- UC-002: JS identical apart from specifiers; the routes' integration test, the Host-gate test and the token e2e pass (measured).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). `mcp-http-redirect-and-transport.e2e.test.ts` needs the server built (`TEST_SERVER_BUILD_REQUIRED` otherwise). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed (a `.cjs` script with `NODE_PATH` at the server's `node_modules`).
- No user nodes or real data; no release, publish, version or tag (release hold for #882). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
