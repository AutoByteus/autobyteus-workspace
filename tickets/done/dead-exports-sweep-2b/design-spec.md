# Design Spec · Round 33 · Dead-exports sweep part 2b

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–006). Task autobyteus-145.
- Evidence: investigation-notes.md E1–E12. Design: SR-002, 2026-12-21 UTC, Solution Designer.
- Authorities:
  - design-principles.md (17);
  - repository `DESIGN.md` (rule 11; rule 12 checked and not triggered, E12);
  - `TESTING.md` (typecheck gate);
  - ticket-scope.md;
  - Round 32 FU-001 and FU-002 (`tickets/done/dead-exports-sweep-2a/follow-ups.md`).

## Current-State Read

The 35 flags (E2), verified repo-wide (E3):
- 31 exports are used only in their file (E4);
- `RelayReplyMarker` and the class `AgentOrgRunCollaborators` are not used at all (E5);
- 2 production values are also used by tests (E6).

The whole-file check adds one unused private type in a touched file (E9).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 25 source files; 31 keywords; 3 deletions; 1 space. 31+/84− (`evidence/SD-00-trial.diff`).
- **architectural_risk: Low.**
  - No behaviour change: emitted JS loses only `export` keywords and code nothing calls (E8).
  - The typecheck proves no importer remains (E10).
  - Nothing stored changes, and no build input changes (E12).
  - Folder edges only go away (1 at depth 1, 2 at depth 2), and no pair changes (E7).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E2 | Round 32 FU-001; flag tool on this base | Same 35 flags as SD-01; the trial applies cleanly | Part 2b (DEC-001) |
| E3–E6 | Repo-wide grep; reads; `git log -S` | 31 to un-export; 2 dead; 2 kept | REQ-001, DEC-002, DEC-003 |
| E7, E8, E10, E11 | SD-02 | Pairs unchanged; JS as expected; typecheck gate PASS; 264 tests pass | Shape confirmed |
| E9 | `tsc --noUnusedLocals`; member read scan | One unused private type in a touched file | DEC-004 |

## Data Contract

- Nothing changes. Persisted data: **Not Affected**.

## Intended Change

All paths are under S/src (S = `autobyteus-server-ts`). Line numbers are the base's (`7003bfef84`), and every other line stays. `evidence/SD-00-trial.diff` is the exact change.

1. Drop the leading `export ` (the declaration stays) from these 31:
   - `credential-proxy/provider-relays/provider-relay-settings.ts:39` class `ProviderRelaySettingsError`
   - `credential-proxy/provider-relays/provider-relay-access.ts:40` `ProviderRelayRoute`; `:49` `RelayedRuntimeStatus`
   - `credential-proxy/provider-relays/provider-relays.ts:7` `ProviderRelayStreamReaderKind`; `:10` `RelayCredentialSource`; `:75` `ProviderOriginMap`
   - `credential-proxy/provider-relays/provider-relay-peer-forwarder.ts:28` `RelayedProviderCall`
   - `credential-proxy/provider-relay-peer/provider-relay-activity-log.ts:11` `ProviderRelayActivityRecord`
   - `credential-proxy/provider-relay-peer/provider-relay-peer-handler.ts:29` `RelayedCallRequest`; `:41` `RelayedCallReply`
   - `agent-tools/mcp/configured-mcp/configured-mcp-agent-tool-source.ts:9` `ConfiguredMcpAgentToolSourceDiagnosticCode`
   - `agent-tools/mcp/configured-mcp/configured-mcp-agent-tool-source-resolver.ts:14` `ResolveConfiguredMcpAgentToolSourcesInput`
   - `agent-tools/mcp/configured-mcp/configured-mcp-registry-tool-adapter.ts:68` const `resolveExecutionAgentId`. The line also becomes `const resolveExecutionAgentId = (session…`, gaining the missing space.
   - `agent-org-execution/membership/org-membership-change.ts:15` `OrgMembershipPlan`
   - `agent-org-execution/membership/org-membership-planner.ts:17` const `followsOrgDefinition`
   - `agent-org-execution/services/agent-org-run-service.ts:30` `AgentOrgLaunchConfigurationInput`; `:38` `AgentOrgPlacementOverrideInput`; `:43` `CreateAgentOrgRunCommand`
   - `agent-org-execution/services/agent-org-run-manager.ts:27` `AgentOrgRunManagerOptions`; `:38` `InactiveAgentOrgHistoryMutationResult`
   - `agent-org-execution/services/agent-org-execution-index.ts:47` `AgentOrgMessagePlacement`
   - `agent-org-execution/services/agent-org-run-config-mutator.ts:18` `AgentOrgRunSelectionTarget`
   - `agent-org-execution/services/agent-org-run-planner.ts:18` `AgentOrgRunIdentityAllocation`
   - `agent-org-execution/domain/agent-org-container-file.ts:7` `AgentOrgUnitKind`
   - `agent-org-execution/container/org-execution-tree-composition.ts:31` const `orgAgentNodeOf`
   - `agent-org-execution/container/org-view-composition.ts:16` `UnitAgentStatus`
   - `agent-org-execution/container/agent-org-unit-runs.ts:12` `UnitCreationContext`
   - `agent-org-execution/container/agent-org-container-plan.ts:38` const `teamSpaceAddressOf`; `:51` const `orgLevelRules`
   - `agent-org-execution/container/org-unit-views.ts:15` `OrgUnitViewSources`
   - `agent-org-execution/container/org-container-directory.ts:26` `OrgContainerDirectoryFiles`
   - All the others are types.
2. Delete:
   - `credential-proxy/provider-relays/provider-relay-refusals.ts:5`, `export type RelayReplyMarker = "forwarded" | "refused";`.
   - `agent-org-execution/services/agent-org-run-collaborators.ts:41–77`: the class `AgentOrgRunCollaborators` with its doc comment and the blank line before it. Also the 6 import statements only it used:
     - `RuntimeChoice`, `DelegationWork`, `MentionViewer`;
     - the 4-name `collaborator-admission.js` type import;
     - `AvailableCollaborator`;
     - the runtime import `getCollaboratorAdmission` from `collaborator-definition-catalog.js`.
     The file keeps its other imports and `agentOrgCollaboratorPortFor`.
3. Delete `agent-tools/mcp/configured-mcp/configured-mcp-registry-tool-adapter.ts:13–16`: the private `type ConfiguredMcpRegistryToolAdapterDeps = {…};` and the blank line after it. `ToolRegistry` stays imported, because the class uses it.

## Change Scope (Mandatory)

- The 25 files of `evidence/SD-00-trial.diff`. Nothing else: no test, no `typecheck-baseline.json` change (E10), no build input.

## Terminology

- UNUSED-EXPORT: nothing outside the file names it.
- TEST-ONLY: only tests name it outside the file.

## Use Cases And Production Paths (Mandatory)

- UC-002's runtime paths run the same code. Each module's interface only shrinks.

## Task Design Health Assessment (Mandatory)

- Removing exports nobody imports makes each module's real interface visible.
- Removing a class nothing constructs takes a stale second owner of the Org collaborator questions out of the reader's way. `agentOrgCollaboratorPortFor` is the one path.

## Spines / Ownership Map

- Unchanged.

## Ownership Overlap Check (Principle 10)

- After the deletion, `agentOrgCollaboratorPortFor` is the only Org collaborator port owner (E5). Before, a dead class looked like a second one.

## Existing Capability / Subsystem Reuse Check

- No new code.

## Dependency Rules

- The deleted class was the only importer in `agent-org-execution` of `model-routing/` and of `agent-collaboration/runtime-choice/` (grep). So the depth-1 edge `agent-org-execution → model-routing` goes away (663→662). At depth 2, `agent-org-execution/services → model-routing/domain` and `→ agent-collaboration/runtime-choice` go away (1961→1959). No pair changes (E7).

## Interface Boundary Mapping / Check

- Every removed export has no importer anywhere in the repository (E3; typecheck E10).

## Empty Indirection Check (Principle 8)

- Not applicable.

## Folder Boundary Check

- 0 new pairs; review: no finding (E7).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change. No replacement, no re-export.
- Whole-file check of the 25 touched files (E9): after the change, `--noUnusedLocals --noUnusedParameters` reports nothing in them, and no member is write-only.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `AgentOrgRunCollaborators` as the Org counterpart of `TeamRunCollaborators` | Nothing constructs it since `b324211623`. A class kept for symmetry is dead code (principle 17). |
| Leave `ConfiguredMcpRegistryToolAdapterDeps` for the Round 32 FU-002 round | The file is touched here, and a touched file is checked as a whole (DEC-004). |
| Un-export `parseRelayedNodeSettings` and `createProviderRelayTable` and change their tests | The Task allows no test change, and tests assert production values (DEC-003). |

## Change / Refactor Sequence

1. One commit: steps 1–3 (`git apply evidence/SD-00-trial.diff` gives exactly this on base `7003bfef84`).
2. Checks:
   - cycle check (commit first) with its review block;
   - AC-001 greps and the flag tool;
   - `pnpm typecheck` (the gate);
   - `tsc --noUnusedLocals --noUnusedParameters` filtered to the touched files;
   - declaration emit;
   - emitted-JS comparison;
   - the suites of AC-003.

## DESIGN.md Rule 12 Obligations

- Not triggered (E12). No fresh-start proof (DEC-005).

## Key Tradeoffs / Risks

- The removed runtime import (`collaborator-definition-catalog.js`) is still loaded by 6 other production files, and it has no top-level side effect (E5). Module load order does not depend on this file.

## Design Walk (Mandatory)

- UC-001, measured on the trial:
  - greps as AC-001;
  - 76/220/254, 0 new pairs, no review finding;
  - flag tool: only the 2 kept names (SD-02).
- UC-002, measured on the trial:
  - JS as AC-002: 19 files identical;
  - 264 tests pass;
  - architecture: only NAS-80 fails (SD-02).

## Guidance For Implementation

- Setup, from `autobyteus-server-ts`: `pnpm exec prisma generate` and `pnpm prepare:shared` (done in this worktree; pnpm is at `PATH=/tmp/pnpmbin:$PATH`).
- Typecheck: use the gate, `pnpm -C autobyteus-server-ts typecheck`. It also fails on a lower test count; none is expected here.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket` from the repository root.
- Flag tool: `python3 -I /tmp/rank-dead.py <worktree>/autobyteus-server-ts`. If `/tmp` was cleared, grep each name instead.
- Constraints:
  - no user nodes or real data; no release, publish, version or tag;
  - do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`;
  - never commit `dist/`: stage by path.
