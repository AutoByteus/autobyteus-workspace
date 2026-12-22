# Investigation Notes · Round 34 · Dead-exports sweep part 3

## Initial Request And Clarifications

- Task **autobyteus-150** (Round 34, part of autobyteus-98) from /project_task_manager, IN_PROGRESS 2026-12-21, after autobyteus-149 closed. "Re-measure the 32 flags on this base (673baca1f7) before the cut."
- Scope from the Task text: `src/agent-definition` (9 flags), `src/agent-team-definition` (13) and `src/skills` (10). 30 declarations lose `export`, 2 never-called functions are deleted, and the validator's dead re-export goes. No test-only names, no test change. Small / Low.
- Standing direction for Task 98 (the user): "you decide, same approach, slowly and steady". One part Task per round.
- Constraints: rule files only with the user's yes; no release or tag; no node or real data touched; no test change; `app-data-migrations/frozen/` untouched; one heavy job at a time.
- Done when: merged; typecheck at the baseline; the touched modules' tests green with the build output built first, apart from known failures; cycle counts re-measured; cleaned up; follow-ups recorded.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3`, branch `codex/dead-exports-sweep-3`. Created right after `git fetch origin personal` from origin/personal `673baca1f7`. The throwaway `/tmp/exp-r34` (branch `exp/r34`) of the first measurement is removed.

## Evidence

All measurements are in `evidence/SD-01-measure.log`, made on `673baca1f7` with `evidence/SD-00-trial.diff` applied. S = `autobyteus-server-ts`.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | This is part 3 of the dead-exports sweep (parts: autobyteus-141, -143, -145). The flag tool finds 1744 flags in `S/src`; Round 33 left 1746. | Task text; SD-01 |
| E2 | In the three folders the flag tool reports 32 flags, all UNUSED-EXPORT, the same 32 as on `150b52b217`. Nothing in the three folders changed between `150b52b217` and `673baca1f7`, and the trial applies cleanly. | SD-01; `git diff --stat 150b52b217 673baca1f7 -- <folders>` (empty) |
| E3 | Repo-wide, outside `S/src` only `autobyteus-web` declares two of the names, as its own independent declarations: `SKILL_NAME_CONFLICT_CODE` (`autobyteus-web/utils/skills/skillNames.ts:6`) and `ParsedTeamLocalDefinitionId` (`autobyteus-web/utils/teamLocalDefinitionId.ts:6`). No other file, script or doc names any of the 32. | `git grep` |
| E4 | 30 of the 32 are used only in their own file: 23 types and 7 values. The values are the classes `ApplicationOwnedAgentConfigParseError` and `AgentTeamDefinitionConfigParseError`, and the consts `teamRevisionFor`, `listIntegrationFolderNames`, `SKILL_NAME_CONFLICT_CODE`, `listRuntimeDefaultSkillFolders` and `uniqueSkillFolders`. | SD-01 (removed lines) |
| E5 | Two functions have never been called. `getLocalTeamIdFromSourcePaths` (`agent-team-definition/providers/team-definition-source-paths.ts:69–71`) was added in `c0fd64e68b` (2026-05-18). `validateFlatTeamDefinition` (`agent-team-definition/services/flat-team-definition-validator.ts:10–21`) was added in `37d05c7f71` (2026-09-01). In the validator file, `export type { FlatTeamDefinitionLookup } from "./flat-team-definition-resolver.js";` (`:8`) re-exports a type that no file imports from there. Importers take it from the resolver. `assertValidFlatTeamDefinition` stays: it has three importers. The validator file stays and is still listed in `S/docs/modules/agent_team_definition.md:188`. | `git grep`; `git log -S` |
| E6 | Whole-file check after the change: `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` reports nothing in the 21 touched files, and a private-member read scan finds none. The validator's imports stay in use by `assertValidFlatTeamDefinition`. That scan covered private members only; the architecture review's scan of all members found three more (E12). | SD-01 |
| E7 | Cycle check on the trial (temporary local commit): totals 76/220/254, 0 new reciprocal pairs, review: no finding. | SD-01 |
| E8 | Emitted JavaScript (`ts.transpileModule`, ESNext, ES2022, comments removed): 12 of 21 files identical (type-only changes). The other 9 differ only by the dropped `export` of the 7 values and the two deleted functions. | SD-01 |
| E9 | Typecheck gate on the trial: PASS, production 0, tests 840 in 272 (the baseline). | SD-01 |
| E10 | Tests. Built first, as TESTING.md "In-repository applications" says: the server, the devkit, then the offline reinstall and Brief Studio's importable package. Ran the 76 suites that import a touched module directly (`evidence/SD-02-test-files.txt`), `--maxWorkers=2`: 69 passed, 6 skipped, 1 failed (2 of 762 tests). | SD-01 |
|  | The failure is `tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts` E-002 and E-004. It predates this Round and is known as `tickets/done/application-configuration-follow-ups` FU-010: they block a removal with `chmod 0o555`, which root ignores, and this container runs as uid 0. | |
|  | The first measurement's other failures are gone. The image-host defaults were fixed by autobyteus-149, and the missing build output is built first. | |
| E11 | No build input changes: only `S/src/**/*.ts` declarations change. No package manifest, script, config or generated file. | SD-00 |
| E12 | (SR-003, ARCH-REV-001 AR-001) Three members of touched files are read by no production code. | evidence/AR-01-dead-members.txt (the reviewer's scan); `git grep` |
|  | `SkillService.getSkills` (`S/src/skills/services/skill-service.ts:233–256`, with the blank line after it): `716a570374` (2026-05-31) removed its last two production callers. Only one test case (`tests/unit/skills/services/skill-service.test.ts:195–202`) and the doc line `S/docs/modules/skills.md:225` name it. `autobyteus-web/stores/skillStore.ts`'s `getSkills` is an unrelated computed property. DESIGN.md rule 11: no production method that only tests read. | |
|  | `AgentMdParseError.filePath` (`S/src/agent-definition/utils/agent-md-parser.ts:10`) and `TeamMdParseError.filePath` (`S/src/agent-team-definition/utils/team-md-parser.ts:9`): public readonly constructor fields, set at each parser's three throw sites and never read. Every message already contains the path. Callers use `instanceof`, `error.message` or `String(error)` (`file-agent-definition-provider.ts:121`, `:333`; `application-owned-agent-source.ts:106`; `team-local-agent-discovery.ts:136`, `:230`). Tests check only `toBeInstanceOf`. The parsers' own `filePath` parameter is used for the message and stays. | |
| E13 | (SR-003) Trial of SD-00 plus the three removals, the test case and the doc line (evidence/SD-04-trial.diff: 23 files, +33/−92). | evidence/SD-05-remeasure.log |
|  | Typecheck gate PASS at 840 in 272. The whole-file check gives the same 60 diagnostics as SD-03, none in touched files. | |
|  | Pairs 76/220/254, 0 new, no review finding. | |
|  | 9 of 21 source files emit identical JS. The two parsers and `skill-service.ts` now also differ, only by the removed field, its assignment and the second argument, and by the removed method. | |
|  | After rebuilding the server, the 76 suites: 69 passed, 6 skipped, and only the root-only E-002/E-004 failed (761 tests, one fewer: the deleted case). | |
| E14 | (SR-004) The user asked to bring the branch onto the latest personal while the change is still in review. origin/personal `e19bc82c07` (361 commits past `673baca1f7`) merged as `ff3797fcf3` without conflict. None of the 23 files of SD-04 differs between the two bases, and SD-04 applies unchanged. | evidence/SD-06-remeasure-merged.log |
|  | Flags: 1748 before, the same 32 in the three folders; 1716 after, 0 in the three folders. | |
|  | Typecheck gate PASS at the new baseline (production 0, tests 773 in 265). 52 unused diagnostics server-wide, none in touched files. Pairs 76/220/254, 0 new, no review finding. 9 of 21 source files emit identical JS. | |
|  | Two new suites import a touched module (`search-memory-owners.e2e`, `memory-owners`), so 78 suites: 70 passed, 7 skipped, and only the root-only E-002/E-004 failed (770 tests: 717 passed, 51 skipped, 2 failed). | |
| E15 | (SR-005, CRR-001 CR-001) A type-aware scan of every member finds more that are filled and never read. SR-003's claim that none remained was wrong: that scan matched names within a file and ran before the removals. | evidence/CR-01-dead-members.txt (the reviewer's scan); CR-02-probe.diff; `git grep`; reads |
|  | `localTeamId` on all three kinds of `ResolvedTeamSourcePaths`: its only reader was `getLocalTeamIdFromSourcePaths`, which this round deletes. | |
|  | `localAgentId` on `ApplicationOwnedAgentSourcePaths`: never read. | |
|  | The seven ownership fields of `AgentSourcePaths`: only `team-local-agent-discovery.test.ts:84–89` reads three of them. `update` and `delete` in `file-agent-definition-provider.ts` use the paths only. | |
|  | In the files that removal adds: `normalizedLocalAgentId` (`team-local-agent-discovery.ts:110, 118`) is never read, and `ORG_DEFINITION_FILES` (`agent-org-folder-reader.ts:24`) is exported and used only in its file. | |
|  | Found by my run on the final tree, not in CR-01: `ownerApplicationId` on `ScopedMemberResolutionContext` (`scoped-team-member-resolution.ts:7`) is copied from the source at `:26` and never read. `resolveScopedAgentMemberRef` reads only `containingTeamId` and `containingTeamOwnershipScope`. Without that copy, the same field on `ScopedMemberResolutionSource` has no reader either. | |
|  | Also not in CR-01, because the scan's "name-level readers" column counts any member with the same name: | |
|  | `SkillService.getDisabledSkills` has no caller at all; its one "reader" is its own call to the store's method of that name. Without it, `DisabledSkillsStore.getDisabledSkills` is called only by `tests/unit/skills/disabled-skills-store.test.ts`. | |
|  | `AgentTeamDefinitionService.reloadAgentPackageDefinitions`: production calls only `AgentDefinitionService`'s method of that name (the GraphQL mutation, the package service, the built-in bootstrapper). Six test files call the Team service's, and one stubs it. Both methods run the same `reloader.reloadAllPackages()`. | |
|  | `logger.error` in `skill-service.ts:42` is never called, and the two consumers that receive this `logger` accept only `warn`. The architecture reviewer found it by reading: neither scan sees members of an object literal without a declared type. | `git grep -nw logger`; the reviewer's message, 2026-12-22 |
|  | A type-aware scan of exports finds one the flag tool cannot see, since another module exports the same name: `pathExists` in `team-definition-source-paths.ts`, used only in its file. | SD-10 (script) |
| E16 | (SR-005) The scan on the final tree gives 36 hits. A hit means no reader through that exact type; each was traced by hand to a call site, not only to an equal name. | evidence/SD-10-remeasure-sr006.log; `git grep` |
|  | Read through a structurally equal type, or by structural access: the ownership and `sourceInfo` fields of the `readAgentFromPaths` callback (`agent-definition-node-reader.ts`), the application source lookups' fields, `ProcessorOption` and its registry method, `usingLastGood` and the location fields, error `code` (`api/graphql/types/agent-team-definition.ts:448`), the admission entries (`definition-admission-service.ts:128–191`), the validator's input, `managedSource` (`workspace-skill-materializer.ts:200–262`), and the skill config's getters. | |
|  | `kind` in the `Extract<…>` of `team-definition-source-paths.ts:92` is a type filter, not a field. | |
|  | `subject: "agent_team"` on the Org-owned kind of `ResolvedTeamSourcePaths` narrows a field of `AgentOrgOwnedDefinitionSourcePaths`, which `skill-discovery.ts:89–92` reads. It keeps an agent's source from being passed as a team's. Stays. | |
|  | `SkillService.resetInstance`: only tests call it; autobyteus-135 owns that pattern. Stays. | |
|  | `kind` on `AgentOrgFolderReader`: required by the interface `DefinitionFolderReader` (`agent-package-definition-types.ts:107`). Readers are looked up by key, and nothing reads it. FU-004. | |
|  | `AgentOrgDefinitionService.reloadAgentPackageDefinitions` (an untouched file) has no caller either. FU-005. | |
| E17 | (SR-005, SR-006) What saving and deleting a team-local agent do with `team.md`, measured on `61b9af571e`, on SR-005's trial without the early read, and on SR-006's trial with it. | evidence/SD-10-remeasure-sr006.log (probe and its script); `file-agent-definition-provider.ts` `update`, `delete`, `getById`; `agent-definition-service.ts:438–446` |
|  | Today `update` reads it twice: in `findAgentSourcePaths`, then in the closing `getById`, which needs the owner's name. Malformed: saved, two warnings. Unreadable for another reason: the save fails before anything is written. | |
|  | Without the early read, a malformed file gives one warning, and an unreadable one fails the save after the files are written. CR-001 says the update would no longer fail; the measurement corrects that. The Project Task Manager did not accept this change in Round 34. | |
|  | With the read kept, all six results (update and delete; readable, malformed, unreadable) are the same as today. | |
|  | In production the provider's `delete` is never reached for a team-local agent: the service refuses first. | |
| E18 | (SR-006) Trial of `evidence/SD-09-increment.diff` on `61b9af571e` (19 files, +54/−91; the whole change is now 36 files, +87/−183). | evidence/SD-10-remeasure-sr006.log |
|  | Typecheck gate PASS (0; 773 in 265). 52 unused diagnostics, none in touched files. Pairs 76/220/254, 0 new, no review finding. Flags 1715, 0 in the three folders. 6 of 24 source files emit identical JS. The export scan reports none. | |
|  | Three more suites (`org-local-roundtrip`, `application-definition-runtime-readiness`, `disabled-skills-store`), so 81: 73 passed, 7 skipped, and only the root-only E-002/E-004 failed (791 tests: 738 passed, 51 skipped, 2 failed). `logger.error` was removed after that run; the gate, the build and the 18 skill suites were rerun after it (197 passed, 1 skipped). | |
|  | `github-agent-package-import` is live-gated and among the skipped; its one-line edit rests on the typecheck. | |
|  | The new test case fails when the `readTeamOwnership` call is taken out. | |
| E19 | (SR-006) origin/personal moved to `08e2a74b86` (46 commits, autobyteus-910) before the handoff; merged as `3bc6316e18` without conflict. None of the 36 files of this change differs between the two bases, SD-09 applies unchanged, and the merge adds no user of a removed name and no suite. | evidence/SD-11-remeasure-merged.log |
|  | Everything is as in E18, except the flag total: 1716 server-wide after the change (1749 before it on this base). | |

## Notes

- NAS-80 (autobyteus-827 B) and the seven app-data-migration registration-order tests (827 C) are not in the 76 suites. They are recorded as predating if a later stage sees them.
