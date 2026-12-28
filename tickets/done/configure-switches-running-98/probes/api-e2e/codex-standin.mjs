// A local stand-in for Codex's model provider (Responses API), for `live-host.mjs --codex-standin` (autobyteus-98).
// Codex is the real program: its app server, sessions, rollout files, shell tool and background terminals. Only the
// model is scripted. It is adapted from the stand-in of autobyteus-97.
//
// The newest user message holding a `Q<n>` marker says what the turn does:
//   "... in the background ... sh -c 'sleep N; echo M' ..."  start the command, leave it running, answer
//   "... in the foreground ... sh -c 'sleep N; echo M' ..."  run the command, wait for it to end, answer
//   "secret word" / "colour of the day" questions            answer only from what the request itself carries
//   "Reply with exactly: X"                                  answer X
// Round 3: the platform's notice to a stopped agent ("You were stopped because ...") is a turn of its own, answered RESUMED.
// Never a real key, never an outside request: it listens on 127.0.0.1 only.
import { createServer } from 'node:http';

const textOf = (content) => typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((part) => part?.text ?? '').join('') : '';
const MARKER = /(?:^|\n)(Q\d+)\b/g;
const COMMAND = /sh -c '(sleep \d+; echo [A-Za-z0-9_-]+)'/;
const STOPPED = 'You were stopped because your agent runtime or model was being changed';

/** The turn's message (the newest user item with a marker) and the tool outputs that came after it. */
const turnOf = (input) => {
  let at = -1;
  let text = '';
  input.forEach((item, index) => {
    if (item.role !== 'user') return;
    const value = textOf(item.content);
    if ([...value.matchAll(MARKER)].length || value.includes(STOPPED)) { at = index; text = value; }
  });
  const marker = text.includes(STOPPED) ? null : [...text.matchAll(MARKER)].at(-1)?.[1] ?? null;
  const own = marker ? text.slice(text.lastIndexOf(`${marker} `)) : text;
  const outputs = at < 0 ? [] : input.slice(at + 1).filter((item) => item.type === 'function_call_output' || item.type === 'custom_tool_call_output')
    .map((item) => typeof item.output === 'string' ? item.output : textOf(item.output) || JSON.stringify(item.output));
  return { marker, text, own, outputs };
};

const answerFor = (own, everything) => {
  const found = (pattern) => [...everything.matchAll(pattern)].at(-1)?.[1] ?? 'UNKNOWN';
  if (own.includes(STOPPED)) return 'RESUMED';
  if (/secret word/i.test(own) && !/secret word is/i.test(own)) return found(/secret word is ([A-Z]+)/gi);
  if (/colour of the day\?/i.test(own)) return found(/colour of the day is ([A-Z]+)/gi);
  const exact = own.match(/[Rr]eply with exactly:? ([A-Z][A-Z -]*[A-Z])(?![a-z])/);
  return exact ? exact[1] : 'READY';
};

export const startCodexStandin = async () => {
  const requests = [];
  let calls = 0;
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (req.method !== 'POST' || !req.url.split('?')[0].endsWith('/responses')) return res.writeHead(404).end();
    const body = JSON.parse(raw);
    const input = body.input ?? [];
    const turn = turnOf(input);
    const codeMode = input.some((each) => each.type === 'additional_tools'
      && (each.tools ?? []).some((space) => space.name === 'exec' || (space.tools ?? []).some((inner) => inner.name === 'exec')));
    const functionTools = (body.tools ?? []).map((tool) => tool.name).filter(Boolean);
    const command = turn.own.match(COMMAND)?.[1];
    const background = command ? /in the background/i.test(turn.own) : false;
    const last = turn.outputs.at(-1) ?? '';
    const cell = last.match(/running with cell ID (\S+)/i)?.[1];
    const session = last.match(/session ID (\d+)|"session_id":\s*(\d+)/i);
    // As a real provider does: no key, no answer. This is what a signed-out Codex meets.
    const authorized = /^Bearer sk-ab98-made-up/.test(req.headers.authorization ?? '');
    requests.push({ at: Date.now(), authorized, model: body.model, effort: body.reasoning?.effort ?? null, marker: turn.marker, codeMode,
      functionTools: functionTools.slice(0, 12), command: command ? (background ? 'background' : 'foreground') : null,
      outputs: turn.outputs.map((value) => value.slice(0, 300)), goOn: turn.text.includes(STOPPED), handOver: /\[System: runtime hand-over\]/.test(turn.text) });

    if (!authorized) {
      res.writeHead(401, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: { type: 'invalid_request_error', message: 'Missing bearer authentication in header' } }));
    }
    const responseId = `resp_${requests.length}`;
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    send('response.created', { response: { id: responseId } });

    let item = null;
    if (command) {
      const shell = JSON.stringify(`sh -c '${command}'`);
      const n = ++calls;
      if (turn.outputs.length === 0) {
        if (codeMode) {
          // A foreground command is waited for inside one script; a background one is left running after a short yield.
          const script = background
            ? `const r = await tools.exec_command({ cmd: ${shell}, yield_time_ms: 1000 });\ntext(JSON.stringify(r));`
            : `// @exec: {"yield_time_ms": 1000}\nlet r = await tools.exec_command({ cmd: ${shell}, yield_time_ms: 30000 });\nwhile (r.session_id !== undefined) r = await tools.write_stdin({ session_id: r.session_id, chars: "", yield_time_ms: 30000 });\ntext(JSON.stringify(r));`;
          item = { type: 'custom_tool_call', id: `ctc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'exec', input: script };
        } else {
          item = { type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'exec_command',
            arguments: JSON.stringify({ cmd: `sh -c '${command}'`, yield_time_ms: background ? 1000 : 30000 }) };
        }
      } else if (!background && cell) {
        item = { type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'wait',
          arguments: JSON.stringify({ cell_id: cell, yield_time_ms: 30000 }) };
      } else if (!background && !codeMode && session) {
        item = { type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'write_stdin',
          arguments: JSON.stringify({ session_id: Number(session[1] ?? session[2]), chars: '', yield_time_ms: 30000 }) };
      }
    }
    if (!item) {
      const everything = input.map((each) => textOf(each.content)).join('\n');
      const reply = command ? answerFor(turn.own.replace(/^[^]*?then /i, ''), everything) : answerFor(turn.own, everything);
      item = { type: 'message', id: `msg_${requests.length}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: reply, annotations: [] }] };
    }
    send('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress' } });
    if (item.type === 'message') send('response.output_text.delta', { item_id: item.id, output_index: 0, content_index: 0, delta: item.content[0].text });
    send('response.output_item.done', { output_index: 0, item });
    send('response.completed', { response: { id: responseId, usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } } });
    return res.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}/v1`,
    requests,
    close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
};
