"""The test catalog: feature groups, and the rules that place every test file in one group.

Draft 1 (autobyteus-823). A group is a product feature, cut vertically across packages
(server, web, autobyteus-ts, SDKs). `others` holds the few tests that span every feature;
every ticket runs it.

assign(path) works on any path, including paths of tests that no longer exist, so
historical tickets can be scored against it.
"""
import re

# id: (title, what it proves, when a ticket needs it)
GROUPS = {
    # --- Runtimes ---
    "autobyteus-runtime": ("AutoByteus native runtime", "The native agent runtime in the server: turns, tools, long turns, output limits, prompt caching, native tool search.", "Changes to the native runtime, its server backend, or autobyteus-ts behaviour it exposes."),
    "codex-runtime": ("Codex runtime", "The Codex app-server runtime: sign-in, turns, interrupts, compaction, history titles, teams on Codex.", "Changes to Codex integration or anything all runtimes share that Codex implements."),
    "claude-runtime": ("Claude Agent SDK runtime", "The Claude runtime: sessions, streaming, interrupts, self-started turns, monitor tool, teams on Claude.", "Changes to Claude integration or shared runtime behaviour."),
    "antigravity-runtime": ("Antigravity (AGY) runtime", "The AGY runtime: transport, tools, skills, images, compaction rotation, failures, teams on AGY.", "Changes to AGY integration or shared runtime behaviour."),
    "acp-runtime": ("ACP runtime protocol", "The Agent Client Protocol layer that the ACP-based runtimes share: sessions, self-started turns, tool calls.", "Changes to the ACP layer, or to a runtime built on it."),
    "grok-runtime": ("Grok Build runtime", "The Grok Build runtime: live runtime, replay, compaction.", "Changes to Grok integration or shared runtime behaviour."),
    "deepseek-runtime": ("DeepSeek harness runtime", "The DeepSeek harness runtime, standalone and in collaboration.", "Changes to the DeepSeek harness or shared runtime behaviour."),
    "runtime-management": ("Runtimes: availability and capabilities", "Which runtimes are available, signed in, offered models, runtime capabilities, the Agent Runtimes settings.", "Adding a runtime, changing availability, sign-in checks, model lists."),
    "runtime-switch": ("Runtime switch and handover", "Switching a run's or team members' runtime and model, handover notices, switch-back.", "Changes to switching runtimes or models on a run."),
    # --- Runs ---
    "agent-runs": ("Agent runs: lifecycle", "Starting, sending to, stopping, interrupting and failing an agent run; run events; turn failures; standalone runs.", "Changes to how a run starts, receives messages, ends or fails."),
    "streaming": ("Live run streaming", "The server's run streams and the web's live stream handling: event mapping, ordering, followers, reconnect, hydration.", "Changes to what a run streams to the window or how the window applies it."),
    "conversation-view": ("Conversation view", "How a run's conversation renders: messages, markdown, code, math, tool cards, response blocks, activity rows.", "Changes to how messages or tool calls look in the conversation."),
    "composer": ("Composer and input", "The message composer: drafts, mentions, menus, attachments in the composer, voice input, send delivery.", "Changes to typing, sending or drafting a message."),
    "run-settings": ("Run settings and model choice", "Launch settings, model selection and model config, existing-run config edits, run settings panels.", "Changes to how a run's model or settings are chosen or edited."),
    "background-tasks": ("Background tasks", "Background tasks of agents: status, counts, panel, notices, delegated background tasks.", "Changes to background tasks or their display."),
    "compaction": ("Context compaction", "Compaction of a run's context: gates, rotation, cache reuse, token reading, compaction cards.", "Changes to compaction or its display."),
    "token-usage": ("Token usage and meter", "Token usage records, statistics, analytics, token meter and throughput.", "Changes to token counting or the token views."),
    "agent-tools": ("Agent tools (server)", "The server's agent tools: results, arguments, long command limits, tool search.", "Changes to a server-provided agent tool."),
    "mcp-and-tool-lists": ("MCP and tool lists", "MCP servers and gateway, tool management, live tool-list updates.", "Changes to MCP, tool management or tool-list updates."),
    "skills": ("Skills", "Skill definitions, sources, linking, on-demand loading, skill update notices.", "Changes to skills."),
    "memory": ("Agent memory", "Agent memory, semantic memory, memory search, the memory views and journal store.", "Changes to memory or its views."),
    "memory-sync": ("Memory sync", "Syncing memory between nodes.", "Changes to memory sync."),
    "work-journal": ("Work journal", "The agent work journal: rendering, services, restore.", "Changes to the work journal."),
    # --- Definitions and collaboration ---
    "agent-definitions": ("Agent definitions", "Agent definitions, customization, built-in agents, avatars, definition problems, definition pages.", "Changes to how agents are defined or edited."),
    "agent-packages": ("Agent packages", "Agent packages and package definitions: import, reload, listing.", "Changes to agent packages."),
    "teams": ("Agent teams", "Team definitions and team runs: launch, members, team streams, team views.", "Changes to teams."),
    "orgs": ("Agent orgs", "Org definitions and org runs: launch, roles, containers, org views.", "Changes to orgs."),
    "collaboration": ("Collaboration and delegation", "Delegation, collaborators, task agents, inter-agent messages, collaboration admission and streams.", "Changes to delegating work or agents talking to each other."),
    "run-history": ("Run history and run list", "Run history, the run list and run tree, reopening runs, workspace history groups.", "Changes to the run list, history or reopening."),
    "restart-resume": ("Restart and resume", "Runs surviving a server restart and resuming.", "Changes to restart and resume."),
    # --- Files and workspaces ---
    "context-files": ("Context files", "Files attached to runs: upload, storage, any file type, sizes.", "Changes to attaching files to a run."),
    "user-files": ("User files and artifacts", "File replies, user file routes, published artifacts, run file changes, media, file previews.", "Changes to files an agent produces or the user opens."),
    "file-explorer": ("File explorer", "The file explorer: browsing, live refresh, saving, streaming.", "Changes to the file explorer."),
    "workspaces": ("Workspaces", "Workspaces: folders, selection, workspace views and layout.", "Changes to workspaces."),
    "terminal": ("Terminal", "The terminal: sessions, transport.", "Changes to the terminal."),
    "projects": ("Projects and project tasks", "Projects, project tasks, task search, project manager views and navigation.", "Changes to projects or tasks."),
    # --- Applications ---
    "app-catalog": ("Applications: packages and listing", "Application packages, bundles, listing, install, replace, remove.", "Changes to installing or listing applications."),
    "app-runtime": ("Applications: engine and backend", "The application engine, platform, backends, workers, storage, orchestration and application agents.", "Changes to how applications run on the server."),
    "app-config": ("Applications: configuration and launch", "Application configuration, launch settings, setup without a default runtime.", "Changes to configuring or launching an application."),
    "app-pages": ("Applications: pages and windows", "Application pages, the Applications page, full mode, links, running applications, the desktop application window.", "Changes to how applications appear to the user."),
    "app-sdks": ("Application SDKs and samples", "The application SDK packages, devkit, contracts and the sample applications.", "Changes to an application SDK, the devkit or a sample application."),
    "computers": ("Computers", "Computers and desktops: the engine, VMs, desktop streams, application computers, VNC, Docker nodes.", "Changes to computers."),
    # --- Node, network and settings ---
    "node-access": ("Node access and secrets", "Node access rules and route permissions, credentials, the credential proxy, secrets.", "Changes to who may do what on a node, or to secrets. Any new route."),
    "remote-access": ("Remote access and phone pairing", "Remote access, phone pairing and access codes.", "Changes to reaching a node from another device."),
    "remote-collaboration": ("Nodes and remote collaboration", "Peers, other nodes, private network, own VPN, remote runs.", "Changes to working with other nodes."),
    "extensions": ("Extensions and integrations", "Extensions, integrations, GitHub connection, the voice input extension.", "Changes to extensions or integrations."),
    "llm-providers": ("LLM providers and model routing", "Providers, API keys, custom providers, model routing, embeddings (server and web).", "Changes to providers, models or routing."),
    "settings": ("Settings and profile", "Server settings, personal settings, person profile, the Settings pages.", "Changes to settings."),
    "updates": ("Updates", "Update notifications, node updates, the desktop updater.", "Changes to updates."),
    "migrations": ("Data migrations", "App data migrations and client data migrations, their order and upgrade paths.", "Any change to stored data or a migration."),
    "server-lifecycle": ("Server start, stop and core", "Server startup, shutdown, configuration, logging, compositions, API core, utilities.", "Changes to server start-up, shutdown or shared server plumbing."),
    # --- Shells ---
    "phone": ("Phone app", "The phone shell and its cases: every phone screen, sheet and flow.", "Changes visible on the phone."),
    "desktop-shell": ("Desktop app shell", "The Electron shell: launch profiles, embedded browser, local files, server process.", "Changes to the desktop app outside applications and updates."),
    "web-shell": ("Web shell, layout and localization", "Layout, navigation, panels, common components, localization, display size.", "Changes to the window's frame, navigation or texts."),
    # --- Libraries and packages ---
    "message-gateway": ("Message gateway", "The message gateway package.", "Changes to the message gateway."),
    "ts-llm": ("autobyteus-ts: LLM", "LLM clients and provider adapters in autobyteus-ts.", "Changes to autobyteus-ts LLM code."),
    "ts-tools": ("autobyteus-ts: tools", "Tool definitions, schemas, parsing and execution in autobyteus-ts.", "Changes to autobyteus-ts tools."),
    "ts-agent": ("autobyteus-ts: agent core", "The agent loop, events and handlers in autobyteus-ts.", "Changes to the autobyteus-ts agent core."),
    "ts-memory": ("autobyteus-ts: memory", "Memory and working context in autobyteus-ts.", "Changes to autobyteus-ts memory."),
    "ts-other": ("autobyteus-ts: other", "Multimedia, prompts, secrets, skills, utilities and the public surface of autobyteus-ts.", "Changes to those parts of autobyteus-ts."),
    "stream-contracts": ("Stream contract packages", "The collaboration, team-stream and presentation contract packages.", "Changes to a contract package."),
    "build-release": ("Build, packaging and release", "Desktop packaging, server package contents, release checks, module cycles, development scripts.", "Changes to builds, packaging or release scripts."),
    "others": ("Others (always run)", "Checks that read the whole code base: architecture rules, boundary guards, test helpers.", "Every ticket."),
}

# Ordered (regex on the lower-cased path, group). First match wins.
RULES = [
    # runtime adapters
    (r"agent-execution/backends/autobyteus/", "autobyteus-runtime"), (r"agent-execution/backends/acp/", "acp-runtime"),
    # single files the keywords below would miss
    (r"/sandboxes/|sandbox", "computers"), (r"real-e2e-compaction", "compaction"), (r"^autobyteus-web/localization/", "web-shell"),
    (r"lost-session", "agent-runs"), (r"usedesktopconnection", "computers"), (r"api\.noderouting", "remote-collaboration"),
    (r"highlightservice|mermaidservice|earlier-page-notice", "conversation-view"), (r"runsectionmode|run-expand-motion", "run-history"),
    (r"renderer-contention", "streaming"), (r"task-closure-tree", "collaboration"),
    (r"useonceperframe|randomid|notificationtime", "web-shell"),
    # others: whole-code-base checks and test helpers
    (r"autobyteus-server-ts/tests/architecture/", "others"),
    (r"boundary-guard|fixed-px-audit|/tests/unit/(e2e-helpers|test-setup)/|^test-support/|module-cycles", "others"),
    # migrations everywhere
    (r"migration", "migrations"),
    # build and release
    (r"^scripts/|^autobyteus-web/linux-install/|docker/starter|tests/release/|server-package-contents|electron-package-boundary|product-license|^autobyteus-web/scripts/|tests/unit/distribution/|tests/unit/scripts/", "build-release"),
    # packages
    (r"^autobyteus-message-gateway/", "message-gateway"),
    (r"^autobyteus-(collaboration-stream|team-stream|agent-presentation)-contracts/", "stream-contracts"),
    (r"^autobyteus-application-|^applications/", "app-sdks"),
    (r"^autobyteus-ts/tests/(unit|integration)/llm/", "ts-llm"),
    (r"^autobyteus-ts/tests/(unit|integration)/tools/", "ts-tools"),
    (r"^autobyteus-ts/tests/(unit|integration)/(agent|events)/", "ts-agent"),
    (r"^autobyteus-ts/tests/(unit|integration)/memory/", "ts-memory"),
    (r"^autobyteus-ts/", "ts-other"),
    # phone (web)
    (r"^autobyteus-web/.*(mobile|phone-?|/phoneaccess)", "phone"),
    # runtime keywords (server and web)
    (r"runtime-switch|switch-back|model-handover|handover", "runtime-switch"),
    (r"(^|[/-])agy[-/]|antigravity", "antigravity-runtime"),
    (r"claude", "claude-runtime"),
    (r"codex", "codex-runtime"),
    (r"grok", "grok-runtime"),
    (r"deepseek", "deepseek-runtime"),
    (r"compaction", "compaction"),
    (r"background-?task", "background-tasks"),
    (r"token-?(usage|meter|statistic)|tokenusage", "token-usage"),
    (r"work-?journal|memoryjournal", "work-journal"),
    (r"memory-sync", "memory-sync"),
    (r"semantic-memory|memory-search|memorysearch|search-memory|/agent-memory/|/memory/|memory(explorer|inspector|view)|memory-view|memory-explorer|agent-episodic", "memory"),
    (r"skill", "skills"),
    (r"mcp|tool-list|toollist|tool-management|toolmanagement", "mcp-and-tool-lists"),
    (r"/(unit|integration|e2e)/runtime-(management|execution)/|available-agent-runtimes|agent-runtimes|runtime-capabilit|runtimecapabilit|runtime-availability|not-signed-in|sign-in|launch-preferences|unoffered-model|stored-model-not-offered", "runtime-management"),
    (r"autobyteus-(anthropic|native|claude|compaction|team-runtime|background)|/native-|native-long-turn|output-limit|prompt-cach", "autobyteus-runtime"),
    # applications
    (r"application-(packages|bundles|listing)|applicationlisting|applicationpackages|application-listing|isolated-app", "app-catalog"),
    (r"application-(configuration|launch|setup)|applicationconfiguration|applicationlaunch|setup-without-default-runtime|link-settings", "app-config"),
    (r"application-(engine|platform|backend|orchestration|storage|agent|communication|context|worker)|standalone-application-host|application-run-status|application-owned|app-owned|brief-studio|brief-artifact|socratic|application-import", "app-runtime"),
    (r"application|runningapplication|running-application", "app-pages"),
    # computers
    (r"computer|desktop-stream|desktopstream|node-desktop|nodedesktop|vnc|docker|nfs|shared-folder|sharedfolder|native-video", "computers"),
    # collaboration, teams, orgs
    (r"agent-org|agentorg|/orgs?/|org-container|org-composer|org-role|orgcontext", "orgs"),
    (r"collaborat|delegat|task-agent|taskagent|taskworker|task-worker|inter-agent|team-communication|teamcommunication|peer-run|peerrun|participant|mixed-task|message-sender|cross-scope|agent-initiated|stopped-delegator|tasklocator|task-locator", "collaboration"),
    (r"agent-team|agentteam|/teams?/|team-|teamrun|teamlaunch|teamexecution|team(?=[a-z]*\.)", "teams"),
    (r"agent-package|agentpackage", "agent-packages"),
    (r"agent-definition|agentdefinition|definition|avatar|built-in-agent|agent-customization|internal-agents", "agent-definitions"),
    # projects
    (r"project", "projects"),
    # files
    (r"context-?file|contextfile|context-attachment|contextattachment", "context-files"),
    (r"file-explorer|fileexplorer|folder-picker", "file-explorer"),
    (r"user-file|run-file-change|runfilechange|published-artifact|reference-files|media|file-preview|filepreview|pdf|picture|owner-scoped-file|authorizedobjecturl|diagram-zoom|file-viewer", "user-files"),
    (r"terminal|(^|[/-])pty", "terminal"),
    # node and network
    (r"node-access|nodeaccess|route-permission|credential|secret|server-addressing|owner-?refusal|access-code|accesscode", "node-access"),
    (r"remote-access|remoteaccess|phone-pass|qr", "remote-access"),
    (r"remote-collaboration|remotecollaboration|private-network|privatenetwork|own-?vpn|peer|remote-(nodes|run)|nodes-|nodelist|nodestore|noderow|nodechange|node-vocabulary|nodeendpoint|nodeidentity|nodeconnection|windownodecontext|ownnodewindow|node-files|node-update", "remote-collaboration"),
    (r"run-settings|runsettings|launch-config|run-config|runconfig|existingrun|existing-run|thinking|historicalmodel|launch-defaults|launchdefaults|lockedmodel|runlaunch|auto-approval", "run-settings"),
    (r"extension|/integrations/|integrations?[-.]?(page|store|card|catalog|probe)|integrationspage|github|voice", "extensions"),
    (r"llm|model-routing|modelrouting|embedding|provider|model-list|modelselection|model-selection", "llm-providers"),
    (r"update|updater", "updates"),
    (r"settings|personal|person-?profile|profile|server-setting|serverstore|serverconfig|/config/", "settings"),
    # runs
    (r"run-history|runhistory|run-list|runlist|run-tree|runtree|workspacehistory|workspace-history|history-entries|large-runs|archive|run-row|runrow|remote-run-title", "run-history"),
    (r"restart-resume|restart|resume|retained", "restart-resume"),
    (r"agent-?streaming|stream|follower|hydration|live-?refresh|live-?changes|chat-draft-rows-live|reconnect|sequence|in-order", "streaming"),
    (r"composer|chatdraft|chat-draft|agent-?input|agentinput|send-delivery|mention|stop-generation|draft", "composer"),
    (r"conversation|/chat/|markdown|response-block|tool-?card|tooldisplay|toolutils|toolresult|tool-result|activity|interrupt-result|notice-row|system-instruction|heading|code-wrap|message", "conversation-view"),
    (r"agent-tools|agenttools|/tools/|tool-call|long-command|tool-search", "agent-tools"),
    (r"workspace", "workspaces"),
    (r"agent-execution|agent-run|agentrun|/run-events/|runstatus|run-status|standalone|interrupt|turn-failure|turnfail|error|stop|send|run-open|runopen|runsubmission|runcontinuation|eventmonitor|event-monitor|platform-notice|agentselection|agentcontext|activecontext", "agent-runs"),
    # desktop shell
    (r"^autobyteus-web/electron/|electron|browser|launch-profile|isolated-launch|dev-proxy", "desktop-shell"),
    # server core
    (r"^autobyteus-server-ts/tests/(unit|integration|e2e)/(startup|shutdown|config|logging|compositions|utils|services|api|setup|app|persistence|server-runtime)|^autobyteus-server-ts/tests/unit/app\.|graphql|websocket|server-runtime", "server-lifecycle"),
    # web shell
    (r"^autobyteus-web/(layouts|components/(layout|common|app|tabs|ui|notifications|progress|__tests__)|pages|localization|middleware|plugins|display|shared|types|graphql|__tests__|demo|components/server|components/github)|localization|layout|navigation|panel|font|tabs|toast|drawer|resize|ownersfont|display-size", "web-shell"),
]
RULES = [(re.compile(p), g) for p, g in RULES]


# Folder areas that already name one feature. Checked before the keyword rules, except
# for the flat folders (catch-alls such as tests/e2e/runtime or stores/__tests__),
# where the file name decides.
SERVER_AREAS = {
    "agent-collaboration": "collaboration", "agent-communication": "collaboration",
    "collaboration-definition-admission": "collaboration", "agent-customization": "agent-definitions",
    "agent-definition": "agent-definitions", "agent-definitions": "agent-definitions", "built-in-agents": "agent-definitions",
    "agent-episodic-catalog": "memory", "agent-memory": "memory", "memory-search": "memory", "memory": "memory",
    "agent-org-definition": "orgs", "agent-org-execution": "orgs", "agent-org-runs": "orgs",
    "agent-package-definitions": "agent-packages", "agent-packages": "agent-packages",
    "agent-team-definition": "teams", "agent-team-definitions": "teams", "agent-team-execution": "teams", "agent-team-runs": "teams",
    "agent-tools": "agent-tools", "tools": "agent-tools", "agent-work-journal": "work-journal",
    "app-data-migrations": "migrations",
    "application-agent-communication": "app-runtime", "application-agent-streaming": "app-runtime", "application-agent-tools": "app-runtime",
    "application-backend": "app-runtime", "application-backend-api-gateway": "app-runtime", "application-engine": "app-runtime",
    "application-orchestration": "app-runtime", "application-platform": "app-runtime", "application-storage": "app-runtime",
    "standalone-application-host": "app-runtime", "application-bundles": "app-catalog", "application-packages": "app-catalog",
    "application-computers": "computers", "application-configuration": "app-config", "applications": "app-pages",
    "available-agent-runtimes": "runtime-management", "runtime-management": "runtime-management", "launch-preferences": "runtime-management",
    "runtime-handover-notices": "runtime-switch", "background-task-notices": "background-tasks",
    "computers": "computers", "desktop-streams": "computers", "node-desktop": "computers",
    "context-files": "context-files", "credential-proxy": "node-access", "secret-management": "node-access",
    "node-access": "node-access", "server-addressing": "node-access",
    "embeddings": "llm-providers", "llm-management": "llm-providers", "model-routing": "llm-providers",
    "extensions": "extensions", "integrations": "extensions", "file-explorer": "file-explorer",
    "mcp": "mcp-and-tool-lists", "mcp-gateway": "mcp-and-tool-lists", "mcp-server-management": "mcp-and-tool-lists",
    "tool-list-updates": "mcp-and-tool-lists", "tool-management": "mcp-and-tool-lists",
    "memory-sync": "memory-sync", "node-files": "remote-collaboration", "node-update": "updates",
    "person-profile": "settings", "personal-settings": "settings", "server-settings": "settings", "config": "server-lifecycle",
    "private-network": "remote-collaboration", "remote-collaboration": "remote-collaboration", "remote-access": "remote-access",
    "projects": "projects", "prompts": "agent-definitions", "restart-resume": "restart-resume",
    "run-events": "agent-runs", "agent-run": "agent-runs", "agent": "agent-runs", "standalone-agent-run-root": "agent-runs",
    "run-history": "run-history", "skills": "skills", "skill-update-notices": "skills", "terminal": "terminal",
    "token-usage": "token-usage", "update-notifications": "updates", "workspaces": "workspaces",
    "startup": "server-lifecycle", "shutdown": "server-lifecycle", "logging": "server-lifecycle", "compositions": "server-lifecycle",
    "utils": "server-lifecycle", "setup": "server-lifecycle", "persistence": "server-lifecycle", "media": "user-files",
    "run-file-changes": "user-files",
}
WEB_AREAS = {
    "agentinput": "composer", "voiceinput": "composer", "agentorgs": "orgs", "agentteams": "teams", "agents": "agent-definitions",
    "definitions": "agent-definitions", "applications": "app-pages", "application": "app-pages", "chat": "conversation-view",
    "conversation": "conversation-view", "collaboration": "collaboration", "agentcollaboration": "collaboration",
    "collaborators": "collaboration", "collaborationmessages": "collaboration", "nodecollaboration": "remote-collaboration",
    "fileexplorer": "file-explorer", "fileexplorerstreaming": "file-explorer", "integrations": "extensions", "extensions": "extensions",
    "launch-config": "run-settings", "run-settings": "run-settings", "runsettings": "run-settings", "runconfigediting": "run-settings",
    "memory": "memory", "projects": "projects", "runlist": "run-history", "runhistory": "run-history", "runtree": "run-history",
    "skills": "skills", "tools": "conversation-view", "workspace": "workspaces", "settings": "settings",
    "agentstreaming": "streaming", "livestreamlifecycle": "streaming", "runhydration": "streaming",
    "runcontinuation": "agent-runs", "runinterrupt": "agent-runs", "runopen": "agent-runs", "runstatus": "agent-runs",
    "runsubmission": "composer", "eventmonitor": "agent-runs", "rootexecution": "agent-runs", "teamexecution": "teams",
    "agentorgdefinition": "orgs", "agentorgexecution": "orgs", "agentpackages": "agent-packages", "peerruns": "collaboration",
    "runningapplications": "app-pages", "updatenotifications": "updates", "contextfiles": "context-files",
    "phoneaccess": "phone", "remoteaccess": "remote-access", "mcp": "mcp-and-tool-lists", "catalog": "llm-providers",
    "highlighting": "conversation-view", "text": "conversation-view", "pdf": "user-files", "download": "user-files",
    "eventmonitorfilepaths": "user-files", "layout": "web-shell", "popover": "web-shell", "notifications": "web-shell",
    "progress": "conversation-view", "tabs": "web-shell", "common": "web-shell", "app": "web-shell", "server": "settings",
    "github": "extensions", "qr": "remote-access", "activity": "conversation-view", "capabilities": "runtime-management",
    "browser": "desktop-shell", "launch-profile": "desktop-shell", "links": "app-pages", "local-file-protocol": "desktop-shell",
    "nodeaccess": "node-access", "nodeautoupdate": "updates", "updater": "updates", "privatenetwork": "remote-collaboration",
    "shell": "desktop-shell",
}
WEB_SUBAREAS = {
    "workspace/history": "run-history", "workspace/collaboration": "collaboration", "workspace/config": "run-settings",
    "workspace/org": "orgs", "workspace/remote": "remote-collaboration", "workspace/team": "teams", "workspace/usage": "token-usage",
    "settings/agent-runtimes": "runtime-management", "settings/embedding": "llm-providers", "settings/extensions": "extensions",
    "settings/model-routing": "llm-providers", "settings/nodes": "remote-collaboration", "settings/phone": "remote-access",
    "settings/profile": "settings", "settings/providerapikey": "llm-providers", "settings/sharedfolders": "computers",
    "settings/token-usage": "token-usage",
}
FLAT = re.compile(r"^autobyteus-web/components/(workspace/(agent|tools|__tests__)|settings/__tests__)/|^autobyteus-server-ts/tests/(e2e/runtime|unit/api|unit/services|integration/api|integration/services|unit/agent-execution|integration/agent-execution|integration/runtime-execution)/|^autobyteus-web/((stores|composables|utils|services|components|pages|electron)/)?__tests__/|^autobyteus-web/tests/|^autobyteus-web/electron/server/")


# Tests whose folder is wrong today: placed by what they prove. Each one is a move in the move list.
OVERRIDES = [
    (r"secret-management/real-e2e-compaction-quality", "compaction"), (r"live-e2e-harness|prompt-engineering-removal", "others"), (r"chat-entry-live", "composer"),
]
OVERRIDES = [(re.compile(p), g) for p, g in OVERRIDES]
# Corrections from the librarian review (reviewed-overrides.tsv), by exact path.
import os as _os
_REVIEWED = {}
_rv = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "reviewed-overrides.tsv")
if _os.path.exists(_rv):
    for _l in open(_rv).read().splitlines()[1:]:
        _p, _f, _t = _l.split("\t")[:3]
        _REVIEWED[_p.lower()] = _t


def assign(path: str) -> str:
    p = path.lower()
    if p in _REVIEWED:
        return _REVIEWED[p]
    for rx, g in OVERRIDES:
        if rx.search(p):
            return g
    m = re.match(r"autobyteus-server-ts/tests/(?:unit|integration|e2e)/([^/]+)/", p)
    if m and not FLAT.search(p) and m.group(1) in SERVER_AREAS and not re.search(r"migration|architecture", p):
        return SERVER_AREAS[m.group(1)]
    m = re.match(r"autobyteus-web/components/((?:workspace|settings)/[^/]+)/", p)
    if m and "mobile" not in p:
        if m.group(1) in WEB_SUBAREAS:
            return WEB_SUBAREAS[m.group(1)]
    m = re.match(r"autobyteus-web/(?:components|services|composables|utils|stores|electron)/([^/]+)/", p)
    if m and not FLAT.search(p) and m.group(1) in WEB_AREAS and "mobile" not in p and "migration" not in p:
        return WEB_AREAS[m.group(1)]
    for rx, g in RULES:
        if rx.search(p):
            return g
    return "UNASSIGNED"


# Where each group's production code lives, for the catalog text (draft 2).
CODE_EXTRA = {
    "autobyteus-runtime": ["autobyteus-server-ts/src/agent-execution/backends/autobyteus", "autobyteus-ts (as the native runtime uses it)"],
    "codex-runtime": ["autobyteus-server-ts/src/agent-execution/backends/codex"],
    "claude-runtime": ["autobyteus-server-ts/src/agent-execution/backends/claude"],
    "antigravity-runtime": ["autobyteus-server-ts/src/agent-execution/backends/antigravity"],
    "acp-runtime": ["autobyteus-server-ts/src/agent-execution/backends/acp"],
    "grok-runtime": ["autobyteus-server-ts/src/agent-execution/backends/grok"],
    "deepseek-runtime": ["autobyteus-server-ts/src/agent-execution/backends/deepseek-harness"],
    "agent-runs": ["autobyteus-server-ts/src/agent-execution (outside backends/<runtime>)", "autobyteus-server-ts/src/agent-execution/backends/shared", "autobyteus-web/services/{runOpen,runStatus,runInterrupt,runContinuation,eventMonitor,rootExecution}"],
    "streaming": ["autobyteus-server-ts/src/services/agent-streaming", "autobyteus-web/services/{agentStreaming,liveStreamLifecycle,runHydration}"],
    "user-files": ["autobyteus-server-ts/src/services/{published-artifacts,run-file-changes,reference-files}", "autobyteus-server-ts/src/multimedia-management", "autobyteus-server-ts/src/api/rest (user files)"],
    "file-explorer": ["autobyteus-server-ts/src/services/file-explorer-streaming"],
    "terminal": ["autobyteus-server-ts/src/services/terminal"],
    "settings": ["autobyteus-server-ts/src/services/server-settings*"],
    "collaboration": ["autobyteus-server-ts/src/services/team-communication"],
    "server-lifecycle": ["autobyteus-server-ts/src/{app.ts,server-runtime.ts,index.ts}", "autobyteus-server-ts/src/api (GraphQL and REST plumbing; feature resolvers belong to their feature)"],
    "build-release": ["autobyteus-server-ts/src/distribution", "scripts/", "autobyteus-web/scripts", "release workflows"],
    "phone": ["autobyteus-web/components/mobile", "autobyteus-web/composables/mobile", "autobyteus-web mobile shell"],
    "desktop-shell": ["autobyteus-web/electron (outside updater and application windows)"],
    "message-gateway": ["autobyteus-message-gateway"],
    "ts-llm": ["autobyteus-ts/src/llm"], "ts-tools": ["autobyteus-ts/src/tools"], "ts-agent": ["autobyteus-ts/src/{agent,events}"],
    "ts-memory": ["autobyteus-ts/src/memory"], "ts-other": ["autobyteus-ts/src/{multimedia,prompt,secrets,skills,utils}"],
    "stream-contracts": ["autobyteus-collaboration-stream-contracts", "autobyteus-team-stream-contracts", "autobyteus-agent-presentation-contracts"],
    "app-sdks": ["autobyteus-application-*", "applications/"],
    "migrations": ["autobyteus-server-ts/src/app-data-migrations", "autobyteus-web/client-data-migrations"],
    "web-shell": ["autobyteus-web/{layouts,pages,localization,components/layout,components/common}"],
    "others": ["autobyteus-server-ts/tests/architecture", "boundary guards", "test helpers"],
}


def code_areas(group):
    out = [f"autobyteus-server-ts/src/{a}" for a, g in SERVER_AREAS.items() if g == group and a not in ("agent", "agent-run", "tools", "memory", "applications", "mcp", "prompts", "setup", "agent-definitions", "agent-team-definitions", "agent-team-runs", "agent-org-runs", "tool-management")]
    web = sorted({a for a, g in WEB_AREAS.items() if g == group})
    if web:
        out.append("autobyteus-web/{components,services,composables,utils,stores}/ named " + ", ".join(web))
    return out + CODE_EXTRA.get(group, [])


# Changes that reach beyond their own feature. Shown at the top of the catalog.
CROSS_CUTTING = """## Changes that reach other features

Most changes need only their own feature's groups. These kinds of change also reach the
groups listed, because tests there build, assert or read the changed thing:

1. **A required input of a server owner** (a manager, supervisor, root run, host or delivery
   class, its factory or its options) is added, removed or now enforced: every group whose
   tests construct that owner. Typically `agent-runs`, `teams`, `orgs`, `collaboration`,
   `app-runtime` (standalone application hosts, application orchestration), `run-history`.
2. **The tools a run gets** (exposure rules, default or platform-given tools, collaboration
   tools): every runtime group (`*-runtime`), `agent-tools`, `mcp-and-tool-lists`, `collaboration`,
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
8. **A runtime's system prompt**: every runtime group (`*-runtime`) and `agent-runs`.
9. **Startup order, migrations run at start, or the server composition**: `server-lifecycle`,
   `migrations`, `projects`, `remote-collaboration` (startup e2e), `app-runtime`.
10. **Runtime availability, registration or readiness**: `runtime-management`, every runtime
    group (`*-runtime`), `app-config` (launch readiness).
"""
