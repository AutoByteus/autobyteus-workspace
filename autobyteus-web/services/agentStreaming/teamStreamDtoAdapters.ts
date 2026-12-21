import type { AgentOrgAgentFrame } from '@autobyteus/collaboration-stream-contracts';
import type { ServerMessage } from './protocol';
import type { TeamAgentStreamMessage } from '~/services/teamExecution/teamExecutionViewModels';

export type TeamAgentProjectionMessage = TeamAgentStreamMessage;

/**
 * An Org agent's frame on the Org's view (autobyteus-688 C-6: its status or its token usage), as the agent frame its
 * context folds. The agent's conversation is its own stream's.
 */
export const toAgentPresentationProjectionMessage = (
  message: AgentOrgAgentFrame,
  agentRunId: string,
): ServerMessage => {
  const runId = agentRunId.trim();
  if (!runId) throw new Error('Agent presentation projection requires the exact AgentRun ID.');
  switch (message.type) {
    case 'AGENT_STATUS': return { type: message.type, payload: { ...message.payload } };
    case 'TOKEN_USAGE_UPDATED': return {
      type: message.type,
      payload: {
        ...message.payload,
        run_id: runId,
        run_summary_after_event: message.payload.run_summary_after_event
          ? { ...message.payload.run_summary_after_event, root_team_run_id: null }
          : null,
      },
    };
  }
};

/**
 * A member's frame on the Team's view, as the agent frame its context folds (autobyteus-688 C-6): its status, or an error
 * the Team's stream answered for it. Its conversation is its own stream's.
 */
export const toAgentProjectionMessage = (message: TeamAgentProjectionMessage, agentRunId: string): ServerMessage => {
  const exactAgentRunId = agentRunId.trim();
  if (!exactAgentRunId) throw new Error('Team Agent projection requires the exact AgentRun ID.');
  switch (message.type) {
    // The answer to this client's Continue on the member's failed turn (autobyteus-83): its card takes it.
    case 'CONTINUE_TURN_RESULT': return { type: message.type, payload: { ...message.payload } };
    case 'AGENT_STATUS': return { type: message.type, payload: { status: message.payload.status, background_tasks_running: message.payload.background_tasks_running, last_turn_failed: message.payload.last_turn_failed, trigger: message.payload.trigger, tool_name: message.payload.tool_name, error_message: message.payload.error_message, error_details: message.payload.error_details, recoverableBlock: message.payload.recoverableBlock } };
    case 'ERROR': {
      const common = {
        code: message.payload.code,
        message: message.payload.message,
        ...(message.payload.key_problem ? { key_problem: message.payload.key_problem } : {}),
        ...(message.payload.details !== undefined ? { details: message.payload.details } : {}),
        ...(message.payload.provider_status !== undefined ? { provider_status: message.payload.provider_status } : {}),
        ...(message.payload.provider_code !== undefined ? { provider_code: message.payload.provider_code } : {}),
        ...(message.payload.provider_request_id !== undefined ? { provider_request_id: message.payload.provider_request_id } : {}),
        occurred_at: message.payload.occurred_at,
      };
      if (message.payload.error_scope === null) {
        return { type: message.type, payload: { ...common, error_scope: null, error_effect: null, turn_id: null } };
      }
      if (message.payload.error_scope === 'turn') {
        const effect = message.payload.error_effect;
        const turnId = message.payload.turn_id;
        if ((effect !== 'diagnostic' && effect !== 'terminal') || typeof turnId !== 'string') {
          throw new Error('Invalid Team Agent turn error projection.');
        }
        return { type: message.type, payload: { ...common, error_scope: 'turn', error_effect: effect, turn_id: turnId } };
      }
      return { type: message.type, payload: { ...common, error_scope: 'runtime', error_effect: 'terminal', turn_id: null } };
    }
  }
};
