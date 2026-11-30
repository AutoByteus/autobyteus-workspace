/**
 * read_file on a real agent run (autobyteus-654 K1, REQ-K1): a native AutoByteus agent on the BUILT server (`dist/app.js`,
 * a test-owned data root) reads a large log and a CRLF file with the real `read_file` tool. The model is scripted (an LM
 * Studio-compatible server that records what the agent's model received and answers each step from it), so the agent
 * acts on the tool's own answers, as a model would:
 *
 *   RF-01  a 5 MiB log read whole is refused with the size and how to read it in parts; read from start_line=1, each part
 *          stops at 2 MiB with "continue with start_line=<n>", and the agent continues from <n> until the end: the parts
 *          cover every line exactly once, in order, and none is over 2 MiB. A CRLF file reads with its CR LF kept.
 *
 * Gate: RUN_READ_FILE_E2E=1. Prerequisite: `pnpm -C autobyteus-server-ts build` for this worktree. No credentials.
 * Run (in autobyteus-server-ts):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" USER="$USER" RUN_READ_FILE_E2E=1 \
 *     pnpm exec vitest run tests/e2e/tools/read-file-large-built-server.e2e.test.ts --no-watch
 * Optional: READ_FILE_E2E_EVIDENCE_DIR keeps the case's receipt.
 */
import { once } from "node:events";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const ENABLED = process.env.RUN_READ_FILE_E2E === "1" && process.platform !== "win32";
const SERVER_DIR = path.resolve(__dirname, "../../..");
const EVIDENCE_DIR = process.env.READ_FILE_E2E_EVIDENCE_DIR?.trim() || null;
const MODEL_KEY = "read-file-fixture";
const NODE = process.execPath;

type Json = Record<string, any>;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, label: string, ms = 60_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { const value = await probe(); if (value !== undefined && value !== null && value !== false) return value as T; } catch (error) { last = error; }
    await wait(100);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}${last ? ` (${String(last)})` : ""}`);
};
const readJson = async (file: string): Promise<Json | null> => JSON.parse(await fs.readFile(file, "utf8").catch(() => "null")) as Json | null;

// --- scripted model (each agent's conversation carries its CASE tag) ----------------------------------------------

type ModelRequest = { caseId: string; at: number; lastUser: string; toolResults: string[] };
type Reply = { toolCalls?: Array<{ name: string; args: Json }>; text?: string };
type Step = (request: ModelRequest) => Reply;
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part?.text === "string" ? part.text : "").join("\n") : JSON.stringify(content ?? "");

class ScriptedModel {
  readonly requests: ModelRequest[] = [];
  private readonly scripts = new Map<string, Step[]>();
  /** Model-list (GET) requests seen, and how long each is held before its answer (RUN-03/04 slow the restore with it). */
  modelListRequests = 0;
  modelListDelayMs = 0;
  private server: Server | null = null;
  origin = "";
  script(caseId: string, steps: Step[]): void { this.scripts.set(caseId, [...steps]); }
  of(caseId: string): ModelRequest[] { return this.requests.filter((request) => request.caseId === caseId); }
  async listen(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res));
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const address = this.server.address();
    this.origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  }
  async close(): Promise<void> { this.server?.closeAllConnections(); await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve()); }
  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === "GET") {
      this.modelListRequests += 1;
      if (this.modelListDelayMs) await wait(this.modelListDelayMs);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = (Array.isArray(body.messages) ? body.messages : []) as Json[];
    const lastAssistant = messages.map((message) => message.role).lastIndexOf("assistant");
    const request: ModelRequest = {
      caseId: JSON.stringify(messages).match(/CASE:([A-Z0-9-]+)/)?.[1] ?? "unknown", at: Date.now(),
      lastUser: textOf([...messages].reverse().find((message) => message.role === "user")?.content ?? ""),
      toolResults: messages.slice(lastAssistant + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content)),
    };
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    if (hasTools) this.requests.push(request);
    const step = hasTools ? this.scripts.get(request.caseId)?.shift() : undefined;
    const reply: Reply = step ? step(request) : { text: "OK." };
    const toolCalls = reply.toolCalls?.map((call, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.args) } }));
    const delta = toolCalls?.length ? { role: "assistant", tool_calls: toolCalls } : { role: "assistant", content: reply.text ?? "OK." };
    const chunk = (value: Json, finish: string | null) => ({ id: `fixture-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, toolCalls?.length ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

// --- the node ---------------------------------------------------------------------------------------------------

type Session = Readonly<{ url: string; gql: <T = any>(query: string, variables?: Json) => Promise<T>; child: ChildProcess; output: () => string }>;
const children: ChildProcess[] = [];

class TestNode {
  constructor(readonly root: string, private readonly env: Record<string, string>) {}
  static async create(env: Record<string, string>): Promise<TestNode> {
    const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "read-file-e2e-")));
    for (const dir of ["home", "db", "workspace"]) await fs.mkdir(path.join(root, dir));
    await fs.writeFile(path.join(root, ".env"), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\nLMSTUDIO_HOSTS=${env.LMSTUDIO_HOSTS ?? ""}\n`);
    return new TestNode(root, env);
  }
  get runningRuns(): string { return path.join(this.root, "restart-resume", "running-runs.json"); }
  get workspace(): string { return path.join(this.root, "workspace"); }

  async start(): Promise<Session> {
    const env: NodeJS.ProcessEnv = Object.fromEntries(["PATH", "USER", "LANG", "TMPDIR", "SHELL"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), DATABASE_URL: `file:${path.join(this.root, "db", "production.db")}`, ...this.env, ...builtServerLaunchEnvironment() });
    const child = spawn(NODE, [path.join(SERVER_DIR, "dist", "app.js"), "--data-dir", this.root, "--host", "127.0.0.1", "--port", "0"],
      { cwd: SERVER_DIR, env, stdio: ["ignore", "pipe", "pipe"] });
    children.push(child);
    let output = "";
    child.stdout!.on("data", (chunk) => { output += String(chunk); });
    child.stderr!.on("data", (chunk) => { output += String(chunk); });
    for (const deadline = Date.now() + 180_000; !output.includes("Server listening on 127.0.0.1:0"); await wait(100)) {
      if (child.exitCode !== null || child.signalCode !== null) throw new Error(`server exited: ${output.slice(-2000)}`);
      if (Date.now() > deadline) throw new Error(`server not ready in 180 s: ${output.slice(-2000)}`);
    }
    let url = "";
    for (const [, candidate] of output.matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)) {
      const probe = await fetch(`${candidate}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "{__typename}" }) });
      if (probe.ok) { url = candidate!; break; }
    }
    if (!url) throw new Error(`no listener serves GraphQL: ${output.slice(-2000)}`);
    const gql = async <T = any>(query: string, variables: Json = {}): Promise<T> => {
      const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
      const body = await response.json() as { data?: T; errors?: unknown[] };
      if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
      return body.data;
    };
    return Object.freeze({ url, gql, child, output: () => output });
  }

  /** SIGTERM is the graceful stop the app's quit sends; SIGKILL leaves no graceful end (a crash). */
  async stop(session: Session, signal: "SIGTERM" | "SIGKILL"): Promise<void> {
    if (session.child.exitCode !== null || session.child.signalCode !== null) return;
    const exited = once(session.child, "exit");
    session.child.kill(signal);
    const force = setTimeout(() => session.child.kill("SIGKILL"), 20_000);
    try { await exited; } finally { clearTimeout(force); }
  }
}

type Frame = { type: string; payload: Json };
/** A run's own stream (`/ws/agent/<run>` or `/ws/agent-team/<team>`): send a user message, read frames. */
const openStream = async (session: Session, kind: "agent" | "agent-team", runId: string) => {
  const socket = new WebSocket(`${session.url.replace(/^http/, "ws")}/ws/${kind}/${runId}`);
  const frames: Frame[] = [];
  socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* ignore */ } });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${kind} stream ${runId}`, 30_000);
  return { frames, send: (agentRunId: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content }), close: () => socket.terminate() };
};

describe.skipIf(!ENABLED)("read_file on a real agent run (built server, scripted model)", () => {
  const model = new ScriptedModel();
  let node!: TestNode;
  let session!: Session;
  beforeAll(async () => {
    await fs.access(path.join(SERVER_DIR, "dist", "app.js"));
    await model.listen();
    node = await TestNode.create({ LMSTUDIO_HOSTS: model.origin });
    session = await node.start();
  }, 240_000);
  afterAll(async () => {
    if (session) await node.stop(session, "SIGTERM").catch(() => undefined);
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await model.close();
    if (node) await fs.rm(node.root, { recursive: true, force: true });
  }, 60_000);

  it("RF-01: a large log is refused whole, then read in parts by its continuation notes, every line once; a CRLF file keeps its CR LF", async () => {
    const LINES = 60_000;
    const line = (n: number) => `LINE-${String(n).padStart(6, "0")} ${"x".repeat(78)}`;
    await fs.writeFile(path.join(node.workspace, "big.log"), Array.from({ length: LINES }, (_, index) => line(index + 1)).join("\n") + "\n");
    await fs.writeFile(path.join(node.workspace, "crlf.txt"), "first\r\nsecond\r\n");
    const bigSize = (await fs.stat(path.join(node.workspace, "big.log"))).size;
    const models = (await session.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    const modelId = models.find((id: string) => id.startsWith(MODEL_KEY));
    expect(modelId, models.join(", ")).toBeTruthy();
    const definitionId = (await session.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
      { input: { name: `reader-${randomUUID().slice(0, 8)}`, role: "assistant", description: "read_file E2E", instructions: "Answer briefly.",
        toolNames: ["read_file"], skillNames: [] } })).createAgentDefinition.id as string;
    const created = (await session.gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: definitionId, workspaceRootPath: node.workspace, llmModelIdentifier: modelId, autoExecuteTools: true, runtimeKind: "autobyteus" } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.runId as string;

    // The scripted model: read whole; then from line 1; then from each continuation's start_line until none; then the CRLF file.
    const results: string[] = [];
    const continueFrom = (text: string) => /continue with start_line=(\d+)\]/.exec(text)?.[1];
    const readPart = (start: number) => ({ toolCalls: [{ name: "read_file", args: { path: path.join(node.workspace, "big.log"), start_line: start, end_line: LINES + 10 } }] });
    // One step for every request: the tool's own answer decides the next call.
    let phase: "whole" | "parts" | "crlf" | "done" = "whole";
    const step = (request: ModelRequest) => {
      if (phase === "whole") { phase = "parts"; return { toolCalls: [{ name: "read_file", args: { path: path.join(node.workspace, "big.log") } }] }; }
      const last = request.toolResults.at(-1) ?? "";
      results.push(last);
      if (phase === "parts") {
        if (results.length === 1) return readPart(1);
        const from = continueFrom(last);
        if (from) return readPart(Number(from));
        phase = "crlf";
        return { toolCalls: [{ name: "read_file", args: { path: path.join(node.workspace, "crlf.txt") } }] };
      }
      phase = "done";
      return { text: "Done." };
    };
    model.script("RF-01", Array.from({ length: 20 }, () => step));
    const stream = await openStream(session, "agent", runId);
    stream.send(runId, "CASE:RF-01 Read big.log, then crlf.txt.");
    await until(() => model.of("RF-01").some((request) => (request.toolResults.at(-1) ?? "").includes("first")), "the CRLF file read", 180_000);
    await until(() => stream.frames.some((frame) => frame.type === "TURN_COMPLETED"), "the turn ended", 60_000);
    stream.close();

    const [whole, ...rest] = results;
    const crlf = rest.at(-1) ?? "";
    const parts = rest.slice(0, -1);
    // The refusal: the size and how to read it in parts.
    expect(whole, whole.slice(0, 400)).toContain("too large to read whole. Read it in parts with start_line and end_line");
    expect(whole).toContain(`(${bigSize} bytes)`);
    // The parts: each within 2 MiB of text, each but the last ending with its continuation; every line once, in order.
    expect(parts.length, "more than one part").toBeGreaterThan(1);
    const numbers = parts.flatMap((part) => [...part.matchAll(/LINE-(\d{6})/g)].map((match) => Number(match[1])));
    expect(numbers.length, "every line once").toBe(LINES);
    expect(numbers.every((value, index) => value === index + 1), "in order, none repeated or skipped").toBe(true);
    const continuations = parts.map((part) => continueFrom(part) ?? null);
    expect(continuations.slice(0, -1).every((value) => value !== null), "each part but the last says where to continue").toBe(true);
    expect(continuations.at(-1), "the last part has no continuation").toBeNull();
    for (const part of parts) expect(Buffer.byteLength(part.replace(/\n?\[read_file stopped after line \d+ at 2 MiB; continue with start_line=\d+\]$/, "")), "a part within 2 MiB of text")
      .toBeLessThanOrEqual(2 * 1024 * 1024 + 64 * 1024);
    // The CRLF file keeps its CR LF.
    expect(crlf, JSON.stringify(crlf)).toContain("first\r\n");
    expect(crlf).toContain("second\r\n");
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "RF-01.json"), JSON.stringify({ bigSize, lines: LINES, whole, parts: parts.map((part) => ({
        bytes: Buffer.byteLength(part), first: part.slice(0, 120), last: part.slice(-160) })), crlf: JSON.stringify(crlf) }, null, 2));
    }
  }, 300_000);
});
