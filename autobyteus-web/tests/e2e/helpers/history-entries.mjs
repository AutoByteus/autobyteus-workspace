// autobyteus-688 DEC-014: the one read of a run's stored history is frames (`agentRunHistoryPage`, the agent stream
// snapshot). Probes that check what a run stored read its window and turn the frames into entries, one per stored row,
// in order (the server tests' `tests/helpers/history-entries.ts` does the same):
//
//   message (role user):            the input's row: content, messageId, turnId, fileAttachments
//   inter_agent_message (role user): an agent's message: content, senderAgentRunId, messageId
//   message (role assistant):       the agent's text: content, turnId
//   reasoning:                      the agent's reasoning: content, turnId
//   tool_call:                      a call with its outcome: invocationId, toolName, toolArgs, toolResult, toolError, toolStatus
//   system_task_notification:       a notice: content, senderId, messageId
//
// Turn, compaction, instruction and log frames are not rows and give no entry.

const TOOL_OUTCOMES = {
  TOOL_EXECUTION_SUCCEEDED: { status: 'success', field: 'result' },
  TOOL_EXECUTION_FAILED: { status: 'error', field: 'error' },
  TOOL_DENIED: { status: 'denied', field: 'reason' },
  TOOL_EXECUTION_INTERRUPTED: { status: 'interrupted', field: 'reason' },
};

export const historyEntriesOfFrames = (frames) => {
  const entries = [];
  const segments = new Map();
  const tools = new Map();
  for (const { type, payload } of frames ?? []) {
    if (type === 'USER_MESSAGE') {
      entries.push({ kind: 'message', role: 'user', content: payload.content, messageId: payload.message_id, turnId: payload.turn_id ?? null,
        fileAttachments: (payload.context_file_paths ?? []).map((file) => ({ uri: file.uri, fileType: file.file_type, fileName: file.file_name ?? null })) });
    } else if (type === 'INTER_AGENT_MESSAGE') {
      entries.push({ kind: 'inter_agent_message', role: 'user', content: payload.content, senderAgentRunId: payload.sender_agent_id,
        messageId: payload.message_id ?? null });
    } else if (type === 'SEGMENT_START' && (payload.segment_type === 'text' || payload.segment_type === 'reasoning')) {
      const entry = payload.segment_type === 'reasoning'
        ? { kind: 'reasoning', role: null, content: '', turnId: payload.turn_id }
        : { kind: 'message', role: 'assistant', content: '', turnId: payload.turn_id };
      segments.set(String(payload.id), entry);
      entries.push(entry);
    } else if (type === 'SEGMENT_CONTENT') {
      const entry = segments.get(String(payload.id));
      if (entry) entry.content += payload.delta ?? '';
    } else if (type === 'TOOL_EXECUTION_STARTED') {
      const entry = { kind: 'tool_call', role: null, content: null, invocationId: payload.invocation_id, toolName: payload.tool_name,
        toolArgs: payload.arguments ?? null, toolResult: null, toolError: null, toolStatus: 'executing', turnId: payload.turn_id ?? null };
      tools.set(String(payload.invocation_id), entry);
      entries.push(entry);
    } else if (TOOL_OUTCOMES[type]) {
      const entry = tools.get(String(payload.invocation_id));
      if (!entry) continue;
      const outcome = TOOL_OUTCOMES[type];
      entry.toolStatus = outcome.status;
      // Every outcome that stored a result carries it (autobyteus-688 F-API-4); a call that did not succeed, its error or reason.
      entry.toolResult = payload.result ?? null;
      if (outcome.field !== 'result') entry.toolError = payload[outcome.field] ?? null;
    } else if (type === 'SYSTEM_TASK_NOTIFICATION') {
      entries.push({ kind: 'system_task_notification', role: null, content: payload.content, senderId: payload.sender_id,
        messageId: payload.message_id ?? null });
    }
  }
  return entries;
};

/** A run's stored window (autobyteus-688 C-4, C-5): `agentRunHistoryPage` with no cursor. `root` names a member's Team or Org. */
export const HISTORY_WINDOW_QUERY = 'query($a:String!,$r:AgentRunHistoryRoot){agentRunHistoryPage(agentRunId:$a,root:$r){frames earlier}}';

/** A run's stored window as a view reads it: its entries and its cursor (`earlier`: `null` when nothing lies before). */
export const storedWindow = async (gql, agentRunId, root = null) => {
  const read = (await gql(HISTORY_WINDOW_QUERY, { a: agentRunId, r: root })).agentRunHistoryPage;
  return { entries: historyEntriesOfFrames(read?.frames), earlier: read?.earlier ?? null };
};

/** A run's stored window as entries. */
export const storedWindowEntries = async (gql, agentRunId, root = null) => (await storedWindow(gql, agentRunId, root)).entries;
