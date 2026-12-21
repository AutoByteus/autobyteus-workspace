import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { readTurnFailedPayload } from "../../../../src/agent-execution/domain/turn-failure-payload.js";
import { normalizeRawTraceRecords } from "../../../../src/agent-memory/services/raw-trace-record-normalizer.js";
import { historyRunEvents } from "../../../../src/run-history/projection/history-run-events.js";
import { LocalMemoryRunViewProjectionProvider } from "../../../../src/run-history/projection/providers/local-memory-run-view-projection-provider.js";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

// autobyteus-83 REQ-002 / DS-004 / SR-010: a stored failure is a `turn_failure` record of the run's raw traces, folded by turn id,
// and replays at the end of its turn.

const T = AgentRunEventType;
const types = (events: { eventType: AgentRunEventType }[]) => events.map((event) => event.eventType);
const failureLine = (turnId: string, ts: number, extra: Record<string, unknown> = {}) => ({
  id: `f-${turnId}-${ts}`, ts, turn_id: turnId, seq: ts, trace_type: "turn_failure", content: "You've hit your usage limit.", source_event: "TURN_FAILED",
  error_code: "RUNTIME_ERROR", error_kind: "usage_limit", runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5", ...extra,
});
const userLine = (turnId: string, ts: number, content = "Write it.") => ({ id: `u-${turnId}-${ts}`, ts, turn_id: turnId, seq: ts, trace_type: "user", content, source_event: "USER_MESSAGE" });
const assistantLine = (turnId: string, ts: number) => ({ id: `a-${turnId}-${ts}`, ts, turn_id: turnId, seq: ts, trace_type: "assistant", content: "Done.", source_event: "TURN_COMPLETED" });
const replayOf = (...lines: Record<string, unknown>[]) => buildHistoricalReplayEvents(normalizeRawTraceRecords(lines, null));

describe("a stored turn failure replays at the end of its turn", () => {
  it("is placed after the turn's last row, so the turn replays: started, rows, failed, completed", () => {
    const replay = replayOf(userLine("turn-1", 10), failureLine("turn-1", 12), userLine("turn-2", 20, "Next."), assistantLine("turn-2", 21));
    expect(replay.map((item) => item.kind)).toEqual(["message", "turn_failure", "message", "message"]);

    const events = historyRunEvents("run-1", replay);
    expect(types(events)).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_FAILED, T.TURN_COMPLETED, T.TURN_STARTED, T.USER_MESSAGE, T.SEGMENT_START,
      T.SEGMENT_CONTENT, T.SEGMENT_END, T.TURN_COMPLETED]);
    const failed = events.find((event) => event.eventType === T.TURN_FAILED)!;
    expect(readTurnFailedPayload(failed)).toEqual({ turn_id: "turn-1", code: "RUNTIME_ERROR", message: "You've hit your usage limit.",
      error_kind: "usage_limit", runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" });
    // Its time is the record's own: the card is positioned by it.
    expect(failed.occurredAt).toBe(12_000);
  });

  it("folds a turn's records by turn id: the latest wins and there is one card, in the turn's own group, not where the late record stands", () => {
    // turn-1 failed (kind unknown), turn-2 succeeded, then turn-1's classification arrived (`usage_limit`) after turn-2's rows
    const replay = replayOf(
      userLine("turn-1", 10), failureLine("turn-1", 12, { error_kind: null, content: "first" }),
      userLine("turn-2", 20, "Next."), assistantLine("turn-2", 21),
      failureLine("turn-1", 30, { content: "classified" }),
    );
    expect(replay.filter((item) => item.kind === "turn_failure")).toHaveLength(1);
    const events = historyRunEvents("run-1", replay);
    expect(types(events).filter((type) => type === T.TURN_FAILED)).toHaveLength(1);
    const failedAt = events.findIndex((event) => event.eventType === T.TURN_FAILED);
    // the card stays between turn-1's rows and turn-2's start
    expect(types(events).slice(0, failedAt + 2)).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_FAILED, T.TURN_COMPLETED]);
    expect(readTurnFailedPayload(events[failedAt]!)).toMatchObject({ turn_id: "turn-1", message: "classified", error_kind: "usage_limit" });
  });

  it("a turn that stored no row becomes a group of its own, where its first failure record stands", () => {
    const replay = replayOf(userLine("turn-1", 10, "First."), failureLine("turn-2", 20, { error_kind: null }), userLine("turn-3", 30, "Last."));
    expect(replay.map((item) => item.kind)).toEqual(["message", "turn_failure", "message"]);
    expect(types(historyRunEvents("run-1", replay))).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED,
      T.TURN_STARTED, T.TURN_FAILED, T.TURN_COMPLETED, T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED]);
  });

  it("a record that does not carry what a card shows (no code, runtime or model) shows nothing", () => {
    const replay = replayOf(userLine("turn-1", 10), failureLine("turn-1", 12, { error_code: null }));
    expect(replay.map((item) => item.kind)).toEqual(["message"]);
  });

  it("without failures the replay is unchanged", () => {
    expect(replayOf(userLine("t1", 1, "x")).map((item) => item.kind)).toEqual(["message"]);
  });

  describe("through the history provider over a real run directory", () => {
    const dirs: string[] = [];
    afterEach(async () => { await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

    const readRun = async (build: (run: RunTraceFixture) => void) => {
      const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "turn-failure-replay-"));
      dirs.push(memoryDir);
      const runDir = path.join(memoryDir, "agents", "run-1");
      await fs.mkdir(runDir, { recursive: true });
      build(new RunTraceFixture("unused-", runDir));
      const read = await new LocalMemoryRunViewProjectionProvider(memoryDir).readHistory({
        source: { runId: "run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, workspaceRootPath: "/tmp/w", memoryDir: null, platformRunId: null, metadata: {} as never },
        subject: { agentRunId: "run-1", root: null },
      } as never);
      return historyRunEvents("run-1", read.replay);
    };

    it("replays the stored failure at its turn", async () => {
      const events = await readRun((run) => run.user("turn-1").failure("turn-1"));
      expect(types(events)).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_FAILED, T.TURN_COMPLETED]);
    });

    it("a run stored before the record existed replays as it did", async () => {
      expect(types(await readRun((run) => run.user("turn-1")))).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED]);
    });

    it("a failure archived by a runtime switch replays once, with the classification the next runtime's file holds", async () => {
      const events = await readRun((run) => run.user("turn-1").failure("turn-1", { errorKind: null, message: "first" })
        .runtimeSwitch("switch-a").systemInstruction().failure("turn-1", { message: "classified" }));
      const failed = events.filter((event) => event.eventType === T.TURN_FAILED);
      expect(failed).toHaveLength(1);
      expect(readTurnFailedPayload(failed[0]!)).toMatchObject({ turn_id: "turn-1", message: "classified", error_kind: "usage_limit" });
    });
  });
});

it("preserves both the original account label and the stable reset selector on replay", () => {
  const identity = { account_id: "c1729415-5537-4e9e-9882-673ad02dace9", account_label: "Work" };
  const events = historyRunEvents("run-1", replayOf(userLine("t", 10), failureLine("t", 12, identity)));
  const failure = readTurnFailedPayload(events.find(event => event.eventType === T.TURN_FAILED)!);
  expect(failure).toMatchObject(identity);
  expect(failure?.message).not.toContain(identity.account_id);
});
