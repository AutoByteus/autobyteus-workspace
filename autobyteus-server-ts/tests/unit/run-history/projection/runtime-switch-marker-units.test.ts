import { describe, expect, it } from "vitest";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { readHistoryByTurns } from "../../../../src/run-history/projection/history-window.js";
import { historyFrames } from "../../../../src/services/agent-streaming/history-frames.js";
import { AgentStreamSequence } from "../../../../src/services/agent-streaming/agent-stream-sequence.js";
import { activeRunSnapshot } from "../../../../src/services/agent-streaming/agent-stream-snapshot.js";
import { getAgentRunEventMessageMapper } from "../../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { RUNTIME_HANDOVER_NOTICE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";

/**
 * autobyteus-688 F-API-2 (C-1, C-4, C-5): a runtime switch's marker belongs to no turn (its recorder writes the turn id
 * `runtime_switch`, which names none). Each marker is its own unit in its stored place, an active run's snapshot keeps
 * it as a stored row, and a page never anchors at it.
 */
const RUN = "run-1";
const SUBJECT = { agentRunId: RUN, root: null };
const GENERATION = { device: "1", inode: "2", manifestGeneration: "3" };
let seq = 0;
/** A stored turn: the person's input, then `rows - 1` rows of the agent's text. */
const turn = (turnId: string, rows: number) => [
  { traceType: "user", id: `${turnId}-u`, turnId, content: `input ${turnId}`, seq: seq += 1, ts: seq },
  ...Array.from({ length: rows - 1 }, (_, index) =>
    ({ traceType: "assistant", id: `${turnId}-a${index}`, turnId, content: `${turnId} row ${index}`, seq: seq += 1, ts: seq })),
];
/** A switch's marker as `RuntimeSwitchRecorder` writes it. */
const marker = (id: string) => ({ traceType: "system_task_notification", id, turnId: "runtime_switch", content: `Switched (${id}).`,
  senderId: RUNTIME_HANDOVER_NOTICE_SENDER_ID, correlationId: id, sourceEvent: "runtime_switch", seq: seq += 1, ts: seq });
type Frame = { type: string; payload: Record<string, unknown> };
const frames = (replay: Parameters<typeof historyFrames>[1]) => historyFrames(RUN, replay).map((frame) => frame.toJSON() as unknown as Frame);
/** The rows in order: a notice by its text, a turn by its id, once each. */
const rowsOf = (all: readonly Frame[]) => all.flatMap((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION" ? [String(frame.payload.content)]
  : frame.type === "TURN_STARTED" ? [String(frame.payload.turn_id)] : []);

describe("a runtime switch's marker is a row of no turn (autobyteus-688 F-API-2)", () => {
  const replay = buildHistoricalReplayEvents([...turn("ta", 60), marker("m1"), ...turn("tb", 60), marker("m2"), ...turn("tc", 60)] as never);

  it("two switches give two units, each in its stored place, with no synthetic turn", () => {
    const all = frames(replay);
    expect(rowsOf(all)).toEqual(["ta", "Switched (m1).", "tb", "Switched (m2).", "tc"]);
    const notices = all.filter((frame) => frame.type === "SYSTEM_TASK_NOTIFICATION");
    expect(notices.every((frame) => frame.payload.turn_id === undefined)).toBe(true);
    expect(all.some((frame) => frame.payload.turn_id === "runtime_switch")).toBe(false);
  });

  it("the window counts each marker as its own unit: the newest whole units holding 100 rows", () => {
    // tc (60), m2 (1), tb (60): 121 rows. m1 is older and stays out; with one shared marker unit it came in at m1's place.
    const window = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    expect(rowsOf(frames(window.replay))).toEqual(["tb", "Switched (m2).", "tc"]);
    expect(window.earlier).toEqual(expect.any(String));
  });

  it("an active run's snapshot after a switch holds the marker once, in its stored place", async () => {
    const mapper = getAgentRunEventMessageMapper();
    // The new runtime's sequence: the stored turns predate it; the marker's turn is none of them.
    const sequence = new AgentStreamSequence(RUN, { storedTurnIds: () => new Set(["ta", "tb", "tc"]),
      whenPersisted: async () => undefined, map: (runEvent) => mapper.map(runEvent) });
    sequence.recordPredating();
    const readWindow = async () => readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    const connection = await sequence.connect((base) => activeRunSnapshot(sequence, base, readWindow, null));
    const snapshotRows = rowsOf(connection.snapshot.frames as Frame[]);
    expect(snapshotRows).toEqual(["tb", "Switched (m2).", "tc"]);
  });
});
