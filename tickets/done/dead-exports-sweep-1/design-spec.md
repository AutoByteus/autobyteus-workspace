# Design Spec · Round 31 · Dead-exports sweep part 1

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–006). Task autobyteus-141.
- Evidence: investigation-notes.md E1–E12. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md (17), repository `DESIGN.md` (rule 11; rule 12 checked: not triggered, E12), ticket-scope.md; the three follow-up lists (Round 27 FU-003, Round 28 FU-002, Round 29 FU-001).

## Current-State Read

- Exports nothing outside their file imports (28), a file nothing imports, and test-reset functions nothing calls, in node-access, memory-sync/hub, mcp-gateway and compositions (E2–E4). The dead file holds memory-sync's only import of agent-memory (E6).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 17 files edited (28 keywords, 6 short blocks), 1 file deleted; 28 insertions, 61 deletions (SD-01).
- **architectural_risk: Low.** No behaviour; emitted JS loses only `export` keywords and code nothing calls (E8); the typecheck proves no user remains (E7); nothing stored; no build input (E12).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1 | rank scan | No one-file cycle cut left | The sweep now (DEC-001) |
| E2–E5 | the four modules | Each item unused outside its file, or uncalled | Remove (REQ-001) |
| E6–E8 | SD-01 | Pair gone at 3 depths; typecheck baseline; JS as expected | Shape confirmed |
| E9 | whole-file check | Clean after the cut; test-imported production values kept; one ForTests hook left for Round 27 FU-002 | DEC-003 |
| E10, E11 | SD-01 | 2 failures from the container host, identical on base | DEC-005, FU-001, FU-002 |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

All under S = `autobyteus-server-ts`; every other line stays.

1. Drop the leading `export ` (declaration kept) at:
   - `src/node-access/domain/access-code.ts:12` `AccessCodeFields`; `domain/client-address.ts:3` `NormalizedClientAddress`; `domain/node-access-refusal.ts:5` `NodeAccessRefusalCode`, `:26` `HeldBackRefusalCode`; `launch-credential-intake.ts:8` `LAUNCH_OWNER_CREDENTIAL_ENV_VAR`; `node-access-cli-command.ts:4` `NODE_ACCESS_CLI_USAGE`; `services/access-code-service.ts:14` `CreatedAccessCode`; `services/local-control-socket.ts:20` `ACCESS_CODE_REQUEST`, `:23` `AccessCodeParts`, `:29` `LocalControlSocketPath`; `services/owner-credential-service.ts:19` `OWNER_CREDENTIAL_PREFIX`, `:26` `OwnerCredentialSummary`, `:36` `OwnerControllerSummary`;
   - `src/memory-sync/hub/memory-hub-connection-info-service.ts:6` `MemoryHubConnectionInfo`, `:32` `MemoryHubConnectionInfoService`;
   - `src/mcp-gateway/mcp-gateway-method-dispatcher.ts:16` `MCP_GATEWAY_SERVER_NAME`, `:18` `McpGatewayDispatchResult`, `:22` `McpGatewayMethodDispatchInput`; `mcp-gateway-token-service.ts:5` `MCP_GATEWAY_TOKEN_ENV_VAR`, `:9` `McpGatewayTokenSource`, `:11` `McpGatewayToken`; `mcp-gateway-tool-catalog.ts:6` `McpGatewayToolDefinition`, `:12` `McpGatewayToolResolution`; `mcp-gateway-tool-executor.ts:9` `ExecuteMcpGatewayToolCallInput`;
   - `src/compositions/collaboration-composition.ts:118` `TaskSide`; `late-application-host.ts:9` `LateApplicationHost`; `live-agent-root-of.ts:60` `StandaloneMemoryDirs`; `restart-resume-composition.ts:22` `RunningRunsRestart`.
2. Delete (each block with its following blank line):
   - `src/mcp-gateway/mcp-gateway-method-dispatcher.ts` `static resetInstance()` (:44–46) and `resetMcpGatewayMethodDispatcherForTests` (:193–195);
   - `src/mcp-gateway/mcp-gateway-tool-catalog.ts` `static resetInstance()` (:29–31) and `resetMcpGatewayToolCatalogForTests` (:76–78);
   - `src/mcp-gateway/mcp-gateway-tool-executor.ts` `static resetInstance()` (:25–27) and `resetMcpGatewayToolExecutorForTests` (:49–51).
3. `git rm src/memory-sync/hub/imported-memory-explorer-adapter.ts`.

- The exact trial diff is in `evidence/SD-01-measure.log` ("Trial diff").

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| The 8 node-access files of step 1 | `export` dropped (13) | REQ-001 |
| `src/memory-sync/hub/memory-hub-connection-info-service.ts` | `export` dropped (2) | REQ-001 |
| `src/memory-sync/hub/imported-memory-explorer-adapter.ts` | Deleted | REQ-001 |
| The 4 mcp-gateway files of steps 1–2 | `export` dropped (9); 3 functions and 3 methods deleted | REQ-001, DEC-002 |
| The 4 compositions files of step 1 | `export` dropped (4) | REQ-001 |

Deliberately left alone (Keep): E9's test-imported production values; `resetMemoryHubConnectionInfoServiceForTests` and every `…ForTests` hook (Round 27 FU-002); Round 30 FU-001's flags (part 2); tests (none imports a removed name). Follow-ups: FU-001, FU-002 (not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: node access (CLI usage text, access codes, owner credentials, refusals), the MCP gateway (dispatcher, token, catalog, executor via their `get…()` singletons), memory hub connection info (`getMemoryHubConnectionInfoService`), compositions: every call path unchanged; only declarations' visibility and uncalled code change.

## Task Design Health Assessment (Mandatory)

- Change posture: cleanup (principle 17, rule 11). Root cause: exports and test hooks left after their users went. Refactor needed now: yes, the recorded sweep.

## Spines / Ownership Map

- Unchanged. Each module's public interface shrinks to what others use.

## Ownership Overlap Check (Principle 10)

- Not applicable: nothing gains or moves a responsibility.

## Existing Capability / Subsystem Reuse Check

- No new code.

## Dependency Rules

- Removed module edge: memory-sync → agent-memory (the dead file's 3 imports). No edge added.

## Interface Boundary Mapping / Check

- Every removed export has no importer (E2–E4, typecheck E7). The web keeps its own `AccessCodeFields` and `CreatedAccessCode`.

## Empty Indirection Check (Principle 8)

- Not applicable.

## Folder Boundary Check

- 0 new pairs; review: no finding; 3 pairs removed (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change; no replacement, no re-export.
- Dead code after the cut in the touched files: none (E9).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `resetInstance()` after deleting its only callers | Dead code in a touched file (principle 17; Round 29 SR-004 lesson) |
| Include Round 30's 73 flags now | Unconfirmed heuristic flags; part 2's tool-driven pass verifies them |
| Remove `resetMemoryHubConnectionInfoServiceForTests` now | One of a 37-function pattern needing one decision (Round 27 FU-002) |

## Change / Refactor Sequence

1. One commit: steps 1–3.
2. Cycle check (commit first) with its review block; AC-001 greps; typecheck; declaration emit; emitted-JS comparison; the tests of AC-003.

## DESIGN.md Rule 12 Obligations

- Not triggered (E12). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None.

## Design Walk (Mandatory)

- UC-001: greps empty; 76/220/254, 0 new pairs, no review finding (measured, SD-01).
- UC-002: JS as AC-002; 280 tests pass; the 2 node-access e2e failures are the container host's, identical on base (measured, SD-01).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`.
- On a container host (`/.dockerenv`), `node-access-model.e2e` NAS-07/NAS-11 and NAS-29 fail by NA-4: run the suite on the base too and record both runs (AC-003).
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`. Never commit `dist/`.
