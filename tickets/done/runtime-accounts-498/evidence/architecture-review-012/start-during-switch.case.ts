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


// --- round 3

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


const shapes = (frames: AgentStreamFrame[]) => frames.map(f => f.type + (f.payload.status ? ":" + f.payload.status : "") + (f.payload.code ? "!" + f.payload.code : "") + (f.payload.message && typeof f.payload.message === "string" ? "(" + f.payload.message.slice(0, 90) + ")" : ""));
const hold = () => { states.set("release-start", "wait"); states.set("codex-start", "hold"); };
const release = () => { states.set("codex-start", ""); states.set("release-start", "complete"); };
const starts = () => jsonl("starts.jsonl").length;

it("R1 single agent: message sent while its start is held at Switch", async () => {
  const action = actionsFor(kind); const id = await login(kind); states.set("codex-track-accounts", "yes"); states.set("codex-turn", "complete"); await recheck();
  const workspaceRootPath = path.join(fake.root, "r1"); fs.mkdirSync(workspaceRootPath);
  const agentDefinitionId = await newDefinition("Racer");
  const made = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: { agentDefinitionId, workspaceRootPath, runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true } });
  const runId = made.data.createAgentRun.runId as string; const { socket, frames } = open("/ws/agent/" + runId);
  try {
    await waitConnected(frames);
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "opening" }); await until(() => turnsWith("opening").length === 1, "opening"); await new Promise(r => setTimeout(r, 400));
    await action("use", id); states.set("codex-turn", "inProgress"); const n = starts(); hold(); const mark = frames.length;
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "second job" });
    await until(() => starts() > n, "start entered", 10_000);
    const used = await action("use", "default"); console.info("R1 use", JSON.stringify(used)); release();
    await new Promise(r => setTimeout(r, 1200)); await until(async () => !(await active()).includes(runId), "stopped", 10_000);
    console.info("R1 frames", JSON.stringify(shapes(frames.slice(mark))));
    console.info("R1 second job turns", JSON.stringify(turnsWith("second job").map(t => t.account === id)));
    states.set("codex-turn", "complete");
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "go on" });
    await until(() => turnsWith("go on").length === 1, "go on", 10_000);
    const t = turnsWith("go on")[0]; console.info("R1 next", t.account, JSON.stringify(t.text).slice(0, 500));
    const history = await client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId });
    console.info("R1 chat keeps it", JSON.stringify(history.data).includes("second job"), "markers", (JSON.stringify(history.data).match(/account changed, so/g) ?? []).length);
  } finally { release(); states.set("codex-turn", "complete"); socket.terminate(); await action("use", "default"); await action("remove", id); }
}, 40_000);

it("R2 Team member: message sent while its start is held at Switch; another member works", async () => {
  const action = actionsFor(kind); const id = await login(kind); states.set("codex-track-accounts", "yes"); states.set("codex-turn", "inProgress"); await recheck();
  const workspaceRootPath = path.join(fake.root, "r2"); fs.mkdirSync(workspaceRootPath);
  const [lead, helper] = [await newDefinition("Lead"), await newDefinition("Helper")];
  const team = (await client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: { name: "Team", description: "Team", instructions: "Work.",
    coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } }));
  const launch = { runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true, workspaceRootPath };
  const made = await client.post("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: { teamDefinitionId: team.data.createAgentTeamDefinition.id,
    teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/helper", agentDefinitionId: helper, ...launch }] } });
  const teamRunId = made.data.createAgentTeamRun.teamRunId as string;
  const find = (dir: string): string | null => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name);
    if (e.name === "team_run_execution_tree.json" && p.includes(teamRunId)) return p; if (e.isDirectory()) { const r = find(p); if (r) return r; } } return null; };
  const members = JSON.parse(fs.readFileSync(find(fake.dataDir)!, "utf8")).rootTeam.members as { address: string; agentRunId: string }[];
  const idOf = (address: string) => members.find(m => m.address === address)!.agentRunId;
  const { socket, frames } = open("/ws/agent-team/" + teamRunId);
  const send = (address: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: idOf(address), content });
  try {
    await waitConnected(frames);
    send("/lead", "lead one"); await until(() => turnsWith("lead one").length === 1, "lead one");
    const n = starts(); hold(); send("/helper", "helper job"); await until(() => starts() > n, "helper start");
    const began = Date.now(); const used = await action("use", id); console.info("R2 use", JSON.stringify(used), "ms", Date.now() - began, "live", (await active()).length);
    const mark = frames.length; release();
    await new Promise(r => setTimeout(r, 1500)); await until(async () => !(await active()).includes(idOf("/helper")), "helper stopped");
    console.info("R2 frames", JSON.stringify(shapes(frames.slice(mark)))); const hits: string[] = []; const walk = (q: string) => { for (const e of fs.readdirSync(q, { withFileTypes: true })) { const r = path.join(q, e.name); if (e.isDirectory()) walk(r); else if (/\.(jsonl?|md)$/.test(e.name) && fs.readFileSync(r, "utf8").includes("helper job")) hits.push(e.name); } }; walk(path.join(fake.dataDir, "memory")); console.info("R2 files that keep the message", JSON.stringify(hits));
    console.info("R2 helper job turns", turnsWith("helper job").map(t => t.account));
    states.set("codex-turn", "complete"); send("/helper", "helper two"); await until(() => turnsWith("helper two").length === 1, "helper two");
    const t = turnsWith("helper two")[0]; console.info("R2 next", t.account === id, JSON.stringify(t.text).slice(0, 300));
  } finally { release(); states.set("codex-turn", "complete"); socket.terminate(); await action("use", "default"); await action("remove", id); }
}, 40_000);

it("R3 one that never got a message: started, switched, first message, second message", async () => {
  const action = actionsFor(kind); const id = await login(kind); states.set("codex-track-accounts", "yes"); states.set("codex-turn", "complete"); await recheck();
  const workspaceRootPath = path.join(fake.root, "r3"); fs.mkdirSync(workspaceRootPath);
  const agentDefinitionId = await newDefinition("Quiet");
  const made = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: { agentDefinitionId, workspaceRootPath, runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true } });
  const runId = made.data.createAgentRun.runId as string; const { socket, frames } = open("/ws/agent/" + runId);
  try {
    await waitConnected(frames); await new Promise(r => setTimeout(r, 500)); console.info("R3 live before", (await active()).includes(runId));
    await action("use", id);
    for (const word of ["q one", "q two"]) {
      sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: word }); await until(() => turnsWith(word).length === 1, word);
      const t = turnsWith(word)[0]; console.info("R3", word, t.account === id, t.threadId, JSON.stringify(t.text).slice(0, 200)); await new Promise(r => setTimeout(r, 400));
    }
  } finally { socket.terminate(); await action("use", "default"); await action("remove", id); }
}, 40_000);
