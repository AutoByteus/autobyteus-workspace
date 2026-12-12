import type { AIMessage, Conversation } from '~/types/conversation';
import { getRecentEventMonitorSegmentStableIdentity } from '~/services/eventMonitor/recentEventMonitorWindow';
import { getStreamSegmentIdentity } from './handlers/segmentIdentity';

/**
 * autobyteus-688 C-5: a view's window is its newest whole turns holding at least this many rows, the rule the node's
 * snapshot reads by (`HISTORY_WINDOW_ROWS` on the server). A row is a user's message or one segment of the agent's.
 */
export const HISTORY_WINDOW_ROWS = 100;

type Row = Conversation['messages'][number];
type Segment = AIMessage['segments'][number];

/**
 * A row's turn, as the node counts it: a user's message by its own, a notice by its own (none: its own unit, as a
 * runtime switch's marker), a failed turn's card by its own turn (autobyteus-83), an agent's segment by the turn its frames
 * named (a block can hold several turns when no turn end came between them), else its block's.
 */
const turnOfSegment = (segment: Segment, message: AIMessage): string | null =>
  segment.type === 'system_task_notification' && segment.turnId !== undefined ? segment.turnId
    : segment.type === 'turn_failure' ? segment.turnId
      : getStreamSegmentIdentity(segment)?.turnId ?? message.turnId ?? null;
const turnOfRow = (message: Row, segment: Segment | null): string | null =>
  message.type === 'user' ? message.turnId ?? null : turnOfSegment(segment!, message);

/** Each shown row in order with its unit: its turn, or the row itself when it has none. */
const rowsWithUnits = (conversation: Conversation) => conversation.messages.flatMap((message, messageIndex) => {
  const rows = message.type === 'user' ? [null] : message.segments;
  return rows.map((segment, segmentIndex) => {
    const turn = turnOfRow(message, segment);
    return { message, segment, unit: turn ? `turn:${turn}` : `row:${messageIndex}:${segmentIndex}` };
  });
});

/**
 * Trims a view to its window (C-5): its newest whole turns holding at least `HISTORY_WINDOW_ROWS` rows. A turn is never
 * split. Answers whether rows were dropped. Called only while the view shows its latest edge with no earlier page.
 */
export const trimToHistoryWindow = (conversation: Conversation): boolean => {
  const rows = rowsWithUnits(conversation);
  const kept = new Set<string>();
  for (let index = rows.length - 1, count = 0; index >= 0 && count < HISTORY_WINDOW_ROWS; index -= 1, count += 1) {
    kept.add(rows[index]!.unit);
  }
  // Every row of a kept unit stays, wherever it is.
  const dropped = new Set<Row | Segment>(rows.filter((row) => !kept.has(row.unit)).map((row) => row.segment ?? row.message));
  if (dropped.size === 0) return false;
  for (let messageIndex = conversation.messages.length - 1; messageIndex >= 0; messageIndex -= 1) {
    const message = conversation.messages[messageIndex]!;
    if (message.type === 'ai') {
      for (let segmentIndex = message.segments.length - 1; segmentIndex >= 0; segmentIndex -= 1) {
        if (dropped.has(message.segments[segmentIndex]!)) message.segments.splice(segmentIndex, 1);
      }
    }
    if (dropped.has(message) || (message.type === 'ai' && message.segments.length === 0)) conversation.messages.splice(messageIndex, 1);
  }
  return true;
};

/** The view's first shown turn: where an earlier page ends (DEC-015); `null` when no shown row has a turn. */
export const firstShownTurnId = (conversation: Conversation): string | null =>
  rowsWithUnits(conversation).find((row) => row.unit.startsWith('turn:'))?.unit.slice('turn:'.length) ?? null;

/** A row's identities: a user's message by its id, the agent's segments by theirs. */
const identitiesOf = (message: Row): string[] => {
  if (message.type === 'user') {
    return [message.messageId ? `user:${message.messageId}` : null, message.dedupeKey ? `dedupe:${message.dedupeKey}` : null]
      .filter((key): key is string => key !== null);
  }
  return message.segments.map(getRecentEventMonitorSegmentStableIdentity).filter((key): key is string => key !== null);
};

/**
 * Puts an earlier page's rows before the view's (C-4). A page ends at the view's first shown turn, so a row with no turn
 * that the view shows before that turn comes again: a row the view already shows (by its identity) is not added twice
 * (DEC-015). Answers how many rows were put first.
 */
export const putEarlierPageFirst = (view: Conversation, page: Conversation): number => {
  const shown = new Set(view.messages.flatMap(identitiesOf));
  const added: Row[] = [];
  for (const message of page.messages) {
    if (message.type === 'user') {
      if (!identitiesOf(message).some((key) => shown.has(key))) added.push(message);
      continue;
    }
    const segments = message.segments.filter((segment) => {
      const key = getRecentEventMonitorSegmentStableIdentity(segment);
      return key === null || !shown.has(key);
    });
    if (segments.length) added.push(segments.length === message.segments.length ? message : { ...message, segments } as AIMessage);
  }
  view.messages = [...added, ...view.messages];
  return added.length;
};
