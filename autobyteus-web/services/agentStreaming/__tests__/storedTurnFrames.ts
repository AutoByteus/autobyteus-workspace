/**
 * A stored turn as the node's history frames give it in a snapshot (autobyteus-688 C-1, C-2): its start, the input's
 * row, the agent's answer, its completion. For specs that need a run's stored window.
 */
export const storedTurnFrames = (input: Readonly<{
  turnId: string;
  userText: string;
  messageId?: string;
  assistantText?: string;
  at?: string;
}>): Array<{ type: string; payload: Record<string, unknown> }> => {
  const at = input.at ?? '2026-11-23T16:55:09.697Z';
  const turn = input.turnId;
  const answer = input.assistantText;
  return [
    { type: 'TURN_STARTED', payload: { turn_id: turn, occurred_at: at } },
    { type: 'USER_MESSAGE', payload: { turn_id: turn, message_id: input.messageId ?? `${turn}-input`, dedupe_key: input.messageId ?? null,
      content: input.userText, context_file_paths: [], image_urls: [], sender_peer_node: null, occurred_at: at } },
    ...(answer === undefined ? [] : [
      { type: 'SEGMENT_START', payload: { id: `${turn}-text`, turn_id: turn, segment_type: 'text', occurred_at: at } },
      { type: 'SEGMENT_CONTENT', payload: { id: `${turn}-text`, turn_id: turn, segment_type: 'text', delta: answer, occurred_at: at } },
      { type: 'SEGMENT_END', payload: { id: `${turn}-text`, turn_id: turn } },
    ]),
    { type: 'TURN_COMPLETED', payload: { turn_id: turn, occurred_at: at } },
  ];
};
