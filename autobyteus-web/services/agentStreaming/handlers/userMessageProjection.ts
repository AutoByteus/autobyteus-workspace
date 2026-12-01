import { acceptedInputIdentityKey, normalizeAcceptedInputIdentity, type AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { Conversation, UserMessage } from '~/types/conversation';
import type { UserMessageProjectionPayload, UserMessageRowPayload } from '../protocol/messageTypes';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';
import { isExecutableContextAttachment } from '~/utils/contextFiles/contextAttachmentSend';

/** A user message's time, as the node recorded it (autobyteus-628 D-3); null when it has none yet, never the viewer's clock. */
const toServerTime = (value?: string | null): Date | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** The message's peer owner node, when another node's owner wrote it (autobyteus-677 W-2). */
const peerOwnerOf = (value: string | null | undefined): { peerOwnerNode?: string } => {
  const node = value?.trim();
  return node ? { peerOwnerNode: node } : {};
};

const findExistingMessageIndex = (
  messages: AgentContext['conversation']['messages'], identity: UserMessage,
): number => {
  const key = acceptedInputIdentityKey(identity);
  return key === null ? -1 : messages.findIndex(message =>
    message.type === 'user' && acceptedInputIdentityKey(message) === key);
};

export const buildUserMessageFromProjectionPayload = (
  payload: UserMessageProjectionPayload,
): UserMessage => {
  const identity = normalizeAcceptedInputIdentity({ messageId: payload.message_id, dedupeKey: payload.dedupe_key });
  const contextFilePaths = (payload.context_file_paths ?? [])
    .filter((item) => typeof item?.path === 'string' && item.path.trim().length > 0)
    .map((item) =>
      hydrateContextAttachment({
        locator: item.path,
        type: item.type,
      }),
    );

  return {
    type: 'user',
    text: payload.content ?? '',
    timestamp: toServerTime(payload.received_at),
    contextFilePaths,
    ...identity,
    ...peerOwnerOf(payload.sender_peer_node),
  };
};

export const upsertUserMessageByIdentity = (input: {
  context: AgentContext;
  userMessage: UserMessage;
  retainExistingNonExecutableContextFiles?: boolean;
}): boolean => {
  const { context, userMessage, retainExistingNonExecutableContextFiles = false } = input;
  const existingIndex = findExistingMessageIndex(
    context.conversation.messages,
    userMessage,
  );
  if (existingIndex >= 0) {
    const existing = context.conversation.messages[existingIndex];
    const existingContextFilePaths = existing.type === 'user' ? existing.contextFilePaths ?? [] : [];
    const incomingContextFilePaths = userMessage.contextFilePaths ?? [];
    const contextFilePaths = retainExistingNonExecutableContextFiles
      ? mergeMemberEchoContextFiles(incomingContextFilePaths, existingContextFilePaths)
      : incomingContextFilePaths;

    const nextMessage = {
      ...existing,
      ...userMessage,
      ...normalizeAcceptedInputIdentity({
        messageId: normalizeAcceptedInputIdentity(userMessage).messageId ?? (existing.type === 'user' ? existing.messageId : undefined),
        dedupeKey: normalizeAcceptedInputIdentity(userMessage).dedupeKey ?? (existing.type === 'user' ? existing.dedupeKey : undefined),
      }),
      contextFilePaths,
    };
    if (JSON.stringify(existing) === JSON.stringify(nextMessage)) return false;
    context.conversation.messages[existingIndex] = nextMessage;
  } else {
    context.conversation.messages.push(userMessage);
  }
  return true;
};

const getContextAttachmentIdentity = (
  attachment: NonNullable<UserMessage['contextFilePaths']>[number],
): string => attachment.id?.trim() || `${attachment.kind}:${attachment.locator}`;

const mergeMemberEchoContextFiles = (
  incoming: NonNullable<UserMessage['contextFilePaths']>,
  existing: NonNullable<UserMessage['contextFilePaths']>,
): NonNullable<UserMessage['contextFilePaths']> => {
  const merged = [
    ...incoming,
    ...existing.filter((attachment) => !isExecutableContextAttachment(attachment)),
  ];
  const seen = new Set<string>();
  return merged.filter((attachment) => {
    const identity = getContextAttachmentIdentity(attachment);
    if (seen.has(identity)) {
      return false;
    }
    seen.add(identity);
    return true;
  });
};

/**
 * autobyteus-688 C-3: the input's row event. It upserts the row by the input's identity, so a row the input state already
 * showed keeps its place, and the row is no longer pending: the input has entered its turn.
 */
export const handleUserMessageRow = (payload: UserMessageRowPayload, context: AgentContext): boolean => {
  const message = buildUserMessageFromProjectionPayload({
    content: payload.content, message_id: payload.message_id, dedupe_key: payload.dedupe_key,
    received_at: payload.occurred_at, sender_peer_node: payload.sender_peer_node,
  });
  message.contextFilePaths = payload.context_file_paths.map((file) => hydrateContextAttachment({
    locator: file.uri, type: file.file_type, displayName: file.file_name,
  }));
  const changed = upsertUserMessageByIdentity({ context, userMessage: message });
  const key = acceptedInputIdentityKey(message);
  const row = context.conversation.messages.find((entry) => entry.type === 'user' && acceptedInputIdentityKey(entry) === key);
  if (row?.type !== 'user' || !row.pendingInput) return changed;
  delete row.pendingInput;
  return true;
};

/** Live pending state overlays saved presentation, not an accepted-echo attachment replacement. */
export const upsertPendingUserMessage = (
  context: AgentContext, entry: AgentInputStateDto['entries'][number], runInstanceId: string,
): void => {
  const identity = normalizeAcceptedInputIdentity({ messageId: entry.message_id, dedupeKey: entry.dedupe_key });
  if (entry.sender_type !== 'user' || acceptedInputIdentityKey(identity) === null) return;
  const message = buildUserMessageFromProjectionPayload({
    content: entry.content, message_id: identity.messageId, dedupe_key: identity.dedupeKey,
    // When the node admitted the input: the message's time on a stream with no echo of it (`/ws/agent`).
    received_at: entry.accepted_at,
    sender_peer_node: entry.sender_peer_node,
  });
  message.contextFilePaths = entry.file_attachments.map(file => hydrateContextAttachment({
    locator: file.uri, type: file.file_type, displayName: file.file_name,
  }));
  message.pendingInput = { runInstanceId, state: entry.state };
  applyPendingUserMessage(context.conversation.messages, message);
};

/**
 * Carries the pending (held or queued) user messages shown in `source` onto `target`, exactly as the
 * input state that produced them would: used when a stored conversation replaces a shown one.
 */
export const overlayPendingUserMessages = (target: Conversation, source: Conversation): void => {
  for (const message of source.messages) {
    if (message.type === 'user' && message.pendingInput) applyPendingUserMessage(target.messages, { ...message });
  }
};

/** The node time of the earliest row the conversation holds, or null when no row has one. */
const earliestRowTime = (messages: Conversation['messages']): number | null => messages.reduce<number | null>((min, row) => {
  const time = row.timestamp instanceof Date ? row.timestamp.getTime() : null;
  return time !== null && !Number.isNaN(time) && (min === null || time < min) ? time : min;
}, null);

/**
 * A forwarded input (its turn is running) that the rows do not hold and whose node time is before every row's lies
 * before the shown window: the stored history and its earlier pages keep it, so it is not placed after the turn's
 * output (autobyteus-681 S-6, DEC-005). Memory is written in order, so a later stored row means it is stored too.
 */
const liesBeforeShownWindow = (messages: Conversation['messages'], message: UserMessage): boolean => {
  if (message.pendingInput?.state !== 'forwarded' || !(message.timestamp instanceof Date)) return false;
  const earliest = earliestRowTime(messages);
  return earliest !== null && message.timestamp.getTime() < earliest;
};

const applyPendingUserMessage = (messages: Conversation['messages'], message: UserMessage): void => {
  const identity = normalizeAcceptedInputIdentity(message);
  const index = findExistingMessageIndex(messages, message);
  const existing = messages[index];
  if (existing?.type !== 'user') {
    if (!liesBeforeShownWindow(messages, message)) messages.push(message);
    return;
  }
  messages[index] = {
    ...existing, ...message,
    ...normalizeAcceptedInputIdentity({
      messageId: identity.messageId ?? existing.messageId,
      dedupeKey: identity.dedupeKey ?? existing.dedupeKey,
    }),
    // A time already shown stays; an own send not yet confirmed (null) takes the node's (ARCH-REV-002 N-1).
    timestamp: existing.timestamp ?? message.timestamp,
    contextFilePaths: mergePendingContextFiles(existing.contextFilePaths ?? [], message.contextFilePaths ?? []),
  };
};

const mergePendingContextFiles = (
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
