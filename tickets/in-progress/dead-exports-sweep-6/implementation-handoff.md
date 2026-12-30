# Implementation Handoff · autobyteus-161 (Round 37) · dead-exports-sweep-6

In progress: the Test Impact Plan below was written before the change.

## Test Impact Plan

S = `autobyteus-server-ts`. The design's list of groups is taken over, plus `agent-runs`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Application package registry, store, command service, listing; the snapshot loses `diagnostics` and `refreshedAt`; `config` and `definitionChanges` become required | 1, 3 |
| `app-runtime` | The standalone host's fixed registry snapshot; its tests build package owners | 1 |
| `updates` | Update pass, scheduler, notification, settings and capability services | 1 (clock and random options gone) |
| `runtime-installs` | The update pass and settings service drive runtime updates; one edited test | — |
| `agent-packages` | `package-edit-capture.ts` uses the original kind list | — |
| `skills` | `SkillService` and `SkillSourceService` lose `resetInstance` and options | 1 |
| `mcp-and-tool-lists` | `McpConfigService` loses `resetInstance`; tool list updates | — |
| `running-agent-updates` | Tool list update service and store; `shouldContinue` required | 1 |
| `user-files` | `MediaStorageService` | — |
| `agent-definitions` | `AgentDefinitionService.getInstance` and `createAgentDefinition` | — |
| `team-org-definitions` | One admission test is edited | — |
| `agent-runs` | Name search: `agent-runtime-graphql.e2e.test.ts` calls `SkillService.resetInstance`; not in the design's list | 7 (the new helper) |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, under one reason.

- No removed or renamed name and no changed required input reaches their tests (name search below): `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-availability`, `agent-runtimes-page`, `runtime-accounts`, `runtime-switch`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `memory`, `memory-sync`, `work-journal`, `teams`, `orgs`, `collaboration`, `run-history`, `run-list`, `restart-resume`, `context-files`, `media-tools`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `secrets`, `remote-access`, `nodes`, `remote-collaboration`, `extensions`, `integrations`, `github-connection`, `llm-providers`, `model-routing`, `embeddings`, `settings`, `person-profile`, `migrations`, `server-lifecycle`, `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`, `build-release`.

Search: every name the change removes or renames, and every owner it changes, over all tests (`git grep` on `*.test.ts`, `*.test.mjs`, `*.spec.ts`, `S/tests`, `test-support`).

| Name Or Owner | Tests Found |
| --- | --- |
| `diagnostics`, `refreshedAt` of the registry snapshot; `createDiagnostic`, `ApplicationPackageRegistryDiagnostic` | None. Other `diagnostics` / `refreshedAt` hits are the application catalog's snapshot, which stays |
| `*_SOURCE_KIND`, `APPLICATION_PACKAGE_*SOURCE_KINDS`, `ApplicationPackageImportSourceKind`, input `sourceKind` | `application-listing-lifecycle.e2e.test.ts` reads the GraphQL enum of that name, which stays; the edited command-service tests |
| `resetInstance` (eight services), `getInstance(options)` | The 15 suites SD-01 moves to `forgetProcessInstance` |
| `ingestLocalFileForContext`, `storeMediaAndGetPath`, `getBaseUrl` of the media service | The edited media tests |
| `isRunnableHere`, `readApplicationListingSource(env)` | The edited listing test |
| `now`, `random`, `timers`, runtime-policy options | The edited update tests |
| `seenToolNamesRetryDelaysMs`, `tool_list_update_notice` | The edited tool list tests |
| `ApplicationPackageRootSettingsStore` (`getAppRootDir` required) | `application-package-root-settings-store.test.ts`: all four fakes already give it |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| The 37 test files SD-01 edits | the groups above | Needs Update | REQ-003, AC-004 | They used a removed member |
| New case: retry of the tool list record (`tool-list-update-service.integration.test.ts`) | `running-agent-updates` | Add | AC-004 (T01–T03) | No test checked the retry times |
| `S/tests/helpers/forget-process-instance.ts` | helper | Add | DEC-007 | Replaces `resetInstance` in tests |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | REQ-002 | Behaviour is unchanged |

- Selected to run: SD-03; the rest of the picked groups' server files; the `others` files of the other packages. Web specs of the picked groups are not selected: no web file, GraphQL document or schema changes.
