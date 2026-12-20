// usage: node acct.mjs <grok> <method>. Fake login + local stand-in for the login-side service. No account, no quota.
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const log = (...a) => console.log(...a); const BODY = process.env.BODY ? JSON.parse(process.env.BODY) : null;
const srv = http.createServer((q, r) => { const b = []; q.on('data', d => b.push(d)).on('end', () => {
  log(' HTTP', q.method, q.url, q.headers['content-type'] ?? '', 'auth', (q.headers.authorization ?? '-').slice(0, 14), Buffer.concat(b).toString('latin1').replace(/[^\x20-\x7e]/g, '.').slice(0, 160));
  const u = q.url; const j = (o, s = 200) => r.writeHead(s, { 'content-type': 'application/json' }).end(JSON.stringify(o));
  if (/models/.test(u)) return j({ object: 'list', data: [{ id: 'grok-4.7', object: 'model' }] });
  if (/billing|usage|credit/i.test(u)) return j(BODY ?? { config: { currentPeriod: { start: '2026-12-01T00:00:00Z', end: '2026-12-31T00:00:00Z' }, billingPeriodEnd: '2026-12-31T00:00:00Z', creditUsagePercent: 37.5 } });
  j({}, 404); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const token = [{ alg: 'none' }, { sub: 'fake', exp: 4102444800 }].map(o => Buffer.from(JSON.stringify(o)).toString('base64url')).join('.') + '.x';
const c = spawn(process.argv[2], ['agent', '--no-leader', 'stdio'], { cwd: process.cwd(), stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, GROK_AUTH_PROVIDER_ACCESS_TOKEN: token,
  GROK_CLI_CHAT_PROXY_BASE_URL: base + '/v1', GROK_XAI_API_BASE_URL: base + '/v1', GROK_MODELS_BASE_URL: base + '/v1', GROK_WS_URL: base.replace('http', 'ws'), GROK_WEB_BASE_URL: base } });
c.stderr.on('data', d => log('ERR', String(d).slice(0, 300)));
const send = m => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
readline.createInterface({ input: c.stdout }).on('line', l => { const m = JSON.parse(l); if (m.method) return;
  if (m.id === 1) { log('auth methods', JSON.stringify(m.result.authMethods?.map(a => a.id))); send({ id: 2, method: process.argv[3], params: {} }); }
  if (m.id === 2) { log('ANSWER', JSON.stringify(m.error ?? m.result).slice(0, 900)); c.kill(); process.exit(0); } });
send({ id: 1, method: 'initialize', params: { protocolVersion: 1, clientCapabilities: {} } });
setTimeout(() => { log('timeout'); c.kill(); process.exit(1); }, 25000);
