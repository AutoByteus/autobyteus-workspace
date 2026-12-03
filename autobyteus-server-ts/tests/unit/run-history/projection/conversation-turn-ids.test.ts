import { describe, expect, it } from "vitest";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyEntries } from "../../../helpers/history-entries.js";
import { isEventMonitorReplayEvent } from "../../../../src/run-history/projection/historical-replay-event-types.js";
import { turnIdOfReplayTurnGroup, buildReplayTurnGroupId } from "../../../../src/run-history/projection/historical-replay-event-identity.js";

/**
 * autobyteus-461 SR-087, autobyteus-688 C-3: every row of a stored turn carries its raw trace turn, its input's row too
 * (the input's row is in its turn), by which an agent stream snapshot keeps or leaves the turn out.
 */
describe("history rows' turn IDs", () => {
  it("gives the input's row, reasoning and the agent's text their raw trace turn", () => {
    const events = buildHistoricalReplayEvents([
      { traceType: "user", content: "Write it.", turnId: "turn-1", seq: 1, ts: 1 },
      { traceType: "reasoning", content: "Thinking", turnId: "turn-1", seq: 2, ts: 2 },
      { traceType: "assistant", content: "Done.", turnId: "turn-1", seq: 3, ts: 3 },
    ] as never).filter(isEventMonitorReplayEvent);
    const conversation = historyEntries("run-1", events);
    expect(conversation.map((entry) => [entry.kind, entry.role, entry.turnId])).toEqual([
      ["message", "user", "turn-1"],
      ["reasoning", null, "turn-1"],
      ["message", "assistant", "turn-1"],
    ]);
  });

  it("reads the turn back from its replay group, and none from an ungrouped event", () => {
    expect(turnIdOfReplayTurnGroup(buildReplayTurnGroupId("turn:with:colons", "e1"))).toBe("turn:with:colons");
    expect(turnIdOfReplayTurnGroup(buildReplayTurnGroupId(null, "e2"))).toBeNull();
  });
});
