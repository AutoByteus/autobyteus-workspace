import { acceptedInputIdentityKey, normalizeAcceptedInputIdentity } from '@autobyteus/agent-presentation-contracts';
import type { AgentRunState } from '~/types/agent/AgentRunState';
import type { UserMessage } from '~/types/conversation';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';

/**
 * autobyteus-688 C-3, the pending tray: input not yet in a turn, shown after the rows (ownership map: "the pending tray,
 * shown after the rows"; never placed among them). Its entries come from the run's input state (queued, held, forwarded)
 * and from this page's own sends not yet confirmed. An input's `USER_MESSAGE` row takes its entry out, and the row goes
 * where the fold reaches it, so a message typed while a turn runs never splits that turn (CR-688-05).
 */
type TrayState = Pick<AgentRunState, 'conversation' | 'pendingMessages'>;

type InputIdentity = Pick<UserMessage, 'messageId' | 'dedupeKey'>;

const sameInput = (left: InputIdentity, right: InputIdentity): boolean => {
  if (left === right) return true;
  const key = acceptedInputIdentityKey(left);
  return key !== null && key === acceptedInputIdentityKey(right);
};

const shownRowOf = (state: TrayState, message: UserMessage): UserMessage | undefined =>
  state.conversation.messages.find((row): row is UserMessage => row.type === 'user' && sameInput(row, message));

const entryIndexOf = (state: TrayState, message: InputIdentity): number =>
  state.pendingMessages.findIndex((entry) => sameInput(entry, message));

/**
 * Shows this page's own send in the tray, unless its row or its entry is already shown (a held send's accepted echo).
 * Answers the message that shows it.
 */
export const showOwnSend = (state: TrayState, message: UserMessage): UserMessage => {
  const shown = shownRowOf(state, message) ?? state.pendingMessages[entryIndexOf(state, message)];
  if (shown) return shown;
  state.pendingMessages.push(message);
  return message;
};

/** Takes this page's own send out of the tray (it did not reach the node); answers whether the tray showed it. */
export const withdrawOwnSend = (state: TrayState, message: UserMessage): boolean => {
  const index = entryIndexOf(state, message);
  if (index < 0) return false;
  state.pendingMessages.splice(index, 1);
  return true;
};

/**
 * A send that failed, or that the node refused: no turn takes it, so its entry leaves the tray and becomes a row, and its
 * error follows as a finished agent message of its own, leaving the running turn's cards and block alone
 * (autobyteus-925). With no entry (a held or a peer send) only the error is added.
 */
export const showFailedSend = (
  state: TrayState,
  send: InputIdentity,
  error: Readonly<{ code: string; message: string; details?: string }>,
  // The node's time of its refusal; a failure the node never saw has none.
  timestamp: Date | null,
): void => {
  const index = entryIndexOf(state, send);
  if (index >= 0) {
    const [entry] = state.pendingMessages.splice(index, 1);
    delete entry.pendingInput; // A row is not waiting.
    state.conversation.messages.push(entry);
  }
  state.conversation.messages.push({
    type: 'ai', text: 'Error Occurred', timestamp, isComplete: true, segments: [{ type: 'error', ...error }],
  });
};

/** The input's row came: its entry leaves the tray. Answers it, for the row to keep what only the page knew (its mentions). */
export const takePendingEntry = (state: TrayState, row: UserMessage): UserMessage | undefined => {
  const index = entryIndexOf(state, row);
  return index < 0 ? undefined : state.pendingMessages.splice(index, 1)[0];
};

/**
 * The run's input state, as `entries` (built with their `pendingInput`): they replace the tray's input-state entries,
 * in the input state's order. An own send it shows merges into its entry; own sends it does not show yet stay, after
 * it. An input whose row is shown is not in the tray.
 */
export const applyInputStateToTray = (state: TrayState, entries: readonly UserMessage[]): void => {
  const previous = state.pendingMessages;
  const fromInputState = entries.filter((entry) => !shownRowOf(state, entry)).map((entry) => {
    const existing = previous.find((candidate) => sameInput(candidate, entry));
    return existing ? mergeEntry(existing, entry) : entry;
  });
  const ownSends = previous.filter((entry) => !entry.pendingInput && !entries.some((candidate) => sameInput(candidate, entry)));
  state.pendingMessages = [...fromInputState, ...ownSends];
};

/** The run has no input state now (it stopped, or its view lost it): its entries leave the tray; own sends stay. */
export const clearInputStateEntries = (state: TrayState): void => {
  state.pendingMessages = state.pendingMessages.filter((entry) => !entry.pendingInput);
};

/**
 * A snapshot shows the truth (autobyteus-540 D-3): an own send the node has not shown leaves the tray, and a send lost
 * with its connection is decided from what the node shows. The input state's entries stay (a snapshot's input state, when
 * it carries one, then replaces them).
 */
export const dropUnconfirmedOwnSends = (state: TrayState): void => {
  state.pendingMessages = state.pendingMessages.filter((entry) => entry.pendingInput);
};

/** The input is shown: its row, or its entry in the tray. */
export const isInputShown = (state: TrayState, messageId: string): boolean =>
  [...state.conversation.messages, ...state.pendingMessages].some((entry) => entry.type === 'user' && entry.messageId === messageId);

const mergeEntry = (existing: UserMessage, incoming: UserMessage): UserMessage => {
  const identity = normalizeAcceptedInputIdentity(incoming);
  return {
    ...existing, ...incoming,
    ...normalizeAcceptedInputIdentity({
      messageId: identity.messageId ?? existing.messageId,
      dedupeKey: identity.dedupeKey ?? existing.dedupeKey,
    }),
    // A time already shown stays; an own send not yet confirmed (null) takes the node's (ARCH-REV-002 N-1).
    timestamp: existing.timestamp ?? incoming.timestamp,
    contextFilePaths: mergeContextFiles(existing.contextFilePaths ?? [], incoming.contextFilePaths ?? []),
  };
};

const mergeContextFiles = (
  existing: NonNullable<UserMessage['contextFilePaths']>, incoming: NonNullable<UserMessage['contextFilePaths']>,
): NonNullable<UserMessage['contextFilePaths']> => {
  const merged: NonNullable<UserMessage['contextFilePaths']> = [];
  for (const attachment of [...existing, ...incoming]) {
    const index = merged.findIndex(saved => saved.locator.trim() === attachment.locator.trim() && saved.type === attachment.type);
    if (index < 0) merged.push(attachment);
    else {
      const saved = merged[index];
      const generatedName = hydrateContextAttachment({ locator: saved.locator, type: saved.type }).displayName;
      if (!saved.displayName || saved.displayName === generatedName) {
        merged[index] = { ...saved, displayName: attachment.displayName || saved.displayName };
      }
    }
  }
  return merged;
};
