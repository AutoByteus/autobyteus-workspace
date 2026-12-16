import type { AgentContext } from '~/types/agent/AgentContext';
import type { TurnFailureSegment } from '~/types/segments';
import type { SwitchProposalReading } from '~/services/runContinuation/switchProposalReading';
import type { SwitchProposalPayload } from '../protocol/messageTypes';
import { turnFailureSegmentOf } from './turnFailureHandler';

export const applySwitchProposal = (card: TurnFailureSegment, next: SwitchProposalReading): boolean => {
  if (card.continued || (card.switchProposal && card.switchProposal.revision >= next.revision)) return false;
  card.switchProposal = next;
  return true;
};

export const handleSwitchProposal = (payload: SwitchProposalPayload, context: AgentContext): boolean => {
  const card = turnFailureSegmentOf(context, payload.turn_id);
  if (!card) return false;
  const launch = payload.proposal;
  return applySwitchProposal(card, {
    status: payload.status, revision: payload.revision, proposedBy: payload.proposed_by,
    proposal: launch ? { ...launch, llmConfig: Object.keys(launch.llmConfig).length ? launch.llmConfig : null } : null,
    reason: payload.reason, routerFailure: payload.router_failure,
  });
};
