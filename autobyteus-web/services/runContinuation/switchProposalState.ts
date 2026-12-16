import type { SwitchProposalReading } from '~/types/modelRouting';
import type { TurnFailureSegment } from '~/types/segments';

/** Reconcile the snapshot and stream on the same card, regardless of arrival order. */
export const applySwitchProposal = (card: TurnFailureSegment, next: SwitchProposalReading): boolean => {
  if (card.continued || (card.switchProposal && card.switchProposal.revision >= next.revision)) return false;
  card.switchProposal = next;
  return true;
};
