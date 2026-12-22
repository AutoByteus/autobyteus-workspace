# Round 34 · Dead-exports sweep part 3: `src/agent-definition`, `src/agent-team-definition` and `src/skills`

## Document Status

- Status: **Approved** (SR-001, 2026-12-21) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-150's saved text. No decision needs the user.
- Task **autobyteus-150** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `08e2a74b86`, merged into the branch as `3bc6316e18` (SR-006); before that `e19bc82c07` (SR-004) and `673baca1f7`.
- SR-003 (2026-12-21, ARCH-REV-001 AR-001): three dead members of touched files are added, with the one test case and the doc line that name the dead method (E12). The Task text's "no test change" assumed nothing more needed removal. DESIGN.md rule 11 requires deleting a method only a test reads, together with its test. The Project Task Manager is informed.
- SR-005 (2026-12-22, CRR-001 CR-001): the rest of the dead members and exports of the touched files are removed (E15, E16). Nine more test files change because they name removed members (DEC-007).
- SR-006 (2026-12-22): no behaviour changes. SR-005 had dropped the read of `team.md` before a save; the Project Task Manager did not accept its effect, so the read stays (REQ-004, DEC-008). One more dead member goes: `logger.error` in `skill-service.ts` (E15). The Project Task Manager is informed.
- SR-007 (2026-12-22, ARCH-REV-003 AR-002): the `validation` field that `inspectSkillSource` returns goes, with the return value that only filled it (E20).
- SR-008 (2026-12-22, ARCH-REV-004 AR-003): the branch of `inspectSkillSource` that never runs goes too. The method now takes a GitHub source only and is named `inspectGitHubSkillSource` (E21).
- Evidence: investigation-notes.md E1–E21.

## Problem And Desired Outcome

- **The problem:** 32 dead-export flags in three folders (E2). Verified, they are:
  - 30 exports used only in their own file (E4);
  - 2 functions never called since they were added, plus a re-export nothing imports (E5);
  - in touched files, a method only a test reads and two error fields nothing reads (E12);
  - members that are filled but never read, one of them orphaned by the deletions above, and more methods that no production code calls (E15).
- **Desired:**
  - the 30 lose `export`;
  - the 2 functions and the re-export are deleted;
  - `SkillService.getSkills` (with its one test case and doc mention) and both parse errors' `filePath` fields are deleted;
  - the dead members of E15 are deleted, with the code that only fills them;
  - nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the modules' interfaces; the module-cycle check | Exports without importers; dead functions and a dead re-export (E4, E5) | None of them remain. Pairs stay 76/220/254, 0 new pairs, no review finding | Task text |
| UC-002 | Behaviour · Passing through | At runtime: agent definitions (sources, files, visibility), team definitions (config, source paths, member resolution, flat-team validation), skills (catalog, installers, conflicts, default folders) | As today | Unchanged | Task text |
| UC-003 | Behaviour · Preserved | The user saves a change to a team-local agent (an agent inside a team's folder) | The save reads the owning team's `team.md` before writing and again after writing, to return the saved agent. If the file exists but cannot be read, the save fails before anything is written (E17) | Unchanged in every state of `team.md` | Project Task Manager, 2026-12-22; E17 |

### Rejected Or Unclear Scenarios

- Deleting a team-local agent: the service refuses it before the touched code runs (`agent-definition-service.ts:443–445`). The provider's `delete` also behaves as before (E17).

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from the 30 declarations of E4 (design-spec step 1 lists them).
- Delete `getLocalTeamIdFromSourcePaths`, `validateFlatTeamDefinition` and the validator's re-export of `FlatTeamDefinitionLookup` (E5).
- Delete `SkillService.getSkills`, its test case "returns resolved skills by configured names and skips unknown entries", and the mention of `getSkills` in the doc sentence at `S/docs/modules/skills.md:225` (E12).
- Delete `public readonly filePath?: string` from the constructors of `AgentMdParseError` and `TeamMdParseError`, and the second argument `filePath` at each parser's three throw sites (E12).
- SR-005 to SR-008, all under `S/src` (E15; `evidence/SD-14-increment.diff` is the exact change on top of `61b9af571e`):
  - `localTeamId` on the three kinds of team source paths, with the four places that fill it;
  - `localAgentId` on `ApplicationOwnedAgentSourcePaths`;
  - the seven ownership fields of `AgentSourcePaths`, with the code that fills them. The `readTeamOwnership` call in `findTeamLocalAgentSourcePaths` stays, its result unused, with a comment that says why (DEC-008);
  - `normalizedLocalAgentId` in the result of `buildTeamLocalAgentFilePaths`;
  - `ownerApplicationId` on `ScopedMemberResolutionContext` and `ScopedMemberResolutionSource`;
  - `AgentTeamDefinitionService.reloadAgentPackageDefinitions`, `SkillService.getDisabledSkills` and `DisabledSkillsStore.getDisabledSkills`;
  - `error` of the `logger` object in `skill-service.ts:42`;
  - `validation` in the result of `SkillService.inspectSkillSource`, and the return value of `assertNoIncomingSkillNameConflicts`, which becomes `void`. The check still runs at the same place, throws on a conflict and logs the notices (E20);
  - the branch of `inspectSkillSource` for other than GitHub sources. The method becomes `inspectGitHubSkillSource`, takes only `path` and `excludedSourcePath`, inspects the repository and then runs the name check, in the same order as today. Its two callers in `skill-source-service.ts` follow (E21);
  - `export` on `ORG_DEFINITION_FILES` and the `pathExists` of `team-definition-source-paths.ts`.
- The tests and the doc that name removed members (DEC-007):
  - `team-local-agent-discovery.test.ts`: the three expectations on removed fields go; one case is added for REQ-004;
  - the second of two consecutive full reloads in five files (`agent-package-private-skills.e2e`, `agent-packages-graphql.e2e`, `agent-team-definitions-graphql.e2e` twice, `skill-name-catalog-graphql.e2e`, `github-agent-package-import.integration`), with the import where nothing else uses it;
  - `org-owned-team-local-agent.test.ts` calls `packageDefinitions.reloader.reloadAllPackages()`, which is what the removed method did, and loses six unused imports;
  - `application-definition-runtime-readiness.test.ts`: the stub of the removed method and the expectation that it is not called;
  - `disabled-skills-store.test.ts`: checks the same ten cases through `isDisabled` and the stored file;
  - `S/docs/modules/agent_package_definitions.md:202` names the one service whose reload is used.

### Out Of Scope

- Any behaviour or value. Any test other than those above.
- Whether a save should read `team.md` before writing (FU-006).
- `DefinitionFolderReader.kind` (FU-004) and the other flags of `src/agent-package-definitions`; `AgentOrgDefinitionService.reloadAgentPackageDefinitions` (FU-005). Both belong to later parts of the sweep (DEC-009).
- `assertValidFlatTeamDefinition` and the validator file (E5).
- `autobyteus-web`'s own `SKILL_NAME_CONFLICT_CODE` and `ParsedTeamLocalDefinitionId` (E3).
- `…ForTests` hooks (autobyteus-135).
- Flags in other folders (later parts of the sweep).
- The remove-built-in-project-task-manager root failure (FU-010 of application-configuration-follow-ups).
- Rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as AC-002 states, file by file.
- Listing and reading team-local agents still read `team.md` for the owner's name, with the same fallback and warning.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of In Scope is done as stated. Nothing else in the touched files changes. After the change, no member of a touched source file is without a production reader, except those E16 lists with a reason. | E4, E5, E12, E15, E16 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary, and the tests of AC-003 pass. | E8, E10, E18 |
| REQ-003 | All | All of: | E2, E6, E7, E9 |
|  |  | Cycle check: totals 76/220/254, 0 new pairs, no review finding. | |
|  |  | Typecheck gate passes at its baseline. | |
|  |  | In the 3 folders the flag tool reports no flag. | |
|  |  | `--noUnusedLocals --noUnusedParameters` reports nothing in the touched files. | |
| REQ-004 | UC-003 | Saving a team-local agent behaves as today in every state of `team.md`: | E17 |
|  |  | Readable: saved, no warning. | |
|  |  | Malformed: saved, and the "Falling back to team id" warning is logged twice. | |
|  |  | Unreadable for another reason: fails with the read error before any agent file is written. | |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | Grep checks: | Grep, flag tool, cycle check |
|  |  | For each of the 30 names of design-spec step 1, `git grep -nE "^export (declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` is empty. | |
|  |  | The declaration is still found once, in its file. | |
|  |  | `git grep -nw -e getLocalTeamIdFromSourcePaths -e validateFlatTeamDefinition -- S` is empty. | |
|  |  | `git grep -n "export type { FlatTeamDefinitionLookup }" -- S/src/agent-team-definition/services/flat-team-definition-validator.ts` is empty. | |
|  |  | `git grep -nw getSkills -- S` is empty. | |
|  |  | `git grep -n "readonly filePath" -- S/src/agent-definition/utils/agent-md-parser.ts S/src/agent-team-definition/utils/team-md-parser.ts` is empty, and no `new AgentMdParseError(` or `new TeamMdParseError(` call passes a second argument. | |
|  |  | `git grep -nw localTeamId -- S/src/agent-definition S/src/agent-team-definition S/src/agent-package-definitions` is empty. | |
|  |  | `localAgentId` is not in `application-owned-agent-source.ts`; `ownershipScope`, `ownerTeamName`, `ownerApplication…`, `ownerPackageId` and `ownerLocalApplicationId` are not in `agent-definition-source-paths.ts`; `ownerApplicationId` is not in `scoped-team-member-resolution.ts`. | |
|  |  | `normalizedLocalAgentId` occurs twice, as the local constant of `buildTeamLocalAgentFilePaths` and its use. `ORG_DEFINITION_FILES` occurs only in its own file, without `export`. The `logger` of `skill-service.ts` has only `info` and `warn`. `git grep -nw inspectSkillSource -- S` is empty; `inspectGitHubSkillSource` returns `inspection` and has no condition on a layout; `assertNoIncomingSkillNameConflicts` returns `void`. | |
|  |  | `git grep -nw getDisabledSkills -- S/src S/tests S/docs` and `git grep -nw reloadAgentPackageDefinitions -- S/src/agent-team-definition` are empty; `export const pathExists` is not in `team-definition-source-paths.ts`. | |
|  |  | The export scan (the script in `evidence/SD-10-remeasure-sr006.log`) on the touched source files reports none. | |
|  |  | The member scan (the script in `evidence/CR-01-dead-members.txt`) on the committed change gives the 36 hits of `evidence/SD-10-remeasure-sr006.log`, each traced in E16, and `SkillSourceService.resetInstance` (E21). | |
|  |  | The scan of literal fields and ignored results (the script in `evidence/AR-03-unread-literal-fields.txt`) gives no RET hit and only LIT hits traced there. | |
|  |  | The two dead-branch scans (scripts in `evidence/AR-05-dead-branches.txt`) give only the hits ruled on there. | |
|  |  | Flag tool on the 3 folders: no flag. | |
|  |  | `check.mjs --ticket`: totals 76/220/254, 0 new pairs; review: no finding. | |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, `target: ES2022`, comments removed), unified diff per modified file against the base (`08e2a74b86`): | Emitted-JS comparison |
|  |  | identical for type-only changes (6 of 25 files); | |
|  |  | otherwise only the dropped `export` keywords of the 7 values, the two deleted functions, the deleted `getSkills` method, and in the two parsers the removed `filePath` field, its assignment and the second constructor argument (E8, E13); and the SR-005 to SR-008 items of In Scope (E18, E20, E21). | |
| AC-003 | REQ-002, REQ-003 · UC-002 | Tests and typecheck: | Typecheck, suites |
|  |  | `pnpm -C autobyteus-server-ts typecheck` passes: production 0, tests 773 in 265 (the baseline since SR-004's base), with `typecheck-baseline.json` unchanged. | |
|  |  | `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` shows nothing in the touched files. | |
|  |  | Built first (server, devkit, offline reinstall, Brief Studio importable package). Rebuild the server after the change. Then the 87 suites of `evidence/SD-14-test-files.txt` pass with `--maxWorkers=2`, apart from the 7 that skip and the known root-only E-002/E-004 (FU-010 of application-configuration-follow-ups). | |
|  |  | NAS-80 (autobyteus-827 B) and the seven app-data-migration order tests (827 C) are recorded as predating if seen. | |
|  |  | The only test changes are the deleted `getSkills` case and the nine files of `evidence/SD-14-increment.diff`; none has an unused name. | |
| AC-004 | REQ-004 · UC-003 | With a folder in the place of `team.md`, `FileAgentDefinitionProvider.update` on a team-local agent rejects with `EISDIR` and `agent.md` is unchanged. | New case "does not write a local agent's files when its team.md cannot be read" in `team-local-agent-discovery.test.ts` |
|  |  | The readable and malformed states, before and after the change: same result, same number of warnings. | The probe in `evidence/SD-10-remeasure-sr006.log`, run once and not kept |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, MCP, CLI or file contract changes. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round. This is part 3 of the sweep, as the Task text sets it (E1). | User · Applies |
| DEC-002 | Delete the two never-called functions and the dead re-export (E5): they have had no caller since they were added, and the live paths (`getCanonicalTeamDefinitionIdFromSourcePaths`, `assertValidFlatTeamDefinition`) stay. | Solution Designer · Decided |
| DEC-003 | Whole-file check of every touched file, as in every round. Since SR-003 it covers all members, not only private ones. Since SR-005 it is a type-aware scan run on the final tree, after all removals, and since SR-007 also a scan of object-literal fields and ignored return values, which have no declared member to find (E20). Since SR-008 it also scans for branches production never runs: arguments with one value in every production call, and conditions the types rule out (E21). It covers the source files SR-005 and SR-008 add (E12, E15, E16). | Solution Designer · Decided |
| DEC-006 | Delete `getSkills`'s one test case with the method (DESIGN.md rule 11). This narrows the Task text's "no test change", which assumed nothing more needed removal. It is within the user's standing Task 98 direction; the Project Task Manager is informed. | Solution Designer · Decided |
| DEC-007 | DESIGN.md rule 11: production keeps no member only tests read, so the tests that name one change with it. No production behaviour loses its check. `team-local-agent-discovery.test.ts` still checks the three owner values on the listed agent, which is what production uses. The five dropped reloads each follow `AgentDefinitionService`'s reload of the same package store. The disabled-skills cases check `isDisabled` and the stored file, which is what production uses. | Solution Designer · Decided |
| DEC-008 | Keep the `team.md` read before the write, although its result is no longer used. SR-005 removed it and accepted that an unreadable file would fail the save after writing. The Project Task Manager refused that inside a cleanup round, which promises no behaviour change. The call gets a comment that says why it stays, and a test. Whether the read is worth having is FU-006, for the user. | Project Task Manager · Decided (outcome); Solution Designer · Decided (how) |
| DEC-009 | Where the check stops: a member that a touched file declares by itself is removed here; one that an untouched file requires is not. So `DefinitionFolderReader.kind` waits for the part that takes `src/agent-package-definitions`: `AgentOrgFolderReader` cannot drop it alone, and that folder is a later part of the sweep (FU-004). `DisabledSkillsStore.getDisabledSkills` is in an untouched file, but this change removes its only production caller, so it goes here. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E11). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, then code review; finalization without asking; no release or tag. Tell the Project Task Manager the merge commit, and send it the follow-ups file. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003
- UC-003 → REQ-004 → AC-004
