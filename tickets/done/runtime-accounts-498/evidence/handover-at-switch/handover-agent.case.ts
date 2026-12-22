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


it("stops an idle or working agent at Switch and continues it from the work journal; limit, Continue and removal", async () => {
  const kind = "codex_app_server"; const action = actionsFor(kind);
  const id = await login(kind);
  states.set("codex-track-accounts", "yes"); states.set("codex-turn", "complete"); await recheck();
  const workspace = path.join(fake.root, "workspace"); fs.mkdirSync(workspace);
  const definition = await client.post("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", {
    input: { name: "Account test", role: "assistant", instructions: "Help.", description: "Test", toolNames: [] } });
  const created = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", {
    input: { agentDefinitionId: definition.data.createAgentDefinition.id, workspaceRootPath: workspace, runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true } });
  const run = created.data.createAgentRun; expect(run.success, run.message).toBe(true);
  const socket = new WebSocket(new URL("/ws/agent/" + run.runId, baseUrl.href.replace(/^http/, "ws")));
  const frames: AgentStreamFrame[] = [];
  socket.on("message", data => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  const jsonl = (f: string) => (states.read(f) ?? "").split("\n").filter(Boolean).map(line => JSON.parse(line));
  const turns = () => jsonl("turns.jsonl");
  const status = () => frames.filter(f => f.type === "AGENT_STATUS").at(-1)?.payload.status;
  const send = (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: run.runId, content });
  const next = async (n: number, account: string, text: string, fresh: boolean) => {
    await until(() => turns().length >= n, "turn " + n);
    const turn = turns()[n - 1];
    console.info("TURN", n, turn.account, turn.threadId, JSON.stringify(turn.text).slice(0, 260));
    expect(turn).toMatchObject({ account, text: expect.stringContaining(text) });
    expect(turn.text.includes("runtime hand-over")).toBe(fresh);
    if (n > 1) expect(turn.threadId !== turns()[n - 2].threadId).toBe(fresh);
  };
  try {
    await waitConnected(frames);
    send("Find my parcel"); await next(1, "default", "Find my parcel", false);
    await until(() => status() === "idle", "idle");
    await action("use", id); console.info("STATUS after idle switch", status());
    send("Second"); await next(2, id, "Second", true);
    await until(() => status() === "idle", "idle 2");
    states.set("codex-turn", "inProgress");
    send("Long work"); await next(3, id, "Long work", false);
    await action("use", "default"); console.info("STATUS after busy switch", status(), frames.slice(-6).map(f => f.type));
    states.set("codex-turn", "holdLimit"); states.set("release-limit", "complete");
    send("After stop"); await next(4, "default", "After stop", true);
    const failure = () => frames.find(f => f.type === "TURN_FAILED")?.payload;
    await until(() => !!failure(), "limit card");
    states.set("codex-turn", "complete");
    await action("use", id);
    socket.send(JSON.stringify({ type: "CONTINUE_TURN", payload: { turn_id: failure()!.turn_id, switch_to: null } }));
    await until(() => frames.some(f => f.type === "CONTINUE_TURN_RESULT"), "Continue answered");
    expect(frames.find(f => f.type === "CONTINUE_TURN_RESULT")!.payload.outcome).toBe("accepted");
    await next(5, id, "Continue the task where it was left off.", true);
    await until(() => status() === "idle", "idle 5");
    await action("use", "default"); expect((await action("remove", id)).code).toBeNull();
    send("Check again"); await next(6, "default", "Check again", true);
    await until(() => status() === "idle", "idle 6");
    send("Same account"); await next(7, "default", "Same account", false);
    expect(jsonl("resumes.jsonl")).toEqual([]);
    const history = await client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: run.runId });
    const text = JSON.stringify(history.data.agentRunHistoryPage.frames);
    for (const word of ["Find my parcel", "Second", "Long work", "After stop", "Check again"]) expect(text).toContain(word);
    console.info("MARKERS", (text.match(/account changed, so a new session continues/g) ?? []).length);
    expect(text).not.toMatch(/@example\.invalid|FAKE-SECRET/);
  } finally { socket.terminate(); }
}, 120_000);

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

it("an ordinary Team: Switch stops the working member and the idle one; both continue on the new account; back; the Team stays live", async () => {
  const action = actionsFor(kind); const id = await login(kind); states.set("codex-track-accounts", "yes"); states.set("codex-turn", "complete"); await recheck();
  const workspaceRootPath = path.join(fake.root, "team-workspace"); fs.mkdirSync(workspaceRootPath);
  const [lead, helper] = [await newDefinition("Lead"), await newDefinition("Helper")];
  const team = (await client.post("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: { name: "Team", description: "Team", instructions: "Work.",
    coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "helper", ref: helper, refScope: "SHARED" }] } }));
  expect(team.errors).toBeUndefined();
  const launch = { runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true, workspaceRootPath };
  const made = await client.post("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: { teamDefinitionId: team.data.createAgentTeamDefinition.id,
    teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/helper", agentDefinitionId: helper, ...launch }] } });
  expect(made.errors).toBeUndefined();
  const teamRunId = made.data.createAgentTeamRun.teamRunId; expect(teamRunId, made.data.createAgentTeamRun.message).toBeTruthy();
  const find = (dir: string): string | null => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name);
    if (e.name === "team_run_execution_tree.json" && p.includes(teamRunId)) return p; if (e.isDirectory()) { const r = find(p); if (r) return r; } } return null; };
  const members = JSON.parse(fs.readFileSync(find(fake.dataDir)!, "utf8")).rootTeam.members as { address: string; agentRunId: string }[];
  const idOf = (address: string) => members.find(m => m.address === address)!.agentRunId;
  const { socket, frames } = open("/ws/agent-team/" + teamRunId);
  const send = (address: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: idOf(address), content });
  try {
    await waitConnected(frames);
    send("/helper", "helper one"); await until(() => turnsWith("helper one").length === 1, "helper one");
    states.set("codex-turn", "inProgress");
    send("/lead", "lead one"); await until(() => turnsWith("lead one").length === 1, "lead one");
    expect(turnsWith("lead one")[0].account).toBe("default");
    await action("use", id);
    console.info("ACTIVE after switch", (await active()).filter(r => members.some(m => m.agentRunId === r)).length);
    expect((await active()).filter(r => members.some(m => m.agentRunId === r))).toEqual([]);
    const raw = JSON.stringify(frames); expect(raw).toContain("offline");
    states.set("codex-turn", "complete");
    send("/lead", "lead two"); send("/helper", "helper two");
    await until(() => turnsWith("lead two").length === 1 && turnsWith("helper two").length === 1, "both continue");
    for (const word of ["lead two", "helper two"]) {
      expect(turnsWith(word)[0]).toMatchObject({ account: id }); expect(turnsWith(word)[0].text).toContain("runtime hand-over");
    }
    await action("use", "default"); expect((await action("remove", id)).code).toBeNull();
    send("/lead", "lead three"); await until(() => turnsWith("lead three").length === 1, "back");
    expect(turnsWith("lead three")[0]).toMatchObject({ account: "default" }); expect(turnsWith("lead three")[0].text).toContain("runtime hand-over");
    expect(jsonl("resumes.jsonl")).toEqual([]);
  } finally { socket.terminate(); states.set("codex-turn", "complete"); }
}, 120_000);

it("an agent whose start is under way at Switch is stopped once it is live, and its next message uses the new account", async () => {
  const action = actionsFor(kind); const id = await login(kind); states.set("codex-track-accounts", "yes"); await recheck();
  const workspaceRootPath = path.join(fake.root, "race"); fs.mkdirSync(workspaceRootPath);
  const starts = () => jsonl("starts.jsonl").length, n = starts();
  const agentDefinitionId = await newDefinition("Racer");
  states.set("release-start", "wait"); states.set("codex-start", "hold"); states.set("codex-turn", "inProgress");
  const creating = client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: { agentDefinitionId, workspaceRootPath, runtimeKind: kind, llmModelIdentifier: "gpt-5.6-luna", autoExecuteTools: true } });
  let socket: WebSocket | null = null;
  try {
    const made = await Promise.race([creating, new Promise<null>(r => setTimeout(() => r(null), 1500))]);
    console.info("CREATE answered before the start", !!made);
    if (made) { const s = open("/ws/agent/" + made.data.createAgentRun.runId); socket = s.socket; await waitConnected(s.frames); sendE2eSendMessageCommand(socket, { agent_run_id: made.data.createAgentRun.runId, content: "race one" }); }
    await until(() => starts() > n, "start entered"); expect(jsonl("starts.jsonl").at(-1).account).toBe("default");
    await action("use", id); console.info("Switch answered while the start is held");
    states.set("codex-start", ""); states.set("release-start", "complete");
    const runId = (await creating).data.createAgentRun.runId as string;
    if (!socket) { const s = open("/ws/agent/" + runId); socket = s.socket; await waitConnected(s.frames); }
    await until(async () => !(await active()).includes(runId), "stopped once live");
    console.info("race one turns", turnsWith("race one").map(t => t.account));
    states.set("codex-turn", "complete");
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "race two" });
    await until(() => turnsWith("race two").length === 1, "race two"); expect(turnsWith("race two")[0].account).toBe(id);
    console.info("race two hand-over", turnsWith("race two")[0].text.includes("runtime hand-over"));
  } finally { states.set("codex-start", ""); states.set("release-start", "complete"); states.set("codex-turn", "complete"); socket?.terminate(); await action("use", "default"); }
}, 90_000);
