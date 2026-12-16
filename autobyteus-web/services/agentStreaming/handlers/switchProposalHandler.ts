import type { AgentContext } from '~/types/agent/AgentContext';
import { applySwitchProposal } from '~/services/runContinuation/switchProposalState';
import type { SwitchProposalPayload } from '../protocol/messageTypes';
import { turnFailureSegmentOf } from './turnFailureHandler';

export const handleSwitchProposal = (payload: SwitchProposalPayload, context: AgentContext): boolean => {
  const card = turnFailureSegmentOf(context, payload.turn_id);
  if (!card) return false;
  const launch = payload.proposal;
  return applySwitchProposal(card, {
    askMsLeft: payload.ask_ms_left,
    status: payload.status, revision: payload.revision, proposedBy: payload.proposed_by,
    proposal: launch ? { ...launch, llmConfig: Object.keys(launch.llmConfig).length ? launch.llmConfig : null } : null,
    reason: payload.reason, routerFailure: payload.router_failure,
  });
};
