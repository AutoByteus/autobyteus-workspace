import {
  normalizeLoginTokenRuntimesForPersistence,
  normalizeLoginTokensForPersistence,
  PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES_SETTING,
  PROVIDER_RELAY_LOGIN_TOKENS_SETTING,
  PROVIDER_RELAY_PEER_SETTING,
  PROVIDER_RELAYS_SETTING,
} from "../credential-proxy/provider-relays/provider-relay-settings.js";
import { normalizeRuntimeAuthForPersistence, RUNTIME_AUTH_SETTING_DESCRIPTIONS } from "../credential-proxy/provider-relays/runtime-auth-setting.js";
import { VAULT_TEST_KEYS_SETTING } from "../secret-management/catalog/vault-test-keys-setting.js";
import { ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY, isSensitiveSettingName } from "./server-setting-secret-names.js";
import { COMPUTER_NODE_IMAGE_SETTING } from "../computers/computer-settings.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { LOCAL_NETWORK_VISIBLE_SETTING, PRIVATE_NETWORK_VISIBLE_SETTING } from "../private-network/node-visibility.js";
import {
  AUTO_UPDATE_SETTING_KEYS,
  UPDATE_CHECK_INTERVAL_SETTING_KEYS,
  UPDATE_CHECKS_SETTING_KEY,
} from "../update-notifications/domain/settings.js";
import {
  CODEX_APP_SERVER_SANDBOX_SETTING_KEY,
  CODEX_SANDBOX_MODES,
} from "../runtime-management/codex/codex-sandbox-mode-setting.js";
import {
  CLAUDE_ONE_HOUR_PROMPT_CACHE_SETTING_KEY,
  CLAUDE_ONE_HOUR_PROMPT_CACHE_SETTING_VALUES,
} from "../runtime-management/claude/claude-prompt-cache-setting.js";
import {
  DEFAULT_IMAGE_EDIT_MODEL_SETTING_KEY,
  DEFAULT_IMAGE_GENERATION_MODEL_SETTING_KEY,
  DEFAULT_SPEECH_GENERATION_MODEL_SETTING_KEY,
  DEFAULT_VIDEO_GENERATION_MODEL_SETTING_KEY,
  MEDIA_DEFAULT_MODEL_SETTING_KEYS,
} from "../config/media-default-model-settings.js";
import {
  FEATURED_CATALOG_ITEMS_SETTING_KEY,
  normalizeFeaturedCatalogItemsSettingForPersistence,
} from "../config/featured-catalog-items-setting.js";
import { reloadMediaToolSchemas } from "../agent-tools/media/register-media-tools.js";
import {
  normalizeStreamingContentFlushIntervalForPersistence,
  resolveStreamingContentFlushIntervalMs,
  STREAMING_CONTENT_FLUSH_INTERVAL_SETTING_KEY,
} from "../config/streaming-content-flush-interval-setting.js";
import {
  normalizeTaskExecutionIdleShutdownGraceForPersistence,
  TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY,
} from "../config/task-execution-idle-shutdown-setting.js";
import {
  normalizeReceivedFileMaxMbForPersistence,
  RECEIVED_FILE_MAX_MB_SETTING_KEY,
} from "../config/received-file-size-limit-setting.js";
import {
  normalizeShowInternalAgentsForPersistence,
  SHOW_INTERNAL_AGENTS_SETTING_KEY,
} from "../config/show-internal-agents-setting.js";
import {
  normalizeShowApplicationRunsForPersistence,
  SHOW_APPLICATION_RUNS_SETTING_KEY,
} from "../config/show-application-runs-setting.js";
import {
  MODEL_ROUTER_LLM_CONFIG_SETTING_KEY,
  MODEL_ROUTER_MODEL_SETTING_KEY,
  MODEL_ROUTER_RUNTIME_SETTING_KEY,
  MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY,
  MODEL_ROUTING_TIME_LIMIT_KEY,
  normalizeRoutingTimeLimit,
  MODEL_ROUTING_ENABLED_SETTING_KEY,
  normalizeModelRouterLlmConfigForPersistence,
  normalizeModelRouterModelForPersistence,
  normalizeModelRouterRuntimeForPersistence,
  normalizeModelRoutingAutoApproveForPersistence,
  normalizeModelRoutingEnabledForPersistence,
} from "../model-routing/model-routing-settings.js";
import { getModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import {
  EMBEDDING_MODEL_SETTING_DESCRIPTION,
  EMBEDDING_MODEL_SETTING_KEY,
  normalizeEmbeddingModelSettingForPersistence,
} from "../embeddings/catalog/embedding-model-setting.js";
import {
  MEMORY_SEARCH_DEFAULT_LIMIT_SETTING_DESCRIPTION,
  MEMORY_SEARCH_DEFAULT_LIMIT_SETTING_KEY,
  normalizeMemorySearchDefaultLimitForPersistence,
} from "../memory-search/settings/memory-search-settings.js";

export {
  DEFAULT_IMAGE_EDIT_MODEL_SETTING_KEY,
  DEFAULT_IMAGE_GENERATION_MODEL_SETTING_KEY,
  DEFAULT_SPEECH_GENERATION_MODEL_SETTING_KEY,
  DEFAULT_VIDEO_GENERATION_MODEL_SETTING_KEY,
} from "../config/media-default-model-settings.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  error: (...args: unknown[]) => console.error(...args),
};

export class ServerSettingDescription {
  constructor(
    public readonly key: string,
    public readonly description: string,
    public readonly isEditable: boolean = true,
    public readonly isDeletable: boolean = false,
    public readonly valueValidation: ServerSettingValueValidation | null = null,
  ) {}
}

type ServerSettingValueValidation = {
  readonly allowedValues?: readonly string[];
  readonly normalizeForPersistence?: (value: string) => [true, string] | [false, string];
  readonly trimBeforePersist?: boolean;
};

const CUSTOM_SETTING_DESCRIPTION = "Custom user-defined setting";

export class ServerSettingsService {
  private settingsInfo = new Map<string, ServerSettingDescription>();

  constructor() {
    this.initializeSettings();
  }

  private initializeSettings(): void {
    this.registerPredefinedSetting(
      "AUTOBYTEUS_SERVER_HOST",
      "Public URL of this server. Managed at startup by the launch environment and not editable here.",
      false,
    );

    this.registerPredefinedSetting(
      "OLLAMA_HOSTS",
      "Comma-separated host URLs for Ollama servers (e.g., http://localhost:11434)",
    );

    this.registerPredefinedSetting(
      "LMSTUDIO_HOSTS",
      "Comma-separated host URLs for LM Studio servers (e.g., http://localhost:1234)",
    );

    this.registerPredefinedSetting(
      "MEDIA_OPERATION_TIMEOUT_MS",
      "Capability-owned timeout in milliseconds for synchronous image generation (10,000-3,600,000; default 300,000).",
    );

    this.registerPredefinedSetting(
      "AUTOBYTEUS_COMPACTION_TRIGGER_RATIO",
      "Decimal compaction trigger ratio used for post-response budget checks (default 0.8)",
    );

    this.registerPredefinedSetting(
      FEATURED_CATALOG_ITEMS_SETTING_KEY,
      "Versioned JSON list of featured catalog agents and agent teams shown on the Agents and Agent Teams pages.",
      true,
      {
        normalizeForPersistence: normalizeFeaturedCatalogItemsSettingForPersistence,
      },
    );

    this.registerPredefinedSetting(
      ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY,
      "Optional effective context ceiling override in tokens for compaction budgeting",
    );

    this.registerPredefinedSetting(
      "AUTOBYTEUS_COMPACTION_DEBUG_LOGS",
      "Enable detailed compaction and token-budget diagnostic logs",
    );

    this.registerPredefinedSetting(
      PRIVATE_NETWORK_VISIBLE_SETTING,
      "Visible on my private network: other AutoByteus nodes there may find this node's name and ask to pair. Defaults to off.",
    );

    this.registerPredefinedSetting(
      LOCAL_NETWORK_VISIBLE_SETTING,
      "Visible on my local network: this node announces its name and address on its local network. Needs local-network connections allowed. Defaults to off.",
    );

    this.registerPredefinedSetting(
      UPDATE_CHECKS_SETTING_KEY,
      "Controls whether this node checks its imported GitHub agent packages and skill sources (and, on the desktop's own node, its agent runtimes) for updates in the background, and applies automatic updates. Defaults to enabled.",
    );
    for (const [kind, key] of Object.entries(UPDATE_CHECK_INTERVAL_SETTING_KEYS)) {
      this.registerPredefinedSetting(key, `How often this node checks ${kind.toLowerCase().replace("_", " ")} updates, in minutes (15 to 1440). Set in Server Settings → Basics → Update checks.`);
    }
    for (const [kind, key] of Object.entries(AUTO_UPDATE_SETTING_KEYS)) {
      this.registerPredefinedSetting(key, `Whether this node applies ${kind.toLowerCase().replace("_", " ")} updates automatically (true/false). Defaults to false. Set in Server Settings → Basics → Update checks.`);
    }

    this.registerPredefinedSetting(
      CODEX_APP_SERVER_SANDBOX_SETTING_KEY,
      "Codex app server filesystem sandbox mode for future sessions. Allowed values: read-only, workspace-write, danger-full-access. danger-full-access disables filesystem sandboxing.",
      true,
      {
        allowedValues: CODEX_SANDBOX_MODES,
        trimBeforePersist: true,
      },
    );

    this.registerPredefinedSetting(
      CLAUDE_ONE_HOUR_PROMPT_CACHE_SETTING_KEY,
      "Claude runtime: request Claude Code's one-hour prompt cache for agent sessions started afterwards (true/false, default true). A promptCacheTtl in the user's Claude Code settings, CLAUDE_CODE_PROMPT_CACHE_TTL or FORCE_PROMPT_CACHING_5M take precedence.",
      true,
      {
        allowedValues: CLAUDE_ONE_HOUR_PROMPT_CACHE_SETTING_VALUES,
        trimBeforePersist: true,
      },
    );

    this.registerPredefinedSetting(
      STREAMING_CONTENT_FLUSH_INTERVAL_SETTING_KEY,
      "Milliseconds between live response content updates. Smaller values update more frequently; larger values reduce UI and transport work. Recommended default: 500.",
      true,
      {
        normalizeForPersistence: normalizeStreamingContentFlushIntervalForPersistence,
      },
    );

    this.registerPredefinedSetting(
      TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY,
      "Milliseconds a delegated agent or team may stay quiet before it is shut down. A message to its run ID restores it with its conversation. Default: 600000 (10 minutes); allowed range 60000 to 86400000.",
      true,
      {
        normalizeForPersistence: normalizeTaskExecutionIdleShutdownGraceForPersistence,
      },
    );

    this.registerPredefinedSetting(
      RECEIVED_FILE_MAX_MB_SETTING_KEY,
      "Largest file this node accepts from another node with a message or delegation, in MiB. Applies to the next file. Default: 2048 (2 GiB); allowed range 1 to 4096.",
      true,
      { normalizeForPersistence: normalizeReceivedFileMaxMbForPersistence },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTING_ENABLED_SETTING_KEY,
      "Model Routing: the node's Model Router proposes a runtime, model and settings for delegated agents that have no usable default, and for a run whose runtime reached its usage limit (true/false). Default: off until you turn it on; on where a router model was already chosen. Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeModelRoutingEnabledForPersistence },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTING_TIME_LIMIT_KEY,
      "Time the Model Router may take per request, in whole minutes (1–30). Default: 10. Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeRoutingTimeLimit },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY,
      "Model Routing auto-approve: a run whose runtime reached its usage limit switches to the Model Router's proposal by itself instead of waiting for your tap (true/false; an application's run always waits). Default: off. Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeModelRoutingAutoApproveForPersistence },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTER_RUNTIME_SETTING_KEY,
      "The Model Router agent's runtime (for example codex_app_server). Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeModelRouterRuntimeForPersistence },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTER_MODEL_SETTING_KEY,
      "The Model Router agent's model on its runtime. Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeModelRouterModelForPersistence },
    );

    this.registerPredefinedSetting(
      MODEL_ROUTER_LLM_CONFIG_SETTING_KEY,
      "The Model Router agent's model settings (a JSON object, e.g. its thinking level); empty means none. Set on Settings → Model Routing.",
      true,
      { normalizeForPersistence: normalizeModelRouterLlmConfigForPersistence },
    );

    this.registerPredefinedSetting(
      SHOW_INTERNAL_AGENTS_SETTING_KEY,
      "Show internal agents (the system's own helpers, such as the Model Router) in the Agents list, agent pickers, run history, the Memory page and to other agents (true/false). Default: false. Takes effect on the next list. Set in Server Settings → Basics.",
      true,
      {
        normalizeForPersistence: normalizeShowInternalAgentsForPersistence,
      },
    );

    this.registerPredefinedSetting(
      SHOW_APPLICATION_RUNS_SETTING_KEY,
      "Show application runs (the runs and folders of installed applications, labelled with their app) in the run list and Workspaces (true/false). Default: false. Takes effect on the next list. Set in Server Settings → Basics.",
      true,
      { normalizeForPersistence: normalizeShowApplicationRunsForPersistence },
    );

    this.registerPredefinedSetting(
      EMBEDDING_MODEL_SETTING_KEY,
      EMBEDDING_MODEL_SETTING_DESCRIPTION,
      true,
      {
        normalizeForPersistence: normalizeEmbeddingModelSettingForPersistence,
      },
    );

    this.registerPredefinedSetting(
      MEMORY_SEARCH_DEFAULT_LIMIT_SETTING_KEY,
      MEMORY_SEARCH_DEFAULT_LIMIT_SETTING_DESCRIPTION,
      true,
      {
        normalizeForPersistence: normalizeMemorySearchDefaultLimitForPersistence,
      },
    );

    this.registerPredefinedSetting(
      DEFAULT_IMAGE_EDIT_MODEL_SETTING_KEY,
      "Default image editing model identifier used by future media tool calls.",
    );

    this.registerPredefinedSetting(
      DEFAULT_IMAGE_GENERATION_MODEL_SETTING_KEY,
      "Default image generation model identifier used by future media tool calls.",
    );

    this.registerPredefinedSetting(
      DEFAULT_SPEECH_GENERATION_MODEL_SETTING_KEY,
      "Default speech generation model identifier used by future text-to-speech media tool calls.",
    );

    this.registerPredefinedSetting(
      DEFAULT_VIDEO_GENERATION_MODEL_SETTING_KEY,
      "Default video generation model identifier used by future media tool calls.",
    );

    // autobyteus-581: a relayed node (C1, read at start: restart after a change), a relay node (C2); autobyteus-739: computers.
    this.registerPredefinedSetting(PROVIDER_RELAY_PEER_SETTING,
      "The node ID of a paired node that relays this node's model calls and attaches the credentials; empty: not relayed. Restart to apply.");
    this.registerPredefinedSetting(PROVIDER_RELAYS_SETTING,
      "On a relayed node: the relays the relay node has API keys for (comma-separated: anthropic, openai, xai, deepseek, gemini, kimi, glm, qwen, mistral, minimax). Restart to apply.");
    this.registerPredefinedSetting(PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES_SETTING,
      "On a relayed node: the runtimes that run on the relay node's login token (claude_agent_sdk, codex_app_server, grok_build). Restart to apply.",
      true, { normalizeForPersistence: normalizeLoginTokenRuntimesForPersistence });
    this.registerPredefinedSetting(PROVIDER_RELAY_LOGIN_TOKENS_SETTING,
      "On a relay node: true lets relayed calls use this node's login tokens (Claude, Codex, Grok) instead of API keys. Off by default.",
      true, { normalizeForPersistence: normalizeLoginTokensForPersistence });
    this.registerPredefinedSetting(COMPUTER_NODE_IMAGE_SETTING,
      "The server image a computer with AutoByteus starts from; default: this node's own release (autobyteus/autobyteus-server:<version>).");

    for (const [key, description] of RUNTIME_AUTH_SETTING_DESCRIPTIONS) {
      this.registerPredefinedSetting(key, description, true, { normalizeForPersistence: normalizeRuntimeAuthForPersistence });
    }
    this.registerPredefinedSetting(VAULT_TEST_KEYS_SETTING,
      "true shows the keys of AutoByteus's own live tests (GitHub, Tavily) in the Key Vault. They are also shown when one of them has a key.",
      true, { allowedValues: ["true", "false"], trimBeforePersist: true });

    logger.info(
      `Initialized server settings service with ${this.settingsInfo.size} predefined settings`,
    );
  }

  private registerPredefinedSetting(
    key: string,
    description: string,
    isEditable = true,
    valueValidation: ServerSettingValueValidation | null = null,
  ): void {
    this.settingsInfo.set(
      key,
      new ServerSettingDescription(key, description, isEditable, false, valueValidation),
    );
  }

  private getSettingDescription(key: string): ServerSettingDescription {
    return (
      this.settingsInfo.get(key) ??
      new ServerSettingDescription(key, CUSTOM_SETTING_DESCRIPTION, true, true)
    );
  }

  private getVisibleSettingKeys(configData: Record<string, string>): string[] {
    const visibleKeys = new Set<string>();

    for (const key of Object.keys(configData)) {
      if (!isSensitiveSettingName(key)) {
        visibleKeys.add(key);
      }
    }

    for (const key of this.settingsInfo.keys()) {
      const value = appConfigProvider.config.get(key);
      if (typeof value === "string" && value.trim().length > 0) {
        visibleKeys.add(key);
      }
    }

    return Array.from(visibleKeys).sort((a, b) => a.localeCompare(b));
  }

  getAvailableSettings(): Array<{
    key: string;
    value: string;
    description: string;
    isEditable: boolean;
    isDeletable: boolean;
  }> {
    const config = appConfigProvider.config;
    const configData = config.getConfigData();

    const result: Array<{
      key: string;
      value: string;
      description: string;
      isEditable: boolean;
      isDeletable: boolean;
    }> = [];

    for (const key of this.getVisibleSettingKeys(configData)) {
      const value = appConfigProvider.config.get(key) ?? configData[key];
      if (value === undefined) {
        continue;
      }
      const metadata = this.getSettingDescription(key);
      result.push({
        key,
        value: String(value),
        description: metadata.description,
        isEditable: metadata.isEditable,
        isDeletable: metadata.isDeletable,
      });
    }

    return result;
  }

  updateSetting(key: string, value: string): [boolean, string] {
    try {
      if (isSensitiveSettingName(key)) {
        return [false, "Sensitive settings must use their write-only credential editor."];
      }
      const metadata = this.settingsInfo.get(key);
      if (metadata && !metadata.isEditable) {
        return [false, `Server setting '${key}' is managed by the system and cannot be updated here.`];
      }

      const [isValueValid, normalizedValueOrError] = this.normalizeSettingValueForPersistence(
        key,
        value,
        metadata,
      );
      if (!isValueValid) {
        return [false, normalizedValueOrError];
      }

      const config = appConfigProvider.config;
      config.set(key, normalizedValueOrError);
      this.refreshDependentSettingsAfterUpdate(key);

      if (!this.settingsInfo.has(key)) {
        this.settingsInfo.set(
          key,
          new ServerSettingDescription(key, CUSTOM_SETTING_DESCRIPTION, true, true),
        );
        logger.info(`Added new custom server setting: ${key}`);
      }

      logger.info(`Server setting '${key}' updated`);
      return [true, `Server setting '${key}' has been updated successfully.`];
    } catch (error) {
      logger.error(`Error updating server setting '${key}'`);
      return [false, "Error updating server setting: SERVER_SETTING_UPDATE_REJECTED"];
    }
  }

  private normalizeSettingValueForPersistence(
    key: string,
    value: string,
    metadata: ServerSettingDescription | undefined,
  ): [true, string] | [false, string] {
    const validation = metadata?.valueValidation;
    if (!validation) {
      return [true, value];
    }

    const normalizedValue = validation.trimBeforePersist === false ? value : value.trim();
    if (validation.normalizeForPersistence) {
      return validation.normalizeForPersistence(normalizedValue);
    }

    if (validation.allowedValues && !validation.allowedValues.includes(normalizedValue)) {
      return [
        false,
        `Server setting '${key}' must be one of: ${validation.allowedValues.join(", ")}.`,
      ];
    }

    return [true, normalizedValue];
  }

  private refreshDependentSettingsAfterUpdate(key: string): void {
    if (key === 'OLLAMA_HOSTS' || key === 'LMSTUDIO_HOSTS') {
      getModelCatalogService().notifySettingsChange(key);
    }
    if (MEDIA_DEFAULT_MODEL_SETTING_KEYS.has(key)) {
      reloadMediaToolSchemas();
    }
  }

  deleteSetting(key: string): [boolean, string] {
    try {
      const metadata = this.getSettingDescription(key);
      if (!metadata.isDeletable) {
        return [false, `Server setting '${key}' is managed by the system and cannot be removed.`];
      }

      const config = appConfigProvider.config;
      const allSettings = config.getConfigData();
      if (!Object.prototype.hasOwnProperty.call(allSettings, key)) {
        return [false, `Server setting '${key}' does not exist.`];
      }

      config.delete(key);
      this.settingsInfo.delete(key);
      logger.info(`Server setting '${key}' deleted`);
      return [true, `Server setting '${key}' has been deleted successfully.`];
    } catch (error) {
      logger.error(`Error deleting server setting '${key}': ${String(error)}`);
      return [false, `Error deleting server setting: ${String(error)}`];
    }
  }

  isValidSetting(_key: string): boolean {
    return true;
  }

  getBooleanSetting(key: string): boolean | null {
    const rawValue = appConfigProvider.config.get(key)?.trim();
    if (!rawValue) {
      return null;
    }

    return rawValue.toLowerCase() === "true";
  }

  setBooleanSetting(key: string, enabled: boolean): void {
    appConfigProvider.config.set(key, enabled ? "true" : "false");
  }

  getSettingValue(key: string): string | null {
    const rawValue = appConfigProvider.config.get(key);
    if (typeof rawValue !== "string") {
      return null;
    }
    const normalized = rawValue.trim();
    return normalized.length > 0 ? normalized : null;
  }

  getEffectiveStreamingContentFlushIntervalMs(): number {
    return resolveStreamingContentFlushIntervalMs();
  }

  getFeaturedCatalogItemsSettingValue(): string | null {
    return this.getSettingValue(FEATURED_CATALOG_ITEMS_SETTING_KEY);
  }

}

let cachedServerSettingsService: ServerSettingsService | null = null;

export const getServerSettingsService = (): ServerSettingsService => {
  if (!cachedServerSettingsService) {
    cachedServerSettingsService = new ServerSettingsService();
  }
  return cachedServerSettingsService;
};
