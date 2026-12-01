import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import { resolveAgentRunEventTurnId } from "../../../domain/agent-run-event-turn-id.js";
import { inputRowEvents } from "../../../input/agent-run-input-rows.js";
import type { AgentRunEventTransformer, AgentRunEventTransformerInput } from "../../agent-run-event-transformer.js";

/**
 * autobyteus-688 C-3: the run's input-row step. When a turn's start passes, it asks the run which input starts that turn
 * and publishes that input's row event (`USER_MESSAGE`, or `INTER_AGENT_MESSAGE` for an agent's input) right after it,
 * then the platform notice the input carried, before any other event of the turn. One owner of an input's row and one
 * place in the run's order.
 */
export class AgentRunInputRowEventTransformer implements AgentRunEventTransformer {
  transform(input: AgentRunEventTransformerInput): AgentRunEvent[] {
    if (!input.inputRows) return [...input.events];
    const events: AgentRunEvent[] = [];
    for (const event of input.events) {
      events.push(event);
      if (event.eventType !== AgentRunEventType.TURN_STARTED) continue;
      const turnId = resolveAgentRunEventTurnId(event);
      const row = turnId ? input.inputRows.inputStartingTurn(turnId) : null;
      if (row) events.push(...inputRowEvents(event.runId, row));
    }
    return events;
  }
}
