import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  openTurnFailureOf,
  readTurnFailures,
  turnFailedOf,
  turnFailuresFilePath,
} from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";

// autobyteus-83: one fold of the run's turn_failures.jsonl for every reader.

const failure = (turnId: string, extra: Record<string, unknown> = {}) => ({
  record: "failure", turnId, occurredAt: "2026-12-09T13:05:25.120Z", code: "RUNTIME_ERROR",
  message: "You've hit your usage limit. Try again later.", errorKind: "usage_limit",
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", ...extra,
});

describe("turn failure records", () => {
  let dir = "";
  const write = (...lines: unknown[]) => fs.writeFileSync(turnFailuresFilePath(dir),
    lines.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n") + "\n");

  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "turn-failures-")); });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); });

  it("a run without the file has no failures: it opens as before", () => {
    expect(readTurnFailures(dir)).toEqual([]);
    expect(openTurnFailureOf(dir)).toBeNull();
    expect(turnFailedOf("offline", dir)).toBe(false);
    expect(readTurnFailures(path.join(dir, "no-such-run"))).toEqual([]);
  });

  it("a failure is open until a newer turn starts or its continue was accepted", () => {
    write(failure("turn-1"));
    expect(openTurnFailureOf(dir)).toMatchObject({ turnId: "turn-1", closed: false, continued: false, errorKind: "usage_limit" });

    write(failure("turn-1"), { record: "closed", turnId: "turn-1" });
    expect(openTurnFailureOf(dir)).toBeNull();
    expect(readTurnFailures(dir)[0]).toMatchObject({ closed: true, continued: false });

    write(failure("turn-1"), { record: "continued", turnId: "turn-1" });
    expect(openTurnFailureOf(dir)).toBeNull();
    expect(readTurnFailures(dir)[0]).toMatchObject({ closed: false, continued: true });

    write(failure("turn-1"), { record: "continued", turnId: "turn-1" }, { record: "closed", turnId: "turn-1" });
    expect(readTurnFailures(dir)[0]).toMatchObject({ closed: true, continued: true });
  });

  it("a later failure line of the same turn replaces its fields and keeps what happened to it", () => {
    write(failure("turn-1", { errorKind: null }), { record: "closed", turnId: "turn-1" }, failure("turn-1", { errorKind: "usage_limit", message: "classified" }));
    const [record] = readTurnFailures(dir);
    expect(readTurnFailures(dir)).toHaveLength(1);
    expect(record).toMatchObject({ errorKind: "usage_limit", message: "classified", closed: true });
    // The classification does not reopen a failure a newer turn closed.
    expect(openTurnFailureOf(dir)).toBeNull();
  });

  it("the open failure is the run's latest one; older ones are closed", () => {
    write(failure("turn-1"), { record: "closed", turnId: "turn-1" }, failure("turn-2", { errorKind: null, code: "CLAUDE_TURN_FAILED" }));
    expect(readTurnFailures(dir).map((record) => record.turnId)).toEqual(["turn-1", "turn-2"]);
    expect(openTurnFailureOf(dir)).toMatchObject({ turnId: "turn-2", errorKind: null, code: "CLAUDE_TURN_FAILED" });
  });

  it("skips an unreadable line with a warning and reads the rest", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    write(failure("turn-1"), "{not json", { record: "failure", turnId: "turn-x" }, { record: "closed" }, { record: "other", turnId: "turn-1" },
      failure("turn-2", { errorKind: "other" }), failure("turn-3"));
    expect(readTurnFailures(dir).map((record) => record.turnId)).toEqual(["turn-1", "turn-3"]);
    expect(warn).toHaveBeenCalledTimes(5);
    expect(String(warn.mock.calls[0]?.[0])).toContain(turnFailuresFilePath(dir));
  });

  it("ignores a mark of a turn with no failure", () => {
    write({ record: "closed", turnId: "turn-9" }, failure("turn-1"));
    expect(readTurnFailures(dir).map((record) => record.turnId)).toEqual(["turn-1"]);
  });

  it("last_turn_failed: a live agent answers with its status, an agent that is not live with its file", () => {
    write(failure("turn-1"));
    expect(turnFailedOf("error", dir)).toBe(true);
    expect(turnFailedOf("idle", dir)).toBe(false);
    expect(turnFailedOf("running", dir)).toBe(false);
    expect(turnFailedOf("offline", dir)).toBe(true);
    expect(turnFailedOf("offline", null)).toBe(false);
    expect(turnFailedOf("offline", "  ")).toBe(false);
    write(failure("turn-1"), { record: "closed", turnId: "turn-1" });
    expect(turnFailedOf("offline", dir)).toBe(false);
    // A live agent never reads its file: its status is the lifecycle's answer.
    expect(turnFailedOf("error", dir)).toBe(true);
  });
});
