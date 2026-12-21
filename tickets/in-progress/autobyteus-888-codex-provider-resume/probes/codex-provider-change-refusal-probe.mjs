// P-1: what Codex answers when a conversation of its built-in `openai` provider (a sign-in) is resumed with a key's
// provider name, key to another key, and key back to no name. Temporary HOME; a local recorder answers; no real key or call.
// Run: node codex-provider-change-refusal-probe.mjs
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ab888-codex-'));
fs.writeFileSync(path.join(home, 'auth.json'), JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: 'sk-synthetic' }));
const seen = [];
const server = http.createServer((req, res) => {
  req.resume(); req.on('end', () => {
    seen.push(req.url);
    const id = `resp_${seen.length}`;
    const item = { type: 'message', id: `msg_${seen.length}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'ok', annotations: [] }] };
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const e of [{ type: 'response.created', response: { id } }, { type: 'response.output_item.done', output_index: 0, item },
      { type: 'response.completed', response: { id, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }]) res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    res.end();
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const root = `http://127.0.0.1:${server.address().port}`;
const env = { PATH: process.env.PATH, HOME: home, CODEX_HOME: home, TMPDIR: os.tmpdir() };
console.log('codex:', execFileSync('codex', ['--version'], { env }).toString().trim());

const open = async () => {
  const child = spawn('codex', ['app-server', '-c', 'agents.enabled=false', '-c', `openai_base_url="${root}/builtin/v1"`], { env, cwd: home, stdio: ['pipe', 'pipe', 'ignore'] });
  let n = 0; const waiting = new Map(); const turns = new Map();
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const m = JSON.parse(line);
    if (m.id !== undefined && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); w(m); }
    if (m.method === 'turn/completed') turns.get(m.params.threadId)?.(m.params.turn);
  });
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = ++n; waiting.set(id, resolve);
    child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
    setTimeout(() => reject(new Error(`timeout ${method}`)), 20000).unref();
  });
  const turn = async (threadId) => {
    const done = new Promise((r) => turns.set(threadId, r));
    await request('turn/start', { threadId, input: [{ type: 'text', text: 'hello' }] });
    return (await Promise.race([done, new Promise((r) => setTimeout(() => r({ status: 'timeout' }), 20000).unref())])).status;
  };
  await request('initialize', { clientInfo: { name: 'ab888', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  return { child, request, turn };
};
const common = { model: 'gpt-5.5', cwd: home, approvalPolicy: 'never', sandbox: 'read-only' };
const key = (id) => ({ modelProvider: `autobyteus_key_${id}`, config: { [`model_providers.autobyteus_key_${id}`]: { name: 'AutoByteus', base_url: `${root}/${id}/v1`, experimental_bearer_token: `rp_${id}`, wire_api: 'responses' } } });
try {
  const a = await open();
  const signIn = (await a.request('thread/start', { ...common, modelProvider: null, config: null })).result;
  const onKey = (await a.request('thread/start', { ...common, ...key('aaa') })).result;
  console.log('started on:', signIn.modelProvider, onKey.modelProvider, '| turns:', await a.turn(signIn.thread.id), await a.turn(onKey.thread.id));
  a.child.kill();
  for (const [what, threadId, fields] of [
    ['sign-in -> key', signIn.thread.id, key('aaa')],
    ['key -> another key', onKey.thread.id, key('bbb')],
    ['key -> sign-in', onKey.thread.id, { modelProvider: null, config: null }],
    ['same key again', onKey.thread.id, key('aaa')],
    ['sign-in again', signIn.thread.id, { modelProvider: null, config: null }],
  ]) {
    const p = await open(); // a fresh app-server, as after a restart of the run
    const before = seen.length;
    const answer = await p.request('thread/resume', { threadId, ...common, ...fields });
    console.log(`${what}:`, JSON.stringify(answer.error ?? { modelProvider: answer.result.modelProvider }), '| provider calls:', seen.length - before);
    p.child.kill();
  }
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally {
  server.close(); server.closeAllConnections();
  setTimeout(() => { fs.rmSync(home, { recursive: true, force: true }); process.exit(); }, 500);
}
