import os from "node:os";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunEventType as E } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import {
  createSessionHarness, eventTypes, fixtureSessionId, readFixture, removeTestTempDirs, waitFor, writeCustomFixture,
  type FixtureRow, type SessionHarness,
} from "./acp-fake-agent-harness.js";

// Reduced Grok 2.0.25 sequences from autobyteus-882/self-started-turns-2x.txt. Synthetic text,
// IDs and totals. Script barriers, not sleeps, position each join, refusal and Stop.
const sid = fixtureSessionId("handshake");
const uuid = (n: number) => "3734785a-d01e-4f53-8ad5-" + String(n).padStart(12, "0");
const remote = (n: number) => "remote-turn-" + uuid(n);
const goal = (n: number) => "notifications-goal-" + uuid(n);
const command = (n: number) => "task-completed-call_fake#" + uuid(n);
const out = (method: string, id?: number): FixtureRow => ({ dir: "out", msg: { jsonrpc: "2.0", method, id } });
const result = (id: number, value: Record<string, unknown>): FixtureRow => ({ dir: "in", msg: { jsonrpc: "2.0", id, result: value } });
const barrier = (id: number) => [out("_test/step", id), result(id, {})];
const advance = (h: SessionHarness) => h.connection.extension("_test/step", {});
const request = (id: number) => out("session/prompt", id);
const answer = (id: number, stopReason = "end_turn") => result(id, { stopReason });
const cancel = out("session/cancel");
const frame = (method: string, params: Record<string, unknown>): FixtureRow => ({
  dir: "in", msg: { jsonrpc: "2.0", method, params: { sessionId: sid, ...params } },
});
const running = (runningPromptId: string, runningText?: string) =>
  frame("_x.ai/queue/changed", { entries: [], runningPromptId, runningText, runningKind: "prompt" });
const note = (promptId: string, text: string) => frame("session/update", {
  _meta: { promptId }, update: { sessionUpdate: "user_message_chunk", content: { type: "text", text } },
});
const startGoal = (n: number) => [
  running(remote(n)), note(goal(n), '<system_notification source="goal"><objective>finish the job</objective></system_notification>'),
];
const end = (prompt_id: string, stop_reason = "end_turn", counted = true) => frame("_x.ai/session_notification", {
  update: { sessionUpdate: "turn_completed", prompt_id, stop_reason,
    usage: counted ? { inputTokens: 100, outputTokens: 20, totalTokens: 120, cachedReadTokens: 40 } : undefined },
});
const prompt = [{ type: "text", text: "hello" }] as const;
const startInput = (h: SessionHarness, id = "input") => h.events.push(...h.session.startTurn(id, [...prompt]));
const events = (h: SessionHarness, kind: E) => h.events.filter((e) => e.eventType === kind).map((e) => e.payload);
const waitForNote = (h: SessionHarness) => waitFor(() => events(h, E.SYSTEM_TASK_NOTIFICATION).length > 0);
const goalText = "Continuing the goal: finish the job";

const harnesses: SessionHarness[] = [];
const start = async (rows: FixtureRow[]) => {
  const fixture = writeCustomFixture([...readFixture("handshake"), ...rows, request(999), answer(999)]);
  const h = createSessionHarness({ fixture });
  harnesses.push(h);
  await h.connection.initialize();
  await h.session.openNew({ cwd: os.tmpdir(), mcpServers: [] });
  return h;
};
afterEach(async () => {
  for (const h of harnesses.splice(0)) {
    h.session.close();
    await h.connection.close();
  }
  vi.restoreAllMocks();
});
afterAll(removeTestTempDirs);

type Turn = { prompts: number[]; notes: string[]; terminal?: E };
const verify = async (h: SessionHarness, turns: Turn[]) => {
  await waitFor(() => h.session.state === "ready" && events(h, E.TURN_STARTED).length >= turns.length);
  const started = events(h, E.TURN_STARTED);
  expect(started).toHaveLength(turns.length);
  expect(new Set(started.map((s) => s.turn_id)).size).toBe(turns.length);
  turns.forEach(({ prompts, notes, terminal = E.TURN_COMPLETED }, index) => {
    const turnId = started[index]!.turn_id;
    const ofTurn = h.events.filter((e) => e.payload.turn_id === turnId);
    expect(ofTurn[0]?.eventType).toBe(E.TURN_STARTED);
    expect(ofTurn.at(-1)?.eventType).toBe(terminal);
    expect(ofTurn).toHaveLength(2 + prompts.length + notes.length);
    const actualNotes = ofTurn.filter((e) => e.eventType === E.SYSTEM_TASK_NOTIFICATION);
    expect(actualNotes.map((e) => e.payload.content)).toEqual(notes);
    const totals = ofTurn.filter((e) => e.eventType === E.TOKEN_USAGE_UPDATED);
    expect(totals.map((e) => [e.payload.idempotency_key, e.payload.reported_total_tokens]))
      .toEqual(prompts.map((n) => ["grok_build:" + sid + ":" + turnId + ":turn:" + uuid(n), 120]));
  });
  expect(h.failures).toEqual([]);
  startInput(h, "following");
  await waitFor(() => h.session.state === "ready");
  expect(h.events.at(-1)).toMatchObject({ eventType: E.TURN_COMPLETED, payload: { turn_id: "following" } });
};

describe("Grok self-started turns over ACP (AC-022, AC-024)", () => {
  it("shows a command and watched output after the input; neither a client echo nor an empty wake adds a note", async () => {
    const watched = "task-completed-task#" + uuid(3);
    const h = await start([
      request(1), running(uuid(1)), note(uuid(1), "hello"), end(uuid(1)), answer(1),
      running(remote(2)), note(command(2), "<system-reminder>command finished</system-reminder>"), end(command(2)),
      running(remote(3)), note(watched, "<system_notification><task>\ntitle: tick\ndetail: hidden\n</task></system_notification><user_query>hidden</user_query>"),
      end(watched), running(remote(4)), end(remote(4), "end_turn", false),
    ]);
    startInput(h);
    await verify(h, [
      { prompts: [1], notes: [] }, { prompts: [2], notes: ["command finished"] },
      { prompts: [3], notes: ["Background task: tick"] }, { prompts: [], notes: [] },
    ]);
  });

  it("keeps three goal turns distinct, answers a join before continuing and ignores a different end and duplicate signals", async () => {
    const h = await start([
      ...barrier(20), ...startGoal(1), ...startGoal(1), end(goal(8), "end_turn", false), end(goal(1)),
      ...startGoal(2), ...barrier(21), request(3), end(goal(2)), running(uuid(3)), end(uuid(3)),
      ...startGoal(4), answer(3), end(goal(4)),
    ]);
    await advance(h);
    await advance(h);
    expect(await h.session.joinTurn(h.session.activeTurnId!, [...prompt])).toBe(true);
    await verify(h, [
      { prompts: [1], notes: [goalText] }, { prompts: [2, 3], notes: [goalText] }, { prompts: [4], notes: [goalText] },
    ]);
  });

  it("keeps the already-announced goal and its note when another message joins before the first answer", async () => {
    const h = await start([
      ...barrier(20), ...startGoal(1), request(2), end(goal(1)), running(uuid(2)), end(uuid(2)),
      ...startGoal(3), ...barrier(21), request(4), answer(2), end(goal(3)), running(uuid(4)), end(uuid(4)), answer(4),
    ]);
    await advance(h);
    await waitForNote(h);
    const turn = h.session.activeTurnId!;
    expect(await h.session.joinTurn(turn, [...prompt])).toBe(true);
    await advance(h);
    expect(events(h, E.SYSTEM_TASK_NOTIFICATION)).toHaveLength(1);
    expect(await h.session.joinTurn(turn, [...prompt])).toBe(true);
    await verify(h, [{ prompts: [1, 2, 3, 4], notes: [goalText, goalText] }]);
  });

  it.each([false, true])("waits for the message sent into the gap after an input turn; Stop: %s", async (stop) => {
    const reason = stop ? "cancelled" : "end_turn";
    const h = await start([
      request(2), running(remote(1)), note(command(1), "done"), ...(stop ? [cancel] : []), end(command(1), reason),
      running(uuid(2)), running(uuid(2)), ...(stop ? [cancel] : []), end(uuid(2), reason), answer(2, reason),
    ]);
    const spy = vi.spyOn(h.connection, "cancel");
    startInput(h);
    if (stop) {
      await waitForNote(h);
      expect(await h.session.cancel("input")).toBe(true);
    }
    await verify(h, [{ prompts: [1, 2], notes: ["done"], terminal: stop ? E.TURN_INTERRUPTED : E.TURN_COMPLETED }]);
    expect(spy).toHaveBeenCalledTimes(stop ? 2 : 0);
  });

  it.each([0, 1, 2])("stops a goal and every joined prompt, with %i messages", async (count) => {
    const ids = [2, 3].slice(0, count);
    const h = await start([
      ...barrier(20), ...startGoal(1), ...ids.map(request), cancel, end(goal(1), "cancelled"),
      ...ids.flatMap((id) => [running(uuid(id)), cancel, end(uuid(id), "cancelled"), answer(id, "cancelled")]),
    ]);
    const spy = vi.spyOn(h.connection, "cancel");
    await advance(h);
    await waitForNote(h);
    const turn = h.session.activeTurnId!;
    for (const _ of ids) expect(await h.session.joinTurn(turn, [...prompt])).toBe(true);
    expect(await h.session.cancel(turn)).toBe(true);
    expect(await h.session.joinTurn(turn, [...prompt])).toBe(false);
    await verify(h, [{ prompts: [1, ...ids], notes: [goalText], terminal: E.TURN_INTERRUPTED }]);
    expect(spy).toHaveBeenCalledTimes(1 + count);
  });

  it.each(["input", "provider"])("fails a %s turn only when Grok's prompt ends after a refusal", async (origin) => {
    const input = origin === "input";
    const h = await start([
      ...(input ? [request(2)] : barrier(20)), ...startGoal(1), ...(!input ? [request(2)] : []),
      { dir: "in", msg: { jsonrpc: "2.0", id: 2, error: { code: -32603, message: "refused" } } },
      ...barrier(21), ...barrier(22), end(goal(1)),
    ]);
    if (input) startInput(h);
    else {
      await advance(h);
      await waitForNote(h);
      expect(await h.session.joinTurn(h.session.activeTurnId!, [...prompt])).toBe(true);
    }
    await advance(h);
    expect(h.session.state).toBe("prompting");
    expect(events(h, E.ERROR)).toEqual([]);
    await advance(h);
    await verify(h, [{ prompts: [1], notes: [goalText], terminal: E.ERROR }]);
    expect(events(h, E.ERROR)).toMatchObject([{ code: "ACP_PROMPT_FAILED" }]);
  });

  it("hands over a 1.x wake in one batch without cancelling it", async () => {
    const wake = "task-completed-" + uuid(2);
    const h = await start([
      request(1), running(uuid(1)), ...barrier(20), cancel, end(uuid(1), "cancelled", false),
      running(wake, "finished"), answer(1, "cancelled"), end(wake, "end_turn", false),
    ]);
    const spy = vi.spyOn(h.connection, "cancel");
    startInput(h);
    await advance(h);
    expect(await h.session.cancel("input")).toBe(true);
    await verify(h, [{ prompts: [], notes: [], terminal: E.TURN_INTERRUPTED }, { prompts: [], notes: ["finished"] }]);
    expect(h.batches.map(eventTypes)).toContainEqual([E.TURN_INTERRUPTED, E.TURN_STARTED, E.SYSTEM_TASK_NOTIFICATION]);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

const compact = (phase: string) => frame("_x.ai/session_notification", {
  update: { sessionUpdate: "auto_compact_" + phase },
});

describe("Grok prompt failure and compaction trigger (autobyteus-884)", () => {
  const failed = (prompt_id: string) => frame("_x.ai/session_notification", {
    update: { sessionUpdate: "turn_completed", prompt_id, stop_reason: "error", agent_result: "fallback",
      error: { code: -32603, message: "Internal error", data: { message: "stand-in refuses" } } },
  });

  it.each([false, true])("fails an own turn with Grok's reason after any joined reply; joined=%s", async (joined) => {
    const h = await start([
      ...barrier(40), ...startGoal(1), ...(joined ? [request(2)] : []), failed(goal(1)),
      ...(joined ? [running(uuid(2)), end(uuid(2)), ...barrier(41), ...barrier(42), answer(2)] : []),
    ]);
    await advance(h);
    if (joined) {
      await waitForNote(h);
      expect(await h.session.joinTurn(h.session.activeTurnId!, [...prompt])).toBe(true);
      await advance(h);
      expect(h.session.state).toBe("prompting");
      expect(events(h, E.ERROR)).toHaveLength(0);
      await advance(h);
    }
    await verify(h, [{ prompts: joined ? [2] : [], notes: [goalText], terminal: E.ERROR }]);
    expect(events(h, E.ERROR)).toMatchObject([{ code: "ACP_PROMPT_FAILED", message: "Internal error: stand-in refuses" }]);
  });

  it("uses the request's own rejection for a client prompt, ignoring unrelated end signals", async () => {
    const h = await start([request(1), running(uuid(1)), failed(goal(9)), failed(uuid(1)),
      { dir: "in", msg: { jsonrpc: "2.0", id: 1, error: { code: -32603, message: "request rejected" } } }]);
    startInput(h);
    await verify(h, [{ prompts: [], notes: [], terminal: E.ERROR }]);
    expect(events(h, E.ERROR)).toMatchObject([{ message: "request rejected" }]);
  });

  it.each([
    ["/compact", "completed", "manual"], ["/compact keep the file names", "completed", "manual"],
    ["/compact", "failed", "manual"], ["/compact", "cancelled", "manual"],
    ["/compact", "abandoned", "manual"], ["/compactly", "completed", "auto"], ["hello", "completed", "auto"],
  ])("labels %s through %s as %s", async (text, phase, trigger) => {
    const h = await start([request(1), running(uuid(1)), compact("started"),
      ...(phase === "abandoned" ? [] : [compact(phase)]), end(uuid(1)), answer(1)]);
    h.session.startTurn("t", [{ type: "text", text }]);
    await waitFor(() => h.session.state === "ready");
    expect(events(h, E.COMPACTION_STATUS).map((p) => p.trigger)).toEqual([trigger, trigger]);
  });

  it("distinguishes an agent's compaction from two joined messages, even without start frames", async () => {
    const h = await start([...barrier(40), ...startGoal(1), request(2), request(3),
      compact("started"), compact("completed"), end(goal(1)),
      running(uuid(2)), compact("completed"), end(uuid(2)), answer(2),
      running(uuid(3)), compact("completed"), end(uuid(3)), answer(3)]);
    await advance(h);
    await waitForNote(h);
    const turn = h.session.activeTurnId!;
    for (const text of ["/compact", "go"]) expect(await h.session.joinTurn(turn, [{ type: "text", text }])).toBe(true);
    await waitFor(() => h.session.state === "ready");
    expect(events(h, E.COMPACTION_STATUS).map((p) => p.trigger)).toEqual(["auto", "auto", "manual", "auto"]);
  });
});
