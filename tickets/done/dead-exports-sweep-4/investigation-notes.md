# Investigation Notes · Round 35 · Dead-exports sweep part 4

## Initial Request And Clarifications

- Task **autobyteus-152** (Round 35, part of autobyteus-98) from /project_task_manager, IN_PROGRESS after autobyteus-153 closed.
- Scope from the Task text: 23 unused exports, 8 in `src/agent-org-definition` and 15 in `src/agent-package-definitions`; 9 used only by tests, "each judged one by one in the design"; Round 34's FU-003, FU-004 and FU-005. "Some tests may change with the members they name (DESIGN.md rule 11)."
- "NO BEHAVIOUR CHANGE: nothing the node does changes, including error cases and fail-before-write behaviour." A change of behaviour would go to the Project Task Manager before the design. None was needed.
- Known failures to record, not fix: autobyteus-827 B and C. The `…ForTests` pattern stays with autobyteus-135. The secret scan runs before any push.
- Done when: merged; typecheck at the baseline; the touched modules' tests green apart from the known failures; cycle counts re-measured; cleaned up; follow-ups recorded.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4`, branch `codex/dead-exports-sweep-4`, created from `805db5c193`. Moved forward to `c1ff364228` before the first commit; none of those 40 commits touches the two folders, and everything was measured again (SD-02, SD-04). `9e4924fa17` and `989c02b4ef` were merged in later: one web version line, `TESTING.md` and another ticket's record. The reviewed change was measured on that state. On 2026-12-29 `7c1708ef9f` was merged in: E16.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, handoff.md, design-principles.md (17: no dead code; 8, 10), `DESIGN.md` (rules 11, 12), `TESTING.md` (server test isolation), Round 34's ticket (`tickets/done/dead-exports-sweep-3/`).

## Evidence

S = `autobyteus-server-ts`; O = `S/src/agent-org-definition`; P = `S/src/agent-package-definitions`. All 26 source files of the two folders were read in full.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | Part 4 of the sweep. The flag tool finds 1717 flags in `S/src`; after the trial 1695 (23 fewer UNUSED-EXPORT, one more TEST-ONLY: E15). | SD-02 |
| E2 | In the two folders: 32 flags, 23 UNUSED-EXPORT and 9 TEST-ONLY, as proposed. The list is in SD-02. | SD-02; `git grep -nw` of each name over the repository |
| E3 | 22 of the 23 are used in their own file. `isAgentOrgOwnedAgentDefinitionId` (`O/utils/agent-org-owned-definition-id.ts:18`) is used nowhere: no source, test, doc or script. It was added in `dcc0419dd2` (2026-09-12). | `git grep`; `git log -S` |
| E4 | Round 34's three follow-ups still hold. | SD-02 (exact references) |
|  | FU-003: `OrgMdParseError.filePath` has no reader; three throws pass it. | |
|  | FU-004: `DefinitionFolderReader.kind` is read only inside the test's own `FakeReader`. Readers are looked up by key. | |
|  | FU-005: `AgentOrgDefinitionService.reloadAgentPackageDefinitions` has no caller. Production reloads through `AgentDefinitionService`. | |
| E5 | Members filled and never read, in source or tests: `kind`, `folder` and `isFolderRoot` of `AgentPackageDefinitionEntry` (`P/services/agent-package-definition-store.ts:35, 40, 41`), and `orgDir` of `AgentOrgOwnedDefinitionSourcePaths` (`O/providers/agent-org-owned-definition-correlation.ts:14`; one test compares the whole object). | SD-02 |
| E6 | `createAgentPackageDefinitions` takes `settleQuietMs` and `settleCapMs` (`P/services/agent-package-definitions.ts:17–18`). No source or test passes them. | SD-02 |
| E7 | `parseOrgMd`'s `filePath` is optional, but all 4 callers pass a path built with `path.join`, and no test calls it. The branch for a missing path never runs. | SD-02 (ALWAYS); `git grep -n "parseOrgMd("` |
| E8 | Used only by tests: | SD-02; `git grep` |
|  | `AgentPackageDefinitionStore.getDefinition` (`:168`): 56 uses in five test files. It is `getEntry(…)?.definition ?? null`; the services call `getEntry`. | |
|  | `AgentPackageFolderWatcher.whenReady` (`P/monitor/agent-package-folder-watcher.ts:163`): two test files. The `ready` promise of each entry exists only for it: created at `:137`, `:249`, `:391` and `:399`, awaited only there. | |
|  | The watcher's `catchUpDelayMs` option (`:114`): one unit case passes 100. The other cases use the default with a fake clock. | |
| E9 | Hits that stay, each traced to its reader or reason: | SD-02; reads |
|  | `code` of both parse errors: `api/graphql/types/agent-org-definition.ts:121` (E10). `code` of the revision conflict: the same line. | |
|  | The four admission fields: spread into `AdmissionSource` at `definition-admission-service.ts:135`. `usingLastGood` of `listLoadIssues`: `definition-problems.ts:98, 134`. | |
|  | Watch status `state` and `message`: `api/graphql/types/agent-packages.ts:182`. | |
|  | `markFolderChanged`, `markPackageFolderChanged`, `reconcilePackageFolder`: called through the watcher's `sink`, which is the reloader (`agent-package-definition-feed-composition.ts:39`). `close` of the parent watch: `closePresenceWatch`. | |
|  | `agent`, `agent_team` and `agent_org` of `DefinitionByKind`: read as `DefinitionByKind[K]`. | |
|  | Literal fields: checked by key name (`exactKeys` in `agent-org-definition-config.ts`), read by destructuring (`stored`, `changed`), or required by the team source type in an untouched file (`subject`, `teamDir`). | |
|  | Left-out options (`logger`, `createWatcher`, the watcher's `createParentFolderWatch`): the default runs (DEC-005). `serializeOrgMd`'s `category`, `isWatchedPackagePath`'s `isDirectory` and the watcher's `createWatcher` are always written, but may be `undefined`. `close`'s `code` in the hub is a callback type, with no branch. The hub's `broadcast` takes one message type: no branch. `on(…)`: the event names of the watch's overloads. `orgRevisionFor`: a misread of quoted keys by the script. | |
|  | Guards the types call unneeded: `O_NOFOLLOW ?? 0` (undefined on Windows), `entryName === undefined`, three `unref?.()`. Not claimed as dead: only the type says so. Round 34 ruled the same (its AR-05). | |
| E10 | The parse errors, before and after: same name, code and message for the three `org.md` faults and the config fault; the same read result for a broken folder; the same refusal of a create without a name. | SD-06 |
| E11 | Faults put into the watcher on purpose fail the same cases with the old and the new tests. With the catch-up switched off, the integration suite passes on both, so real file events are still what it covers. If production opened its watches another way, 13 of its cases would fail. Six faults put into the reloader each fail a case; the missing cap was caught by no test before. | SD-05 |
| E12 | Trial: 28 files, +176/−218; source 20 files, +33/−94. Typecheck PASS at 0 / 773 in 265; pairs 76/220/254, 0 new, no finding; no unused name in the 28 files; 4 of 20 source files emit identical JavaScript. | SD-01, SD-02 |
| E13 | 45 suites with the server rebuilt: 437 passed, 4 skipped, 0 failed. They are the 33 that import a touched module or are edited, and 12 more that reach this code through GraphQL, skills, Org runs or startup. The 4 skipped need a non-root user; as uid 65534 three of them pass, with their whole files. | SD-03, SD-04 |
|  | The fourth is in `registered-package-definition-edit.e2e.test.ts`, which this change does not edit. | |
| E14 | Seen while probing, on the base too: a create that fails its check leaves its staging folder in `agent-orgs/`. | SD-06 (`LEFT`); `definition-package-transaction.ts:84–122, 145–155` |
| E15 | From the architecture review (AR-001, AR-002), checked and confirmed: | design-review-report.md; SD-02, SD-05 |
|  | The reloader's `settleQuietMs`, `settleCapMs` and `isRootPresent` are set only by its unit test. Its fake-clock cases pass 1000 and 3000, the production values; the 60 s cases only need a clock that stands still. | |
|  | `composeAgentPackageDefinitionFeed` takes `createParentFolderWatch` (`S/src/compositions/agent-package-definition-feed-composition.ts:31, 39`), which no source or test sets. Without it, only the unit test names the type `ParentFolderWatchFactory` outside its file. | |
|  | `S/src/skill-update-notices/` has the same two settle options, set only by two test files (FU-004). | |
| E16 | `7c1708ef9f` (about 1270 commits after `989c02b4ef`) merges without a conflict. None of them touches a file of this change, imports the two folders anew or uses a removed name. Measured on the merged branch: | SD-02, SD-04 (last sections) |
|  | The source part is still exactly SD-01's. 1637 flags remain; the same 10 TEST-ONLY names in the two folders; the same scan hits, plus `agent` of `DefinitionByKind` (E9). | |
|  | Typecheck PASS at the new baseline, 0 / 712 in 242. Pairs 75/217/248, 0 new, no finding. No unused name. | |
|  | SD-03 has 44 suites now: `definition-nonmutation-startup` went with the old migrations (autobyteus-204), and `github-private-repository-graphql` moved to `tests/e2e/github-connection/` (autobyteus-987). All pass. | |

## Supplement Inventory

| File | Purpose | Status |
| --- | --- | --- |
| evidence/SD-01-trial.diff | The exact change | Current (SR-003); applies on `989c02b4ef` |
| evidence/SD-02-measure.log | Flags, exact references, scans, cycles, typecheck, emitted JavaScript | Current |
| evidence/SD-03-test-files.txt | The 44 suites (45 until 2026-12-29) | Current |
| evidence/SD-04-suites.log | Their results | Current |
| evidence/SD-05-mutants.log | Faults on purpose, old and new tests | Current |
| evidence/SD-06-parse-errors.log | Org parse errors before and after | Current |
| evidence/AR-01-probe-fix.diff | The reviewer's fix for AR-001 | Contained in SD-01 |

The scan scripts are in `/home/autobyteus/data/memory/semantic/team-local-agent%3Asoftware-engineering-team%3Asolution-designer/tools/`. New there: `refs.cjs` (exact references of a member) and the ALWAYS check of `scan-one-value-args.cjs` (an optional parameter every production call supplies). `FILES=<list>` makes the member, literal, argument and condition scans read a file list instead of a git diff.

## Unknowns

- None.
