// P-5: four documented ways to put a key before the sign-in of Grok 2.0.25, with a made-up key and a local server. None is used.
import http from 'node:http'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline';
const variant = async (name, make) => { const seen = []; const s = http.createServer((q, r) => { q.resume(); q.on('end', () => { seen.push(`${q.method} ${q.url.split('?')[0]} pass:${q.headers.authorization === 'Bearer made-up'}`); r.writeHead(400, { 'content-type': 'application/json' }).end('{"error":{"message":"local stop","type":"invalid_request_error"}}'); }); });
  await new Promise((a) => s.listen(0, '127.0.0.1', a)); const url = `http://127.0.0.1:${s.address().port}/v1`; const work = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ab888-v-'));
  const base = { PATH: process.env.PATH, HOME: process.env.HOME, USER: process.env.USER, LOGNAME: process.env.USER, TMPDIR: process.env.TMPDIR, GROK_FOLDER_TRUST: '0', XAI_API_KEY: 'made-up', GROK_XAI_API_BASE_URL: url };
  const c = spawn('grok', ['agent', '--no-leader', 'stdio'], { cwd: work, env: { ...base, ...make(url, work) }, stdio: ['pipe', 'pipe', 'pipe'] }); let n = 0, err = ''; c.stderr.on('data', (d) => err += d); const w = new Map();
  readline.createInterface({ input: c.stdout }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch { return; } if (m.id !== undefined && !m.method) w.get(m.id)?.(m); });
  const ask = (method, params) => new Promise((ok) => { const i = ++n; w.set(i, ok); setTimeout(() => ok({ timeout: method }), 25000).unref(); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
  const i = await ask('initialize', { protocolVersion: 1, clientCapabilities: {}, clientInfo: { name: 'x', version: '0' } }); let end = '';
  const x = await ask('session/new', { cwd: work, mcpServers: [] });
  if (!x.result) end = JSON.stringify(x).slice(0, 200); else { await ask('session/set_model', { sessionId: x.result.sessionId, modelId: 'grok-4.7' }); end = JSON.stringify(await ask('session/prompt', { sessionId: x.result.sessionId, prompt: [{ type: 'text', text: 'Say OK' }] })).slice(0, 200); }
  c.kill(); s.close(); s.closeAllConnections(); fs.rmSync(work, { recursive: true, force: true });
  return `\n${name}\n  auth: ${JSON.stringify(i.result?.authMethods?.map((a) => a.id))}\n  end: ${end}\n  local server: ${JSON.stringify([...new Set(seen)])}\n  session: ${x.result?.sessionId}\n  stderr: ${err.slice(0, 200)}`; };
const json = (v) => ({ GROK_CONFIG: JSON.stringify(v) });
console.log((await Promise.all([
  variant('model env_key', () => json({ model: { 'grok-4.7': { env_key: 'XAI_API_KEY' } } })),
  variant('model env_key + base_url', (u) => json({ model: { 'grok-4.7': { env_key: 'XAI_API_KEY', base_url: u } } })),
  variant('grok_com_config.preferred_method', () => json({ grok_com_config: { preferred_method: 'api_key' } })),
  variant('relay login token', () => ({ XAI_API_KEY: '', GROK_AUTH_PROVIDER_ACCESS_TOKEN: 'made-up' })),
])).join('\n')); process.exit(0);
