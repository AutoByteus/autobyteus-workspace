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

const kind = "codex_app_server";
const jsonl = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean).map(line => JSON.parse(line));
const turnsWith = (word: string) => jsonl("turns.jsonl").filter(t => JSON.stringify(t.text).includes(word));
const newDefinition = async (name: string) => (await client.post("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", {
  input: { name, role: "assistant", instructions: "Help.", description: "Test", toolNames: [] } })).data.createAgentDefinition.id as string;
const open = (url: string) => {
  const socket = new WebSocket(new URL(url, baseUrl.href.replace(/^http/, "ws")));
  const frames: AgentStreamFrame[] = [];
  socket.on("message", data => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  return { socket, frames };
};
const active = async () => (await import("../../../../src/agent-execution/services/agent-run-manager.js")).AgentRunManager.getInstance().listActiveRuns();
const starts = () => jsonl("starts.jsonl").length;
const hold = () => { states.set("release-start", "wait"); states.set("codex-start", "hold"); };
const release = () => { states.set("codex-start", ""); states.set("release-start", "complete"); };
const errors = (frames: AgentStreamFrame[]) => frames.filter(f => /ERROR|FAILED|REJECT/.test(f.type) || /REJECT|NOT_ACCEPT/.test(JSON.stringify(f.payload)));
const rest = (ms: number) => new Promise(r => setTimeout(r, ms));
const HAND = "runtime hand-over";
let folder = 0;
const single = async (runtimeKind = kind, llmModelIdentifier = "gpt-5.6-luna") => {
  const workspaceRootPath = path.join(fake.root, "one-" + ++folder); fs.mkdirSync(workspaceRootPath);
  const made = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
    agentDefinitionId: await newDefinition("Solo" + folder), workspaceRootPath, runtimeKind, llmModelIdentifier, autoExecuteTools: true } });
  const runId = made.data.createAgentRun.runId as string; expect(runId, made.data.createAgentRun.message).toBeTruthy();
  const { socket, frames } = open("/ws/agent/" + runId); await waitConnected(frames);
  const chat = async () => JSON.stringify((await client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId })).data);
  return { runId, socket, frames, chat, send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }) };
};
const account = async (turn = "complete") => { const id = await login(kind); states.set("codex-track-accounts", "yes"); states.set("codex-turn", turn); await recheck(); return id; };
const once = async (word: string, on: string, handover: boolean) => {
  await until(() => turnsWith(word).length > 0, word, 10_000); await rest(500);
  const seen = turnsWith(word); expect(seen.length, word).toBe(1); expect(seen[0].account).toBe(on);
  expect(seen[0].text.includes(HAND), word + " hand-over").toBe(handover);
};
const team = async () => {
  const workspaceRootPath = path.join(fake.root, "team-" + ++folder); fs.mkdirSync(workspaceRootPath);
  const [lead, helper] = [await newDefinition("Lead" + folder), await newDefinition("Helper" + folder)];
  const def = (await client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: { name: "Team" + folder, description: "Team", instructions: "Work.",
    coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } })).data.createAgentTeamDefinition.id;
  const launch = { runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true, workspaceRootPath };
  const teamRunId = (await client.post("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: { teamDefinitionId: def,
    teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/helper", agentDefinitionId: helper, ...launch }] } })).data.createAgentTeamRun.teamRunId as string;
  const find = (dir: string): string | null => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name);
    if (e.name === "team_run_execution_tree.json" && p.includes(teamRunId)) return p; if (e.isDirectory()) { const r = find(p); if (r) return r; } } return null; };
  const members = JSON.parse(fs.readFileSync(find(fake.dataDir)!, "utf8")).rootTeam.members as { address: string; agentRunId: string }[];
  const idOf = (address: string) => members.find(m => m.address === address)!.agentRunId;
  const { socket, frames } = open("/ws/agent-team/" + teamRunId); await waitConnected(frames);
  return { teamRunId, idOf, socket, frames, send: (address: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: idOf(address), content }) };
};
const clean = async (action: ReturnType<typeof actionsFor>, id: string) => { release(); states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); states.set("codex-turn", "complete"); await action("use", "default"); await action("remove", id); };

it("S1 a single agent: the message that restores it during Switch arrives once, on the new account; Switch does not wait", async () => {
  const action = actionsFor(kind), id = await account(), a = await single();
  try {
    a.send("opening"); await once("opening", "default", false);
    await action("use", id); const n = starts(); hold();
    a.send("second job"); await until(() => starts() > n, "start entered", 10_000);
    const began = Date.now(); await action("use", "default"); console.info("S1 Switch ms", Date.now() - began); release();
    await once("second job", "default", true); expect(errors(a.frames)).toEqual([]);
    const chat = await a.chat(); expect(chat).toContain("second job"); console.info("S1 markers", (chat.match(/account changed, so/g) ?? []).length);
    a.send("third"); await once("third", "default", false);
  } finally { a.socket.terminate(); await clean(action, id); }
}, 25_000);

it("S2 a new agent that is starting at Switch: its first message arrives once, without a hand-over text", async () => {
  const action = actionsFor(kind), id = await account(), n = starts(); hold();
  const making = single(); let a: Awaited<typeof making> | null = null;
  try {
    await until(() => starts() > n, "start entered", 10_000); expect(jsonl("starts.jsonl").at(-1).account).toBe("default");
    await action("use", id); release(); a = await making;
    a.send("first ever"); await once("first ever", id, false); expect(errors(a.frames)).toEqual([]); expect(await a.chat()).not.toMatch(/account changed, so/);
  } finally { release(); a?.socket.terminate(); await clean(action, id); }
}, 25_000);

it("S3 two Switches during one start: the message arrives once, on the account in use at the end", async () => {
  const action = actionsFor(kind), id = await account(), a = await single();
  try {
    a.send("S3 opening"); await once("S3 opening", "default", false);
    await action("use", id); let n = starts(); hold();
    a.send("twice"); await until(() => starts() > n, "first start", 10_000); expect(jsonl("starts.jsonl").at(-1).account).toBe(id);
    await action("use", "default"); n = starts(); states.set("release-start", "complete");
    await until(() => starts() > n, "second start", 10_000); expect(jsonl("starts.jsonl").at(-1).account).toBe("default");
    await action("use", id); release();
    await once("twice", id, true); expect(errors(a.frames)).toEqual([]);
  } finally { a.socket.terminate(); await clean(action, id); }
}, 25_000);

it("S4 a Team member: the same, while another member works", async () => {
  const action = actionsFor(kind), id = await account("inProgress"), t = await team();
  try {
    t.send("/lead", "lead one"); await until(() => turnsWith("lead one").length === 1, "lead one");
    const n = starts(); hold(); t.send("/helper", "helper job"); await until(() => starts() > n, "helper start");
    const began = Date.now(); await action("use", id); console.info("S4 Switch ms", Date.now() - began); release();
    await once("helper job", id, false); expect(errors(t.frames.filter(f => JSON.stringify(f).includes(t.idOf("/helper"))))).toEqual([]);
    states.set("codex-turn", "complete"); t.send("/lead", "lead two"); await once("lead two", id, true);
    await action("use", "default"); const m = starts(); hold(); t.send("/helper", "helper two"); await until(() => starts() > m, "helper restore");
    await action("use", id); release(); await once("helper two", id, true);
  } finally { t.socket.terminate(); await clean(action, id); }
}, 25_000);

it("S5 a Task's first packet that starts the agent during Switch is taken once", async () => {
  const action = actionsFor(kind), id = await account(), a = await single();
  try {
    a.send("S5 opening"); await once("S5 opening", "default", false); await action("use", id);
    const directory = (await import("../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js")).getActiveCollaborationRootDirectory();
    const root = directory.resolve(directory.liveRoots().find(r => r.rootRunId === a.runId)!) as never as { acceptWorkPacket(p: object): Promise<{ accepted: boolean; message?: string }>; agentAddress: string; rootIdentity: object };
    const n = starts(); hold();
    const taken = root.acceptWorkPacket({ delegator: { root: root.rootIdentity, memberAddress: root.agentAddress, agentRunId: a.runId }, delegatorAddress: null, description: "packet work", comments: [], referenceFiles: [], assertAllowed() {} });
    await until(() => starts() > n, "start entered", 10_000); await action("use", "default"); release();
    expect(await taken).toMatchObject({ accepted: true }); await once("packet work", "default", true);
  } finally { a.socket.terminate(); await clean(action, id); }
}, 25_000);

it.each(["single", "team"])("S6 a message that meets the stop itself waits and arrives once: %s", async shape => {
  const action = actionsFor(kind), id = await account("inProgress");
  const a = shape === "single" ? await single() : await team();
  const send = (text: string) => shape === "single" ? (a as { send(t: string): void }).send(text) : (a as { send(m: string, t: string): void }).send("/lead", text);
  try {
    send(shape + " long work"); await until(() => turnsWith(shape + " long work").length === 1, shape + " long work");
    states.set("release-interrupt", "wait"); states.set("codex-interrupt", "hold");
    const switched = action("use", id); await until(() => fs.existsSync(path.join(fake.stateDir, "interrupt-held")), "interrupt held", 10_000);
    states.set("codex-turn", "complete"); send(shape + " meets the stop"); await rest(600); expect(turnsWith(shape + " meets the stop").length).toBe(0);
    states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); await switched;
    await once(shape + " meets the stop", id, true); expect(errors(a.frames)).toEqual([]);
  } finally { a.socket.terminate(); fs.rmSync(path.join(fake.stateDir, "interrupt-held"), { force: true }); await clean(action, id); }
}, 25_000);

it.each(["another person", "the same person"])("S7 a message between a sign-in and its reading, then Check again finds %s", async who => {
  const action = actionsFor(kind), id = await account(), a = await single(); const other = who === "another person";
  try {
    a.send(who + " opening"); await once(who + " opening", "default", false);
    states.set("codex-login-leaves", "error"); await login(kind, "default", "notConfirmed"); states.set("codex-login-leaves", "");
    expect((await active()).includes(a.runId)).toBe(false);
    states.set("codex-account", "signedIn"); if (other) states.set("codex-account-email", "someone-else@example.invalid");
    a.send(who + " in the window"); await once(who + " in the window", "default", false); // nobody knows yet who signed in
    expect(jsonl("resumes.jsonl").length).toBe(1);
    await recheck(); if (other) await until(async () => !(await active()).includes(a.runId), "stopped by the reading", 10_000);
    await rest(500); expect((await active()).includes(a.runId)).toBe(!other);
    a.send(who + " after the reading"); await once(who + " after the reading", "default", other);
  } finally { states.set("codex-account-email", ""); fs.rmSync(path.join(fake.stateDir, "resumes.jsonl"), { force: true }); a.socket.terminate(); await clean(action, id); await recheck(); }
}, 25_000);

it("S8 Claude: Switch stops a working agent; its next message is handed over on the new account", async () => {
  const claude = "claude_agent_sdk", action = actionsFor(claude), id = await login(claude); await recheck(); const a = await single(claude, "claude-fake-sonnet");
  const turns = (word: string) => jsonl("claude-turns.jsonl").filter(t => JSON.stringify(t.text).includes(word));
  try {
    a.send("claude one"); await until(() => turns("claude one").length === 1, "claude one", 10_000); expect(turns("claude one")[0].account).toBe("default");
    await action("use", id); expect((await active()).includes(a.runId)).toBe(false);
    a.send("claude two"); await until(() => turns("claude two").length === 1, "claude two", 10_000);
    expect(turns("claude two")[0].account).toBe(id); expect(JSON.stringify(turns("claude two")[0].text)).toContain(HAND);
    const chat = await a.chat(); expect(chat).toContain("claude one");
    // the message that opens Claude's program, sent just before Switch
    await action("use", "default"); a.send("claude three"); await Promise.resolve(); await action("use", id);
    await rest(1500); console.info("S8 three", JSON.stringify(turns("claude three").map(t => t.account === id ? "new" : "old")), "live", (await active()).includes(a.runId), "chat keeps it", (await a.chat()).includes("claude three"), JSON.stringify(errors(a.frames).map(f => f.type)));
  } finally { a.socket.terminate(); await action("use", "default"); await action("remove", id); }
}, 25_000);

it.each(["claude", "team"])("S9 a program that never answers the interrupt: Switch answers in bounded time; stopped, or counted as not stopped: %s", async shape => {
  const claude = shape === "claude", k = claude ? "claude_agent_sdk" : kind, action = actionsFor(k);
  let id: string; if (claude) { id = await login(k); await recheck(); } else id = await account("inProgress");
  const a = claude ? await single(k, "claude-fake-sonnet") : await team(); const file = claude ? "claude-turns.jsonl" : "turns.jsonl";
  const turns = (word: string) => jsonl(file).filter(t => JSON.stringify(t.text).includes(word));
  const send = (text: string) => claude ? (a as { send(t: string): void }).send(text) : (a as { send(m: string, t: string): void }).send("/lead", text);
  try {
    states.set("claude-interrupt", "ignore"); states.set("codex-interrupt", "hold"); states.set("release-interrupt", "wait");
    send(shape + " stuck"); await until(() => turns(shape + " stuck").length === 1, "stuck", 10_000);
    const began = Date.now(); const used = await action("use", id); const ms = Date.now() - began; console.info("S9", shape, "Switch ms", ms, JSON.stringify(used)); expect(ms).toBeLessThan(claude ? 16_000 : 25_000);
    if (!claude) { expect(used.workingOnPreviousAccount).toBe(1); return; } // Codex's shared app-server can't be ended for one agent
    states.set("claude-interrupt", ""); states.set("codex-interrupt", ""); send(shape + " goes on"); await until(() => turns(shape + " goes on").length === 1, "goes on", 10_000);
    expect(turns(shape + " goes on")[0].account).toBe(id); expect(JSON.stringify(turns(shape + " goes on")[0].text)).toContain(HAND);
  } finally { states.set("claude-interrupt", ""); states.set("codex-interrupt", ""); a.socket.terminate(); await action("use", "default"); await action("remove", id); }
}, 45_000);
