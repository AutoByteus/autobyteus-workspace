/**
 * A run a peer node delegated here switches its agent runtime like a local run (autobyteus-18: REQ-001 … REQ-003; AC-001 …
 * AC-004; TESTING.md Rule 10, there and back with a restart between the Save and the message of the return).
 *
 * Two built servers (`dist/app.js`), "alpha" (the delegating node) and "beta" (the node that runs the delegated run), each
 * with its own data root, database, HOME and port, turn remote collaboration on and pair with one invite as the owner does
 * on the Nodes page. Only models are scripted: Antigravity is the scripted AGY CLI (tests/fixtures/agy-failure-cli.mjs,
 * `linked_skills`: `CALL_TOOL:{…}` makes the agent call the real agent tool and reply `CALLED:<result>`), and beta's native
 * runtime talks to a test-owned LM Studio stand-in (`LMSTUDIO_HOSTS`) offering a 32k and an 8k model. Every action enters
 * through a real surface: GraphQL Settings on beta (stop, model options, Save), the composer WebSocket of a run, and the
 * agents' own tool calls (`delegate_task`, `send_message_to` with `node`).
 *
 *   PRS-01 alpha's agent delegates beta's shared Worker (native, 32k). Beta's owner stops the run. Its model options offer the
 *          8k model and its Save is a hand-over, not the capacity refusal (AC-002); a Save with Antigravity is UPDATED with
 *          the approved text and a pending switch, `delegatedFrom` kept (AC-001); the previous runtime again cancels it
 *          (AC-001); Antigravity again. Opening the run's view does not make the switch. Alpha's agent then messages the run
 *          by its run ID: the run answers on Antigravity in the same run (a new Antigravity session, archived native segment,
 *          the marker first in the new file, the earlier conversation in the live view and the stored projection), and its
 *          reply reaches alpha's agent from node beta (AC-003, REQ-003).
 *   PRS-02 beta's owner stops the run, saves the native runtime, beta RESTARTS, and beta's user sends the message: the native
 *          runtime answers in the same run with the notice before the text (AC-004, the switch back). Then Antigravity once
 *          more from beta's user, whose message asks the run to answer alpha: the reply reaches alpha's agent. A fourth hop
 *          back to the native runtime is made by alpha's agent's message by run ID (REQ-002/REQ-003): the native runtime
 *          receives the notice, then alpha's message. `delegatedFrom` is unchanged throughout; the chat keeps every marker.
 *
 * Gate (as the sibling suites): RUN_AGY_FAILURE_E2E=1 with ANTIGRAVITY_CLI_COMMAND. Prerequisite: `pnpm -C autobyteus-server-ts
 * build`. No credentials, no provider calls. About 2 minutes. Run (from the repository root, with a clean environment):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND="$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts --no-watch
 * Optional PEER_RUNTIME_SWITCH_E2E_EVIDENCE_DIR keeps a JSON receipt per case and both servers' logs.
 */
import { once } from "node:events";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { createServer as createHttpServer, type Server } from "node:http";
import { createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { pairNodes } from "../helpers/pair-nodes.js";
import { buildE2eClientCommandIds } from "../helpers/websocket-command-helpers.js";
import { shownText } from "../helpers/agent-stream-frames.js";

import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
const SERVER_DIR = path.resolve(__dirname, "../../..");
const AGY_CLI = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const ENABLED = process.env.RUN_AGY_FAILURE_E2E === "1" && path.isAbsolute(AGY_CLI) && existsSync(AGY_CLI)
  && spawnSync(AGY_CLI, ["--version"], { stdio: "ignore" }).status === 0 && existsSync(path.join(SERVER_DIR, "dist", "app.js"));
const EVIDENCE_DIR = process.env.PEER_RUNTIME_SWITCH_E2E_EVIDENCE_DIR?.trim() || "";
const AGY = "antigravity_cli";
const NATIVE = "autobyteus";
const AGY_MODEL = "gemini-3.8-flash-low";
const NATIVE_BIG = "prs-native-32k";
const NATIVE_SMALL = "prs-native-8k";
const HANDOVER = "system.runtime_handover";
const SAVED_TEXT = "Agent runtime and model saved. The agent runtime changes when you send your next message.";

type Json = Record<string, any>;
type Frame = { type: string; payload: Json };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, label: string, ms = 60_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { const value = await probe(); if (value !== undefined && value !== null && value !== false) return value as T; } catch (error) { last = error; }
    await wait(200);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}${last ? ` (${String(last)})` : ""}`);
};
const freePort = () => new Promise<number>((resolve) => { const server = createServer(); server.listen(0, "127.0.0.1", () => {
  const address = server.address(); const port = typeof address === "object" && address ? address.port : 0; server.close(() => resolve(port)); }); });
const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const callTool = (name: string, args: object) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const objectsIn = (value: unknown): Json[] => Array.isArray(value) ? value.flatMap(objectsIn)
  : value && typeof value === "object" ? [value as Json, ...Object.values(value).flatMap(objectsIn)] : [];
const stringsOf = (value: unknown): string[] => objectsIn(value).flatMap((record) => Object.values(record)).filter((entry): entry is string => typeof entry === "string");
const readRaw = (file: string): Json[] => {
  try { return readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json); } catch { return []; }
};
/** The tool result an agent reports (`CALLED:<MCP result>`), its structured content or its text. */
const toolResult = (called: string): Json => {
  const raw = JSON.parse(called) as Json;
  if (raw.structuredContent && typeof raw.structuredContent === "object") return { ...raw.structuredContent, isError: raw.isError === true };
  const text = raw.content?.find?.((part: Json) => part.type === "text")?.text;
  try { return { ...JSON.parse(text), isError: raw.isError === true }; } catch { return { text: text ?? called, isError: raw.isError === true }; }
};

/** A stand-in for LM Studio: two models (32k and 8k context) on GET, a streamed chat completion on POST; it records every request. */
const startFakeLmStudio = async () => {
  const requests: Json[] = [];
  const server: Server = createHttpServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [[NATIVE_BIG, 32768], [NATIVE_SMALL, 8192]].map(([key, size]) => ({ key, max_context_length: size,
        loaded_instances: [{ config: { context_length: size } }] })) }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    requests.push(body);
    const chunk = (delta: Json, finish: string | null) => ({ id: `prs-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model,
      choices: [{ index: 0, delta, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk({ role: "assistant", content: `NATIVE-REPLY-${requests.length}` }, null))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, requests, close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); } };
};

/** A built server on its own data root; `start` after `stop` reuses the root and the port (its peer keeps its address). */
class NodeServer {
  child: ChildProcess | null = null;
  logs = "";
  readonly url: string;
  constructor(readonly name: string, readonly root: string, readonly port: number, private readonly extraEnv: NodeJS.ProcessEnv) {
    this.url = `http://127.0.0.1:${port}`;
  }
  get memory() { return path.join(this.root, "memory"); }
  async start(): Promise<void> {
    // Never a server on the user's own data (the PM's rule after autobyteus-675; autobyteus-685): refuse a root under ~/.autobyteus.
    const userData = path.join(os.homedir(), ".autobyteus");
    if (!path.relative(userData, path.resolve(this.root)).startsWith("..")) throw new Error(`Refusing to start ${this.name} on data under ~/.autobyteus`);
    for (const dir of ["home", "db", "workspace"]) await fs.mkdir(path.join(this.root, dir), { recursive: true });
    // The node keeps its settings (Remote Collaboration on) in this file: write it on the first start only.
    if (!existsSync(path.join(this.root, ".env"))) await fs.writeFile(path.join(this.root, ".env"), `AUTOBYTEUS_SERVER_HOST=${this.url}\nAPP_ENV=test\n`);
    const env: NodeJS.ProcessEnv = Object.fromEntries(["PATH", "USER", "LANG", "TMPDIR", "SHELL"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), DATABASE_URL: `file:${path.join(this.root, "db", "production.db")}`, AUTOBYTEUS_SERVER_HOST: this.url,
      AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills",
      AGY_FAKE_ARGV_LOG: path.join(this.root, "agy-launches.jsonl"), ...this.extraEnv, ...builtServerLaunchEnvironment() });
    const child = spawn(process.execPath, [path.join(SERVER_DIR, "dist", "app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { cwd: SERVER_DIR, env, stdio: ["ignore", "pipe", "pipe"] });
    this.child = child;
    child.stdout!.on("data", (chunk) => { this.logs += String(chunk); });
    child.stderr!.on("data", (chunk) => { this.logs += String(chunk); });
    for (const deadline = Date.now() + 180_000; ; await wait(200)) {
      if (child.exitCode !== null || child.signalCode !== null) throw new Error(`${this.name} exited: ${this.logs.slice(-2000)}`);
      if (Date.now() > deadline) throw new Error(`${this.name} not ready: ${this.logs.slice(-2000)}`);
      if (await this.gql("{__typename}").then(() => true, () => false)) break;
    }
  }
  async stop(): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    const force = setTimeout(() => child.kill("SIGKILL"), 15_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  async gql(query: string, variables: Json = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: Json; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  }
  launches(): Json[] { return readRaw(path.join(this.root, "agy-launches.jsonl")); }
}

describe.runIf(ENABLED)("a run a peer node delegated here switches its agent runtime like a local run (autobyteus-18)", () => {
  let root = "";
  let alpha: NodeServer;
  let beta: NodeServer;
  let lm: Awaited<ReturnType<typeof startFakeLmStudio>>;
  const sockets: WebSocket[] = [];
  const ids: Json = {};
  const receipts: Json = {};

  /** One connection to a run's own stream; the frames it receives, in order. */
  const openRun = async (node: NodeServer, runId: string) => {
    const frames: Frame[] = [];
    const socket = new WebSocket(`${node.url.replace(/^http/, "ws")}/ws/agent/${runId}`);
    sockets.push(socket);
    socket.on("message", (raw: unknown) => {
      try { const parsed = JSON.parse(String(raw)) as Json; if (typeof parsed.type === "string") frames.push({ type: parsed.type, payload: parsed.payload ?? {} }); }
      catch { /* not a frame */ }
    });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${node.name} ${runId} CONNECTED`, 120_000);
    return { socket, frames };
  };
  /** The run's user writes in its composer (the run's own stream, as the app does). */
  const compose = async (node: NodeServer, runId: string, content: string) => {
    const { socket, frames } = await openRun(node, runId);
    socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { ...buildE2eClientCommandIds(), context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
    return frames;
  };
  const conversation = async (node: NodeServer, runId: string) => historyEntriesOfFrames((await node.gql("query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}", { id: runId })).getRunProjection?.conversation ?? []);
  /** The run's user asks its agent to call one real agent tool; returns the tool result the agent reports. */
  const calls = async (node: NodeServer, runId: string, name: string, args: Json, ms = 120_000): Promise<Json> => {
    const called = (value: unknown) => (Array.isArray(value) ? value : []).filter((entry) => stringsOf(entry).some((text) => text.includes("CALLED:"))).map((entry) => JSON.stringify(entry));
    const before = new Set(called(await conversation(node, runId)));
    await compose(node, runId, callTool(name, args));
    const fresh = await until(async () => called(await conversation(node, runId)).find((entry) => !before.has(entry)), `${node.name} ${runId} result of ${name}`, ms);
    const text = stringsOf(JSON.parse(fresh)).find((value) => value.includes("CALLED:"))!;
    return toolResult(text.slice(text.indexOf("CALLED:") + "CALLED:".length));
  };
  /** The run's conversation shows a received message with this marker (not the sender's own tool call). */
  const receives = async (node: NodeServer, runId: string, marker: string, ms = 120_000) =>
    until(async () => stringsOf(await conversation(node, runId)).find((value) => value.includes(marker) && !value.includes("CALL_TOOL")), `${node.name} ${runId} receives ${marker}`, ms);

  /**
   * What an agent read when the message holding `marker` reached it: its stored trace record's text (autobyteus-688: the
   * row shows the sender apart from the text; the delivery header the agent read, with the sender's node, is in its input).
   */
  const readBy = async (node: NodeServer, runId: string, marker: string) => {
    const dir = path.join(node.memory, "agents", runId);
    const files = (await fs.readdir(dir).catch(() => [] as string[])).filter((name) => /^raw_traces.*\.jsonl$/.test(name));
    const records = (await Promise.all(files.map((name) => fs.readFile(path.join(dir, name), "utf8"))))
      .flatMap((text) => text.split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json));
    return records.filter((record) => record.trace_type === "user" && String(record.content ?? "").includes(marker)).map((record) => String(record.content)).join("\n");
  };

  const runDir = (runId: string) => path.join(beta.memory, "agents", runId);
  const metadata = async (runId: string) => JSON.parse(await fs.readFile(path.join(runDir(runId), "run_metadata.json"), "utf8")) as Json;
  const activeRecords = (runId: string) => readRaw(path.join(runDir(runId), "raw_traces_active.jsonl"));
  const segments = async (runId: string): Promise<Json[]> => existsSync(path.join(runDir(runId), "raw_traces_manifest.json"))
    ? (JSON.parse(await fs.readFile(path.join(runDir(runId), "raw_traces_manifest.json"), "utf8")) as { segments: Json[] }).segments.filter((entry) => entry.status === "complete") : [];
  const SAVE = `mutation($input: UpdateStoppedAgentRunSelectionInput!) { updateStoppedAgentRunSelection(input: $input) { success outcome message fieldErrors { path message } canonicalSelection { runtimeKind llmModelIdentifier } } }`;
  const save = async (runId: string, runtimeKind: string, llmModelIdentifier: string) =>
    (await beta.gql(SAVE, { input: { agentRunId: runId, runtimeKind, llmModelIdentifier, llmConfig: null } })).updateStoppedAgentRunSelection as Json;
  const isActiveOnBeta = async (runId: string) => {
    const groups = (await beta.gql("query{listWorkspaceRunHistory(limitPerAgent:50){agentDefinitions{runs{runId isActive}}}}")).listWorkspaceRunHistory as Json[];
    return groups.flatMap((group) => (group.agentDefinitions as Json[]).flatMap((definition) => definition.runs as Json[])).find((run) => run.runId === runId)?.isActive;
  };
  /** Beta's owner stops the run (Stop in the app); it is stopped afterwards. */
  const stopOnBeta = async (runId: string) => {
    for (const socket of sockets.splice(0)) socket.terminate();
    const stopped = (await beta.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })).terminateAgentRun as Json;
    await until(async () => (await isActiveOnBeta(runId)) === false, `${runId} stopped on beta (${JSON.stringify(stopped)})`, 30_000);
  };
  const reloadNativeModels = async () => {
    // The LM Studio provider is loaded on demand: ask for it, as the Settings page does.
    await beta.gql("mutation($providerId: String!, $runtimeKind: String) { reloadProviderModelCatalog(providerId: $providerId, runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
      { providerId: "LMSTUDIO", runtimeKind: NATIVE });
    const models = ((await beta.gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }", { runtimeKind: NATIVE }))
      .providerModelCatalogSnapshots as Json[]).flatMap((snapshot) => (snapshot.llmModels as Json[]).map((model) => model.modelIdentifier as string));
    return { big: models.find((id) => id.startsWith(`${NATIVE_BIG}:`)) ?? "", small: models.find((id) => id.startsWith(`${NATIVE_SMALL}:`)) ?? "", all: models };
  };
  const record = async (caseId: string, value: Json) => {
    receipts[caseId] = value;
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, `${caseId}.json`), JSON.stringify(value, null, 2));
  };

  beforeAll(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "peer-runtime-switch-e2e-")));
    lm = await startFakeLmStudio();
    alpha = new NodeServer("alpha", path.join(root, "alpha"), await freePort(), {});
    beta = new NodeServer("beta", path.join(root, "beta"), await freePort(), { LMSTUDIO_HOSTS: lm.origin });
    await Promise.all([alpha.start(), beta.start()]);
    for (const node of [alpha, beta]) await node.gql("mutation{setRemoteCollaborationEnabled(enabled:true){enabled}}");
    const paired = await pairNodes({ inviter: (q, v) => beta.gql(q, v), accepter: (q, v) => alpha.gql(q, v), inviterName: "beta", accepterName: "alpha" });
    expect(paired).toMatchObject({ name: "beta", paired: true });
    ids.alphaNodeId = (await (await fetch(`${alpha.url}/rest/remote-access/status`)).json() as Json).nodeId;
    const models = await reloadNativeModels();
    expect([models.big, models.small], `beta's native models: ${models.all.join(", ")}`).not.toContain("");
    ids.nativeBig = models.big; ids.nativeSmall = models.small;
  }, 300_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    if (EVIDENCE_DIR && alpha && beta) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true }).catch(() => undefined);
      await fs.writeFile(path.join(EVIDENCE_DIR, "alpha-server.log"), alpha.logs).catch(() => undefined);
      await fs.writeFile(path.join(EVIDENCE_DIR, "beta-server.log"), beta.logs).catch(() => undefined);
    }
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (lm) await lm.close();
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 60_000);

  it("PRS-01 (AC-001, AC-002, AC-003): beta's owner switches the peer-delegated run; alpha's agent messages it by run ID; it answers on the new runtime in the same run and its reply reaches alpha", async () => {
    // Alpha's agent delegates beta's shared Worker (native runtime, the 32k model) with the real delegate_task.
    const workerName = `Worker ${randomUUID().slice(0, 6)}`;
    await beta.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: { name: workerName, role: "engineer",
      description: "A shared worker", instructions: "Follow the request.", toolNames: [], skillNames: [],
      defaultLaunchConfig: { runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig, llmConfig: null } } });
    const delegatorDefinition = (await alpha.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
      name: `Delegator ${randomUUID().slice(0, 6)}`, role: "engineer", description: "Delegates", instructions: "Follow the request.", toolNames: ["delegate_task"], skillNames: [] } }))
      .createAgentDefinition.id;
    const created = (await alpha.gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
      agentDefinitionId: delegatorDefinition, workspaceRootPath: path.join(alpha.root, "workspace"), llmModelIdentifier: AGY_MODEL, autoExecuteTools: true,
      runtimeKind: AGY } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const delegator = created.runId as string;
    ids.delegator = delegator;
    const delegated = await calls(alpha, delegator, "delegate_task", { node: "beta", recipient_address: `/${segment(workerName)}`, description: "Draft the brief. Marker PRS-PACKET." });
    expect(delegated, JSON.stringify(delegated)).toMatchObject({ delegated: true, target_kind: "agent", node: "beta" });
    const runId = delegated.target_agent_run_id as string;
    ids.peerRun = runId;

    // On beta: a peer-started run on the native runtime that answered the work packet.
    await until(() => lm.requests.some((request) => JSON.stringify(request.messages ?? []).includes("PRS-PACKET")), "the native worker received the packet", 90_000);
    await until(async () => stringsOf(await conversation(beta, runId)).some((value) => value.includes("NATIVE-REPLY-")), "the native worker's answer in its run", 60_000);
    const original = await metadata(runId);
    expect(original).toMatchObject({ runId, runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig, startedAt: expect.any(String),
      delegatedFrom: { nodeId: ids.alphaNodeId, delegatingRun: { kind: "agent", runId: delegator }, delegatorAgentRunId: delegator } });
    const nativeIds = activeRecords(runId).map((entry) => entry.id as string);
    expect(nativeIds.length, "the native agent recorded its turn").toBeGreaterThan(1);

    await stopOnBeta(runId);

    // AC-002: the stopped peer run can hand over, so its model options offer the smaller native model, and a Save to it hands
    // over instead of the capacity refusal ("…at least the current model's context capacity", the `unavailable` answer).
    const options = (await beta.gql("query($id:String!){agentRunModelOptions(agentRunId:$id){currentModelIdentifier modelListReadable unavailableReason replacements{llmModelIdentifier}}}",
      { id: runId })).agentRunModelOptions as Json;
    expect(options).toMatchObject({ currentModelIdentifier: ids.nativeBig, modelListReadable: true, unavailableReason: null });
    expect((options.replacements as Json[]).map((entry) => entry.llmModelIdentifier), "the 8k model is offered").toContain(ids.nativeSmall);
    const smallerSave = await save(runId, NATIVE, ids.nativeSmall);
    expect(smallerSave, JSON.stringify(smallerSave)).toMatchObject({ success: true, outcome: "UPDATED" });
    expect(await metadata(runId), "a hand-over to the 8k model is pending").toMatchObject({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeSmall,
      pendingRuntimeSwitch: { from: expect.objectContaining({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig }) } });

    // AC-001: another runtime is saved with the approved text; the pending switch names the run's last session; nothing else is lost.
    const agySave = await save(runId, AGY, AGY_MODEL);
    expect(agySave, JSON.stringify(agySave)).toEqual({ success: true, outcome: "UPDATED", message: SAVED_TEXT, fieldErrors: [],
      canonicalSelection: { runtimeKind: AGY, llmModelIdentifier: AGY_MODEL } });
    const pendingAgy = await metadata(runId);
    expect(pendingAgy).toMatchObject({ runtimeKind: AGY, llmModelIdentifier: AGY_MODEL, platformAgentRunId: null, startedAt: original.startedAt,
      pendingRuntimeSwitch: { from: expect.objectContaining({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig, platformAgentRunId: original.platformAgentRunId }) } });
    expect(pendingAgy.delegatedFrom, "the back-link is kept").toEqual(original.delegatedFrom);
    // AC-001 alternate: the previous runtime and model again cancel the switch (the original session returns).
    expect(await save(runId, NATIVE, ids.nativeBig)).toMatchObject({ success: true, outcome: "UPDATED" });
    const undone = await metadata(runId);
    expect(undone).toMatchObject({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig, platformAgentRunId: original.platformAgentRunId, delegatedFrom: original.delegatedFrom });
    expect(Object.hasOwn(undone, "pendingRuntimeSwitch"), "the undo cleared the pending switch").toBe(false);
    expect(await save(runId, AGY, AGY_MODEL)).toMatchObject({ success: true, outcome: "UPDATED", message: SAVED_TEXT });
    const pending = await metadata(runId);
    const key = `runtime_switch:${runId}:${pending.pendingRuntimeSwitch.switchId}`;
    expect(activeRecords(runId).map((entry) => entry.id), "the Saves wrote no raw trace").toEqual(nativeIds);

    // Beta's user has the run open (live view); opening it does not make the switch.
    const view = await openRun(beta, runId);
    await wait(500);
    expect(activeRecords(runId).map((entry) => entry.id), "opening the run does not make the switch").toEqual(nativeIds);
    const launchesBefore = beta.launches().length;

    // AC-003: alpha's agent messages the run by its run ID; the message asks the run to answer alpha's agent.
    const reply = "PRS-01-REPLY-ON-ANTIGRAVITY";
    const sent = await calls(alpha, delegator, "send_message_to", { node: "beta", target_agent_run_id: runId,
      content: `Answer me. ${callTool("send_message_to", { node: "alpha", target_agent_run_id: delegator, content: reply })}` });
    expect(sent, JSON.stringify(sent)).toMatchObject({ accepted: true });
    await receives(alpha, delegator, reply);
    const atAlpha = await readBy(alpha, delegator, reply);
    expect(atAlpha, "the reply reaches alpha's agent from the run on node beta").toContain(`You received a message from the agent with sender run id "${runId}" on node "beta".`);

    // The run answered on Antigravity, in the same run: a fresh Antigravity session in the run's folder, the native era archived,
    // the marker first in the new file, the notice before alpha's message in one input.
    const launched = beta.launches().slice(launchesBefore).filter((launch) => String(launch.cwd).includes(runId));
    expect(launched, "one Antigravity launch for the run").toHaveLength(1);
    expect(launched[0]!.argv, "a new Antigravity session, not a restored one").not.toContain("--conversation");
    const after = await metadata(runId);
    expect(after).toMatchObject({ runId, runtimeKind: AGY, llmModelIdentifier: AGY_MODEL, startedAt: original.startedAt, platformAgentRunId: expect.any(String),
      delegatedFrom: original.delegatedFrom });
    expect(Object.hasOwn(after, "pendingRuntimeSwitch"), "the switch was made").toBe(false);
    expect((await segments(runId)).map((entry) => [entry.boundary_type, entry.boundary_key, entry.runtime_kind])).toEqual([["runtime_switch", key, NATIVE]]);
    const archived = readRaw(path.join(runDir(runId), (await segments(runId))[0]!.file_name)).map((entry) => entry.id);
    expect(archived, "the archived segment holds the native agent's records").toEqual(nativeIds);
    // The reply reaches alpha while beta's turn is still open: the CLI prints `CALLED:` after its tool call returns, and the
    // `assistant` trace is written after that. Wait for that trace before reading the records (677 FU-005, autobyteus-685 A-4).
    const active = await until(() => {
      const records = activeRecords(runId);
      return records.some((entry) => entry.trace_type === "assistant" && String(entry.content).startsWith("CALLED:")) ? records : null;
    }, "the Antigravity agent's answer in the run's records", 30_000);
    expect(active[0], "the marker starts the new file").toMatchObject({ trace_type: "system_task_notification", sender_id: HANDOVER, correlation_id: key,
      content: expect.stringMatching(/^Agent runtime changed from AutoByteus \(.+\) to Antigravity CLI \(.+\)\.$/) });
    expect(active.filter((entry) => entry.sender_id === HANDOVER), "one marker").toHaveLength(1);
    const input = active.find((entry) => entry.trace_type === "user" && String(entry.content).includes(reply));
    expect(input, `alpha's message in the run's records: ${JSON.stringify(active.map((entry) => [entry.trace_type, String(entry.content).slice(0, 80)]))}`).toBeTruthy();
    // (The scripted CLI does not record what it received on a tool-call turn; the notice on this path is read in PRS-02's
    // fourth hop, where alpha's message switches the run to the native runtime and the LM Studio stand-in records the input.)
    const inputText = String(input!.content);
    expect(inputText, "the run's record of alpha's message names alpha's agent and node").toContain(`sender run id "${delegator}" on node "alpha"`);
    expect(active.some((entry) => entry.trace_type === "assistant" && String(entry.content).startsWith("CALLED:")), "the Antigravity agent answered").toBe(true);

    // The chat: live (the view open before the switch) and after a reload (the stored projection) shows the earlier conversation,
    // the marker once and the new records.
    await until(() => shownText(view.frames).includes("CALLED:"), "the live view shows the Antigravity answer", 30_000);
    const live = shownText(view.frames);
    expect(live, "live: the earlier conversation").toContain("PRS-PACKET");
    expect((live.match(/Agent runtime changed from AutoByteus/g) ?? []).length, "live: the marker once").toBe(1);
    const stored = stringsOf(await conversation(beta, runId));
    expect(stored.some((value) => value.includes("PRS-PACKET")), "reload: the earlier conversation").toBe(true);
    expect(stored.some((value) => value.includes("NATIVE-REPLY-")), "reload: the native answer").toBe(true);
    expect([...new Set(stored.filter((value) => value.startsWith("Agent runtime changed from ")))], "reload: one marker").toHaveLength(1);
    expect(stored.some((value) => value.includes("CALLED:")), "reload: the Antigravity answer").toBe(true);
    await record("PRS-01", { delegator, peerRun: runId, alphaNodeId: ids.alphaNodeId, options, smallerSave, agySave, undone: { runtimeKind: undone.runtimeKind,
      pending: Object.hasOwn(undone, "pendingRuntimeSwitch") }, pendingSwitch: pending.pendingRuntimeSwitch, sent, atAlpha, launched,
      metadataAfter: after, segments: await segments(runId), marker: active[0], inputStart: inputText.slice(0, 200),
      liveMarkers: (live.match(/Agent runtime changed from [^\n]*/g) ?? []) });
  }, 420_000);

  it("PRS-02 (AC-004, REQ-003, Rule 10): back to the native runtime from beta's user after beta restarts, then Antigravity again; the reply reaches alpha and alpha still messages the run by run ID", async () => {
    const runId = ids.peerRun as string;
    const delegator = ids.delegator as string;
    expect(runId, "PRS-01 ran").toBeTruthy();
    const before = await metadata(runId);
    const agyIds = activeRecords(runId).map((entry) => entry.id as string);

    // The switch back, with a restart of beta between the Save and the message.
    await stopOnBeta(runId);
    expect(await save(runId, NATIVE, ids.nativeSmall), "Save back to native").toMatchObject({ success: true, outcome: "UPDATED", message: SAVED_TEXT });
    const pending = await metadata(runId);
    expect(pending).toMatchObject({ runtimeKind: NATIVE, pendingRuntimeSwitch: { from: expect.objectContaining({ runtimeKind: AGY }) }, delegatedFrom: before.delegatedFrom });
    const keyBack = `runtime_switch:${runId}:${pending.pendingRuntimeSwitch.switchId}`;
    await beta.stop();
    await beta.start();
    await reloadNativeModels();
    expect((await metadata(runId)).pendingRuntimeSwitch, "the pending switch survives the restart").toEqual(pending.pendingRuntimeSwitch);

    // AC-004: beta's user sends the message; the native runtime answers in the same run with the notice before the text.
    const requestsBefore = lm.requests.length;
    const frames = await compose(beta, runId, "PRS-02-USER-AFTER-RESTART: carry on.");
    await until(() => frames.some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), "the native turn after the switch back", 120_000);
    expect(frames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload), "no error").toEqual([]);
    const nativeInput = JSON.stringify(lm.requests.slice(requestsBefore).at(0)?.messages ?? []);
    expect(nativeInput.indexOf("[System: runtime hand-over]"), "the native input carries the notice").toBeGreaterThan(-1);
    expect(nativeInput.indexOf("PRS-02-USER-AFTER-RESTART"), "...before the user's text").toBeGreaterThan(nativeInput.indexOf("[System: runtime hand-over]"));
    const back = await metadata(runId);
    expect(back).toMatchObject({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeSmall, startedAt: before.startedAt, delegatedFrom: before.delegatedFrom });
    expect(Object.hasOwn(back, "pendingRuntimeSwitch")).toBe(false);
    const afterBack = await segments(runId);
    expect(afterBack.map((entry) => entry.runtime_kind), "segments: native era, Antigravity era").toEqual([NATIVE, AGY]);
    expect(readRaw(path.join(runDir(runId), afterBack[1]!.file_name)).map((entry) => entry.id), "the Antigravity era archived as it was").toEqual(agyIds);
    expect(activeRecords(runId)[0]).toMatchObject({ sender_id: HANDOVER, correlation_id: keyBack,
      content: expect.stringMatching(/^Agent runtime changed from Antigravity CLI \(.+\) to AutoByteus \(.+\)\.$/) });

    // Antigravity once more, from beta's user, whose message asks the run to answer alpha's agent: the reply reaches alpha.
    await stopOnBeta(runId);
    expect(await save(runId, AGY, AGY_MODEL)).toMatchObject({ success: true, outcome: "UPDATED", message: SAVED_TEXT });
    const keyAgain = `runtime_switch:${runId}:${(await metadata(runId)).pendingRuntimeSwitch.switchId}`;
    const reply = "PRS-02-REPLY-AFTER-USER-SWITCH";
    const answered = await calls(beta, runId, "send_message_to", { node: "alpha", target_agent_run_id: delegator, content: reply });
    expect(answered, JSON.stringify(answered)).toMatchObject({ accepted: true });
    await receives(alpha, delegator, reply);
    const atAlpha = await readBy(alpha, delegator, reply);
    expect(atAlpha).toContain(`You received a message from the agent with sender run id "${runId}" on node "beta".`);
    const again = await metadata(runId);
    expect(again).toMatchObject({ runtimeKind: AGY, startedAt: before.startedAt, delegatedFrom: before.delegatedFrom });
    expect(Object.hasOwn(again, "pendingRuntimeSwitch")).toBe(false);
    expect((await segments(runId)).map((entry) => entry.runtime_kind), "segments: native, Antigravity, native").toEqual([NATIVE, AGY, NATIVE]);
    expect(activeRecords(runId)[0]).toMatchObject({ sender_id: HANDOVER, correlation_id: keyAgain });

    // REQ-002/REQ-003, fourth hop: beta's owner saves the native runtime; alpha's agent still messages the run by its run ID, and
    // that message makes the switch: the native runtime receives the notice, then alpha's message, in one input.
    await stopOnBeta(runId);
    expect(await save(runId, NATIVE, ids.nativeBig)).toMatchObject({ success: true, outcome: "UPDATED", message: SAVED_TEXT });
    const keyFourth = `runtime_switch:${runId}:${(await metadata(runId)).pendingRuntimeSwitch.switchId}`;
    const requestsBeforeAlpha = lm.requests.length;
    const followUp = await calls(alpha, delegator, "send_message_to", { node: "beta", target_agent_run_id: runId, content: "PRS-02-FOLLOWUP-FROM-ALPHA" });
    expect(followUp, JSON.stringify(followUp)).toMatchObject({ accepted: true });
    await receives(beta, runId, "PRS-02-FOLLOWUP-FROM-ALPHA");
    const atBeta = await readBy(beta, runId, "PRS-02-FOLLOWUP-FROM-ALPHA");
    expect(atBeta).toContain(`You received a message from the agent with sender run id "${delegator}" on node "alpha".`);
    const alphaInput = await until(() => lm.requests.slice(requestsBeforeAlpha).map((request) => JSON.stringify(request.messages ?? []))
      .find((text) => text.includes("PRS-02-FOLLOWUP-FROM-ALPHA")), "the native runtime received alpha's message", 90_000);
    expect(alphaInput.indexOf("[System: runtime hand-over]"), "the native input carries the notice").toBeGreaterThan(-1);
    expect(alphaInput.indexOf(`sender run id \\"${delegator}\\" on node \\"alpha\\"`), "...then alpha's message").toBeGreaterThan(alphaInput.indexOf("[System: runtime hand-over]"));
    await until(async () => !Object.hasOwn(await metadata(runId), "pendingRuntimeSwitch"), "the fourth switch made", 60_000);
    const fourth = await metadata(runId);
    expect(fourth).toMatchObject({ runtimeKind: NATIVE, llmModelIdentifier: ids.nativeBig, startedAt: before.startedAt, delegatedFrom: before.delegatedFrom });
    expect((await segments(runId)).map((entry) => entry.runtime_kind), "segments: native, Antigravity, native, Antigravity").toEqual([NATIVE, AGY, NATIVE, AGY]);
    expect(activeRecords(runId)[0]).toMatchObject({ sender_id: HANDOVER, correlation_id: keyFourth });
    const stored = stringsOf(await conversation(beta, runId));
    const markers = [...new Set(stored.filter((value) => value.startsWith("Agent runtime changed from ")))];
    expect(markers.length, `the chat keeps every marker: ${JSON.stringify(markers)}`).toBe(4);
    expect(stored.some((value) => value.includes("PRS-PACKET")), "the chat keeps the earliest conversation").toBe(true);
    await record("PRS-02", { peerRun: runId, metadataBack: back, metadataAgain: again, metadataFourth: fourth, segments: await segments(runId),
      userInputNoticeAt: nativeInput.indexOf("[System: runtime hand-over]"), userTextAt: nativeInput.indexOf("PRS-02-USER-AFTER-RESTART"),
      alphaInputNoticeAt: alphaInput.indexOf("[System: runtime hand-over]"), alphaHeaderAt: alphaInput.indexOf(`sender run id \\"${delegator}\\" on node \\"alpha\\"`),
      answered, atAlpha, followUp, atBeta, markers });
  }, 420_000);
});
