import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunEventType as E } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import {
  createSessionHarness, eventTypes, fixtureSessionId, makeTestTempDir, readFixture, readGrok2Handshake, removeTestTempDirs,
  waitFor, writeCustomFixture, type FixtureRow, type SessionHarness,
} from "./acp-fake-agent-harness.js";

/**
 * A message sent into the running turn of a Grok 2 agent (autobyteus-925): the turn stays open until Grok settles the
 * message. `_test/step` requests are barriers that let a test act between two frames.
 */
const sid = fixtureSessionId("handshake");
const out = (method: string, id?: number): FixtureRow => ({ dir: "out", msg: { jsonrpc: "2.0", method, id } });
const result = (id: number, value: Record<string, unknown> = {}): FixtureRow => ({ dir: "in", msg: { jsonrpc: "2.0", id, result: value } });
const refused = (id: number): FixtureRow =>
  ({ dir: "in", msg: { jsonrpc: "2.0", id, error: { code: -32602, message: "No running turn to interject into." } } });
const barrier = (id: number): FixtureRow[] => [out("_test/step", id), result(id)];
const advance = (h: SessionHarness) => h.connection.extension("_test/step", {});
const request = (id: number) => out("session/prompt", id);
const answer = (id: number) => result(id, { stopReason: "end_turn" });
const frame = (method: string, params: Record<string, unknown>): FixtureRow =>
  ({ dir: "in", msg: { jsonrpc: "2.0", method, params: { sessionId: sid, ...params } } });
const update = (value: Record<string, unknown>) => frame("session/update", { update: value });
const settled = (scriptId: number, state: string) =>
  frame("_x.ai/session/steer_settled", { interjectionId: `$${scriptId}.interjectionId`, state });
const shellCall = update({
  sessionUpdate: "tool_call", toolCallId: "call-shell", title: "run_terminal_command", status: "pending",
  rawInput: { command: "sleep 120" }, _meta: { "x.ai/tool": { name: "run_terminal_command" } },
});
const shellCallDone = update({ sessionUpdate: "tool_call_update", toolCallId: "call-shell", status: "completed" });
const interject = [out("_x.ai/interject", 2), result(2, { result: { status: "queued" } })];

const hello = [{ type: "text" as const, text: "hello" }];
const message = [{ type: "text" as const, text: "What is 17 + 25?" }];

const harnesses: SessionHarness[] = [];
const start = async (rows: FixtureRow[], handshake = readGrok2Handshake()) => {
  const recordFile = path.join(makeTestTempDir("acp-join-"), "client.jsonl");
  const fixture = writeCustomFixture([...handshake, ...rows, request(999), answer(999)]);
  const h = createSessionHarness({ fixture, recordFile });
  harnesses.push(h);
  h.session.agentInitialized(await h.connection.initialize());
  await h.session.openNew({ cwd: os.tmpdir(), mcpServers: [] });
  h.events.push(...h.session.startTurn("input", hello));
  const sent = (method: string): Record<string, any>[] => fs.readFileSync(recordFile, "utf8").split("\n").filter(Boolean)
    .map((line) => JSON.parse(line)).filter((row) => row.method === method).map((row) => row.params);
  return { h, sent };
};
const terminals = (h: SessionHarness) => eventTypes(h.events).filter((type) => type === E.TURN_COMPLETED || type === E.TURN_INTERRUPTED);
const ended = async (h: SessionHarness) => {
  await waitFor(() => h.session.state === "ready");
  expect(terminals(h)).toEqual([E.TURN_COMPLETED]);
  expect(h.failures).toEqual([]);
};

afterEach(async () => {
  for (const h of harnesses.splice(0)) {
    h.session.close();
    await h.connection.close();
  }
  vi.restoreAllMocks();
});
afterAll(removeTestTempDirs);

describe("a message into a running Grok 2 turn (autobyteus-925)", () => {
  it("interjects it into the input turn, which ends once, with the prompt's answer", async () => {
    const { h, sent } = await start([request(1), ...barrier(3), ...interject, settled(2, "delivered"), answer(1)]);
    expect(h.session.acceptsJoin).toBe(true);
    const joined = h.session.joinTurn("input", message);
    await advance(h);
    expect(await joined).toBe(true);
    await ended(h);
    expect(sent("_x.ai/interject")).toEqual([{ sessionId: sid, interjectionId: expect.any(String), text: "What is 17 + 25?" }]);
    expect(sent("session/prompt")).toHaveLength(1);
  });

  it("keeps the turn open after the prompt's answer until the message is settled", async () => {
    const { h } = await start([request(1), ...interject, answer(1), ...barrier(3), settled(2, "delivered")]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await advance(h);
    expect(h.session.state).toBe("prompting");
    expect(terminals(h)).toEqual([]);
    await ended(h);
  });

  it("reports a refused message as not sent and still ends the turn that was waiting for it", async () => {
    const { h } = await start([request(1), out("_x.ai/interject", 2), answer(1), refused(2)]);
    expect(await h.session.joinTurn("input", message)).toBe(false);
    await ended(h);
  });

  it("passes on any other failure of the request, and the turn ends normally", async () => {
    const { h } = await start([request(1), ...barrier(3), answer(1)]);
    vi.spyOn(h.connection, "extension").mockRejectedValueOnce(new Error("ACP_REQUEST_TIMEOUT"));
    await expect(h.session.joinTurn("input", message)).rejects.toThrow("ACP_REQUEST_TIMEOUT");
    await advance(h);
    await ended(h);
  });

  it("moves the running shell command when the message is still unsettled after 3 seconds", async () => {
    const { h, sent } = await start([
      request(1), shellCall, ...interject,
      out("_x.ai/terminal/background", 4), result(4), settled(2, "delivered"), shellCallDone, answer(1),
    ]);
    await waitFor(() => h.events.some((event) => event.eventType === E.SEGMENT_START && event.payload.id === "call-shell"));
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await waitFor(() => h.session.state === "ready", 8_000);
    await ended(h);
    expect(sent("_x.ai/terminal/background")).toEqual([{ sessionId: sid, toolCallId: "call-shell", terminalId: "call-shell" }]);
  }, 15_000);

  it("does not interject /compact, which keeps waiting for a turn of its own", async () => {
    const { h, sent } = await start([request(1), ...barrier(3), answer(1)]);
    expect(await h.session.joinTurn("input", [{ type: "text", text: "/compact" }])).toBe(false);
    await advance(h);
    await ended(h);
    expect(sent("_x.ai/interject")).toEqual([]);
  });

  it("takes no message into an input turn of Grok 1, as before", async () => {
    const { h, sent } = await start([request(1), ...barrier(3), answer(1)], readFixture("handshake"));
    expect(h.session.acceptsJoin).toBe(false);
    expect(await h.session.joinTurn("input", message)).toBe(false);
    await advance(h);
    await ended(h);
    expect(sent("_x.ai/interject")).toEqual([]);
  });
});

/**
 * Messages that missed the running turn, and Grok's own wakes beside them. Reduced Grok 2.0.25 sequences in the order of
 * the ticket's recordings (autobyteus-925 `grok-names-*.log`), with synthetic ids and texts.
 */
const uuid = (n: number) => "3734785a-d01e-4f53-8ad5-" + String(n).padStart(12, "0");
/** Every prompt Grok starts itself is announced under this name, a resent message and a wake alike. */
const remote = (n: number) => "remote-turn-" + uuid(n);
const goal = (n: number) => "notifications-goal-" + uuid(n);
const command = (n: number) => "task-completed-call_fake#" + uuid(n);
const running = (runningPromptId: string, runningText?: string) =>
  frame("_x.ai/queue/changed", { entries: [], runningPromptId, runningText, runningKind: "prompt" });
const chunk = (promptId: string, sessionUpdate: string, text: string) =>
  frame("session/update", { _meta: { promptId }, update: { sessionUpdate, content: { type: "text", text } } });
const says = (promptId: string, text: string) => chunk(promptId, "agent_message_chunk", text);
const note = (promptId: string, text: string) => chunk(promptId, "user_message_chunk", text);
const end = (prompt_id: string, stop_reason = "end_turn", more: Record<string, unknown> = {}) =>
  frame("_x.ai/session_notification", { update: { sessionUpdate: "turn_completed", prompt_id, stop_reason, ...more } });
const goalNote = '<system_notification source="goal"><objective>finish the job</objective></system_notification>';
const goalText = "Continuing the goal: finish the job";
const commandNote = "<system-reminder>\nBackground task done\n</system-reminder>";
/** The input prompt says `STARTED`; a message is sent while it still runs. */
const inputPrompt = [request(1), running(uuid(1)), says(uuid(1), "STARTED")];
const inputEnds = [end(uuid(1)), answer(1)];
/** Grok runs the message, or its wake, as prompt `n` under the unnamed id. */
const resent = (n: number, text: string) => [running(remote(n)), says(remote(n), text), end(remote(n))];
const wake = (n: number, name: string, why: string, text: string) => [running(remote(n)), note(name, why), says(name, text), end(name)];

const turnsOf = (h: SessionHarness) => h.events.filter((event) => event.eventType === E.TURN_STARTED).map((started) => {
  const events = h.events.filter((event) => event.payload.turn_id === started.payload.turn_id);
  return {
    said: events.filter((event) => event.eventType === E.SEGMENT_CONTENT).map((event) => event.payload.delta),
    notes: events.filter((event) => event.eventType === E.SYSTEM_TASK_NOTIFICATION).map((event) => event.payload.content),
    end: events.at(-1)?.eventType,
  };
});
const turn = (said: string[], notes: string[] = [], end: E = E.TURN_COMPLETED) => ({ said, notes, end });
/** Every scripted frame has arrived once a following prompt, which the script answers last, has ended. */
const settledTurns = async (h: SessionHarness, expected: ReturnType<typeof turn>[]) => {
  await waitFor(() => h.session.state === "ready" && turnsOf(h).length >= expected.length);
  h.events.push(...h.session.startTurn("following", hello));
  await waitFor(() => h.session.state === "ready");
  expect(turnsOf(h)).toEqual([...expected, turn([])]);
  expect(h.failures).toEqual([]);
};

describe("the model calls of a Grok 2 turn that took a message into its answer (autobyteus-925)", () => {
  const usage = { inputTokens: 3_000, outputTokens: 40, totalTokens: 3_040, cachedReadTokens: 0, modelCalls: 1 };
  /** The message is sent while the answer is written, and taken: Grok calls its model once more than it names. */
  const takenInAnswer = [...inputPrompt, ...interject, says(uuid(1), " ANSWER"), settled(2, "delivered")];
  const reportedCalls = (h: SessionHarness) => h.events.filter((event) => event.eventType === E.TOKEN_USAGE_UPDATED)
    .map((event) => event.payload.model_calls_in_total);
  const turnEnd = (stopReason: string) => end(uuid(1), stopReason, { usage });

  it("adds the call that answers the message", async () => {
    const { h } = await start([...takenInAnswer, says(uuid(1), "ANSWER TO MESSAGE"), turnEnd("end_turn"), answer(1)]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await ended(h);
    expect(reportedCalls(h)).toEqual([2]);
  });

  it("adds none for that call when Stop cuts it off", async () => {
    const { h } = await start([
      ...takenInAnswer, says(uuid(1), "ANSWER TO "), ...barrier(3),
      out("session/cancel"), turnEnd("cancelled"), result(1, { stopReason: "cancelled" }),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await advance(h);
    expect(await h.session.cancel("input")).toBe(true);
    await waitFor(() => h.session.state === "ready");
    expect(terminals(h)).toEqual([E.TURN_INTERRUPTED]);
    expect(reportedCalls(h)).toEqual([1]);
  });

  it("adds the finished answer when Stop cuts the call off after a tool call, as Grok names the tool round only", async () => {
    const { h } = await start([
      request(1), running(uuid(1)), shellCall, shellCallDone, says(uuid(1), "STARTED"), ...interject,
      settled(2, "delivered"), says(uuid(1), "ANSWER TO "), ...barrier(3),
      out("session/cancel"), turnEnd("cancelled"), result(1, { stopReason: "cancelled" }),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await advance(h);
    expect(await h.session.cancel("input")).toBe(true);
    await waitFor(() => h.session.state === "ready");
    expect(reportedCalls(h)).toEqual([2]);
  });

  it("adds none for that call when it fails", async () => {
    const { h } = await start([
      ...takenInAnswer, turnEnd("error"),
      { dir: "in", msg: { jsonrpc: "2.0", id: 1, error: { code: -32603, message: "Internal error" } } },
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await waitFor(() => h.session.state === "ready");
    expect(h.events.filter((event) => event.eventType === E.ERROR)).toHaveLength(1);
    expect(reportedCalls(h)).toEqual([1]);
  });
});

describe("a message Grok runs next (autobyteus-925, recorded frames)", () => {
  it("runs it in the same turn, which ends once with its answer and no note", async () => {
    const { h } = await start([
      ...inputPrompt, ...interject, ...inputEnds, settled(2, "queued_for_next_turn"), ...resent(3, "ANSWER"),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await settledTurns(h, [turn(["STARTED", "ANSWER"])]);
  });

  it("fails the turn once when the resent message fails", async () => {
    const { h } = await start([
      ...inputPrompt, ...interject, ...inputEnds, settled(2, "queued_for_next_turn"),
      running(remote(3)), end(remote(3), "error", { agent_result: "API error (status 400 Bad Request)" }),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await settledTurns(h, [turn(["STARTED"], [], E.ERROR)]);
    expect(h.events.filter((event) => event.eventType === E.ERROR)).toMatchObject([{ payload: { code: "ACP_PROMPT_FAILED" } }]);
  });

  it("keeps a goal's wake that runs first in the turn, with its note, and waits on for the message", async () => {
    const { h } = await start([
      ...inputPrompt, ...interject, ...inputEnds, settled(2, "queued_for_next_turn"),
      ...wake(3, goal(3), goalNote, "A"), ...resent(4, "B"),
      ...wake(5, goal(5), goalNote, "C"),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    await settledTurns(h, [turn(["STARTED", "A", "B"], [goalText]), turn(["C"], [goalText])]);
  });

  it("runs two missed messages in the turn, then gives a finished command's wake its own turn", async () => {
    const { h } = await start([
      ...inputPrompt, ...interject, out("_x.ai/interject", 3), result(3, { result: { status: "queued" } }), ...inputEnds,
      settled(2, "queued_for_next_turn"), settled(3, "queued_for_next_turn"),
      running(remote(4)), running(remote(4)), says(remote(4), "ANSWER 1"), end(remote(4)),
      // Grok can give the message's own text as the announcement's running text: it is no note.
      running(remote(5), "Missed 2"), running(remote(5)), says(remote(5), "ANSWER 2"), end(remote(5)),
      ...wake(6, command(6), commandNote, "NEXT"),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    expect(await h.session.joinTurn("input", [{ type: "text", text: "Missed 2" }])).toBe(true);
    await settledTurns(h, [turn(["STARTED", "ANSWER 1", "ANSWER 2"]), turn(["NEXT"], ["Background task done"])]);
  });

  it("keeps one turn when the message arrives during an empty wake, until the message has run (AR-008)", async () => {
    const { h } = await start([
      request(1), says(uuid(1), "STARTED"), ...inputEnds, ...barrier(3),
      running(remote(5)), ...interject, end(remote(5)), settled(2, "queued_for_next_turn"), ...resent(7, "D"),
      ...wake(8, goal(8), goalNote, "E"),
    ]);
    await waitFor(() => h.session.state === "ready");
    await advance(h);
    await waitFor(() => h.session.state === "prompting" && h.session.activeTurnId !== "input");
    expect(await h.session.joinTurn(h.session.activeTurnId!, message)).toBe(true);
    await settledTurns(h, [turn(["STARTED"]), turn(["D"]), turn(["E"], [goalText])]);
  });

  it("stops the waiting message's prompt with the turn; a command's wake afterwards opens its own turn", async () => {
    const cancel = out("session/cancel");
    const { h } = await start([
      ...inputPrompt, ...interject, cancel, settled(2, "queued_for_next_turn"), end(uuid(1), "cancelled"),
      running(remote(3)), result(1, { stopReason: "cancelled" }), cancel, end(remote(3), "cancelled"),
      ...wake(4, command(4), commandNote, "B"),
    ]);
    expect(await h.session.joinTurn("input", message)).toBe(true);
    expect(await h.session.cancel("input")).toBe(true);
    await settledTurns(h, [turn(["STARTED"], [], E.TURN_INTERRUPTED), turn(["B"], ["Background task done"])]);
  });
});
