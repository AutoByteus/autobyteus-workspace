// LM Studio stand-in for the switch journey. Real delegation and routing tools; only inference is local.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

export const startSwitchModel = async () => {
  const key = 'editor-820';
  const state = { key, model: '', failed: false, delegate: '', reason: 'The editor has capacity.' };
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: [{ key, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const { messages = [], tools } = JSON.parse(raw);
    const input = JSON.stringify(messages.findLast(m => m.role === 'user')?.content ?? '');
    const requestId = /Switch request (sw_\w+)\./.exec(input)?.[1];
    let call;
    if (tools?.length && messages.at(-1)?.role !== 'tool') {
      if (requestId) {
        call = ['submit_runtime_switch', { requestId, runtime: 'autobyteus', model: state.model, reason: state.reason }];
      } else if (state.delegate && input.includes('Assign this review')) {
        call = ['delegate_task', { recipient_address: state.delegate, description: 'Check the draft.' }];
        state.delegate = '';
      } else if (state.failed) {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Model service unavailable' } }));
        return;
      }
    }
    const delta = call ? { tool_calls: [{ index: 0, id: 'call-' + randomUUID(), type: 'function',
      function: { name: call[0], arguments: JSON.stringify(call[1]) } }] } : { content: 'Review complete.' };
    const event = (value, finish) => 'data: ' + JSON.stringify({ id: 'fixture', object: 'chat.completion.chunk', created: 1,
      model: key, choices: [{ index: 0, delta: value, finish_reason: finish }] }) + '\n\n';
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end(event({ role: 'assistant', ...delta }, null) + event({}, call ? 'tool_calls' : 'stop') + 'data: [DONE]\n\n');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return Object.assign(state, {
    origin: 'http://127.0.0.1:' + server.address().port,
    close() { server.closeAllConnections(); server.close(); },
  });
};
