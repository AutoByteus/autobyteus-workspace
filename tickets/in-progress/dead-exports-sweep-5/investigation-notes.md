# Investigation Notes · Round 36 · Dead-exports sweep part 5

## Initial Request And Clarifications

- Task **autobyteus-159** (Round 36, part of autobyteus-98) from /project_task_manager, IN_PROGRESS. Re-read before this hand-off: no comment changes the direction.
- WHAT (Task text): `src/agent-packages` (9 flags), `src/collaboration-definition-admission` (4), `src/personal-settings` (4), `src/skill-update-notices` (14), "Count again at the start"; Round 35's FU-002, FU-004 and FU-001; autobyteus-158's FU-002.
- WHY NOW, the user, 2026-12-29: "Anyway, we should do dependency round, right? Continue to do the dependency ... you're continuing to improve the dependencies".
- CONSTRAINTS (Task text): "No behaviour change; a change of behaviour comes to me before the design. Expected Small / Low." "Rule files: correct a statement this round makes wrong and list it; a new rule comes to me with exact wording." "No release or tag. Do not touch the user's running agents or real data; do not restart or update a running node. One heavy job at a time."
- DONE WHEN (Task text): "Merged on `personal`, verified (typecheck at baseline, touched tests green, module-cycle counts), worktree and branch cleaned up, follow-ups recorded."
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5`, branch `codex/dead-exports-sweep-5`. Investigated on `d6fa808bec`; moved to `f32d3d37a1` before the first commit. Those 22 commits (autobyteus-1029, web and SDK) change nothing in `S/src` and none of the 54 files. The gates and the flag count ran again there; the suites and mutants ran on `d6fa808bec`.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, handoff.md, design-principles.md, `DESIGN.md` (rules 11, 12), `TESTING.md`, `TEST-CATALOG.md`, Round 35's and autobyteus-158's tickets.

## Evidence

S = `autobyteus-server-ts`; K = `S/src/agent-packages`; C = `S/src/collaboration-definition-admission`; P = `S/src/personal-settings`; N = `S/src/skill-update-notices`. Line numbers are of the base. All source files of the four folders were read in full.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | 30 flags in the four folders: 21 UNUSED-EXPORT, 9 TEST-ONLY. The Task counted 31; autobyteus-158 already dropped the `export` of the missing one, `DefinitionRevisionConflictError`. `S/src` has 1636 flags; 1609 after the trial. | SD-02, section 1 |
| E2 | Two more unused names in the touched files: the tool counts `DefinitionKind` and `DefinitionProblem` of `S/src/api/graphql/types/definition-problems.ts` as TEST-ONLY, but the tests only name the GraphQL types of the same name inside query texts. | `git grep`; `scan-exports.cjs` |
| E3 | Filled and never read, in source or tests other than as a copied value: | SD-02, sections 6, 7; `refs.cjs` |
|  | C: `mutationOwner`, `expectedFamily`, `ownerAction`, `sourceClass` of the unavailable result and of the Team and Org admission entries; `subjectKind`, `markdownPath`, `configPath` of `RegisteredDefinitionSource`. The GraphQL layer (`definition-problems.ts`) reads none of them. | |
|  | K: `shell` of the tar command (always false); `defaultBranch` and `installedRevision` of a replacement (the caller has them from its own check); the returned records of the registry's four writers. | |
|  | N: `activationKind` of `TrackedRun`; the `tracker` member of `SkillUpdateNotices` (tests only); the metadata label `skill_update_notice`, unread since `02c1d8b92d`. C: the revision `commit` returns. | |
| E4 | Branches that cannot run: | Reads; callers by `refs.cjs` |
|  | K `agent-package-service.ts:336–345`: "no installed revision". The installer always returns the commit it downloaded and the default branch. | |
|  | K `github-agent-package-installer.ts`: `replacementActive` is always true once a replacement exists; "extraction failed" after the loop; an empty candidate. | |
|  | K `agent-package-root-settings-store.ts:54`: no `getAppRootDir`. The real config always has it. | |
|  | C `definition-admission-service.ts`: `definitionId?.`, and an unavailable dependency found and then not found. `definition-problems.ts:120`: `?? ""`. | |
|  | K registry store: `sourceMetadata: nextRecord.sourceMetadata` after `...nextRecord`. | |
| E5 | Optional, but every production caller supplies it, or nobody does: `expectedRevision` of `DefinitionPackageTransaction.commit` (158 FU-002); `shouldContinue` of the seen-versions store; `autoRefresh` and `record` of the package mappers; `sourceMetadata` of the registry; `options` of `AgentTeamDefinitionService.getInstance` (158 FU-002). | SD-02, section 6 (ARG, OPT, ALWAYS on the base) |
| E6 | Set or called only by tests: | `git grep`; `refs.cjs` |
|  | N: `settleQuietMs`, `settleCapMs` (150 and 600 ms), `seenVersionsRetryDelaysMs` (`[20]`), `watchedFolders()`, the watcher's `logger` (nobody sets it). | |
|  | K: `extractArchiveImpl`, `platform` and `spawnImpl` of the extraction; `readers` and `now` of `PackageEditCapture`; `findPackageByRootPath`; the registry store's two JSON function parameters; the argument of `AgentPackageService.getInstance` and `resetInstance`. | |
|  | P: `records()`, `filePath` of the store (used inside only), `isListField` (nobody). | |
| E7 | `isAgentFolderName` (`S/src/agent-package-definitions/providers/agent-folder-reader.ts:12`) and `isDefinitionFolderName` (`definition-folder-presence.ts`) have the same body, and `AgentFolderReader.listFolderIds` the same loop as `listDefinitionFolderNames(roots, "agents")`. Same order, same de-duplication. | Read of both files |
| E8 | Hits of the scans that stay: | SD-02, section 6 |
|  | Left out in production, so the default runs: `config`, `serverSettingsService`, `logger`, `appDataDir`, `skillService`, `createWatch`, the service's `dependencies` (DEC-004). | |
|  | `code` fields (DEC-006); GraphQL `@Field` members and the values they carry; `updatedAt`, persisted in the registry file; `kind`, `skillDir` and the others read by destructuring or `keyof`. | |
|  | `effectiveList`'s `added` and `removed` are supplied but may be `undefined`; the GraphQL `packageIds` too. | |
|  | `row?.` reads rows of a file on disk, which can hold anything; `unref?.()`; `input.sourceKind ===`, a guard over GraphQL input. | |
|  | `CTX` and `LIT` lines: options of Node functions, or values read by key. One-value arguments of private helpers (`get`, `updateSetting`, `notApplicableUpdateInfo`): they name the value at the call. | |
| E9 | Trial: 54 files, +379/−600 (source 24 files, +114/−322). Typecheck PASS, production 0, tests 711 in 242 (712 before: the live import test now compiles one line better). Pairs 75/217/248, 0 new, no finding. Test catalog OK. No unused name. Every emitted-JS difference is a listed removal. | SD-01, SD-02 |
| E10 | 143 suites: 139 passed, 4 skipped (they need a gate or a built server), 1035 tests passed, 0 failed. They are the suites that import a touched module or are edited, their whole folders, and `tests/architecture`. The real public GitHub import passes; on the base it could not run (its fake config used old names). | SD-03, SD-04 |
| E11 | 16 faults put into the trial, one at a time: each fails at least one test. | SD-05 |
| E12 | One GraphQL test expected the update state `UNKNOWN` right after an import. Its fake extraction and stub gave no revision; the real installer always gives one and the node shows `UP_TO_DATE`. With a real archive the test now expects that. | Read; run in SD-04 |
| E13 | Two docs say the settle constants are "injectable for tests": `S/docs/modules/skill_update_notices.md` (wrong with this change) and `agent_package_definitions.md` (wrong since Round 35). No other doc or rule file names a removed member. | `git grep` over `S/docs`, `docs`, `DESIGN.md`, `TESTING.md` |

## Supplement Inventory

| File | Purpose | Status |
| --- | --- | --- |
| evidence/SD-01-trial.diff | The exact change; applies on `f32d3d37a1` | Current |
| evidence/SD-02-measure.log | Flags, typecheck, cycles, scans, emitted JavaScript | Current |
| evidence/SD-03-test-files.txt | The 143 suites | Current |
| evidence/SD-04-suites.log | Their results, and the live import | Current |
| evidence/SD-05-mutants.log, SD-05-mutants.py | Faults on purpose, and the script (paths of this worktree) | Current |

The scan scripts are in `/home/autobyteus/data/memory/semantic/team-local-agent%3Asoftware-engineering-team%3Asolution-designer/tools/`.

## Unknowns

- The Windows extraction was not run on Windows. Its cases run here with the platform name changed and a scripted `tar.exe`; the command order and arguments are those of the base.
