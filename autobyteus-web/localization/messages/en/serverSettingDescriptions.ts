import type { TranslationCatalog } from '../../runtime/types';

/**
 * Settings → Server Settings: each predefined server setting's description, by its key (autobyteus-654 K2). The English
 * text is the server's own (`ServerSettingsService`); a spec holds the two equal. A setting without a key here shows the
 * server's text.
 */
const serverSettingDescriptionMessages = {
  "settings.server.description.AUTOBYTEUS_SERVER_HOST": "Public URL of this server. Managed at startup by the launch environment and not editable here.",
  "settings.server.description.OLLAMA_HOSTS": "Comma-separated host URLs for Ollama servers (e.g., http://localhost:11434)",
  "settings.server.description.LMSTUDIO_HOSTS": "Comma-separated host URLs for LM Studio servers (e.g., http://localhost:1234)",
  "settings.server.description.MEDIA_OPERATION_TIMEOUT_MS": "Capability-owned timeout in milliseconds for synchronous image generation (10,000-3,600,000; default 300,000).",
  "settings.server.description.AUTOBYTEUS_COMPACTION_TRIGGER_RATIO": "Decimal compaction trigger ratio used for post-response budget checks (default 0.8)",
  "settings.server.description.AUTOBYTEUS_FEATURED_CATALOG_ITEMS": "Versioned JSON list of featured catalog agents and agent teams shown on the Agents and Agent Teams pages.",
  "settings.server.description.AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE": "Optional effective context ceiling override in tokens for compaction budgeting",
  "settings.server.description.AUTOBYTEUS_COMPACTION_DEBUG_LOGS": "Enable detailed compaction and token-budget diagnostic logs",
  "settings.server.description.ENABLE_UPDATE_CHECKS": "Controls whether this node checks its imported GitHub agent packages and skill sources (and, on the desktop's own node, its agent runtimes) for updates in the background, and applies automatic updates. Defaults to enabled.",
  "settings.server.description.UPDATE_CHECK_INTERVAL_AGENT_PACKAGES_MINUTES": "How often this node checks agent package updates, in minutes (15 to 1440). Set in Server Settings → Basics → Update checks.",
  "settings.server.description.UPDATE_CHECK_INTERVAL_SKILL_SOURCES_MINUTES": "How often this node checks skill source updates, in minutes (15 to 1440). Set in Server Settings → Basics → Update checks.",
  "settings.server.description.UPDATE_CHECK_INTERVAL_AGENT_RUNTIMES_MINUTES": "How often this node checks agent runtime updates, in minutes (15 to 1440). Set in Server Settings → Basics → Update checks.",
  "settings.server.description.AUTO_UPDATE_AGENT_PACKAGES": "Whether this node applies agent package updates automatically (true/false). Defaults to false. Set in Server Settings → Basics → Update checks.",
  "settings.server.description.AUTO_UPDATE_SKILL_SOURCES": "Whether this node applies skill source updates automatically (true/false). Defaults to false. Set in Server Settings → Basics → Update checks.",
  "settings.server.description.AUTO_UPDATE_AGENT_RUNTIMES": "Whether this node applies agent runtime updates automatically (true/false). Defaults to false. Set in Server Settings → Basics → Update checks.",
  "settings.server.description.CODEX_APP_SERVER_SANDBOX": "Codex app server filesystem sandbox mode for future sessions. Allowed values: read-only, workspace-write, danger-full-access. danger-full-access disables filesystem sandboxing.",
  "settings.server.description.CLAUDE_AGENT_SDK_ONE_HOUR_PROMPT_CACHE": "Claude runtime: request Claude Code's one-hour prompt cache for agent sessions started afterwards (true/false, default true). A promptCacheTtl in the user's Claude Code settings, CLAUDE_CODE_PROMPT_CACHE_TTL or FORCE_PROMPT_CACHING_5M take precedence.",
  "settings.server.description.AUTOBYTEUS_STREAMING_CONTENT_FLUSH_INTERVAL_MS": "Milliseconds between live response content updates. Smaller values update more frequently; larger values reduce UI and transport work. Recommended default: 500.",
  "settings.server.description.AUTOBYTEUS_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS": "Milliseconds a delegated agent or team may stay quiet before it is shut down. A message to its run ID restores it with its conversation. Default: 600000 (10 minutes); allowed range 60000 to 86400000.",
  "settings.server.description.AUTOBYTEUS_RECEIVED_FILE_MAX_MB": "Largest file this node accepts from another node with a message or delegation, in MiB. Applies to the next file. Default: 2048 (2 GiB); allowed range 1 to 4096.",
  "settings.server.description.AUTOBYTEUS_MODEL_ROUTING_ENABLED": "Model Routing: the node's Model Router proposes a runtime, model and settings for delegated agents that have no usable default, and for a run whose runtime reached its usage limit (true/false). Default: off until you turn it on; on where a router model was already chosen. Set on Settings → Model Routing.",
  "settings.server.description.AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE": "Model Routing auto-approve: a run whose runtime reached its usage limit switches to the Model Router's proposal by itself instead of waiting for your tap (true/false; an application's run always waits). Default: off. Set on Settings → Model Routing.",
  "settings.server.description.AUTOBYTEUS_MODEL_ROUTER_RUNTIME": "The Model Router agent's runtime (for example codex_app_server). Set on Settings → Model Routing.",
  "settings.server.description.AUTOBYTEUS_MODEL_ROUTER_MODEL": "The Model Router agent's model on its runtime. Set on Settings → Model Routing.",
  "settings.server.description.AUTOBYTEUS_MODEL_ROUTER_LLM_CONFIG": "The Model Router agent's model settings (a JSON object, e.g. its thinking level); empty means none. Set on Settings → Model Routing.",
  "settings.server.description.AUTOBYTEUS_SHOW_APPLICATION_RUNS": "Show application runs (the runs and folders of installed applications, labelled with their app) in the run list and Workspaces (true/false). Default: false. Takes effect on the next list. Set in Server Settings → Basics.",
  "settings.server.description.AUTOBYTEUS_SHOW_INTERNAL_AGENTS": "Show internal agents (the system's own helpers, such as the Model Router) in the Agents list, agent pickers, run history, the Memory page and to other agents (true/false). Default: false. Takes effect on the next list. Set in Server Settings → Basics.",
  "settings.server.description.AUTOBYTEUS_EMBEDDING_MODEL": "Embedding model for meaning search of Project Tasks. Blank uses the default (granite-embedding-small-english-r2). The model is downloaded on first use and the search index is rebuilt in the background after a change. Allowed values: granite-embedding-small-english-r2: IBM Granite Embedding Small English R2. Default. English; reads up to 1,024 tokens of a Task and keeps its relevance on large Projects. About 55 MB to download; about 0.5 s per Task to index on a fast laptop CPU. mdbr-leaf-ir: MongoDB LEAF-IR. English; for small Projects. About 24 MB to download and the fastest to index (about 0.1 s per Task on a fast laptop CPU), but its relevance degrades on large Projects (hundreds of Tasks): unrelated searches start to show matches. embeddinggemma-2: Google EmbeddingGemma 2. Multilingual (100+ languages). Heavy: about 346 MB to download, about 4 s per Task to index and up to 1.5 GB of memory while indexing.",
  "settings.server.description.AUTOBYTEUS_MEMORY_SEARCH_DEFAULT_LIMIT": "How many runs memory search (search_memory and the Memory page) returns when a search gives no limit. Blank uses 10; allowed 1 to 20.",
  "settings.server.description.DEFAULT_IMAGE_EDIT_MODEL": "Default image editing model identifier used by future media tool calls.",
  "settings.server.description.DEFAULT_IMAGE_GENERATION_MODEL": "Default image generation model identifier used by future media tool calls.",
  "settings.server.description.DEFAULT_SPEECH_GENERATION_MODEL": "Default speech generation model identifier used by future text-to-speech media tool calls.",
  "settings.server.description.DEFAULT_VIDEO_GENERATION_MODEL": "Default video generation model identifier used by future media tool calls.",
  "settings.server.description.AUTOBYTEUS_PROVIDER_RELAY_PEER": "The node ID of a paired node that relays this node's model calls and attaches the credentials; empty: not relayed. Restart to apply.",
  "settings.server.description.AUTOBYTEUS_PROVIDER_RELAYS": "On a relayed node: the relays the relay node has API keys for (comma-separated: anthropic, openai, xai, deepseek, gemini, kimi, glm, qwen, mistral, minimax). Restart to apply.",
  "settings.server.description.AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES": "On a relayed node: the runtimes that run on the relay node's login token (claude_agent_sdk, codex_app_server, grok_build). Restart to apply.",
  "settings.server.description.AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS": "On a relay node: true lets relayed calls use this node's login tokens (Claude, Codex, Grok) instead of API keys. Off by default.",
  "settings.server.description.AUTOBYTEUS_COMPUTER_NODE_IMAGE": "The server image a computer with AutoByteus starts from; default: this node's own release (autobyteus/autobyteus-server:<version>).",
  // autobyteus-661: the two visibility switches of Manage Nodes → This node.
  "settings.server.description.PRIVATE_NETWORK_VISIBLE": "Visible on my private network: other AutoByteus nodes there may find this node's name and ask to pair. Defaults to off.",
  "settings.server.description.LOCAL_NETWORK_VISIBLE": "Visible on my local network: this node announces its name and address on its local network. Needs local-network connections allowed. Defaults to off.",
  "settings.server.description.AUTOBYTEUS_CLAUDE_AUTH": "What Claude Agent SDK uses on this node: sign-in (its own sign-in, the default) or api-key (the key in use in the Key Vault). Applies to the next run.",
  "settings.server.description.AUTOBYTEUS_CODEX_AUTH": "What Codex uses on this node: sign-in (its own sign-in, the default) or api-key (the key in use in the Key Vault). Applies to the next run.",
  "settings.server.description.AUTOBYTEUS_GROK_AUTH": "What Grok Build uses on this node: sign-in (its own sign-in, the default) or api-key (the key in use in the Key Vault). Applies to the next run.",
  "settings.server.description.AUTOBYTEUS_ANTIGRAVITY_AUTH": "What Antigravity uses on this node: sign-in (its own sign-in, the default) or api-key (the key in use in the Key Vault). Applies to the next run.",
  "settings.server.description.AUTOBYTEUS_VAULT_TEST_KEYS": "true shows the keys of AutoByteus's own live tests (GitHub, Tavily) in the Key Vault. They are also shown when one of them has a key.",
} satisfies TranslationCatalog;

export default serverSettingDescriptionMessages;
