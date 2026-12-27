# Investigation Notes: application memory in the application's folder

## Investigation Meta

- Package: `autobyteus-978` (depends on `autobyteus-973`, the analysis)
- Repository mode: `Git`; branch `codex/autobyteus-978-application-memory`
- Base: `origin/personal` @ `0101ce414a648883b75ca2e39e924f0999c27837`; finalization target `personal`
- Bootstrap: done (`pnpm install --frozen-lockfile`, `prepare:source`); no blocker
- Current solution revision: `SR-005`
- Authorities read: `references/requirements-engineering.md`, `references/design-principles.md`, `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md` (2026-12-27)
- Status: complete

## Initial Request And Clarifications

- The user, 2026-12-26 and 2026-12-27: each application is self-scoped; its semantic and episodic memory belong in its own folder; global memory for an application is optional but must be in that folder; "basically the same structure as on the platform, but just stored in the individual application folder itself"; the team decides how.
- Constraints: move existing memory without loss; no release; do not touch his running data or read his memory's contents; public repository.

## Source Log

Paths are under `autobyteus-server-ts/src/` unless they say otherwise. Line numbers are at the base commit.

| Source | Finding |
| --- | --- |
| `config/app-config.ts:310` | The memory folder is always `<data>/memory`, on the disk of `<data>/applications`. A rename moves memory. |
| `agent-memory/store/agent-memory-layout.ts` | The one composer of run paths by run ID, and of the semantic, global and episodic paths. |
| `application-storage/stores/application-folder-store.ts` | Record A: application ID to folder name. `allocate` is idempotent, a name never changes, removal keeps the row. Needs the `application_storage` capability. |
| `application-storage/stores/application-platform-state-store.ts:25` | A row without `db/platform.sqlite` is not treated as an application with state. A row for a removed application is harmless. |
| `agent-execution/services/agent-run-provisioning-service.ts:282`, `agent-team-execution/services/agent-team-run-manager.ts:154` | The only two places that create a run folder's path for a new Agent or Team run. Org units go through the same two. Both know the application binding and the definition ID. |
| Places that list run root folders | `run-history/services/root-run-package-current-validator.ts`, `agent-memory/services/run-folder-discovery.ts`, `agent-execution/services/agent-run-provisioning-service.ts:171`, `run-history/store/run-own-agents-reader.ts:239`, `run-history/services/{agent-run-history-identity,team-run-history-catalog-service,agent-org-run-history-catalog-service}.ts`, `run-history/services/top-level-run-rule.ts:21`, `memory-sync/source/local-memory-export-scanner.ts`, `agent-memory/store/memory-file-store.ts` (default `agents`) |
| `run-history/store/agent-run-metadata-store.ts` | `run_metadata.json` stores `memoryDir`, an absolute path; readers prefer the stored value over the run's own folder. |
| Frozen readers of `memoryDir` | `app-data-migrations/frozen/.../task-agent-own-file-schema.ts:87` and `released-task-agent-own-files-with-origin.ts:184` refuse a delegated run's own file without it. Only the migrations of October 2026 use them. |
| `agent-memory/services/agent-semantic-memory.ts` | `prepareForRun(agentDefinitionId)` for the five runtimes; `folderOf` for the Agents page, the Memory page and `semantic_ws_<id>`. |
| `agent-execution/prompt/carpenter-prompt-sections.ts:47` | The two memory sections of the prompt. |
| `memory-search/**` | One text index and one meaning collection per node, keyed by run key (the run folder relative to the memory folder). `MemorySearchStore.textCandidates` cuts at a candidate limit, `EmbeddingIndex.nearest` at `limit`: a scope must be applied before both cuts. Runs whose folder is gone are removed from the index at the next pass (`memory-index-pipeline.ts:274`). |
| `memory-search/memory-search.ts:75` | `searchSemanticMemory` is used by `search_memory` only. The Memory page uses `searchEpisodicMemory`. |
| `agent-tools/memory/**`, `agent-tools/mcp/agent-tool-mcp-session.ts:52` | The tool gets the asking run ID. The run's memory folder is in the native agent's config and in the MCP session's `executionContext.memoryDir`. |
| `agent-episodic-catalog/**` | One store and one `index.md`, keyed by definition. The catalogs are rebuilt from the run folders at every start. |
| `application-bundles/utils/application-bundle-identity.ts`, `agent-team-definition/utils/team-local-definition-id.ts` | A definition ID says which application owns it (`bundle-agent__…`, `bundle-team__…`, `team-local-agent:<owner team>:…`). |
| `startup/app-data-capability-readiness.ts` | Capabilities start as pending, and get the migration runner's answer after it ran, in both hosts. |
| `app-data-migrations/app-data-migration-registry.ts` | 82 released entries; the last registered is `20261223_token_usage_earlier_usage_rows`. |
| `migrations/team-run-history-index-v2/existing-team-row-repair.ts:82` | An index rebuild that runs late drops the row of a Team run whose folder it does not find under `memory/`. New runs must not be in an application's home before such a migration has finished. |
| `node-files/phone-file-access.ts:78` | `applications/<folder>/` is closed to a phone except `workspace/`. |
| `context-files/services/context-file-path-validation.ts`, called in `context-file-read-service.ts:41` and `context-file-local-path-resolver.ts:146` | An attachment is served, or given to the agent, only when it lies in `<data>/memory`; otherwise "not found", or silently left out. |
| `remote-collaboration/inbound/received-files.ts:170` | A file from another node is placed only when the agent's folder lies in `<data>/memory`; otherwise it throws. |
| `standalone-agent-run-root/services/standalone-root-collaborators.ts:31`, `team-run-collaborators.ts:26`, `collaborator-candidate-policy.ts:114` | Only a run with an application binding is refused shared agents. A user-started run of an application's agent has none, so it can delegate, also to another node. |
| `app-data-migrations/app-data-migration-runner.ts:180` | A migration without `STARTUP_ONLY` that did not end as `SUCCEEDED` (warnings included) can be run again from Settings. |
| `migrations/run-history-index-v2/run-history-index-v2-migration.ts:308` | As the Team one: drops a row whose run has no folder in `memory/agents`. |
| `migrations/team-run-execution-tree-v1/team-run-history-index-reconciler.ts:70` | Writes the Team list from the trees it accepts, which are only those in the format of August 2026. |
| `application-packages/utils/application-package-root-summary.ts:43` | A local application's package ID holds its encoded path, so a shortened definition folder name can end inside the path. |
| `memory-sync/source/memory-sync-service.ts:40`, `startup/background-runner.ts:18` | The scanner is a default of a process instance; the worker starts after the server listens. |
| `agent-memory/services/memory-explorer-source-service.ts` | `agent-memory` imports `memory-sync`; not the other way. |
| `file-shares/file-shares.ts:211`, `tests/setup/no-file-shares.ts` | The existing pattern for an owner the host binds for the process. |

**Paths a run folder stores about itself (SR-008, after CRR-001).** Found by reading every writer of a file in a run folder (`path.join(memoryDir, …)` in both packages, and the recorders). The full list with each decision is the design's table "Stored paths".

| Source | Finding |
| --- | --- |
| `autobyteus-ts/src/memory/store/working-context-snapshot-store.ts:82`, `memory-manager-working-context-controller.ts:107` | A picture, audio or video of the native history is copied into the run folder and named by absolute path. Pinning came on 2026-12-14; v1.5.14 (the oldest version that updates directly) stored the original path. |
| `agent-execution/input/agent-run-provider-input-normalizer.ts:29`, `autobyteus-ts/src/memory/raw-trace-ingestion.ts:149` | A native run's raw trace stores attached media by local path. Other runtimes store the `/rest/…` address, which names the run by ID. |
| `run-history/store/message-log.ts:28`, `run-history/services/message-reference-content-reader.ts:68` | `referenceFiles` holds absolute paths, and the page's file is opened by them. |
| `agent-execution/domain/agent-run-file-change-path.ts` | A changed file outside the workspace is stored by absolute path; the ID is computed on reading (`run-file-change-projection-normalizer.ts`). |
| `services/published-artifacts/**` | Content by `snapshotRelativePath`; the source path is in the artifact's ID. |
| `autobyteus-ts/docs/agent_memory_design.md` §8.3 | Anthropic's signed thinking is bound to the conversation before it: the text of a history must not change. |
| `agent-memory/store/memory-file-store.ts:64`, `memory-run-summary-builder.ts:21` | The Memory page takes a run's last activity from file modification times. |

The premise "attachments are relative to the run folder" was wrong and is withdrawn. `agent_memory.md:138` already stated the rule for moves; it was not read against this migration.

The first search for consumers looked for the folder names only and missed the checks against the memory folder; the second search is in the design's Risks.

## Corrections To The 973 Analysis

973 advised leaving the work journals with the run history, because moving them is "large and riskier". That was wrong. It counted files that name the memory folder. Traced, almost all of them get a run's path by run ID from one class; about eleven places list folders. The cost is moderate, and the move is one folder rename per run.

## Existing Use Cases

In the requirements doc, UC-001 to UC-012, with their current behavior and evidence.

## Probe Findings

| Probe | Scenario | Observation |
| --- | --- | --- |
| `prototype/memory-homes-prototype.patch` (a throwaway change and its probe test, on made-up data; not in the source) | Application Agent and Team runs moved to `applications/lead-radar/memory/`, with an old `memoryDir` in the record | Admitted by the readiness index with no diagnostics; found by run-folder discovery with keys `applications/lead-radar/agents/…`; their journals read; the Agent run deleted; the Team row listed |
| Same | A new run placed before its folder exists | Its path is the application's |
| Same | 5,000 platform chunks above the 4,000 candidate limit, one application match | Without a scope in the query the application's match was lost; with it, found |
| Same | `memoryDir` read from the run's own folder, not from the record | Correct after the move |
| A throwaway test at the base commit, removed | `20260814_team_run_execution_tree_v1` run on one team run in today's format with one row | The list is `[]` afterwards, status `SUCCEEDED_WITH_WARNINGS`: FU-002 |
| Nearby tests on the prototype | `tests/unit/{run-history,agent-execution/services,agent-memory,services}` | 136 files, 1,082 tests passed. Earlier, with `agent-episodic-catalog` and `memory-search`: 103 files, 713 tests passed |

- Temporary diagnostics: the prototype; removed from the source, kept as the patch.
- Reproduction to start from: the probe test in the patch.

**Antigravity after its folder moved (SR-008, 2026-12-27).** A run's Antigravity conversation belongs to `agy-project/` in the run folder, so it was not clear that it resumes after a move. Run with the real program 1.6.4 against a scripted local model, with a made-up key and an empty home folder (no account of the user): start in folder A, rename A to B, resume the conversation from B. Result: the same conversation ID, both turns in the history sent to the model, working folder B, the agent text loaded, and the tool server address read from B's own settings (changed after the rename, and the new one was called). Removed again.

## Persisted Data And State Facts

Read-only, names and counts only, on one real installation:

- 875 Agent, 949 Team and 24 Org run folders; 4 of them are an application's: 2 of an installed one, 2 of an application that was removed before short folder names and has no row in record A.
- 26 semantic and 132 episodic folders; one of each is an application's. Both names are full (not shortened), and the ID in them names the application.
- Every registered migration has succeeded there (some with warnings), so the new migration would run at its first start.

### Shape inventory

| Shape | Seen | Fixture |
| --- | --- | --- |
| Agent run, `applicationExecutionContext` set | Yes | F-1 |
| Team run, `applicationBinding` set | Yes | F-2 |
| Run without an application record, whose definition belongs to an application (started from the Agents page) | Code | F-3 |
| Application run of a shared platform agent | Code | F-4 |
| Application run of a removed application without a row in record A | Yes | F-5 |
| Platform Agent, Team and Org runs, an Org's unit runs, delegated runs with their attachments | Yes | F-6 |
| Run folder without a record; with an unreadable record | Yes (without) | F-7 |
| Semantic and episodic folder, full name | Yes | F-8 |
| Semantic and episodic folder, shortened name `<prefix>#<hash>` | Code (ID over 255 bytes) | F-9 |
| Shortened name no record explains | Code | F-10 |
| Two local applications whose definition folder names begin alike, one removed and without a row, with a shortened folder | Code | F-11 |
| An attempt that ended after the runs and before the definition folders, with a shortened folder | Code | F-12 |
| Platform agent's semantic folder; `semantic-global` | Yes | F-6 |
| Native history with pinned media (`working_context_media/`, since 2026-12-14) | Code | F-13 |
| Native history written before pinning, as v1.5.14 wrote it: media named at their original place, for example `context_files/` | Code | F-14 |
| Raw traces with `media` and `file_attachments` as local paths, in the active, a sealed and an older archive file | Code | F-15 |
| Message log with a file in `received_files/`, active and sealed | Code | F-16 |
| `file_changes.json` with a document in the agent's semantic folder, and with one in the workspace | Code | F-17 |
| An attempt that ended after the renames and before the stored paths | Code | F-18 |

## Open Unknowns

None that blocks the design.
