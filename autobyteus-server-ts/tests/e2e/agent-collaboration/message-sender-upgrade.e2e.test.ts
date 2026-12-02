import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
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

import { historyEntriesOfFrames, type HistoryFrame } from "../../helpers/history-entries.js";
// The upgrade of real data (autobyteus-677 REQ-004, AC-004; API/E2E). A RELEASED build writes the runs: two paired nodes,
// each `dist/app.js` of the released build as a child process on its own data root, the model scripted (a test-owned LM
// Studio stand-in, as message-sender-built-server.e2e.test.ts). On "beta" (the upgraded node):
//   - a lead agent delegates to an agent and to a Team (two local work packets);
//   - an Org's manager delegates to its worker (an Org task agent's work packet);
//   - alpha's agent delegates to an agent and to a Team on beta (two remote packets, the node form), and alpha's owner
//     writes into both through alpha's `/ws/peer-run` (two peer owner headings);
//   - every NATIVE_CALL the person sends is the person's own message (it stays a user trace).
// Both nodes stop; pristine copies are kept. Beta's (and alpha's) data root then starts, in place, with THIS build's
// `dist/app.js` (UP-002 first puts back beta's released state):
//   UP-001 the startup migration 20261130_message_sender_marks converts beta's copy: every released packet becomes a
//          notice trace from system.task_delegation with every other field kept, every peer heading a user trace with
//          `peer_owner_node: "alpha"`; every other line is byte-identical; an unparseable trace file (planted) and a
//          Memory Sync import (planted) are left byte-identical; the ledger says SUCCEEDED_WITH_WARNINGS (the unparseable
//          file) and the log names it; no backup folder is left; the runs read back as notices and as alpha's owner;
//          alpha's copy (no packet, no heading) is byte-identical and SUCCEEDED. A second start changes nothing.
//   UP-002 a failed rewrite: on a fresh copy, one run's folder is read-only, so the rewrite (and the restore, the same
//          atomic writer) cannot write beside the file: the ledger says FAILED, that file is byte-identical, its copy is
//          kept, the other files are converted, the node serves. With the folder writable again, the next start retries:
//          the file converts and no backup folder is left; a third start changes nothing.
// Gated: MESSAGE_SENDER_UPGRADE_BASE_APP=<a released build's autobyteus-server-ts/dist/app.js> (built from its own
// checkout), and a current build of this checkout (pnpm -C autobyteus-server-ts build). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" MESSAGE_SENDER_UPGRADE_BASE_APP=<path> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts --no-watch
// Optional: MESSAGE_SENDER_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt; MESSAGE_SENDER_UPGRADE_KEEP=1 keeps the data roots.

// Real paths: a build's app.js starts only when its `import.meta.url` equals `process.argv[1]` (on macOS `/tmp` is
// `/private/tmp`), so the path given to node must be the file's real path.
// An empty path is no build: `realpathSync("")` is the working directory, which would open the gate with no released build.
const realOrEmpty = (file: string) => { if (!file) return ""; try { return realpathSync(file); } catch { return ""; } };
const BASE_APP = realOrEmpty(process.env.MESSAGE_SENDER_UPGRADE_BASE_APP?.trim() || "");
const THIS_APP = realOrEmpty(path.resolve("dist/app.js"));
const ENABLED = Boolean(BASE_APP) && Boolean(THIS_APP);
const EVIDENCE_DIR = process.env.MESSAGE_SENDER_E2E_EVIDENCE_DIR?.trim() || "";
const NATIVE = "autobyteus";
const NATIVE_KEY = "ms-native";
const MIGRATION_ID = "20261130_message_sender_marks";
const PACKET_START = "You have a new task";
const HEADING_START = 'From the owner of node "alpha":';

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
    for (const name of names) { const full = path.join(current, name); if (statSync(full).isDirectory()) walk(full); else found.push(full); }
  };
  walk(dir);
  return found;
};
const traceFiles = (memoryDir: string) => filesUnder(memoryDir).filter((file) => /raw_traces.*\.jsonl$/.test(file));
const traceFilesHolding = (memoryDir: string, marker: string) => traceFiles(memoryDir).filter((file) => readFileSync(file, "utf8").includes(marker));
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("") : JSON.stringify(content ?? "");

/** A stand-in for LM Studio (as message-sender-built-server.e2e.test.ts): `NATIVE_CALL:{…}` calls that tool, else `OK`. */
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
    const base = { id: `up-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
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
const userTextsOf = (lm: FakeModel) => lm.requests.flatMap((request) => (request.messages as Json[]).filter((message) => message.role === "user").map((message) => textOf(message.content)));

/** One node: a build's `dist/app.js` on a data root (the root can be re-pointed to a copy). */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  constructor(readonly label: string, public root: string, private readonly lm: FakeModel, public app: string) {}
  get memory() { return path.join(this.root, "memory"); }
  get url() { return `http://127.0.0.1:${this.port}`; }
  get database() { return path.join(this.root, "db", "test.db"); }
  async start(): Promise<void> {
    await this.stop(); // a case that failed may have left this node running on its port
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.lm.origin });
    this.logs = "";
    this.child = spawn(process.execPath, [this.app, "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { cwd: path.dirname(path.dirname(this.app)), env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(async () => {
      if (this.child!.exitCode !== null) throw new Error(`${this.label} exited: ${this.logs.slice(-3000)}`);
      return (await fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false));
    }, `${this.label} ready`, 180_000);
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
  async open(route: string): Promise<{ frames: Frame[]; socket: WebSocket; close: () => void }> {
    const frames: Frame[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${this.port}/ws/${route}`);
    socket.on("message", (raw: unknown) => { try { const parsed = JSON.parse(String(raw)) as Frame; if (typeof parsed.type === "string") frames.push(parsed); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${this.label} ${route} CONNECTED`, 60_000);
    if (/^agent-(team|org)\//.test(route)) await until(() => frames.some((frame) => frame.type === "RUN_TREE_SNAPSHOT" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${route} snapshot`, 60_000);
    return { frames, socket, close: () => socket.terminate() };
  }
  ledger(): Json | undefined {
    const database = new DatabaseSync(this.database);
    try { return database.prepare("SELECT status, attempts FROM app_data_migration_records WHERE migration_id = ?").get(MIGRATION_ID) as Json | undefined; }
    finally { database.close(); }
  }
}

/** Every trace file under a data root's `memory/`, by its path relative to `memory/`, with its bytes. */
const snapshot = (memoryDir: string) => new Map(traceFiles(memoryDir).map((file) => [path.relative(memoryDir, file), readFileSync(file)]));

const DROPPABLE = new Set(["media", "file_attachments", "dedupe_key"]);
/** `[]`, `{}`, or an object whose every value is an empty array (the native recorder's `{images:[],audio:[],video:[]}`). */
const isEmptyValue = (value: unknown): boolean => value === null || value === undefined
  || (Array.isArray(value) && value.length === 0)
  || (typeof value === "object" && !Array.isArray(value) && Object.values(value as Json).every((entry) => isEmptyValue(entry)));
/**
 * Compares a released trace file with its upgraded form, line by line: a packet line must become a notice trace with
 * every other field equal; a peer heading must gain `peer_owner_node`; every other line must be byte-identical.
 */
const compareUpgraded = (before: Buffer, after: Buffer) => {
  const oldLines = before.toString("utf8").split("\n");
  const newLines = after.toString("utf8").split("\n");
  const out = { packets: 0, headings: 0, identical: 0, droppedEmpty: [] as string[], problems: [] as string[] };
  if (oldLines.length !== newLines.length) { out.problems.push(`line count ${oldLines.length} → ${newLines.length}`); return out; }
  oldLines.forEach((line, index) => {
    if (!line.trim()) { if (newLines[index] !== line) out.problems.push(`line ${index}: blank changed`); return; }
    const record = JSON.parse(line) as Json;
    const content = String(record.content ?? "");
    const isPacket = record.trace_type === "user" && content.startsWith(PACKET_START) && !record.sender_id;
    const isHeading = record.trace_type === "user" && content.startsWith(HEADING_START);
    if (!isPacket && !isHeading) {
      if (newLines[index] === line) out.identical += 1; else out.problems.push(`line ${index}: changed (${record.trace_type})`);
      return;
    }
    const converted = JSON.parse(newLines[index]!) as Json;
    for (const [key, value] of Object.entries(record)) {
      if (key === "trace_type") continue;
      // A notice trace has no `media`, `file_attachments` or `dedupe_key` (the current recorder's shape); the migration
      // converts only a packet whose media and attachments are empty, so only an empty value may go.
      if (isPacket && DROPPABLE.has(key) && !(key in converted)) {
        if (key !== "dedupe_key" && !isEmptyValue(value)) out.problems.push(`line ${index}: ${key} dropped though not empty`);
        else out.droppedEmpty.push(key);
        continue;
      }
      if (JSON.stringify(converted[key]) !== JSON.stringify(value)) out.problems.push(`line ${index}: ${key} not kept`);
    }
    if (isPacket) {
      if (converted.trace_type !== "system_task_notification" || converted.sender_id !== "system.task_delegation") out.problems.push(`line ${index}: packet not a notice (${converted.trace_type}, ${converted.sender_id})`);
      else out.packets += 1;
    } else if (converted.trace_type !== "user" || converted.peer_owner_node !== "alpha") out.problems.push(`line ${index}: heading not marked (${converted.peer_owner_node})`);
    else out.headings += 1;
  });
  return out;
};

describe.runIf(ENABLED)("an upgrade of runs a released build stored (autobyteus-677, API/E2E)", () => {
  let base = "";
  let lm: FakeModel;
  let alpha: Node;
  let beta: Node;
  let model = "";
  const receipt: Json = { baseApp: BASE_APP };
  const ids: Json = {};
  const workspace = () => path.join(base, "workspace");
  const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const native = () => ({ workspaceRootPath: workspace(), llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: NATIVE });
  const agentDefinition = (node: Node, name: string, toolNames: string[]) => node.gql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name, role: "assistant", description: `${name} (upgrade E2E)`, instructions: "Follow the request.", toolNames,
      defaultLaunchConfig: { runtimeKind: NATIVE, llmModelIdentifier: model } } }).then((data) => data.createAgentDefinition.id);
  const teamDefinition = (node: Node, name: string, coordinator: string, members: Array<[string, string]>) => node.gql(
    "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
    { input: { name, description: name, instructions: "Deliver.", coordinatorMemberName: coordinator,
      nodes: members.map(([memberName, ref]) => ({ memberName, ref, refScope: "SHARED" })) } });
  const agentRun = async (node: Node, agentDefinitionId: string) => {
    const created = (await node.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input: { agentDefinitionId, ...native() } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId;
  };
  const turn = async (stream: Awaited<ReturnType<Node["open"]>>, agentRunId: string, content: string) => {
    const mark = stream.frames.length;
    sendE2eSendMessageCommand(stream.socket, { agent_run_id: agentRunId, content });
    await until(() => stream.frames.slice(mark).some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), `turn: ${content.slice(0, 50)}`, 120_000);
  };
  const conversation = async (node: Node, runId: string) =>
    historyEntriesOfFrames((await node.gql<{ getRunProjection: { conversation: HistoryFrame[] } }>("query($runId: String!) { getRunProjection: agentRunHistoryPage(agentRunId: $runId) { conversation: frames } }", { runId })).getRunProjection.conversation ?? []);
  const memberConversation = async (node: Node, teamRunId: string, agentRunId: string) =>
    historyEntriesOfFrames((await node.gql<{ getTeamMemberRunProjection: { conversation: HistoryFrame[] } }>("query($t: String!, $a: String!) { getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: \"agent_team\", runId: $t }) { conversation: frames } }",
      { t: teamRunId, a: agentRunId })).getTeamMemberRunProjection.conversation ?? []);
  /** The trace file holding `marker`, apart from the delegator's own. */
  const delegatedTrace = async (node: Node, marker: string, exclude: string) => {
    await until(() => traceFilesHolding(node.memory, marker).some((file) => !file.includes(exclude)), `the run holding ${marker}`, 120_000);
    return traceFilesHolding(node.memory, marker).find((file) => !file.includes(exclude))!;
  };
  const copyRoot = async (from: string, to: string) => { await fs.rm(to, { recursive: true, force: true }); await fs.cp(from, to, { recursive: true }); };
  const backupFolder = (root: string) => path.join(root, "app-data-migration-backups", MIGRATION_ID);

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "message-sender-upgrade-")));
    await fs.mkdir(workspace(), { recursive: true });
    lm = await startFakeLmStudio();
    alpha = new Node("alpha", path.join(base, "alpha"), lm, BASE_APP);
    beta = new Node("beta", path.join(base, "beta"), lm, BASE_APP);
    await alpha.start();
    await beta.start();
    const models = (await beta.gql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((entry) => entry.modelIdentifier));
    model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");

    // --- The released build writes the runs (beta is the node to upgrade). ---
    // Local delegations: a lead delegates to an agent and to a Team.
    await agentDefinition(beta, "Upg Writer", []);
    const crewLead = await agentDefinition(beta, "Upg Crew Lead", []);
    await teamDefinition(beta, "Upg Crew", "lead", [["lead", crewLead]]);
    ids.lead = await agentRun(beta, await agentDefinition(beta, "Upg Lead", ["delegate_task"]));
    const leadStream = await beta.open(`agent/${ids.lead}`);
    await turn(leadStream, ids.lead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: "/upg_writer", description: "Draft it. UPG-PACKET-AGENT" } })}`);
    await turn(leadStream, ids.lead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: "/upg_crew", description: "Review it. UPG-PACKET-TEAM" } })}`);
    leadStream.close();
    ids.agentTrace = await delegatedTrace(beta, "UPG-PACKET-AGENT", ids.lead);
    ids.teamTrace = await delegatedTrace(beta, "UPG-PACKET-TEAM", ids.lead);

    // An Org: its manager delegates to its worker (an Org task agent).
    const manager = await agentDefinition(beta, "Upg Manager", ["delegate_task"]);
    const worker = await agentDefinition(beta, "Upg Worker", []);
    const org = (await beta.gql("mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) { id } }",
      { input: { name: "Upg Org", description: "Upg Org", instructions: "Deliver.", handoffs: [], members: [
        { memberName: "manager", ref: manager, refType: "AGENT", refScope: "SHARED" }, { memberName: "worker", ref: worker, refType: "AGENT", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
    const orgRun = (await beta.gql("mutation($i: CreateAgentOrgRunInput!) { createAgentOrgRun(input: $i) { success message agentOrgRunId } }",
      { i: { agentOrgDefinitionId: org, rootConfiguration: native(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    expect(orgRun.success, orgRun.message).toBe(true);
    ids.orgRun = orgRun.agentOrgRunId;
    const orgTree = (await beta.gql("query($id: String!) { getAgentOrgRunConfig(orgRunId: $id) { executionTree } }", { id: ids.orgRun })).getAgentOrgRunConfig.executionTree;
    ids.orgManager = orgTree.rootOrg.members.find((member: Json) => member.address === "/manager").agentRunId;
    const orgStream = await beta.open(`agent-org/${ids.orgRun}`);
    orgStream.socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: ids.orgRun, target_agent_run_id: ids.orgManager,
      command_id: randomUUID(), message_id: `up-${randomUUID()}`, dedupe_key: `agent_run_input:up:${randomUUID()}`, context_file_paths: [], image_urls: [],
      content: `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { recipient_address: "/worker", description: "Write it. UPG-PACKET-ORG" } })}` } }));
    ids.orgTrace = await delegatedTrace(beta, "UPG-PACKET-ORG", ids.orgManager);
    await until(() => userTextsOf(lm).some((text) => text.includes("UPG-PACKET-ORG") && text.startsWith(PACKET_START)), "the Org task agent's model read the packet", 90_000);
    orgStream.close();

    // A peer: alpha's agent delegates to an agent and a Team on beta; alpha's owner writes into both.
    // The RELEASED build pairs as releases up to v1.5.15-beta.5 do: the collaboration switch on, an invite accepted
    // (autobyteus-661 replaced both; this build's first start then marks such a pairing "Pair again").
    for (const node of [alpha, beta]) await node.gql("mutation { setRemoteCollaborationEnabled(enabled: true) { enabled } }");
    const invite = await beta.gql("mutation { createPeerInvite { inviteText } }");
    const paired = (await alpha.gql("mutation($inviteText: String!, $name: String!, $nameOnInviter: String) { acceptPeerInvite(inviteText: $inviteText, name: $name, nameOnInviter: $nameOnInviter) { nodeId name baseUrl paired } }",
      { inviteText: invite.createPeerInvite.inviteText, name: "beta", nameOnInviter: "alpha" })).acceptPeerInvite;
    await agentDefinition(beta, "Upg Analyst", []);
    const reviewLead = await agentDefinition(beta, "Upg Review Lead", []);
    await teamDefinition(beta, "Upg Review Crew", "lead", [["lead", reviewLead]]);
    ids.alphaLead = await agentRun(alpha, await agentDefinition(alpha, "Upg Remote Lead", ["delegate_task"]));
    const alphaStream = await alpha.open(`agent/${ids.alphaLead}`);
    await turn(alphaStream, ids.alphaLead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { node: "beta", recipient_address: "/upg_analyst", description: "Check it. UPG-REMOTE-AGENT-PKT" } })}`);
    await turn(alphaStream, ids.alphaLead, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task", arguments: { node: "beta", recipient_address: "/upg_review_crew", description: "Check it. UPG-REMOTE-TEAM-PKT" } })}`);
    alphaStream.close();
    ids.remoteTrace = await delegatedTrace(beta, "UPG-REMOTE-AGENT-PKT", "\u0000");
    ids.remoteTeamTrace = await delegatedTrace(beta, "UPG-REMOTE-TEAM-PKT", "\u0000");
    ids.remoteRun = path.basename(path.dirname(ids.remoteTrace));
    ids.remoteMember = path.basename(path.dirname(ids.remoteTeamTrace));
    ids.remoteTeam = path.basename(path.dirname(path.dirname(ids.remoteTeamTrace)));
    const fromAlpha = async (runKind: "agent" | "agent_team", rootRunId: string, agentRunId: string, content: string, marker: string) => {
      const frames: Frame[] = [];
      const socket = new WebSocket(`ws://127.0.0.1:${alpha.port}/ws/peer-run/${encodeURIComponent(paired.nodeId as string)}/${runKind}/${encodeURIComponent(rootRunId)}/${encodeURIComponent(agentRunId)}`);
      socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* not JSON */ } });
      await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
      await until(() => frames.some((frame) => frame.type === "AGENT_STREAM_SNAPSHOT"), `${agentRunId} on alpha's /ws/peer-run`, 60_000);
      sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content });
      await until(() => traceFilesHolding(beta.memory, marker).length > 0 && userTextsOf(lm).some((text) => text.includes(marker)), `${marker} stored on beta`, 90_000);
      socket.terminate();
    };
    await fromAlpha("agent", ids.remoteRun, ids.remoteRun, "status? UPG-OWNER-RUN", "UPG-OWNER-RUN");
    await fromAlpha("agent_team", ids.remoteTeam, ids.remoteMember, "status? UPG-OWNER-MEMBER", "UPG-OWNER-MEMBER");
    await wait(3_000); // the turns end and their traces are flushed
    await Promise.all([alpha.stop(), beta.stop()]);

    // What the released build stored: each packet and heading as a user trace (the shapes the migration converts).
    const released = (file: string, marker: string) => readFileSync(file, "utf8").split("\n").filter((line) => line.includes(marker)).map((line) => JSON.parse(line) as Json)
      .map((record) => ({ trace_type: record.trace_type, sender_id: record.sender_id ?? null, peer_owner_node: record.peer_owner_node ?? null, start: String(record.content).slice(0, 40) }));
    receipt.released = {
      agent: released(ids.agentTrace, "UPG-PACKET-AGENT"), team: released(ids.teamTrace, "UPG-PACKET-TEAM"), org: released(ids.orgTrace, "UPG-PACKET-ORG"),
      remote: released(ids.remoteTrace, "UPG-REMOTE-AGENT-PKT"), remoteTeam: released(ids.remoteTeamTrace, "UPG-REMOTE-TEAM-PKT"),
      ownerRun: released(ids.remoteTrace, "UPG-OWNER-RUN"), ownerMember: released(ids.remoteTeamTrace, "UPG-OWNER-MEMBER"),
    };
    for (const [key, list] of Object.entries(receipt.released as Record<string, Json[]>)) expect(list.map((r) => r.trace_type), `released ${key}`).toContain("user");
    expect(beta.ledger(), "the released build has no such migration").toBeUndefined();
    // Pristine copies of what the released build left. The upgrade itself runs in place: a standalone run records its
    // memory folder as an absolute path (run_metadata.json `memoryDir`), so a copy at another path would still read the
    // original folder's traces.
    await copyRoot(path.join(base, "beta"), path.join(base, "beta-released"));
    await copyRoot(path.join(base, "alpha"), path.join(base, "alpha-released"));
  }, 900_000);

  afterAll(async () => {
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (lm) await lm.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "message-sender-upgrade.json"), `${JSON.stringify(receipt, null, 2).split(base).join("<data-root>")}\n`);
    }
    if (base) {
      for (const file of filesUnder(base)) await fs.chmod(path.dirname(file), 0o755).catch(() => undefined);
      // MESSAGE_SENDER_UPGRADE_KEEP=1 keeps the data roots for inspection (printed); the caller removes them.
      if (process.env.MESSAGE_SENDER_UPGRADE_KEEP) console.info(`message-sender upgrade: data roots kept at ${base}`);
      else await fs.rm(base, { recursive: true, force: true });
    }
  }, 120_000);

  it("UP-001: this build's first start converts the released runs, keeps every other byte, leaves no backup, and reads them back as notices and as alpha's owner; a second start changes nothing", async () => {
    const upgraded = path.join(base, "beta"); // in place, as an upgrade runs
    // Planted beside the real runs: an unparseable trace file (a packet line, then a broken one) and a Memory Sync import.
    const packetLine = readFileSync(ids.agentTrace, "utf8").split("\n").find((line) => line.includes("UPG-PACKET-AGENT"))!;
    const unparseable = path.join(upgraded, "memory", "agents", "upg_damaged_run", "raw_traces_active.jsonl");
    const imported = path.join(upgraded, "memory", "imports", "other_node", "agents", "upg_imported_run", "raw_traces_active.jsonl");
    for (const [file, text] of [[unparseable, `${packetLine}\n{ not json\n`], [imported, `${packetLine}\n`]] as const) {
      await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, text);
    }
    const before = snapshot(path.join(upgraded, "memory"));
    const alphaCopy = path.join(base, "alpha"); // in place
    const alphaBefore = snapshot(path.join(alphaCopy, "memory"));

    beta.root = upgraded; beta.app = THIS_APP;
    alpha.root = alphaCopy; alpha.app = THIS_APP;
    await beta.start();
    await alpha.start();
    const after = snapshot(path.join(upgraded, "memory"));
    const totals = { packets: 0, headings: 0, identical: 0, droppedEmpty: [] as string[] };
    const problems: string[] = [];
    for (const [relative, bytes] of before) {
      const now = after.get(relative);
      if (!now) { problems.push(`${relative}: gone`); continue; }
      if (relative.startsWith(`imports${path.sep}`) || relative.includes("upg_damaged_run")) { if (!now.equals(bytes)) problems.push(`${relative}: changed`); continue; }
      const compared = compareUpgraded(bytes, now);
      totals.packets += compared.packets; totals.headings += compared.headings; totals.identical += compared.identical;
      totals.droppedEmpty.push(...compared.droppedEmpty);
      problems.push(...compared.problems.map((problem) => `${relative}: ${problem}`));
    }
    const alphaAfter = snapshot(path.join(alphaCopy, "memory"));
    const alphaChanged = [...alphaBefore].filter(([relative, bytes]) => !alphaAfter.get(relative)?.equals(bytes)).map(([relative]) => relative);
    const readBack: Record<string, Json[]> = {
      agent: await conversation(beta, path.basename(path.dirname(ids.agentTrace))),
      teamCoordinator: await memberConversation(beta, path.basename(path.dirname(path.dirname(ids.teamTrace))), path.basename(path.dirname(ids.teamTrace))),
      orgTaskAgent: await conversation(beta, path.basename(path.dirname(ids.orgTrace))).catch((error: Error) => [{ error: error.message }]),
      remote: await conversation(beta, ids.remoteRun),
      remoteMember: await memberConversation(beta, ids.remoteTeam, ids.remoteMember),
    };
    const rows = (entries: Json[]) => entries.map((entry) => ({ kind: entry.kind ?? null, role: entry.role ?? null, senderId: entry.senderId ?? null, peerOwnerNode: entry.peerOwnerNode ?? null,
      start: String(entry.content ?? entry.error ?? "").slice(0, 32) }));
    receipt.upgrade = { betaLedger: beta.ledger(), alphaLedger: alpha.ledger(), totals, problems, alphaChanged,
      backupLeft: existsSync(backupFolder(upgraded)), sharedBackupsLeft: existsSync(path.join(upgraded, "app-data-migration-backups")),
      warningLogged: beta.logs.includes(`${MIGRATION_ID}: 1 trace file(s) that cannot be parsed were left as they are`),
      readBack: Object.fromEntries(Object.entries(readBack).map(([key, entries]) => [key, rows(entries)])) };
    expect(problems, "every other line byte-identical, every converted line keeps its fields").toEqual([]);
    expect(totals.packets, "the five released packets").toBe(5);
    expect(totals.headings, "the two peer headings").toBe(2);
    expect(beta.ledger()).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS" });
    expect(receipt.upgrade.warningLogged, "the unparseable file is named in the log").toBe(true);
    expect(alpha.ledger()).toMatchObject({ status: "SUCCEEDED" });
    expect(alphaChanged, "alpha's runs (no packet, no heading) are byte-identical").toEqual([]);
    expect(receipt.upgrade.backupLeft || receipt.upgrade.sharedBackupsLeft, "no backup folder").toBe(false);
    for (const key of ["agent", "teamCoordinator", "orgTaskAgent", "remote", "remoteMember"] as const) {
      const entries = readBack[key];
      expect(entries.filter((entry) => entry.kind === "system_task_notification" && entry.senderId === "system.task_delegation").length, `${key}: one New task notice`).toBe(1);
      expect(entries.filter((entry) => entry.role === "user" && String(entry.content).startsWith(PACKET_START)), `${key}: no packet as a user row`).toEqual([]);
    }
    for (const key of ["remote", "remoteMember"] as const) {
      expect(readBack[key].filter((entry) => entry.role === "user" && String(entry.content).startsWith(HEADING_START)).map((entry) => entry.peerOwnerNode), `${key}: alpha's owner`).toEqual(["alpha"]);
    }
    // The second start changes nothing.
    const attempts = beta.ledger()?.attempts;
    await beta.stop();
    await beta.start();
    const again = snapshot(path.join(upgraded, "memory"));
    expect([...after].filter(([relative, bytes]) => !again.get(relative)?.equals(bytes)).map(([relative]) => relative)).toEqual([]);
    expect(beta.ledger()).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS", attempts });
    await Promise.all([alpha.stop(), beta.stop()]);
  }, 600_000);

  it("UP-002: a rewrite that cannot write (a read-only run folder) fails the attempt, leaves the file byte-identical and keeps its copy; the next start converts it and leaves no backup; a third start changes nothing", async () => {
    // The released state again, in place (UP-001 upgraded it).
    const upgraded = path.join(base, "beta");
    await copyRoot(path.join(base, "beta-released"), upgraded);
    const memory = path.join(upgraded, "memory");
    const target = path.join(memory, path.relative(path.join(base, "beta", "memory"), ids.remoteTrace));
    const original = readFileSync(target);
    const before = snapshot(memory);
    await fs.chmod(path.dirname(target), 0o555);
    beta.root = upgraded; beta.app = THIS_APP;
    try {
      await beta.start();
      const failed = { ledger: beta.ledger(), targetIdentical: readFileSync(target).equals(original),
        keptCopy: existsSync(path.join(backupFolder(upgraded), "memory", path.relative(memory, target))),
        health: (await fetch(`${beta.url}/rest/health`)).status,
        othersConverted: [...before].filter(([relative]) => relative !== path.relative(memory, target)).filter(([relative, bytes]) => !readFileSync(path.join(memory, relative)).equals(bytes)).length };
      receipt.injectedFailure = { failed };
      expect(failed.ledger).toMatchObject({ status: "FAILED" });
      expect(failed.targetIdentical, "the file the rewrite could not replace is byte-identical").toBe(true);
      expect(failed.keptCopy, "its copy is kept (the restore could not write either)").toBe(true);
      expect(failed.health).toBe(200);
      expect(failed.othersConverted, "the other released files were converted").toBe(4);
      await beta.stop();
    } finally {
      await fs.chmod(path.dirname(target), 0o755);
    }
    await beta.start();
    const retried = { ledger: beta.ledger(), compared: compareUpgraded(original, readFileSync(target)), backupLeft: existsSync(backupFolder(upgraded)),
      sharedBackupsLeft: existsSync(path.join(upgraded, "app-data-migration-backups")) };
    receipt.injectedFailure.retried = retried;
    expect(retried.ledger).toMatchObject({ status: "SUCCEEDED" });
    expect(retried.compared.problems).toEqual([]);
    expect([retried.compared.packets, retried.compared.headings]).toEqual([1, 1]);
    expect(retried.backupLeft || retried.sharedBackupsLeft, "no backup folder after the retry").toBe(false);
    const converted = snapshot(memory);
    const attempts = beta.ledger()?.attempts;
    await beta.stop();
    await beta.start();
    const third = snapshot(memory);
    expect([...converted].filter(([relative, bytes]) => !third.get(relative)?.equals(bytes)).map(([relative]) => relative)).toEqual([]);
    expect(beta.ledger()).toMatchObject({ status: "SUCCEEDED", attempts });
    receipt.injectedFailure.third = { ledger: beta.ledger() };
    await beta.stop();
  }, 600_000);
});
