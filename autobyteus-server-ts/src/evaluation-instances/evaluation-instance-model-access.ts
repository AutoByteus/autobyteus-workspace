import os from "node:os";
import { AUTOBYTEUS_COMPACTION_TRIGGER_RATIO } from "autobyteus-ts/memory/compaction/compaction-runtime-settings.js";
import { keyProblemOfError, keyProblemText, keyringName } from "autobyteus-ts/secrets/key-problem.js";
import type { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import type { CustomLlmProviderRecord } from "autobyteus-ts/llm/custom-llm-provider-config.js";
import { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { RuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import type { NodeKeyrings } from "../secret-management/keyrings/node-keyrings.js";
import { TEST_ONLY_SECRET_IDS } from "../secret-management/catalog/provider-credential-catalog.js";
import { ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY, isSensitiveSettingName } from "../services/server-setting-secret-names.js";
import { AUTO_UPDATE_SETTING_KEYS, UPDATE_CHECKS_SETTING_KEY } from "../update-notifications/domain/settings.js";
import {
  LOCAL_NETWORK_VISIBLE_SETTING, OWNER_RUN_NETWORK_VISIBLE_SETTING, PRIVATE_NETWORK_VISIBLE_SETTING,
} from "../private-network/node-visibility.js";
import { EVALUATION_INSTANCE_LIMITS, type KeyNotCopied } from "./evaluation-instance-calls.js";
import { shellWord } from "./evaluation-instance-folder.js";

/**
 * What an evaluation instance gets to reach models (autobyteus-927): this node's environment without what is the app's
 * own, the runtime accounts in use, the keys in use and the custom providers. Read only.
 */

export type ModelKey = Readonly<{
  keyring: string; name: string; label: string; value: SecretValue; baseUrl?: string; servingConfig?: string;
}>;
export type ModelProvider = Readonly<{ name: string; baseUrl: string; apiKey: SecretValue }>;
export type ModelKeys = Readonly<{
  keys: readonly ModelKey[]; providers: readonly ModelProvider[]; notCopied: readonly KeyNotCopied[];
}>;

export type ModelEnvironment = Readonly<{
  env: NodeJS.ProcessEnv;
  /** The `agy` program of an added Antigravity account; `null` with the default account. */
  antigravityScript: string | null;
  /** The home Antigravity's program works in. */
  antigravityHome: string;
}>;

export type ModelAccessDependencies = Readonly<{
  /** Looked up per start: the vault opens after the composition. */
  keyrings: () => Pick<NodeKeyrings, "view" | "resolve">;
  customProviders: () => Promise<readonly Pick<CustomLlmProviderRecord, "id" | "name" | "baseUrl">[]>;
  customProviderKey: (providerId: string) => Promise<SecretValue>;
  accounts: () => Pick<RuntimeAccounts, "launchFor">;
  /** This node's settings file as saved now. */
  settings: () => Record<string, string>;
  environment: () => NodeJS.ProcessEnv;
}>;

/** The app's own names an instance keeps: they decide how an agent on the AutoByteus runtime keeps its conversation short. */
const KEPT_APP_NAMES: ReadonlySet<string> = new Set([AUTOBYTEUS_COMPACTION_TRIGGER_RATIO, ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY]);
const APP_NAME_PREFIX = "AUTOBYTEUS_";
/** A name a shell script can set and unset. */
const SHELL_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TEST_KEYRINGS: ReadonlySet<string> = new Set(Object.values(TEST_ONLY_SECRET_IDS));

class KeyReadExpired extends Error {}

const readFailure = (error: unknown, limitMs: number): string => {
  if (error instanceof KeyReadExpired) return `It could not be read within ${limitMs / 1000} seconds.`;
  const problem = keyProblemOfError(error);
  return problem ? keyProblemText(problem) : "It could not be read.";
};

/** The script that gives Antigravity's program alone what its account needs, then runs it. */
const antigravityScript = (command: string, base: NodeJS.ProcessEnv, built: NodeJS.ProcessEnv): string => [
  "#!/bin/sh",
  ...Object.keys(base).filter((name) => built[name] === undefined && SHELL_NAME.test(name)).map((name) => `unset ${name}`),
  ...Object.entries(built).flatMap(([name, value]) =>
    value !== undefined && value !== base[name] && SHELL_NAME.test(name) ? [`export ${name}=${shellWord(value)}`] : []),
  `exec ${shellWord(command)} "$@"`,
  "",
].join("\n");

export class EvaluationInstanceModelAccess {
  constructor(private readonly dependencies: ModelAccessDependencies, private readonly keyReadMs: number = EVALUATION_INSTANCE_LIMITS.keyReadMs) {}

  /** The environment of the instance's server; the last step wins. */
  environment(input: Readonly<{
    address: string; credential: string; electron: boolean; antigravityProgramFile: string;
  }>): ModelEnvironment {
    const settings = this.dependencies.settings();
    let env: NodeJS.ProcessEnv = { ...settings, ...this.dependencies.environment() };
    for (const name of Object.keys(env)) {
      if (name.startsWith(APP_NAME_PREFIX) && !KEPT_APP_NAMES.has(name)) delete env[name];
    }
    delete env.DATABASE_URL;
    delete env.DB_TYPE;
    for (const name of Object.keys(settings)) if (isSensitiveSettingName(name)) delete env[name];

    const accounts = this.dependencies.accounts();
    for (const kind of [RuntimeKind.CLAUDE_AGENT_SDK, RuntimeKind.CODEX_APP_SERVER, RuntimeKind.GROK_BUILD]) {
      env = accounts.launchFor(kind).build(env);
    }
    const antigravity = accounts.launchFor(RuntimeKind.ANTIGRAVITY_CLI);
    let script: string | null = null;
    let antigravityHome = env.HOME?.trim() || os.homedir();
    if (antigravity.accountId !== "default") {
      const built = antigravity.build(env);
      script = antigravityScript(env.ANTIGRAVITY_CLI_COMMAND?.trim() || "agy", env, built);
      antigravityHome = built.HOME ?? antigravityHome;
      env.ANTIGRAVITY_CLI_COMMAND = input.antigravityProgramFile;
    }

    for (const name of [UPDATE_CHECKS_SETTING_KEY, ...Object.values(AUTO_UPDATE_SETTING_KEYS)]) env[name] = "false";
    for (const name of [PRIVATE_NETWORK_VISIBLE_SETTING, OWNER_RUN_NETWORK_VISIBLE_SETTING, LOCAL_NETWORK_VISIBLE_SETTING]) {
      env[name] = "false";
    }
    env.AUTOBYTEUS_SERVER_HOST = input.address;
    env.AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL = input.credential;
    if (input.electron) env.ELECTRON_RUN_AS_NODE = "1";
    return { env, antigravityScript: script, antigravityHome };
  }

  /** The keys in use and the custom providers, read all at once within one limit; what can't be read is named. */
  async keys(): Promise<ModelKeys> {
    const notCopied: KeyNotCopied[] = [];
    let expire!: () => void;
    const expired = new Promise<never>((_resolve, reject) => { expire = () => reject(new KeyReadExpired()); });
    expired.catch(() => undefined);
    const timer = setTimeout(expire, this.keyReadMs);
    const within = <T>(work: Promise<T>): Promise<T> => Promise.race([work, expired]);
    try {
      const [keys, providers] = await Promise.all([this.keyringKeys(within, notCopied), this.providerKeys(within, notCopied)]);
      return { keys, providers, notCopied };
    } finally {
      clearTimeout(timer);
    }
  }

  private async keyringKeys(within: <T>(work: Promise<T>) => Promise<T>, notCopied: KeyNotCopied[]): Promise<ModelKey[]> {
    let view: Awaited<ReturnType<NodeKeyrings["view"]>>;
    try { view = await within(this.dependencies.keyrings().view()); }
    catch (error) { notCopied.push({ key: "The Key Vault", reason: readFailure(error, this.keyReadMs) }); return []; }
    const inUse = view.keyrings.filter((ring) =>
      !TEST_KEYRINGS.has(ring.id) && Boolean(("choice" in ring ? ring.choice : null) ?? ring.inUse));
    if (view.vault.kind === "connected" && view.vault.state !== "READY" && !inUse.length) {
      notCopied.push({ key: `The keys of ${view.vault.name}`, reason: `${view.vault.name} can't be reached or refuses this node.` });
    }
    const read = await Promise.all(inUse.map(async ({ id }): Promise<ModelKey[]> => {
      try {
        const { label, value, baseUrl, servingConfig } = await within(this.dependencies.keyrings().resolve(id));
        return [{ keyring: id, name: keyringName(id), label, value, baseUrl, servingConfig }];
      } catch (error) {
        notCopied.push({ key: keyringName(id), reason: readFailure(error, this.keyReadMs) });
        return [];
      }
    }));
    return read.flat();
  }

  private async providerKeys(within: <T>(work: Promise<T>) => Promise<T>, notCopied: KeyNotCopied[]): Promise<ModelProvider[]> {
    let providers: Awaited<ReturnType<ModelAccessDependencies["customProviders"]>>;
    try { providers = await within(this.dependencies.customProviders()); }
    catch (error) { notCopied.push({ key: "Custom providers", reason: readFailure(error, this.keyReadMs) }); return []; }
    const read = await Promise.all(providers.map(async ({ id, name, baseUrl }): Promise<ModelProvider[]> => {
      try { return [{ name, baseUrl, apiKey: await within(this.dependencies.customProviderKey(id)) }]; }
      catch (error) { notCopied.push({ key: name, reason: readFailure(error, this.keyReadMs) }); return []; }
    }));
    return read.flat();
  }
}
