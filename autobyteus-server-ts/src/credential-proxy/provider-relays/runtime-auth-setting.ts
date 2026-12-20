import { appConfigProvider } from "../../config/app-config-provider.js";

/** C9: what a runtime calls its provider with, the runtime's own sign-in or the Key Vault's key in use. */
export type RuntimeAuthChoice = "sign-in" | "api-key";

/** The runtimes whose owner chooses; DeepSeek Harness always uses a key. */
export type RuntimeWithAuthChoice = "claude_agent_sdk" | "codex_app_server" | "grok_build" | "antigravity_cli";

/** The server setting of each runtime, written by its row in Settings → Agent Runtimes. */
export const RUNTIME_AUTH_SETTINGS: Readonly<Record<RuntimeWithAuthChoice, string>> = Object.freeze({
  claude_agent_sdk: "AUTOBYTEUS_CLAUDE_AUTH",
  codex_app_server: "AUTOBYTEUS_CODEX_AUTH",
  grok_build: "AUTOBYTEUS_GROK_AUTH",
  antigravity_cli: "AUTOBYTEUS_ANTIGRAVITY_AUTH",
});

const RUNTIME_NAMES: Readonly<Record<RuntimeWithAuthChoice, string>> = Object.freeze({
  claude_agent_sdk: "Claude Agent SDK", codex_app_server: "Codex", grok_build: "Grok Build", antigravity_cli: "Antigravity",
});

/** Each setting with its line in the description of the server's settings. */
export const RUNTIME_AUTH_SETTING_DESCRIPTIONS: ReadonlyMap<string, string> = new Map(
  (Object.keys(RUNTIME_AUTH_SETTINGS) as RuntimeWithAuthChoice[]).map((kind) => [
    RUNTIME_AUTH_SETTINGS[kind],
    `What ${RUNTIME_NAMES[kind]} uses on this node: sign-in (its own sign-in, the default) or api-key (the key in use in the Key Vault). Applies to the next run.`,
  ]),
);

export const hasRuntimeAuthChoice = (runtimeKind: string): runtimeKind is RuntimeWithAuthChoice =>
  Object.hasOwn(RUNTIME_AUTH_SETTINGS, runtimeKind);

/** Read whenever a run starts, so a change applies to the next run. */
export const runtimeAuthChoice = (
  runtimeKind: RuntimeWithAuthChoice,
  read: (setting: string) => string | undefined = (setting) => appConfigProvider.config.get(setting),
): RuntimeAuthChoice =>
  (read(RUNTIME_AUTH_SETTINGS[runtimeKind]) ?? "").trim().toLowerCase() === "api-key" ? "api-key" : "sign-in";

/** Save-time check of one of the four settings. */
export const normalizeRuntimeAuthForPersistence = (raw: string): [true, string] | [false, string] => {
  const value = raw.trim().toLowerCase();
  return value === "sign-in" || value === "api-key" ? [true, value] : [false, "The value must be sign-in or api-key."];
};
