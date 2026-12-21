import { McpConfigService as CoreMcpConfigService, McpToolRegistrar } from "autobyteus-ts";
import { McpServerInstanceManager } from "autobyteus-ts/tools/mcp/server-instance-manager.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import {
  McpTransportType,
  isMcpSecretReference,
  type BaseMcpConfig,
  type McpConfigValue,
  type McpSecretField,
  type StdioMcpServerConfig,
  type StreamableHttpMcpServerConfig,
} from "autobyteus-ts/tools/mcp/types.js";
import type { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { MCP_GATEWAY_EXECUTION_SCOPE_ID } from "../../mcp-gateway/mcp-gateway-scope.js";
import type { DraftEntry, DraftValue, McpServerDraft } from "../domain/mcp-server-draft.js";
import { fieldValueOf } from "../domain/mcp-config-fields.js";
import type {
  McpSecretMoveCandidate,
  McpSecretMoveResult,
  McpServerField,
  McpServerView,
} from "../domain/mcp-server-view.js";
import { CachedMcpServerConfigProvider } from "../providers/cached-provider.js";
import type { McpReferenceChange } from "../providers/file-provider.js";
import { McpServerPersistenceProvider } from "../providers/persistence-provider.js";
import { McpSecretSuggestionRule } from "./mcp-secret-suggestion-rule.js";
import { McpServerSecretFields } from "./mcp-server-secret-fields.js";
import { ConfiguredMcpToolChangeSignal } from "./configured-mcp-tool-change-signal.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
  debug: (...args: unknown[]) => console.debug(...args),
};

export type McpConfigImportFailure = { server_id: string; reason: string };
export type McpConfigImportResult = {
  imported_count: number;
  failed_count: number;
  failures: McpConfigImportFailure[];
  /** The values stored as MCP secrets (always-secret fields and values the suggestion rule matched). */
  stored_secrets: McpServerField[];
  /** Imported secret references this node does not hold: saved as `MISSING`, to be entered again here. */
  needs_secret: McpServerField[];
};

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * An imported value becomes a draft value (MDEC-004, MDEC-007):
 * - a non-blank value that is always secret or that the suggestion rule matches is stored as a secret; any other
 *   value stays plain;
 * - a secret reference is `keep` when the server with this ID already holds a reference at this field (it keeps its
 *   own, whatever the import carries, so re-importing an older copy of its file never removes a working secret);
 *   any other reference is `missingSecret`: a foreign ID is never adopted, so no two servers share an entry.
 */
const importedDraftValue = (field: McpSecretField, value: McpConfigValue, saved: BaseMcpConfig | null): DraftValue => {
  if (typeof value !== "string") {
    return saved && isMcpSecretReference(fieldValueOf(saved, field)) ? { kind: "keep" } : { kind: "missingSecret" };
  }
  return value.trim() && McpSecretSuggestionRule.match(field, value)
    ? { kind: "newSecret", value: SecretValue.fromString(value) }
    : { kind: "plain", value };
};

/** The draft for one imported (parsed) server, given the saved server with that ID, if any. */
const importedDraft = (config: BaseMcpConfig, saved: BaseMcpConfig | null): McpServerDraft => {
  const common = { serverId: config.server_id, enabled: config.enabled, toolNamePrefix: config.tool_name_prefix };
  const entries = (values: Record<string, McpConfigValue>, kind: "env" | "header"): DraftEntry[] =>
    Object.entries(values).map(([name, value]) => ({
      name,
      value: importedDraftValue(`${kind}:${name}`, value, saved),
    }));
  if (config.transport_type === McpTransportType.STDIO) {
    const stdio = config as StdioMcpServerConfig;
    return {
      ...common,
      transportType: McpTransportType.STDIO,
      command: stdio.command,
      args: stdio.args,
      cwd: stdio.cwd,
      env: entries(stdio.env, "env"),
    };
  }
  const http = config as StreamableHttpMcpServerConfig;
  return {
    ...common,
    transportType: McpTransportType.STREAMABLE_HTTP,
    url: http.url,
    headers: entries(http.headers, "header"),
    token: http.token === null ? null : importedDraftValue("token", http.token, saved),
  };
};

/** The fields of a draft whose value is of `kind`. */
const draftFieldsOfKind = (draft: McpServerDraft, kind: DraftValue["kind"]): McpServerField[] => {
  const entries = draft.transportType === McpTransportType.STDIO
    ? draft.env.map((entry) => ({ field: `env:${entry.name}` as McpSecretField, value: entry.value }))
    : [
      ...draft.headers.map((entry) => ({ field: `header:${entry.name}` as McpSecretField, value: entry.value })),
      ...(draft.token ? [{ field: "token" as McpSecretField, value: draft.token }] : []),
    ];
  return entries
    .filter((entry) => entry.value.kind === kind)
    .map((entry) => ({ serverId: draft.serverId, field: entry.field }));
};

/** The server or its secret value is gone, so there is nothing to replace. */
export class McpSecretReplaceError extends Error {
  constructor(serverId: string, field: McpSecretField) {
    super(`MCP server '${serverId}' has no secret value for ${field}.`);
    this.name = "McpSecretReplaceError";
  }
}

/** The draft that keeps everything of a saved server except one secret's value. */
const draftWithNewSecret = (config: BaseMcpConfig, changed: McpSecretField, value: SecretValue): McpServerDraft => {
  const valueOf = (field: McpSecretField): DraftValue => field === changed ? { kind: "newSecret", value } : { kind: "keep" };
  const common = { serverId: config.server_id, enabled: config.enabled, toolNamePrefix: config.tool_name_prefix };
  if (config.transport_type === McpTransportType.STDIO) {
    const { command, args, cwd, env } = config as StdioMcpServerConfig;
    return {
      ...common, transportType: McpTransportType.STDIO, command, args, cwd,
      env: Object.keys(env).map((name) => ({ name, value: valueOf(`env:${name}`) })),
    };
  }
  const { url, headers, token } = config as StreamableHttpMcpServerConfig;
  return {
    ...common, transportType: McpTransportType.STREAMABLE_HTTP, url,
    headers: Object.keys(headers).map((name) => ({ name, value: valueOf(`header:${name}`) })),
    token: token === null ? null : valueOf("token"),
  };
};

export class McpConfigService {
  private static instance: McpConfigService | null = null;

  static getInstance(): McpConfigService {
    if (!McpConfigService.instance) {
      McpConfigService.instance = new McpConfigService();
    }
    return McpConfigService.instance;
  }

  static resetInstance(): void {
    McpConfigService.instance = null;
  }

  private provider: CachedMcpServerConfigProvider;
  private coreConfigService: CoreMcpConfigService;
  private toolRegistrar: McpToolRegistrar;
  /** The tail of the service write lock: MCP config writes run one at a time. */
  private writeQueue: Promise<void> = Promise.resolve();
  /**
   * Whether the configured MCP tools in the registry are settled, and a signal after each change of them
   * (autobyteus-741). This service is its only writer: every operation below that changes them drives it.
   */
  readonly toolChanges = new ConfiguredMcpToolChangeSignal();

  constructor(private readonly secretFields: McpServerSecretFields = new McpServerSecretFields()) {
    const persistenceProvider = new McpServerPersistenceProvider();
    this.provider = new CachedMcpServerConfigProvider(persistenceProvider);

    this.coreConfigService = CoreMcpConfigService.getInstance();
    this.toolRegistrar = McpToolRegistrar.getInstance();
  }

  /**
   * The service write lock. Every write of MCP configs (configure, import, delete, move) runs inside it, so a
   * read-then-write sequence never sees another write in between.
   */
  private withWriteLock<T>(action: () => Promise<T>): Promise<T> {
    const run = this.writeQueue.then(action, action);
    this.writeQueue = run.then(() => undefined, () => undefined);
    return run;
  }

  private async viewsOf(configs: BaseMcpConfig[]): Promise<McpServerView[]> {
    const states = await this.secretFields.statesOf(configs);
    return configs.map((config) => ({ config, states: states.get(config.server_id) ?? new Map() }));
  }

  /**
   * Declares that this process runs the startup load (`loadAllAndRegister`) later: the configured MCP tools are not
   * settled until it ends. Called by the Studio start path, which schedules the load after runs come back.
   */
  declareStartupLoad(): void {
    this.toolChanges.declareStartupLoad();
  }

  /** The startup load. It ends the declared startup load however it ends, so a failed read still settles. */
  async loadAllAndRegister(): Promise<void> {
    await this.toolChanges.runReplacement(async () => {
      logger.info("Loading and registering all MCP server configurations from file...");
      try {
        const allDbConfigs = await this.provider.getAll();
        logger.info(`Found ${allDbConfigs.length} total MCP server configs.`);

        this.coreConfigService.clearConfigs();
        for (const config of allDbConfigs) {
          this.coreConfigService.addConfig(config);
        }
        logger.info("Synchronized cached configurations with the core MCP config service.");

        await this.toolRegistrar.reloadAllMcpTools();
        logger.info("Finished loading and registering all MCP server configurations.");
      } catch (error) {
        logger.error(`An error occurred during MCP configuration loading: ${String(error)}`);
      }
    }, { completesStartupLoad: true });
  }

  async getAllMcpServers(): Promise<BaseMcpConfig[]> {
    logger.debug("Fetching all MCP server configurations.");
    return this.provider.getAll();
  }

  async getMcpServerById(serverId: string): Promise<BaseMcpConfig | null> {
    logger.debug(`Fetching MCP server configuration for server_id: ${serverId}`);
    return this.provider.getByServerId(serverId);
  }

  /** The saved servers with the state of each value (no secret value). A vault that is not READY never fails it. */
  async listMcpServerViews(): Promise<McpServerView[]> {
    return this.viewsOf(await this.provider.getAll());
  }

  /**
   * Saves a server from its draft: new secret values go to the vault first, then the provider writes the file and
   * the cache (with the backup when a stored plain value becomes a reference). Entries the server no longer
   * references are removed after the write commits; if the write fails, the new entries are removed instead.
   * Registry: the config is added, and the tools of a disabled server are unregistered (no discovery on save).
   */
  async configureMcpServer(draft: McpServerDraft): Promise<McpServerView> {
    logger.info(`Configuring MCP server with ID: ${draft.serverId}`);
    return this.saveDraft(draft.serverId, () => draft);
  }

  /**
   * A new value for one secret of a saved server (Settings → Key Vault); everything else of the server stays. The
   * server uses it at its next connection.
   */
  async replaceSecret(serverId: string, field: McpSecretField, value: SecretValue): Promise<void> {
    logger.info(`Replacing a secret of the MCP server with ID: ${serverId}`);
    await this.saveDraft(serverId, (saved) => {
      if (!saved || !isMcpSecretReference(fieldValueOf(saved, field))) throw new McpSecretReplaceError(serverId, field);
      return draftWithNewSecret(saved, field, value);
    });
  }

  /** The one save. `draftOf` is asked under the write lock, with the server as it is saved now. */
  private async saveDraft(
    serverId: string,
    draftOf: (saved: BaseMcpConfig | null) => McpServerDraft,
  ): Promise<McpServerView> {
    let unregistered = false;
    const save = this.withWriteLock(async () => {
      const existingConfig = await this.provider.getByServerId(serverId);
      const draft = draftOf(existingConfig);
      const stored = await this.secretFields.store(draft, existingConfig);
      let saved: BaseMcpConfig;
      try {
        saved = existingConfig
          ? await this.provider.update(stored.config)
          : await this.provider.create(stored.config);
      } catch (error) {
        await this.secretFields.remove(stored.created);
        throw error;
      }

      this.coreConfigService.addConfig(saved);
      if (!saved.enabled && this.toolRegistrar.isServerRegistered(saved.server_id)) {
        this.toolRegistrar.unregisterToolsFromServer(saved.server_id);
        unregistered = true;
        logger.info(`Unregistered tools for disabled server: ${saved.server_id}`);
      }
      // Gateway callers share a long-lived instance. Native runs keep their own connections.
      await McpServerInstanceManager.getInstance().closeServerInstance(MCP_GATEWAY_EXECUTION_SCOPE_ID, serverId);
      await this.secretFields.remove(stored.obsolete);
      return saved;
    });
    let savedConfig: BaseMcpConfig;
    try {
      savedConfig = await save;
    } finally {
      // After the write lock: running agents lose the disabled server's tools (autobyteus-741 REQ-005).
      if (unregistered) this.toolChanges.notifyChanged();
    }

    const [view] = await this.viewsOf([savedConfig]);
    return view as McpServerView;
  }

  async discoverAndRegisterToolsForServer(serverId: string): Promise<ToolDefinition[]> {
    logger.info(`Attempting to discover and register tools for server ID: ${serverId}`);
    const config = await this.getMcpServerById(serverId);
    if (!config) {
      throw new Error(`No configuration found for server ID: ${serverId}`);
    }

    if (!config.enabled) {
      logger.warn(`Server ${serverId} is disabled. Skipping tool discovery.`);
      if (this.toolRegistrar.isServerRegistered(serverId)) {
        this.toolRegistrar.unregisterToolsFromServer(serverId);
        this.toolChanges.notifyChanged();
      }
      return [];
    }

    // Unregister, then rediscover: the server's tools are missing until it ends.
    const discovered = await this.toolChanges.runReplacement(() => this.toolRegistrar.registerServer(config));
    logger.info(`Successfully discovered and registered ${discovered.length} tools for server ID: ${serverId}`);
    return discovered;
  }

  /**
   * Lists the tools of a draft through a temporary connection. New values are used in memory only; kept secrets
   * are resolved from the saved server's references at connect. Nothing is stored.
   */
  async previewMcpServerTools(draft: McpServerDraft): Promise<ToolDefinition[]> {
    logger.info(`Previewing tools for server configuration: ${draft.serverId}`);
    const saved = await this.provider.getByServerId(draft.serverId);
    const previewConfig = await this.secretFields.toPreviewConfig(draft, saved);
    return this.toolRegistrar.listRemoteTools(previewConfig);
  }

  /** Unregisters and deletes a server; once the file write commits, its vault entries are removed. */
  async deleteMcpServer(serverId: string): Promise<boolean> {
    logger.info(`Deleting MCP server with ID: ${serverId}`);

    let unregistered = false;
    const deletion = this.withWriteLock(async () => {
      const existingConfig = await this.provider.getByServerId(serverId);

      if (this.toolRegistrar.isServerRegistered(serverId)) {
        this.toolRegistrar.unregisterToolsFromServer(serverId);
        unregistered = true;
        logger.info(`Unregistered tools for server ID: ${serverId} before deletion.`);
      }

      this.coreConfigService.removeConfig(serverId);
      logger.info(`Removed config for server ID: ${serverId} from core service.`);

      const success = await this.provider.deleteByServerId(serverId);
      if (success) {
        logger.info(`Successfully deleted configuration for server ID: ${serverId}`);
        if (existingConfig) await this.secretFields.remove(this.secretFields.referencesOf(existingConfig));
      } else {
        logger.warn(`Failed to delete configuration for server ID: ${serverId}. It might have already been removed.`);
      }

      return success;
    });
    try {
      return await deletion;
    } finally {
      // After the write lock: running agents lose the deleted server's tools (autobyteus-741 REQ-005).
      if (unregistered) this.toolChanges.notifyChanged();
    }
  }

  /** Plain values offered for the move: always-secret fields and values the suggestion rule matches. */
  async listSecretMoveCandidates(): Promise<McpSecretMoveCandidate[]> {
    return this.secretFields.moveCandidates(await this.provider.getAll());
  }

  /**
   * The move to the vault (a maintenance action the user triggers). Under the write lock: each selected value that
   * is still plain is saved as a new MCP secret, then the provider writes the backup and the file with the
   * references in one locked write (the cache follows). If that fails, the new entries are removed and the file is
   * unchanged. After the lock is released, each changed server is added again and its tools are re-registered.
   */
  async moveSecretsToVault(selection: readonly McpServerField[]): Promise<McpSecretMoveResult> {
    logger.info(`Moving ${selection.length} MCP value(s) to the vault.`);
    const unique = [...new Map(selection.map((item) => [`${item.serverId}\u0000${item.field}`, item])).values()];

    const outcome = await this.withWriteLock(async () => {
      const configs = new Map((await this.provider.getAll()).map((config) => [config.server_id, config]));
      const changes: McpReferenceChange[] = [];
      const skipped: McpServerField[] = [];
      try {
        for (const { serverId, field } of unique) {
          const config = configs.get(serverId);
          const reference = config ? await this.secretFields.storePlainAsSecret(config, field) : null;
          if (reference) changes.push({ serverId, field, reference });
          else skipped.push({ serverId, field });
        }
        if (changes.length === 0) return { backupPath: null, changes, skipped, configs: [] as BaseMcpConfig[] };
        const replacement = await this.provider.replaceWithReferences(changes);
        return { backupPath: replacement.backupPath, changes, skipped, configs: replacement.configs };
      } catch (error) {
        await this.secretFields.remove(changes.map((change) => change.reference.vaultSecretId));
        throw error;
      }
    });

    const serversFailingAfterMove: Array<{ serverId: string; reason: string }> = [];
    const reregister = async () => {
      for (const config of outcome.configs) {
        this.coreConfigService.addConfig(config);
        if (!config.enabled) continue;
        try {
          await this.toolRegistrar.registerServer(config);
        } catch (error) {
          serversFailingAfterMove.push({ serverId: config.server_id, reason: errorMessage(error) });
        }
      }
    };
    if (outcome.configs.length > 0) await this.toolChanges.runReplacement(reregister);

    if (outcome.backupPath) {
      logger.info(`Moved ${outcome.changes.length} MCP value(s) to the vault; backup of the plain file: ${outcome.backupPath}`);
    }
    return {
      backupPath: outcome.backupPath,
      moved: outcome.changes.map(({ serverId, field }) => ({ serverId, field })),
      skipped: outcome.skipped,
      serversFailingAfterMove,
    };
  }

  /**
   * Imports every entry of an `mcpServers` object on its own; a failed entry is reported with its server id and the
   * error message (config errors name fields, never values) and the rest still import. Always-secret values and
   * values the suggestion rule matches are stored as MCP secrets, and the result lists them.
   */
  async importMcpServerConfigs(jsonString: string): Promise<McpConfigImportResult> {
    logger.info("Starting bulk import of MCP server configurations from JSON.");
    const data = JSON.parse(jsonString) as Record<string, unknown>;

    const configs = data?.mcpServers;
    if (!configs || typeof configs !== "object" || Array.isArray(configs)) {
      throw new Error("JSON must contain a top-level 'mcpServers' object.");
    }

    let importedCount = 0;
    const failures: McpConfigImportFailure[] = [];
    const storedSecrets: McpServerField[] = [];
    const needsSecret: McpServerField[] = [];

    for (const [serverId, configDetails] of Object.entries(configs as Record<string, unknown>)) {
      try {
        // A non-object entry goes to the parser as-is, which reports that it must be a dictionary.
        const entry = configDetails && typeof configDetails === "object" && !Array.isArray(configDetails)
          ? { server_id: serverId, ...(configDetails as Record<string, unknown>) }
          : configDetails;
        const parsed = CoreMcpConfigService.parseMcpConfigDict({ [serverId]: entry });
        const draft = importedDraft(parsed, await this.provider.getByServerId(serverId));
        await this.configureMcpServer(draft);
        importedCount += 1;
        storedSecrets.push(...draftFieldsOfKind(draft, "newSecret"));
        needsSecret.push(...draftFieldsOfKind(draft, "missingSecret"));
      } catch (error) {
        const reason = errorMessage(error);
        logger.error(`Failed to import configuration for server '${serverId}': ${reason}`);
        failures.push({ server_id: serverId, reason });
      }
    }

    logger.info(`Bulk import complete. Imported: ${importedCount}, Failed: ${failures.length}, stored as secrets: ${storedSecrets.length}, needing a secret: ${needsSecret.length}`);
    return {
      imported_count: importedCount,
      failed_count: failures.length,
      failures,
      stored_secrets: storedSecrets,
      needs_secret: needsSecret,
    };
  }
}

export const getMcpConfigService = (): McpConfigService => McpConfigService.getInstance();
