# Design Spec · Round 27 · The node's host-name rule moves to node-access

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–003, DEC-001–005). Task autobyteus-133.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, 2026-12-20 UTC, Solution Designer; revised SR-004 (DI-001).
- Authorities: design-principles.md, repository `DESIGN.md` (rule 12 checked: not triggered, E10), ticket-scope.md; precedent Round 24 (a piece moved to its owner).

## Current-State Read

- `api/security/request-host-name.ts` is a dependency-free rule for comparing host names (E2). Its users are three `api/security` files, the agent-tools MCP local access and remote-access's pairing service (E3). The last one is remote-access's only import of api (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One file moved unchanged; 6 one-line import paths; 1 docs line; nine `export` keywords (commit 2).
- **architectural_risk: Low.** Emitted JS identical apart from specifiers (E8); nothing stored; no build input (E10).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | pairing-service.ts:2, :180, :185; request-host-name.ts; 5 importers | One back import, of a pure node rule | Move the rule |
| E4–E5 | node-access/domain/client-address.ts; import counts | Sibling rule's home; no new direction | Owner: node-access/domain |
| E6–E9 | SD-01 | Pair gone at d1–d3, no finding; typecheck baseline; d.ts clean; JS identical; tests pass (env/gated aside) | Shape confirmed on this base |
| E10 | the moved file's imports | `node:net` only | No fresh-start proof |
| E11 | remote_access.md:14 | Docs name the file | Update the line |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

1. `git mv autobyteus-server-ts/src/api/security/request-host-name.ts autobyteus-server-ts/src/node-access/domain/request-host-name.ts` (content unchanged).
2. Import specifiers → the new path:
   - `S/src/api/security/node-browser-access.ts:4`, `remote-access-host-gate.ts:6`, `remote-access-request-host.ts:2`: `"./request-host-name.js"` → `"../../node-access/domain/request-host-name.js"`;
   - `S/src/agent-tools/mcp/agent-tools-mcp-local-access.ts:8` and `S/src/remote-access/services/remote-access-pairing-service.ts:2`: `"../../api/security/request-host-name.js"` → `"../../node-access/domain/request-host-name.js"`;
   - `S/tests/unit/remote-access/request-host.test.ts:3`: `"../../../src/api/security/request-host-name.js"` → `"../../../src/node-access/domain/request-host-name.js"`.
3. `S/docs/features/remote_access.md:14`: "`Host` parsing in `request-host-name.ts`" → "`Host` parsing in `src/node-access/domain/request-host-name.ts`".

4. **Commit 2 (SR-004, DI-001, DEC-006):** drop only the `export` keyword of the nine declarations nothing imports (E14); each declaration stays:
   - `S/src/api/security/node-browser-access.ts`: types `NodeBrowserAccess` (:13), `ConfiguredOrigins` (:24), `ConfiguredHosts` (:29), `ConfiguredClientNetworks` (:78); `const parseConfiguredClientNetworks` (:84);
   - `S/src/api/security/remote-access-request-host.ts`: types `RequestHostPolicy` (:5), `RequestHostPolicyInput` (:10);
   - `S/src/agent-tools/mcp/agent-tools-mcp-local-access.ts`: type `AgentToolsMcpLocalAccessDecision` (:10);
   - `S/src/remote-access/services/remote-access-pairing-service.ts`: `const buildMobileUrlFromServerBaseUrl` (:34).
   Steps 1–3 are commit 1, with their exact proofs; step 4 is commit 2, compared with commit 1 (AC-002).

- The exact trial diff (steps 1–2) is in `evidence/SD-01-measure.log`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/api/security/request-host-name.ts` → `S/src/node-access/domain/request-host-name.ts` | Rename, content unchanged | REQ-001 |
| `S/src/api/security/node-browser-access.ts`, `remote-access-host-gate.ts`, `remote-access-request-host.ts` | Modify: import path | REQ-001 |
| `S/src/agent-tools/mcp/agent-tools-mcp-local-access.ts` | Modify: import path | REQ-001 |
| `S/src/remote-access/services/remote-access-pairing-service.ts` | Modify: import path | REQ-001 |
| `S/tests/unit/remote-access/request-host.test.ts` | Modify: import path | REQ-002 |
| `S/docs/features/remote_access.md` | Modify: line 14 | REQ-003 |
| The same 4 importers (`node-browser-access.ts`, `remote-access-request-host.ts`, `agent-tools-mcp-local-access.ts`, `remote-access-pairing-service.ts`) | Modify (commit 2): nine `export` keywords | REQ-004 |

Deliberately left alone (Keep): the rest of `api/security`; the test file's location (DEC-003); `client-address.ts`; exports that tests import of live production code (`parseConfiguredOrigins`, `parseConfiguredHosts`, `isLoopbackHostHeader`, `RemoteAccessPairingService`); the test-only reset functions (DEC-007). Follow-ups: FU-001 (NAS-80, urgent, sent; owned by the Mac PM's autobyteus-827 B), FU-002 (the two test-only reset functions, DESIGN.md rule 11; not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: request → the Host gate (`remote-access-host-gate.ts`, registered at `S/src/compositions/build-studio-server.ts:18`) → `parseRequestHostName` → allowed-host rule (`remote-access-request-host.ts`); browser access (`node-browser-access.ts`) → `hostNameOfUrl` / `normalizeHostName`; agent-tools MCP local access → `parseRequestHostName`. Only the rule's file location changes.
- UC-003: pairing → `RemoteAccessPairingService` (:180, :185) → `hostNameOfUrl`. Same.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a node rule kept in the HTTP layer (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- node-access owns the node's admission rules, now including how it compares host names; api/security owns the HTTP gates that apply them; remote-access owns pairing.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the host-name rule (node-access), the Host gate and allowed-host policy (api/security), pairing's host match (remote-access). Requirement-change test (E13): how the node compares host names touches only the rule; which hosts are allowed touches only the policy; which pairing hosts count touches only pairing. `client-address.ts` normalizes client IP addresses, a different input (socket addresses, IPv4-mapped forms); no overlap. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched node-access and server-addressing for host-name normalization: none; the rule moves as it is.

## Dependency Rules

- remote-access must not import api (this round's outcome); the cycle check enforces it.
- Removed module edge: remote-access → api. agent-tools → api loses one import line (4 → 3, still in 2 files: `agent-tools-mcp-local-server.ts`, `agent-tools-mcp-local-access.ts`; that pair remains). New file edges: api/security (3), agent-tools and remote-access → `node-access/domain/request-host-name.ts`, all in directions that exist (E5).

## Interface Boundary Mapping / Check

- The moved file's three exports are unchanged. Commit 2 narrows four files' export lists by declarations nothing imports; declaration emit stays at 0 errors (the types remain local declarations in the emitted `.d.ts`, as with Round 24's `LaunchUsabilityResult`).

## Empty Indirection Check (Principle 8)

- No new layer.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the old path (no re-export).
- Dead code: the moved file has none (E12); the five importers have nine unused `export` modifiers, removed in commit 2 (E14, DEC-006). Production code only tests call (`resetNodeBrowserAccessForTests`, `resetRemoteAccessPairingServiceForTests`): FU-002 (DEC-007).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from `api/security/request-host-name.ts` | Keeps a second path and the edge for whoever uses it |
| Move to `server-addressing` | The node's own addresses, not its admission comparison; already in a pair with remote-access (DEC-002) |
| Inline a copy into remote-access | Two copies of one rule |

## Change / Refactor Sequence

1. Commit 1: rename, the 6 import paths and the docs line.
2. Commit 2: the nine `export` keywords (DEC-006).
3. Cycle check (commit first) including its review block; AC-001 grep and git checks; typecheck; declaration emit; ES-module emitted-JS comparison (commit 1: moved file vs base, importers vs base with the specifier replaced; commit 2: vs commit 1, only the two `export ` keywords); declaration emit after each commit; the 13 test files listed in E9 (AC-003).

## DESIGN.md Rule 12 Obligations

- Not triggered: no workspace-package import, script, tsconfig, workflow or lockfile changes; the moved file imports only `node:net` (E10). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of owner.

## Design Walk (Mandatory)

- UC-001: grep empty; d1/d2/d3 80/222/256, 0 new, review no finding (measured).
- UC-002/UC-003: JS identical apart from specifiers; the host tests pass.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed.
- The Brief Studio integration needs `applications/brief-studio/dist/importable-package` built (TESTING.md `:54`).
- No user nodes or real data; no release, publish, version or tag (release hold for #882). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
