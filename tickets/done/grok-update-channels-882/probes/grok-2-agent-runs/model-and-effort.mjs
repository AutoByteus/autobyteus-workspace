// usage: node effort.mjs <grok> <cwd>. Which model and effort reach the model: launch arguments, config options, session/set_model, meta.
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const log = (...a) => console.log(...a); const MODE = process.env.MODE ?? 'args'; const MODEL = process.env.MODEL ?? 'grok-4.5';
const srv = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { let m = {}; try { m = JSON.parse(b); } catch {}
  if (q.method === 'GET') return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: ['grok-4.7', 'grok-4.5'].map(id => ({ id, object: 'model', name: id, context_window: 256000, supports_reasoning_effort: true, reasoning_effort: 'high', reasoning_efforts: [{ id: 'low', value: 'low', label: 'Low' }, { id: 'high', value: 'high', label: 'High', default: true }], api_backend: 'responses' })) }));
  if ((m.tools ?? []).length > 3) log('REQUEST', q.url, 'model', m.model, 'reasoning', JSON.stringify(m.reasoning ?? m.reasoning_effort ?? null));
  r.writeHead(400, { 'content-type': 'application/json' }).end('{"error":{"message":"stop here"}}'); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const args = ['agent', '--no-leader', ...(MODE === 'none' ? [] : ['--model', MODEL]), ...(MODE === 'args' ? ['--reasoning-effort', 'low'] : []), 'stdio'];
const c = spawn(process.argv[2], args, { cwd: process.argv[3], stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, GROK_XAI_API_BASE_URL: `http://127.0.0.1:${srv.address().port}/v1` } });
c.stderr.on('data', d => log('ERR', String(d).trim().slice(0, 200)));
const send = m => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); let sid;
const prompt = () => send({ id: 9, method: 'session/prompt', params: { sessionId: sid, prompt: [{ type: 'text', text: 'hi' }] } });
readline.createInterface({ input: c.stdout }).on('line', l => { const m = JSON.parse(l); if (m.method) { if (/model/.test(m.method) || /config_option|model/.test(m.params?.update?.sessionUpdate ?? '')) log('NOTE', m.method, JSON.stringify(m.params).slice(0, 300)); return; }
  if (m.id === 1) { if (process.env.SHOW) log('modelState', JSON.stringify(m.result._meta?.modelState ?? null).slice(0, 1800)); send({ id: 2, method: process.env.LOAD ? 'session/load' : 'session/new', params: { ...(process.env.LOAD ? { sessionId: process.env.LOAD } : {}), cwd: process.argv[3], mcpServers: [], _meta: { rules: 'x', yoloMode: true, ...(MODE === 'meta' ? { reasoningEffort: 'low', modelId: MODEL } : {}) } } }); }
  if (m.id === 2) { sid = m.result?.sessionId ?? process.env.LOAD; log('SID', sid); log('CURRENT', JSON.stringify((m.result?.configOptions ?? []).map(o => [o.id, o.currentValue]))); log('session/new', JSON.stringify(m.error ?? { configOptions: m.result.configOptions, models: m.result.models, modes: m.result.modes, meta: m.result._meta }).slice(0, process.env.SHOW ? 2600 : 200));
    if (MODE === 'setmodel') return send({ id: 3, method: 'session/set_model', params: { sessionId: sid, modelId: MODEL, _meta: { reasoningEffort: 'low' } } });
    if (MODE === 'config') return send({ id: 3, method: 'session/set_config_option', params: { sessionId: sid, configId: process.env.CONFIG ?? 'reasoning_effort', value: 'low' } }); prompt(); }
  if (m.id === 3) { log('set', JSON.stringify(m.error ?? m.result).slice(0, 700)); prompt(); }
  if (m.id === 9) { c.kill(); setTimeout(() => process.exit(0), 200); } });
send({ id: 1, method: 'initialize', params: { protocolVersion: 1, clientCapabilities: {} } });
setTimeout(() => { log('timeout'); c.kill(); process.exit(1); }, 25000);
