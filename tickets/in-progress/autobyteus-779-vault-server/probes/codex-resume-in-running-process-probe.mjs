// C-2 (after the architecture review's X-5): a conversation is continued while its app-server keeps running, with
// `thread/unsubscribe` before every resume: same key, other key, sign-in <-> key. The "sign-in" is Codex's own provider
// `openai` with a made-up API key login in the temporary home, pointed at the recorder.
// Temporary HOME and CODEX_HOME; a local recorder answers as the provider; no real key, no real call.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ab779-codex-'));
const seen = [];
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const texts = [...body.matchAll(/say (\w+)/g)].map((m) => m[1]);
    seen.push({ path: req.url, bearer: req.headers.authorization, last: texts.at(-1), status: 200 });
    const id = `resp_${seen.length}`;
    const item = { type: 'message', id: `msg_${seen.length}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'ok', annotations: [] }] };
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const e of [
      { type: 'response.created', response: { id } },
      { type: 'response.output_item.done', output_index: 0, item },
      { type: 'response.completed', response: { id, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } },
    ]) res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    res.end();
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/relay/openai/v1`;
const env = { ...process.env, HOME: home, CODEX_HOME: home };
delete env.OPENAI_API_KEY; delete env.CODEX_API_KEY;

const open = () => {
  const child = spawn('codex', ['app-server', '-c', 'agents.enabled=false', '-c', `openai_base_url="${base}"`], { env, cwd: home, stdio: ['pipe', 'pipe', 'pipe'] });
  let n = 0; const waiting = new Map(); const turns = new Map(); let err = '';
  child.stderr.on('data', (c) => { err += c; });
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const m = JSON.parse(line);
    if (m.id !== undefined && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.reject(new Error(JSON.stringify(m.error))) : w.resolve(m.result); }
    if (m.method === 'turn/completed') turns.get(m.params.threadId)?.(m.params.turn);
  });
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = ++n; waiting.set(id, { resolve, reject });
    child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
    setTimeout(() => reject(new Error(`timeout ${method} ${err.slice(-400)}`)), 20000).unref();
  });
  const turn = async (threadId, text) => {
    const done = new Promise((r) => turns.set(threadId, r));
    await request('turn/start', { threadId, input: [{ type: 'text', text }] });
    return (await Promise.race([done, new Promise((r) => setTimeout(() => r({ status: 'timeout' }), 20000).unref())])).status;
  };
  return { child, request, turn };
};
const key = (name, pass) => ({ modelProvider: name, config: { [`model_providers.${name}`]: { name, base_url: base, experimental_bearer_token: pass, wire_api: 'responses' } } });
const signIn = { modelProvider: null, config: null };
const common = { model: 'gpt-5.5', cwd: home, approvalPolicy: 'never', sandbox: 'danger-full-access' };
try {
  const a = open();
  await a.request('initialize', { clientInfo: { name: 'ab779', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  await a.request('account/login/start', { type: 'apiKey', apiKey: 'sk-made-up-login' });
  const start = async (label, p) => { const t = await a.request('thread/start', { ...common, ...p }); console.log(`start ${label}:`, t.modelProvider, await a.turn(t.thread.id, `say ${label}`)); return t.thread.id; };
  const go = async (label, id, p, unsubscribe = true) => {
    const u = unsubscribe ? (await a.request('thread/unsubscribe', { threadId: id }).catch((e) => ({ error: e.message }))) : 'none';
    const r = await a.request('thread/resume', { threadId: id, ...common, ...p }).catch((e) => ({ error: e.message }));
    console.log(`${label}: unsubscribe ${JSON.stringify(u)} ->`, r.error ?? `${r.modelProvider} ${await a.turn(id, `say ${label}`)}`);
  };
  const other = await start('neighbour', key('key_a', 'rp_neighbour'));
  const k = await start('keyed', key('key_a', 'rp_1'));
  await go('sameKeyLoaded', k, key('key_a', 'rp_2'), false); // keeps rp_1
  await go('sameKey', k, key('key_a', 'rp_3'));
  await go('otherKey', k, key('key_b', 'rp_4')); // refused
  await go('sameKeyNotLoaded', k, key('key_a', 'rp_5'));
  await go('keyToSignInNamed', k, { modelProvider: 'openai', config: null }); // refused
  await go('keyAgain', k, key('key_a', 'rp_6'));
  await go('keyToSignInNull', k, signIn); // no name: keeps the key's route
  const s = await start('signedIn', signIn);
  await go('signInSameNamed', s, { modelProvider: 'openai', config: null });
  await go('signInToKeyLoaded', s, key('key_a', 'rp_7'), false); // keeps the sign-in
  await go('signInToKey', s, key('key_a', 'rp_8')); // refused
  const n = await start('signInStartedNamed', { modelProvider: 'openai', config: null });
  await go('signInNull', n, signIn);
  console.log('neighbour still works:', await a.turn(other, 'say neighbourLater'));
  a.child.kill();
  for (const r of seen) console.log(r.bearer, r.last);
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally {
  server.close(); server.closeAllConnections();
  setTimeout(() => { fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }); process.exit(); }, 1000);
}
