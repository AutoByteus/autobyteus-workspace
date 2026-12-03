import type { HistoricalReplayEvent } from "../../run-history/projection/historical-replay-event-types.js";
import { historyRunEvents } from "../../run-history/projection/history-run-events.js";
import { getAgentRunEventMessageMapper, isClientRunEvent } from "./agent-run-event-message-mapper.js";
import type { ServerMessage } from "./models.js";

/**
 * autobyteus-688 C-2 (V-1): a run's stored history as frames: its run events (`historyRunEvents`) through the node's one
 * live mapper, so a stored frame and a live frame of the same row have one shape and one owner.
 */
export const historyFrames = (runId: string, replay: readonly HistoricalReplayEvent[]): ServerMessage[] => {
  const mapper = getAgentRunEventMessageMapper();
  return historyRunEvents(runId, replay).filter(isClientRunEvent).map((event) => mapper.map(event));
};
