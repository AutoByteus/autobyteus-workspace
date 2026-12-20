// usage: node model-state-sources.mjs <grok> <cwd> <path of @agentclientprotocol/sdk/dist/acp.js>. Through the ACP library AutoByteus uses: which
// answers name each model's efforts and default (initialize, session/new, session/load, session/resume, after a model change)? Local stand-in, no account.
import http from 'node:http'; import { spawn } from 'node:child_process'; import { Readable, Writable } from 'node:stream';
const [exe, cwd, lib] = process.argv.slice(2); const { ClientSideConnection, ndJsonStream } = await import(lib); const log = (...a) => console.log(...a);
const models = [{ id: 'grok-4.7', efforts: ['low', 'high'], def: 'high' }, { id: 'grok-4.5', efforts: ['low', 'medium', 'high'], def: 'medium' }, { id: 'grok-plain', efforts: null }];
const srv = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { let m = {}; try { m = JSON.parse(b); } catch {}
  if (q.method === 'GET') return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: models.map(({ id, efforts, def }) => ({ id, object: 'model', name: id, context_window: 256000, api_backend: 'responses', supports_reasoning_effort: !!efforts, ...(efforts ? { reasoning_effort: def, reasoning_efforts: efforts.map(e => ({ id: e, value: e, label: e, default: e === def })) } : {}) })) }));
  if ((m.tools ?? []).length > 3) log('  REQUEST model', m.model, 'reasoning', JSON.stringify(m.reasoning ?? null));
  r.writeHead(400, { 'content-type': 'application/json' }).end('{"error":{"message":"stop here"}}'); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const c = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, GROK_XAI_API_BASE_URL: `http://127.0.0.1:${srv.address().port}/v1` } });
setTimeout(() => { log('  timeout'); c.kill(); process.exit(1); }, 25000).unref();
const conn = new ClientSideConnection(() => ({ sessionUpdate: async () => {}, requestPermission: async () => ({ outcome: { outcome: 'cancelled' } }), extNotification: async () => {} }), ndJsonStream(Writable.toWeb(c.stdin), Readable.toWeb(c.stdout)));
const brief = s => s ? JSON.stringify((s.availableModels ?? []).map(m => [m.modelId, m._meta?.supportsReasoningEffort ?? null, (m._meta?.reasoningEfforts ?? []).map(e => (e.value ?? e.id) + (e.default ? '*' : '')).join('|')])) : 'absent';
const init = await conn.initialize({ protocolVersion: 1, clientCapabilities: {} }); log('  initialize _meta.modelState', brief(init._meta?.modelState));
const open = { cwd, mcpServers: [], _meta: { rules: 'x', yoloMode: true } };
const s = await conn.newSession(open); log('  session/new models', brief(s.models), 'options', JSON.stringify(s.configOptions?.map(o => [o.id, o.currentValue])));
const l = await conn.loadSession({ ...open, sessionId: s.sessionId }); log('  session/load models', brief(l.models));
const u = await conn.resumeSession({ ...open, sessionId: s.sessionId }).catch(e => ({ error: e.message })); log('  session/resume models', u.error ?? brief(u.models));
const set = async (configId, value) => { const a = await conn.setSessionConfigOption({ sessionId: s.sessionId, configId, value }); log('  set', configId, value, '->', JSON.stringify(a.configOptions?.map(o => [o.id, o.currentValue]))); };
await set('reasoning_effort', 'low'); await set('model', 'grok-4.5'); await set('reasoning_effort', 'medium');
await conn.prompt({ sessionId: s.sessionId, prompt: [{ type: 'text', text: 'hi' }] }).catch(() => {}); c.kill(); setTimeout(() => process.exit(0), 200);
