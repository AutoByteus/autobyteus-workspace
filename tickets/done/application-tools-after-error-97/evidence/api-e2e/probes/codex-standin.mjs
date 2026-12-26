// A local stand-in for Codex's model provider (Responses API) and a recorder in front of the real Codex CLI
// (autobyteus-97). Codex is the real one; only inference is scripted. The newest user message holding `AFT:<what>#<id>`
// says what the turn does:
//   record  call the application's tool, then answer
//   mend    drop the answer stream once (Codex reconnects by itself), then call the tool
//   refuse  answer HTTP 400 (the turn fails)
//   limit   answer HTTP 429 usage_limit_reached (the turn fails)
//   hold    wait for release(id), then call the tool
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { TOOL } from './lib.mjs';

const textOf = (content) => typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((part) => part?.text ?? '').join('') : '';

/** The turn's directive and the tool outputs that came after its message. */
const turnOf = (input) => {
  let at = -1;
  let match = null;
  input.forEach((item, index) => {
    if (item.role !== 'user') return;
    const found = [...textOf(item.content).matchAll(/AFT:(\w+)#([\w-]+)/g)].at(-1);
    if (found) { at = index; match = found; }
  });
  const outputs = at < 0 ? [] : input.slice(at + 1).filter((item) => item.type === 'function_call_output' || item.type === 'custom_tool_call_output')
    .map((item) => typeof item.output === 'string' ? item.output : JSON.stringify(item.output));
  return { what: match?.[1], id: match?.[2], outputs };
};

const toolRef = (tools) => {
  for (const tool of tools ?? []) {
    if (tool.name === TOOL || String(tool.name ?? '').endsWith(`__${TOOL}`)) return { name: tool.name };
    const inner = (tool.tools ?? []).find((each) => String(each.name ?? '').includes(TOOL));
    if (inner) return { name: inner.name, namespace: tool.name };
  }
  return null;
};

/** What a code-mode model writes: find the application's tool among the nested tools Codex lists, then call it. */
const codeModeCall = (id) => [
  `const name = ALL_TOOLS.map((each) => each.name).find((each) => each.includes('${TOOL}'));`,
  `text(name ? JSON.stringify(await tools[name](${JSON.stringify({ note: id })})) : 'NO APPLICATION TOOL among ' + ALL_TOOLS.map((each) => each.name).join(','));`,
].join('\n');

export const startCodexStandin = async ({ dumpFile } = {}) => {
  const requests = [];
  const dropped = new Set();
  const holding = new Map();
  let calls = 0;
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (req.method !== 'POST' || !req.url.split('?')[0].endsWith('/responses')) return res.writeHead(404).end();
    const body = JSON.parse(raw);
    const { what, id, outputs } = turnOf(body.input ?? []);
    requests.push({ what, id, outputs });
    // Codex 0.180 with a code-mode model sends its tools inside the input and calls them from JavaScript (`exec`).
    const codeMode = (body.input ?? []).some((each) => each.type === 'additional_tools'
      && (each.tools ?? []).some((space) => (space.tools ?? []).some((inner) => inner.name === 'exec')));
    const tool = codeMode ? { name: 'exec' } : toolRef(body.tools);
    if (dumpFile && requests.length === 1) fs.writeFileSync(dumpFile, JSON.stringify({ codeMode, tool }));
    const refuse = (status, error) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error })); };
    if (what === 'refuse') return refuse(400, { type: 'invalid_request_error', message: `The scripted provider refuses turn ${id}.` });
    if (what === 'limit') return refuse(429, { type: 'usage_limit_reached', message: 'The usage limit has been reached', resets_in_seconds: 3600 });
    const responseId = `resp_${requests.length}`;
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    send('response.created', { response: { id: responseId } });
    if (what === 'mend' && outputs.length === 0 && !dropped.has(id)) {
      dropped.add(id);
      // The connection is lost in the middle of the answer.
      setTimeout(() => res.destroy(), 50);
      return undefined;
    }
    if (what === 'hold' && outputs.length === 0) await new Promise((resolve) => holding.set(id, resolve));
    const n = what && outputs.length === 0 && tool ? ++calls : 0;
    const item = n
      ? codeMode
        ? { type: 'custom_tool_call', id: `ctc_${n}`, call_id: `call_${n}`, status: 'completed', name: 'exec',
          input: codeModeCall(id) }
        : { type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, status: 'completed', ...tool, arguments: JSON.stringify({ note: id }) }
      : { type: 'message', id: `msg_${requests.length}`, role: 'assistant', status: 'completed',
        content: [{ type: 'output_text', text: `done ${id ?? ''}`, annotations: [] }] };
    send('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress' } });
    if (item.type === 'message') send('response.output_text.delta', { item_id: item.id, output_index: 0, content_index: 0, delta: item.content[0].text });
    send('response.output_item.done', { output_index: 0, item });
    send('response.completed', { response: { id: responseId, usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } } });
    return res.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/v1`;
  return {
    url,
    requests,
    holding,
    dropped,
    /** Every tool output the provider was sent for the turn of `id`. */
    outputsOf: (id) => requests.filter((request) => request.id === id).flatMap((request) => request.outputs),
    close: () => { for (const release of holding.values()) release(); server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
};

/** A throwaway CODEX_HOME that points the real CLI at the stand-in, and a recorder of what the CLI reports. */
export const prepareCodex = ({ folder, providerUrl, realCodex }) => {
  const home = path.join(folder, 'codex-home');
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(home, 'config.toml'), [
    'model = "gpt-6.1-terra"', 'model_provider = "standin"', 'check_for_update_on_startup = false', '',
    '[model_providers.standin]', 'name = "standin"', `base_url = "${providerUrl}"`, 'wire_api = "responses"',
    'request_max_retries = 0', 'stream_max_retries = 5', '',
    '[analytics]', 'enabled = false', '',
  ].join('\n'));
  const record = path.join(folder, 'codex-notices.jsonl');
  const recorder = path.join(folder, 'codex-recorder.cjs');
  fs.writeFileSync(recorder, `#!${process.execPath}
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const child = spawn(${JSON.stringify(realCodex)}, process.argv.slice(2), { stdio: ['pipe', 'pipe', 'inherit'] });
process.stdin.pipe(child.stdin);
let rest = '';
child.stdout.on('data', (chunk) => {
  process.stdout.write(chunk);
  const lines = (rest + chunk).split('\\n');
  rest = lines.pop();
  for (const line of lines) {
    if (/"method":"(error|turn\\/completed|turn\\/started|thread\\/status\\/changed)"/.test(line)) {
      fs.appendFileSync(${JSON.stringify(record)}, JSON.stringify({ at: Date.now(), pid: child.pid, line: JSON.parse(line) }) + '\\n');
    }
  }
});
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => child.kill(signal));
child.on('exit', (code, signal) => process.exit(signal ? 1 : code ?? 0));
`, { mode: 0o755 });
  return {
    home,
    recorder,
    /** The notices Codex sent since `since`, shortened to what an error says. */
    notices(since = 0) {
      if (!fs.existsSync(record)) return [];
      return fs.readFileSync(record, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)).filter((row) => row.at >= since)
        .map((row) => {
          const params = row.line.params ?? {};
          return { method: row.line.method, willRetry: params.willRetry, message: params.error?.message ?? params.turn?.error?.message,
            info: params.error?.codexErrorInfo ?? params.turn?.error?.codexErrorInfo, turnStatus: params.turn?.status,
            threadStatus: params.status?.type, pid: row.pid };
        });
    },
  };
};
