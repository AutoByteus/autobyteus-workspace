/**
 * A message for a busy Grok agent (autobyteus-925), as cases of the real-versions suite: the real CLI of each line
 * behind the server, real commands, a local model. Grok 2 takes the message in the running turn and moves its running
 * commands to the background; Grok 1 cannot, and delivers after the turn (AC-001, 004, 007, 008, 009, 010, 012, 013).
 * A Grok update that breaks the extension methods the product uses fails here.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import WebSocket from "ws";
import { expect, it, vi } from "vitest";
import { AgentToolsMcpMethodDispatcher } from "../../../src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.js";
import type { ModelStep, startGrokLocalModel } from "../../support/grok-local-model.js";
import { agentStreamFramesOf, contentTextOf, waitConnected, type AgentStreamFrame } from "./agent-stream-frames.js";
import { expectClosed } from "./grok-provider-turns.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

type Model = Awaited<ReturnType<typeof startGrokLocalModel>>;
type ShellCall = { name: string; args: Record<string, unknown> };
type Fixture = {
  unified: boolean;
  /** A new run of a definition that may list agents, in this workspace. */
  start: (workspaceRootPath: string) => Promise<string>;
  model: () => Model;
  host: () => string;
  stop: (run: string) => Promise<void>;
  shell: (command: string, extra?: Record<string, unknown>) => ShellCall;
  root: () => string;
};

const NODE = process.execPath;
const JOB = `const fs = require("fs");
const [tag, count, everyMs] = process.argv.slice(2);
fs.writeFileSync(tag + ".started", process.pid + " " + Date.now());
let n = 0;
const timer = setInterval(() => {
  console.log(tag + " line " + ++n);
  if (n >= Number(count)) { clearInterval(timer); console.log(tag + " DONE"); fs.writeFileSync(tag + ".done", String(Date.now())); }
}, Number(everyMs));
`;
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const jobsOf = (tag: string) => execFileSync("ps", ["-ww", "-A", "-o", "pid=,stat=,command="], { encoding: "utf8" })
  .split("\n").flatMap((line) => {
    const match = line.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/);
    return match && !match[2]!.includes("Z") && match[3]!.startsWith(NODE) && match[3]!.includes(tag) ? [Number(match[1])] : [];
  });
const count = (request: unknown, marker: string) => JSON.stringify(request).split(marker).length - 1;

export function busyMessages(fixture: Fixture) {
  const { unified, shell } = fixture;

  /** One run with its open stream; `say` and `stop` use it as the app's composer does. */
  const session = async (act: (t: {
    workspace: string;
    frames: AgentStreamFrame[];
    ofType: (type: string) => AgentStreamFrame[];
    say: (content: string) => number;
    interrupt: () => void;
    until: <T>(label: string, probe: () => T | undefined | false, ms?: number) => Promise<T>;
    job: (tag: string, lines: number) => ShellCall;
    tag: (label: string) => string;
  }) => Promise<void>) => {
    const workspace = await fs.realpath(await fs.mkdtemp(path.join(fixture.root(), "busy-")));
    await fs.writeFile(path.join(workspace, "job.cjs"), JOB);
    const run = await fixture.start(workspace);
    const tags: string[] = [];
    const frames: AgentStreamFrame[] = [];
    const socket = new WebSocket("ws://" + fixture.host() + "/ws/agent/" + run);
    socket.on("message", (data) => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
    const ofType = (type: string) => frames.filter((frame) => frame.type === type);
    const until = async <T>(label: string, probe: () => T | undefined | false, ms = 30_000): Promise<T> => {
      const deadline = Date.now() + ms;
      while (Date.now() < deadline) {
        const value = probe();
        if (value !== undefined && value !== false) return value;
        await pause(25);
      }
      throw new Error(label + ": " + frames.slice(-20).map((frame) => frame.type).join(","));
    };
    try {
      await waitConnected(frames);
      await act({
        workspace, frames, ofType, until,
        say: (content) => {
          const at = Date.now();
          sendE2eSendMessageCommand(socket, { agent_run_id: run, content });
          return at;
        },
        interrupt: () => socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: randomUUID() } })),
        job: (tag, lines) => shell(`${NODE} job.cjs ${tag} ${lines} 200`, unified ? { block_until_ms: 600_000 } : {}),
        tag: (label) => {
          const value = `${label}-${randomUUID().slice(0, 8)}`;
          tags.push(value);
          return value;
        },
      });
      expectClosed(frames);
      expect(ofType("ERROR")).toEqual([]);
      expect(ofType("TURN_FAILED")).toEqual([]);
    } finally {
      socket.close();
      await fixture.stop(run);
      for (const tag of tags) for (const pid of jobsOf(tag)) { try { process.kill(pid, "SIGKILL"); } catch { /* gone */ } }
    }
  };
  const startMark = (workspace: string, tag: string) => () => existsSync(path.join(workspace, tag + ".started"));
  const report = (scenario: string, value: object) => console.info("GROK_BUSY", unified ? "2.x" : "1.x", scenario, JSON.stringify(value));
  /** Records when each scripted request arrives. */
  const timed = (arrivals: number[], answer: Parameters<Model["steps"]["push"]>[0]): ModelStep =>
    async (request) => {
      arrivals.push(Date.now());
      return typeof answer === "function" ? answer(request) : answer;
    };

  it(unified ? "reads two messages in its turn and moves both running commands to the background"
    : "holds a message until its running command ends and the turn is over", async () => {
    await session(async (t) => {
      const model = fixture.model();
      const arrivals: number[] = [];
      const first = t.tag("ONE");
      const second = t.tag("TWO");
      const lines = unified ? 100 : 30;
      model.steps.push(timed(arrivals, unified ? { calls: [t.job(first, lines), t.job(second, lines)] } : t.job(first, lines)),
        timed(arrivals, "ANSWER-ONE"), timed(arrivals, "ANSWER-TWO"), timed(arrivals, "ANSWER-THREE"));
      t.say("Run the job.");
      await t.until("job starts", startMark(t.workspace, first));
      if (unified) await t.until("second job starts", startMark(t.workspace, second));
      await pause(1_000);
      const sentAt = t.say("MSG-FIRST What is 17 + 25? Answer now.");
      await pause(500);
      t.say("MSG-SECOND your command stays valid.");
      const next = await t.until("next model request", () => model.requests[1], 40_000);
      const readAfterMs = arrivals[1]! - sentAt;
      if (unified) {
        expect(readAfterMs).toBeGreaterThanOrEqual(2_900);
        expect(readAfterMs).toBeLessThanOrEqual(6_000);
        expect([count(next, "MSG-FIRST"), count(next, "MSG-SECOND")]).toEqual([1, 1]);
        expect(JSON.stringify(next).indexOf("MSG-FIRST")).toBeLessThan(JSON.stringify(next).indexOf("MSG-SECOND"));
        expect([jobsOf(first).length, jobsOf(second).length], "both commands still run").toEqual([1, 1]);
        await t.until("the turn ends", () => t.ofType("TURN_COMPLETED").length >= 1);
        expect(t.ofType("TURN_STARTED")).toHaveLength(1);
        expect(contentTextOf(t.frames)).toContain("ANSWER-ONE");
        // They run to their end; Grok tells the agent in turns it starts itself.
        await t.until("both jobs end", () => existsSync(path.join(t.workspace, first + ".done")) && existsSync(path.join(t.workspace, second + ".done")), 40_000);
        await t.until("Grok reports the end", () => t.ofType("SYSTEM_TASK_NOTIFICATION").length >= 1 && t.ofType("TURN_COMPLETED").length >= 2, 40_000);
        await pause(3_000);
        report("moved", { readAfterMs, turns: t.ofType("TURN_STARTED").length,
          toolResults: t.ofType("TOOL_EXECUTION_SUCCEEDED").map((frame) => JSON.stringify(frame.payload.result).slice(0, 500)),
          notes: t.ofType("SYSTEM_TASK_NOTIFICATION").map((frame) => String(frame.payload.content).slice(0, 700)) });
      } else {
        expect(existsSync(path.join(t.workspace, first + ".done")), "read only after the command ended").toBe(true);
        expect([count(next, "MSG-FIRST"), count(next, "MSG-SECOND")], "not part of the command's turn").toEqual([0, 0]);
        await t.until("both messages run after it", () => t.ofType("TURN_COMPLETED").length >= 2, 40_000);
        await pause(1_500);
        const last = model.requests.at(-1)!;
        expect([count(last, "MSG-FIRST"), count(last, "MSG-SECOND")]).toEqual([1, 1]);
        expect(JSON.stringify(last).indexOf("MSG-FIRST")).toBeLessThan(JSON.stringify(last).indexOf("MSG-SECOND"));
        report("held", { readAfterMs, turns: t.ofType("TURN_STARTED").length, modelRequests: model.requests.length });
      }
    });
  }, 120_000);

  if (!unified) return;

  it("returns the command's normal result when it ends within 3 s of the message", async () => {
    await session(async (t) => {
      const model = fixture.model();
      const arrivals: number[] = [];
      const name = t.tag("SHORT");
      model.steps.push(timed(arrivals, t.job(name, 30)), timed(arrivals, "ANSWER-SHORT"));
      t.say("Run the short job.");
      await t.until("job starts", startMark(t.workspace, name));
      // The job prints for 6 s; the message arrives about 1.5 s before it ends.
      await pause(4_500);
      const sentAt = t.say("MSG-SHORT one more thing.");
      const next = await t.until("next model request", () => model.requests[1], 20_000);
      const readAfterMs = arrivals[1]! - sentAt;
      expect(readAfterMs, "read when the command ended").toBeLessThanOrEqual(3_000);
      expect(count(next, "MSG-SHORT")).toBe(1);
      await t.until("the turn ends", () => t.ofType("TURN_COMPLETED").length >= 1);
      await pause(3_000);
      const result = JSON.stringify(t.ofType("TOOL_EXECUTION_SUCCEEDED").map((frame) => frame.payload.result));
      expect(result).toContain(name + " DONE");
      expect(result).not.toContain("background");
      expect(t.ofType("BACKGROUND_TASK_UPDATED")).toEqual([]);
      expect(t.ofType("SYSTEM_TASK_NOTIFICATION")).toEqual([]);
      expect(t.ofType("TURN_STARTED")).toHaveLength(1);
      report("ends-first", { readAfterMs, result: result.slice(0, 200) });
    });
  }, 90_000);

  it("reads a message while Grok is still writing, in the same turn, which ends once", async () => {
    await session(async (t) => {
      const model = fixture.model();
      let release!: () => void;
      const held = new Promise<void>((resolve) => { release = resolve; });
      model.steps.push(async () => { await held; return "FIRST-ANSWER"; }, "SECOND-ANSWER");
      t.say("Write something.");
      await t.until("the model is writing", () => model.requests.length === 1);
      await pause(500);
      t.say("MSG-WRITING add one more thing.");
      await pause(3_500);
      release();
      const next = await t.until("the request with the message", () => model.requests.find((request) => count(request, "MSG-WRITING") > 0));
      await t.until("the turn ends", () => t.ofType("TURN_COMPLETED").length >= 1);
      await pause(3_000);
      expect(count(next, "MSG-WRITING")).toBe(1);
      expect(t.ofType("TURN_STARTED")).toHaveLength(1);
      expect(t.ofType("TURN_COMPLETED")).toHaveLength(1);
      expect(contentTextOf(t.frames)).toMatch(/FIRST-ANSWER.*SECOND-ANSWER/s);
      report("while-writing", { modelRequests: model.requests.length });
    });
  }, 90_000);

  it("keeps Stop's meaning while a message waits and after the command was moved", async () => {
    await session(async (t) => {
      const model = fixture.model();
      const waiting = t.tag("STOPA");
      model.steps.push(t.job(waiting, 600));
      t.say("Run the first job.");
      await t.until("job starts", startMark(t.workspace, waiting));
      await pause(1_000);
      t.say("MSG-STOPPED What is 17 + 25?");
      await pause(1_000);
      t.interrupt();
      await t.until("the turn is interrupted", () => t.ofType("TURN_INTERRUPTED").length === 1);
      await t.until("Stop ends the command it waited for", () => jobsOf(waiting).length === 0, 10_000);
      await pause(6_000);
      expect(model.requests.filter((request) => count(request, "MSG-STOPPED") > 0), "not run afterwards").toEqual([]);
      expect(t.ofType("TURN_STARTED")).toHaveLength(1);

      const moved = t.tag("STOPB");
      model.requests.length = 0;
      model.steps.length = 0;
      model.steps.push(t.job(moved, 600), async () => { await pause(8_000); return "NEVER-SHOWN"; });
      t.say("Run the second job.");
      await t.until("job starts", startMark(t.workspace, moved));
      await pause(1_000);
      const sentAt = t.say("MSG-MOVED one more thing.");
      await t.until("the message is read", () => model.requests.length === 2 && count(model.requests[1], "MSG-MOVED") === 1);
      const readAfterMs = Date.now() - sentAt;
      expect(readAfterMs).toBeLessThanOrEqual(6_100);
      await pause(500);
      t.interrupt();
      await t.until("the turn is interrupted", () => t.ofType("TURN_INTERRUPTED").length === 2);
      await pause(3_000);
      expect(jobsOf(moved), "the moved command runs on").toHaveLength(1);
      report("stop", { readAfterMs, aliveAfterStop: jobsOf(moved) });
    });
  }, 90_000);

  it("moves nothing during a long MCP tool call: the message is read when the tool ends", async () => {
    const prototype = AgentToolsMcpMethodDispatcher.prototype;
    const dispatch = prototype.dispatch;
    let callStartedAt = 0;
    const slow = vi.spyOn(prototype, "dispatch").mockImplementation(async function (this: AgentToolsMcpMethodDispatcher, input) {
      if ((input.payload as { method?: string }).method === "tools/call") {
        callStartedAt = Date.now();
        await pause(8_000);
      }
      return dispatch.call(this, input);
    });
    try {
      await session(async (t) => {
        const model = fixture.model();
        const arrivals: number[] = [];
        model.steps.push(timed(arrivals, { name: "CallMcpTool",
          args: { server: "autobyteus_agent_tools", toolName: "list_available_agents", arguments: {} } }), timed(arrivals, "LISTED"));
        t.say("List the available agents.");
        await t.until("the slow tool call", () => callStartedAt);
        await pause(1_000);
        t.say("MSG-MCP one more thing.");
        const next = await t.until("the request with the message", () => model.requests.find((request) => count(request, "MSG-MCP") > 0), 40_000);
        const toolMs = arrivals[model.requests.indexOf(next)]! - callStartedAt;
        expect(toolMs, "read only when the tool ended").toBeGreaterThanOrEqual(7_500);
        expect(count(next, "MSG-MCP")).toBe(1);
        await t.until("the turn ends", () => t.ofType("TURN_COMPLETED").length >= 1);
        await pause(2_000);
        expect(t.ofType("TURN_STARTED")).toHaveLength(1);
        expect(t.ofType("TOOL_EXECUTION_SUCCEEDED")).toHaveLength(1);
        report("mcp", { toolMs, result: JSON.stringify(t.ofType("TOOL_EXECUTION_SUCCEEDED")[0]!.payload.result).slice(0, 300) });
      });
    } finally {
      slow.mockRestore();
    }
  }, 90_000);
}
