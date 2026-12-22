// Who is signed in, over the ACP extension. Invented accounts only, so values are printed.
import { spawn } from 'node:child_process'; const auth = process.argv[2] === 'authenticate';
const p = spawn('/h/.grok/bin/grok', ['agent', '--no-leader', 'stdio'], { env: process.env, stdio: ['pipe', 'pipe', 'ignore'] }); const t = Date.now();
const send = (id, method, params) => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); let buf = '';
const show = (r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length) && typeof v !== 'boolean')));
p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let m; try { m = JSON.parse(l) } catch { continue }
  if (m.id === 1) { const ids = m.result.authMethods?.map((a) => a.id); console.log('  methods', ids, 'default', m.result._meta?.defaultAuthMethodId); if (auth && ids.includes('cached_token')) send(2, 'authenticate', { methodId: 'cached_token' }); else send(3, '_x.ai/auth/info', {}) }
  if (m.id === 2) { console.log('  authenticate', m.error ? 'error ' + JSON.stringify(m.error).slice(0, 200) : 'ok'); send(3, '_x.ai/auth/info', {}) }
  if (m.id === 3) { console.log('  info', m.error ? JSON.stringify(m.error) : show(m.result), Date.now() - t, 'ms'); p.kill() } } });
send(1, 'initialize', { protocolVersion: 1, clientCapabilities: {} }); setTimeout(() => { console.log('  time-out'); p.kill('SIGKILL') }, 9000).unref(); p.on('exit', () => process.exit(0));
