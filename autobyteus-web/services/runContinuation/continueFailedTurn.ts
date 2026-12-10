import type { TurnFailureSegment } from '~/types/segments';
import type { ContinueTurnSwitchTo } from './continueTurnTypes';

/**
 * The user's Continue on a failed turn's card (autobyteus-83 DS-007, web side): the card is pending while the command is
 * in flight, and its answer (a frame the stream folds into this same card) ends the pending state. Sending is the run's
 * own port (its stream); a command that cannot be sent ends the pending state at once with the "nothing changed" line.
 * One click is one command: a card already pending, or with no buttons, sends nothing.
 */
export const continueFailedTurn = async (
  card: TurnFailureSegment,
  switchTo: ContinueTurnSwitchTo | null,
  send: ((turnId: string, switchTo: ContinueTurnSwitchTo | null) => Promise<void>) | null,
): Promise<void> => {
  if (card.pending !== null || card.continued) return;
  card.refusal = null;
  card.pending = switchTo ? 'switch' : 'continue';
  try {
    if (!send) throw new Error('This run takes no Continue here.');
    await send(card.turnId, switchTo);
  } catch (error) {
    console.warn(`Continue of turn '${card.turnId}' was not sent: ${error instanceof Error ? error.message : String(error)}`);
    card.pending = null;
    card.refusal = { outcome: 'not_accepted', reason: null };
  }
};
