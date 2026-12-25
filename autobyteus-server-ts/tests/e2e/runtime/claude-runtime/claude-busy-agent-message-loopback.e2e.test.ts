/**
 * A message for a busy Claude agent, end to end (autobyteus-925). The built server runs the real `claude` CLI through
 * the real Claude Agent SDK; commands are real processes. Only inference is scripted: an Anthropic Messages server on
 * loopback answers each case's requests in order and records what the CLI sent and when, so "the model read it" is the
 * arrival of the request that carries the message. No account and no provider call: the CLI gets a disposable config
 * directory and an invented key.
 *
 * Cases (the ticket's acceptance criteria):
 *   BCM-01  a message during a long command: read in 3-6 s in the same turn, the command keeps running, all its output
 *           is in its file, the panel lists it with its real start, its end is told (AC-001, AC-004, AC-011)
 *   BCM-02  two commands in one step and two messages: the second command is not started, both messages are read in
 *           order; without a message both run (AC-006, AC-008)
 *   BCM-03  the agent stops the command with TaskStop as the text says and runs an adjusted one (AC-003)
 *   BCM-04  the command ends within 3 s of the message: normal result, no background task (AC-005)
 *   BCM-05  Stop while the message waits (the message is not run) and after the move (the command stays) (AC-010)
 *   BCM-06  a long MCP tool call: read when it ends, nothing moved (AC-013)
 *   BCM-07  approval mode: a message while a command waits for approval changes nothing there; the approved command is
 *           then moved
 *   BCM-08  ending the run after a move leaves no process
 *
 * Gate: RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK=1. Needs `claude` on PATH and a built server. macOS/Linux.
 *   pnpm -C autobyteus-server-ts build
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts --no-watch
 * Optional BUSY_MESSAGE_E2E_EVIDENCE_DIR keeps one JSON file per case.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type WebSocket from "ws";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { liveServer } from "../../helpers/session-restore-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

type Json = Record<string, any>;
type Wire = { type: string; payload: Json };

const ENABLED = process.env.RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK === "1" && process.platform !== "win32";
const describeGated = ENABLED ? describe : describe.skip;
const EVIDENCE_DIR = process.env.BUSY_MESSAGE_E2E_EVIDENCE_DIR?.trim() || null;
const NODE = process.execPath;
const MCP_FIXTURE = fileURLToPath(new URL("../../../../../autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs", import.meta.url));
/** QR-001: moved 3 to 5 s after the message arrived, read within 6 s. The lower bound allows for timer rounding. */
const READ_AFTER_AT_LEAST_MS = 2_900;
const READ_WITHIN_MS = 6_000;
const HELD_BACK = "Not started: a new message has arrived for you, and your previous command is still running in the background. Read the message first, then start this command if you still need it.";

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

type ToolUse = { name: string; input: Json };
type Reply = { tools?: ToolUse[]; text?: string; delayMs?: number };
type ModelRequest = { caseId: string; at: number; messages: Json[]; tools: string[]; toolResults: string[] };
type Step = (request: ModelRequest) => Reply;

const blocksOf = (message: Json): Json[] => typeof message.content === "string" ? [{ type: "text", text: message.content }]
  : Array.isArray(message.content) ? message.content as Json[] : [];
const resultText = (block: Json): string => typeof block.content === "string" ? block.content
  : Array.isArray(block.content) ? block.content.map((part: Json) => String(part.text ?? "")).join("\n") : JSON.stringify(block.content ?? "");

const stream = (model: string, reply: Reply): string => {
  const tools = reply.tools ?? [];
  const blocks = tools.length
    ? tools.map((tool) => ({ start: { type: "tool_use", id: `toolu_${randomUUID().replaceAll("-", "").slice(0, 24)}`, name: tool.name, input: {} },
      delta: { type: "input_json_delta", partial_json: JSON.stringify(tool.input) } }))
    : [{ start: { type: "text", text: "" }, delta: { type: "text_delta", text: reply.text ?? "OK" } }];
  const events: Array<[string, Json]> = [
    ["message_start", { type: "message_start", message: { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model, content: [],
      stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 0 } } }],
    ...blocks.flatMap((block, index): Array<[string, Json]> => [
      ["content_block_start", { type: "content_block_start", index, content_block: block.start }],
      ["content_block_delta", { type: "content_block_delta", index, delta: block.delta }],
      ["content_block_stop", { type: "content_block_stop", index }],
    ]),
    ["message_delta", { type: "message_delta", delta: { stop_reason: tools.length ? "tool_use" : "end_turn", stop_sequence: null },
      usage: { output_tokens: 5 } }],
    ["message_stop", { type: "message_stop" }],
  ];
  return events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join("");
};

class ScriptedAnthropic {
  readonly requests: ModelRequest[] = [];
  readonly refused: string[] = [];
  private readonly scripts = new Map<string, Step[]>();
  private server: Server | null = null;
  url = "";

  script(caseId: string, steps: Step[]): void { this.scripts.set(caseId, [...steps]); }
  of(caseId: string): ModelRequest[] { return this.requests.filter((request) => request.caseId === caseId); }

  async listen(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res).catch(() => res.destroy()));
    this.server.listen(0, "127.0.0.1");
    await once(this.server, "listening");
    this.url = `http://127.0.0.1:${(this.server.address() as { port: number }).port}`;
  }

  async close(): Promise<void> {
    this.server?.closeAllConnections();
    await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve());
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let raw = "";
    for await (const chunk of req.setEncoding("utf8")) raw += chunk;
    if (req.method !== "POST" || !req.url?.startsWith("/v1/messages")) {
      res.writeHead(200, { "content-type": "application/json" }).end("{}");
      return;
    }
    if (req.url.startsWith("/v1/messages/count_tokens")) {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ input_tokens: 10 }));
      return;
    }
    if (req.headers["x-api-key"] !== "fixture-pass") {
      this.refused.push(req.url);
      res.writeHead(401).end();
      return;
    }
    const body = JSON.parse(raw) as Json;
    const messages = Array.isArray(body.messages) ? body.messages as Json[] : [];
    const tools = (Array.isArray(body.tools) ? body.tools as Json[] : []).map((tool) => String(tool.name));
    // Only the agent's own requests have the shell tool; side requests (titles, summaries) take no scripted step.
    const agent = tools.includes("Bash");
    const caseId = JSON.stringify(messages).match(/CASE:([A-Z0-9-]+)/)?.[1] ?? "unknown";
    const lastAssistant = messages.map((message) => message.role).lastIndexOf("assistant");
    const toolResults = messages.slice(lastAssistant + 1).flatMap((message) => blocksOf(message))
      .filter((block) => block.type === "tool_result").map(resultText);
    const request: ModelRequest = { caseId, at: Date.now(), messages, tools, toolResults };
    if (agent) this.requests.push(request);
    const step = agent ? this.scripts.get(caseId)?.shift() : undefined;
    const reply: Reply = step ? step(request) : { text: "OK" };
    if (reply.delayMs) await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
    if (res.destroyed) return;
    res.writeHead(200, { "content-type": "text/event-stream" }).end(stream(String(body.model), reply));
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const bash = (command: string): ToolUse => ({ name: "Bash", input: { command, description: "run the job", timeout: 600_000 } });
const uses = (...tools: ToolUse[]): Step => () => ({ tools });
const says = (text: string, delayMs?: number): Step => () => ({ text, delayMs });
const carried = (request: ModelRequest, marker: string) => ({
  indexes: request.messages.flatMap((message, index) => JSON.stringify(message.content).includes(marker) ? [index] : []),
  count: JSON.stringify(request.messages).split(marker).length - 1,
});
const processTable = () => execFileSync("ps", ["-ww", "-A", "-o", "pid=,stat=,command="], { encoding: "utf8" })
  .split("\n").flatMap((line) => {
    const match = line.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/);
    return match && !match[2]!.includes("Z") ? [{ pid: Number(match[1]), command: match[3]! }] : [];
  });
/** The node processes running the job with this tag (the CLI's shells also carry the text in their argv). */
const jobsOf = (tag: string) => processTable().filter((row) => row.command.startsWith(NODE) && row.command.includes(tag));
const until = async <T>(probe: () => T | undefined | false, label: string, ms = 45_000): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const value = probe();
    if (value !== undefined && value !== false) return value;
    await wait(50);
  }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}`);
};
/** What a moved command's text names: the task to stop and where its output goes on. */
const movedOf = (result: string | undefined) => ({
  taskId: result?.match(/TaskStop \(task_id ([A-Za-z0-9_-]+)\)/)?.[1] ?? "",
  outputFile: result?.match(/Its output: (.+?)\. A new message has arrived/)?.[1] ?? "",
});

describeGated("A message for a busy Claude agent (real CLI and SDK, scripted model)", () => {
  const model = new ScriptedAnthropic();
  const sessions: Session[] = [];
  const tags: string[] = [];
  let live: ReturnType<typeof liveServer>;
  let modelId = "";

  type Session = { runId: string; workspace: string; socket: WebSocket; frames: Wire[] };

  beforeAll(async () => {
    const cli = execFileSync("which", ["claude"], { encoding: "utf8" }).trim();
    await model.listen();
    live = liveServer("busy-claude", async (root) => {
      const home = path.join(root, "home");
      const config = path.join(home, "claude");
      await fs.mkdir(config, { recursive: true });
      const launcher = path.join(root, "bin", "claude");
      await fs.writeFile(launcher, `#!/bin/sh\nexport ANTHROPIC_API_KEY=fixture-pass\nexec "${cli}" "$@"\n`, { mode: 0o700 });
      return { HOME: home, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_EXECUTABLE_PATH: launcher,
        ANTHROPIC_BASE_URL: model.url, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
    });
    await live.setUp();
    modelId = await live.pickModel("claude_agent_sdk", ["haiku"]);
    console.info(`BUSY_MESSAGE_CLAUDE cli=${execFileSync(cli, ["--version"], { encoding: "utf8" }).trim()} model=${modelId}`);
  }, 180_000);

  afterEach(async () => {
    for (const session of sessions.splice(0)) {
      await live.gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: session.runId }).catch(() => undefined);
      session.socket.close();
    }
    for (const tag of tags.splice(0)) for (const row of jobsOf(tag)) { try { process.kill(row.pid, "SIGKILL"); } catch { /* gone */ } }
  }, 60_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "claude-server.log"), live?.serverLog() ?? "");
    }
    await live?.tearDown();
    await model.close();
  }, 120_000);

  const record = async (caseId: string, value: Json) => {
    console.info(`BUSY_MESSAGE ${caseId} ${JSON.stringify(value).slice(0, 900)}`);
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, `${caseId}.json`), JSON.stringify(value, null, 2));
  };
  const open = async (caseId: string, options: { toolNames?: string[]; autoExecuteTools?: boolean; content?: string } = {}): Promise<Session> => {
    const workspace = await fs.realpath(await fs.mkdtemp(path.join(live.runtimeRoot, "workspace-")));
    await fs.writeFile(path.join(workspace, "job.cjs"), JOB);
    const definitionId = (await live.gql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `busy-${caseId}-${randomUUID().slice(0, 6)}`, role: "assistant", description: "busy message E2E",
        instructions: "Run the shell commands you are asked to run.", category: "runtime-e2e", toolNames: options.toolNames ?? [] } })).createAgentDefinition.id;
    const created = (await live.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, runtimeKind: "claude_agent_sdk", llmModelIdentifier: modelId, llmConfig: null,
        autoExecuteTools: options.autoExecuteTools ?? true, workspaceRootPath: workspace } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const { socket, messages } = await live.open(created.runId, options.content ?? `CASE:${caseId} run the job`, caseId, () => true);
    const session = { runId: created.runId, workspace, socket, frames: messages as Wire[] };
    sessions.push(session);
    return session;
  };
  const job = (tag: string, lines: number, everyMs = 200) => bash(`'${NODE}' job.cjs ${tag} ${lines} ${everyMs}`);
  const tag = (label: string) => {
    const value = `${label}-${randomUUID().slice(0, 8)}`;
    tags.push(value);
    return value;
  };
  const send = (session: Session, content: string) => {
    const at = Date.now();
    sendE2eSendMessageCommand(session.socket, { agent_run_id: session.runId, content });
    return at;
  };
  const command = (session: Session, type: string, payload: Json) => session.socket.send(JSON.stringify({ type, payload }));
  const stop = (session: Session) => command(session, "INTERRUPT_GENERATION", { command_id: randomUUID() });
  const started = async (workspace: string, name: string) => {
    const file = path.join(workspace, `${name}.started`);
    const [pid, at] = await until(() => existsSync(file) && readFileSync(file, "utf8").split(" "), `${name} to start`);
    return { pid: Number(pid), at: Number(at) };
  };
  const request = (caseId: string, index: number, ms = 45_000) =>
    until(() => model.of(caseId)[index], `${caseId}: model request ${index + 1}`, ms);
  const frames = (session: Session, type: string) => session.frames.filter((frame) => frame.type === type);
  const turnsEnded = (session: Session, count: number) =>
    until(() => frames(session, "TURN_COMPLETED").length + frames(session, "TURN_INTERRUPTED").length >= count, `turn end ${count}`);
  const expectMoved = (result: string, latencyMs: number) => {
    expect(result).toContain("This command is still running in the background");
    expect(result).toContain("A new message has arrived for you");
    expect(result, "the CLI's own wording is replaced").not.toContain("manually backgrounded");
    expect(movedOf(result).taskId).not.toBe("");
    expect(movedOf(result).outputFile).not.toBe("");
    expect(latencyMs).toBeGreaterThanOrEqual(READ_AFTER_AT_LEAST_MS);
    expect(latencyMs).toBeLessThanOrEqual(READ_WITHIN_MS);
  };
  /** Starts a long job, sends `content` one second into it and returns what the model got next. */
  const interrupted = async (caseId: string, content: string, marker: string, name: string, lines: number, then: Step) => {
    model.script(caseId, [uses(job(name, lines)), then]);
    const session = await open(caseId);
    const running = await started(session.workspace, name);
    await wait(1_000);
    const sentAt = send(session, content);
    const next = await request(caseId, 1);
    const latencyMs = next.at - sentAt;
    expect(carried(next, marker).count, "the message is in the next model request once").toBe(1);
    return { session, running, next, result: next.toolResults[0] ?? "", latencyMs };
  };

  it("BCM-01 reads the message in the same turn, keeps the command and its output, and is told its end", async () => {
    const name = tag("BCM01");
    const run = await interrupted("BCM-01", "MSG-BCM01 What is 17 + 25? Answer now. Your command stays valid.", "MSG-BCM01", name, 60,
      says("ANSWER-42"));
    expectMoved(run.result, run.latencyMs);
    const { taskId, outputFile } = movedOf(run.result);
    expect(jobsOf(name), "the command still runs when the message is read").toHaveLength(1);
    expect(existsSync(path.join(run.session.workspace, `${name}.done`))).toBe(false);
    await turnsEnded(run.session, 1);
    expect(frames(run.session, "TURN_STARTED")).toHaveLength(1);
    expect(JSON.stringify(run.session.frames)).toContain("ANSWER-42");
    expect(JSON.stringify(frames(run.session, "TOOL_EXECUTION_SUCCEEDED"))).toContain("still running in the background");
    // The panel replaces a task with each snapshot, so what the user sees is the latest one.
    const snapshots = () => frames(run.session, "BACKGROUND_TASK_UPDATED").filter((frame) => frame.payload.task_id === taskId);
    const task = await until(() => snapshots().at(-1), "the task in the panel");
    expect(task.payload).toMatchObject({ status: "running", command: `'${NODE}' job.cjs ${name} 60 200` });
    const startOffsetMs = Date.parse(String(task.payload.started_at)) - run.running.at;
    expect(Math.abs(startOffsetMs), "the start time is the command's, not the move's").toBeLessThan(2_000);
    // It ends by itself; the CLI tells the agent, which reads the last line from the task's file.
    model.script("BCM-01", [uses(bash(`tail -n 5 '${outputFile}'`)), says("LAST-LINE-READ")]);
    const notice = await request("BCM-01", 2, 60_000);
    expect(JSON.stringify(notice.messages.at(-1))).toContain(taskId);
    const tail = await request("BCM-01", 3);
    expect(tail.toolResults[0]).toContain(`${name} line 60\n${name} DONE`);
    // The CLI ends its task's output file with a line of its own.
    const lines = readFileSync(outputFile, "utf8").replace(/\n\[exited with code 0\]\n?$/, "").split("\n").filter(Boolean);
    expect(lines, "every line once, in order").toEqual([...Array.from({ length: 60 }, (_, i) => `${name} line ${i + 1}`), `${name} DONE`]);
    await record("BCM-01", { latencyMs: run.latencyMs, startOffsetMs, result: run.result, outputLines: lines.length, task: task.payload,
      snapshotStartOffsetsMs: snapshots().map((frame) => [frame.payload.status, Date.parse(String(frame.payload.started_at)) - run.running.at]),
      notice: notice.messages.at(-1) });
  }, 150_000);

  it("BCM-02 holds back the step's second command and reads two messages in order", async () => {
    const first = tag("BCM02A");
    const second = tag("BCM02B");
    model.script("BCM-02", [uses(job(first, 100), job(second, 3)), uses(job(second, 3)), says("BOTH-RUN")]);
    const session = await open("BCM-02");
    await started(session.workspace, first);
    await wait(1_000);
    const sentAt = send(session, "MSG-BCM02-FIRST also check the log");
    await wait(500);
    send(session, "MSG-BCM02-SECOND and the config");
    const next = await request("BCM-02", 1);
    const latencyMs = next.at - sentAt;
    expect(next.toolResults).toHaveLength(2);
    expectMoved(next.toolResults[0]!, latencyMs);
    expect(next.toolResults[1]).toContain(HELD_BACK);
    const one = carried(next, "MSG-BCM02-FIRST");
    const two = carried(next, "MSG-BCM02-SECOND");
    expect([one.count, two.count]).toEqual([1, 1]);
    expect(JSON.stringify(next.messages).indexOf("MSG-BCM02-FIRST")).toBeLessThan(JSON.stringify(next.messages).indexOf("MSG-BCM02-SECOND"));
    // The held-back command never ran; asked again after the messages were read, it does.
    const again = await request("BCM-02", 2);
    expect(again.toolResults[0]).toContain(`${second} DONE`);
    await turnsEnded(session, 1);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    // Control, without a waiting message: both commands of one step run.
    const third = tag("BCM02C");
    const fourth = tag("BCM02D");
    const before = model.of("BCM-02").length;
    model.script("BCM-02", [uses(job(third, 3), job(fourth, 3)), says("BOTH-RUN-AGAIN")]);
    send(session, "Run the two other jobs.");
    const control = await until(() => model.of("BCM-02").slice(before).find((seen) => seen.toolResults.length === 2), "both results");
    expect(control.toolResults.map((result) => result.includes(" DONE"))).toEqual([true, true]);
    await record("BCM-02", { latencyMs, results: next.toolResults, control: control.toolResults, messages: next.messages.slice(-4) });
  }, 150_000);

  it("BCM-03 lets the agent stop the command with TaskStop and run an adjusted one", async () => {
    const name = tag("BCM03");
    const adjusted = tag("BCM03B");
    const run = await interrupted("BCM-03", "MSG-BCM03 The input changed: stop, and count to 5 instead.", "MSG-BCM03", name, 100_000,
      (next) => {
        const stopTask = { name: "TaskStop", input: { task_id: movedOf(next.toolResults[0]).taskId } };
        const rest = [uses(job(adjusted, 5)), says("RERAN")];
        if (next.tools.includes("TaskStop")) {
          model.script("BCM-03", rest);
          return { tools: [stopTask] };
        }
        // The CLI lists TaskStop as deferred: the model loads it first, as a real one does.
        model.script("BCM-03", [uses(stopTask), ...rest]);
        return { tools: [{ name: "ToolSearch", input: { query: "select:TaskStop", max_results: 1 } }] };
      });
    expectMoved(run.result, run.latencyMs);
    const rerun = await until(() => model.of("BCM-03").find((seen) => seen.toolResults.some((result) => result.includes(`${adjusted} DONE`))), "the adjusted command's result");
    expect(rerun.toolResults.join("\n")).toContain(`${adjusted} line 5`);
    await until(() => jobsOf(name).length === 0, "the stopped command's processes to be gone", 5_000);
    expect(existsSync(path.join(run.session.workspace, `${name}.done`)), "it was stopped, not finished").toBe(false);
    await turnsEnded(run.session, 1);
    expect(frames(run.session, "TURN_STARTED")).toHaveLength(1);
    await record("BCM-03", { latencyMs: run.latencyMs, result: run.result,
      steps: model.of("BCM-03").map((seen) => seen.toolResults.map((result) => result.slice(0, 300))) });
  }, 150_000);

  it("BCM-04 returns the normal result when the command ends within 3 s of the message", async () => {
    const name = tag("BCM04");
    const run = await interrupted("BCM-04", "MSG-BCM04 one more thing", "MSG-BCM04", name, 12, says("OK-BCM04"));
    expect(run.result).toContain(`${name} line 12\n${name} DONE`);
    expect(run.result).not.toContain("still running in the background");
    await turnsEnded(run.session, 1);
    await wait(3_000);
    expect(frames(run.session, "BACKGROUND_TASK_UPDATED")).toEqual([]);
    expect(frames(run.session, "TURN_STARTED")).toHaveLength(1);
    await record("BCM-04", { latencyMs: run.latencyMs, result: run.result });
  }, 150_000);

  it("BCM-05a does not run a message that Stop caught waiting", async () => {
    const name = tag("BCM05A");
    model.script("BCM-05A", [uses(job(name, 100_000))]);
    const session = await open("BCM-05A");
    await started(session.workspace, name);
    await wait(1_000);
    send(session, "MSG-BCM05A What is 17 + 25?");
    await wait(1_000);
    stop(session);
    await turnsEnded(session, 1);
    expect(frames(session, "TURN_INTERRUPTED")).toHaveLength(1);
    await until(() => jobsOf(name).length === 0, "Stop to end the command it waited for", 10_000);
    await wait(6_000);
    expect(model.of("BCM-05A").filter((seen) => carried(seen, "MSG-BCM05A").count > 0), "the model never got it").toEqual([]);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    // The run is usable: the next message starts a normal turn.
    model.script("BCM-05A", [says("AFTER-STOP")]);
    send(session, "MSG-BCM05A-NEXT still there?");
    await turnsEnded(session, 2);
    const after = model.of("BCM-05A").at(-1)!;
    await record("BCM-05A", { modelRequests: model.of("BCM-05A").length, waitingMessageInLaterHistory: carried(after, "MSG-BCM05A What is").count });
    expect(carried(after, "MSG-BCM05A-NEXT").count).toBe(1);
  }, 150_000);

  it("BCM-05b keeps a moved command running after Stop", async () => {
    const name = tag("BCM05B");
    const run = await interrupted("BCM-05B", "MSG-BCM05B one more thing", "MSG-BCM05B", name, 200, says("NEVER-SHOWN", 10_000));
    expectMoved(run.result, run.latencyMs);
    await wait(500);
    stop(run.session);
    await turnsEnded(run.session, 1);
    expect(frames(run.session, "TURN_INTERRUPTED")).toHaveLength(1);
    await wait(3_000);
    expect(jobsOf(name), "the moved command runs on").toHaveLength(1);
    expect(frames(run.session, "BACKGROUND_TASK_UPDATED").map((frame) => frame.payload.status)).not.toContain("stopped");
    expect(model.of("BCM-05B")).toHaveLength(2);
    await record("BCM-05B", { latencyMs: run.latencyMs, aliveAfterStop: jobsOf(name).map((row) => row.pid),
      tasks: frames(run.session, "BACKGROUND_TASK_UPDATED").map((frame) => frame.payload.status) });
  }, 150_000);

  it("BCM-06 moves nothing during a long MCP tool call", async () => {
    await live.gql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }",
      { input: { serverId: "busy", transportType: "STDIO", enabled: true, toolNamePrefix: "busy",
        stdioConfig: { command: NODE, args: [MCP_FIXTURE], cwd: live.runtimeRoot, env: [] } } });
    const discovered = (await live.gql<{ discoverAndRegisterMcpServerTools: { success: boolean; message: string } }>(
      "mutation($id: String!) { discoverAndRegisterMcpServerTools(serverId: $id) { success message } }", { id: "busy" })).discoverAndRegisterMcpServerTools;
    expect(discovered.success, discovered.message).toBe(true);
    let toolName = "";
    model.script("BCM-06", [(first) => {
      const listed = first.tools.find((name) => name.endsWith("busy_slow"));
      toolName = listed ?? "mcp__autobyteus_agent_tools__busy_slow";
      const call = { name: toolName, input: { ms: 8_000 } };
      if (listed) return { tools: [call] };
      model.script("BCM-06", [uses(call), says("SLEPT")]);
      return { tools: [{ name: "ToolSearch", input: { query: `select:${toolName}`, max_results: 1 } }] };
    }, says("SLEPT")]);
    const session = await open("BCM-06", { toolNames: ["busy_slow"], content: "CASE:BCM-06 call the slow tool" });
    const call = await until(() => frames(session, "TOOL_EXECUTION_STARTED").find((frame) => String(frame.payload.tool_name).includes("busy_slow")), "the slow tool call");
    const callStartedAt = Date.now();
    await wait(1_000);
    const sentAt = send(session, "MSG-BCM06 one more thing");
    const next = await until(() => model.of("BCM-06").find((seen) => carried(seen, "MSG-BCM06").count > 0), "the request that carries the message");
    expect(next.at - callStartedAt, "read only when the tool ended").toBeGreaterThanOrEqual(7_500);
    expect(next.toolResults.join("\n")).toContain("slept 8000 ms");
    expect(carried(next, "MSG-BCM06").count).toBe(1);
    await turnsEnded(session, 1);
    expect(frames(session, "BACKGROUND_TASK_UPDATED")).toEqual([]);
    expect(frames(session, "TURN_STARTED")).toHaveLength(1);
    await record("BCM-06", { toolName: call.payload.tool_name, latencyMs: next.at - sentAt, toolMs: next.at - callStartedAt, result: next.toolResults });
  }, 150_000);

  it("BCM-07 leaves a pending approval as it is and moves the command once it runs", async () => {
    const name = tag("BCM07");
    model.script("BCM-07", [uses(job(name, 100)), says("ANSWER-42")]);
    const session = await open("BCM-07", { autoExecuteTools: false });
    const approval = await until(() => frames(session, "TOOL_APPROVAL_REQUESTED")[0], "the approval request");
    send(session, "MSG-BCM07 What is 17 + 25?");
    await wait(6_000);
    expect(existsSync(path.join(session.workspace, `${name}.started`)), "nothing runs before the approval").toBe(false);
    expect(frames(session, "BACKGROUND_TASK_UPDATED")).toEqual([]);
    expect(frames(session, "TOOL_APPROVED")).toEqual([]);
    expect(model.of("BCM-07")).toHaveLength(1);
    const approvedAt = Date.now();
    command(session, "APPROVE_TOOL", { invocation_id: approval.payload.invocation_id });
    const next = await request("BCM-07", 1);
    const afterApprovalMs = next.at - approvedAt;
    expect(next.toolResults[0]).toContain("still running in the background");
    expect(carried(next, "MSG-BCM07").count).toBe(1);
    expect(afterApprovalMs, "the message has waited: moved at once").toBeLessThanOrEqual(READ_WITHIN_MS);
    expect(jobsOf(name)).toHaveLength(1);
    await turnsEnded(session, 1);
    // Denial still works with the hooks in place.
    const denied = tag("BCM07D");
    model.script("BCM-07", [uses(job(denied, 3)), says("DENIED-SEEN")]);
    send(session, "Run one more job.");
    const second = await until(() => frames(session, "TOOL_APPROVAL_REQUESTED").find((frame) => frame.payload.invocation_id !== approval.payload.invocation_id), "the second approval request");
    command(session, "DENY_TOOL", { invocation_id: second.payload.invocation_id });
    await until(() => frames(session, "TOOL_DENIED")[0], "the denial");
    await wait(2_000);
    expect(existsSync(path.join(session.workspace, `${denied}.started`))).toBe(false);
    await record("BCM-07", { afterApprovalMs, result: next.toolResults[0] });
  }, 150_000);

  it("BCM-08 leaves no process when the run is ended after a move", async () => {
    const name = tag("BCM08");
    const run = await interrupted("BCM-08", "MSG-BCM08 one more thing", "MSG-BCM08", name, 100_000, says("READ"));
    expectMoved(run.result, run.latencyMs);
    await turnsEnded(run.session, 1);
    expect(jobsOf(name)).toHaveLength(1);
    await live.terminate(run.session.runId);
    await until(() => jobsOf(name).length === 0, "the moved command's processes to end with the run", 15_000);
    expect(model.refused).toEqual([]);
    await record("BCM-08", { latencyMs: run.latencyMs, remaining: jobsOf(name) });
  }, 150_000);
});
