/**
 * A message for a busy AutoByteus agent, end to end (autobyteus-925). The real studio server runs in process; runs are
 * driven through GraphQL and the agent WebSocket as the desktop app does; `run_bash` starts real processes. Only
 * inference is scripted: an LM Studio-compatible server answers each case's requests in order and records what the model
 * received and when, so "the model read it" is the arrival of the request that carries the message.
 *
 * Cases (the ticket's acceptance criteria):
 *   BAM-01  a message during a long command: read in 3-6 s in the same turn, the command keeps running, all its output
 *           is in its file once, the panel lists it with its real start, its end is told (AC-001, AC-004, AC-011)
 *   BAM-02  the same from another agent with send_message_to (AC-002)
 *   BAM-03  the agent stops the command with the text's own stop command and runs an adjusted one; the end is in the\n *           stop's own result and no further turn follows (AC-003, REQ-005), three times
 *   BAM-04  the command ends within 3 s of the message: normal result, no background task (AC-005)
 *   BAM-05  two commands in one step: the second is not started before the message is read; without a message both
 *           run (AC-006)
 *   BAM-06  two messages during one command: both in the same model request, in order, once (AC-008)
 *   BAM-07  Stop while the message waits (it starts the next turn) and after the move (the command stays) (AC-010)
 *   BAM-08  a long tool call that is not a shell command: read when it ends, nothing moved (AC-013)
 *   BAM-09  a platform notice during a long command (UC-003)
 *   BAM-10  ending the run after a move leaves no process
 *
 * Gate: RUN_NATIVE_BUSY_MESSAGE_E2E=1. No credentials. macOS/Linux (process-table checks). About 3 minutes.
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_NATIVE_BUSY_MESSAGE_E2E=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts --no-watch
 * Optional BUSY_MESSAGE_E2E_EVIDENCE_DIR keeps one JSON file per case (timings, results, model messages).
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DelegationNotices } from "../../../../src/agent-collaboration/execution/remote/delegation-notices.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AutoByteusListAvailableAgentsTool } from "../../../../src/agent-tools/agent-discovery/list-available-agents-tool.js";
import { NativeRuntimeLiveHarness, isRecord, wait, type Json, type RunSession } from "../../helpers/native-runtime-live-harness.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const ENABLED = process.env.RUN_NATIVE_BUSY_MESSAGE_E2E === "1" && process.platform !== "win32";
const describeGated = ENABLED ? describe : describe.skip;
const EVIDENCE_DIR = process.env.BUSY_MESSAGE_E2E_EVIDENCE_DIR?.trim() || null;
const MODEL_KEY = "busy-message-fixture";
const NODE = process.execPath;
/** QR-001: moved 3 to 5 s after the message arrived, read within 6 s. The lower bound allows for timer rounding. */
const READ_AFTER_AT_LEAST_MS = 2_900;
const READ_WITHIN_MS = 6_000;

/** Prints `<tag> line 1..count`, one per `everyMs`, then `<tag> DONE`; marks its start and end in the workspace. */
const JOB = `const fs = require("fs");
const [tag, count, everyMs] = process.argv.slice(2);
fs.writeFileSync(tag + ".started", process.pid + " " + Date.now());
let n = 0;
const timer = setInterval(() => {
  console.log(tag + " line " + ++n);
  if (n >= Number(count)) { clearInterval(timer); console.log(tag + " DONE"); fs.writeFileSync(tag + ".done", String(Date.now())); }
}, Number(everyMs));
`;

type ToolCall = { name: string; args: Json };
type Reply = { toolCalls?: ToolCall[]; text?: string; delayMs?: number };
type ModelRequest = { caseId: string; at: number; repliedAt: number | null; messages: Json[]; toolResults: string[] };
type Step = (request: ModelRequest) => Reply;

const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => isRecord(part) && typeof part.text === "string" ? part.text : "").join("\n")
    : JSON.stringify(content ?? "");

class ScriptedModel {
  readonly requests: ModelRequest[] = [];
  private readonly scripts = new Map<string, Step[]>();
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

  async close(): Promise<void> {
    this.server?.closeAllConnections();
    await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve());
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req.setEncoding("utf8")) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = Array.isArray(body.messages) ? body.messages as Json[] : [];
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    const caseId = JSON.stringify(messages).match(/CASE:([A-Z0-9-]+)/)?.[1] ?? "unknown";
    const lastAssistant = messages.map((message) => message.role).lastIndexOf("assistant");
    const toolResults = messages.slice(lastAssistant + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content));
    const request: ModelRequest = { caseId, at: Date.now(), repliedAt: null, messages, toolResults };
    if (hasTools) this.requests.push(request);
    const step = hasTools ? this.scripts.get(caseId)?.shift() : undefined;
    const reply: Reply = step ? step(request) : { text: "OK." };
    if (reply.delayMs) await wait(reply.delayMs);
    if (res.destroyed) return;
    const toolCalls = reply.toolCalls?.map((call, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.args) } }));
    const delta = toolCalls?.length ? { role: "assistant", tool_calls: toolCalls } : { role: "assistant", content: reply.text ?? "OK." };
    const chunk = (value: Json, finish: string | null) => ({ id: `fixture-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    request.repliedAt = Date.now();
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, toolCalls?.length ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

const bash = (command: string): ToolCall => ({ name: "run_bash", args: { command } });
const calls = (...toolCalls: ToolCall[]): Step => () => ({ toolCalls });
const says = (text: string, delayMs?: number): Step => () => ({ text, delayMs });

/** The JSON object a tool result carries (the native runtime renders results as JSON text). */
const resultJson = (content: string | undefined): Json => {
  const start = content?.indexOf("{") ?? -1;
  if (!content || start < 0) throw new Error(`tool result is not JSON: ${content?.slice(0, 300)}`);
  return JSON.parse(content.slice(start, content.lastIndexOf("}") + 1)) as Json;
};
/** Where the message with `marker` sits in a request's messages, and how often the request carries it. */
const carried = (request: ModelRequest, marker: string) => ({
  indexes: request.messages.flatMap((message, index) => textOf(message.content).includes(marker) ? [index] : []),
  count: JSON.stringify(request.messages).split(marker).length - 1,
});

type Row = { pid: number; command: string };
const processTable = (): Row[] => execFileSync("ps", ["-ww", "-A", "-o", "pid=,stat=,command="], { encoding: "utf8" })
  .split("\n").flatMap((line) => {
    const match = line.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/);
    return match && !match[2]!.includes("Z") ? [{ pid: Number(match[1]), command: match[3]! }] : [];
  });
/** The node processes running the job with this tag (wrapper shells also carry the text in their argv). */
const jobsOf = (tag: string) => processTable().filter((row) => row.command.startsWith(NODE) && row.command.includes(tag));
const until = async <T>(probe: () => T | undefined | false, label: string, ms = 30_000): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const value = probe();
    if (value !== undefined && value !== false) return value;
    await wait(50);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}`);
};

describeGated("A message for a busy AutoByteus agent (real server and processes, scripted model)", () => {
  const model = new ScriptedModel();
  const harness = new NativeRuntimeLiveHarness({ evidenceDir: null, stepTimeoutMs: 60_000, tempPrefix: "native-busy-e2e" });
  const sessions: RunSession[] = [];
  const tags: string[] = [];
  let modelIdentifier = "";
  let definitionId = "";

  beforeAll(async () => {
    await model.listen();
    vi.stubEnv("LMSTUDIO_HOSTS", model.origin);
    await harness.start();
    const catalog = await harness.gql<{ ensureProviderModelCatalog: { llmModels: Array<{ modelIdentifier: string; value: string }> } }>(
      "mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value } } }",
      { p: "LMSTUDIO", r: "autobyteus" });
    modelIdentifier = catalog.ensureProviderModelCatalog.llmModels
      .find((entry) => entry.value === MODEL_KEY || entry.modelIdentifier.startsWith(MODEL_KEY))?.modelIdentifier ?? "";
    expect(modelIdentifier, JSON.stringify(catalog)).not.toBe("");
    definitionId = await harness.createDefinition("busy-worker", "Run the shell commands you are asked to run.", ["run_bash"]);
  }, 180_000);

  afterEach(async () => {
    for (const session of sessions.splice(0)) await harness.stopRun(session);
    for (const tag of tags.splice(0)) for (const row of jobsOf(tag)) { try { process.kill(row.pid, "SIGKILL"); } catch { /* gone */ } }
    vi.restoreAllMocks();
  }, 60_000);

  afterAll(async () => {
    await harness.stop();
    await model.close();
    vi.unstubAllEnvs();
  }, 180_000);

  const record = async (caseId: string, value: Json) => {
    console.info(`BUSY_MESSAGE ${caseId} ${JSON.stringify(value).slice(0, 900)}`);
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, `${caseId}.json`), JSON.stringify(value, null, 2));
  };
  const open = async (definition = definitionId) => {
    const workspace = await fs.realpath(await harness.makeWorkspace({ "job.cjs": JOB }));
    const session = await harness.startRun(definition, modelIdentifier, null, workspace);
    sessions.push(session);
    return { session, workspace };
  };
  const job = (tag: string, lines: number, everyMs = 200) => bash(`'${NODE}' job.cjs ${tag} ${lines} ${everyMs}`);
  const tag = (label: string) => {
    const value = `${label}-${randomUUID().slice(0, 8)}`;
    tags.push(value);
    return value;
  };
  const send = (session: RunSession, content: string) => {
    const at = Date.now();
    sendE2eSendMessageCommand(session.socket, { agent_run_id: session.runId, content });
    return at;
  };
  const stop = (session: RunSession) =>
    session.socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: randomUUID() } }));
  /** The command is running: its process has written its start mark. */
  const started = async (workspace: string, name: string) => {
    const file = path.join(workspace, `${name}.started`);
    const [pid, at] = await until(() => existsSync(file) && readFileSync(file, "utf8").split(" "), `${name} to start`);
    return { pid: Number(pid), at: Number(at) };
  };
  const request = (caseId: string, index: number, ms = 30_000) =>
    until(() => model.of(caseId)[index], `${caseId}: model request ${index + 1}`, ms);
  const frames = (session: RunSession, type: string) => session.frames.filter((frame) => frame.type === type);
  const turnsEnded = (session: RunSession, count: number) =>
    until(() => frames(session, "TURN_COMPLETED").length + frames(session, "TURN_INTERRUPTED").length >= count, `turn end ${count}`);

  /** Starts a long job, sends `content` one second into it and returns what the model got next. */
  const interrupted = async (caseId: string, content: string, marker: string, name: string, lines: number, then: Step) => {
    const { session, workspace } = await open();
    model.script(caseId, [calls(job(name, lines)), then]);
    send(session, `CASE:${caseId} run the job`);
    const command = await started(workspace, name);
    await wait(1_000);
    const sentAt = send(session, content);
    const next = await request(caseId, 1);
    const latencyMs = next.at - sentAt;
    const moved = resultJson(next.toolResults[0]);
    expect(carried(next, marker).count, "the message is in the next model request once").toBe(1);
    return { session, workspace, command, next, moved, latencyMs };
  };
  const expectMoved = (moved: Json, latencyMs: number) => {
    expect(moved).toMatchObject({ status: "running", pid: expect.any(Number), outputFile: expect.any(String) });
    expect(String(moved.note)).toContain("This command is still running in the background");
    expect(String(moved.note)).toContain("A new message has arrived for you");
    expect(String(moved.note)).toContain(`kill -- -${moved.pid}`);
    expect(String(moved.note)).toContain(`Its output: ${moved.outputFile}`);
    expect(latencyMs).toBeGreaterThanOrEqual(READ_AFTER_AT_LEAST_MS);
    expect(latencyMs).toBeLessThanOrEqual(READ_WITHIN_MS);
  };

  it("BAM-01 reads the message in the same turn, keeps the command and its output, and is told its end", async () => {
    const name = tag("BAM01");
    let outputFile = "";
    const run = await interrupted("BAM-01", "MSG-BAM01 What is 17 + 25? Answer now. Your command stays valid.", "MSG-BAM01", name, 60,
      (next) => { outputFile = String(resultJson(next.toolResults[0]).outputFile); return { text: "ANSWER-42" }; });
    expectMoved(run.moved, run.latencyMs);
    expect(jobsOf(name), "the command still runs when the message is read").toHaveLength(1);
    expect(existsSync(path.join(run.workspace, `${name}.done`))).toBe(false);
    // The message follows the command's result, inside the same turn.
    const toolIndex = run.next.messages.map((message) => message.role).lastIndexOf("tool");
    expect(carried(run.next, "MSG-BAM01").indexes[0]).toBeGreaterThan(toolIndex);
    await turnsEnded(run.session, 1);
    expect(frames(run.session, "TURN_STARTED")).toHaveLength(1);
    expect(JSON.stringify(run.session.frames)).toContain("ANSWER-42");
    // What the app shows: the tool card's result and the task in the panel, with the command's real start.
    expect(JSON.stringify(frames(run.session, "TOOL_EXECUTION_SUCCEEDED"))).toContain("still running in the background");
    const task = frames(run.session, "BACKGROUND_TASK_UPDATED").find((frame) => frame.payload.status === "running")!;
    expect(task.payload).toMatchObject({ task_id: String(run.moved.pid), command: `'${NODE}' job.cjs ${name} 60 200` });
    const startOffsetMs = Date.parse(String(task.payload.started_at)) - run.command.at;
    expect(Math.abs(startOffsetMs), "the start time is the command's, not the move's").toBeLessThan(1_500);
    // It ends by itself; the idle agent is told and reads its last line.
    model.script("BAM-01", [calls(bash(`tail -n 2 '${outputFile}'`)), says("LAST-LINE-READ")]);
    const noticeRequest = await request("BAM-01", 2, 40_000);
    expect(JSON.stringify(noticeRequest.messages.at(-1))).toContain(String(run.moved.pid));
    const tailRequest = await request("BAM-01", 3);
    expect(String(resultJson(tailRequest.toolResults[0]).stdout)).toContain(`${name} line 60\n${name} DONE`);
    const lines = readFileSync(outputFile, "utf8").split("\n").filter(Boolean);
    expect(lines, "every line once, in order").toEqual([...Array.from({ length: 60 }, (_, i) => `${name} line ${i + 1}`), `${name} DONE`]);
    await record("BAM-01", { latencyMs: run.latencyMs, startOffsetMs, note: run.moved.note, outputLines: lines.length,
      task: task.payload, noticeMessage: noticeRequest.messages.at(-1) });
  }, 90_000);

  it("BAM-02 reads another agent's message the same way", async () => {
    const senderDefinition = await harness.createDefinition("busy-sender", "Send the messages you are asked to send.", ["send_message_to"]);
    const worker = await open();
    const sender = await open(senderDefinition);
    const name = tag("BAM02");
    model.script("BAM-02", [calls(job(name, 100)), says("ANSWER-42")]);
    let sentAt = 0;
    model.script("BAM-02S", [() => {
      sentAt = Date.now();
      return { toolCalls: [{ name: "send_message_to", args: { target_agent_run_id: worker.session.runId,
        content: "MSG-BAM02 What is 17 + 25? Answer now. Your command stays valid." } }] };
    }, says("SENT")]);
    send(worker.session, "CASE:BAM-02 run the job");
    await started(worker.workspace, name);
    await wait(1_000);
    send(sender.session, "CASE:BAM-02S tell the worker");
    const next = await request("BAM-02", 1);
    const latencyMs = next.at - sentAt;
    const moved = resultJson(next.toolResults[0]);
    expectMoved(moved, latencyMs);
    expect(carried(next, "MSG-BAM02").count).toBe(1);
    const message = next.messages[carried(next, "MSG-BAM02").indexes[0]!];
    expect(JSON.stringify(message), "the model sees which agent sent it").toContain(sender.session.runId);
    expect(jobsOf(name)).toHaveLength(1);
    await turnsEnded(worker.session, 1);
    expect(frames(worker.session, "TURN_STARTED")).toHaveLength(1);
    await record("BAM-02", { latencyMs, message, senderToolResult: model.of("BAM-02S")[1]?.toolResults });
  }, 90_000);

  it("BAM-03 lets the agent stop the command with the text's own command and run an adjusted one, in one turn", async () => {
    // Three runs: whether the stopped shell is already gone when the stop call returns is a matter of milliseconds.
    const outcomes: Array<Record<string, unknown>> = [];
    for (const round of [1, 2, 3]) {
      const caseId = `BAM-03-${round}`;
      const name = tag(`BAM03R${round}`);
      const adjusted = tag(`BAM03A${round}`);
      let stopCommand = "";
      const run = await interrupted(caseId, `MSG-${caseId} The input changed: stop, and count to 5 instead.`, `MSG-${caseId}`, name, 100_000,
        (next) => {
          stopCommand = String(resultJson(next.toolResults[0]).note).match(/kill -- -\d+/)?.[0] ?? "missing-stop-command";
          return { toolCalls: [bash(stopCommand)] };
        });
      expectMoved(run.moved, run.latencyMs);
      // A real model needs seconds for its next step.
      model.script(caseId, [() => ({ toolCalls: [job(adjusted, 5)], delayMs: 1_500 }), says("RERAN")]);
      const afterKill = await request(caseId, 2);
      const killed = resultJson(afterKill.toolResults[0]);
      expect(killed.exitCode).toBe(0);
      await until(() => jobsOf(name).length === 0, "the stopped command's processes to be gone", 5_000);
      const afterRerun = await request(caseId, 3);
      const rerun = resultJson(afterRerun.toolResults[0]);
      expect(String(rerun.stdout)).toContain(`${adjusted} line 5\n${adjusted} DONE`);
      await turnsEnded(run.session, 1);
      await wait(3_000);
      outcomes.push({
        endInStopResult: JSON.stringify(killed.backgroundTasksEnded ?? []).includes(String(run.moved.pid)),
        turns: frames(run.session, "TURN_STARTED").length,
        notices: frames(run.session, "SYSTEM_TASK_NOTIFICATION").length,
      });
      await record(`BAM-03-${round}`, { latencyMs: run.latencyMs, stopCommand, outcome: outcomes.at(-1), killResult: killed, rerun,
        modelRequests: model.of(caseId).length, noticeFrames: frames(run.session, "SYSTEM_TASK_NOTIFICATION").map((frame) => frame.payload) });
      await harness.stopRun(run.session);
      sessions.splice(sessions.indexOf(run.session), 1);
    }
    // The design: the end is reported in the call that stopped it, so no later notice starts a second turn.
    expect(outcomes).toEqual(Array(3).fill({ endInStopResult: true, turns: 1, notices: 0 }));
  }, 180_000);

  it("BAM-04 returns the normal result when the command ends within 3 s of the message", async () => {
    const name = tag("BAM04");
    const run = await interrupted("BAM-04", "MSG-BAM04 one more thing", "MSG-BAM04", name, 12, says("OK-BAM04"));
    expect(run.moved).toMatchObject({ exitCode: 0 });
    expect(run.moved.status).not.toBe("running");
    expect(run.moved.note).toBeUndefined();
    expect(String(run.moved.stdout)).toContain(`${name} line 12\n${name} DONE`);
    await turnsEnded(run.session, 1);
    await wait(2_000);
    expect(frames(run.session, "BACKGROUND_TASK_UPDATED")).toEqual([]);
    expect(frames(run.session, "TURN_STARTED")).toHaveLength(1);
    await record("BAM-04", { latencyMs: run.latencyMs, result: run.moved });
  }, 90_000);

  it("BAM-05 does not start the step's second command before the message is read", async () => {
    const first = tag("BAM05A");
    const second = tag("BAM05B");
    const { session, workspace } = await open();
    model.script("BAM-05", [calls(job(first, 100), job(second, 3)), calls(job(second, 3)), says("BOTH-RUN")]);
    send(session, "CASE:BAM-05 run both");
    await started(workspace, first);
    await wait(1_000);
    const sentAt = send(session, "MSG-BAM05 one more thing");
    const next = await request("BAM-05", 1);
    const latencyMs = next.at - sentAt;
    expect(next.toolResults).toHaveLength(2);
    expectMoved(resultJson(next.toolResults[0]), latencyMs);
    const heldBack = resultJson(next.toolResults[1]);
    expect(heldBack).toEqual({ status: "not_started", note: "Not started: a new message has arrived for you, and your previous command is still running in the background. Read the message first, then start this command if you still need it." });
    // The held-back command never ran; asked again after the message was read, it does.
    const again = await request("BAM-05", 2);
    expect(String(resultJson(again.toolResults[0]).stdout)).toContain(`${second} DONE`);
    await turnsEnded(session, 1);
    // Control, without a waiting message: both commands of one step run.
    const third = tag("BAM05C");
    const fourth = tag("BAM05D");
    model.script("BAM-05", [calls(job(third, 3), job(fourth, 3)), says("BOTH-RUN-AGAIN")]);
    const before = model.of("BAM-05").length;
    send(session, "Run the two other jobs.");
    const control = await request("BAM-05", before + 1);
    expect(control.toolResults.map((result) => resultJson(result).exitCode)).toEqual([0, 0]);
    expect(existsSync(path.join(workspace, `${third}.done`)) && existsSync(path.join(workspace, `${fourth}.done`))).toBe(true);
    await record("BAM-05", { latencyMs, heldBack, control: control.toolResults });
  }, 90_000);

  it("BAM-06 gives the model two messages in one request, in order, each once", async () => {
    const name = tag("BAM06");
    const { session, workspace } = await open();
    model.script("BAM-06", [calls(job(name, 100)), says("BOTH-READ")]);
    send(session, "CASE:BAM-06 run the job");
    await started(workspace, name);
    await wait(1_000);
    const sentAt = send(session, "MSG-BAM06-FIRST also check the log");
    await wait(500);
    send(session, "MSG-BAM06-SECOND and the config");
    const next = await request("BAM-06", 1);
    const latencyMs = next.at - sentAt;
    expectMoved(resultJson(next.toolResults[0]), latencyMs);
    const first = carried(next, "MSG-BAM06-FIRST");
    const second = carried(next, "MSG-BAM06-SECOND");
    expect([first.count, second.count]).toEqual([1, 1]);
    // They may share one model message, so the order is read from the request as a whole.
    const serialized = JSON.stringify(next.messages);
    expect(serialized.indexOf("MSG-BAM06-FIRST")).toBeLessThan(serialized.indexOf("MSG-BAM06-SECOND"));
    await turnsEnded(session, 1);
    await wait(1_500);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    expect(model.of("BAM-06")).toHaveLength(2);
    await record("BAM-06", { latencyMs, positions: [first.indexes, second.indexes], messages: next.messages.slice(-3) });
  }, 90_000);

  it("BAM-07a starts the next turn with a message that Stop caught waiting", async () => {
    const name = tag("BAM07A");
    const { session, workspace } = await open();
    model.script("BAM-07A", [calls(job(name, 100_000)), says("ANSWER-AFTER-STOP")]);
    send(session, "CASE:BAM-07A run the job");
    await started(workspace, name);
    await wait(1_000);
    send(session, "MSG-BAM07A What is 17 + 25?");
    await wait(1_000);
    expect(model.of("BAM-07A"), "not read before Stop").toHaveLength(1);
    stop(session);
    const next = await request("BAM-07A", 1);
    expect(carried(next, "MSG-BAM07A").count).toBe(1);
    await turnsEnded(session, 2);
    expect(frames(session, "TURN_INTERRUPTED")).toHaveLength(1);
    expect(frames(session, "TURN_STARTED")).toHaveLength(2);
    await until(() => jobsOf(name).length === 0, "Stop to end the command it waited for", 5_000);
    await wait(2_000);
    expect(model.of("BAM-07A")).toHaveLength(2);
    await record("BAM-07A", { turns: frames(session, "TURN_STARTED").map((frame) => frame.payload.turn_id), messages: next.messages.slice(-3) });
  }, 90_000);

  it("BAM-07b keeps a moved command running after Stop", async () => {
    const name = tag("BAM07B");
    const run = await interrupted("BAM-07B", "MSG-BAM07B one more thing", "MSG-BAM07B", name, 200, says("NEVER-SHOWN", 8_000));
    expectMoved(run.moved, run.latencyMs);
    await wait(500);
    stop(run.session);
    await turnsEnded(run.session, 1);
    expect(frames(run.session, "TURN_INTERRUPTED")).toHaveLength(1);
    await wait(3_000);
    expect(jobsOf(name), "the moved command runs on").toHaveLength(1);
    expect(frames(run.session, "BACKGROUND_TASK_UPDATED").map((frame) => frame.payload.status)).toEqual(["running"]);
    expect(model.of("BAM-07B")).toHaveLength(2);
    await record("BAM-07B", { latencyMs: run.latencyMs, aliveAfterStop: jobsOf(name).map((row) => row.pid) });
  }, 90_000);

  it("BAM-08 moves nothing during a long tool call that is not a shell command", async () => {
    const definition = await harness.createDefinition("busy-lister", "List the agents when asked.", ["run_bash", "list_available_agents"]);
    const prototype = AutoByteusListAvailableAgentsTool.prototype as unknown as { _execute(context: unknown, args: Json): Promise<string> };
    const execute = prototype._execute;
    let callStartedAt = 0;
    vi.spyOn(prototype, "_execute").mockImplementation(async function (this: unknown, context: unknown, args: Json) {
      callStartedAt = Date.now();
      await wait(8_000);
      return execute.call(this as never, context, args);
    });
    const { session } = await open(definition);
    model.script("BAM-08", [calls({ name: "list_available_agents", args: {} }), says("LISTED")]);
    send(session, "CASE:BAM-08 list the agents");
    await until(() => callStartedAt, "the slow tool call");
    await wait(1_000);
    const sentAt = send(session, "MSG-BAM08 one more thing");
    const next = await request("BAM-08", 1);
    expect(next.at - callStartedAt, "read only when the tool ended").toBeGreaterThanOrEqual(8_000);
    expect(next.toolResults).toHaveLength(1);
    expect(next.toolResults[0]).not.toContain("still running in the background");
    expect(carried(next, "MSG-BAM08").count).toBe(1);
    await turnsEnded(session, 1);
    expect(frames(session, "BACKGROUND_TASK_UPDATED")).toEqual([]);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    await record("BAM-08", { latencyMs: next.at - sentAt, toolMs: next.at - callStartedAt, result: next.toolResults[0]!.slice(0, 300) });
  }, 90_000);

  it("BAM-09 reads a platform notice during a command", async () => {
    const name = tag("BAM09");
    const { session, workspace } = await open();
    model.script("BAM-09", [calls(job(name, 100)), says("NOTICE-READ")]);
    send(session, "CASE:BAM-09 run the job");
    await started(workspace, name);
    await wait(1_000);
    // The notice exactly as the platform builds and posts it for a delegation that waited at the card.
    const live = AgentRunManager.getInstance().getActiveRun(session.runId)!;
    const notices = new DelegationNotices({
      restorability: { refusal: async () => null },
      noticeTargetOf: async () => ({ postNotice: async (notice) => {
        const posted = await live.postUserMessage(notice);
        return posted.accepted ? { accepted: true as const } : { accepted: false as const, reason: "refused" };
      } }),
    });
    const sentAt = Date.now();
    const delivery = notices.tell({} as never, session.runId, "MSG-BAM09 Your delegated task started on the other node.");
    const next = await request("BAM-09", 1);
    expect(await delivery).toEqual({ delivered: true });
    const latencyMs = next.at - sentAt;
    expectMoved(resultJson(next.toolResults[0]), latencyMs);
    expect(carried(next, "MSG-BAM09").count).toBe(1);
    await turnsEnded(session, 1);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    expect(JSON.stringify(frames(session, "SYSTEM_TASK_NOTIFICATION"))).toContain("MSG-BAM09");
    await record("BAM-09", { latencyMs, message: next.messages[carried(next, "MSG-BAM09").indexes[0]!] });
  }, 90_000);

  it("BAM-10 leaves no process when the run is ended after a move", async () => {
    const name = tag("BAM10");
    const run = await interrupted("BAM-10", "MSG-BAM10 one more thing", "MSG-BAM10", name, 100_000, says("READ"));
    expectMoved(run.moved, run.latencyMs);
    await turnsEnded(run.session, 1);
    expect(jobsOf(name)).toHaveLength(1);
    const data = await harness.gql<{ terminateAgentRun: { success: boolean } }>(
      "mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: run.session.runId });
    expect(data.terminateAgentRun.success).toBe(true);
    await until(() => jobsOf(name).length === 0, "the moved command's processes to end with the run", 10_000);
    await record("BAM-10", { latencyMs: run.latencyMs, remaining: jobsOf(name) });
  }, 90_000);
});
