// A native agent's `send_message_to` with `reference_files` written as JSON text delivers its files, on the BUILT server
// (autobyteus-88: AC-005, AC-003, REQ-001, REQ-002; UC-001, UC-002, UC-004). The recorded failure: the Product designer's
// model called `send_message_to` with `reference_files` as a JSON string, `BaseTool` refused it ("Expected type
// compatible with array") and the files were lost. The designer called the tool directly; a model that found it with
// `search_tools` calls it through `call_tool`, so both forms are checked.
//
// Each node is `dist/app.js` as a child process on its own data root, private HOME and database; the two nodes are
// paired as the app pairs one's own nodes. Only the model is scripted: a test-owned HTTP endpoint answers LM Studio's
// model list and chat completions for the native runtime (`LMSTUDIO_HOSTS=<origin>`); `NATIVE_CALL:{…}` in the last user
// message makes the model call that tool with those arguments; a tool's result is answered `CALLED:<result>`; anything
// else `OK`. Every chat request is recorded (what each model read). Each call is one of two forms: directly,
// `send_message_to` {…, reference_files: "[\"<absolute path>\"]"}, or through `call_tool` {name: "send_message_to",
// arguments: {…, reference_files: "[\"<absolute path>\"]"}}.
//   AJT-E2E-001 (AC-005) to an agent run on the sender's node, in both forms: the tool answers accepted; the receiver's
//               model reads the message with its file under "Reference files:"; the node's message log line lists it.
//   AJT-E2E-002 (AC-005) to an agent run on the peer node (the run a delegation started there), in both forms: the tool
//               answers accepted with `files_sent: 1`; the peer's model reads the message with the file at its own
//               received path, which holds the sender's bytes; each node's log line lists its own path.
//   AJT-E2E-003 (AC-003 / REQ-002, as the model reads it) `reference_files` as text that is not an array (a path), in
//               both forms: the tool is not run, the model reads the tool's one plain message (what the parameter must
//               be with a JSON example, what it sent, to send the list itself, to call again; no internal prefix),
//               and a call through `call_tool` also gets the tool's argument schema; nothing is delivered.
//               The same message is what the user's surfaces read: the run stream's `TOOL_EXECUTION_FAILED` event (the tool
//               card) and the run's persisted trace (history).
//   AJT-E2E-004 (UC-003, unchanged) `reference_files` as a real array, in both forms: the file is delivered as before.
// Prerequisite: `pnpm -C autobyteus-server-ts build` (current dist); without `dist/app.js` the file is skipped. Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts --no-watch
// Optional: SEND_MESSAGE_JSON_TEXT_E2E_EVIDENCE_DIR=<dir> keeps a JSON receipt.
import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { pairNodes } from "../helpers/pair-nodes.js";

const ENABLED = existsSync(path.resolve("dist/app.js"));
const EVIDENCE_DIR = process.env.SEND_MESSAGE_JSON_TEXT_E2E_EVIDENCE_DIR?.trim() || "";
const NATIVE = "autobyteus";
const NATIVE_KEY = "ajt-native";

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
/** The message log line (`communication_messages*.jsonl`) of the message with this content, on one node. */
const logLineWith = (memoryDir: string, content: string): Json | undefined => filesUnder(memoryDir)
  .filter((file) => /communication_messages.*\.jsonl$/.test(file))
  .flatMap((file) => readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json))
  .find((line) => line.content === content);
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
    const base = { id: `ajt-${requests.length}`, object: "chat.completion.chunk", created: 1, model: body.model };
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
const messagesOf = (lm: FakeModel, role: string) => lm.requests.flatMap((request) => (request.messages as Json[]).filter((message) => message.role === role).map((message) => textOf(message.content)));
/** What a receiving agent's model read: the delivered message, never the sender's own `NATIVE_CALL` turn. */
const receivedMessageWith = (lm: FakeModel, marker: string) => messagesOf(lm, "user").find((text) => text.startsWith("You received a message") && text.includes(marker));

/** One built node on its own data root, port and database. */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  readonly root: string;
  constructor(readonly label: string, base: string, private readonly lm: FakeModel) { this.root = path.join(base, label); }
  get memory() { return path.join(this.root, "memory"); }
  get url() { return `http://127.0.0.1:${this.port}`; }
  async start(): Promise<void> {
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", LMSTUDIO_HOSTS: this.lm.origin });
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
  /** A run's stream (`/ws/agent/<id>`), every frame kept. */
  async open(route: string): Promise<{ frames: Frame[]; send: (agentRunId: string, content: string) => void; close: () => void }> {
    const frames: Frame[] = [];
    const socket = new WebSocket(`ws://127.0.0.1:${this.port}/ws/${route}`);
    socket.on("message", (raw: unknown) => { try { const parsed = JSON.parse(String(raw)) as Frame; if (typeof parsed.type === "string") frames.push(parsed); } catch { /* not JSON */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${this.label} ${route} CONNECTED`, 60_000);
    return { frames, send: (agentRunId, content) => sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content }), close: () => socket.terminate() };
  }
}

describe.runIf(ENABLED)("a native agent's send_message_to with reference_files as JSON text, on built nodes (autobyteus-88)", () => {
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
    { input: { name, role: "assistant", description: `${name} (send_message JSON text E2E)`, instructions: "Follow the request.", toolNames,
      defaultLaunchConfig: { runtimeKind: NATIVE, llmModelIdentifier: model } } }).then((data) => data.createAgentDefinition.id);
  const agentRun = async (node: Node, agentDefinitionId: string) => {
    const created = (await node.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input: { agentDefinitionId, ...native() } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId;
  };
  /** One turn of a run's agent: the message on its stream, until the turn ends. */
  const turn = async (stream: Awaited<ReturnType<Node["open"]>>, agentRunId: string, content: string) => {
    const mark = stream.frames.length;
    stream.send(agentRunId, content);
    await until(() => stream.frames.slice(mark).some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "ERROR"), `turn: ${content.slice(0, 60)}`, 120_000);
  };
  const writeFile = async (name: string, content: string) => {
    const file = path.join(workspace(), name);
    await fs.writeFile(file, content);
    return file;
  };
  /**
   * The tool result the sender's model read for the call that carried `marker`: the last message of the first model
   * request that holds the marker in a user message and ends with a tool result (the sender's turn continues from it).
   */
  const toolResultOf = async (marker: string) => {
    const resultRequest = () => lm.requests.find((request) => {
      const messages = request.messages as Json[];
      return messages.at(-1)?.role === "tool" && messages.some((message) => message.role === "user" && textOf(message.content).includes(marker));
    });
    await until(() => resultRequest() !== undefined, `the tool result of the call with ${marker}`, 60_000);
    const messages = resultRequest()!.messages as Json[];
    return textOf(messages.at(-1)!.content);
  };

  beforeAll(async () => {
    base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "send-message-json-text-")));
    await fs.mkdir(workspace(), { recursive: true });
    lm = await startFakeLmStudio();
    alpha = new Node("alpha", base, lm);
    beta = new Node("beta", base, lm);
    await Promise.all([alpha.start(), beta.start()]);
    const models = (await alpha.gql<{ providerModelCatalogSnapshots: Array<{ llmModels: Array<{ modelIdentifier: string }> }> }>(
      "query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }", { r: NATIVE }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((entry) => entry.modelIdentifier));
    model = models.find((id) => id.startsWith(`${NATIVE_KEY}:`)) ?? "";
    expect(model, models.join(", ")).not.toBe("");
    // The nodes pair with one grant (beta grants, alpha pairs), as the app pairs one's own nodes.
    await pairNodes({ granter: { gql: (query, variables) => beta.gql(query, variables), address: beta.url },
      asker: { gql: (query, variables) => alpha.gql(query, variables), address: alpha.url }, granterName: "beta", askerName: "alpha" });
  }, 300_000);

  afterAll(async () => {
    await Promise.all([alpha?.stop(), beta?.stop()]);
    if (lm) await lm.close();
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "send-message-json-text-reference-files-built-server.json"), `${JSON.stringify(receipt, null, 2).split(base).join("<data-root>")}\n`);
    }
    if (base) await fs.rm(base, { recursive: true, force: true });
  }, 120_000);

  type Form = "directly" | "through call_tool";
  const FORMS: Form[] = ["directly", "through call_tool"];
  /** The model's call of `tool` in one of the two forms; `reference_files` is whatever the caller wrote (text in these cases). */
  const modelCall = (form: Form, tool: string, args: Json) => `NATIVE_CALL:${JSON.stringify(form === "directly"
    ? { name: tool, arguments: args }
    : { name: "call_tool", arguments: { name: tool, arguments: args } })}`;

  it("AJT-E2E-001: to an agent run on the sender's node, the file arrives, in both call forms (AC-005)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sender = await agentRun(alpha, await agentDefinition(alpha, `AJT Sender ${suffix}`, ["send_message_to"]));
    const receiver = await agentRun(alpha, await agentDefinition(alpha, `AJT Reader ${suffix}`, []));
    // The receiver has worked once, so it is an ordinary standalone run with its own history.
    const receiverStream = await alpha.open(`agent/${receiver}`);
    await turn(receiverStream, receiver, "First hello.");
    receiverStream.close();
    const senderStream = await alpha.open(`agent/${sender}`);

    for (const form of FORMS) {
      const marker = `AJT-LOCAL-${form === "directly" ? "DIRECT" : "VIA"}-${suffix}`;
      const file = await writeFile(`local-notes-${marker}.md`, `Notes for the local reader ${marker}.\n`);
      const referenceFiles = JSON.stringify([file]);
      expect(typeof referenceFiles, "the model wrote the array as text").toBe("string");
      await turn(senderStream, sender, modelCall(form, "send_message_to",
        { target_agent_run_id: receiver, content: `Please read the notes. ${marker}`, reference_files: referenceFiles }));

      const result = JSON.parse(await toolResultOf(marker)) as Json;
      expect(result, `send_message_to's result, ${form}`).toMatchObject({ accepted: true, target_agent_run_id: receiver });
      await until(() => receivedMessageWith(lm, marker) !== undefined, `the receiver's model read the message, ${form}`, 90_000);
      expect(receivedMessageWith(lm, marker), form).toContain(`\n\nReference files:\n- ${file}`);
      expect(logLineWith(alpha.memory, `Please read the notes. ${marker}`)?.referenceFiles, `the node's message log line, ${form}`).toEqual([file]);
      (receipt.local ??= {})[form] = { sender, receiver, file, result, receivedMessage: receivedMessageWith(lm, marker) };
    }
    senderStream.close();
  }, 400_000);

  it("AJT-E2E-002: to an agent run on the peer node, the file arrives at the peer's own path, in both call forms (AC-005)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const peerAgent = `AJT Peer Agent ${suffix}`;
    await agentDefinition(beta, peerAgent, []);
    const sender = await agentRun(alpha, await agentDefinition(alpha, `AJT Remote Sender ${suffix}`, ["delegate_task", "send_message_to"]));
    const senderStream = await alpha.open(`agent/${sender}`);
    // The peer's run exists through a delegation, as for a real sender; its run ID is the folder of its trace on the peer.
    const delegation = `AJT-PEER-DELEGATION-${suffix}`;
    await turn(senderStream, sender, `NATIVE_CALL:${JSON.stringify({ name: "delegate_task",
      arguments: { node: "beta", recipient_address: `/${segment(peerAgent)}`, description: `Check the setup. ${delegation}` } })}`);
    await until(() => traceFilesHolding(beta.memory, delegation).length > 0, "beta's run of the delegation", 90_000);
    const peerRun = path.basename(path.dirname(traceFilesHolding(beta.memory, delegation)[0]!));

    for (const form of FORMS) {
      const marker = `AJT-PEER-${form === "directly" ? "DIRECT" : "VIA"}-${suffix}`;
      const content = `Notes for the peer reader ${marker}.\n`;
      const file = await writeFile(`peer-notes-${marker}.md`, content);
      await turn(senderStream, sender, modelCall(form, "send_message_to",
        { node: "beta", target_agent_run_id: peerRun, content: `Please read the notes. ${marker}`, reference_files: JSON.stringify([file]) }));

      const result = JSON.parse(await toolResultOf(marker)) as Json;
      expect(result, `send_message_to's result, ${form}`).toMatchObject({ accepted: true, target_agent_run_id: peerRun, files_sent: 1 });
      const peerPath = path.join(beta.memory, "agents", peerRun, "received_files", sender, path.basename(file));
      await until(() => receivedMessageWith(lm, marker) !== undefined, `the peer's model read the message, ${form}`, 90_000);
      expect(receivedMessageWith(lm, marker), form).toContain(`\n\nReference files:\n- ${peerPath}`);
      expect(await fs.readFile(peerPath, "utf8"), `the file at the peer holds the sender's bytes, ${form}`).toBe(content);
      expect(logLineWith(alpha.memory, `Please read the notes. ${marker}`)?.referenceFiles, `the sender's log line: its own path, ${form}`).toEqual([file]);
      expect(logLineWith(beta.memory, `Please read the notes. ${marker}`)?.referenceFiles, `the peer's log line: its own path, ${form}`).toEqual([peerPath]);
      (receipt.peer ??= {})[form] = { sender, peerRun, file, peerPath, result, receivedMessage: receivedMessageWith(lm, marker) };
    }
    senderStream.close();
  }, 500_000);

  it("AJT-E2E-003: reference_files as text that is not an array is refused with one plain message, in both call forms, and nothing is delivered (AC-003)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sender = await agentRun(alpha, await agentDefinition(alpha, `AJT Refused Sender ${suffix}`, ["send_message_to"]));
    const receiver = await agentRun(alpha, await agentDefinition(alpha, `AJT Refused Reader ${suffix}`, []));
    const receiverStream = await alpha.open(`agent/${receiver}`);
    await turn(receiverStream, receiver, "First hello.");
    receiverStream.close();
    const senderStream = await alpha.open(`agent/${sender}`);

    for (const form of FORMS) {
      const marker = `AJT-REFUSED-${form === "directly" ? "DIRECT" : "VIA"}-${suffix}`;
      const notAnArray = `notes-${marker}.md`;
      await turn(senderStream, sender, modelCall(form, "send_message_to",
        { target_agent_run_id: receiver, content: `Please read the notes. ${marker}`, reference_files: notAnArray }));

      const refusal = await toolResultOf(marker);
      expect(refusal, form).toContain([
        "send_message_to was not run: its arguments do not fit.",
        `- reference_files must be a list of strings, for example ["text"]; you sent a string "${notAnArray}". Send the list itself, not text.`,
        "Call send_message_to again with corrected arguments.",
      ].join("\n"));
      expect(refusal, `no internal prefix, ${form}`).not.toContain("Error preparing tool");
      expect(refusal, `no internal wording, ${form}`).not.toContain("Expected type compatible with");
      // A call through call_tool also gets the tool's schema (autobyteus-54); a direct call does not.
      if (form === "directly") expect(refusal).not.toContain("The argument schema");
      else expect(refusal).toContain("The argument schema");
      await wait(1_500);
      expect(receivedMessageWith(lm, marker), `nothing was delivered, ${form}`).toBeUndefined();
      expect(logLineWith(alpha.memory, `Please read the notes. ${marker}`), `no message log line, ${form}`).toBeUndefined();
      // The user's surfaces read the same message: the stream's failure event (the tool card) and the persisted trace (history).
      const failures = senderStream.frames.filter((frame) => frame.type === "TOOL_EXECUTION_FAILED" && JSON.stringify(frame.payload).includes(marker));
      expect(failures, `one TOOL_EXECUTION_FAILED event for the call, ${form}`).toHaveLength(1);
      const streamed = String(failures[0]!.payload.error);
      expect(failures[0]!.payload.tool_name, form).toBe("send_message_to");
      expect(streamed, `the stream event holds the plain message, ${form}`).toContain([
        "send_message_to was not run: its arguments do not fit.",
        `- reference_files must be a list of strings, for example ["text"]; you sent a string "${notAnArray}". Send the list itself, not text.`,
      ].join("\n"));
      expect(streamed, `no internal prefix in the stream event, ${form}`).not.toContain("Error preparing tool");
      await until(() => traceFilesHolding(alpha.memory, marker)
        .some((file) => readFileSync(file, "utf8").includes("send_message_to was not run: its arguments do not fit.")), `the persisted trace holds the plain message, ${form}`, 30_000);
      expect(traceFilesHolding(alpha.memory, marker).some((file) => readFileSync(file, "utf8").includes("Error preparing tool")), `no internal prefix in the trace, ${form}`).toBe(false);
      (receipt.refused ??= {})[form] = { sender, receiver, refusal, streamed };
    }
    senderStream.close();
  }, 400_000);

  it("AJT-E2E-004: reference_files as a real array delivers its file as before, in both call forms (UC-003)", async () => {
    const suffix = randomUUID().slice(0, 6);
    const sender = await agentRun(alpha, await agentDefinition(alpha, `AJT Array Sender ${suffix}`, ["send_message_to"]));
    const receiver = await agentRun(alpha, await agentDefinition(alpha, `AJT Array Reader ${suffix}`, []));
    const receiverStream = await alpha.open(`agent/${receiver}`);
    await turn(receiverStream, receiver, "First hello.");
    receiverStream.close();
    const senderStream = await alpha.open(`agent/${sender}`);

    for (const form of FORMS) {
      const marker = `AJT-ARRAY-${form === "directly" ? "DIRECT" : "VIA"}-${suffix}`;
      const file = await writeFile(`array-notes-${marker}.md`, `Notes for the array reader ${marker}.\n`);
      await turn(senderStream, sender, modelCall(form, "send_message_to",
        { target_agent_run_id: receiver, content: `Please read the notes. ${marker}`, reference_files: [file] }));

      const result = JSON.parse(await toolResultOf(marker)) as Json;
      expect(result, `send_message_to's result, ${form}`).toMatchObject({ accepted: true, target_agent_run_id: receiver });
      await until(() => receivedMessageWith(lm, marker) !== undefined, `the receiver's model read the message, ${form}`, 90_000);
      expect(receivedMessageWith(lm, marker), form).toContain(`\n\nReference files:\n- ${file}`);
      expect(logLineWith(alpha.memory, `Please read the notes. ${marker}`)?.referenceFiles, `the node's message log line, ${form}`).toEqual([file]);
      expect(senderStream.frames.some((frame) => frame.type === "TOOL_EXECUTION_FAILED" && JSON.stringify(frame.payload).includes(marker)), `no failure event, ${form}`).toBe(false);
      (receipt.array ??= {})[form] = { sender, receiver, file, result };
    }
    senderStream.close();
  }, 400_000);
});
