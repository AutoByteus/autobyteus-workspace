// The plan's usage limits from a signed-in Grok 2.x. No session and no prompt: 0 tokens. Needs the user's permission (DEC-013).
// usage: env -i HOME="$HOME" USER="$USER" LOGNAME="$USER" PATH=/usr/bin:/bin GROK_DISABLE_AUTOUPDATER=1 node usage-limits-signed-in.mjs <grok>
// Text values are masked, except the ones that name a kind or a period. Never reads Grok's credential files itself.
import { spawn } from 'node:child_process'; import readline from 'node:readline';
const PLAIN = /^(kind|type|mode|period|unit|status|state|scope|window|interval)$/i;
const mask = (v, k = '') => Array.isArray(v) ? v.map(x => mask(x, k)) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, mask(x, n)]))
  : typeof v !== 'string' ? v : PLAIN.test(k) && /^[A-Za-z_-]{1,24}$/.test(v) ? v : /^\d{4}-\d\d-\d\dT/.test(v) ? '<iso time>' : `<text ${v.length}>`;
const c = spawn(process.argv[2], ['agent', '--no-leader', 'stdio'], { cwd: process.cwd(), stdio: ['pipe', 'pipe', 'pipe'] });
c.stderr.on('data', d => console.log('stderr', String(d).length, 'chars')); c.on('error', e => { console.log('spawn failed', e.code); process.exit(1); });
const send = m => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); const end = code => { c.kill(); setTimeout(() => process.exit(code), 300); };
readline.createInterface({ input: c.stdout }).on('line', l => { let m; try { m = JSON.parse(l); } catch { return; }
  if (m.method) { if (m.id !== undefined) send({ id: m.id, error: { code: -32601, message: 'not supported' } }); return; }
  if (m.id === 1) { console.log('initialize', m.error ? `error ${m.error.code}` : 'ok'); send({ id: 2, method: '_x.ai/account/usage', params: {} }); }
  // The raw text tells a whole number (0) from a fraction (0.0); JSON.parse does not.
  if (m.id === 2) { console.log('raw', (l.match(/"(usedPercent|resetsAtMs|usedCents|limitCents)":(null|[0-9.eE+-]+)/g) ?? []).map(x => x.replace(/(resetsAtMs":).*/, '$1<ms>')).join(' ')); console.log(m.error ? `ERROR ${m.error.code}` : 'ANSWER', JSON.stringify(m.error ? { message: String(m.error.message).slice(0, 120) } : mask(m.result), null, 1)); end(0); } });
send({ id: 1, method: 'initialize', params: { protocolVersion: 1, clientCapabilities: {} } });
setTimeout(() => { console.log('no answer in 30 s'); end(1); }, 30000);
