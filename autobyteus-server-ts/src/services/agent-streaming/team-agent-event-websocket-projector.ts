import { parseTeamStreamServerMessage, type TeamStreamServerMessage } from "@autobyteus/team-stream-contracts";
import type { TeamAgentEvent } from "../../agent-team-execution/domain/team-agent-event.js";
import type { TeamAgentExecutionBinding } from "../../agent-team-execution/domain/team-agent-execution-binding.js";
import { projectLiveTeamAgentStatusMessage } from "./team-agent-status-websocket-projector.js";

/**
 * A member's frame on its Team's view: its status or its token usage (autobyteus-688 C-6). The view numbers no other
 * member event (`isTeamRunViewEvent`): its conversation is its own stream's.
 */
export const projectTeamAgentEventMessage = (
  execution: TeamAgentExecutionBinding,
  event: TeamAgentEvent,
  changeSequence: number,
): TeamStreamServerMessage => {
  switch (event.eventType) {
    case "AGENT_STATUS": return projectLiveTeamAgentStatusMessage({ execution, details: event.details, statusHint: event.statusHint }, changeSequence);
    case "TOKEN_USAGE_UPDATED": return parseTeamStreamServerMessage({ type: event.eventType, payload: { ...event.details, change_sequence: changeSequence, agent_run_id: execution.agentRunId } });
    default: throw new Error(`A member's ${event.eventType} is not a Team view frame: its own stream sends it.`);
  }
};
