# Design Spec · Round 34 · Dead-exports sweep part 3

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised SR-003 and SR-005 (UC-001–003, REQ-001–004, AC-001–004, DEC-001–009). Task autobyteus-150.
- Evidence: investigation-notes.md E1–E18. Design: SR-002, revised SR-003 (ARCH-REV-001 AR-001), re-measured on the latest personal SR-004 (E14), revised SR-005 (CRR-001 CR-001), 2026-12-22 UTC, Solution Designer.
- Authorities:
  - design-principles.md (17);
  - repository `DESIGN.md` (rule 11; rule 12 checked and not triggered, E11);
  - `TESTING.md` (typecheck gate; in-repository applications built first);
  - ticket-scope.md;
  - Round 33's follow-ups (`tickets/done/dead-exports-sweep-2b/follow-ups.md`).

## Current-State Read

The 32 flags (E2), verified repo-wide (E3):
- 30 exports are used only in their file (E4);
- `getLocalTeamIdFromSourcePaths` and `validateFlatTeamDefinition` have never been called, and the validator's re-export of `FlatTeamDefinitionLookup` has no importer (E5).

The whole-file check over all members finds three more in touched files: `SkillService.getSkills`, which only a test reads, and the `filePath` fields of `AgentMdParseError` and `TeamMdParseError`, which nothing reads (E12).

Those parts are implemented as `61b9af571e`. The code review found that more dead members remain, some of them orphaned by that change. A type-aware scan of the final tree, with every hit traced to a call site, gives the full list (E15, E16). SR-005 adds steps 6–12.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 25 source files, 10 test files and 2 docs, almost all of it deletion: 37 files, +56/−194. Steps 1–5 are 23 files, +33/−92 (`evidence/SD-04-trial.diff`, implemented). Steps 6–12 are 20 files, +23/−102 on top (`evidence/SD-07-increment.diff`).
- **architectural_risk: Low.**
  - Emitted JS loses only `export` keywords, code nothing calls, fields nothing reads, and one file read whose result nothing reads (E8, E13, E18). That read's removal is the only behaviour change: it affects saving a team-local agent whose `team.md` is malformed or unreadable (REQ-004, E17).
  - The typecheck proves no importer remains (E9).
  - Nothing stored changes, and no build input changes (E11).
  - No pair changes (E7).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E2 | Task text; flag tool on `673baca1f7` | Same 32 flags as the first measurement; the three folders are unchanged since then; the trial applies cleanly | Part 3 (DEC-001) |
| E3–E5 | Repo-wide grep; reads; `git log -S` | 30 to un-export; 2 never-called functions and 1 dead re-export | REQ-001, DEC-002 |
| E6–E10 | SD-01 | Pairs unchanged; JS as expected; typecheck gate PASS; 69 suites pass, 6 skip, 1 known root-only failure | Shape confirmed |
| E12, E13 | AR-01 (all-member scan); SD-05 | 3 dead members in touched files; with them removed: gate PASS, same 60 diagnostics, pairs unchanged, 9 files identical JS, same suite result | REQ-001, DEC-003, DEC-006 |
| E14 | SD-06, on the merged tree `ff3797fcf3` | Same 32 flags; SD-04 applies unchanged; gate PASS at 773 in 265; pairs unchanged; 9 files identical JS; 78 suites: 70 pass, 7 skip, 1 known root-only failure | SR-004: the design holds on the latest base |
| E15–E18 | CR-01, SD-07, SD-08; the probe | The remaining dead members and exports; 36 scan hits traced; gate PASS, pairs unchanged, 81 suites with only the known root-only failure; the exact effect of the dropped `team.md` read | Steps 6–12, REQ-004, DEC-007–009 |

## Data Contract

- Nothing changes. Persisted data: **Not Affected**.

## Intended Change

Paths in steps 1–2 are under S/src (S = `autobyteus-server-ts`). Line numbers are the base's (the 23 files are identical on `673baca1f7` and `e19bc82c07`), and every other line stays. `evidence/SD-04-trial.diff` is the exact change: SD-00 for steps 1–2, plus steps 3–5.

1. Drop the leading `export ` (the declaration stays) from these 30:
   - `agent-definition/providers/agent-definition-source-paths.ts:15` `AgentSourcePaths`
   - `agent-definition/providers/application-owned-agent-source.ts:42` class `ApplicationOwnedAgentConfigParseError`
   - `agent-definition/services/agent-definition-change-signal.ts:1` `AgentDefinitionChangeListener`
   - `agent-definition/services/agent-definition-service.ts:58` `AgentDefinitionFileStore`; `:71` `AgentLoadIssueEntry`; `:84` `AgentDefinitionCreateInput`; `:102` `AgentDefinitionUpdateInput`
   - `agent-definition/services/internal-agent-visibility.ts:5` `AgentDefinitionsSource`
   - `agent-definition/utils/agent-md-parser.ts:1` interface `AgentMdFields`
   - `agent-team-definition/providers/agent-team-definition-config.ts:12` `AgentTeamDefinitionConfigMember`; `:18` `AgentTeamDefinitionConfigFile`; `:26` class `AgentTeamDefinitionConfigParseError`
   - `agent-team-definition/providers/agent-team-definition-node-reader.ts:15` const `teamRevisionFor`
   - `agent-team-definition/providers/team-definition-source-paths.ts:20` `SharedTeamSourcePaths`
   - `agent-team-definition/services/agent-team-definition-service.ts:33` `AgentTeamDefinitionFileStore`; `:55` `AgentTeamAdmissionEntry`
   - `agent-team-definition/utils/scoped-team-member-resolution.ts:4` `ScopedMemberResolutionContext`; `:10` `ScopedMemberResolutionSource`
   - `agent-team-definition/utils/team-local-definition-id.ts:3` `ParsedTeamLocalDefinitionId`
   - `agent-team-definition/utils/team-md-parser.ts:1` interface `TeamMdFields`
   - `skills/domain/integration-folder-requirement.ts:9` `IntegrationFolderRequirement`; `:13` `IntegrationFolderRequirementCode`; `:25` const `listIntegrationFolderNames`
   - `skills/domain/skill-name-conflict-error.ts:3` const `SKILL_NAME_CONFLICT_CODE`
   - `skills/installers/github-skill-repository.ts:10` `PreparedSkillRepository`
   - `skills/services/configured-agent-skill-resolver.ts:23` `SkillCatalogLookup`
   - `skills/services/runtime-default-skill-folders.ts:9` const `listRuntimeDefaultSkillFolders`
   - `skills/services/skill-catalog.ts:33` `SkillCatalogConfig`; `:127` const `uniqueSkillFolders`
   - `skills/services/skill-service.ts:64` `IncomingSkillSource`
   - All the others are types.
2. Delete:
   - `agent-team-definition/providers/team-definition-source-paths.ts:69–72`: `getLocalTeamIdFromSourcePaths` and the blank line after it.
   - `agent-team-definition/services/flat-team-definition-validator.ts:8–22`: the re-export `export type { FlatTeamDefinitionLookup } from "./flat-team-definition-resolver.js";`, the blank line after it, `validateFlatTeamDefinition`, and the blank line after that. The file keeps its imports, which `assertValidFlatTeamDefinition` uses, and that function.
3. Delete `S/src/skills/services/skill-service.ts:233–257`: the method `getSkills` and the blank line after it. `logger`, `Skill` and `loadCatalog` stay in use in the file. Also delete its test case in `S/tests/unit/skills/services/skill-service.test.ts:195–203`: `it("returns resolved skills by configured names and skips unknown entries", …)` and the blank line after it.
4. In `S/src/agent-definition/utils/agent-md-parser.ts` and `S/src/agent-team-definition/utils/team-md-parser.ts`:
   - the constructor `constructor(message: string, public readonly filePath?: string)` becomes `constructor(message: string)`;
   - at each of the three `throw new …ParseError(` calls, delete the second-argument line `      filePath,`. The message template, which already contains the path, stays.
5. In `S/docs/modules/skills.md:225`, ``enable/disable, file upload/read/delete, `getSkills` and the skill file`` becomes `enable/disable, file upload/read/delete and the skill file`.

Steps 6–12 (SR-005) apply on top of `61b9af571e`; line numbers are that commit's. `evidence/SD-07-increment.diff` is the exact change.

6. `localTeamId`: delete it from the three kinds in `agent-team-definition/providers/team-definition-source-paths.ts` (`:15`, `:23`, `:33`) and where it is filled (`:77`, `:108`, `:153`, and `agent-package-definitions/providers/agent-org-folder-reader.ts:100`). In the same two files, `pathExists` and `ORG_DEFINITION_FILES` lose `export`.
7. `agent-definition/providers/application-owned-agent-source.ts`: delete `localAgentId` (`:22`, `:38`).
8. `agent-definition/providers/agent-definition-source-paths.ts`:
   - `AgentSourcePaths` keeps only `agentDir`, `mdPath`, `configPath` and `rootPath`; the three `find…` functions fill only these;
   - `findTeamLocalAgentSourcePaths` no longer calls `readTeamOwnership`;
   - the `warn` parameter goes, here and at the two calls in `file-agent-definition-provider.ts` (`update`, `delete`);
   - the two imports this leaves unused go.
9. `agent-definition/providers/team-local-agent-discovery.ts`: `readTeamOwnership` loses `export` and is otherwise unchanged, since listing and reading agents use it. `buildTeamLocalAgentFilePaths` no longer returns `normalizedLocalAgentId`; the local constant and its check stay.
10. `agent-team-definition/utils/scoped-team-member-resolution.ts`: delete `ownerApplicationId` from both types and from the built context.
11. Delete `AgentTeamDefinitionService.reloadAgentPackageDefinitions`, `SkillService.getDisabledSkills` and `DisabledSkillsStore.getDisabledSkills`.
12. The nine test files and `S/docs/modules/agent_package_definitions.md:202`, as In Scope of the requirements lists them.

## Change Scope (Mandatory)

- The 23 files of `evidence/SD-04-trial.diff` and the 20 of `evidence/SD-07-increment.diff`, 37 in all. Nothing else: no other test, no `typecheck-baseline.json` change (E13, E18), no build input. `S/docs/modules/agent_team_definition.md:188` names only the validator file, which stays.

## Terminology

- UNUSED-EXPORT: nothing outside the file names it.

## Use Cases And Production Paths (Mandatory)

- UC-002's runtime paths run the same code. Each module's interface only shrinks.
- UC-003, saving a team-local agent: GraphQL update → `AgentDefinitionService.updateAgentDefinition` → `FileAgentDefinitionProvider.update` → `findAgentSourcePaths` (paths only; no longer reads `team.md`) → write `agent.md` and `agent-config.json` → `getById` → `readTeamOwnership` (reads `team.md`, unchanged) → the saved agent.

## Task Design Health Assessment (Mandatory)

- Removing exports nobody imports makes each module's real interface visible.
- Removing two functions nobody calls leaves one path per question. Callers use `getCanonicalTeamDefinitionIdFromSourcePaths` and `assertValidFlatTeamDefinition`.
- `findAgentSourcePaths` now answers one question, where the files are. Who owns the agent is answered in one place, `readTeamOwnership`, when the agent is read.
- One full-reload method serves production: `AgentDefinitionService.reloadAgentPackageDefinitions`.

## Spines / Ownership Map

- Unchanged.

## Ownership Overlap Check (Principle 10)

- After the deletion, `assertValidFlatTeamDefinition` is the only flat-team validation entry (E5). Before, a never-called sibling that returned messages instead of throwing looked like a second one.
- `autobyteus-web`'s `SKILL_NAME_CONFLICT_CODE` and `ParsedTeamLocalDefinitionId` are the web app's own declarations, not imports of the server's (E3). The web keeps its own; the server's stay in their files.

## Existing Capability / Subsystem Reuse Check

- No new code.

## Dependency Rules

- Step 8 removes a type import from `../domain/models.js` and one name from the import of `./team-local-agent-discovery.js`, both inside `src/agent-definition`. Folder edges and pairs are unchanged (E7, E18).

## Interface Boundary Mapping / Check

- Every removed export has no importer anywhere in the repository (E3; typecheck E9).

## Empty Indirection Check (Principle 8)

- Not applicable.

## Folder Boundary Check

- 0 new pairs; review: no finding (E7).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change. No replacement, no re-export.
- Whole-file check of the 25 touched source files on the final tree (E15, E16, E18):
  - `--noUnusedLocals --noUnusedParameters` reports nothing in them;
  - the export scan reports none;
  - the member scan gives 36 hits, each traced. All are read through an equal type, except two that stay with a reason: `SkillService.resetInstance` (autobyteus-135) and `AgentOrgFolderReader.kind`, which an interface in an untouched file requires (FU-004, DEC-009).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `validateFlatTeamDefinition` as a message-returning variant | Never called since `37d05c7f71`. A variant kept for possible use is dead code (principle 17). |
| Keep the `FlatTeamDefinitionLookup` re-export for importers of the validator | No file imports it from there; importers use the resolver (E5). |
| Keep `getSkills` and its test | DESIGN.md rule 11: production keeps no method only a test reads; the test of a removed method goes with it (E12). |
| Keep the early `team.md` read so an unreadable file still stops a save before it writes | It was never a check: its result fills fields nobody reads. A save was already not all-or-nothing (DEC-008). |
| Keep the Team service's reload, or the disabled-skills getter, for the tests | DESIGN.md rule 11. The tests have the production way to do both (DEC-007). |
| Keep the parse errors' `filePath` for future callers | Nothing has read it since `fd063bdc00`; the message carries the path (E12). |

## Change / Refactor Sequence

1. Steps 1–5 are done (`61b9af571e`). One more commit: steps 6–12 (`git apply evidence/SD-07-increment.diff` gives exactly this on the current branch).
2. Checks:
   - cycle check (commit first) with its review block;
   - AC-001 greps, the flag tool, the member scan and the export scan;
   - `pnpm typecheck` (the gate);
   - `tsc --noUnusedLocals --noUnusedParameters` filtered to the touched files;
   - emitted-JS comparison;
   - build first, then the suites of AC-003.

## DESIGN.md Rule 12 Obligations

- Not triggered (E11). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- The deleted code has no caller. Step 8 removes no module edge at run time: the dropped import is type-only, and the other module is still imported.
- Saving a team-local agent when `team.md` exists but cannot be read (not missing, not malformed): the user gets the same error, but the change is now saved. Accepted in DEC-008.
- Deleting: the provider's `delete` no longer reads `team.md`, but the service refuses to delete a team-local agent first, so no user sees a difference (E17).
- A log that prints a whole parse-error object (not only its message) no longer shows a separate `filePath` property. The path is still in the message, and today's callers log only the message or `String(error)` (E12).

## Design Walk (Mandatory)

- UC-001, measured on the trial:
  - greps as AC-001;
  - 76/220/254, 0 new pairs, no review finding;
  - flag tool: 32 flags before; the trial removes them all (SD-01).
- UC-002, measured on the trial:
  - JS as AC-002: 9 files identical (SD-05, SD-06);
  - typecheck gate PASS at the baseline;
  - 78 suites after rebuilding the server: 70 passed, 7 skipped, and only the known root-only E-002/E-004 failed (SD-06).
- With SR-005, on the final tree (SD-08): greps, scans and the flag tool as AC-001; 76/220/254, 0 new pairs, no finding; 6 of 25 files identical JS; gate PASS at the baseline; 81 suites: 73 passed, 7 skipped, and only E-002/E-004 failed.
- UC-003, probed before and after (SD-08), `team.md` readable: saved, no warning; malformed: saved, warnings 2 → 1; unreadable: the same error, files unchanged → written.

## Guidance For Implementation

- Setup is done in this worktree: install, `pnpm exec prisma generate`, `pnpm prepare:shared` (pnpm is at `PATH=/tmp/pnpmbin:$PATH`).
- The server `dist/`, the devkit and Brief Studio's importable package were built from a trial tree, and the trial was then reverted. After applying the change, rebuild the server before the e2e suites: `pnpm -C autobyteus-server-ts build`. The devkit and Brief Studio's importable package do not depend on these files.
- Typecheck: use the gate, `pnpm -C autobyteus-server-ts typecheck`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket` from the repository root.
- Flag tool: `python3 -I /tmp/rank-dead.py <worktree>/autobyteus-server-ts`. If `/tmp` was cleared, copy it from `/home/autobyteus/data/memory/semantic/team-local-agent%3Asoftware-engineering-team%3Asolution-designer/tools/`, which also has `emit-cmp.cjs`.
- Member scan: the script in `evidence/CR-01-dead-members.txt`; export scan: the script in `evidence/SD-08-remeasure-cr001.log`. Both, with the member scan as `scan-dead-members.cjs`, are also in that `tools/` folder. The member scan reads its files from `git diff e19bc82c07 HEAD`: commit first.
- Tests: `pnpm exec vitest run $(cat <ticket>/evidence/SD-07-test-files.txt) --no-watch --maxWorkers=2` from `autobyteus-server-ts`. Run one heavy job at a time.
- Constraints:
  - no user nodes or real data; no release, publish, version or tag;
  - do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`;
  - never commit `dist/`: stage by path.
