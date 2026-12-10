import type { TurnFailureRecord } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import { buildReplayTurnGroupId } from "../historical-replay-event-identity.js";
import type { HistoricalReplayEvent, HistoricalReplayTurnFailureEvent } from "../historical-replay-event-types.js";

const failureEvent = (failure: TurnFailureRecord): HistoricalReplayTurnFailureEvent => ({
  eventId: `turn-failure:${failure.turnId}`,
  turnGroupId: buildReplayTurnGroupId(failure.turnId, ""),
  kind: "turn_failure",
  turnId: failure.turnId,
  code: failure.code,
  message: failure.message,
  errorKind: failure.errorKind,
  runtimeKind: failure.runtimeKind,
  llmModelIdentifier: failure.llmModelIdentifier,
  ts: Date.parse(failure.occurredAt) / 1000,
});

const lastIndexOfTurnGroup = (events: readonly HistoricalReplayEvent[], turnGroupId: string): number => {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]!;
    if ("turnGroupId" in event && event.turnGroupId === turnGroupId) return index;
  }
  return -1;
};

const tsOf = (event: HistoricalReplayEvent): number => ("ts" in event && typeof event.ts === "number" ? event.ts : 0);

/**
 * Each stored failure joins the replay as a row at the end of its turn (autobyteus-83 REQ-002): after the turn's last
 * stored row, so the turn replays as `TURN_STARTED`, its rows, `TURN_FAILED`, `TURN_COMPLETED`. A turn that left no
 * stored row (a failure before anything was written for it) becomes a group of its own, in time order.
 */
export const mergeTurnFailuresIntoReplay = (
  replay: readonly HistoricalReplayEvent[],
  failures: readonly TurnFailureRecord[],
): HistoricalReplayEvent[] => {
  const merged = [...replay];
  for (const failure of failures) {
    const event = failureEvent(failure);
    const lastOfTurn = lastIndexOfTurnGroup(merged, event.turnGroupId);
    if (lastOfTurn >= 0) {
      merged.splice(lastOfTurn + 1, 0, event);
      continue;
    }
    let index = merged.length;
    while (index > 0 && tsOf(merged[index - 1]!) > event.ts) index -= 1;
    merged.splice(index, 0, event);
  }
  return merged;
};
