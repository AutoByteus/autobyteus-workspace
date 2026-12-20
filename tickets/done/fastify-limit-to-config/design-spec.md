# Design Spec · Round 30 · The Fastify route-parameter limit moves to config

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–006). Task autobyteus-140.
- Evidence: investigation-notes.md E1–E14. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md` (rule 11 applied to the touched files; rule 12 checked: not triggered, E13), ticket-scope.md; precedents Rounds 27–29 (a file moved to its owner; a touched file's dead export dropped, Round 29 SR-004).

## Current-State Read

- `SERVER_ROUTE_PARAM_MAX_LENGTH`, the route-parameter limit all four of the node's Fastify servers are built with, lives in `api/` (E2, E3). The credential proxy's loopback listener imports it from there, its only import of api (E1), while api uses credential-proxy (E1): the module pair.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One one-line file moved unchanged; 4 source and 11 test import paths; one `export` keyword removed (16 insertions, 16 deletions plus the rename, SD-01).
- **architectural_risk: Low.** Emitted JS identical apart from 4 specifiers (E9); nothing stored; no build input (E13).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | credential-proxy-local-server.ts:4; the 4 users | The only credential-proxy → api import; a constant of every node server, none in api | Move the file out of api |
| E4, E14 | config/ | The node's configuration; below all users; each already imports it | Owner: config (DEC-002) |
| E6 | grep | No other owner of the limit; per-route body limits stay with their routes | No overlap |
| E7–E10 | SD-01 | Pair gone, 0 new pairs, no review finding; typecheck baseline; JS specifiers only; tests pass (8 base failures from an unbuilt app package) | Shape confirmed on this base |
| E11, E12 | whole-file and whole-folder check | One dead export in a touched file; flags in untouched siblings | Drop it here; the rest FU-001 (DEC-005) |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

1. `git mv autobyteus-server-ts/src/api/fastify-runtime-config.ts autobyteus-server-ts/src/config/fastify-runtime-config.ts`; content unchanged.
2. Source users, specifier only:
   - `S/src/credential-proxy/credential-proxy-local-server.ts:4` and `S/src/compositions/build-studio-server.ts:16`, `S/src/compositions/build-standalone-application-server.ts:7`: `"../api/fastify-runtime-config.js"` → `"../config/fastify-runtime-config.js"`;
   - `S/src/agent-tools/mcp/agent-tools-mcp-local-server.ts:5`: `"../../api/fastify-runtime-config.js"` → `"../../config/fastify-runtime-config.js"`.
3. Test users (E5), specifier only: `"../../../src/api/fastify-runtime-config.js"` → `"../../../src/config/fastify-runtime-config.js"` (the 3 integration tests) and `"../../../../../src/api/fastify-runtime-config.js"` → `"../../../../../src/config/fastify-runtime-config.js"` (the 8 unit tests).
4. `S/src/credential-proxy/credential-proxy-local-server.ts:12`: `export type CredentialProxyLocalServerRoutes = Readonly<{` → `type CredentialProxyLocalServerRoutes = Readonly<{`.

- The exact trial diff is in `evidence/SD-01-measure.log` ("Trial diff").

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/api/fastify-runtime-config.ts` → `S/src/config/fastify-runtime-config.ts` | Rename, content unchanged | REQ-001 |
| `S/src/credential-proxy/credential-proxy-local-server.ts` | Import path (:4); `export` dropped (:12) | REQ-001, REQ-003 |
| `S/src/compositions/build-studio-server.ts` | Import path (:16) | REQ-001 |
| `S/src/compositions/build-standalone-application-server.ts` | Import path (:7) | REQ-001 |
| `S/src/agent-tools/mcp/agent-tools-mcp-local-server.ts` | Import path (:5) | REQ-001 |
| The 11 test files of E5 | Import path | REQ-002 |

Deliberately left alone (Keep): `config/index.ts`; the per-route `bodyLimit` constants; api/security (agent-tools still imports it, so `agent-tools <-> api` stays: a non-goal); the tests' locations (DEC-003). Follow-up: FU-001 (not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: each server's construction (`build-studio-server.ts:369–372`, `build-standalone-application-server.ts:19–22`, `agent-tools-mcp-local-server.ts:31–34`, `credential-proxy-local-server.ts:31`) passes `routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH }`; value 4,096 and code unchanged; only the module the value is read from changes.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a node-wide configuration value kept in the HTTP API module (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- config owns the node's configuration values, now including the router limit its servers share; api owns the main server's HTTP entry points; credential-proxy owns its loopback listener and routes.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the route-parameter limit (config), the per-route body limits (their routes, E6), the servers' construction (compositions, agent-tools/mcp, credential-proxy). Requirement-change test (E14) gives the limit one owner. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- config is reused as the owner; no new module or helper.

## Dependency Rules

- credential-proxy must not import api (this round's outcome); the cycle check enforces it.
- Removed module edge: credential-proxy → api. compositions → api and agent-tools → api stay (other imports). New file edges: credential-proxy, compositions, agent-tools → config/fastify-runtime-config.ts, all in existing module directions (E4); config gains no import.

## Interface Boundary Mapping / Check

- The constant's name and value are unchanged.

## Empty Indirection Check (Principle 8)

- No new layer; no re-export.

## Folder Boundary Check

- 0 new pairs; the review block has no finding (E7). Depth-1 edges 665 → 664.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the old path (no re-export).
- Removed: `CredentialProxyLocalServerRoutes`'s `export` (used only in its file; the type stays, E11).
- Dead code: after that, none in the touched files (E11); untouched siblings → FU-001 (DEC-005).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from `api/fastify-runtime-config.ts` | Keeps a second path and the edge for whoever uses it |
| `server-addressing/` as owner | Owns how the node is reached (addresses, URLs, ranges), not router options |
| A new one-file module | No owner of its own; config already owns the node's limits |
| credential-proxy declares its own 4,096 | Two owners of one limit (principle 10) |
| Move credential-proxy's api users (GraphQL, REST relay) instead | 7 imports of api's legitimate use of a feature; the wrong side |

## Change / Refactor Sequence

1. One commit: the rename, 4 source and 11 test import paths, the `export` drop.
2. Cycle check (commit first) with its review block; AC-001 greps and git checks; typecheck; declaration emit; ES-module emitted-JS comparison; the tests of AC-003.

## DESIGN.md Rule 12 Obligations

- Not triggered (E13). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of folder.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 77, 0 new pairs, no review finding (measured, SD-01).
- UC-002: JS identical apart from 4 specifiers; 124 tests pass; the 8 application-backend tests that need Brief Studio's importable package fail identically on the base without it (measured, SD-01) and are for implementation with the package built.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). The application-backend integration tests need `applications/brief-studio/dist/importable-package`: TESTING.md "In-repository applications" (server build, devkit build with its workspace dependencies, `pnpm install --frozen-lockfile --offline`, then `pnpm -C applications/brief-studio build`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed (a `.cjs` script with `NODE_PATH` at the server's `node_modules`).
- No user nodes or real data; no release, publish, version or tag (the lifted #882 hold authorizes none). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
