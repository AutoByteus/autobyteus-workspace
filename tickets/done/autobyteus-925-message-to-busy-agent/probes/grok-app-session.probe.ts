/**
 * Probe (autobyteus-925, implementation): the built AcpAgentSession and Grok profile against the real Grok CLI, with a
 * scripted local model. No account: fake key, a new HOME, auto-update off. Model server adapted from
 * probes/grok-prompt-names.mjs. Not part of the test suite; run from autobyteus-server-ts/tests with GROK_BIN set.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { AcpAgentProcess } from "../src/runtime-management/acp/acp-agent-process.js";
import { AcpClientConnection } from "../src/runtime-management/acp/acp-client-connection.js";
import { AcpAgentSession } from "../src/agent-execution/backends/acp/session/acp-agent-session.js";
import { grokBuildSessionProfile } from "../src/agent-execution/backends/grok/grok-build-session-profile.js";
import { AgentRunEventType as E, type AgentRunEvent } from "../src/agent-execution/domain/agent-run-event.js";

const GROK = process.env.GROK_BIN!;
const dirs: string[] = [];
const temp = (name: string) => { const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `grok-probe-${name}-`))); dirs.push(dir); return dir; };
afterAll(() => { for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true }); });

type Step = { text?: string; name?: string; args?: Record<string, unknown>; wait?: number };
const say = (text: string, wait = 0): Step => ({ text, wait });
const shell = (command: string): Step => ({ name: "Shell", args: { command, description: command, block_until_ms: 60_000 } });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const run = async (label: string, steps: Step[]) => {
  const t0 = Date.now();
  const log = (...parts: unknown[]) => console.log("PROBE", label.padEnd(8), String(Date.now() - t0).padStart(6),
    ...parts.map((part) => (typeof part === "string" ? part : JSON.stringify(part)).slice(0, 260)));
  const asked: string[] = [];
  const model = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req.setEncoding("utf8")) body += chunk;
    if (req.method === "GET") {
      return res.writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ object: "list", data: [{ id: "grok-4.7", object: "model" }] }));
    }
    if (!/responses/.test(req.url ?? "")) return res.writeHead(404).end("{}");
    const request = JSON.parse(body);
    const agent = (request.tools ?? []).length > 5;
    const step = agent ? steps.shift() ?? say("EXTRA") : say("side");
    if (agent) {
      asked.push(JSON.stringify(request.input));
      log("MODEL asked, answers", step.text ?? String(step.args?.command));
    }
    if (step.wait) await sleep(step.wait);
    if (res.destroyed) { log("MODEL request was dropped by the CLI before the answer", step.text ?? ""); return; }
    res.writeHead(200, { "content-type": "text/event-stream" });
    const id = Math.random().toString(36).slice(2, 8);
    const args = JSON.stringify(step.args ?? {});
    let sequence = 0;
    const send = (type: string, data: object) =>
      res.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: sequence++, ...data })}\n\n`);
    const response = (status: string, output: unknown[]) => ({ id, object: "response", created_at: 1, model: request.model, status, output,
      usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120 } });
    const isText = step.text !== undefined;
    const item: any = isText
      ? { id: `msg${id}`, type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: step.text, annotations: [] }] }
      : { id: `fc${id}`, type: "function_call", call_id: `call_${id}`, name: step.name, arguments: args, status: "completed" };
    const at = { item_id: item.id, output_index: 0 };
    send("response.created", { response: response("in_progress", []) });
    if (isText) {
      send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", content: [] } });
      send("response.content_part.added", { ...at, content_index: 0, part: { type: "output_text", text: "", annotations: [] } });
      send("response.output_text.delta", { ...at, content_index: 0, delta: step.text });
      send("response.output_text.done", { ...at, content_index: 0, text: step.text });
    } else {
      send("response.output_item.added", { output_index: 0, item: { ...item, arguments: "", status: "in_progress" } });
      send("response.function_call_arguments.delta", { ...at, delta: args });
      send("response.function_call_arguments.done", { ...at, arguments: args });
    }
    send("response.output_item.done", { output_index: 0, item });
    send("response.completed", { response: response("completed", [item]) });
    res.end();
  });
  await new Promise<void>((resolve) => model.listen(0, "127.0.0.1", resolve));
  const cwd = temp("ws");
  const connection = new AcpClientConnection(AcpAgentProcess.spawn({
    command: GROK, args: ["agent", "--no-leader", "stdio"], cwd,
    env: {
      PATH: "/usr/bin:/bin", HOME: temp("home"), TMPDIR: temp("tmp"), XAI_API_KEY: "fake-key", GROK_SUBAGENTS: "0",
      GROK_WORKFLOWS: "0", GROK_ASK_USER_QUESTION: "0", GROK_FOLDER_TRUST: "0", GROK_DISABLE_AUTOUPDATER: "1",
      GROK_XAI_API_BASE_URL: `http://127.0.0.1:${(model.address() as { port: number }).port}/v1`,
    },
  }), "Grok Build");
  const events: AgentRunEvent[] = [];
  const failures: unknown[] = [];
  const session = new AcpAgentSession({
    runId: "run-probe", connection, profile: grokBuildSessionProfile, model: "grok-4.7", autoExecuteTools: true,
    emit: (batch) => {
      events.push(...batch);
      for (const event of batch) {
        const p = event.payload as Record<string, unknown>;
        if (([E.TURN_STARTED, E.TURN_COMPLETED, E.TURN_INTERRUPTED, E.ERROR, E.SYSTEM_TASK_NOTIFICATION] as string[]).includes(event.eventType)) {
          log("EVENT", event.eventType, String(p.turn_id).slice(0, 8), String(p.content ?? p.message ?? "").replace(/\s+/g, " ").slice(0, 90));
        }
        if (event.eventType === E.SEGMENT_CONTENT) log("EVENT text", String(p.turn_id).slice(0, 8), String(p.delta).slice(0, 80));
      }
    },
    onFailed: (failure) => { failures.push(failure); log("FAILED", failure); },
  });
  const extension = connection.extension.bind(connection);
  connection.extension = async (method, params) => {
    log("SEND", method, params.text ?? params.toolCallId ?? "");
    const answer = await extension(method, params);
    log("ANSWER", method, answer);
    return answer;
  };
  const onExt = session.onExtNotification.bind(session);
  session.onExtNotification = (method, params) => {
    const update = params.update as Record<string, unknown> | undefined;
    if (method === "_x.ai/queue/changed") log("RECV queue/changed", String(params.runningPromptId ?? "(none)"));
    if (method === "_x.ai/session/steer_settled") log("RECV steer_settled", String(params.state));
    if (update?.sessionUpdate === "turn_completed") log("RECV turn_completed", String(update.prompt_id).replace(/\s+/g, " ").slice(0, 80), String(update.stop_reason));
    onExt(method, params);
  };
  const initialized = await connection.initialize();
  log("initialize agentVersion", String(initialized._meta?.agentVersion));
  session.agentInitialized(initialized);
  await session.openNew({ cwd, mcpServers: [], _meta: grokBuildSessionProfile.sessionMeta({ composedPrompt: "You are a test agent.", autoExecuteTools: true }) } as never);
  events.push(...session.startTurn("t1-input", [{ type: "text", text: "go" }]));

  const until = async (predicate: () => boolean, ms = 30_000) => {
    const deadline = Date.now() + ms;
    while (!predicate()) { if (Date.now() > deadline) throw new Error("probe wait timed out"); await sleep(50); }
  };
  const turns = () => events.filter((event) => event.eventType === E.TURN_STARTED).map((started) => {
    const mine = events.filter((event) => event.payload.turn_id === started.payload.turn_id);
    return {
      origin: String(started.payload.origin ?? "input"),
      said: mine.filter((event) => event.eventType === E.SEGMENT_CONTENT).map((event) => String(event.payload.delta)).join("|"),
      end: mine.at(-1)!.eventType,
    };
  });
  const commandRuns = () => events.some((event) => event.eventType === E.TOOL_EXECUTION_STARTED);
  const close = async () => { session.close(); await connection.close(); model.close(); };
  return { session, log, until, turns, asked, events, failures, commandRuns, close };
};

const message = (text: string) => [{ type: "text" as const, text }];

describe("real Grok through the built session (autobyteus-925)", () => {
  it("A: a message during a long command is read in the same turn while the command keeps running", async () => {
    const h = await run("command", [shell("sleep 12; echo job-done"), say("ANSWER 42"), say("WAKE SEEN")]);
    try {
      await h.until(h.commandRuns);
      await sleep(1_000);
      const sentAt = Date.now();
      h.log(">> message");
      expect(await h.session.joinTurn("t1-input", message("What is 17 + 25?"))).toBe(true);
      await h.until(() => h.asked.length >= 2);
      const readAfter = Date.now() - sentAt;
      h.log("message read after ms", String(readAfter));
      expect(h.asked[1]).toContain("What is 17 + 25?");
      await h.until(() => h.turns().length === 2 && h.session.state === "ready", 40_000);
      h.log("TURNS", h.turns());
      expect(readAfter).toBeLessThan(6_000);
      expect(h.turns()).toEqual([
        { origin: "input", said: "ANSWER 42", end: E.TURN_COMPLETED },
        { origin: "provider", said: "WAKE SEEN", end: E.TURN_COMPLETED },
      ]);
      expect(h.failures).toEqual([]);
    } finally {
      await h.close();
    }
  }, 90_000);

  it("B: Stop while a message waits ends the turn and the message is not run", async () => {
    const h = await run("stop", [shell("sleep 30"), say("RAN THE MESSAGE", 4_000), say("EXTRA")]);
    try {
      await h.until(h.commandRuns);
      await sleep(1_000);
      h.log(">> message");
      expect(await h.session.joinTurn("t1-input", message("Message before Stop"))).toBe(true);
      await sleep(600);
      h.log(">> Stop");
      expect(await h.session.cancel("t1-input")).toBe(true);
      await h.until(() => h.session.state === "ready", 20_000);
      await sleep(6_000);
      h.log("TURNS", h.turns());
      expect(h.turns()).toEqual([{ origin: "input", said: "", end: E.TURN_INTERRUPTED }]);
      expect(h.failures).toEqual([]);
    } finally {
      await h.close();
    }
  }, 90_000);

  it("D: a message that misses Grok's turn is run by Grok next, in the same turn", async () => {
    const h = await run("missed", [say("FIRST"), say("ANSWER TO MESSAGE"), say("EXTRA")]);
    try {
      // Sent when Grok reports its turn's end, before the client's prompt is answered: the app's turn is still open.
      let joined: Promise<boolean> | null = null;
      const onExt = h.session.onExtNotification.bind(h.session);
      h.session.onExtNotification = (method, params) => {
        if ((params.update as { sessionUpdate?: string } | undefined)?.sessionUpdate === "turn_completed" && !joined) {
          h.log(">> message");
          joined = h.session.joinTurn("t1-input", message("Missed message"));
        }
        onExt(method, params);
      };
      await h.until(() => joined !== null);
      expect(await joined!).toBe(true);
      await h.until(() => h.session.state === "ready", 30_000);
      await sleep(2_000);
      h.log("TURNS", h.turns());
      expect(h.turns()).toEqual([{ origin: "input", said: "FIRST|ANSWER TO MESSAGE", end: E.TURN_COMPLETED }]);
      expect(h.events.filter((event) => event.eventType === E.SYSTEM_TASK_NOTIFICATION)).toEqual([]);
      expect(h.failures).toEqual([]);
    } finally {
      await h.close();
    }
  }, 90_000);

  it("C: a message sent while the last answer is written is answered in the same turn", async () => {
    const h = await run("late", [say("FIRST", 2_000), say("ANSWER TO MESSAGE"), say("EXTRA")]);
    try {
      await h.until(() => h.asked.length >= 1);
      await sleep(500);
      h.log(">> message");
      expect(await h.session.joinTurn("t1-input", message("Late message"))).toBe(true);
      await h.until(() => h.session.state === "ready", 30_000);
      await sleep(2_000);
      h.log("TURNS", h.turns());
      expect(h.turns()).toEqual([{ origin: "input", said: expect.stringMatching(/FIRST\|.*ANSWER TO MESSAGE/), end: E.TURN_COMPLETED }]);
      expect(h.asked.at(-1)).toContain("Late message");
      expect(h.failures).toEqual([]);
    } finally {
      await h.close();
    }
  }, 90_000);
});
