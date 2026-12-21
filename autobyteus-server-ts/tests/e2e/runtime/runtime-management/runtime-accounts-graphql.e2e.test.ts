/**
 * #498: Settings on a real HTTP node, scripted CLIs and synthetic sign-ins only.
 * From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import WebSocket from "ws";
import { agentStreamFramesOf, waitConnected, type AgentStreamFrame } from "../../helpers/agent-stream-frames.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import fs from "node:fs";
import path from "node:path";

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
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
let baseUrl: URL;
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
  states.set("interactive", "yes");
  appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
  closeKeys = await openFixtureKeyrings();
  sources = installVendorSourceStub();
  const started = await startStudioE2eRuntimeServer("127.0.0.1");
  baseUrl = started.mainUrl;
  server = started.fastify;
  client = createGraphqlClient(started.mainUrl, sources.realFetch);
  await recheck();
});

async function recheck() {
  const before = await client.rows();
  expect(await client.mutate("checkAgentRuntimes")).toEqual({ data: { checkAgentRuntimes: true } });
  await until(async () => {
    const rows = await client.rows();
    return providers.every(({ kind }) => !rows[kind]!.checkInProgress && rows[kind]!.checkedAt !== before[kind]!.checkedAt);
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

const actionsFor = (kind: string) => async (verb: "add" | "use" | "remove", id?: string) => {
  const args = { runtimeKind: kind, ...(id && { accountId: id }) };
  const keys = Object.keys(args);
  const response = await client.post(`mutation(${keys.map(k => "$" + k + ": String!").join(",")}) {
    result: ${verb}AgentRuntimeAccount(${keys.map(k => k + ": $" + k).join(",")}) { code accountId workingOnPreviousAccount }
  }`, args);
  expect(response.errors).toBeUndefined();
  return response.data.result as { code: string | null; accountId: string | null; workingOnPreviousAccount: number | null };
};

function attach(kind: string) {
  const url = new URL("/ws/agent-runtimes/" + kind + "/sign-in", baseUrl.href.replace(/^http/, "ws"));
  const socket = new WebSocket(url);
  const result = { socket, text: "", ended: false };
  socket.on("message", data => {
    const frame = JSON.parse(String(data));
    if (frame.type === "output") result.text += Buffer.from(frame.data, "base64").toString();
    if (frame.type === "ended") result.ended = true;
  });
  return result;
}

async function login(kind: string, accountId: string | null = null, outcome = "added") {
  const row = async () => (await client.rows())[kind]!;
  if (accountId === null) expect(await actionsFor(kind)("add")).toMatchObject({ code: null, accountId: null });
  else expect(await client.mutate("startAgentRuntimeSignIn", kind, accountId))
    .toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
  expect((await row()).operation).toMatchObject({ kind: "SIGN_IN", state: "RUNNING", accountId });
  const first = attach(kind);
  try {
    await until(() => first.text.includes("FAKE-SECRET-pty-prompt"), "interactive prompt");
    first.socket.send(JSON.stringify({ type: "resize", cols: 97, rows: 35 }));
    await until(() => first.text.includes("size:97x35"), "resize reached program");
  } finally { first.socket.close(); }
  const second = attach(kind);
  const observer = attach(kind);
  try {
    await until(() => [second, observer].every(w => w.text.includes(first.text)), "reattach and replay");
    second.socket.send(JSON.stringify({ type: "input", data: Buffer.from("FAKE-SECRET-input\r").toString("base64") }));
    await until(() => second.ended && observer.ended, "terminal ended");
    for (const w of [second, observer]) expect(w.text).toContain("login finished");
  } finally {
    second.socket.close();
    observer.socket.close();
  }
  await until(async () => (await row()).operation?.state !== "RUNNING", "login checked");
  const op = (await row()).operation;
  expect(op).toMatchObject({ state: "FINISHED", outcome });
  return op!.outcomeAccountId!;
}

it.each(providers)("isolates $cli PTY sign-in, Use, shared history and logout", async ({ kind, cli, store, home, instruction }) => {
  const row = async () => (await client.rows())[kind]!;
  const action = actionsFor(kind);
  const own = { id: "default", own: true, active: true, state: "SIGNED_IN", email: cli + "-own@example.invalid" };
  expect(await row()).toMatchObject({ accountsMode: "SEVERAL", accounts: [own] });
  expect((await action("remove", "default")).code).toBe("ACCOUNT_IS_DEFAULT");
  if (home && store) expect(fs.existsSync(path.join(home, store))).toBe(false);
  const id = await login(kind);
  expect(id).toMatch(/^[a-f0-9-]{36}$/);
  const folder = path.join(fake.dataDir, "agent-runtime-accounts", kind, id);
  expect(fs.statSync(folder).mode & 0o777).toBe(0o700);
  await expect(checkShareable(folder, { appDataDir: fake.dataDir, testCredentialsDir: null })).rejects.toMatchObject({ reason: "appData" });
  const email = cli + "-added@example.invalid";
  expect((await row()).accounts).toMatchObject([own, { id, own: false, active: false, state: "SIGNED_IN", email }]);
  expect(await login(kind, null, "alreadyListed")).toBe(id);
  expect(fs.readdirSync(path.dirname(folder))).toEqual([id]);
  const key = cli + "-account-" + id;
  expect(states.read(key)).toBe("signedIn");
  states.set(key, "signedOut");
  expect((await action("use", id)).code).toBe("ACCOUNT_NOT_SIGNED_IN");
  expect((await row()).accounts).toMatchObject([own, { id, active: false, state: "SIGNED_OUT", email }]);
  expect(await login(kind, id, "signedIn")).toBe(id);
  if (cli === "codex") {
    states.set(key, "error");
    expect((await action("use", id)).code).toBe("ACCOUNT_SIGN_IN_UNREADABLE");
    expect((await row()).accounts).toMatchObject([own, { id, state: "UNKNOWN", email }]);
    states.set(key, "signedIn");
  }
  expect(await action("use", id)).toMatchObject({ code: null, workingOnPreviousAccount: 0 });
  expect((await row()).accounts.filter(a => a.active).map(a => a.id)).toEqual([id]);
  expect((await action("remove", id)).code).toBe("ACCOUNT_IS_ACTIVE");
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
  const metadata = path.join(fake.dataDir, "agent-runtime-accounts", "accounts.json");
  expect(fs.statSync(metadata).mode & 0o777).toBe(0o600);
  expect(states.emittedSecrets()).toContain("FAKE-SECRET-logout");
  expect(client.responses.join("") + fs.readFileSync(metadata, "utf8")).not.toContain("FAKE-SECRET");
}, 120_000);

it("a busy turn keeps its limit identity; Continue moves the thread, expiry never moves it", async () => {
  const kind = "codex_app_server";
  const action = actionsFor(kind);
  const id = await login(kind);
  states.set("codex-track-accounts", "yes");
  states.set("codex-turn", "holdLimit");
  await recheck();
  expect((await action("use", id)).code).toBeNull();
  const workspace = path.join(fake.root, "workspace");
  fs.mkdirSync(workspace);
  const definition = await client.post("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", {
    input: { name: "Account test", role: "assistant", instructions: "Help.", description: "Test", toolNames: [] },
  });
  expect(definition.errors).toBeUndefined();
  const created = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", {
    input: { agentDefinitionId: definition.data.createAgentDefinition.id, workspaceRootPath: workspace,
      runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true },
  });
  expect(created.errors).toBeUndefined();
  const run = created.data.createAgentRun;
  expect(run.success, run.message).toBe(true);
  const socket = new WebSocket(new URL("/ws/agent/" + run.runId, baseUrl.href.replace(/^http/, "ws")));
  const frames: AgentStreamFrame[] = [];
  socket.on("message", data => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  const turns = () => (states.read("turns.jsonl") ?? "").split("\n").filter(Boolean).map(line => JSON.parse(line));
  const send = (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: run.runId, content });
  try {
    await waitConnected(frames);
    send("Find my parcel");
    await until(() => turns().length > 0, "Work turn in progress");
    const first = turns()[0];
    expect(first).toMatchObject({ account: id, text: expect.stringContaining("Find my parcel") });
    expect(await action("use", "default")).toMatchObject({ code: null, workingOnPreviousAccount: 1 });
    expect((await action("remove", id)).code).toBe("ACCOUNT_HAS_WORKING_AGENTS");
    expect(states.read("codex-account-" + id)).toBe("signedIn");
    states.set("release-limit", "complete");
    const failure = () => frames.find(f => f.type === "TURN_FAILED")?.payload;
    await until(() => !!failure(), "Work limit card");
    const identities = async () => {
      const result = await client.post(`query { agentRuntimeAccountIdentities(runtimeKind: "codex_app_server") {
        identityId active email signedOut
      }}`);
      expect(result.errors).toBeUndefined();
      return result.data.agentRuntimeAccountIdentities;
    };
    const identity = failure()!.account_identity_id;
    expect(identity).toMatch(/^[a-f0-9-]{36}$/);
    expect(identity).not.toBe(id);
    expect(failure()).toMatchObject({ error_kind: "usage_limit" });
    expect(await identities()).toContainEqual({ identityId: identity, active: false, email: "codex-added@example.invalid", signedOut: false });
    states.set("codex-turn", "complete");
    socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: failure()!.turn_id, switch_to: null } }));
    const answer = () => frames.find(f => f.type === "CONTINUE_TURN_RESULT")?.payload;
    await until(() => !!answer(), "Continue accepted");
    expect(answer()!.outcome).toBe("accepted");
    await until(() => turns().length >= 2, "Continue reaches Codex");
    expect(turns()[1]).toMatchObject({ account: "default", threadId: first.threadId,
      text: expect.stringContaining("Continue the task where it was left off.") });
    const idle = () => frames.filter(f => f.type === "AGENT_STATUS").at(-1)?.payload.status === "idle";
    await until(idle, "Default turn idle");
    expect(await action("use", id)).toMatchObject({ code: null, workingOnPreviousAccount: 0 });
    send("Check the tracking");
    await until(() => turns().length >= 3 && idle(), "return to Work");
    expect(turns()[2]).toMatchObject({ account: id, threadId: first.threadId, text: expect.stringContaining("Check the tracking") });
    states.set("codex-turn", "expire");
    send("Check delivery");
    const expired = () => frames.find(f => f.type === "TURN_FAILED" && f.payload.code === "RUNTIME_NOT_SIGNED_IN");
    await until(() => !!expired(), "signed-out failure");
    expect(expired()!.payload.account_identity_id).toBe(identity);
    expect(expired()!.payload.message).toContain("Settings → Agent Runtimes");
    expect(expired()!.payload.message).not.toContain("runtime-accounts/");
    expect(turns()[3].account).toBe(id);
    await recheck();
    expect((await client.rows())[kind]!.accounts[1]).toMatchObject({ id, active: true, state: "SIGNED_OUT" });
    states.set("codex-turn", "complete");
    expect((await action("use", "default")).code).toBeNull();
    expect((await action("remove", id)).code).toBeNull();
    send("Check again");
    await until(() => turns().length >= 5 && idle(), "post-removal turn");
    expect(turns()[4]).toMatchObject({ account: "default", threadId: first.threadId, text: expect.stringContaining("Check again") });
    expect(turns()).toHaveLength(5);
    const history = await client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: run.runId });
    expect(history.errors).toBeUndefined();
    const stored = history.data.agentRunHistoryPage.frames as AgentStreamFrame[];
    expect(stored.find(f => f.type === "TURN_FAILED" && f.payload.turn_id === failure()!.turn_id)?.payload)
      .toMatchObject({ account_identity_id: identity });
    expect(JSON.stringify([stored, frames])).not.toMatch(/@example\.invalid|FAKE-SECRET|runtime-accounts\//);
    expect(await identities()).not.toContainEqual(expect.objectContaining({ identityId: identity }));
    expect(states.read("codex-thread-start-instructions.jsonl")).not.toContain("runtime-accounts/");
  } finally {
    socket.terminate();
    await client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: run.runId });
  }
}, 120_000);

it("a refused window gets no login output; a cancelled or failed Add leaves no account", async () => {
  const kind = "codex_app_server";
  const root = path.join(fake.dataDir, "agent-runtime-accounts", kind);
  const action = actionsFor(kind);
  const row = async () => (await client.rows())[kind]!;
  for (const cancel of [true, false]) {
    expect((await action("add")).code).toBeNull();
    const window = attach(kind);
    try {
      await until(() => window.text.includes("FAKE-SECRET-pty-prompt"), "login running");
      const pending = fs.readdirSync(root).find(file => file.endsWith(".pending"))!;
      const id = pending.slice(0, -".pending".length);
      expect((await action("add")).code).toBe("AGENT_RUNTIME_BUSY");
      expect((await client.mutate("updateAgentRuntime", kind)).errors?.[0]?.extensions?.code).toBe("AGENT_RUNTIME_BUSY");
      if (cancel) {
        const denied = new WebSocket(window.socket.url, { headers: { authorization: "Bearer invalid-fixture" } });
        const frames: string[] = [];
        denied.on("message", data => frames.push(String(data)));
        expect(await new Promise(resolve => denied.on("close", resolve))).toBe(4401);
        expect(frames).toEqual([]);
      } else {
        window.socket.send(JSON.stringify({ type: "input", data: Buffer.from("decline\r").toString("base64") }));
        await until(async () => (await row()).operation?.state === "DID_NOT_FINISH", "failed Add");
      }
      expect(await client.mutate("endAgentRuntimeSignIn", kind)).toMatchObject({ data: { endAgentRuntimeSignIn: { code: null } } });
      await until(() => window.ended, "login ended");
      expect((await row()).operation).toBeNull();
      expect((await row()).accounts).toMatchObject([{ active: true, own: true, state: "SIGNED_IN" }]);
      expect(states.read("codex-account-" + id)).toBe("signedOut");
      expect(fs.readdirSync(root)).toEqual([]);
    } finally { window.socket.close(); }
  }
}, 60_000);

it("distinguishes a new organization from a duplicate and retires the old identity", async () => {
  const kind = "claude_agent_sdk";
  const action = actionsFor(kind);
  const id = await login(kind);
  const key = "claude-account-" + id;
  const identities = async () => (await client.post(`query { agentRuntimeAccountIdentities(runtimeKind: "claude_agent_sdk") {
    identityId email organization active
  }}`)).data.agentRuntimeAccountIdentities;
  const prior = (await identities())[1].identityId;
  expect(prior).toBeTruthy();
  const email = "claude-own@example.invalid";
  states.set(key, "signedOut");
  await recheck();
  states.set(key + "-email", email);
  states.set(key + "-org", "South");
  await login(kind, id, "signedInAsOther");
  const pair = await identities();
  expect(pair).toMatchObject([{ email, organization: "North", active: true }, { email, organization: "South", active: false }]);
  expect(pair[1].identityId).not.toBe(prior);
  states.set(key, "signedOut");
  await recheck();
  states.set(key + "-org", "North");
  await login(kind, id, "listedTwice");
  expect(await identities()).toMatchObject([{ email, organization: "North" }, { email, organization: "North" }]);
  states.set(key, "signedOut");
  await recheck();
  states.set(key + "-email", "unavailable");
  await login(kind, id, "signedIn");
  expect((await identities())[1]).toMatchObject({ identityId: null, email: null });
  expect((await action("remove", id)).code).toBeNull();
}, 60_000);

it("refuses a corrupt account list and unshared history without changing the selection or signing out", async () => {
  const kind = "codex_app_server";
  const action = actionsFor(kind);
  const id = await login(kind);
  const root = path.join(fake.dataDir, "agent-runtime-accounts");
  const metadata = path.join(root, "accounts.json");
  const saved = fs.readFileSync(metadata);
  try {
    fs.writeFileSync(metadata, "{");
    expect((await client.rows())[kind]).toMatchObject({ accountsMode: "UNREADABLE", accounts: [] });
    expect((await action("use", id)).code).toBe("ACCOUNTS_UNREADABLE");
    expect((await action("remove", id)).code).toBe("ACCOUNTS_UNREADABLE");
    expect(fs.readFileSync(metadata, "utf8")).toBe("{");
  } finally { fs.writeFileSync(metadata, saved); }
  const store = path.join(root, kind, id, "sessions");
  fs.unlinkSync(store);
  fs.mkdirSync(store);
  const message = path.join(store, "turn");
  fs.writeFileSync(message, "earlier");
  expect((await action("use", id)).code).toBe("ACCOUNT_HISTORY_NOT_SHARED");
  expect((await action("remove", id)).code).toBe("ACCOUNT_HISTORY_NOT_SHARED");
  expect(states.read("codex-account-" + id)).toBe("signedIn");
  expect(fs.readFileSync(message, "utf8")).toBe("earlier");
  expect((await client.rows())[kind]!.accounts[0]!.active).toBe(true);
  fs.unlinkSync(message);
  fs.rmdirSync(store);
  expect((await action("remove", id)).code).toBeNull();
}, 60_000);
