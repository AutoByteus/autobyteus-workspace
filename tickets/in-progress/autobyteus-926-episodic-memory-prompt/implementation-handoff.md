# Implementation handoff: autobyteus-926

## Upstream Artifact Package

Ticket `autobyteus-926-episodic-memory-prompt`, branch `codex/autobyteus-926-episodic-memory-prompt`; target `origin/personal`. [Direct handoff](handoff-implementation.md), commit `049ad65143`. User-approved [requirements](requirements-doc.md) and [design](design-spec.md) (design approval not required), [investigation](investigation-notes.md), [solution history](solution-revision-record.md) SR-002. Supplements, architecture review report and revision record, triggering rework: N/A.

## Test Impact Plan

Initial selection against `9ed7d842ee...049ad65143` before source changes: only the approved package is new. Used `pnpm --silent test-catalog:files` with all group IDs from TEST-CATALOG.md. Scope: a first start sees no catalog; a later start or continued run that composes instructions can see an existing catalog for that definition. An application can use the same definition in its own home. No timing assumptions, waiting for refresh or cross-home lookups.

| Group(s) | Reason | Catalog rule |
| --- | --- | --- |
| memory, agent-runs | File discovery, section, shared and native composition in run preparation | 1, 8 |
| autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, acp-runtime, grok-runtime, deepseek-runtime | Instructions delivered by five backends (ACP covers two runtimes) | 8 |
| teams, collaboration, claude-runtime | Direct composer calls and Claude live helper, role-specific prompts | 1, 3, 7 |
| app-runtime, app-config, migrations | Application instructions and moved application runs | 8; prompt reader search |
| projects, agent-definitions, agent-packages, skills, runtime-accounts | Project, package, memory, skills and account tests inspect composed output | Prompt reader search |
| running-agent-updates, streaming, run-history | Codex configuration and prompt presence used as readiness evidence | 1; prompt reader search |
| others | Repository checks | Always |

Unaffected groups (including name collisions): runtime-availability, agent-runtimes-page, runtime-installs, runtime-switch, run-settings, background-tasks, compaction, token-usage, agent-tools, mcp-and-tool-lists, memory-sync, work-journal, team-org-definitions, orgs, run-list, restart-resume, context-files, user-files, media-tools, file-explorer, workspaces, file-shares, terminal have no changed lifecycle, tool, storage, access or settings rule. No API, transport or infrastructure change for app-catalog, app-pages, app-sdks, computers, evaluation-instances, node-access, secrets, remote-access, nodes, remote-collaboration, extensions, integrations, github-connection, llm-providers, model-routing, embeddings, settings, person-profile, updates, server-lifecycle, message-gateway, stream-contracts or build-release. No renderer or core library change for conversation-view, composer, phone, ios-app, android-app, desktop-shell, web-shell, ts-llm, ts-tools, ts-agent, ts-memory, ts-other.

| Name or owner | Search over tests, snapshots, fixtures and test-support (including gated files) | Result |
| --- | --- | --- |
| Composer, inputs, section helpers | `rg` for composeSharedCarpenterPrompt, composeNativeAutoByteusPrompt, CarpenterPromptComposerInput, carpenter-prompt-sections, absoluteFolderOrNull, getClaudeSessionBootstrapper, cachedClaudeSessionBootstrapper, semanticMemory:, episodicCatalog: | Seven direct composer files below; no use of private path validator or unused internal Claude singleton getter (removed). Other episodicCatalog options are catalog-service dependencies, not this field. |
| Store, lookup and backend owners | `rg` for EpisodicCatalogStore, EPISODIC_CATALOG_FILE_NAME, episodic-catalog-store, agent-run-backend-factory, bootstrapper, applicationSemanticSections | Store, refresh, naming, runtime tests below. No exported name removed or renamed. |
| Existing prompt | `rg` for promptOf, processedSystemPrompt, carpenterSystemPrompt, systemPrompt, baseInstructions, _meta.rules, heading matches, Project, Agent Identity, Semantic Memory, agent.md reads, READ_AGENT_PROMPT, codex-thread-start-instructions.jsonl, claude-live-agent-harness | Readers below. Handwritten/null instructions in transport, journal, core and SDK fixtures, CLI grant front matter, prompt token counts and UI source labels don't read the composed text. |

| Case(s), by unique test stem or folder | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| run-episodic-catalog, episodic-memory-prompt-section | memory | Add | 001, 002, 004 | Real store files, definition and home isolation, absent folder, warning on failed lookup; exact insertion, refusal and byte equality on both paths |
| agent-episodic-catalog/, agent-memory/{definition-folder-names,agent-semantic-memory,memory-homes} | memory | Still Valid | 001, 002, 004 | Writer, naming, lookup and semantic folders |
| carpenter-prompt-composer, semantic-memory-prompt-section, collaboration-prompt-sections, member-collaboration-instruction-provider-parity, claude-session-tool-gating | agent-runs, memory, collaboration, teams, claude-runtime | Needs Update | 002, 003 | Explicit null at direct calls. Preserve exact existing snapshots and checks. |
| autobyteus-, agy- and acp-agent-run-backend-factory, codex-thread-bootstrapper, claude-session-bootstrapper, application-memory-prompt helper | five backend groups | Needs Update | 003, 004 | Add real file present/absent cases to application fixtures, keep semantic-only access assertions |
| claude-agent-run-backend-factory-restore-check; agent-run-prompt-fallback, brief-package-team-prompt, claude-moved-application-run-resume, autobyteus-agent-run-backend-factory (offline integrations) | claude-runtime, agent-runs, app-runtime, autobyteus-runtime | Still Valid | 003, 004 | Other factory and composed-prompt readers including restore |
| claude-agent-websocket-interrupt-resume, claude-live-agent-harness | claude-runtime | Needs Update | 002, 003 | Supply null in direct fixtures; API/E2E runs these and createClaudeLiveAgentHarness callers (auth marker, background task, monitor, streaming and self-started turns; live compaction only per TESTING.md) |
| collaboration-prompt-wording | collaboration | Needs Update (API/E2E) | 003 | collaborationPart slices to Semantic Memory; stop before Episodic Memory too for agents used repeatedly. |
| agent-semantic-memory, agent-semantic-memory-live, configured-skill-on-demand-loading, search-memory-member-runs, grok-build-runtime-replay, application-import-codex-launch, application-memory-folders-{startup,two-nodes}, runtime-accounts-graphql, agent-package-definitions-live-refresh, daily-assistant-collaborator, project-run-history, projects-left-navigation-probe | Reader groups above | Still Valid; API/E2E check exact cuts against real catalog state | 001–004 | Check first-run Project/semantic adjacency, heading lists, captured rules, application paths and endings. Do not loosen existing sections. |
| delegator-view-follows-child, team-tab-subtree-messages, own-stream-turns-read-once, background-step-stop-own-view, history-list-read-timing | collaboration, teams, streaming, projects, run-history | Still Valid | 003 | promptOf readiness (API/E2E) |
| Other runtime cases including DeepSeek, mid-run-workspace-skills; remaining picked tests and search hits | As above | Still Valid | 003 | No change to session policy, API, core, skills, manual prompts, access roots or UI. API/E2E covers gated launchers and real instructions. |
| All others group | others | Still Valid | General | Project gates; broader harness and probe runs to API/E2E |

Selected local checks: focused server units and offline integrations listed above, both typechecks, catalog, licensing, artifact hygiene, ticket module cycles, web guards and secret gate. No fresh-build trigger, GraphQL or shared contract delta planned.

### Group Evaluation

