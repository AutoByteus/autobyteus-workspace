# Test Catalog (draft)

Each group is one product feature. Pick every group the ticket's change can affect. `others` runs on every ticket.

## Changes that reach other features

Most changes need only their own feature's groups. These kinds of change also reach the
groups listed, because tests there build, assert or read the changed thing:

1. **A required input of a server owner** (a manager, supervisor, root run, host or delivery
   class, its factory or its options) is added, removed or now enforced: every group whose
   tests construct that owner. Typically `agent-runs`, `teams`, `orgs`, `collaboration`,
   `app-runtime` (standalone application hosts, application orchestration), `run-history`.
2. **The tools a run gets** (exposure rules, default or platform-given tools, collaboration
   tools): every runtime group (`rt-*`), `agent-tools`, `mcp-and-tool-lists`, `collaboration`,
   `app-runtime`; tests assert exact tool lists.
3. **A behavior removed or replaced** (a limit, refusal, status, error code, default, route,
   or the shape of a field): every group with a test that asserts the old behavior.
4. **Run status, turn ends, stop or failure** (what a run reports when it ends, fails or is
   stopped): `agent-runs`, `streaming`, `run-history`, `teams`, `orgs`, `collaboration`,
   `app-runtime` (application run status, host sessions), `phone`, `conversation-view`.
5. **Shared GraphQL types, schema documents or API plumbing**: every group whose server or
   web tests use those types (definitions, packages, projects, run files, runtimes).
6. **Where data is stored or who owns it**: every read path: `run-history`, `projects`,
   `user-files`, `collaboration`, `context-files`, `phone`, plus `migrations`.
7. **Shared test infrastructure** (server e2e helpers, `test-support`, the browser-probe
   fixtures and mocks in `autobyteus-web/tests/e2e`): every group with tests built on it.
   A change to the web probe fixture reaches every probe.
8. **A runtime's system prompt**: every runtime group (`rt-*`) and `agent-runs`.
9. **Startup order, migrations run at start, or the server composition**: `server-lifecycle`,
   `migrations`, `projects`, `remote-collaboration` (startup e2e), `app-runtime`.
10. **Runtime availability, registration or readiness**: `runtime-management`, every runtime
    group (`rt-*`), `app-config` (launch readiness).

## Groups

## `rt-native`: AutoByteus native runtime

- Proves: The native agent runtime in the server: turns, tools, long turns, output limits, prompt caching, native tool search.
- Needed when: Changes to the native runtime, its server backend, or autobyteus-ts behaviour it exposes.
- Code: autobyteus-server-ts/src/agent-execution/backends/autobyteus; autobyteus-ts (as the native runtime uses it)
- Tests: 20 files, in `autobyteus-server-ts/tests/e2e/runtime` (8), `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus` (8), `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/events` (2), `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/application-agent-tools` (1) …

## `rt-codex`: Codex runtime

- Proves: The Codex app-server runtime: sign-in, turns, interrupts, compaction, history titles, teams on Codex.
- Needed when: Changes to Codex integration or anything all runtimes share that Codex implements.
- Code: autobyteus-server-ts/src/agent-execution/backends/codex
- Tests: 49 files, in `autobyteus-server-ts/tests/e2e/runtime` (11), `autobyteus-server-ts/tests/unit/agent-execution/backends/codex/thread` (11), `autobyteus-server-ts/tests/unit/agent-execution/backends/codex/events` (7), `autobyteus-server-ts/tests/unit/agent-execution/backends/codex` (5) …

## `rt-claude`: Claude Agent SDK runtime

- Proves: The Claude runtime: sessions, streaming, interrupts, self-started turns, monitor tool, teams on Claude.
- Needed when: Changes to Claude integration or shared runtime behaviour.
- Code: autobyteus-server-ts/src/agent-execution/backends/claude
- Tests: 45 files, in `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/session` (18), `autobyteus-server-ts/tests/e2e/runtime` (14), `autobyteus-server-ts/tests/integration/agent-execution` (3), `autobyteus-server-ts/tests/unit/agent-execution/backends/claude` (3) …

## `rt-agy`: Antigravity (AGY) runtime

- Proves: The AGY runtime: transport, tools, skills, images, compaction rotation, failures, teams on AGY.
- Needed when: Changes to AGY integration or shared runtime behaviour.
- Code: autobyteus-server-ts/src/agent-execution/backends/antigravity
- Tests: 69 files, in `autobyteus-server-ts/tests/e2e/runtime` (31), `autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity` (29), `autobyteus-server-ts/tests/agent-work-journal/rendering` (3), `autobyteus-server-ts/tests/agent-work-journal/services` (3) …

## `rt-acp`: ACP runtime protocol

- Proves: The Agent Client Protocol layer that the ACP-based runtimes share: sessions, self-started turns, tool calls.
- Needed when: Changes to the ACP layer, or to a runtime built on it.
- Code: autobyteus-server-ts/src/agent-execution/backends/acp
- Tests: 9 files, in `autobyteus-server-ts/tests/unit/agent-execution/backends/acp` (9)

## `rt-grok`: Grok Build runtime

- Proves: The Grok Build runtime: live runtime, replay, compaction.
- Needed when: Changes to Grok integration or shared runtime behaviour.
- Code: autobyteus-server-ts/src/agent-execution/backends/grok
- Tests: 9 files, in `autobyteus-server-ts/tests/e2e/runtime` (4), `autobyteus-server-ts/tests/unit/agent-execution/backends/grok` (4), `autobyteus-web/utils/__tests__` (1)

## `rt-deepseek`: DeepSeek harness runtime

- Proves: The DeepSeek harness runtime, standalone and in collaboration.
- Needed when: Changes to the DeepSeek harness or shared runtime behaviour.
- Code: autobyteus-server-ts/src/agent-execution/backends/deepseek-harness
- Tests: 7 files, in `autobyteus-server-ts/tests/e2e/runtime` (4), `autobyteus-server-ts/tests/unit/agent-execution/backends/deepseek-harness` (2), `autobyteus-web/utils/__tests__` (1)

## `runtime-management`: Runtimes: availability and capabilities

- Proves: Which runtimes are available, signed in, offered models, runtime capabilities, the Agent Runtimes settings.
- Needed when: Adding a runtime, changing availability, sign-in checks, model lists.
- Code: autobyteus-server-ts/src/available-agent-runtimes; autobyteus-server-ts/src/runtime-management; autobyteus-server-ts/src/launch-preferences; autobyteus-web/{components,services,composables,utils,stores}/ named capabilities
- Tests: 58 files, in `autobyteus-server-ts/tests/unit/runtime-management/claude/client` (10), `autobyteus-server-ts/tests/e2e/runtime` (6), `autobyteus-server-ts/tests/unit/runtime-management/agent-runtimes` (6), `autobyteus-server-ts/tests/unit/runtime-management` (6) …

## `runtime-switch`: Runtime switch and handover

- Proves: Switching a run's or team members' runtime and model, handover notices, switch-back.
- Needed when: Changes to switching runtimes or models on a run.
- Code: autobyteus-server-ts/src/runtime-handover-notices
- Tests: 17 files, in `autobyteus-server-ts/tests/e2e/runtime` (8), `autobyteus-server-ts/tests/unit/agent-execution` (3), `autobyteus-server-ts/tests/unit/runtime-handover-notices` (3), `autobyteus-web/tests/e2e` (2) …

## `agent-runs`: Agent runs: lifecycle

- Proves: Starting, sending to, stopping, interrupting and failing an agent run; run events; turn failures; standalone runs.
- Needed when: Changes to how a run starts, receives messages, ends or fails.
- Code: autobyteus-server-ts/src/run-events; autobyteus-server-ts/src/standalone-agent-run-root; autobyteus-web/{components,services,composables,utils,stores}/ named eventmonitor, rootexecution, runcontinuation, runinterrupt, runopen, runstatus; autobyteus-server-ts/src/agent-execution (outside backends/<runtime>); autobyteus-server-ts/src/agent-execution/backends/shared; autobyteus-web/services/{runOpen,runStatus,runInterrupt,runContinuation,eventMonitor,rootExecution}
- Tests: 117 files, in `autobyteus-server-ts/tests/unit/agent-execution` (26), `autobyteus-server-ts/tests/unit/standalone-agent-run-root` (12), `autobyteus-server-ts/tests/unit/agent-execution/events` (8), `autobyteus-web/services/runOpen/__tests__` (7) …

## `streaming`: Live run streaming

- Proves: The server's run streams and the web's live stream handling: event mapping, ordering, followers, reconnect, hydration.
- Needed when: Changes to what a run streams to the window or how the window applies it.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named agentstreaming, livestreamlifecycle, runhydration; autobyteus-server-ts/src/services/agent-streaming; autobyteus-web/services/{agentStreaming,liveStreamLifecycle,runHydration}
- Tests: 64 files, in `autobyteus-server-ts/tests/unit/services/agent-streaming` (18), `autobyteus-web/services/agentStreaming/__tests__` (14), `autobyteus-web/services/agentStreaming/handlers/__tests__` (13), `autobyteus-web/services/runHydration/__tests__` (5) …

## `conversation-view`: Conversation view

- Proves: How a run's conversation renders: messages, markdown, code, math, tool cards, response blocks, activity rows.
- Needed when: Changes to how messages or tool calls look in the conversation.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named activity, chat, conversation, highlighting, progress, text, tools
- Tests: 81 files, in `autobyteus-web/components/chat/__tests__` (13), `autobyteus-web/components/tools/__tests__` (10), `autobyteus-web/components/conversation/__tests__` (7), `autobyteus-web/components/progress/__tests__` (7) …

## `composer`: Composer and input

- Proves: The message composer: drafts, mentions, menus, attachments in the composer, voice input, send delivery.
- Needed when: Changes to typing, sending or drafting a message.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named agentinput, runsubmission, voiceinput
- Tests: 26 files, in `autobyteus-web/components/agentInput/__tests__` (10), `autobyteus-web/tests/e2e` (4), `autobyteus-web/composables/agentInput/__tests__` (3), `autobyteus-web/services/runSubmission/__tests__` (2) …

## `run-settings`: Run settings and model choice

- Proves: Launch settings, model selection and model config, existing-run config edits, run settings panels.
- Needed when: Changes to how a run's model or settings are chosen or edited.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named launch-config, run-settings, runconfigediting, runsettings
- Tests: 41 files, in `autobyteus-web/components/run-settings/__tests__` (7), `autobyteus-web/services/runConfigEditing/__tests__` (7), `autobyteus-web/utils/runSettings/__tests__` (7), `autobyteus-web/components/workspace/config/__tests__` (6) …

## `background-tasks`: Background tasks

- Proves: Background tasks of agents: status, counts, panel, notices, delegated background tasks.
- Needed when: Changes to background tasks or their display.
- Code: autobyteus-server-ts/src/background-task-notices
- Tests: 11 files, in `autobyteus-server-ts/tests/e2e/runtime` (3), `autobyteus-server-ts/tests/integration/background-task-notices` (1), `autobyteus-server-ts/tests/unit/agent-execution` (1), `autobyteus-server-ts/tests/unit/agent-execution/domain` (1) …

## `compaction`: Context compaction

- Proves: Compaction of a run's context: gates, rotation, cache reuse, token reading, compaction cards.
- Needed when: Changes to compaction or its display.
- Code: see test folders
- Tests: 14 files, in `autobyteus-web/stores/__tests__` (4), `autobyteus-server-ts/tests/unit/agent-execution` (3), `autobyteus-server-ts/tests/e2e/runtime` (2), `autobyteus-web/components/settings/__tests__` (2) …

## `token-usage`: Token usage and meter

- Proves: Token usage records, statistics, analytics, token meter and throughput.
- Needed when: Changes to token counting or the token views.
- Code: autobyteus-server-ts/src/token-usage
- Tests: 63 files, in `autobyteus-server-ts/tests/e2e/token-usage` (13), `autobyteus-server-ts/tests/unit/token-usage/projections` (11), `autobyteus-server-ts/tests/integration/token-usage/providers` (4), `autobyteus-server-ts/tests/unit/token-usage/services` (4) …

## `agent-tools`: Agent tools (server)

- Proves: The server's agent tools: results, arguments, long command limits, tool search.
- Needed when: Changes to a server-provided agent tool.
- Code: autobyteus-server-ts/src/agent-tools
- Tests: 47 files, in `autobyteus-server-ts/tests/unit/agent-tools/browser` (7), `autobyteus-server-ts/tests/unit/agent-tools/mcp` (7), `autobyteus-server-ts/tests/unit/agent-tools/project-tasks` (7), `autobyteus-server-ts/tests/unit/agent-tools/media` (6) …

## `mcp-and-tool-lists`: MCP and tool lists

- Proves: MCP servers and gateway, tool management, live tool-list updates.
- Needed when: Changes to MCP, tool management or tool-list updates.
- Code: autobyteus-server-ts/src/mcp-gateway; autobyteus-server-ts/src/mcp-server-management; autobyteus-server-ts/src/tool-list-updates; autobyteus-web/{components,services,composables,utils,stores}/ named mcp
- Tests: 37 files, in `autobyteus-server-ts/tests/unit/mcp-server-management` (7), `autobyteus-server-ts/tests/e2e/tool-management` (6), `autobyteus-server-ts/tests/e2e/runtime` (5), `autobyteus-server-ts/tests/unit/mcp-server-management/services` (4) …

## `skills`: Skills

- Proves: Skill definitions, sources, linking, on-demand loading, skill update notices.
- Needed when: Changes to skills.
- Code: autobyteus-server-ts/src/skills; autobyteus-server-ts/src/skill-update-notices; autobyteus-web/{components,services,composables,utils,stores}/ named skills
- Tests: 49 files, in `autobyteus-web/components/skills` (7), `autobyteus-server-ts/tests/unit/skills/github` (5), `autobyteus-server-ts/tests/unit/skills/services` (5), `autobyteus-server-ts/tests/e2e/runtime` (4) …

## `memory`: Agent memory

- Proves: Agent memory, semantic memory, memory search, the memory views and journal store.
- Needed when: Changes to memory or its views.
- Code: autobyteus-server-ts/src/agent-episodic-catalog; autobyteus-server-ts/src/agent-memory; autobyteus-server-ts/src/memory-search; autobyteus-web/{components,services,composables,utils,stores}/ named memory
- Tests: 70 files, in `autobyteus-server-ts/tests/unit/agent-memory` (25), `autobyteus-web/components/memory/__tests__` (13), `autobyteus-server-ts/tests/e2e/memory` (8), `autobyteus-server-ts/tests/unit/agent-episodic-catalog` (5) …

## `memory-sync`: Memory sync

- Proves: Syncing memory between nodes.
- Needed when: Changes to memory sync.
- Code: autobyteus-server-ts/src/memory-sync
- Tests: 20 files, in `autobyteus-server-ts/tests/unit/memory-sync` (15), `autobyteus-server-ts/tests/e2e/memory-sync` (5)

## `work-journal`: Work journal

- Proves: The agent work journal: rendering, services, restore.
- Needed when: Changes to the work journal.
- Code: autobyteus-server-ts/src/agent-work-journal
- Tests: 18 files, in `autobyteus-server-ts/tests/agent-work-journal/rendering` (9), `autobyteus-server-ts/tests/agent-work-journal/services` (4), `autobyteus-server-ts/tests/e2e/runtime` (3), `autobyteus-server-ts/tests/agent-work-journal/perf` (1) …

## `agent-definitions`: Agent definitions

- Proves: Agent definitions, customization, built-in agents, avatars, definition problems, definition pages.
- Needed when: Changes to how agents are defined or edited.
- Code: autobyteus-server-ts/src/agent-customization; autobyteus-server-ts/src/agent-definition; autobyteus-server-ts/src/built-in-agents; autobyteus-web/{components,services,composables,utils,stores}/ named agents, definitions
- Tests: 55 files, in `autobyteus-server-ts/tests/e2e/agent-definitions` (9), `autobyteus-server-ts/tests/unit/agent-definition` (7), `autobyteus-web/components/agents/__tests__` (7), `autobyteus-server-ts/tests/integration/agent-definition` (4) …

## `agent-packages`: Agent packages

- Proves: Agent packages and package definitions: import, reload, listing.
- Needed when: Changes to agent packages.
- Code: autobyteus-server-ts/src/agent-package-definitions; autobyteus-server-ts/src/agent-packages; autobyteus-web/{components,services,composables,utils,stores}/ named agentpackages
- Tests: 25 files, in `autobyteus-server-ts/tests/unit/agent-package-definitions` (10), `autobyteus-server-ts/tests/unit/agent-packages` (9), `autobyteus-server-ts/tests/integration/agent-package-definitions` (1), `autobyteus-server-ts/tests/unit/api/graphql/types` (1) …

## `teams`: Agent teams

- Proves: Team definitions and team runs: launch, members, team streams, team views.
- Needed when: Changes to teams.
- Code: autobyteus-server-ts/src/agent-team-definition; autobyteus-server-ts/src/agent-team-execution; autobyteus-web/{components,services,composables,utils,stores}/ named agentteams, teamexecution
- Tests: 107 files, in `autobyteus-server-ts/tests/unit/agent-team-execution` (37), `autobyteus-web/stores/__tests__` (9), `autobyteus-server-ts/tests/integration/agent-team-execution` (8), `autobyteus-web/components/agentTeams/__tests__` (6) …

## `orgs`: Agent orgs

- Proves: Org definitions and org runs: launch, roles, containers, org views.
- Needed when: Changes to orgs.
- Code: autobyteus-server-ts/src/agent-org-definition; autobyteus-server-ts/src/agent-org-execution; autobyteus-web/{components,services,composables,utils,stores}/ named agentorgdefinition, agentorgexecution, agentorgs
- Tests: 64 files, in `autobyteus-web/stores/__tests__` (11), `autobyteus-server-ts/tests/unit/agent-org-execution/container` (9), `autobyteus-web/components/agentOrgs/__tests__` (8), `autobyteus-server-ts/tests/unit/agent-org-execution` (7) …

## `collaboration`: Collaboration and delegation

- Proves: Delegation, collaborators, task agents, inter-agent messages, collaboration admission and streams.
- Needed when: Changes to delegating work or agents talking to each other.
- Code: autobyteus-server-ts/src/agent-collaboration; autobyteus-server-ts/src/agent-communication; autobyteus-server-ts/src/collaboration-definition-admission; autobyteus-web/{components,services,composables,utils,stores}/ named agentcollaboration, collaboration, collaborationmessages, collaborators, peerruns; autobyteus-server-ts/src/services/team-communication
- Tests: 145 files, in `autobyteus-server-ts/tests/unit/agent-collaboration/delegation` (26), `autobyteus-server-ts/tests/unit/agent-collaboration` (13), `autobyteus-server-ts/tests/unit/agent-collaboration/collaborators` (12), `autobyteus-web/tests/e2e` (11) …

## `run-history`: Run history and run list

- Proves: Run history, the run list and run tree, reopening runs, workspace history groups.
- Needed when: Changes to the run list, history or reopening.
- Code: autobyteus-server-ts/src/run-history; autobyteus-web/{components,services,composables,utils,stores}/ named runhistory, runlist, runtree
- Tests: 138 files, in `autobyteus-server-ts/tests/unit/run-history/services` (28), `autobyteus-web/components/workspace/history/__tests__` (25), `autobyteus-server-ts/tests/unit/run-history` (13), `autobyteus-server-ts/tests/unit/run-history/store` (12) …

## `restart-resume`: Restart and resume

- Proves: Runs surviving a server restart and resuming.
- Needed when: Changes to restart and resume.
- Code: autobyteus-server-ts/src/restart-resume
- Tests: 19 files, in `autobyteus-server-ts/tests/unit/restart-resume` (10), `autobyteus-server-ts/tests/e2e/restart-resume` (5), `autobyteus-web/stores/__tests__` (2), `autobyteus-server-ts/tests/integration/restart-resume` (1) …

## `context-files`: Context files

- Proves: Files attached to runs: upload, storage, any file type, sizes.
- Needed when: Changes to attaching files to a run.
- Code: autobyteus-server-ts/src/context-files; autobyteus-web/{components,services,composables,utils,stores}/ named contextfiles
- Tests: 23 files, in `autobyteus-server-ts/tests/unit/context-files` (8), `autobyteus-web/utils/contextFiles/__tests__` (5), `autobyteus-server-ts/tests/integration/api/rest` (3), `autobyteus-server-ts/tests/e2e/runtime` (2) …

## `user-files`: User files and artifacts

- Proves: File replies, user file routes, published artifacts, run file changes, media, file previews.
- Needed when: Changes to files an agent produces or the user opens.
- Code: autobyteus-server-ts/src/media; autobyteus-server-ts/src/run-file-changes; autobyteus-web/{components,services,composables,utils,stores}/ named download, eventmonitorfilepaths, pdf; autobyteus-server-ts/src/services/{published-artifacts,run-file-changes,reference-files}; autobyteus-server-ts/src/multimedia-management; autobyteus-server-ts/src/api/rest (user files)
- Tests: 32 files, in `autobyteus-web/composables/__tests__` (6), `autobyteus-server-ts/tests/unit/api/rest` (5), `autobyteus-web/tests/e2e` (4), `autobyteus-server-ts/tests/e2e/media` (2) …

## `file-explorer`: File explorer

- Proves: The file explorer: browsing, live refresh, saving, streaming.
- Needed when: Changes to the file explorer.
- Code: autobyteus-server-ts/src/file-explorer; autobyteus-web/{components,services,composables,utils,stores}/ named fileexplorer, fileexplorerstreaming; autobyteus-server-ts/src/services/file-explorer-streaming
- Tests: 69 files, in `autobyteus-web/components/fileExplorer/__tests__` (13), `autobyteus-server-ts/tests/unit/file-explorer` (10), `autobyteus-web/components/fileExplorer/viewers/__tests__` (10), `autobyteus-web/utils/fileExplorer/__tests__` (8) …

## `workspaces`: Workspaces

- Proves: Workspaces: folders, selection, workspace views and layout.
- Needed when: Changes to workspaces.
- Code: autobyteus-server-ts/src/workspaces; autobyteus-web/{components,services,composables,utils,stores}/ named workspace
- Tests: 39 files, in `autobyteus-server-ts/tests/unit/workspaces` (9), `autobyteus-web/components/workspace/agent/__tests__` (9), `autobyteus-server-ts/tests/e2e/workspaces` (5), `autobyteus-web/stores/__tests__` (3) …

## `terminal`: Terminal

- Proves: The terminal: sessions, transport.
- Needed when: Changes to the terminal.
- Code: autobyteus-server-ts/src/terminal; autobyteus-server-ts/src/services/terminal
- Tests: 10 files, in `autobyteus-server-ts/tests/integration/terminal` (2), `autobyteus-server-ts/tests/unit/services/terminal` (2), `autobyteus-web/components/workspace/tools/__tests__` (2), `autobyteus-server-ts/tests/e2e/terminal` (1) …

## `projects`: Projects and project tasks

- Proves: Projects, project tasks, task search, project manager views and navigation.
- Needed when: Changes to projects or tasks.
- Code: autobyteus-server-ts/src/projects; autobyteus-web/{components,services,composables,utils,stores}/ named projects
- Tests: 128 files, in `autobyteus-server-ts/tests/e2e/projects` (42), `autobyteus-server-ts/tests/unit/projects` (31), `autobyteus-web/components/projects/__tests__` (14), `autobyteus-web/stores/__tests__` (8) …

## `app-catalog`: Applications: packages and listing

- Proves: Application packages, bundles, listing, install, replace, remove.
- Needed when: Changes to installing or listing applications.
- Code: autobyteus-server-ts/src/application-bundles; autobyteus-server-ts/src/application-packages
- Tests: 16 files, in `autobyteus-server-ts/tests/unit/application-packages` (7), `autobyteus-server-ts/tests/unit/api/graphql/types` (2), `autobyteus-server-ts/tests/unit/application-bundles` (2), `autobyteus-web/stores/__tests__` (2) …

## `app-runtime`: Applications: engine and backend

- Proves: The application engine, platform, backends, workers, storage, orchestration and application agents.
- Needed when: Changes to how applications run on the server.
- Code: autobyteus-server-ts/src/application-agent-communication; autobyteus-server-ts/src/application-agent-streaming; autobyteus-server-ts/src/application-agent-tools; autobyteus-server-ts/src/application-backend; autobyteus-server-ts/src/application-backend-api-gateway; autobyteus-server-ts/src/application-engine; autobyteus-server-ts/src/application-orchestration; autobyteus-server-ts/src/application-platform; autobyteus-server-ts/src/application-storage; autobyteus-server-ts/src/standalone-application-host
- Tests: 98 files, in `autobyteus-server-ts/tests/unit/application-orchestration` (25), `autobyteus-server-ts/tests/integration/application-backend` (16), `autobyteus-server-ts/tests/unit/application-platform` (13), `autobyteus-server-ts/tests/unit/application-engine` (11) …

## `app-config`: Applications: configuration and launch

- Proves: Application configuration, launch settings, setup without a default runtime.
- Needed when: Changes to configuring or launching an application.
- Code: autobyteus-server-ts/src/application-configuration
- Tests: 10 files, in `autobyteus-server-ts/tests/e2e/runtime` (2), `autobyteus-server-ts/tests/integration/application-configuration` (2), `autobyteus-server-ts/tests/unit/api/rest` (2), `autobyteus-web/composables/__tests__` (2) …

## `app-pages`: Applications: pages and windows

- Proves: Application pages, the Applications page, full mode, links, running applications, the desktop application window.
- Needed when: Changes to how applications appear to the user.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named application, applications, links, runningapplications
- Tests: 77 files, in `autobyteus-server-ts/tests/e2e/applications` (17), `autobyteus-web/components/applications/__tests__` (12), `autobyteus-web/utils/application/__tests__` (9), `autobyteus-server-ts/tests/unit/api/rest` (6) …

## `app-sdks`: Application SDKs and samples

- Proves: The application SDK packages, devkit, contracts and the sample applications.
- Needed when: Changes to an application SDK, the devkit or a sample application.
- Code: autobyteus-application-*; applications/
- Tests: 33 files, in `autobyteus-application-devkit/tests` (13), `autobyteus-application-frontend-sdk/tests` (7), `applications/socratic-math-teacher/frontend-src` (4), `autobyteus-application-backend-sdk/tests` (3) …

## `computers`: Computers

- Proves: Computers and desktops: the engine, VMs, desktop streams, application computers, VNC, Docker nodes.
- Needed when: Changes to computers.
- Code: autobyteus-server-ts/src/application-computers; autobyteus-server-ts/src/computers; autobyteus-server-ts/src/desktop-streams; autobyteus-server-ts/src/node-desktop
- Tests: 53 files, in `autobyteus-server-ts/tests/unit/computers` (12), `autobyteus-server-ts/tests/e2e/computers` (7), `autobyteus-web/utils/__tests__` (5), `autobyteus-web/composables/__tests__` (4) …

## `node-access`: Node access and secrets

- Proves: Node access rules and route permissions, credentials, the credential proxy, secrets.
- Needed when: Changes to who may do what on a node, or to secrets. Any new route.
- Code: autobyteus-server-ts/src/credential-proxy; autobyteus-server-ts/src/secret-management; autobyteus-server-ts/src/node-access; autobyteus-server-ts/src/server-addressing; autobyteus-web/{components,services,composables,utils,stores}/ named nodeaccess
- Tests: 63 files, in `autobyteus-server-ts/tests/unit/secret-management` (18), `autobyteus-server-ts/tests/e2e/secret-management` (10), `autobyteus-server-ts/tests/unit/node-access` (8), `autobyteus-server-ts/tests/integration/credential-proxy` (6) …

## `remote-access`: Remote access and phone pairing

- Proves: Remote access, phone pairing and access codes.
- Needed when: Changes to reaching a node from another device.
- Code: autobyteus-server-ts/src/remote-access; autobyteus-web/{components,services,composables,utils,stores}/ named qr, remoteaccess
- Tests: 29 files, in `autobyteus-server-ts/tests/unit/remote-access` (18), `autobyteus-web/utils/remoteAccess/__tests__` (6), `autobyteus-server-ts/tests/e2e/remote-access` (2), `autobyteus-web/components/settings/phone/__tests__` (2) …

## `remote-collaboration`: Nodes and remote collaboration

- Proves: Peers, other nodes, private network, own VPN, remote runs.
- Needed when: Changes to working with other nodes.
- Code: autobyteus-server-ts/src/node-files; autobyteus-server-ts/src/private-network; autobyteus-server-ts/src/remote-collaboration; autobyteus-web/{components,services,composables,utils,stores}/ named nodecollaboration, privatenetwork
- Tests: 87 files, in `autobyteus-server-ts/tests/unit/remote-collaboration` (31), `autobyteus-web/components/settings/nodes/__tests__` (11), `autobyteus-server-ts/tests/unit/private-network` (9), `autobyteus-web/stores/__tests__` (7) …

## `extensions`: Extensions and integrations

- Proves: Extensions, integrations, GitHub connection, the voice input extension.
- Needed when: Changes to extensions or integrations.
- Code: autobyteus-server-ts/src/extensions; autobyteus-server-ts/src/integrations; autobyteus-web/{components,services,composables,utils,stores}/ named extensions, github, integrations
- Tests: 54 files, in `autobyteus-server-ts/tests/integration/agent-execution` (8), `autobyteus-web/tests/integration` (7), `autobyteus-server-ts/tests/unit/integrations/github` (5), `autobyteus-server-ts/tests/e2e/integrations` (4) …

## `llm-providers`: LLM providers and model routing

- Proves: Providers, API keys, custom providers, model routing, embeddings (server and web).
- Needed when: Changes to providers, models or routing.
- Code: autobyteus-server-ts/src/embeddings; autobyteus-server-ts/src/llm-management; autobyteus-server-ts/src/model-routing; autobyteus-web/{components,services,composables,utils,stores}/ named catalog
- Tests: 69 files, in `autobyteus-server-ts/tests/unit/model-routing` (11), `autobyteus-server-ts/tests/unit/embeddings` (7), `autobyteus-server-ts/tests/unit/llm-management` (7), `autobyteus-web/components/settings/providerApiKey/__tests__` (6) …

## `settings`: Settings and profile

- Proves: Server settings, personal settings, person profile, the Settings pages.
- Needed when: Changes to settings.
- Code: autobyteus-server-ts/src/person-profile; autobyteus-server-ts/src/personal-settings; autobyteus-server-ts/src/server-settings; autobyteus-web/{components,services,composables,utils,stores}/ named server, settings; autobyteus-server-ts/src/services/server-settings*
- Tests: 40 files, in `autobyteus-web/components/settings/__tests__` (13), `autobyteus-web/components/server/__tests__` (5), `autobyteus-web/tests/e2e` (4), `autobyteus-server-ts/tests/unit/personal-settings` (3) …

## `updates`: Updates

- Proves: Update notifications, node updates, the desktop updater.
- Needed when: Changes to updates.
- Code: autobyteus-server-ts/src/node-update; autobyteus-server-ts/src/update-notifications; autobyteus-web/{components,services,composables,utils,stores}/ named nodeautoupdate, updatenotifications, updater
- Tests: 37 files, in `autobyteus-web/electron/updater/__tests__` (12), `autobyteus-server-ts/tests/unit/update-notifications` (8), `autobyteus-web/electron/nodeAutoUpdate/__tests__` (5), `autobyteus-web/stores/__tests__` (5) …

## `migrations`: Data migrations

- Proves: App data migrations and client data migrations, their order and upgrade paths.
- Needed when: Any change to stored data or a migration.
- Code: autobyteus-server-ts/src/app-data-migrations; autobyteus-server-ts/src/app-data-migrations; autobyteus-web/client-data-migrations
- Tests: 118 files, in `autobyteus-server-ts/tests/e2e/app-data-migrations` (16), `autobyteus-server-ts/tests/app-data-migrations/frozen` (10), `autobyteus-server-ts/tests/app-data-migrations/team-run-execution-tree-v1` (8), `autobyteus-server-ts/tests/app-data-migrations/agent-org-flat-team-families-v1` (7) …

## `server-lifecycle`: Server start, stop and core

- Proves: Server startup, shutdown, configuration, logging, compositions, API core, utilities.
- Needed when: Changes to server start-up, shutdown or shared server plumbing.
- Code: autobyteus-server-ts/src/config; autobyteus-server-ts/src/startup; autobyteus-server-ts/src/shutdown; autobyteus-server-ts/src/logging; autobyteus-server-ts/src/compositions; autobyteus-server-ts/src/utils; autobyteus-server-ts/src/persistence; autobyteus-server-ts/src/{app.ts,server-runtime.ts,index.ts}; autobyteus-server-ts/src/api (GraphQL and REST plumbing; feature resolvers belong to their feature)
- Tests: 46 files, in `autobyteus-server-ts/tests/unit/compositions` (11), `autobyteus-server-ts/tests/unit/config` (9), `autobyteus-server-ts/tests/unit/utils` (5), `autobyteus-server-ts/tests/unit/logging` (4) …

## `phone`: Phone app

- Proves: The phone shell and its cases: every phone screen, sheet and flow.
- Needed when: Changes visible on the phone.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named phoneaccess; autobyteus-web/components/mobile; autobyteus-web/composables/mobile; autobyteus-web mobile shell
- Tests: 100 files, in `autobyteus-web/tests/e2e` (41), `autobyteus-web/composables/mobile/__tests__` (14), `autobyteus-web/components/mobile/views/__tests__` (9), `autobyteus-web/components/mobile/applications/__tests__` (4) …

## `desktop-shell`: Desktop app shell

- Proves: The Electron shell: launch profiles, embedded browser, local files, server process.
- Needed when: Changes to the desktop app outside applications and updates.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named browser, launch-profile, local-file-protocol, shell; autobyteus-web/electron (outside updater and application windows)
- Tests: 43 files, in `autobyteus-web/electron/browser/__tests__` (12), `autobyteus-web/electron/server/__tests__` (12), `autobyteus-web/electron/__tests__` (6), `autobyteus-web/electron/launch-profile/__tests__` (4) …

## `web-shell`: Web shell, layout and localization

- Proves: Layout, navigation, panels, common components, localization, display size.
- Needed when: Changes to the window's frame, navigation or texts.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named app, common, layout, notifications, popover, tabs; autobyteus-web/{layouts,pages,localization,components/layout,components/common}
- Tests: 69 files, in `autobyteus-web/localization/messages/__tests__` (14), `autobyteus-web/composables/__tests__` (9), `autobyteus-web/components/layout/__tests__` (8), `autobyteus-web/components/common/__tests__` (7) …

## `message-gateway`: Message gateway

- Proves: The message gateway package.
- Needed when: Changes to the message gateway.
- Code: autobyteus-message-gateway
- Tests: 86 files, in `autobyteus-message-gateway/tests/unit/application/services` (15), `autobyteus-message-gateway/tests/integration/http/routes` (7), `autobyteus-message-gateway/tests/unit/external-channel` (6), `autobyteus-message-gateway/tests/unit/infrastructure/adapters/discord-business` (6) …

## `ts-llm`: autobyteus-ts: LLM

- Proves: LLM clients and provider adapters in autobyteus-ts.
- Needed when: Changes to autobyteus-ts LLM code.
- Code: autobyteus-ts/src/llm
- Tests: 108 files, in `autobyteus-ts/tests/unit/llm/api` (24), `autobyteus-ts/tests/unit/llm` (17), `autobyteus-ts/tests/integration/llm/api` (15), `autobyteus-ts/tests/unit/llm/utils` (10) …

## `ts-tools`: autobyteus-ts: tools

- Proves: Tool definitions, schemas, parsing and execution in autobyteus-ts.
- Needed when: Changes to autobyteus-ts tools.
- Code: autobyteus-ts/src/tools
- Tests: 112 files, in `autobyteus-ts/tests/unit/tools` (15), `autobyteus-ts/tests/unit/tools/terminal` (14), `autobyteus-ts/tests/unit/tools/mcp` (11), `autobyteus-ts/tests/integration/tools` (8) …

## `ts-agent`: autobyteus-ts: agent core

- Proves: The agent loop, events and handlers in autobyteus-ts.
- Needed when: Changes to the autobyteus-ts agent core.
- Code: autobyteus-ts/src/{agent,events}
- Tests: 125 files, in `autobyteus-ts/tests/integration/agent` (24), `autobyteus-ts/tests/unit/agent/loop` (14), `autobyteus-ts/tests/unit/agent` (11), `autobyteus-ts/tests/unit/agent/message` (7) …

## `ts-memory`: autobyteus-ts: memory

- Proves: Memory and working context in autobyteus-ts.
- Needed when: Changes to autobyteus-ts memory.
- Code: autobyteus-ts/src/memory
- Tests: 46 files, in `autobyteus-ts/tests/unit/memory` (46)

## `ts-other`: autobyteus-ts: other

- Proves: Multimedia, prompts, secrets, skills, utilities and the public surface of autobyteus-ts.
- Needed when: Changes to those parts of autobyteus-ts.
- Code: autobyteus-ts/src/{multimedia,prompt,secrets,skills,utils}
- Tests: 49 files, in `autobyteus-ts/tests/unit/utils` (11), `autobyteus-ts/tests/integration/utils` (5), `autobyteus-ts/tests/unit` (4), `autobyteus-ts/tests/unit/multimedia/utils` (3) …

## `stream-contracts`: Stream contract packages

- Proves: The collaboration, team-stream and presentation contract packages.
- Needed when: Changes to a contract package.
- Code: autobyteus-collaboration-stream-contracts; autobyteus-team-stream-contracts; autobyteus-agent-presentation-contracts
- Tests: 22 files, in `autobyteus-collaboration-stream-contracts/tests` (11), `autobyteus-agent-presentation-contracts/tests` (6), `autobyteus-team-stream-contracts/tests` (5)

## `build-release`: Build, packaging and release

- Proves: Desktop packaging, server package contents, release checks, module cycles, development scripts.
- Needed when: Changes to builds, packaging or release scripts.
- Code: autobyteus-server-ts/src/distribution; scripts/; autobyteus-web/scripts; release workflows
- Tests: 28 files, in `autobyteus-web/scripts/__tests__` (10), `autobyteus-server-ts/docker/starter/tests` (6), `scripts/desktop-package` (5), `autobyteus-server-ts/tests/unit/scripts` (2) …

## `others`: Others (always run)

- Proves: Checks that read the whole code base: architecture rules, boundary guards, test helpers.
- Needed when: Every ticket.
- Code: autobyteus-server-ts/tests/architecture; boundary guards; test helpers
- Tests: 43 files, in `autobyteus-server-ts/tests/architecture` (17), `autobyteus-server-ts/tests/unit/e2e-helpers` (12), `scripts/module-cycles` (6), `autobyteus-web/tests/integration` (3) …

