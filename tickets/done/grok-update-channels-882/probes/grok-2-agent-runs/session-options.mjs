// usage: node options.mjs <grok> <cwd> '<json: {model?, load?, set:[[configId,value]...]}>'. What Grok does with session option values
// it does not offer: an unknown model, an effort the model does not list, an effort for a model without efforts. Local stand-in, no account.
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const [exe, cwd, json] = process.argv.slice(2); const plan = JSON.parse(json); const log = (...a) => console.log(...a);
const models = [{ id: 'grok-4.7', efforts: ['low', 'high'] }, { id: 'grok-4.5', efforts: ['low', 'medium', 'high'] }, { id: 'grok-plain', efforts: null }];
const srv = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { let m = {}; try { m = JSON.parse(b); } catch {}
  if (q.method === 'GET') return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: models.map(({ id, efforts }) => ({ id, object: 'model', name: id, context_window: 256000, api_backend: 'responses', supports_reasoning_effort: !!efforts, ...(efforts ? { reasoning_effort: 'high', reasoning_efforts: efforts.map(e => ({ id: e, value: e, label: e, default: e === 'high' })) } : {}) })) }));
  if ((m.tools ?? []).length > 3) log('  REQUEST model', m.model, 'rules', b.split('RULEMARK').length - 1, 'reasoning', JSON.stringify(m.reasoning ?? m.reasoning_effort ?? null));
  r.writeHead(400, { 'content-type': 'application/json' }).end('{"error":{"message":"stop here"}}'); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const c = spawn(exe, ['agent', '--no-leader', ...(plan.model ? ['--model', plan.model] : []), 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, GROK_XAI_API_BASE_URL: `http://127.0.0.1:${srv.address().port}/v1` } });
const errs = []; c.stderr.on('data', d => errs.push(String(d).trim().slice(0, 200)));
let n = 0; const waiting = new Map(); const ask = (method, params) => new Promise(res => { const id = ++n; waiting.set(id, res); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
readline.createInterface({ input: c.stdout }).on('line', l => { const m = JSON.parse(l); if (!m.method && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
const brief = (o) => JSON.stringify((o ?? []).map(x => [x.id, x.currentValue, x.options?.map(v => v.value).join('|')]));
setTimeout(() => { log('  timeout'); c.kill(); process.exit(1); }, 25000).unref();
await ask('initialize', { protocolVersion: 1, clientCapabilities: {} });
const open = await ask(plan.load ? 'session/load' : 'session/new', { ...(plan.load ? { sessionId: plan.load } : {}), cwd, mcpServers: [], _meta: { rules: 'RULEMARK', yoloMode: true } });
const sessionId = plan.load ?? open.result?.sessionId; log('  opened', open.error ? JSON.stringify(open.error) : brief(open.result?.configOptions)); log('SID', sessionId);
for (const [configId, value] of plan.set ?? []) { const a = await ask('session/set_config_option', { sessionId, configId, value }); log('  set', configId, value, '->', a.error ? JSON.stringify(a.error).slice(0, 300) : brief(a.result?.configOptions)); }
await ask('session/prompt', { sessionId, prompt: [{ type: 'text', text: 'hi' }] }); if (errs.length) log('  stderr', errs.join(' ').slice(0, 300));
c.kill(); setTimeout(() => process.exit(0), 200);
