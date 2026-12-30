# Investigation Notes · Round 37 · Dead-exports sweep part 6

## Initial Request And Clarifications

- Task **autobyteus-161** (Round 37, part of autobyteus-98) from /project_task_manager, IN_PROGRESS. Re-read before this hand-off: no comment.
- WHAT (Task text): "src/application-packages (19 flags), src/update-notifications (9), src/tool-list-updates (7): 35 flags, 23 unused and 12 test-only, counted on 952947ea34. Count again at the start."; Round 36's FU-002, FU-003, FU-004 and FU-007; "The ...ForTests hooks stay with autobyteus-135."
- WHY NOW (Task text): "The user's standing direction for the dependency rounds: 2026-12-15 "you decide ... slowly and steady"; 2026-12-29 (as the Solution Designer relayed) "Continue to do the dependency"."
- CONSTRAINTS (Task text): "No behaviour change; a change of behaviour comes to me before the design. Expected Small / Low." "Rule files: correct a statement this round makes wrong and list it; a new rule comes to me with exact wording." "No release or tag. Do not touch the user's running agents or real data; do not restart or update a running node. One heavy job at a time."
- DONE WHEN (Task text): "Merged on `personal`, verified (typecheck at baseline, touched tests green, module-cycle counts), worktree and branch cleaned up, follow-ups recorded."
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-6`, branch `codex/dead-exports-sweep-6`, from origin/personal `952947ea34`. `personal` had not moved when this was written.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, finding-the-cause.md, project-documents.md, handoff.md, design-principles.md, `DESIGN.md` (rules 11, 12), `TESTING.md`, `TEST-CATALOG.md`, Round 36's ticket with its architecture reviews.

## Evidence

S = `autobyteus-server-ts`; A = `S/src/application-packages`; U = `S/src/update-notifications`; T = `S/src/tool-list-updates`. Line numbers are of the base. All source files of the three folders were read in full.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | 35 flags in the three folders, as the Task counted: 23 UNUSED-EXPORT, 12 TEST-ONLY. `S/src` has 1609 flags; 1582 after the trial. | SD-02, section 1 |
| E2 | Outside the three folders, in files this round touches: `McpConfigImportFailure` and `McpConfigImportResult` of `mcp-config-service.ts` are exported for nobody. | `scan-exports.cjs` |
| E3 | Filled and never read by production: | `git grep`; `scan-dead-members.cjs`; `refs.cjs` |
|  | A: `diagnostics` and `refreshedAt` of the registry snapshot. Its three readers in `application-bundle-service.ts` (lines 119, 165, 209) read only `packages`. To fill them the service did a `stat` and an `access` for every package at every read. | |
|  | A: the values returned by the registry's three upserts, by `moveToPending` and by `withBusy`. U: the value `recordOutcome` returns (its log line stays). T: the metadata label `tool_list_update_notice`. | |
|  | `MediaStorageService`: the field `config`. | |
| E4 | Branches that cannot run: | Reads; callers by `refs.cjs` |
|  | A `application-package-command-service.ts`: `input.sourceKind !== "LOCAL_PATH"`. The only caller is GraphQL, whose enum has that one value. | |
|  | A `application-package-root-settings-store.ts:58`: no `getAppRootDir` (FU-007). A `restorePackageRecord(null)`: both callers check first. A materializer: `try` around `existsSync`, which does not throw. | |
|  | `MediaStorageService`: a random file name when none is wished (`storeMediaAndGetUrl` refuses an empty name first, and `sanitizeStem` never returns an empty one); a second "does the file exist" right after the first. | |
|  | `AgentDefinitionService.createAgentDefinition`: `instructions ?? ""`; `SkillService.hasEffectiveSkills`: `skillNames ?? []`. Both are always set (required GraphQL field; the `AgentDefinition` constructor). | |
| E5 | Optional, but every production caller supplies it, or nobody does: | `scan-options.cjs`; `scan-one-value-args.cjs` |
|  | `config` of A's stores and materializer; `definitionChanges` of the command service; `shouldContinue` of T's store; `page` and `limit` of `listMediaFiles` (the route has the defaults); `loader` and `disabledStore` of `SkillService`; `getInstance(options)` of `AgentDefinitionService` and `SkillService` (FU-003). | |
| E6 | Set or called only by tests, or by nobody: | `scan-options.cjs`; `git grep` |
|  | A: `isRunnableHere`, `env` of `readApplicationListingSource`, the registry store's two JSON function parameters, `getInstance` and `resetInstance` of the materializer (nobody). | |
|  | U: `now` of the pass and of the notification service, `random` of the pass and the scheduler, `timers` of the scheduler, the two runtime-policy functions of the settings service. T: `seenToolNamesRetryDelaysMs` (`[20]`, FU-002). | |
|  | `resetInstance` of eight services (FU-003): nobody calls five of them; tests call those of `McpConfigService`, `SkillService` and `SkillSourceService`. | |
|  | `MediaStorageService`: `ingestLocalFileForContext`, `storeMediaAndGetPath`, the `targetRoot` arguments (nobody). | |
| E7 | Written twice: `KINDS` of `package-edit-capture.ts` is `AGENT_PACKAGE_DEFINITION_KINDS`, same order (FU-004); `KIND_ORDER` of `update-pass.ts` is `UPDATE_NOTIFICATION_KINDS`, same order. | Read of the files |
| E8 | Hits of the scans that stay: | SD-02, section 6 |
|  | Left out in production, so the default runs, and really replaced by tests (DEC-004): `serverSettingsService`, `settings`, `gate`, `publish`, `registries`, `visibility`, `sourceStore`, `isRuntimeDefaultSkillFolder`, the options of `SkillSourceService`, `secretFields`, `config` of `MediaStorageService`, `appDataDir` and `logger` of `PackageEditCapture`. | |
|  | `code` fields (DEC-008); GraphQL `@Field` members and the values they carry; members read by destructuring. Fields of files on disk: `row?.`, `data?.mcpServers`, the `version` and `toolNames` that `parseRecord` checks, the `name` of a manifest. | |
|  | `result === "not_applied"` in `recordOutcome`: TypeScript does not see the assignment inside the callback; the branch runs (faults U22, U23). `null` for `settleTracking`: names the value at the call. `action !== "reinstall"` in the listing service is a listing that went back to an older version. | |
|  | `ALWAYS` lines whose callers may pass `undefined`: GraphQL inputs and the media `category`. `CTX` and `LIT` lines: options of Node functions, or values read by key. | |
| E9 | Trial: 74 files, +384/−673 (source 34 files, +139/−471; tests 39 files, +243/−200; 1 doc). Typecheck PASS, production 0, tests 711 in 242. Pairs 75/217/248, 0 new, no finding; two directed folder edges fewer. Test catalog OK. No unused name in a touched file. Every emitted-JS difference is a listed removal. | SD-01, SD-02 |
| E10 | 240 test files, run twice on the trial with the server built from it (the second time on its final form): 214 passed, 25 skipped behind their gates, 1 failed; 1857 tests passed. The failing file, `extension-agent-kit-application-runs.e2e.test.ts`, fails the same way on the base. It installs the Computer Engine, which AutoByteus does not offer to a node in a container, and this workspace is one (cause read in `extension-availability.ts`, not proven). The list holds every test that names a touched file, uses an edited helper, or speaks of application packages, listings, update notifications, tool list updates or media. | SD-03, SD-04 |
| E11 | 74 faults put into the code, one at a time, on base and trial, with the test folders around each file. The base's tests catch 42, the trial's 46; none is caught only on the base. The four new ones: the retry times (T01–T03) and an outcome logged by mistake (U23). 28 get past both: old gaps, the ones worth a test are FU-004. T04 is one of them: after a release the retry is stopped twice, by the cancelled timer and by the check this fault removes. | SD-05 |
| E12 | No test exercised the retry of the tool list record: the only test that set the delay never needed it (the store's own test covers a missing folder). A new case steps a fake clock through 1, 5, 15 and 60 s and checks that a release stops it. | Read; faults T01–T04 |
| E13 | `S/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md` says a managed media URL starts with the node's address and lists `ingested_context/` as a folder in use. The URL has been a path without a host already; with this change nothing in the code writes that folder. Both lines are corrected. No rule file names a removed member. | `git grep` over `S/docs`, `docs`, `DESIGN.md`, `TESTING.md` |

## Supplement Inventory

| File | Purpose | Status |
| --- | --- | --- |
| evidence/SD-01-trial.diff | The exact change; applies on `952947ea34` | Current |
| evidence/SD-02-measure.log | Flags, typecheck, cycles, scans, emitted JavaScript | Current |
| evidence/SD-03-test-files.txt | The suites | Current |
| evidence/SD-04-suites.log | Their results | Current |
| evidence/SD-05-mutants.log, SD-05-mutants.py | Faults on purpose, and the script (paths of this worktree) | Current |

The scan scripts are in `/home/autobyteus/data/memory/semantic/team-local-agent%3Asoftware-engineering-team%3Asolution-designer/tools/`.

## Unknowns

- None that the change rests on.
