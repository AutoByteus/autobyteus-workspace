// IMP-01 | node IMP-01-first-conversation.mjs | 37759a4616, Darwin arm64, Node 22 | 2026-12-21
// E-20 negative control: first conversation on Work vs pre-existing empty sessions/.
// No sign-in, status, usage or sign-out. Local responder, synthetic data and throwaway HOME only.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import readline from 'node:readline';
import { once } from 'node:events';
import assert from 'node:assert/strict';

const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'first-conversation-'));
const server = http.createServer((req, res) => {
  req.resume();
  if (!req.url.endsWith('/responses')) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  const item = { type: 'message', id: 'm1', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: 'OK' }] };
  for (const event of [
    { type: 'response.created', response: { id: 'r1', status: 'in_progress' } },
    { type: 'response.output_item.done', output_index: 0, item },
    { type: 'response.completed', response: { id: 'r1', status: 'completed', output: [item],
        usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } },
  ]) res.write('event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n');
  res.end();
});
const bin = process.argv[2] ?? 'codex';
async function session(home, codexHome, cwd, resume) {
  const child = spawn(bin, ['app-server'], {
    cwd, env: { HOME: home, CODEX_HOME: codexHome, TMPDIR: scratch, PATH: process.env.PATH },
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const closed = once(child, 'close');
  const timeout = setTimeout(() => child.kill('SIGKILL'), 25000);
  const input = readline.createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const read = async accept => {
    for (;;) {
      const row = await input.next();
      assert(!row.done, 'app-server closed');
      const value = JSON.parse(row.value);
      if (accept(value)) return value;
    }
  };
  const send = msg => child.stdin.write(JSON.stringify(msg) + '\n');
  const call = (id, method, params) => { send({ id, method, params }); return read(r => r.id === id); };
  try {
    assert((await call(1, 'initialize', { clientInfo: { name: 'local_probe', version: '1' } })).result);
    send({ method: 'initialized', params: {} });
    if (resume) {
      const r = await call(2, 'thread/resume', { threadId: resume, cwd });
      return r.result?.thread?.id === resume ? 'found' :
        /not found|no rollout|does not exist/i.test(r.error?.message) ? 'not found' : 'other error';
    }
    const started = await call(2, 'thread/start', { cwd, ephemeral: false, sandbox: 'read-only', approvalPolicy: 'never' });
    const threadId = started.result.thread.id;
    assert((await call(3, 'turn/start', { threadId, input: [{ type: 'text', text: 'Reply OK.' }] })).result);
    const done = await read(r => r.method === 'turn/completed');
    assert.equal(done.params.turn.status, 'completed');
    return threadId;
  } finally {
    child.stdin.end();
    await closed;
    clearTimeout(timeout);
  }
}
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const prototype = await fs.readFile(new URL('data-contract-prototype/walk.mjs', import.meta.url), 'utf8');
  // Use only E-20's definitions, not its driver (which would check actual sign-ins).
  const cut = prototype.indexOf('const accounts = new RuntimeAccounts();');
  assert(cut > 0);
  const modulePath = path.join(scratch, 'folders.mjs');
  await fs.writeFile(modulePath, prototype.slice(0, cut)
    .replace('const HOME = os.homedir();', 'const HOME = new URL(import.meta.url).searchParams.get("home");')
    + '\nexport { RuntimeAccounts, strategies, root };');
  console.log(execFileSync(bin, ['--version'], { cwd: scratch, env: { PATH: process.env.PATH, HOME: scratch }, encoding: 'utf8' }).trim());
  for (const populated of [true, false]) {
    const home = await fs.mkdtemp(path.join(scratch, 'home-'));
    const store = path.join(home, '.codex');
    const cwd = path.join(home, 'workspace');
    await fs.mkdir(cwd);
    await fs.mkdir(store);
    if (populated) await fs.mkdir(path.join(store, 'sessions'));
    await fs.writeFile(path.join(store, 'config.toml'), `model = "gpt-5"
model_provider = "local_probe"
cli_auth_credentials_store = "file"
web_search = "disabled"
[model_providers.local_probe]
name = "Offline"
base_url = "http://127.0.0.1:${server.address().port}/v1"
wire_api = "responses"
requires_openai_auth = false
supports_websockets = false
[features]
apps = false
plugins = false
hooks = false
[analytics]
enabled = false
`);
    const { RuntimeAccounts, strategies, root } = await import(modulePath + '?home=' + encodeURIComponent(home));
    try {
      const kind = 'codex_app_server';
      const accounts = new RuntimeAccounts();
      const id = await accounts.add(kind, 'Work');
      await accounts.use(kind, id, true); // same simulated sign-in as E-20
      const work = (await accounts.activeEnv(kind)).CODEX_HOME;
      await strategies[kind].prepare(work); // DS-004
      const threadId = await session(home, work, cwd);
      const linked = (await fs.lstat(path.join(work, 'sessions'))).isSymbolicLink();
      const hasRollout = async directory => (await fs.readdir(path.join(directory, 'sessions'), {recursive: true})
        .catch(e => { if (e.code === 'ENOENT') return []; throw e; })).some(name => name.includes(threadId));
      assert(await hasRollout(work));
      await accounts.use(kind, 'default', true);
      const before = await session(home, store, cwd, threadId);
      await accounts.remove(kind, id);
      const after = await session(home, store, cwd, threadId);
      const preserved = await hasRollout(store);
      console.log(JSON.stringify({initialDefaultSessions: populated, workIsLink: linked, workTurn: 'completed',
        resumeOnDefault: before, resumeAfterRemove: after, rolloutPreserved: preserved }));
      if (!preserved || after !== 'found') process.exitCode = 1;
    } finally { await fs.rm(root, { recursive: true, force: true }); }
  }
} finally {
  server.close();
  await fs.rm(scratch, { recursive: true, force: true });
}
