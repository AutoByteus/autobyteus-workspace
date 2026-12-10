import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { readTurnFailedPayload } from "../../../../src/agent-execution/domain/turn-failure-payload.js";
import { turnFailuresFilePath, type TurnFailureRecord } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { historyRunEvents } from "../../../../src/run-history/projection/history-run-events.js";
import { LocalMemoryRunViewProjectionProvider } from "../../../../src/run-history/projection/providers/local-memory-run-view-projection-provider.js";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { mergeTurnFailuresIntoReplay } from "../../../../src/run-history/projection/transformers/turn-failures-into-replay.js";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

// autobyteus-83 REQ-002 / DS-004: a stored failure replays at the end of its turn.

const record = (turnId: string, occurredAt: string, extra: Partial<TurnFailureRecord> = {}): TurnFailureRecord => ({
  turnId, occurredAt, code: "RUNTIME_ERROR", message: "You've hit your usage limit.", errorKind: "usage_limit",
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", closed: false, continued: false, ...extra,
});
const types = (events: { eventType: AgentRunEventType }[]) => events.map((event) => event.eventType);
const T = AgentRunEventType;

describe("a stored turn failure replays at the end of its turn", () => {
  it("is placed after the turn's last row, so the turn replays: started, rows, failed, completed", () => {
    const replay = buildHistoricalReplayEvents([
      { traceType: "user", content: "Write it.", turnId: "turn-1", seq: 1, ts: 10 },
      { traceType: "user", content: "Next.", turnId: "turn-2", seq: 2, ts: 20 },
      { traceType: "assistant", content: "Done.", turnId: "turn-2", seq: 3, ts: 21 },
    ] as never);
    const merged = mergeTurnFailuresIntoReplay(replay, [record("turn-1", "1970-01-01T00:00:12.000Z")]);
    expect(merged.map((item) => item.kind)).toEqual(["message", "turn_failure", "message", "message"]);

    const events = historyRunEvents("run-1", merged);
    expect(types(events)).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_FAILED, T.TURN_COMPLETED, T.TURN_STARTED, T.USER_MESSAGE, T.SEGMENT_START,
      T.SEGMENT_CONTENT, T.SEGMENT_END, T.TURN_COMPLETED]);
    const failed = events.find((event) => event.eventType === T.TURN_FAILED)!;
    expect(readTurnFailedPayload(failed)).toEqual({ turn_id: "turn-1", code: "RUNTIME_ERROR", message: "You've hit your usage limit.",
      error_kind: "usage_limit", runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" });
    // Its time is the failure's own: the card is positioned by it.
    expect(failed.occurredAt).toBe(12_000);
  });

  it("a turn that stored no row becomes a group of its own, in time order", () => {
    const replay = buildHistoricalReplayEvents([
      { traceType: "user", content: "First.", turnId: "turn-1", seq: 1, ts: 10 },
      { traceType: "user", content: "Last.", turnId: "turn-3", seq: 2, ts: 30 },
    ] as never);
    const merged = mergeTurnFailuresIntoReplay(replay, [record("turn-2", "1970-01-01T00:00:20.000Z", { errorKind: null })]);
    expect(merged.map((item) => item.kind)).toEqual(["message", "turn_failure", "message"]);
    expect(types(historyRunEvents("run-1", merged))).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED,
      T.TURN_STARTED, T.TURN_FAILED, T.TURN_COMPLETED, T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED]);
    // A failure older than every row comes first; one newer than every row comes last.
    expect(mergeTurnFailuresIntoReplay(replay, [record("t-old", "1970-01-01T00:00:01.000Z")])[0]?.kind).toBe("turn_failure");
    expect(mergeTurnFailuresIntoReplay(replay, [record("t-new", "1970-01-01T00:01:00.000Z")]).at(-1)?.kind).toBe("turn_failure");
  });

  it("without failures the replay is unchanged", () => {
    const replay = buildHistoricalReplayEvents([{ traceType: "user", content: "x", turnId: "t1", seq: 1, ts: 1 }] as never);
    expect(mergeTurnFailuresIntoReplay(replay, [])).toEqual(replay);
  });

  describe("through the history provider over a real run directory", () => {
    const dirs: string[] = [];
    afterEach(async () => { await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

    const readRun = async (failuresFile: string | null) => {
      const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "turn-failure-replay-"));
      dirs.push(memoryDir);
      const runDir = path.join(memoryDir, "agents", "run-1");
      await fs.mkdir(runDir, { recursive: true });
      await fs.writeFile(path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME),
        `${JSON.stringify({ trace_type: "user", content: "Write it.", turn_id: "turn-1", seq: 1, ts: 10, source_event: "x" })}\n`);
      if (failuresFile !== null) await fs.writeFile(turnFailuresFilePath(runDir), failuresFile);
      const read = await new LocalMemoryRunViewProjectionProvider(memoryDir).readHistory({
        source: { runId: "run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, workspaceRootPath: "/tmp/w", memoryDir: null, platformRunId: null, metadata: {} as never },
        subject: { agentRunId: "run-1", root: null },
      } as never);
      return historyRunEvents("run-1", read.replay);
    };

    it("replays the stored failure at its turn", async () => {
      const events = await readRun(`${JSON.stringify({ record: "failure", turnId: "turn-1", occurredAt: "1970-01-01T00:00:11.000Z",
        code: "RUNTIME_ERROR", message: "limit", errorKind: "usage_limit", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" })}\n`);
      expect(types(events)).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_FAILED, T.TURN_COMPLETED]);
    });

    it("a run stored before the file existed replays as it did", async () => {
      expect(types(await readRun(null))).toEqual([T.TURN_STARTED, T.USER_MESSAGE, T.TURN_COMPLETED]);
    });
  });
});
