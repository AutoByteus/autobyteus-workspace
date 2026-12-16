import { toRaw } from 'vue';
import type { SwitchProposalReading } from '~/types/modelRouting';
import type { TurnFailureSegment } from '~/types/segments';

// Keep elapsed time and the one-read budget with the segment, even across a remount.
const settling = new WeakMap<TurnFailureSegment, number | 'read'>();
const dueAt = (ms: number) => performance.now() + ms + 3_000;

/** Reconcile the snapshot and stream on the same card, regardless of arrival order. */
export const applySwitchProposal = (card: TurnFailureSegment, next: SwitchProposalReading): boolean => {
  if (card.continued) return false;
  const current = card.switchProposal;
  if (current) {
    // Two no-state reads have the same process base, even after the asking window ends.
    const settlesTie = current.status === 'asking' && next.status === 'ready';
    if (current.revision > next.revision || (current.revision === next.revision && !settlesTie)) return false;
  }
  const key = toRaw(card);
  if (next.status === 'asking' && next.askMsLeft !== null && settling.get(key) !== 'read') {
    settling.set(key, dueAt(next.askMsLeft));
  }
  card.switchProposal = next;
  return true;
};

/** The mounted card owns cancellation. A lost final event costs at most one more snapshot. */
export const scheduleSettlingRead = (
  card: TurnFailureSegment,
  read: () => Promise<SwitchProposalReading | null>,
): (() => void) | undefined => {
  const state = card.switchProposal;
  const key = toRaw(card);
  const due = settling.get(key);
  if (state?.status !== 'asking' || state.askMsLeft === null || due === 'read') return;
  const deadline = due ?? dueAt(state.askMsLeft);
  settling.set(key, deadline);
  const timer = setTimeout(async () => {
    if (card.continued || card.switchProposal !== state || settling.get(key) === 'read') return;
    settling.set(key, 'read');
    const result = await read();
    if (result) applySwitchProposal(card, result);
  }, Math.max(0, deadline - performance.now()));
  return () => clearTimeout(timer);
};
