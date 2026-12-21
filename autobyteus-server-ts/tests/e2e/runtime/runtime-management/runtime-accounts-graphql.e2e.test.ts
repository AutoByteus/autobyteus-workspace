/**
 * #498: Settings on a real HTTP node, scripted CLIs and synthetic sign-ins only.
 * From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { checkShareable } from "../../../../src/computers/computer-folder-refusals.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "accounts-498", grokInstalled: true });
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
let server: FastifyInstance;
let sources: ReturnType<typeof installVendorSourceStub>;
let client: ReturnType<typeof createGraphqlClient>;
let closeKeys: (() => Promise<void>) | undefined;

const providers = [
  { kind: "codex_app_server", cli: "codex", store: "sessions", home: process.env.CODEX_HOME!, instruction: "AGENTS.md" },
  { kind: "claude_agent_sdk", cli: "claude", store: "projects", home: process.env.CLAUDE_CONFIG_DIR!, instruction: "CLAUDE.md" },
  { kind: "grok_build", cli: "grok" },
  ...process.platform === "darwin" ? [{ kind: "antigravity_cli", cli: "agy",
    store: ".gemini/antigravity-cli/conversations", home: fake.root, instruction: undefined }] : [],
];

beforeAll(async () => {
  fs.writeFileSync(path.join(fake.dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\nENABLE_UPDATE_CHECKS=false\n");
  for (const { cli, home, instruction } of providers) {
    states.set(cli + "-account", "signedIn");
    if (home && instruction) {
      fs.mkdirSync(path.join(home, "skills"), { recursive: true });
      fs.writeFileSync(path.join(home, "skills", "fixture"), "user skill");
      fs.writeFileSync(path.join(home, instruction), "user instruction");
      fs.writeFileSync(path.join(home, cli === "codex" ? "config.toml" : "settings.json"), cli === "codex" ? "# setting" : "{}");
    }
  }
  appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
  closeKeys = await openFixtureKeyrings();
  sources = installVendorSourceStub();
  const started = await startStudioE2eRuntimeServer("127.0.0.1");
  server = started.fastify;
  client = createGraphqlClient(started.mainUrl, sources.realFetch);
  await recheck();
});

async function recheck() {
  const before = await client.rows();
  expect(await client.mutate("checkAgentRuntimes")).toEqual({ data: { checkAgentRuntimes: true } });
  await until(async () => {
    const rows = await client.rows();
    return providers.every(({ kind }) => rows[kind]!.checkedAt !== before[kind]!.checkedAt);
  }, "account readings finished", 60_000);
}

afterAll(async () => {
  try {
    await server?.close();
    await closeKeys?.();
  } finally {
    sources?.restore();
    vi.unstubAllEnvs();
    await fake.dispose();
  }
});

it.each(providers)("isolates $cli sign-in, Use, shared history and logout", async ({ kind, cli, store, home, instruction }) => {
  const row = async () => (await client.rows())[kind]!;
  const action = async (verb: "add" | "rename" | "use" | "remove", id?: string, label?: string) => {
    const args = { runtimeKind: kind, ...(id && { accountId: id }), ...(label !== undefined && { label }) };
    const keys = Object.keys(args);
    const response = await client.post(`mutation(${keys.map(k => "$" + k + ": String!").join(",")}) {
      result: ${verb}AgentRuntimeAccount(${keys.map(k => k + ": $" + k).join(",")}) { code accountId workingOnPreviousAccount }
    }`, args);
    expect(response.errors).toBeUndefined();
    return response.data.result as { code: string | null; accountId: string | null; workingOnPreviousAccount: number | null };
  };

  expect((await row()).accounts).toMatchObject([{ id: "default", active: true, state: "SIGNED_IN" }]);
  expect((await action("add", undefined, " ")).code).toBe("ACCOUNT_LABEL_REFUSED");
  if (home && store) expect(fs.existsSync(path.join(home, store))).toBe(false);
  const added = await action("add", undefined, "Work");
  expect(added.code).toBeNull();
  const id = added.accountId!;
  expect(id).toMatch(/^[a-f0-9-]{36}$/);
  expect((await action("add", undefined, " work ")).code).toBe("ACCOUNT_LABEL_REFUSED");
  const folder = path.join(fake.dataDir, "runtime-accounts", kind, id);
  expect(fs.statSync(folder).mode & 0o777).toBe(0o700);
  await expect(checkShareable(folder, { appDataDir: fake.dataDir, testCredentialsDir: null })).rejects.toMatchObject({ reason: "appData" });
  const accounts = (await row()).accounts;
  expect(accounts).toMatchObject([
    { id: "default", active: true, state: "SIGNED_IN", usage: { state: "read" } },
    { id, label: "Work", active: false, state: "SIGNED_OUT", usage: { limits: [] } },
  ]);
  expect((await action("use", id)).code).toBe("ACCOUNT_NOT_SIGNED_IN");
  expect((await row()).accounts[0]!.active).toBe(true);
  if (cli === "claude" || cli === "agy") {
    const command = accounts[1]!.signInCommand!;
    expect(command).toBe(cli === "claude" ? `CLAUDE_CONFIG_DIR="${folder}" claude auth login` : `HOME="${folder}" agy login`);
    expect(folder).toMatch(/^[/a-zA-Z0-9._ -]+$/);
    // Run only the expected command, with the two names bound exclusively to our stand-ins.
    execFileSync("/bin/sh", ["-c", command], { env: { PATH: fake.binDir + ":" + path.dirname(process.execPath),
      HOME: fake.root, FAKE_RUNTIME_STATE_DIR: fake.stateDir } });
    await recheck();
  } else {
    expect(accounts[1]!.signInCommand).toBeNull();
    expect(await client.mutate("startAgentRuntimeSignIn", kind, id)).toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
    expect((await row()).operation).toMatchObject({ kind: "SIGN_IN", accountId: id, state: "RUNNING" });
    states.set(cli + "-login", "complete");
    await until(async () => (await row()).operation === null, cli + " login finished");
  }
  const key = cli + "-account-" + id;
  expect(states.read(key)).toBe("signedIn");
  expect((await row()).accounts[1]).toMatchObject({ state: "SIGNED_IN", usage: { state: "read" } });
  if (cli === "codex") {
    states.set(key, "error");
    await recheck();
    expect((await row()).accounts).toMatchObject([{ active: true, state: "SIGNED_IN" }, { id, state: "UNKNOWN" }]);
    states.set(key, "signedIn");
    await recheck();
  }
  expect(await action("use", id)).toMatchObject({ code: null, workingOnPreviousAccount: 0 });
  expect((await row()).accounts.filter(a => a.active).map(a => a.id)).toEqual([id]);
  expect((await action("remove", id)).code).toBe("ACCOUNT_IS_ACTIVE");
  expect((await action("rename", id, "Studio")).code).toBeNull();
  expect((await row()).accounts[1]!.label).toBe("Studio");
  if (instruction && home) {
    for (const file of [instruction, "skills/fixture", cli === "codex" ? "config.toml" : "settings.json"]) {
      expect(fs.realpathSync(path.join(folder, file))).toBe(fs.realpathSync(path.join(home, file)));
    }
  }
  // Stand in for a first vendor write. A Default-side read must still work after unlinking Work.
  const history = home && store ? path.join(home, store, "turn") : null;
  if (store) fs.writeFileSync(path.join(folder, store, "turn"), "prior message");
  expect((await action("use", "default")).code).toBeNull();
  if (history) expect(fs.readFileSync(history, "utf8")).toBe("prior message");
  expect((await action("remove", id)).code).toBeNull();
  expect(states.read(key)).toBe("signedOut");
  expect(states.read(cli + "-account")).toBe("signedIn");
  expect(fs.existsSync(folder)).toBe(false);
  expect((await row()).accounts).toMatchObject([{ id: "default", active: true, state: "SIGNED_IN" }]);
  if (history) expect(fs.readFileSync(history, "utf8")).toBe("prior message");
  const metadata = path.join(fake.dataDir, "runtime-accounts", "accounts.json");
  expect(fs.statSync(metadata).mode & 0o777).toBe(0o600);
  expect(states.emittedSecrets()).toContain("FAKE-SECRET-logout");
  expect(client.responses.join("") + fs.readFileSync(metadata, "utf8")).not.toContain("FAKE-SECRET");
}, 120_000);
