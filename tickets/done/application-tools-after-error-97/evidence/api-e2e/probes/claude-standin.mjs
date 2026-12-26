// A local stand-in for Claude Code's model provider (Messages API) (autobyteus-97). Claude Code is the real one; only
// inference is scripted. The newest user text holding `AFT:<what>#<id>` says what the turn does:
//   record  call the application's tool, then answer
//   mend    answer 529 overloaded once (Claude Code retries by itself), then call the tool
//   refuse  answer HTTP 400 (the turn fails)
// Side requests without the application's tool (titles and the like) get a short text answer and are not counted.
import { createServer } from 'node:http';
import { TOOL } from './lib.mjs';

const blocksOf = (content) => typeof content === 'string' ? [{ type: 'text', text: content }] : content ?? [];
const turnOf = (messages) => {
  let at = -1;
  let match = null;
  messages.forEach((message, index) => {
    if (message.role !== 'user') return;
    const text = blocksOf(message.content).filter((block) => block.type === 'text').map((block) => block.text).join('\n');
    const found = [...text.matchAll(/AFT:(\w+)#([\w-]+)/g)].at(-1);
    if (found) { at = index; match = found; }
  });
  const outputs = at < 0 ? [] : messages.slice(at).flatMap((message) => blocksOf(message.content))
    .filter((block) => block.type === 'tool_result')
    .map((block) => typeof block.content === 'string' ? block.content : JSON.stringify(block.content));
  return { what: match?.[1], id: match?.[2], outputs };
};

export const startClaudeStandin = async () => {
  const requests = [];
  const retried = new Set();
  let calls = 0;
  const toolNames = new Set();
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const url = req.url.split('?')[0];
    const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.method === 'POST' && url.endsWith('/v1/messages/count_tokens')) return json(200, { input_tokens: 10 });
    if (req.method !== 'POST' || !url.endsWith('/v1/messages')) return json(404, { type: 'error', error: { type: 'not_found_error', message: 'no' } });
    const body = JSON.parse(raw);
    const tool = (body.tools ?? []).find((each) => each.name === TOOL || each.name.endsWith(`__${TOOL}`))?.name;
    if (tool) toolNames.add(tool);
    const { what, id, outputs } = tool ? turnOf(body.messages) : {};
    if (tool) requests.push({ what, id, outputs });
    if (what === 'refuse') return json(400, { type: 'error', error: { type: 'invalid_request_error', message: `The scripted provider refuses turn ${id}.` } });
    if (what === 'mend' && outputs.length === 0 && !retried.has(id)) {
      retried.add(id);
      return json(529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } });
    }
    const call = what && outputs.length === 0 && tool;
    const block = call ? { type: 'tool_use', id: `toolu_${++calls}`, name: tool, input: {} } : { type: 'text', text: '' };
    const delta = call ? { type: 'input_json_delta', partial_json: JSON.stringify({ note: id }) } : { type: 'text_delta', text: `done ${id ?? ''}` };
    const message = { id: `msg_${Date.now()}_${calls}`, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null,
      stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } };
    const stopReason = call ? 'tool_use' : 'end_turn';
    if (!body.stream) {
      return json(200, { ...message, stop_reason: stopReason,
        content: [call ? { ...block, input: { note: id } } : { type: 'text', text: delta.text }] });
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    send('message_start', { message });
    send('content_block_start', { index: 0, content_block: block });
    send('content_block_delta', { index: 0, delta });
    send('content_block_stop', { index: 0 });
    send('message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 5 } });
    send('message_stop', {});
    return res.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    requests,
    retried,
    toolNames,
    outputsOf: (id) => requests.filter((request) => request.id === id).flatMap((request) => request.outputs),
    close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
};
