import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { expect, it, vi } from "vitest";
import { AcpAgentProcess } from "../../../src/runtime-management/acp/acp-agent-process.js";
import type { startGrokLocalModel } from "../../support/grok-local-model.js";
import { agentStreamFramesOf, contentTextOf, waitConnected, type AgentStreamFrame } from "./agent-stream-frames.js";
import type { TokenUsageUpdatedPayload } from "../../../src/agent-execution/domain/agent-run-token-usage.js";
import { watchRecordedUsage } from "./recorded-usage.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

type Model = Awaited<ReturnType<typeof startGrokLocalModel>>;
type Fixture = {
  unified: boolean;
  start: () => Promise<string>;
  model: () => Model;
  host: () => string;
  tokens: (run: string, calls: number, unified: boolean, namedCalls?: number) => Promise<void>;
  stop: (run: string) => Promise<void>;
};

const ended = (frame: AgentStreamFrame) => ["TURN_INTERRUPTED", "TURN_COMPLETED", "TURN_FAILED"].includes(frame.type);
export function expectClosed(frames: AgentStreamFrame[]) {
  const starts = frames.filter(f => f.type === "TURN_STARTED").map(f => f.payload.turn_id);
  expect(new Set(starts).size).toBe(starts.length);
  expect(frames.filter(ended).map(f => f.payload.turn_id), "Every turn closes once and in order").toEqual(starts);
}

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function stream(socket: WebSocket, run: string) {
  const frames: AgentStreamFrame[] = [];
  socket.on("message", data => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  const ofType = (type: string) => frames.filter(f => f.type === type);
  const say = (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: run, content });
  const until = async (label: string, ready: () => boolean) => {
    const deadline = Date.now() + 20000;
    while (!ready()) {
      if (Date.now() > deadline) throw new Error(label + ": " + frames.slice(-24).map(f => f.type).join(","));
      await pause(25);
    }
  };
  const turn = (index: number) => {
    const id = ofType("TURN_STARTED")[index]?.payload.turn_id;
    expect(id).toBeTruthy();
    return frames.filter(f => f.payload.turn_id === id);
  };
  const note = (index: number, pattern: RegExp) => {
    const rows = turn(index);
    const notes = rows.filter(f => f.type === "SYSTEM_TASK_NOTIFICATION");
    expect(notes).toHaveLength(1);
    expect(notes[0]!.payload.content).toMatch(pattern);
    const content = rows.findIndex(f => f.type === "SEGMENT_CONTENT");
    if (content >= 0) expect(rows.indexOf(notes[0]!)).toBeLessThan(content);
  };
  const join = async (index: number, count: number) => {
    for (let i = 1; i <= count; i++) {
      say("FOLLOW-" + i);
      await until("message joins", () => turn(index).filter(f => f.type === "USER_MESSAGE").length === i);
    }
  };
  const finish = async (count: number, stop = false) => {
    if (stop) socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: randomUUID() } }));
    await until("terminal " + count, () => frames.filter(ended).length >= count);
    expect(frames.filter(ended).at(-1)?.type).toBe(stop ? "TURN_INTERRUPTED" : "TURN_COMPLETED");
  };
  return { frames, ofType, say, until, turn, note, join, finish };
}

type Client = ReturnType<typeof stream>;
// Expected model calls for each prompt within each Studio turn. A cancelled request with no response contributes none.
type Calls = number[][];
function usage(t: Client, recorded: TokenUsageUpdatedPayload[], unified: boolean, calls: Calls) {
  expectClosed(t.frames);
  expect(t.ofType("TURN_STARTED")).toHaveLength(calls.length);
  for (const [index, prompts] of calls.entries()) {
    const turnId = t.ofType("TURN_STARTED")[index]!.payload.turn_id;
    const reports = recorded.filter(r => r.turn_id === turnId);
    const expected = prompts.flatMap(n => unified ? [120 * n] : Array(n).fill(120));
    expect(reports.map(r => r.reported_total_tokens), "usage of turn " + index).toEqual(expected);
  }
  expect(t.ofType("ERROR")).toEqual([]);
  expect(t.ofType("TURN_FAILED")).toEqual([]);
  expect(t.ofType("AGENT_COMMAND_ACK").filter(f => f.payload.accepted === false)).toEqual([]);
}

export function providerTurns(fixture: Fixture) {
  const { unified } = fixture;
  const scenario = async (act: (t: Client, m: Model, tookMessage: () => void) => Promise<Calls>) => {
    const recordedUsage = watchRecordedUsage();
    const spawn = vi.spyOn(AcpAgentProcess, "spawn");
    const { run, owned } = await fixture.start().then(run => ({ run, owned: spawn.mock.results.at(-1)!.value as AcpAgentProcess }))
      .finally(() => spawn.mockRestore());
    const socket = new WebSocket("ws://" + fixture.host() + "/ws/agent/" + run);
    const t = stream(socket, run);
    try {
      await waitConnected(t.frames);
      const model = fixture.model();
      // Grok 2 counts the tokens of every call of a prompt that took a message while it ran, but names one call fewer.
      let shortNamed = 0;
      const calls = await act(t, model, () => { if (unified) shortNamed += 1; });
      model.steps.push("RESUMED");
      t.say("Later message");
      calls.push([1]);
      await t.finish(calls.length);
      expect(contentTextOf(t.turn(calls.length - 1))).toContain("RESUMED");
      const total = calls.flat().reduce((a, b) => a + b, 0);
      await fixture.tokens(run, total, unified, total - shortNamed);
      usage(t, recordedUsage.of(run), unified, calls);
    } finally {
      recordedUsage.stop();
      // A broken end signal can wedge termination too. Never leak a CLI on a failed assertion.
      let forced = false;
      const emergency = setTimeout(() => { forced = true; void owned.stop(); }, 6000);
      try { await fixture.stop(run); } finally { clearTimeout(emergency); socket.close(); }
      expect(forced, "termination needed an emergency stop").toBe(false);
    }
    expectClosed(t.frames);
  };

  const background = (command: string) => ({
    name: unified ? "Shell" : "run_terminal_command", args: { command, description: "local test", block_until_ms: 0 },
  });
  const completed = /Background task .*completed/;
  it.each([false, true])("fails a command wake with the HTTP 400 reason and recovers; joined=%s", async joined => {
    const run = await fixture.start();
    const socket = new WebSocket("ws://" + fixture.host() + "/ws/agent/" + run);
    const t = stream(socket, run);
    const model = fixture.model();
    let fail!: () => void;
    const wake = new Promise<void>(resolve => { fail = resolve; });
    try {
      await waitConnected(t.frames);
      model.steps.push(background("sleep 2; echo finished"), "STARTED", async () => {
        await wake;
        return { badRequest: "stand-in refuses" };
      });
      t.say("Start job");
      await t.until("command wake", () => model.requests.length === 3 && t.ofType("TURN_STARTED").length === 2);
      if (joined) {
        await t.join(1, 1);
        model.steps.push("JOINED ANSWER");
      }
      fail();
      await t.until("failed turn", () => t.frames.filter(ended).length === 2);
      t.note(1, completed);
      const rows = t.turn(1);
      expect(rows.filter(ended).map(row => row.type)).toEqual(["TURN_FAILED"]);
      expect(JSON.stringify(rows.filter(f => f.type === "ERROR" || f.type === "TURN_FAILED"))).toContain("stand-in refuses");
      if (joined) {
        expect(JSON.stringify(model.requests[3])).toContain("FOLLOW-1");
        expect(contentTextOf(rows.slice(0, rows.findIndex(ended)))).toContain("JOINED ANSWER");
      }
      model.steps.push("RESUMED");
      t.say("Later message");
      await t.finish(3);
      expect(contentTextOf(t.turn(2))).toContain("RESUMED");
      expectClosed(t.frames);
    } finally { fail(); socket.close(); await fixture.stop(run); }
  }, 60000);

  // `gap`: the message is sent while the user's turn still runs, as its command ends. Grok 1 holds it and runs it in the
  // command's own turn. Grok 2 takes it into the running turn (autobyteus-925), and the command's note follows in a turn
  // of its own. Without `gap` the message joins the command's turn, on both.
  for (const gap of [false, true]) for (const stop of [false, true]) {
    const taken = gap && unified;
    it((stop ? "stops" : "answers") + " a message " + (taken ? "taken into the running turn as its command ends"
      : gap ? "waiting at command hand-over" : "joining a command wake"), () =>
      scenario(async (t, m, tookMessage) => {
        let resume!: (answer: string) => void;
        const hold = new Promise<string>(resolve => { resume = resolve; });
        const started = gap ? async () => { await pause(3800); return "STARTED"; } : "STARTED";
        try {
          // The third model request is the one held: the command's own turn, or, when the running turn took the
          // message, the step of that turn that carries it.
          m.steps.push(background("sleep 2; echo finished"), started, () => hold);
          t.say("Start job");
          if (gap) {
            await t.until("user turn running", () => m.requests.length === 2);
            t.say("FOLLOW-1");
            await t.until("accepted during input", () => t.ofType("AGENT_COMMAND_ACK")
              .filter(f => f.payload.command_type === "SEND_MESSAGE" && f.payload.accepted).length === 2);
            expect(t.frames.filter(ended)).toHaveLength(0);
          }
          if (taken) {
            await t.until("the running turn takes it", () => m.requests.length === 3
              && t.turn(0).filter(f => f.type === "USER_MESSAGE").length === 2);
            expect(JSON.stringify(m.requests[2])).toContain("FOLLOW-1");
            tookMessage();
            if (!stop) { m.steps.push("AFTER"); resume("ANSWER"); }
            await t.finish(stop ? 1 : 2, stop);
            expect(t.turn(0).filter(f => f.type === "SYSTEM_TASK_NOTIFICATION")).toEqual([]);
            if (stop) return [[2]];
            t.note(1, completed);
            expect(contentTextOf(t.turn(0))).toMatch(/STARTED.*ANSWER/s);
            expect(contentTextOf(t.turn(1))).toContain("AFTER");
            return [[3], [1]];
          }
          await t.until("command wake", () => m.requests.length === 3 && t.ofType("TURN_STARTED").length === 2);
          if (!gap) await t.join(1, 1);
          await t.until("forward from input", () => t.turn(1).some(f => f.type === "USER_MESSAGE"));
          if (!stop) { m.steps.push("ANSWER"); resume("NOTED"); }
          await t.finish(2, stop);
          t.note(1, completed);
          if (!stop) {
            if (!gap) tookMessage();
            expect(JSON.stringify(m.requests[3])).toContain("FOLLOW-1");
            expect(contentTextOf(t.turn(1))).toMatch(/NOTED.*ANSWER/s);
          }
          // Grok 2 answers the joined message inside the command's prompt (one usage report), Grok 1 as a prompt of its own.
          return [[2], stop ? [] : unified ? [2] : [1, 1]];
        } finally { resume("UNUSED"); }
      }), 60000);
  }

  if (!unified) return;
  for (const stop of [false, true]) {
    it(stop ? "stops a goal with two joined messages" : "answers two joined messages before continuing a goal", () =>
      scenario(async (t, m, tookMessage) => {
        let resume!: (answer: string) => void;
        const hold = new Promise<string>(resolve => { resume = resolve; });
        const complete = { name: "UpdateGoal", args: { status: "complete" } };
        try {
          m.steps.push({ name: "CreateGoal", args: { objective: "finish the job" } }, "STARTED", "WORK", () => hold);
          t.say("Start goal");
          await t.until("second goal prompt", () => m.requests.length === 4 && t.ofType("TURN_STARTED").length === 3);
          await t.join(2, 2);
          // One answer for both messages; the goal's next step closes it.
          if (!stop) { m.steps.push("FIRST", complete, "DONE"); resume("WORKING"); }
          await t.finish(stop ? 3 : 4, stop);
          for (const index of stop ? [1, 2] : [1, 2, 3]) t.note(index, /Continuing the goal: finish the job/);
          if (stop) {
            // The first new input resumes the still-active goal. Close it in that input.
            m.steps.push(complete, "ENDED");
            t.say("Close goal");
            await t.finish(4);
            return [[2], [1], [], [2]];
          }
          // Both messages reach the model in one request, in order, each once; then the goal continues.
          tookMessage();
          const taken = JSON.stringify(m.requests[4]);
          expect(["FOLLOW-1", "FOLLOW-2"].map(marker => taken.split(marker).length - 1)).toEqual([1, 1]);
          expect(taken.indexOf("FOLLOW-1")).toBeLessThan(taken.indexOf("FOLLOW-2"));
          expect(contentTextOf(t.turn(2))).toMatch(/WORKING.*FIRST/s);
          expect(contentTextOf(t.turn(3))).toContain("DONE");
          return [[2], [1], [2], [2]];
        } finally { resume("UNUSED"); }
      }), 60000);
  }

  it("shows watched output and command completion as separate notes", () => scenario(async (t, m) => {
    m.steps.push({ name: "Shell", args: { command: "sleep 2; echo WAKE; sleep 3", description: "loop", block_until_ms: 0,
      notify_on_output: { pattern: "^WAKE", reason: "loop tick", debounce_ms: 5000 } } }, "STARTED", "TICK", "ENDED");
    t.say("Watch");
    await t.finish(3);
    t.note(1, /^Background task: loop tick$/);
    expect(contentTextOf(t.turn(1))).toContain("TICK");
    t.note(2, completed);
    return [[2], [1], [1]];
  }), 60000);
}
