import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TurnFailedPayload } from "../../../../src/agent-execution/domain/turn-failure-payload.js";
import { readTurnFailures, turnFailuresFilePath } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { TurnFailureStore } from "../../../../src/agent-execution/turn-failures/turn-failure-store.js";

// autobyteus-83 DEC-016 / QR-002: one writer, and at most one continue per failure.

const payload = (turnId: string, extra: Partial<TurnFailedPayload> = {}): TurnFailedPayload => ({
  turn_id: turnId, code: "RUNTIME_ERROR", message: "limit", error_kind: "usage_limit",
  runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5", ...extra,
});

describe("TurnFailureStore", () => {
  let dir = "";
  let store: TurnFailureStore;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "turn-failure-store-"));
    store = new TurnFailureStore();
    store.bind("run-1", dir);
  });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); });

  it("appends the lines in the order they were asked, with the event's time", async () => {
    const at = Date.parse("2026-12-09T13:05:25.120Z");
    void store.appendFailure("run-1", payload("turn-1"), at);
    void store.appendFailure("run-1", payload("turn-1", { error_kind: null }), at + 1);
    void store.appendClosed("run-1", "turn-1");
    await store.whenWritten("run-1");
    const lines = fs.readFileSync(turnFailuresFilePath(dir), "utf8").trim().split("\n").map((line) => JSON.parse(line));
    expect(lines.map((line) => line.record)).toEqual(["failure", "failure", "closed"]);
    expect(lines[0]).toEqual({ record: "failure", turnId: "turn-1", occurredAt: "2026-12-09T13:05:25.120Z", code: "RUNTIME_ERROR",
      message: "limit", errorKind: "usage_limit", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" });
    expect(readTurnFailures(dir)).toHaveLength(1);
  });

  it("creates the run's directory when the file is its first write", async () => {
    const nested = path.join(dir, "agents", "run-2");
    store.bind("run-2", nested);
    await store.appendFailure("run-2", payload("turn-1"), Date.now());
    expect(readTurnFailures(nested)).toHaveLength(1);
  });

  it("a claim waits for the lines asked before it: a just-emitted failure is claimable", async () => {
    void store.appendFailure("run-1", payload("turn-1"), Date.now());
    expect(await store.claim("run-1", "turn-1")).toEqual({ kind: "claimed", turnId: "turn-1" });
  });

  it("one claim per failure: a second claim, from another client or Model Routing, is already continued", async () => {
    await store.appendFailure("run-1", payload("turn-1"), Date.now());
    const [first, second, third] = await Promise.all([store.claim("run-1", "turn-1"), store.claim("run-1", "turn-1"), store.claimOpen("run-1")]);
    expect([first.kind, second.kind, third.kind].sort()).toEqual(["already_continued", "already_continued", "claimed"]);
  });

  it("an accepted continue is recorded: the failure stays continued after a newer turn closed it", async () => {
    await store.appendFailure("run-1", payload("turn-1"), Date.now());
    expect((await store.claim("run-1", "turn-1")).kind).toBe("claimed");
    await store.markContinued("run-1", "turn-1");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("already_continued");
    expect((await store.claimOpen("run-1")).kind).toBe("not_continuable");
    await store.appendClosed("run-1", "turn-1");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("already_continued");
    expect(readTurnFailures(dir)[0]).toMatchObject({ continued: true, closed: true });
  });

  it("a released claim can be taken again", async () => {
    await store.appendFailure("run-1", payload("turn-1"), Date.now());
    expect((await store.claim("run-1", "turn-1")).kind).toBe("claimed");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("already_continued");
    store.release("run-1", "turn-1");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("claimed");
    // Releasing another turn's claim changes nothing.
    store.release("run-1", "turn-0");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("already_continued");
  });

  it("a failure a newer turn closed, an unknown turn and an unbound run cannot be continued", async () => {
    await store.appendFailure("run-1", payload("turn-1"), Date.now());
    await store.appendClosed("run-1", "turn-1");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("not_continuable");
    expect((await store.claim("run-1", "turn-9")).kind).toBe("not_continuable");
    expect((await store.claimOpen("run-1")).kind).toBe("not_continuable");
    expect((await store.claim("run-unbound", "turn-1")).kind).toBe("not_continuable");
    expect((await store.claimOpen("run-unbound")).kind).toBe("not_continuable");
  });

  it("claims the open failure by its run, naming the turn it found", async () => {
    await store.appendFailure("run-1", payload("turn-1"), Date.now());
    await store.appendClosed("run-1", "turn-1");
    await store.appendFailure("run-1", payload("turn-2"), Date.now());
    expect(await store.claimOpen("run-1")).toEqual({ kind: "claimed", turnId: "turn-2" });
    // The claim survives the run's own switch: a click meanwhile is already continued.
    expect((await store.claim("run-1", "turn-2")).kind).toBe("already_continued");
  });

  it("a write that fails is logged and does not stop the lines after it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const blocked = path.join(dir, "file-not-dir");
    fs.writeFileSync(blocked, "");
    store.bind("run-3", path.join(blocked, "inside"));
    await store.appendFailure("run-3", payload("turn-1"), Date.now());
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain("run-3");
    store.bind("run-3", dir);
    await store.appendFailure("run-3", payload("turn-2"), Date.now());
    expect(readTurnFailures(dir).map((record) => record.turnId)).toEqual(["turn-2"]);
  });

  it("an unbound run's line is not stored and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await store.appendFailure("run-unbound", payload("turn-1"), Date.now());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("run-unbound"));
  });
});
