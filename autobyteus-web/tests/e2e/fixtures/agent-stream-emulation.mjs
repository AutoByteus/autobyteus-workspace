// An emulated `/ws/agent/<agentRunId>` for probes with no node (autobyteus-688 C-1, C-6), in the node's shapes
// (`autobyteus-server-ts/src/services/agent-streaming/agent-stream-handler.ts`, `agent-stream-snapshot.ts`):
// `CONNECTED`, then `AGENT_STREAM_SNAPSHOT` with the run's stored history as frames; a run or member the node cannot find
// is refused with `ERROR` `AGENT_NOT_FOUND` and close code 4004. A Team's or Org's member is named with its root
// (`?root_kind=…&root_run_id=…`); every opened stream is recorded with it.

/** One stored conversation entry: `{ role: 'user' | 'assistant', content, ts }` (ts in seconds). */
export const historyFramesOf = (agentRunId, entries) => {
  const frames = [];
  let turn = null;
  let turns = 0;
  let output = false;
  let lastAt = new Date(0).toISOString();
  const close = () => {
    if (turn) frames.push({ type: 'TURN_COMPLETED', payload: { turn_id: turn, reason: null, occurred_at: lastAt } });
    turn = null;
  };
  entries.forEach((entry, index) => {
    const occurredAt = new Date((entry.ts ?? 0) * 1000).toISOString();
    lastAt = occurredAt;
    if (!turn || (entry.role === 'user' && output)) {
      close();
      turns += 1;
      turn = `${agentRunId}-stored-turn-${turns}`;
      output = false;
      frames.push({ type: 'TURN_STARTED', payload: { turn_id: turn, occurred_at: occurredAt } });
    }
    const id = `${agentRunId}-stored-${index}`;
    if (entry.role === 'user') {
      frames.push({ type: 'USER_MESSAGE', payload: { turn_id: turn, message_id: id, dedupe_key: null, content: entry.content,
        context_file_paths: [], image_urls: [], sender_peer_node: null, occurred_at: occurredAt } });
      return;
    }
    output = true;
    frames.push({ type: 'SEGMENT_START', payload: { id, turn_id: turn, segment_type: 'text', metadata: null, occurred_at: occurredAt } });
    frames.push({ type: 'SEGMENT_CONTENT', payload: { id, turn_id: turn, segment_type: 'text', delta: entry.content, occurred_at: occurredAt } });
    frames.push({ type: 'SEGMENT_END', payload: { id, turn_id: turn, metadata: null, interrupted: false, reason: null, failed: false, error: null } });
  });
  close();
  return frames;
};

/** A stopped run's snapshot (no sequence, no input state), as the node sends it. */
export const storedSnapshot = (frames) => ({ type: 'AGENT_STREAM_SNAPSHOT',
  payload: { frames, earlier: null, input_state: null, base_sequence: 0, live_sequence_id: null } });

/**
 * Routes every `/ws/agent/<agentRunId>` socket of `page` to `serve({ socket, agentRunId, root, record })`, with `socket`
 * offering `connected()`, `snapshot(frames)`, `refuse()` and `drop()`; `serve` returning `'passthrough'` connects that
 * socket to the real node instead. Returns the list of opened streams (`{ agentRunId, root, path, openedAt, events[] }`),
 * in order (passed-through ones marked).
 */
export const routeAgentStreams = async (page, serve) => {
  const opened = [];
  await page.routeWebSocket(/\/ws\/agent\/[^/?]+(\?.*)?$/, (ws) => {
    const url = new URL(ws.url());
    const agentRunId = decodeURIComponent(url.pathname.split('/').pop());
    const rootKind = url.searchParams.get('root_kind');
    const root = rootKind ? { kind: rootKind, runId: url.searchParams.get('root_run_id') } : null;
    const record = { agentRunId, root, path: `${url.pathname}${url.search}`, openedAt: new Date().toISOString(), events: [] };
    opened.push(record);
    let closed = false;
    let passthrough = false;
    ws.onClose(() => { closed = true; if (!passthrough) record.events.push('closed-by-page'); });
    const send = (message) => { if (!closed) ws.send(JSON.stringify(message)); };
    const socket = {
      connected: () => { record.events.push('CONNECTED'); send({ type: 'CONNECTED', payload: { agent_id: agentRunId, session_id: `emulated-${opened.length}` } }); },
      snapshot: (frames) => { record.events.push('AGENT_STREAM_SNAPSHOT'); send(storedSnapshot(frames)); },
      refuse: () => {
        record.events.push('AGENT_NOT_FOUND');
        // As the node's createErrorMessage: a stream's own error carries the node's time (autobyteus-628 D-3).
        send({ type: 'ERROR', payload: { code: 'AGENT_NOT_FOUND', message: `Agent run '${agentRunId}' not found`,
          error_scope: null, error_effect: null, turn_id: null, occurred_at: new Date().toISOString() } });
        closed = true;
        ws.close({ code: 4004 });
      },
      // A lost connection (no refusal): the node went away under an open stream.
      drop: () => { record.events.push('dropped'); closed = true; ws.close({ code: 1011 }); },
      get closed() { return closed; },
    };
    record.socket = socket;
    if (serve({ socket, agentRunId, root, record }) === 'passthrough') {
      passthrough = true;
      record.events.push('passthrough');
      ws.connectToServer();
    }
  });
  return opened;
};

/** The opened streams without their sockets, for evidence. */
export const streamEvidence = (opened) => opened.map(({ socket: _socket, ...rest }) => ({ ...rest, events: [...rest.events] }));
