import { isCompleteCompactionPhase } from '~/types/activity/compactionPhase';
import type { AIMessage, Conversation, UserMessage } from '~/types/conversation';
import type { AIResponseSegment, SystemTaskNotificationSegment } from '~/types/segments';
import type { CompactionActivity } from '~/types/activity/RunActivity';
import { getStreamSegmentIdentity } from '~/services/agentStreaming/handlers/segmentIdentity';
import { isEventMonitorToolSegment } from './recentEventMonitorCompletion';
import { toRecentWindowTimestampMs } from './recentEventMonitorSelection';

export type RecentEventMonitorPresentationItem =
  | {
    kind: 'message';
    key: string;
    message: Conversation['messages'][number];
    messageIndex: number;
    /**
     * Whether this row shows and counts the message's usage: true on the message's last row only, since a message
     * split by notice or compaction rows copies its usage into every part (autobyteus-585).
     */
    showsUsage: boolean;
  }
  | {
    /** A platform notice: its own row, never part of the agent's message (autobyteus-585). */
    kind: 'notice';
    key: string;
    segment: SystemTaskNotificationSegment;
    messageIndex: number;
  }
  | {
    kind: 'compaction';
    key: string;
    activity: CompactionActivity;
  };

type ConversationDescriptor = {
  source: 'message';
  message: Conversation['messages'][number];
  messageIndex: number;
  segment: AIResponseSegment | null;
  segmentIndex: number;
  timestampMs: number;
};

type CompactionDescriptor = {
  source: 'compaction';
  activity: CompactionActivity;
  timestampMs: number;
};

type VisualDescriptor = ConversationDescriptor | CompactionDescriptor;

export const getRecentEventMonitorSegmentStableIdentity = (segment: AIResponseSegment): string | null => {
  const streamIdentity = getStreamSegmentIdentity(segment);
  if (streamIdentity) return `stream:${JSON.stringify([streamIdentity.turnId, streamIdentity.id])}`;
  if (isEventMonitorToolSegment(segment) && segment.invocationId) return `tool:${segment.invocationId}`;
  if (segment.type === 'inter_agent_message' && segment.messageId) return `inter-agent:${segment.messageId}`;
  if (segment.type === 'turn_failure') return `turn-failure:${segment.turnId}`;
  return null;
};

/** A user's message by its own id (or its send's key). */
const userMessageIdentity = (message: Conversation['messages'][number]): string | null => message.type !== 'user' ? null
  : message.messageId ? `user:${message.messageId}` : message.dedupeKey ? `dedupe:${message.dedupeKey}` : null;

/**
 * Row keys: a row's own identity when it has one, so a row keeps its key when earlier rows are put before it or older
 * rows are trimmed (autobyteus-688 C-4, C-5); its place otherwise. A key is never given twice.
 */
const uniqueKeys = () => {
  const given = new Set<string>();
  return (identity: string | null, place: string): string => {
    const key = identity && !given.has(identity) ? identity : place;
    given.add(key);
    return key;
  };
};

const flattenConversation = (conversation: Conversation): ConversationDescriptor[] => {
  const descriptors: ConversationDescriptor[] = [];
  conversation.messages.forEach((message, messageIndex) => {
    const timestampMs = toRecentWindowTimestampMs(message.timestamp);
    if (message.type === 'user') {
      descriptors.push({ source: 'message', message, messageIndex, segment: null, segmentIndex: -1, timestampMs });
      return;
    }
    message.segments.forEach((segment, segmentIndex) => {
      descriptors.push({ source: 'message', message, messageIndex, segment, segmentIndex, timestampMs });
    });
  });
  return descriptors;
};

const collectText = (message: AIMessage, type: 'text' | 'think'): string =>
  message.segments
    .filter((segment): segment is Extract<AIResponseSegment, { type: typeof type }> => segment.type === type)
    .map((segment) => segment.content)
    .filter((content) => content.trim().length > 0)
    .join('\n\n');

const isNoticeSegment = (segment: AIResponseSegment | null): segment is SystemTaskNotificationSegment =>
  segment?.type === 'system_task_notification';

/** Marks each message's last row as the one that shows and counts its usage. */
const markUsageRows = (items: RecentEventMonitorPresentationItem[]): RecentEventMonitorPresentationItem[] => {
  const messagesWithUsageRow = new Set<number>();
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!;
    if (item.kind !== 'message') continue;
    item.showsUsage = !messagesWithUsageRow.has(item.messageIndex);
    messagesWithUsageRow.add(item.messageIndex);
  }
  return items;
};

const buildRetainedAIMessage = (
  message: AIMessage,
  segments: AIResponseSegment[],
): AIMessage => {
  if (segments.length === message.segments.length
    && segments.every((segment, index) => segment === message.segments[index])) return message;
  const retained: AIMessage = { ...message, segments };
  retained.text = collectText(retained, 'text');
  retained.reasoning = collectText(retained, 'think') || null;
  return retained;
};

/**
 * The shown order (autobyteus-628): message rows keep the conversation's own order, which the stream and the stored
 * history define. Their timestamps come from different clocks (a live agent message takes the viewer's, a user message
 * the node's), so they never reorder messages. A compaction row goes before the first message row (in conversation
 * order) whose time is later than its own; at an equal time the message comes first.
 */
const mergeCompactionsIntoConversation = (
  messages: readonly ConversationDescriptor[],
  compactions: readonly CompactionDescriptor[],
): VisualDescriptor[] => {
  const byTime = [...compactions].sort((left, right) => left.timestampMs - right.timestampMs);
  const ordered: VisualDescriptor[] = [];
  let next = 0;
  for (const message of messages) {
    while (next < byTime.length && byTime[next]!.timestampMs < message.timestampMs) ordered.push(byTime[next++]!);
    ordered.push(message);
  }
  while (next < byTime.length) ordered.push(byTime[next++]!);
  return ordered;
};

/**
 * The rows a view shows, in its order: every row it holds (its window, or its window and the earlier pages it loaded;
 * autobyteus-688 C-5 decides what it holds), with each compaction placed by its time; then its pending tray (C-3), the
 * input not yet in a turn, after the rows and never among them.
 */
export const buildRecentEventMonitorPresentation = (
  conversation: Conversation,
  compactions: readonly CompactionActivity[],
  pending: readonly UserMessage[] = [],
): RecentEventMonitorPresentationItem[] => {
  const conversationDescriptors = flattenConversation(conversation);
  const compactionDescriptors: CompactionDescriptor[] = compactions
    .filter((activity) => Boolean(activity.centerTimelineTimestamp)
      && (activity.phase === 'started' || isCompleteCompactionPhase(activity.phase)))
    .map((activity) => ({
      source: 'compaction', activity,
      timestampMs: toRecentWindowTimestampMs(activity.centerTimelineTimestamp),
    }));
  const retained = mergeCompactionsIntoConversation(conversationDescriptors, compactionDescriptors);
  const items: RecentEventMonitorPresentationItem[] = [];
  const keyOf = uniqueKeys();

  for (let index = 0; index < retained.length; index += 1) {
    const descriptor = retained[index]!;
    if (descriptor.source === 'compaction') {
      items.push({ kind: 'compaction', key: `compaction-${descriptor.activity.activityId}`, activity: descriptor.activity });
      continue;
    }
    if (descriptor.message.type === 'user') {
      items.push({
        kind: 'message', key: keyOf(userMessageIdentity(descriptor.message), `message-${descriptor.messageIndex}`),
        message: descriptor.message,
        messageIndex: descriptor.messageIndex, showsUsage: true,
      });
      continue;
    }
    // Something the agent did not write never appears in the agent's row: a notice ends the agent's run of segments.
    if (isNoticeSegment(descriptor.segment)) {
      items.push({
        kind: 'notice',
        key: keyOf(getRecentEventMonitorSegmentStableIdentity(descriptor.segment),
          `notice-${descriptor.messageIndex}-${descriptor.segmentIndex}`),
        segment: descriptor.segment, messageIndex: descriptor.messageIndex,
      });
      continue;
    }
    const segments: AIResponseSegment[] = [descriptor.segment!];
    while (index + 1 < retained.length) {
      const next = retained[index + 1]!;
      if (next.source !== 'message' || next.message !== descriptor.message || !next.segment
        || isNoticeSegment(next.segment)) break;
      segments.push(next.segment);
      index += 1;
    }
    items.push({
      kind: 'message',
      key: keyOf(getRecentEventMonitorSegmentStableIdentity(descriptor.segment!),
        `message-${descriptor.messageIndex}-${descriptor.segmentIndex}`),
      message: buildRetainedAIMessage(descriptor.message, segments),
      messageIndex: descriptor.messageIndex,
      showsUsage: true,
    });
  }
  const shown = markUsageRows(items);
  pending.forEach((message, index) => shown.push({
    kind: 'message', key: keyOf(userMessageIdentity(message), `pending-${index}`), message,
    messageIndex: conversation.messages.length + index, showsUsage: false,
  }));
  return shown;
};
