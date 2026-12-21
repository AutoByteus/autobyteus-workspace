import fs from "node:fs";
import path from "node:path";
import { appConfigProvider } from "../../../config/app-config-provider.js";
import type { ProviderRelayAccessGrant } from "../../../credential-proxy/provider-relays/provider-relay-access.js";
import { relayedNodeSettings } from "../../../credential-proxy/provider-relays/provider-relay-settings.js";
import { processNodeRelayAccess } from "../../../credential-proxy/provider-relays/provider-relay-process-access.js";

const DEFAULT_APP_SERVER_COMMAND = "codex";
const DEFAULT_APP_SERVER_ARGS = ["app-server"];
/**
 * Disable Codex's native collaboration tools on new AutoByteus app-server processes.
 * Append the config override last so it wins over user config and custom base args.
 * External AutoByteus MCP collaboration remains independently configured per thread.
 */
const AUTOBYTEUS_CONFIG_OVERRIDES = ["-c", "agents.enabled=false"];
export const DEFAULT_REQUEST_TIMEOUT_MS = 120_000;

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

/** App-server launch arguments: the default or env override, always followed by the AutoByteus config overrides. */
export const parseArgs = (): string[] => [...parseBaseArgs(), ...AUTOBYTEUS_CONFIG_OVERRIDES];

const parseBaseArgs = (): string[] => {
  const jsonArgs = process.env.CODEX_APP_SERVER_ARGS_JSON?.trim();
  if (jsonArgs) {
    try {
      const parsed = JSON.parse(jsonArgs);
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
        return parsed as string[];
      }
    } catch (error) {
      logger.warn(`Failed to parse CODEX_APP_SERVER_ARGS_JSON: ${String(error)}`);
    }
  }

  const argString = process.env.CODEX_APP_SERVER_ARGS?.trim();
  if (!argString) {
    return [...DEFAULT_APP_SERVER_ARGS];
  }
  return argString
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
};

export const resolveRequestTimeoutMs = (): number => {
  const raw = Number(process.env.CODEX_APP_SERVER_REQUEST_TIMEOUT_MS ?? DEFAULT_REQUEST_TIMEOUT_MS);
  if (!Number.isFinite(raw) || raw <= 0) {
    return DEFAULT_REQUEST_TIMEOUT_MS;
  }
  return Math.floor(raw);
};

export const resolveLaunchCommand = (): string =>
  process.env.CODEX_APP_SERVER_COMMAND?.trim() || DEFAULT_APP_SERVER_COMMAND;

/** One app-server process's arguments and environment. */
export type CodexAppServerLaunch = Readonly<{ args: string[]; env: NodeJS.ProcessEnv }>;

/** The node's own OpenAI credentials, which a relayed Codex never sees. */
const CODEX_OWN_CREDENTIAL_ENV = ["OPENAI_API_KEY", "CODEX_API_KEY"] as const;

/** The provider of a relayed app-server on its relay node's login token: the node pass as its bearer. */
const RELAY_PROVIDER_ID = "autobyteus_relay";

/** A fixed placeholder account: Codex sends it, the relay node replaces it with its own login's (P19-04). */
const PLACEHOLDER_ACCOUNT_ID = "autobyteus-relay";

const tomlString = (value: string): string => JSON.stringify(value);

/** A JWT-shaped `id_token` without a signature, naming only the placeholder account (Codex reads it for display). */
const placeholderIdToken = (): string => {
  const part = (value: object) => Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
  return `${part({ alg: "none", typ: "JWT" })}.${part({
    exp: 4_102_444_800,
    "https://api.openai.com/auth": { chatgpt_account_id: PLACEHOLDER_ACCOUNT_ID, chatgpt_plan_type: "plus" },
  })}.relay`;
};

/**
 * The placeholder Codex login (login token, autobyteus-19): Codex's own home under the server data (never the default
 * `~/.codex`, which may hold the owner's own login), whose `auth.json` holds no credential: the node pass as its access
 * token, which Codex sends to the relay as its bearer, and fixed placeholders. `last_refresh` lies far ahead so Codex
 * never tries to renew it (P19-L). Rewritten at each launch through a rename, so a running app-server never reads a
 * partial file.
 */
const writePlaceholderCodexLogin = (appDataDir: string, pass: string): string => {
  const home = path.join(appDataDir, "codex-relay-home");
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  const file = path.join(home, "auth.json");
  const staged = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(staged, JSON.stringify({
    auth_mode: "chatgpt",
    OPENAI_API_KEY: null,
    tokens: { id_token: placeholderIdToken(), access_token: pass, refresh_token: PLACEHOLDER_ACCOUNT_ID, account_id: PLACEHOLDER_ACCOUNT_ID },
    last_refresh: "2099-01-01T00:00:00Z",
  }), { mode: 0o600 });
  fs.renameSync(staged, file);
  return home;
};

/**
 * The relay access a relayed node's app-server is launched for. Elsewhere `null`, also with an API key: one app-server
 * serves runs on the sign-in and runs on a key, so there each conversation names its own provider
 * (`codex-relay-provider.ts`).
 */
const relayedNodeAccess = (): ProviderRelayAccessGrant | null =>
  relayedNodeSettings() ? processNodeRelayAccess("openai", "codex_app_server") : null;

/**
 * The app-server launch (one per working directory). Unrelayed: as configured, in the server's environment. On a
 * relayed node: without the node's own OpenAI keys. With the relay node's API key nothing else (each conversation
 * names the relay itself); with its login token the process has a custom provider on the relay: the ChatGPT login
 * (`requires_openai_auth`) on `<relay>/backend-api/codex`, plain HTTP and no WebSocket, with the placeholder login in
 * its own `CODEX_HOME`, remote compaction on, and apps and plugins off (their `ps/*` calls are not relayed). A custom
 * provider skips the built-in provider's HTTPS workspace routing (P19-05, P19-06).
 */
export const resolveCodexAppServerLaunch = (
  relay: ProviderRelayAccessGrant | null = relayedNodeAccess(),
  appDataDir: () => string = () => appConfigProvider.config.getAppDataDir(),
): CodexAppServerLaunch => {
  if (!relay) return { args: parseArgs(), env: { ...process.env } };
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of CODEX_OWN_CREDENTIAL_ENV) delete env[key];
  if (relay.relayCredentialKind === "apiKey") return { args: parseArgs(), env };
  env.CODEX_HOME = writePlaceholderCodexLogin(appDataDir(), relay.pass);
  const provider = `{name=${tomlString("AutoByteus relay")},base_url=${tomlString(`${relay.baseUrl}/backend-api/codex`)},`
    + `wire_api="responses",requires_openai_auth=true,supports_websockets=false,capabilities={remote_compaction="v2"}}`;
  return {
    args: [...parseArgs(),
      "-c", `chatgpt_base_url=${tomlString(`${relay.baseUrl}/backend-api/`)}`,
      "-c", `model_providers.${RELAY_PROVIDER_ID}=${provider}`, "-c", `model_provider=${RELAY_PROVIDER_ID}`,
      "-c", "features.apps=false", "-c", "features.plugins=false"],
    env,
  };
};
