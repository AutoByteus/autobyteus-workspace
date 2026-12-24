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
