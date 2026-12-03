import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { pairNodes } from "../helpers/pair-nodes.js";

import { historyEntriesOfFrames, type HistoryFrame } from "../../helpers/history-entries.js";
// Who wrote each message, on the BUILT server (autobyteus-677: REQ-001 … REQ-004; AC-001, AC-003, AC-004). Each node is
// `dist/app.js` as a child process on a synthesized data root with a private HOME and database. Only the model is
// scripted: a test-owned HTTP endpoint answers LM Studio's model list and chat completions for the native runtime
// (`LMSTUDIO_HOSTS=<origin>`); `NATIVE_CALL:{…}` in the last user message makes the model call that tool; a tool's
// result is answered `CALLED:<result>`; anything else `OK`. Every chat request is recorded (the model's input).
//   MS-E2E-001 (AC-001) a standalone agent delegates to an agent: the delegated run's first message is a "New task"
//              notice (system.task_delegation), in its stream on opening and read back, never a user message; its trace
//              is a notice trace; the model still received the packet text as its user message.
//   MS-E2E-002 (AC-001) a standalone agent delegates to a Team: the Team's coordinator (the Team member path, its post
//              options through the `post_message` command) records a notice and reads it back; the packet is no member
//              input on the Team stream (whose opening snapshot carries no member conversation).
//   MS-E2E-003 (AC-003) two paired nodes: alpha's agent delegates to an agent and a Team on beta (each remote packet is a
//              notice on beta), then alpha's owner writes into both (alpha's `/ws/peer-run`; a run must be linked). On beta
//              the message names its node: the pending entry (`sender_peer_node`) on the run's own stream, the member
//              input (`sender_peer_node`) on the Team stream, the stored user trace (`peer_owner_node`) and the reload
//              (`peerOwnerNode`); the model still reads the heading.
//   MS-E2E-005 (autobyteus-688 REQ-A5) a standalone agent's `send_message_to` to another standalone run of the node, the
//              receiver on an external runtime (the scripted Antigravity CLI, whose memory recorder takes the sender from the
//              input's origin): the receiver's stored user trace carries the sender's run ID (`sender_id`), and its read-back
//              is an inter-agent message from that sender, not the person's own message. On one node this send goes through
//              the cross-run delivery (`CrossRunMessageDelivery`), which wrote `inter_agent_delivery` before 688 too; the direct
//              post that F-1 fixed (`buildDirectAgentRunInputMessage`) is reached only by a sender without a collaboration
//              context (helper and application-owned runs) or a receiver the cross-run route declines.
//   MS-E2E-004 (AC-004) a stored run in the released shapes (frozen fixtures), on a node whose ledger has not run
//              20261130_message_sender_marks: at startup the migration converts it (a notice, a marked peer message,
//              other lines byte-identical, no backup left); the next startup changes nothing.
// Prerequisite: pnpm -C autobyteus-server-ts build (current dist). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts --no-watch
// Optional: MESSAGE_SENDER_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt.

const ENABLED = existsSync(path.resolve("dist/app.js"));
const EVIDENCE_DIR = process.env.MESSAGE_SENDER_E2E_EVIDENCE_DIR?.trim() || "";
const NATIVE = "autobyteus";
const NATIVE_KEY = "ms-native";
/** The repository's scripted Antigravity CLI (MS-E2E-005's receiver: an external runtime, whose memory recorder reads the input's origin). */
const AGY = "antigravity_cli";
const AGY_MODEL = "gemini-3.8-flash-low";
const AGY_CLI = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const FIXTURES = path.resolve("tests/app-data-migrations/message-sender-marks/fixtures");
const MIGRATION_ID = "20261130_message_sender_marks";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 60_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(100); }
  throw new Error(`Timed out: ${label}`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer(); server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});
const filesUnder = (dir: string): string[] => {
  const found: string[] = [];
  const walk = (current: string) => {
    let names: string[] = [];
    try { names = readdirSync(current); } catch { return; }
    // A live node writes its folder meanwhile: an atomic write's temporary file can be renamed away after it was listed.
    for (const name of names) {
      const full = path.join(current, name);
      const entry = statSync(full, { throwIfNoEntry: false });
      if (entry?.isDirectory()) walk(full); else if (entry) found.push(full);
    }
  };
  walk(dir);
  return found;
};
const traceFilesHolding = (memoryDir: string, marker: string) => filesUnder(memoryDir)
  .filter((file) => /raw_traces.*\.jsonl$/.test(file) && readFileSync(file, "utf8").includes(marker));
const recordsOf = (file: string) => readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json);
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");

/** A stand-in for LM Studio: model list on GET, a streamed chat completion on POST; it records every request body. */
const startFakeLmStudio = async () => {
  const requests: Json[] = [];
  const server: Server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    requests.push(body);
    const last = (body.messages as Json[]).at(-1) ?? {};
    const lastText = textOf(last.content);
    const call = last.role === "user" ? /NATIVE_CALL:(\{.*\})/s.exec(lastText) : null;
    const base = { id: `ms-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
    const choices = call
      ? [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function",
          function: { name: JSON.parse(call[1]!).name, arguments: JSON.stringify(JSON.parse(call[1]!).arguments) } }] }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "tool_calls" }]
      : [{ index: 0, delta: { role: "assistant", content: last.role === "tool" ? `CALLED:${lastText.slice(0, 200)}` : "OK" }, finish_reason: null },
        { index: 0, delta: {}, finish_reason: "stop" }];
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const choice of choices) res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, requests, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};
type FakeModel = Awaited<ReturnType<typeof startFakeLmStudio>>;
/** The user messages of every chat request the model received. */
const userTextsOf = (lm: FakeModel) => lm.requests.flatMap((request) => (request.messages as Json[]).filter((message) => message.role === "user").map((message) => textOf(message.content)));

/** One built node on its own data root, port and database. */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  readonly root: string;
  constructor(readonly label: string, base: string, private readonly lm: FakeModel) { this.root = path.join(base, label); }
  get memory() { return path.join(this.root, "memory"); }
  get url() { return `http://127.0.0.1:${this.port}`; }
  get database() { return serverDatabasePath(this.root, "test"); }
  async start(): Promise<void> {
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.lm.origin,
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills" });
    this.logs = "";
    this.child = spawn(process.execPath, [path.resolve("dist/app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(async () => {
      if (this.child!.exitCode !== null) throw new Error(`${this.label} exited: ${this.logs.slice(-3000)}`);
      return (await fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false));
    }, `${this.label} ready`, 120_000);
    await this.gql("mutation($p: String!, $r: String) { reloadProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }", { p: "LMSTUDIO", r: NATIVE });
  }
  async stop(): Promise<void> {
    if (!this.child || this.child.exitCode !== null) return;
    const exited = once(this.child, "exit");
    this.child.kill("SIGTERM");
    const force = setTimeout(() => this.child?.kill("SIGKILL"), 15_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  async gql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(`${this.label}: ${JSON.stringify(body.errors ?? body)}`);
    return body.data;
  }
  /** A run's stream (`/ws/agent/<id>` or `/ws/agent-team/<id>`), every frame kept. */
  async open(route: string): Promise<{ frames: Frame[]; send: (agentRunId: string, content: string) => void; close: () => void }> {
    const frames: Frame[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${this.port}/ws/${route}`);
    socket.on("message", (raw: unknown) => { try { const parsed = JSON.parse(String(raw)) as Frame; if (typeof parsed.type === "string") frames.push(parsed); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${this.label} ${route} CONNECTED`, 60_000);
    if (route.startsWith("agent-team/")) await until(() => frames.some((frame) => frame.type === "RUN_TREE_SNAPSHOT" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${route} snapshot`, 60_000);
    return { frames, send: (agentRunId, content) => sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content }), close: () => socket.terminate() };
  }
}

describe.runIf(ENABLED)("who wrote each message, on built nodes (autobyteus-677)", () => {
  let base = "";
  let lm: FakeModel;
  let alpha: Node;
  let beta: Node;
  let model = "";
  const receipt: Json = {};
  const workspace = () => path.join(base, "workspace");
  const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const native = () => ({ workspaceRootPath: workspace(), llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE });
  const agentDefinition = (node: Node, name: string, toolNames: string[]) => node.gql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name, role: "assistant", description: `${name} (message sender E2E)`, instructions: "Follow the request.", toolNames,
      defaultLaunchConfig: { runtimeKind: NATIVE, llmModelIdentifier: model } } }).then((data) => data.createAgentDefinition.id);
  const agentRun = async (node: Node, agentDefinitionId: string, launch: Json = {}) => {
    const created = (await node.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input: { agentDefinitionId, ...native(), ...launch } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId;
  };
  const conversation = async (node: Node, runId: string) =>
    historyEntriesOfFrames((await node.gql<{ getRunProjection: { conversation: HistoryFrame[] } }>("query($runId: String!) { getRunProjection: agentRunHistoryPage(agentRunId: $runId) { conversation: frames } }", { runId })).getRunProjection.conversation ?? []);
  const memberConversation = async (node: Node, teamRunId: string, agentRunId: string) =>
    historyEntriesOfFrames((await node.gql<{ getTeamMemberRunProjection: { conversation: HistoryFrame[] } }>("query($t: String!, $a: String!) { getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: \"agent_team\", runId: $t }) { conversation: frames } }",
      { t: teamRunId, a: agentRunId })).getTeamMemberRunProjection.conversation ?? []);
  /** One turn of a run's agent: the message on its stream, until the turn ends. */
  const turn = async (stream: Awaited<ReturnType<Node["open"]>>, agentRunId: string, content: string) => {
    const mark = stream.frames.length;
    stream.send(agentRunId, content);
    await until(() => stream.frames.slice(mark).some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), `turn: ${content.slice(0, 40)}`, 120_000);
  };

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "message-sender-")));
    await fs.mkdir(workspace(), { recursive: true });
    lm = await startFakeLmStudio();
    alpha = new Node("alpha", base, lm);
    beta = new Node("beta", base, lm);
    await alpha.start();
    const models = (await alpha.gql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((entry) => entry.modelIdentifier));
    model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");
  }, 240_000);

  afterAll(async () => {
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (lm) await lm.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "message-sender-built-server.json"), `${JSON.stringify(receipt, null, 2).split(base).join("<data-root>")}\n`);
    }
    if (base) await fs.rm(base, { recursive: true, force: true });
  }, 120_000);

  it("MS-E2E-001: a delegated agent run opens with a New task notice (on opening and read back), never a user message; the model still reads the packet", async () => {
    const suffix = randomUUID().slice(0, 6);
    const writerName = `MS Writer ${suffix}`;
    const lead = await agentRun(alpha, await agentDefinition(alpha, `MS Lead ${suffix}`, ["delegate_task"]));
    await agentDefinition(alpha, writerName, []);
    const leadStream = await alpha.open(`agent/${lead}`);
    await turn(leadStream, lead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: `/${segment(writerName)}`, description: "Draft the plan. MS-PACKET-AGENT" } })}`);
    await until(() => userTextsOf(lm).some((text) => text.includes("MS-PACKET-AGENT") && text.startsWith("You have a new task")), "the delegated agent's model read the packet", 90_000);
    leadStream.close();
    const [traceFile] = traceFilesHolding(alpha.memory, "MS-PACKET-AGENT").filter((file) => !file.includes(lead));
    expect(traceFile, "the delegated run's trace").toBeTruthy();
    const childRunId = path.basename(path.dirname(traceFile!));
    // The stored trace: one notice from system.task_delegation, no user trace for it.
    const packetTraces = recordsOf(traceFile!).filter((record) => String(record.content ?? "").includes("MS-PACKET-AGENT"));
    expect(packetTraces.map((record) => [record.trace_type, record.sender_id])).toEqual([["system_task_notification", "system.task_delegation"]]);
    expect(packetTraces[0]!.message_id).toEqual(expect.any(String));
    // The model's input: the packet text as its user message, unchanged.
    const modelSaw = userTextsOf(lm).find((text) => text.includes("MS-PACKET-AGENT") && text.startsWith("You have a new task"))!;
    expect(modelSaw).toBe(packetTraces[0]!.content);
    // Its stream on opening (the stored part and live frames): a notice, no user row.
    const childStream = await alpha.open(`agent/${childRunId}`);
    await until(() => childStream.frames.some((frame) => frame.type === "AGENT_STREAM_SNAPSHOT"), "the delegated run's snapshot", 30_000);
    const opened = JSON.stringify(childStream.frames);
    childStream.close();
    expect(opened).toContain("system.task_delegation");
    // Read back.
    const entries = await conversation(alpha, childRunId);
    expect(entries.filter((entry) => entry.role === "user").map((entry) => entry.content)).not.toContainEqual(expect.stringContaining("MS-PACKET-AGENT"));
    expect(entries.filter((entry) => entry.kind === "system_task_notification").map((entry) => [entry.senderId, String(entry.content).includes("MS-PACKET-AGENT")]))
      .toEqual([["system.task_delegation", true]]);
    receipt.agentDelegation = { childRunId, trace: packetTraces[0], readBack: entries.map((entry) => ({ kind: entry.kind, role: entry.role, senderId: entry.senderId ?? null })) };
  }, 300_000);

  it("MS-E2E-002: a delegated Team's coordinator records and reads back a New task notice, and is no member input on the Team stream; the model still reads the packet", async () => {
    const suffix = randomUUID().slice(0, 6);
    const lead = await agentRun(alpha, await agentDefinition(alpha, `MS Lead2 ${suffix}`, ["delegate_task"]));
    const coordinator = await agentDefinition(alpha, `MS Coordinator ${suffix}`, []);
    const member = await agentDefinition(alpha, `MS Member ${suffix}`, []);
    const teamName = `MS Crew ${suffix}`;
    await alpha.gql("mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: teamName, description: teamName, instructions: "Deliver.", coordinatorMemberName: "coordinator",
        nodes: [{ memberName: "coordinator", ref: coordinator, refScope: "SHARED" }, { memberName: "member", ref: member, refScope: "SHARED" }] } });
    const leadStream = await alpha.open(`agent/${lead}`);
    await turn(leadStream, lead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: `/${segment(teamName)}`, description: "Review the plan. MS-PACKET-TEAM" } })}`);
    await until(() => userTextsOf(lm).some((text) => text.includes("MS-PACKET-TEAM") && text.startsWith("You have a new task")), "the coordinator's model read the packet", 90_000);
    leadStream.close();
    const [traceFile] = traceFilesHolding(alpha.memory, "MS-PACKET-TEAM").filter((file) => file.includes("agent_teams"));
    expect(traceFile, "the coordinator's trace").toBeTruthy();
    const coordinatorRunId = path.basename(path.dirname(traceFile!));
    const teamRunId = path.basename(path.dirname(path.dirname(traceFile!)));
    expect(recordsOf(traceFile!).filter((record) => String(record.content ?? "").includes("MS-PACKET-TEAM")).map((record) => [record.trace_type, record.sender_id]))
      .toEqual([["system_task_notification", "system.task_delegation"]]);
    const teamStream = await alpha.open(`agent-team/${teamRunId}`);
    await wait(1500);
    teamStream.close();
    // The Team stream's opening snapshot is its execution view (a member's conversation is read by its projection): the
    // packet is no member input on it; its notice frame, published once forwarded, is the member adapter's (unit specs).
    expect(teamStream.frames.filter((frame) => frame.type === "MEMBER_INPUT_MESSAGE" && String(frame.payload.content).includes("MS-PACKET-TEAM"))).toEqual([]);
    const entries = await memberConversation(alpha, teamRunId, coordinatorRunId);
    expect(entries.filter((entry) => entry.role === "user" && String(entry.content).includes("MS-PACKET-TEAM"))).toEqual([]);
    expect(entries.filter((entry) => entry.kind === "system_task_notification").map((entry) => entry.senderId)).toEqual(["system.task_delegation"]);
    receipt.teamDelegation = { teamRunId, coordinatorRunId, readBack: entries.map((entry) => ({ kind: entry.kind, role: entry.role, senderId: entry.senderId ?? null })) };
  }, 300_000);

  it("MS-E2E-003: alpha delegates to an agent and a Team on beta (their packets: New task notices); alpha's owner's message into each names alpha on beta, live and read back; the model still reads the heading", async () => {
    await beta.start();
    // autobyteus-661: own nodes pair with one grant (beta grants, alpha pairs); no collaboration switch, no invite.
    const paired = await pairNodes({ granter: { gql: (query, variables) => beta.gql(query, variables), address: beta.url },
      asker: { gql: (query, variables) => alpha.gql(query, variables), address: alpha.url }, granterName: "beta", askerName: "alpha" });
    const betaNodeId = paired.nodeId as string;
    const suffix = randomUUID().slice(0, 6);
    const agentName = `MS Beta Agent ${suffix}`;
    const teamName = `MS Beta Crew ${suffix}`;
    await agentDefinition(beta, agentName, []);
    const crewLead = await agentDefinition(beta, `MS Beta Lead ${suffix}`, []);
    await beta.gql("mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: teamName, description: "crew", instructions: "Deliver.", coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: crewLead, refScope: "SHARED" }] } });
    const lead = await agentRun(alpha, await agentDefinition(alpha, `MS Remote Lead ${suffix}`, ["delegate_task"]));
    const leadStream = await alpha.open(`agent/${lead}`);
    const delegate = async (address: string, marker: string) => {
      await turn(leadStream, lead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { node: "beta", recipient_address: address, description: `Check it. ${marker}` } })}`);
      await until(() => traceFilesHolding(beta.memory, marker).length > 0, `beta's run of ${marker}`, 90_000);
      return traceFilesHolding(beta.memory, marker)[0]!;
    };
    // A remote packet is a New task notice on beta too (acceptRemoteWorkPacket, both root kinds).
    const runTrace = await delegate(`/${segment(agentName)}`, "MS-REMOTE-AGENT");
    const memberTrace = await delegate(`/${segment(teamName)}`, "MS-REMOTE-TEAM");
    leadStream.close();
    for (const [file, marker] of [[runTrace, "MS-REMOTE-AGENT"], [memberTrace, "MS-REMOTE-TEAM"]] as const) {
      await until(() => recordsOf(file).some((record) => String(record.content).includes(marker)), `${marker} recorded`, 60_000);
      expect(recordsOf(file).filter((record) => String(record.content).includes(marker)).map((record) => [record.trace_type, record.sender_id]), marker)
        .toEqual([["system_task_notification", "system.task_delegation"]]);
    }
    const runId = path.basename(path.dirname(runTrace));
    const memberRunId = path.basename(path.dirname(memberTrace));
    const teamRunId = path.basename(path.dirname(path.dirname(memberTrace)));
    const fromAlpha = async (runKind: "agent" | "agent_team", rootRunId: string, agentRunId: string) => {
      const frames: Frame[] = [];
      const socket = new WebSocket(`ws://127.0.0.1:${alpha.port}/ws/peer-run/${encodeURIComponent(betaNodeId)}/${runKind}/${encodeURIComponent(rootRunId)}/${encodeURIComponent(agentRunId)}`);
      socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* not JSON */ } });
      await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
      await until(() => frames.some((frame) => frame.type === "AGENT_STREAM_SNAPSHOT"), `${agentRunId} on alpha's /ws/peer-run`, 60_000)
        .catch((error: Error) => { throw new Error(`${error.message}: ${JSON.stringify(frames).slice(0, 1500)}`); });
      return socket;
    };

    // The run: beta's window (its own stream) sees the pending entry name alpha; the stored trace and the reload too.
    const betaRun = await beta.open(`agent/${runId}`);
    const peerRun = await fromAlpha("agent", runId, runId);
    const mark = betaRun.frames.length;
    sendE2eSendMessageCommand(peerRun, { agent_run_id: runId, content: "status? MS-OWNER-RUN" });
    await until(() => betaRun.frames.slice(mark).some((frame) => frame.type === "TURN_COMPLETED"), "beta's turn after alpha's owner's message", 90_000);
    peerRun.terminate();
    const pending = betaRun.frames.slice(mark).filter((frame) => frame.type === "AGENT_INPUT_STATE")
      .flatMap((frame) => (frame.payload.entries ?? []) as Json[]).filter((entry) => String(entry.content).includes("MS-OWNER-RUN"));
    betaRun.close();
    expect(pending.length, "the pending entry was shown").toBeGreaterThan(0);
    expect(pending.every((entry) => entry.sender_peer_node === "alpha" && entry.sender_type === "user")).toBe(true);
    expect(userTextsOf(lm)).toContainEqual(expect.stringMatching(/^From the owner of node "alpha":\n\nstatus\? MS-OWNER-RUN/));
    expect(recordsOf(runTrace).filter((record) => String(record.content).includes("MS-OWNER-RUN")).map((record) => [record.trace_type, record.peer_owner_node]))
      .toEqual([["user", "alpha"]]);
    const runEntries = await conversation(beta, runId);
    expect(runEntries.filter((entry) => entry.role === "user").map((entry) => [String(entry.content).slice(0, 30), entry.peerOwnerNode ?? null]))
      .toEqual([['From the owner of node "alpha"', "alpha"]]);
    expect(runEntries.filter((entry) => entry.kind === "system_task_notification").map((entry) => entry.senderId)).toEqual(["system.task_delegation"]);

    // The Team member: beta's Team stream shows the member input naming alpha; the reload too.
    const betaTeam = await beta.open(`agent-team/${teamRunId}`);
    const peerMember = await fromAlpha("agent_team", teamRunId, memberRunId);
    const teamMark = betaTeam.frames.length;
    sendE2eSendMessageCommand(peerMember, { agent_run_id: memberRunId, content: "status? MS-OWNER-MEMBER" });
    await until(() => betaTeam.frames.slice(teamMark).some((frame) => frame.type === "MEMBER_INPUT_MESSAGE" && String(frame.payload.content).includes("MS-OWNER-MEMBER")),
      "the member input on beta's Team stream", 90_000);
    peerMember.terminate();
    const memberInputs = betaTeam.frames.filter((frame) => frame.type === "MEMBER_INPUT_MESSAGE").map((frame) => [String(frame.payload.content).slice(0, 30), frame.payload.sender_peer_node ?? null]);
    expect(memberInputs).toEqual([['From the owner of node "alpha"', "alpha"]]);
    await until(async () => (await memberConversation(beta, teamRunId, memberRunId)).some((entry) => String(entry.content).includes("MS-OWNER-MEMBER")), "the member's stored message", 60_000);
    betaTeam.close();
    const memberEntries = (await memberConversation(beta, teamRunId, memberRunId)).filter((entry) => entry.role === "user");
    expect(memberEntries.map((entry) => [String(entry.content).slice(0, 30), entry.peerOwnerNode ?? null])).toEqual([['From the owner of node "alpha"', "alpha"]]);
    receipt.peerOwner = { betaRunId: runId, betaTeamRunId: teamRunId, pendingEntry: pending[0], memberInputs,
      runReadBack: runEntries.map((entry) => ({ kind: entry.kind, role: entry.role, senderId: entry.senderId ?? null, peerOwnerNode: entry.peerOwnerNode ?? null })) };
  }, 400_000);

  it("MS-E2E-005: a message between two standalone runs (the receiver on an external runtime) is stored with its sender and read back as from that agent (688 REQ-A5)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const marker = `MS-DIRECT-${suffix}`;
    const sender = await agentRun(alpha, await agentDefinition(alpha, `MS Sender ${suffix}`, ["send_message_to"]));
    const receiver = await agentRun(alpha, await agentDefinition(alpha, `MS Receiver ${suffix}`, []), { runtimeKind: AGY, llmModelIdentifier: AGY_MODEL });
    // The receiver has worked once, so it is an ordinary standalone run with its own history.
    const receiverStream = await alpha.open(`agent/${receiver}`);
    await turn(receiverStream, receiver, "First hello.");
    const senderStream = await alpha.open(`agent/${sender}`);
    const mark = receiverStream.frames.length;
    await turn(senderStream, sender, `NATIVE_CALL:${JSON.stringify({ name: "send_message_to", arguments: { target_agent_run_id: receiver, content: `Status of the notes? ${marker}` } })}`);
    senderStream.close();
    await until(() => receiverStream.frames.slice(mark).some((frame) => frame.type === "TURN_COMPLETED"), "the receiver's turn on the message", 90_000);
    receiverStream.close();
    // The tool's result: delivered to the receiver.
    const toolResult = lm.requests.flatMap((request) => (request.messages as Json[]))
      .filter((message) => message.role === "tool").map((message) => textOf(message.content)).find((text) => text.includes(receiver)) ?? null;
    expect(toolResult, "send_message_to's result names the receiver").toContain(receiver);
    // The stored user trace carries the sender's run ID.
    const [traceFile] = traceFilesHolding(alpha.memory, marker).filter((file) => file.includes(receiver));
    expect(traceFile, "the receiver's trace").toBeTruthy();
    const traces = recordsOf(traceFile!).filter((record) => String(record.content ?? "").includes(marker));
    expect(traces.map((record) => record.trace_type)).toEqual(["user"]);
    // Its sender field, not the text (the delivered text names the sender's run too).
    expect(traces[0]!.sender_id, "the user trace's sender is the sending run").toBe(sender);
    // Read back: an inter-agent message from the sender, never the person's own message.
    const entries = await conversation(alpha, receiver);
    const withMarker = entries.filter((entry) => String(entry.content ?? "").includes(marker));
    expect(withMarker.map((entry) => [entry.kind, entry.role ?? null, entry.senderAgentRunId ?? null]))
      .toEqual([["inter_agent_message", expect.anything(), sender]]);
    expect(entries.filter((entry) => entry.kind !== "inter_agent_message" && entry.role === "user").map((entry) => String(entry.content)))
      .not.toContainEqual(expect.stringContaining(marker));
    receipt.directMessage = { sender, receiver, trace: traces[0], readBack: withMarker };
  }, 300_000);

  it("MS-E2E-004: a stored run in the released shapes is converted at startup, once; the next startup changes nothing", async () => {
    const node = new Node("upgrade", base, lm);
    await node.start();
    const runId = await agentRun(node, await agentDefinition(node, `MS Stored ${randomUUID().slice(0, 6)}`, []));
    const stream = await node.open(`agent/${runId}`);
    await turn(stream, runId, "A first message, replaced below.");
    stream.close();
    await node.gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId });
    await node.stop();
    // The run's trace as a released build left it (the frozen fixture), and a ledger that has not run this migration.
    const traceFile = path.join(node.memory, "agents", runId, "raw_traces_active.jsonl");
    expect(existsSync(traceFile)).toBe(true);
    const released = readFileSync(path.join(FIXTURES, "native-conversation.jsonl"), "utf8");
    await fs.writeFile(traceFile, released);
    const ledger = () => {
      const database = new DatabaseSync(node.database);
      try { return database.prepare("SELECT status, attempts FROM app_data_migration_records WHERE migration_id = ?").get(MIGRATION_ID) as Json | undefined; }
      finally { database.close(); }
    };
    expect(ledger()?.status, "the migration ran on the empty data at the first start").toBe("SUCCEEDED");
    const database = new DatabaseSync(node.database);
    database.prepare("DELETE FROM app_data_migration_records WHERE migration_id = ?").run(MIGRATION_ID);
    database.close();

    await node.start();
    expect(ledger()).toMatchObject({ status: "SUCCEEDED" });
    const converted = readFileSync(traceFile, "utf8");
    const records = recordsOf(traceFile);
    expect(records.map((record) => [record.trace_type, record.sender_id ?? null, record.peer_owner_node ?? null])).toEqual([
      ["system_task_notification", "system.task_delegation", null], ["user", null, null], ["user", null, null], ["user", null, "studio"], ["user", "lead_run_1", null],
    ]);
    const releasedLines = released.split("\n");
    for (const index of [1, 2, 4]) expect(converted.split("\n")[index]).toBe(releasedLines[index]);
    expect(existsSync(path.join(node.root, "app-data-migration-backups", MIGRATION_ID))).toBe(false);
    const entries = await conversation(node, runId);
    expect(entries.filter((entry) => entry.kind === "system_task_notification").map((entry) => entry.senderId)).toEqual(["system.task_delegation"]);
    expect(entries.filter((entry) => entry.role === "user" && entry.kind === "message").map((entry) => entry.peerOwnerNode ?? null)).toEqual([null, null, "studio"]);
    const attempts = ledger()?.attempts;

    await node.stop();
    await node.start();
    expect(readFileSync(traceFile, "utf8")).toBe(converted);
    expect(ledger()).toMatchObject({ status: "SUCCEEDED", attempts });
    await node.stop();
    receipt.startupMigration = { runId, ledger: ledger(), records: records.map((record) => ({ trace_type: record.trace_type, sender_id: record.sender_id ?? null, peer_owner_node: record.peer_owner_node ?? null })) };
  }, 400_000);
});
