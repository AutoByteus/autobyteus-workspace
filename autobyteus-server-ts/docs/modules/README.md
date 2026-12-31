# Module Documentation (TypeScript)

This directory mirrors the module documentation layout used in `autobyteus-server/docs/modules`, adapted to TypeScript source locations.

## Module Index

| Module | TS Documentation |
| --- | --- |
| Agent Artifacts | [agent_artifacts.md](./agent_artifacts.md) |
| Agent Builder (which runs were started on the web's Agent Builder page) | [agent_builder.md](./agent_builder.md) |
| Agent Communication | [agent_communication.md](./agent_communication.md) |
| Agent Customization | [agent_customization.md](./agent_customization.md) |
| Agent Definition | [agent_definition.md](./agent_definition.md) |
| Agent Execution | [agent_execution.md](./agent_execution.md) |
| Agent Memory | [agent_memory.md](./agent_memory.md) |
| Agent Episodic Catalog (each agent's runs on the node, in time order, pointing to their Work Journals) | [agent_episodic_catalog.md](./agent_episodic_catalog.md) |
| Agent Work Journal | [agent_work_journal.md](./agent_work_journal.md) |
| Agent Packages | [agent_packages.md](./agent_packages.md) |
| Agent Runtimes (Settings -> Agent Runtimes: versions, updates and sign-in of Codex, Claude, Antigravity, Grok) | [agent_runtimes.md](./agent_runtimes.md) |
| Agent Streaming | [agent_streaming.md](./agent_streaming.md) |
| Agent Team Definition | [agent_team_definition.md](./agent_team_definition.md) |
| Agent Organization | [agent_orgs.md](./agent_orgs.md) |
| Standalone Agent Run Root (standalone runs with delegated copies) | [standalone_agent_run_root.md](./standalone_agent_run_root.md) |
| Agent Team Execution | [agent_team_execution.md](./agent_team_execution.md) |
| Agent Tools | [agent_tools.md](./agent_tools.md) |
| Agent Tools MCP Server | [agent_tools_mcp_server.md](./agent_tools_mcp_server.md) |
| Evaluation instances (a temporary second server an agent starts to test agents) | [evaluation_instances.md](./evaluation_instances.md) |
| Application Backend API Gateway | [application_backend_api_gateway.md](./application_backend_api_gateway.md) |
| Application Communication Model | [application_communication_model.md](./application_communication_model.md) |
| Application Engine | [application_engine.md](./application_engine.md) |
| Application Listing | [application_listing.md](./application_listing.md) |
| Application Orchestration | [application_orchestration.md](./application_orchestration.md) |
| Application Sessions (historical note) | [application_sessions.md](./application_sessions.md) |
| Application Storage | [application_storage.md](./application_storage.md) |
| Applications | [applications.md](./applications.md) |
| Codex Integration | [codex_integration.md](./codex_integration.md) |
| Credential Proxy (Integrations and Provider Relays) | [credential_proxy.md](./credential_proxy.md) |
| DeepSeek Harness Runtime | [deepseek_harness_runtime.md](./deepseek_harness_runtime.md) |
| Agent Package Definitions (live agent/team/org definitions from agent packages, package folder watching) | [agent_package_definitions.md](./agent_package_definitions.md) |
| Embeddings (local meaning search: models, collections, vector store) | [embeddings.md](./embeddings.md) |
| File Explorer | [file_explorer.md](./file_explorer.md) |
| File Search | [file_search.md](./file_search.md) |
| Grok Build Runtime | [grok_build_runtime.md](./grok_build_runtime.md) |
| LLM Management | [llm_management.md](./llm_management.md) |
| MCP Server Management | [mcp_server_management.md](./mcp_server_management.md) |
| Memory Search (`search_memory` over semantic memory and past work; the Work Journal index; Memory page search) | [memory_search.md](./memory_search.md) |
| Model Routing (the Model Router agent chooses runtimes/models of delegated copies; request outcomes) | [model_routing.md](./model_routing.md) |
| Multimedia Management | [multimedia_management.md](./multimedia_management.md) |
| Projects | [projects.md](./projects.md) |
| Person Profile (the person's own picture on this node, shown beside their messages) | [person_profile.md](./person_profile.md) |
| Personal Settings (tools, skills, avatar and runtime/model of package and built-in definitions, kept outside their files) | [personal_settings.md](./personal_settings.md) |
| Prompt Engineering | [prompt_engineering.md](./prompt_engineering.md) |
| Run History | [run_history.md](./run_history.md) |
| Computers (disposable desktops an agent creates, uses and removes, plain or with AutoByteus; their screens in Studio) | [computers.md](./computers.md) |
| Private network (the caller socket, visibility, Found lists, the network relay, local DNS-SD discovery) | [private_network.md](./private_network.md) |
| Search | [search.md](./search.md) |
| Secret Management | [secret_management.md](./secret_management.md) |
| Run Events (the node's stream of run moments; a usage limit reached, the runtime switch) | [run_events.md](./run_events.md) |
| Skill Update Notices (tell active runs when a used skill changes) | [skill_update_notices.md](./skill_update_notices.md) |
| Restart Resume (busy runs are told after a restart; woken after an update) | [restart_resume.md](./restart_resume.md) |
| Skills | [skills.md](./skills.md) |
| Node Desktop (a Docker node's desktop in the Computers tab, through the node's server) | [node_desktop.md](./node_desktop.md) |
| Terminal | [terminal.md](./terminal.md) |
| Token Usage | [token_usage.md](./token_usage.md) |
| Update Notifications (background update checks of imported GitHub packages and skill sources, one notification per source) | [update_notifications.md](./update_notifications.md) |
| WebSocket Session Design | [websocket_session_design.md](./websocket_session_design.md) |
| Workflow Definition | [workflow_definition.md](./workflow_definition.md) |
| Workspace File Explorer | [WORKSPACE_FILE_EXPLORER.md](./WORKSPACE_FILE_EXPLORER.md) |
| Workspaces | [workspaces.md](./workspaces.md) |

## Common TS Patterns

- Services expose `getInstance()` or accessor functions.
- Cached providers decorate persistence providers for read-heavy flows.
- Persistence is owned per subsystem instead of by a global runtime mode.
- Token usage keeps lifetime accounting in `TokenUsageRunStore` /
  `token_usage_run_runtime_models` as one row per AgentRun and runtime model.
  A separate compact UTC daily projection serves observation-time analytics and
  advances atomically with changed run folds; it never backfills lifetime rows.
  The released ledger table is not a runtime accounting or analytics source.
- GraphQL resolvers in `src/api/graphql/types` are thin adapters over services.
- Startup registration and background initialization run through `src/startup`.
- Application bundles, orchestration, backend API gateway, engine lifecycle, and app storage now have separate authoritative owners instead of one mixed application subsystem.

## Related Docs

- [Architecture](../ARCHITECTURE.md)
- [Project Overview](../PROJECT_OVERVIEW.md)
- [URL Strategy](../URL_GENERATION_AND_ENV_STRATEGY.md)
- [Startup/Lazy Initialization](../design/startup_initialization_and_lazy_services.md)
- [Production Data-Migration Conventions](../design/data_migration_guideline.md)
