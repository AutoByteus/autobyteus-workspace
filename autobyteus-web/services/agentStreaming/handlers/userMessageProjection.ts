import { acceptedInputIdentityKey, normalizeAcceptedInputIdentity, type AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { UserMessage } from '~/types/conversation';
import type { UserMessageProjectionPayload, UserMessageRowPayload } from '../protocol/messageTypes';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';
import { takePendingEntry } from '../pendingTray';
import { prefaceOf } from '~/utils/conversation/fullMessage';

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
    ...prefaceOf(payload.preface),
  };
};

export const upsertUserMessageByIdentity = (input: {
  context: AgentContext;
  userMessage: UserMessage;
}): boolean => {
  const { context, userMessage } = input;
  const existingIndex = findExistingMessageIndex(
    context.conversation.messages,
    userMessage,
  );
  if (existingIndex >= 0) {
    const existing = context.conversation.messages[existingIndex];
    const contextFilePaths = userMessage.contextFilePaths ?? [];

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

/**
 * autobyteus-688 C-3: the input's row event. The row goes where the fold reaches it (its turn's start), never where a
 * pending entry showed it: the entry leaves the tray, and the row keeps what only the page knew of it (its mentions).
 */
export const handleUserMessageRow = (payload: UserMessageRowPayload, context: AgentContext): boolean => {
  const message = buildUserMessageFromProjectionPayload({
    content: payload.content, message_id: payload.message_id, dedupe_key: payload.dedupe_key,
    received_at: payload.occurred_at, sender_peer_node: payload.sender_peer_node, preface: payload.preface,
  });
  if (payload.turn_id) message.turnId = payload.turn_id;
  message.contextFilePaths = payload.context_file_paths.map((file) => hydrateContextAttachment({
    locator: file.uri, type: file.file_type, displayName: file.file_name,
  }));
  const entry = takePendingEntry(context.state, message);
  if (!entry) return upsertUserMessageByIdentity({ context, userMessage: message });
  const { pendingInput: _pending, ...local } = entry;
  upsertUserMessageByIdentity({ context, userMessage: { ...local, ...message } });
  return true;
};

/** An entry of the run's input state as the tray shows it (autobyteus-540 D-8); null for an input no person wrote. */
export const pendingEntryMessage = (
  entry: AgentInputStateDto['entries'][number], runInstanceId: string,
): UserMessage | null => {
  const identity = normalizeAcceptedInputIdentity({ messageId: entry.message_id, dedupeKey: entry.dedupe_key });
  if (entry.sender_type !== 'user' || acceptedInputIdentityKey(identity) === null) return null;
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
  return message;
};
