# Test Catalog (draft)

Each group is one product feature. Pick every group the ticket's change can affect. `others` runs on every ticket.

## `rt-native`: AutoByteus native runtime

- Proves: The native agent runtime in the server: turns, tools, long turns, output limits, prompt caching, native tool search.
- Needed when: Changes to the native runtime, its server backend, or autobyteus-ts behaviour it exposes.
- Tests: 20 files

## `rt-codex`: Codex runtime

- Proves: The Codex app-server runtime: sign-in, turns, interrupts, compaction, history titles, teams on Codex.
- Needed when: Changes to Codex integration or anything all runtimes share that Codex implements.
- Tests: 49 files

## `rt-claude`: Claude Agent SDK runtime

- Proves: The Claude runtime: sessions, streaming, interrupts, self-started turns, monitor tool, teams on Claude.
- Needed when: Changes to Claude integration or shared runtime behaviour.
- Tests: 44 files

## `rt-agy`: Antigravity (AGY) runtime

- Proves: The AGY runtime: transport, tools, skills, images, compaction rotation, failures, teams on AGY.
- Needed when: Changes to AGY integration or shared runtime behaviour.
- Tests: 69 files

## `rt-acp`: ACP runtime protocol

- Proves: The Agent Client Protocol layer that the ACP-based runtimes share: sessions, self-started turns, tool calls.
- Needed when: Changes to the ACP layer, or to a runtime built on it.
- Tests: 9 files

## `rt-grok`: Grok Build runtime

- Proves: The Grok Build runtime: live runtime, replay, compaction.
- Needed when: Changes to Grok integration or shared runtime behaviour.
- Tests: 9 files

## `rt-deepseek`: DeepSeek harness runtime

- Proves: The DeepSeek harness runtime, standalone and in collaboration.
- Needed when: Changes to the DeepSeek harness or shared runtime behaviour.
- Tests: 7 files

## `runtime-management`: Runtimes: availability and capabilities

- Proves: Which runtimes are available, signed in, offered models, runtime capabilities, the Agent Runtimes settings.
- Needed when: Adding a runtime, changing availability, sign-in checks, model lists.
- Tests: 57 files

## `runtime-switch`: Runtime switch and handover

- Proves: Switching a run's or team members' runtime and model, handover notices, switch-back.
- Needed when: Changes to switching runtimes or models on a run.
- Tests: 17 files

## `agent-runs`: Agent runs: lifecycle

- Proves: Starting, sending to, stopping, interrupting and failing an agent run; run events; turn failures; standalone runs.
- Needed when: Changes to how a run starts, receives messages, ends or fails.
- Tests: 117 files

## `streaming`: Live run streaming

- Proves: The server's run streams and the web's live stream handling: event mapping, ordering, followers, reconnect, hydration.
- Needed when: Changes to what a run streams to the window or how the window applies it.
- Tests: 65 files

## `conversation-view`: Conversation view

- Proves: How a run's conversation renders: messages, markdown, code, math, tool cards, response blocks, activity rows.
- Needed when: Changes to how messages or tool calls look in the conversation.
- Tests: 83 files

## `composer`: Composer and input

- Proves: The message composer: drafts, mentions, menus, attachments in the composer, voice input, send delivery.
- Needed when: Changes to typing, sending or drafting a message.
- Tests: 26 files

## `run-settings`: Run settings and model choice

- Proves: Launch settings, model selection and model config, existing-run config edits, run settings panels.
- Needed when: Changes to how a run's model or settings are chosen or edited.
- Tests: 35 files

## `background-tasks`: Background tasks

- Proves: Background tasks of agents: status, counts, panel, notices, delegated background tasks.
- Needed when: Changes to background tasks or their display.
- Tests: 12 files

## `compaction`: Context compaction

- Proves: Compaction of a run's context: gates, rotation, cache reuse, token reading, compaction cards.
- Needed when: Changes to compaction or its display.
- Tests: 10 files

## `token-usage`: Token usage and meter

- Proves: Token usage records, statistics, analytics, token meter and throughput.
- Needed when: Changes to token counting or the token views.
- Tests: 52 files

## `agent-tools`: Agent tools (server)

- Proves: The server's agent tools: results, arguments, long command limits, tool search.
- Needed when: Changes to a server-provided agent tool.
- Tests: 45 files

## `mcp-and-tool-lists`: MCP and tool lists

- Proves: MCP servers and gateway, tool management, live tool-list updates.
- Needed when: Changes to MCP, tool management or tool-list updates.
- Tests: 37 files

## `skills`: Skills

- Proves: Skill definitions, sources, linking, on-demand loading, skill update notices.
- Needed when: Changes to skills.
- Tests: 49 files

## `memory`: Agent memory

- Proves: Agent memory, semantic memory, memory search, the memory views and journal store.
- Needed when: Changes to memory or its views.
- Tests: 70 files

## `memory-sync`: Memory sync

- Proves: Syncing memory between nodes.
- Needed when: Changes to memory sync.
- Tests: 20 files

## `work-journal`: Work journal

- Proves: The agent work journal: rendering, services, restore.
- Needed when: Changes to the work journal.
- Tests: 18 files

## `agent-definitions`: Agent definitions

- Proves: Agent definitions, customization, built-in agents, avatars, definition problems, definition pages.
- Needed when: Changes to how agents are defined or edited.
- Tests: 54 files

## `agent-packages`: Agent packages

- Proves: Agent packages and package definitions: import, reload, listing.
- Needed when: Changes to agent packages.
- Tests: 24 files

## `teams`: Agent teams

- Proves: Team definitions and team runs: launch, members, team streams, team views.
- Needed when: Changes to teams.
- Tests: 103 files

## `orgs`: Agent orgs

- Proves: Org definitions and org runs: launch, roles, containers, org views.
- Needed when: Changes to orgs.
- Tests: 64 files

## `collaboration`: Collaboration and delegation

- Proves: Delegation, collaborators, task agents, inter-agent messages, collaboration admission and streams.
- Needed when: Changes to delegating work or agents talking to each other.
- Tests: 140 files

## `run-history`: Run history and run list

- Proves: Run history, the run list and run tree, reopening runs, workspace history groups.
- Needed when: Changes to the run list, history or reopening.
- Tests: 113 files

## `restart-resume`: Restart and resume

- Proves: Runs surviving a server restart and resuming.
- Needed when: Changes to restart and resume.
- Tests: 19 files

## `context-files`: Context files

- Proves: Files attached to runs: upload, storage, any file type, sizes.
- Needed when: Changes to attaching files to a run.
- Tests: 23 files

## `user-files`: User files and artifacts

- Proves: File replies, user file routes, published artifacts, run file changes, media, file previews.
- Needed when: Changes to files an agent produces or the user opens.
- Tests: 31 files

## `file-explorer`: File explorer

- Proves: The file explorer: browsing, live refresh, saving, streaming.
- Needed when: Changes to the file explorer.
- Tests: 69 files

## `workspaces`: Workspaces

- Proves: Workspaces: folders, selection, workspace views and layout.
- Needed when: Changes to workspaces.
- Tests: 95 files

## `terminal`: Terminal

- Proves: The terminal: sessions, transport.
- Needed when: Changes to the terminal.
- Tests: 8 files

## `projects`: Projects and project tasks

- Proves: Projects, project tasks, task search, project manager views and navigation.
- Needed when: Changes to projects or tasks.
- Tests: 129 files

## `app-catalog`: Applications: packages and listing

- Proves: Application packages, bundles, listing, install, replace, remove.
- Needed when: Changes to installing or listing applications.
- Tests: 16 files

## `app-runtime`: Applications: engine and backend

- Proves: The application engine, platform, backends, workers, storage, orchestration and application agents.
- Needed when: Changes to how applications run on the server.
- Tests: 98 files

## `app-config`: Applications: configuration and launch

- Proves: Application configuration, launch settings, setup without a default runtime.
- Needed when: Changes to configuring or launching an application.
- Tests: 10 files

## `app-pages`: Applications: pages and windows

- Proves: Application pages, the Applications page, full mode, links, running applications, the desktop application window.
- Needed when: Changes to how applications appear to the user.
- Tests: 76 files

## `app-sdks`: Application SDKs and samples

- Proves: The application SDK packages, devkit, contracts and the sample applications.
- Needed when: Changes to an application SDK, the devkit or a sample application.
- Tests: 33 files

## `computers`: Computers

- Proves: Computers and desktops: the engine, VMs, desktop streams, application computers, VNC, Docker nodes.
- Needed when: Changes to computers.
- Tests: 46 files

## `node-access`: Node access and secrets

- Proves: Node access rules and route permissions, credentials, the credential proxy, secrets.
- Needed when: Changes to who may do what on a node, or to secrets. Any new route.
- Tests: 63 files

## `remote-access`: Remote access and phone pairing

- Proves: Remote access, phone pairing and access codes.
- Needed when: Changes to reaching a node from another device.
- Tests: 27 files

## `remote-collaboration`: Nodes and remote collaboration

- Proves: Peers, other nodes, private network, own VPN, remote runs.
- Needed when: Changes to working with other nodes.
- Tests: 75 files

## `extensions`: Extensions and integrations

- Proves: Extensions, integrations, GitHub connection, the voice input extension.
- Needed when: Changes to extensions or integrations.
- Tests: 48 files

## `llm-providers`: LLM providers and model routing

- Proves: Providers, API keys, custom providers, model routing, embeddings (server and web).
- Needed when: Changes to providers, models or routing.
- Tests: 57 files

## `settings`: Settings and profile

- Proves: Server settings, personal settings, person profile, the Settings pages.
- Needed when: Changes to settings.
- Tests: 95 files

## `updates`: Updates

- Proves: Update notifications, node updates, the desktop updater.
- Needed when: Changes to updates.
- Tests: 37 files

## `migrations`: Data migrations

- Proves: App data migrations and client data migrations, their order and upgrade paths.
- Needed when: Any change to stored data or a migration.
- Tests: 120 files

## `server-lifecycle`: Server start, stop and core

- Proves: Server startup, shutdown, configuration, logging, compositions, API core, utilities.
- Needed when: Changes to server start-up, shutdown or shared server plumbing.
- Tests: 46 files

## `phone`: Phone app

- Proves: The phone shell and its cases: every phone screen, sheet and flow.
- Needed when: Changes visible on the phone.
- Tests: 100 files

## `desktop-shell`: Desktop app shell

- Proves: The Electron shell: launch profiles, embedded browser, local files, server process.
- Needed when: Changes to the desktop app outside applications and updates.
- Tests: 43 files

## `web-shell`: Web shell, layout and localization

- Proves: Layout, navigation, panels, common components, localization, display size.
- Needed when: Changes to the window's frame, navigation or texts.
- Tests: 55 files

## `message-gateway`: Message gateway

- Proves: The message gateway package.
- Needed when: Changes to the message gateway.
- Tests: 86 files

## `ts-llm`: autobyteus-ts: LLM

- Proves: LLM clients and provider adapters in autobyteus-ts.
- Needed when: Changes to autobyteus-ts LLM code.
- Tests: 108 files

## `ts-tools`: autobyteus-ts: tools

- Proves: Tool definitions, schemas, parsing and execution in autobyteus-ts.
- Needed when: Changes to autobyteus-ts tools.
- Tests: 112 files

## `ts-agent`: autobyteus-ts: agent core

- Proves: The agent loop, events and handlers in autobyteus-ts.
- Needed when: Changes to the autobyteus-ts agent core.
- Tests: 125 files

## `ts-memory`: autobyteus-ts: memory

- Proves: Memory and working context in autobyteus-ts.
- Needed when: Changes to autobyteus-ts memory.
- Tests: 46 files

## `ts-other`: autobyteus-ts: other

- Proves: Multimedia, prompts, secrets, skills, utilities and the public surface of autobyteus-ts.
- Needed when: Changes to those parts of autobyteus-ts.
- Tests: 49 files

## `stream-contracts`: Stream contract packages

- Proves: The collaboration, team-stream and presentation contract packages.
- Needed when: Changes to a contract package.
- Tests: 22 files

## `build-release`: Build, packaging and release

- Proves: Desktop packaging, server package contents, release checks, module cycles, development scripts.
- Needed when: Changes to builds, packaging or release scripts.
- Tests: 28 files

## `others`: Others (always run)

- Proves: Checks that read the whole code base: architecture rules, boundary guards, test helpers.
- Needed when: Every ticket.
- Tests: 43 files

