import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { turnFailedEvent } from "../../../../src/agent-execution/domain/turn-failure-payload.js";
import { TurnFailureRecorder } from "../../../../src/agent-execution/turn-failures/turn-failure-recorder.js";
import { readTurnFailures, turnFailuresFilePath } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { TurnFailureStore } from "../../../../src/agent-execution/turn-failures/turn-failure-store.js";

// autobyteus-83 DS-003: the failure is stored from the run's events, before the turn is confirmed.

const failurePayload = (turnId: string, errorKind: "usage_limit" | null = null) => ({
  turn_id: turnId, code: "RUNTIME_ERROR", message: "limit", error_kind: errorKind,
  runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5",
});

const fakeRun = (memoryDir: string | null) => {
  const listeners = new Set<(event: AgentRunEvent) => void>();
  const run = {
    runId: "run-1",
    config: { memoryDir },
    subscribeToEvents: (listener: (event: AgentRunEvent) => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
  return {
    run,
    listenerCount: () => listeners.size,
    emit: (event: AgentRunEvent) => listeners.forEach((listener) => listener(event)),
  };
};
const started = (turnId: string): AgentRunEvent => ({ eventType: AgentRunEventType.TURN_STARTED, runId: "run-1", payload: { turn_id: turnId, origin: "input" }, statusHint: null });
const failed = (turnId: string, errorKind: "usage_limit" | null = null, occurredAt = Date.parse("2026-12-09T13:05:25.120Z")): AgentRunEvent =>
  ({ ...turnFailedEvent("run-1", failurePayload(turnId, errorKind)), occurredAt });

describe("TurnFailureRecorder", () => {
  let dir = "";
  let store: TurnFailureStore;
  let recorder: TurnFailureRecorder;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "turn-failure-recorder-"));
    store = new TurnFailureStore();
    recorder = new TurnFailureRecorder(store);
  });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); });

  it("stores a failure with its event's time, and closes it when a turn with another id starts", async () => {
    const { run, emit } = fakeRun(dir);
    expect(recorder.attachToRun(run as never).openTurnId).toBeNull();
    emit(started("turn-1"));
    emit(failed("turn-1"));
    await recorder.whenPersisted("run-1");
    expect(readTurnFailures(dir)).toEqual([expect.objectContaining({ turnId: "turn-1", occurredAt: "2026-12-09T13:05:25.120Z", closed: false })]);

    emit(started("turn-2"));
    await recorder.whenPersisted("run-1");
    expect(readTurnFailures(dir)[0]).toMatchObject({ closed: true });
  });

  it("the turn's own start, or a start with no failure open, writes nothing", async () => {
    const { run, emit } = fakeRun(dir);
    recorder.attachToRun(run as never);
    emit(started("turn-1"));
    await recorder.whenPersisted("run-1");
    expect(fs.existsSync(turnFailuresFilePath(dir))).toBe(false);

    emit(failed("turn-1"));
    emit(started("turn-1"));
    await recorder.whenPersisted("run-1");
    expect(fs.readFileSync(turnFailuresFilePath(dir), "utf8").trim().split("\n")).toHaveLength(1);
  });

  it("a classification of the same turn replaces the failure and does not reopen one a newer turn closed", async () => {
    const { run, emit } = fakeRun(dir);
    recorder.attachToRun(run as never);
    emit(started("turn-1"));
    emit(failed("turn-1", null));
    emit(started("turn-2"));
    emit(failed("turn-1", "usage_limit"));
    emit(started("turn-3"));
    await recorder.whenPersisted("run-1");
    const lines = fs.readFileSync(turnFailuresFilePath(dir), "utf8").trim().split("\n").map((line) => JSON.parse(line).record);
    // The newer turn closed turn-1's failure once; the classification and the next start add no second close.
    expect(lines).toEqual(["failure", "closed", "failure"]);
    expect(readTurnFailures(dir)[0]).toMatchObject({ errorKind: "usage_limit", closed: true });
  });

  it("a run restored with its failure open gets it back at attach, and the next turn closes it", async () => {
    fs.writeFileSync(turnFailuresFilePath(dir), `${JSON.stringify({ record: "failure", turnId: "turn-9", occurredAt: "2026-12-09T13:05:25.120Z",
      code: "RUNTIME_ERROR", message: "limit", errorKind: null, runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" })}\n`);
    const { run, emit } = fakeRun(dir);
    expect(recorder.attachToRun(run as never).openTurnId).toBe("turn-9");

    emit(started("turn-10"));
    await recorder.whenPersisted("run-1");
    expect(readTurnFailures(dir)[0]).toMatchObject({ turnId: "turn-9", closed: true });
    expect((await store.claim("run-1", "turn-9")).kind).toBe("not_continuable");
  });

  it("a failure that was continued is not open at attach", () => {
    fs.writeFileSync(turnFailuresFilePath(dir), [
      { record: "failure", turnId: "turn-9", occurredAt: "2026-12-09T13:05:25.120Z", code: "C", message: "m", errorKind: null, runtimeKind: "r", llmModelIdentifier: "m" },
      { record: "continued", turnId: "turn-9" },
    ].map((line) => JSON.stringify(line)).join("\n") + "\n");
    expect(recorder.attachToRun(fakeRun(dir).run as never).openTurnId).toBeNull();
  });

  it("detaching stops the recording", async () => {
    const { run, emit, listenerCount } = fakeRun(dir);
    const attached = recorder.attachToRun(run as never);
    expect(listenerCount()).toBe(1);
    attached.detach();
    expect(listenerCount()).toBe(0);
    emit(failed("turn-1"));
    await recorder.whenPersisted("run-1");
    expect(fs.existsSync(turnFailuresFilePath(dir))).toBe(false);
  });

  it("a run without a memory directory is skipped with one warning, and nothing is open or unwritten", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { run, listenerCount } = fakeRun(null);
    const first = recorder.attachToRun(run as never);
    recorder.attachToRun(run as never);
    expect(first.openTurnId).toBeNull();
    expect(listenerCount()).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    await expect(recorder.whenPersisted("run-1")).resolves.toBeUndefined();
  });

  it("an invalid TURN_FAILED event is not stored", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { run, emit } = fakeRun(dir);
    recorder.attachToRun(run as never);
    emit({ eventType: AgentRunEventType.TURN_FAILED, runId: "run-1", payload: { turn_id: "turn-1" }, statusHint: null });
    await recorder.whenPersisted("run-1");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(fs.existsSync(turnFailuresFilePath(dir))).toBe(false);
  });
});
