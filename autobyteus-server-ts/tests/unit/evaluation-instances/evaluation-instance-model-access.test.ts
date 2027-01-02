import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { afterEach, describe, expect, it } from "vitest";
import {
  EvaluationInstanceModelAccess, type ModelAccessDependencies,
} from "../../../src/evaluation-instances/evaluation-instance-model-access.js";
import { TEST_ONLY_SECRET_IDS } from "../../../src/secret-management/catalog/provider-credential-catalog.js";

/** What an instance gets to reach models: the environment rules, the account for Antigravity's program, and the keys. */

const secret = (value: string) => SecretValue.fromString(value);
const folders: string[] = [];
afterEach(() => { for (const folder of folders.splice(0)) fs.rmSync(folder, { recursive: true, force: true }); });

type Launch = { accountId: string; build: (base: NodeJS.ProcessEnv) => NodeJS.ProcessEnv };
const defaultAccount: Launch = { accountId: "default", build: (base) => base };

const access = (options: {
  settings?: Record<string, string>;
  environment?: NodeJS.ProcessEnv;
  accounts?: Record<string, Launch>;
  view?: () => unknown;
  resolve?: (keyring: string) => Promise<unknown>;
  providers?: Array<{ id: string; name: string; baseUrl: string }>;
  providerKey?: (id: string) => Promise<SecretValue>;
  keyReadMs?: number;
} = {}) => new EvaluationInstanceModelAccess({
  settings: () => options.settings ?? {},
  environment: () => options.environment ?? {},
  accounts: () => ({ launchFor: (kind: string) => options.accounts?.[kind] ?? defaultAccount }) as never,
  keyrings: () => ({ view: async () => options.view!(), resolve: options.resolve! }) as never,
  customProviders: async () => options.providers ?? [],
  customProviderKey: options.providerKey ?? (async () => secret("custom-key")),
} satisfies ModelAccessDependencies, options.keyReadMs);

const input = { address: "http://127.0.0.1:4100", credential: "own_x", electron: false, antigravityProgramFile: "/instance/agy" };

describe("the environment of an evaluation instance", () => {
  it("keeps the node's environment and saved settings, without what is the app's own or a saved secret", () => {
    const { env } = access({
      settings: {
        OLLAMA_HOSTS: "http://localhost:11434", HTTPS_PROXY: "http://proxy:3128", OPENAI_API_KEY: "saved-secret",
        AUTOBYTEUS_SKILLS_PATHS: "/user/skills", DEFAULT_IMAGE_GENERATION_MODEL: "image-model", PATH: "/from/settings",
      },
      environment: {
        PATH: "/usr/bin", HOME: "/home/u", OPENAI_API_KEY: "saved-secret", DATABASE_URL: "file:app.db", DB_TYPE: "sqlite",
        AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "/user/agents", AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.6",
        AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: "1000", AUTOBYTEUS_PROVIDER_RELAY_PEER: "",
      },
    }).environment(input);

    expect(env).toEqual({
      PATH: "/usr/bin", HOME: "/home/u", OLLAMA_HOSTS: "http://localhost:11434", HTTPS_PROXY: "http://proxy:3128",
      DEFAULT_IMAGE_GENERATION_MODEL: "image-model",
      AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.6", AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: "1000",
      ENABLE_UPDATE_CHECKS: "false", AUTO_UPDATE_AGENT_PACKAGES: "false", AUTO_UPDATE_SKILL_SOURCES: "false",
      AUTO_UPDATE_AGENT_RUNTIMES: "false", PRIVATE_NETWORK_VISIBLE: "false", OWNER_RUN_NETWORK_VISIBLE: "false",
      LOCAL_NETWORK_VISIBLE: "false",
      AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:4100", AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: "own_x",
    });
  });

  it("runs the program as Node when this node runs inside Electron", () => {
    expect(access().environment({ ...input, electron: true }).env.ELECTRON_RUN_AS_NODE).toBe("1");
  });

  it("applies the account in use of Claude, Codex and Grok", () => {
    const accounts = {
      claude_agent_sdk: { accountId: "work", build: (base: NodeJS.ProcessEnv) => {
        const { ANTHROPIC_API_KEY: _removed, ...rest } = base;
        return { ...rest, CLAUDE_CONFIG_DIR: "/accounts/claude" };
      } },
      codex_app_server: { accountId: "work", build: (base: NodeJS.ProcessEnv) => ({ ...base, CODEX_HOME: "/accounts/codex" }) },
    };
    const { env } = access({ environment: { ANTHROPIC_API_KEY: "from-shell" }, accounts }).environment(input);
    expect(env.CLAUDE_CONFIG_DIR).toBe("/accounts/claude");
    expect(env.CODEX_HOME).toBe("/accounts/codex");
    expect(env).not.toHaveProperty("ANTHROPIC_API_KEY");
  });

  it("leaves Antigravity's program as this node has it with the default account", () => {
    const answer = access({ environment: { ANTIGRAVITY_CLI_COMMAND: "/opt/agy", HOME: "/home/u" } }).environment(input);
    expect(answer.env.ANTIGRAVITY_CLI_COMMAND).toBe("/opt/agy");
    expect(answer.antigravityScript).toBeNull();
    expect(answer.antigravityCommand).toBeNull();
  });

  it("gives an added Antigravity account to Antigravity's program alone, through a program file", () => {
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-agy-test-"));
    folders.push(temporary);
    const stand = path.join(temporary, "it's agy");
    fs.writeFileSync(stand, "#!/bin/sh\necho \"HOME=$HOME BASH_ENV=$BASH_ENV KEY=${GEMINI_API_KEY-unset} ARGS=$*\"\n", { mode: 0o700 });
    const base = { ANTIGRAVITY_CLI_COMMAND: stand, HOME: "/home/u", GEMINI_API_KEY: "shell-key", PATH: "/usr/bin:/bin" };
    const antigravity_cli = { accountId: "second", build: (env: NodeJS.ProcessEnv) => {
      const { GEMINI_API_KEY: _removed, ...rest } = env;
      return { ...rest, HOME: "/accounts/it's mine", BASH_ENV: "/accounts/bash-env" };
    } };

    const answer = access({ environment: base, accounts: { antigravity_cli } }).environment(input);

    expect(answer.env.ANTIGRAVITY_CLI_COMMAND).toBe("/instance/agy");
    // The sandbox has to open it: in the environment that name means the instance's own script.
    expect(answer.antigravityCommand).toBe(stand);
    expect(answer.env.HOME).toBe("/home/u");
    expect(answer.env.GEMINI_API_KEY).toBe("shell-key");
    const program = path.join(temporary, "program");
    fs.writeFileSync(program, answer.antigravityScript!, { mode: 0o700 });
    const ran = spawnSync(program, ["--print", "two words"], { encoding: "utf8", env: answer.env });
    expect(ran.stdout.trim()).toBe("HOME=/accounts/it's mine BASH_ENV=/accounts/bash-env KEY=unset ARGS=--print two words");
  });
});

describe("the keys an evaluation instance gets", () => {
  const ring = (id: string, inUse: string | null, choice?: string | null) => ({ id, inUse, organizations: [], ...(choice === undefined ? {} : { choice }) });
  const resolved = async (keyring: string) => ({ keyring, organizationId: "k", label: `label of ${keyring}`, value: secret(`value of ${keyring}`) });
  const own = (keyrings: unknown[]) => () => ({ vault: { kind: "own", state: "READY" }, keyrings });

  it("copies the keyrings with a key in use and the custom providers, never the keys of our live tests", async () => {
    const answer = await access({
      view: own([
        ring("provider.openai.api-key", "a"), ring("provider.xai.api-key", null),
        ring("provider.anthropic.api-key", null, "chosen"), ...Object.values(TEST_ONLY_SECRET_IDS).map((id) => ring(id, "test")),
      ]),
      resolve: resolved,
      providers: [{ id: "p1", name: "My provider", baseUrl: "http://localhost:9" }],
    }).keys();

    expect(answer.keys.map((key) => key.keyring)).toEqual(["provider.openai.api-key", "provider.anthropic.api-key"]);
    expect(answer.keys[0]).toMatchObject({ name: "OpenAI", label: "label of provider.openai.api-key" });
    expect(answer.keys[0]!.value.revealToTrustedConsumer()).toBe("value of provider.openai.api-key");
    expect(answer.providers).toEqual([{ name: "My provider", baseUrl: "http://localhost:9", apiKey: expect.any(SecretValue) }]);
    expect(answer.notCopied).toEqual([]);
  });

  it("names what can't be read, and what does not answer in time, without failing", async () => {
    const answer = await access({
      view: own([ring("provider.openai.api-key", "a"), ring("provider.mistral.api-key", "b")]),
      resolve: (keyring) => keyring === "provider.openai.api-key" ? Promise.reject(new Error("broken")) : new Promise(() => undefined),
      providers: [{ id: "p1", name: "My provider", baseUrl: "http://localhost:9" }],
      providerKey: async () => { throw new Error("no key"); },
      keyReadMs: 100,
    }).keys();

    expect(answer.keys).toEqual([]);
    expect(answer.providers).toEqual([]);
    expect(answer.notCopied).toEqual(expect.arrayContaining([
      { key: "OpenAI", reason: "It could not be read." },
      { key: "Mistral", reason: "It could not be read within 0.1 seconds." },
      { key: "My provider", reason: "It could not be read." },
    ]));
    expect(answer.notCopied).toHaveLength(3);
  });

  it("names the node whose keys it takes when that node can't be reached", async () => {
    const answer = await access({
      view: () => ({ vault: { kind: "connected", name: "Home server", state: "NOT_REACHABLE" }, keyrings: [] }),
      resolve: resolved,
    }).keys();
    expect(answer.notCopied).toEqual([
      { key: "The keys of Home server", reason: "Home server can't be reached or refuses this node." },
    ]);
  });
});
