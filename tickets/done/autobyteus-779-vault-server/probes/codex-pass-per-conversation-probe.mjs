// C-1: can each Codex conversation of ONE app-server process carry its own bearer (a run's pass)?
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
  const child = spawn('codex', ['app-server', '-c', 'agents.enabled=false'], { env, cwd: home, stdio: ['pipe', 'pipe', 'pipe'] });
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
const provider = (pass) => ({
  modelProvider: 'autobyteus_relay',
  config: { 'model_providers.autobyteus_relay': { name: 'AutoByteus relay', base_url: base, experimental_bearer_token: pass, wire_api: 'responses' } },
});
const common = { model: 'gpt-5.5', cwd: home, approvalPolicy: 'never', sandbox: 'danger-full-access' };
try {
  const a = open();
  await a.request('initialize', { clientInfo: { name: 'ab779', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  const account = await a.request('account/read', {});
  const models = await a.request('model/list', {}).then((r) => r.data.length, (e) => e.message);
  const one = await a.request('thread/start', { ...common, ...provider('rp_ONE') });
  const two = await a.request('thread/start', { ...common, ...provider('rp_TWO') });
  console.log('signed in:', account.account, '| models without a sign-in:', models);
  console.log('turns:', await Promise.all([a.turn(one.thread.id, 'say first'), a.turn(two.thread.id, 'say second')]));
  console.log('again on the first:', await a.turn(one.thread.id, 'say third'));
  a.child.kill();
  const b = open();
  await b.request('initialize', { clientInfo: { name: 'ab779', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  await b.request('thread/resume', { threadId: one.thread.id, ...common, ...provider('rp_THREE') });
  console.log('resumed with another pass:', await b.turn(one.thread.id, 'say fourth'));
  b.child.kill();
  const c = open();
  await c.request('initialize', { clientInfo: { name: 'ab779', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  const known = { 'model_providers.autobyteus_relay': { name: 'AutoByteus relay', base_url: 'http://127.0.0.1:9/v1', wire_api: 'responses' } };
  for (const [what, modelProvider, config] of [['provider not defined', 'openai', null], ['provider defined, none named', null, known], ['provider defined, openai named', 'openai', known]]) {
    const r = await c.request('thread/resume', { threadId: two.thread.id, ...common, modelProvider, config }).catch((e) => ({ error: JSON.parse(e.message).data?.type }));
    console.log(`back to sign-in, ${what}:`, r.error ?? r.modelProvider);
  }
  // A conversation made with another provider (as a sign-in conversation is), continued with a run's pass.
  const other = await c.request('thread/start', { ...common, modelProvider: 'other', config: { 'model_providers.other': { name: 'Other', base_url: base.replace('openai', 'other'), experimental_bearer_token: 'rp_OTHER', wire_api: 'responses' } } });
  console.log('turn at the other provider:', await c.turn(other.thread.id, 'say other'));
  c.child.kill();
  const d = open();
  await d.request('initialize', { clientInfo: { name: 'ab779', title: null, version: '0' }, capabilities: { experimentalApi: true } });
  const p4 = provider('rp_FOUR');
  p4.config['model_providers.other'] = { name: 'Other', base_url: base.replace('openai', 'other'), wire_api: 'responses' };
  const r4 = await d.request('thread/resume', { threadId: other.thread.id, ...common, ...p4 }).catch((e) => ({ error: e.message }));
  console.log('continued with the pass, provider:', r4.error ?? r4.modelProvider);
  if (!r4.error) await d.turn(other.thread.id, 'say fifth');
  const fork = await d.request('thread/fork', { threadId: other.thread.id, ...common, ...provider('rp_FIVE') }).catch((e) => ({ error: e.message }));
  console.log('forked with the pass, provider:', fork.error ?? fork.modelProvider);
  if (!fork.error) await d.turn(fork.thread.id, 'say sixth');
  d.child.kill();
  for (const s of seen) console.log(s.path, s.bearer, s.last);
  await new Promise((r) => setTimeout(r, 1500));
  const holds = (p) => { try { return fs.readFileSync(p).includes('rp_'); } catch { return false; } };
  const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.isFile() && holds(p)) files.push(path.relative(home, p)); } };
  walk(home); console.log('files holding a pass:', files);
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally {
  server.close(); server.closeAllConnections();
  setTimeout(() => { fs.rmSync(home, { recursive: true, force: true }); process.exit(); }, 800);
}
