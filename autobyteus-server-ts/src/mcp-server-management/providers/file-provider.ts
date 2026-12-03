import fs from "node:fs/promises";
import path from "node:path";
import { McpConfigService as CoreMcpConfigService } from "autobyteus-ts";
import {
  isMcpSecretReference,
  type BaseMcpConfig,
  type McpConfigValue,
  type McpSecretField,
  type McpSecretReference,
} from "autobyteus-ts/tools/mcp/types.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import {
  readJsonFile,
  updateRawFile,
} from "../../persistence/file/store-utils.js";
import { fieldLocation } from "../domain/mcp-config-fields.js";
import {
  indentUnitOf,
  insertMember,
  lineEndingOf,
  lineIndent,
  memberOf,
  objectAt,
  removeMember,
  replaceValue,
  topLevelObject,
  valueText,
  type JsonMember,
  type JsonObjectSpan,
} from "./mcps-json-text.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

/** One plain value of a saved server to replace with a secret reference (the move to the vault). */
export type McpReferenceChange = Readonly<{
  serverId: string;
  field: McpSecretField;
  reference: McpSecretReference;
}>;

/** The backup written before the change, and the changed servers as saved. */
export type McpReferenceReplacement = Readonly<{
  backupPath: string;
  configs: BaseMcpConfig[];
}>;

type McpConfigEntry = Record<string, unknown>;
type McpConfigFile = {
  mcpServers: Record<string, McpConfigEntry>;
};

const EMPTY_FILE: McpConfigFile = { mcpServers: {} };

const resolveFilePath = (): string =>
  path.join(appConfigProvider.config.getAppDataDir(), "mcps.json");

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

/** The env or header values of a config: strings and secret references, as the core config parsed them. */
const asConfigValueRecord = (value: unknown): Record<string, McpConfigValue> =>
  value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Record<string, McpConfigValue>) } : {};

const asConfigValue = (value: unknown): McpConfigValue | null =>
  typeof value === "string" || isMcpSecretReference(value) ? value : null;

const toStandardEntry = (config: BaseMcpConfig): McpConfigEntry => {
  const source = config as unknown as Record<string, unknown>;
  const enabled = typeof source.enabled === "boolean" ? source.enabled : true;
  const toolNamePrefix = typeof source.tool_name_prefix === "string" ? source.tool_name_prefix : null;

  if (config.transport_type === "streamable_http") {
    const headers = asConfigValueRecord(source.headers);
    const token = asConfigValue(source.token);
    return {
      url: asString(source.url),
      ...(token ? { token } : {}),
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
      ...(enabled === false ? { enabled: false } : {}),
      ...(toolNamePrefix ? { tool_name_prefix: toolNamePrefix } : {}),
    };
  }

  const args = asStringArray(source.args);
  const env = asConfigValueRecord(source.env);
  const cwd = typeof source.cwd === "string" ? source.cwd : null;

  return {
    command: asString(source.command),
    ...(args.length > 0 ? { args } : {}),
    ...(Object.keys(env).length > 0 ? { env } : {}),
    ...(cwd ? { cwd } : {}),
    ...(enabled === false ? { enabled: false } : {}),
    ...(toolNamePrefix ? { tool_name_prefix: toolNamePrefix } : {}),
  };
};

const normalizeFile = async (): Promise<McpConfigFile> => {
  const raw = await readJsonFile<McpConfigFile>(resolveFilePath(), EMPTY_FILE);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { mcpServers: {} };
  }
  const servers = raw.mcpServers;
  if (!servers || typeof servers !== "object" || Array.isArray(servers)) {
    return { mcpServers: {} };
  }
  return { mcpServers: servers };
};

/** The core parser decides the transport (stored entries have none: `url` means HTTP, `command` stdio). */
const parseEntry = (serverId: string, entry: McpConfigEntry): BaseMcpConfig => {
  const fullConfig = {
    server_id: serverId,
    enabled: typeof entry.enabled === "boolean" ? entry.enabled : true,
    ...entry,
  };

  return CoreMcpConfigService.parseMcpConfigDict({
    [serverId]: fullConfig as Record<string, unknown>,
  });
};

/** The raw value stored for `field` in an `mcps.json` entry (`undefined` when absent). */
const storedValueAt = (entry: McpConfigEntry, field: McpSecretField): unknown => {
  const location = fieldLocation(field);
  if (location.container === "token") return entry.token;
  const values = entry[location.container];
  return values && typeof values === "object" && !Array.isArray(values)
    ? (values as Record<string, unknown>)[location.name]
    : undefined;
};

/** `entry` with `value` stored for `field`. */
const withValueAt = (entry: McpConfigEntry, field: McpSecretField, value: McpConfigValue): McpConfigEntry => {
  const location = fieldLocation(field);
  if (location.container === "token") return { ...entry, token: value };
  const values = entry[location.container];
  const copy = values && typeof values === "object" && !Array.isArray(values) ? { ...(values as Record<string, unknown>) } : {};
  copy[location.name] = value;
  return { ...entry, [location.container]: copy };
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Structural equality of parsed JSON values (object key order ignored). */
const deepEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => deepEqual(item, b[index]));
  }
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key]));
};

/** The entry keys the app and the core parser interpret; every other key of an entry is the user's and is kept. */
const KNOWN_KEYS = new Set(["command", "args", "env", "cwd", "url", "token", "headers", "enabled", "tool_name_prefix"]);
/** An explicit transport, under either spelling the core parser reads: kept, and set to the config's transport. */
const TRANSPORT_KEYS = new Set(["transport_type", "transportType"]);

/** True when the standard entry leaves `key` out because `value` is its default (an explicit `"enabled": true`, `[]`, `{}`). */
const isDefaultValue = (key: string, value: unknown): boolean =>
  key === "enabled" ? value === true
    : key === "args" ? Array.isArray(value) && value.length === 0
      : (key === "env" || key === "headers") && isPlainObject(value) && Object.keys(value).length === 0;

/**
 * The entry an update saves (autobyteus-710 REQ-002): the existing entry with the known keys set to the new config's
 * values or removed (an old transport's keys go), unknown keys kept in place, an explicit transport set to the new one,
 * and the new config's other keys appended.
 */
const updatedEntry = (existing: McpConfigEntry, standard: McpConfigEntry, transport: string): McpConfigEntry => {
  const next: McpConfigEntry = {};
  for (const [key, value] of Object.entries(existing)) {
    if (TRANSPORT_KEYS.has(key)) next[key] = transport;
    else if (!KNOWN_KEYS.has(key)) next[key] = value;
    else if (Object.prototype.hasOwnProperty.call(standard, key)) next[key] = standard[key];
    else if (isDefaultValue(key, value)) next[key] = value;
  }
  for (const [key, value] of Object.entries(standard)) if (!Object.prototype.hasOwnProperty.call(next, key)) next[key] = value;
  return next;
};

/** The file as text, with its parsed value and the spans an edit needs; a file that is not a JSON object is refused. */
type McpsText = Readonly<{
  text: string;
  value: Record<string, unknown>;
  top: JsonObjectSpan;
  servers: JsonObjectSpan | null;
}>;

const locate = (text: string): McpsText => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`mcps.json cannot be read as JSON, so it was not changed: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!isPlainObject(value)) throw new Error("mcps.json is not a JSON object, so it was not changed.");
  const top = topLevelObject(text);
  const serversMember = memberOf(top, "mcpServers", "mcps.json's top-level key 'mcpServers'");
  if (serversMember && text[serversMember.valueStart] !== "{") throw new Error("mcps.json's 'mcpServers' is not an object, so it was not changed.");
  return { text, value, top, servers: serversMember ? objectAt(text, serversMember.valueStart) : null };
};

const serverMember = (file: McpsText, serverId: string): JsonMember | null =>
  file.servers ? memberOf(file.servers, serverId, `MCP server '${serverId}' in mcps.json`) : null;

const serversOf = (file: McpsText): Record<string, unknown> =>
  isPlainObject(file.value.mcpServers) ? file.value.mcpServers : {};

/** `text` with one server's entry replaced by `entry`: on one line if the entry was, else in the file's own indentation. */
const withEntry = (file: McpsText, member: JsonMember, entry: McpConfigEntry): string => {
  const compact = !file.text.slice(member.valueStart, member.valueEnd).includes("\n");
  return replaceValue(file.text, member, valueText(entry, { indent: lineIndent(file.text, member.keyStart),
    unit: indentUnitOf(file.text), eol: lineEndingOf(file.text), compact }));
};

/** The edited text, after checking it parses to exactly `expected` (an integrity check before the write). */
const verified = (text: string, expected: unknown): string => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The edit of mcps.json did not produce valid JSON, so the file was not changed.");
  }
  if (!deepEqual(parsed, expected)) throw new Error("The edit of mcps.json did not produce the expected content, so the file was not changed.");
  return text;
};

/** A new `mcps.json` (the file was missing): the app's standard layout, as before. */
const newFileText = (servers: Record<string, McpConfigEntry>): string => `${JSON.stringify({ mcpServers: servers }, null, 2)}\n`;

/**
 * Copies `mcps.json`, as it is on disk, to `mcps.json.backup-before-vault-move-<timestamp>` (mode 0600, never
 * overwriting). Called only by the move, under the file lock, before the file is rewritten. The backup holds the
 * plain values.
 */
const writeBackup = async (filePath: string): Promise<string> => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `${filePath}.backup-before-vault-move-${timestamp}`;
  const content = await fs.readFile(filePath);
  await fs.writeFile(backupPath, content, { mode: 0o600, flag: "wx" });
  return backupPath;
};

export class FileMcpServerConfigProvider {
  async getByServerId(serverId: string): Promise<BaseMcpConfig | null> {
    const all = await this.getAll();
    return all.find((entry) => entry.server_id === serverId) ?? null;
  }

  async getAll(): Promise<BaseMcpConfig[]> {
    const raw = await normalizeFile();
    const configs: BaseMcpConfig[] = [];
    for (const [serverId, entry] of Object.entries(raw.mcpServers)) {
      try {
        configs.push(parseEntry(serverId, entry));
      } catch (error) {
        // An invalid entry is skipped so the others still load. Config errors name fields, never values.
        const reason = error instanceof Error ? error.message : String(error);
        logger.warn(`Skipping MCP server '${serverId}' in mcps.json: ${reason}`);
      }
    }
    return configs;
  }

  /**
   * autobyteus-710: every write edits the file's text and changes only the target server's entry. Every byte outside it
   * stays as it was (other top-level keys, other entries, indentation, line endings). A file that is not JSON, or has the
   * target server or `mcpServers` twice, is not changed and the write fails with the reason.
   */
  async deleteByServerId(serverId: string): Promise<boolean> {
    return updateRawFile(resolveFilePath(), (text) => {
      if (text === null) return { text: null, result: false };
      const file = locate(text);
      const member = serverMember(file, serverId);
      if (!member) return { text: null, result: false };
      const servers = { ...serversOf(file) };
      delete servers[serverId];
      return { text: verified(removeMember(text, file.servers!, member), { ...file.value, mcpServers: servers }), result: true };
    });
  }

  async create(domainObj: BaseMcpConfig): Promise<BaseMcpConfig> {
    const serverId = domainObj.server_id;
    const entry = toStandardEntry(domainObj);
    await updateRawFile(resolveFilePath(), (text) => {
      if (text === null) return { text: newFileText({ [serverId]: entry }), result: undefined };
      const file = locate(text);
      if (serverMember(file, serverId)) throw new Error(`MCP server '${serverId}' already exists.`);
      const next = file.servers ? insertMember(text, file.servers, serverId, entry) : insertMember(text, file.top, "mcpServers", { [serverId]: entry });
      return { text: verified(next, { ...file.value, mcpServers: { ...serversOf(file), [serverId]: entry } }), result: undefined };
    });
    return parseEntry(serverId, entry);
  }

  /**
   * Writes no backup: only the move (`replaceWithReferences`) turns stored plain values into references. The entry keeps
   * the keys the app does not know; a save that changes nothing writes nothing.
   */
  async update(domainObj: BaseMcpConfig): Promise<BaseMcpConfig> {
    const serverId = domainObj.server_id;
    const standard = toStandardEntry(domainObj);
    const saved = await updateRawFile(resolveFilePath(), (text) => {
      const file = text === null ? null : locate(text);
      const member = file ? serverMember(file, serverId) : null;
      if (!file || !member) throw new Error(`MCP server '${serverId}' does not exist.`);
      const existing = serversOf(file)[serverId];
      // The transport the standard entry was built for (as `toStandardEntry` decides it).
      const transport = domainObj.transport_type === "streamable_http" ? "streamable_http" : "stdio";
      const entry = isPlainObject(existing) ? updatedEntry(existing, standard, transport) : standard;
      if (deepEqual(existing, entry)) return { text: null, result: entry };
      return { text: verified(withEntry(file, member, entry), { ...file.value, mcpServers: { ...serversOf(file), [serverId]: entry } }), result: entry };
    });
    return parseEntry(serverId, saved);
  }

  /**
   * The move to the vault: in one locked write, checks that every changed value is still plain, writes the backup,
   * and rewrites only the changed servers' entries with the references. If anything fails, the file is unchanged and no
   * backup is left.
   */
  async replaceWithReferences(changes: readonly McpReferenceChange[]): Promise<McpReferenceReplacement> {
    const filePath = resolveFilePath();
    // Set inside the locked updater; a closure assignment TypeScript does not track on a plain `let`.
    const backup: { path: string | null } = { path: null };
    let written: Record<string, unknown>;
    try {
      written = await updateRawFile(filePath, async (text) => {
        let file = locate(text ?? newFileText({}));
        const servers = { ...serversOf(file) };
        for (const { serverId, field, reference } of changes) {
          const entry = servers[serverId];
          if (!isPlainObject(entry) || !serverMember(file, serverId) || typeof storedValueAt(entry, field) !== "string") {
            throw new Error(`MCP server '${serverId}' ${field} is no longer stored as plain text in mcps.json.`);
          }
          servers[serverId] = withValueAt(entry, field, reference);
        }
        let next = file.text;
        for (const serverId of new Set(changes.map((change) => change.serverId))) {
          next = withEntry(file, serverMember(file, serverId)!, servers[serverId] as McpConfigEntry);
          file = locate(next);
        }
        backup.path = await writeBackup(filePath);
        return { text: verified(next, { ...locate(text ?? newFileText({})).value, mcpServers: servers }), result: servers };
      });
    } catch (error) {
      if (backup.path) await fs.rm(backup.path, { force: true });
      throw error;
    }
    const serverIds = [...new Set(changes.map((change) => change.serverId))];
    return {
      backupPath: backup.path as string,
      configs: serverIds.map((serverId) => parseEntry(serverId, written[serverId] as McpConfigEntry)),
    };
  }
}
