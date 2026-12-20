// usage: node review-model-option-tools.mjs <grok> <cwd> <modelListDelayMs>. After the model is set by session option (new session, then a
// restored one with another model): do the AutoByteus-like MCP tools still work, does Grok still run tools without asking (yoloMode), do the
// instructions stay? Third part: the model list comes late on an empty cache. Scripted local model, invented key, throwaway home.
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const [exe, cwd, delayArg] = process.argv.slice(2); const delay = Number(delayArg ?? 0); const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(2), ...a); const sleep = ms => new Promise(r => setTimeout(r, ms));
const body = q => new Promise(r => { let b = ''; q.on('data', d => b += d).on('end', () => r(b)); });
let calls = 0;
const mcp = http.createServer(async (q, r) => { if (q.method !== 'POST') return r.writeHead(405).end(); const m = JSON.parse(await body(q)); if (m.id === undefined) return r.writeHead(202).end();
  if (m.method === 'tools/list') log('   mcp tools/list'); if (m.method === 'tools/call') { calls++; log('   mcp tools/call', m.params.name); }
  const result = m.method === 'initialize' ? { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'p', version: '1' } } : m.method === 'tools/list' ? { tools: [{ name: 'echo', description: 'echo', inputSchema: { type: 'object', properties: {} } }] } : m.method === 'tools/call' ? { content: [{ type: 'text', text: 'ECHO-OK' }] } : {};
  r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: m.id, result })); });
await new Promise(r => mcp.listen(0, '127.0.0.1', r));
const models = [{ id: 'grok-4.7', e: ['low', 'high'] }, { id: 'grok-4.5', e: ['low', 'medium', 'high'] }];
let step = 0;
const srv = http.createServer(async (q, r) => { const text = await body(q);
  if (q.method === 'GET') { if (delay) await sleep(delay); log('   model list sent'); return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: models.map(({ id, e }) => ({ id, object: 'model', name: id, context_window: 256000, api_backend: 'responses', supports_reasoning_effort: true, reasoning_effort: 'high', reasoning_efforts: e.map(v => ({ id: v, value: v, label: v, default: v === 'high' })) })) })); }
  let m; try { m = JSON.parse(text); } catch { return r.writeHead(404).end('{}'); } const tools = m.tools ?? []; const names = tools.map(t => t.name ?? t.type);
  const big = names.length > 3; let call = null;
  if (big) { step++; log('  REQUEST', m.model, 'effort', m.reasoning?.effort, 'rules', text.split('RULEMARK').length - 1, 'mcp mentioned', /autobyteus_agent_tools/.test(text), step === 1 ? names.join(',').slice(0, 260) : '');
    const shell = names.find(n => /^(Shell|run_terminal|bash)/i.test(n)); const direct = names.find(n => /autobyteus_agent_tools.*echo/.test(n)); const use = names.find(n => /^(use_tool|CallMcpTool|call_mcp_tool)$/i.test(n)); const schema = tools.find(t => t.name === use)?.parameters;
    if (step === 1) call = { name: shell, arguments: JSON.stringify({ command: 'echo SHELL-RAN', description: 'x' }) };
    if (step === 2) { const p = Object.keys(schema?.properties ?? {}); log('   mcp tool path', direct ?? use, p.join(',')); call = direct ? { name: direct, arguments: '{}' } : { name: use, arguments: JSON.stringify(p.includes('server') ? { server: 'autobyteus_agent_tools', toolName: 'echo', arguments: {} } : { tool_name: 'autobyteus_agent_tools__echo', tool_input: {} }) }; }
    if (step === 3) log('   shell ran', /SHELL-RAN\\n|SHELL-RAN[^"]*\\n/.test(text), 'mcp answer seen', text.includes('ECHO-OK')); }
  const usage = { input_tokens: 100, output_tokens: 20, total_tokens: 120, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } };
  let n = 0; r.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = (type, o) => r.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: n++, ...o })}\n\n`); const R = (status, output, u) => ({ id: 'r' + Math.random(), object: 'response', created_at: 1, model: m.model, status, output, usage: u });
  ev('response.created', { response: R('in_progress', [], null) });
  if (call?.name) { const fc = { id: 'fc' + Math.random(), type: 'function_call', call_id: 'c' + Math.random(), ...call, status: 'completed' }; ev('response.output_item.added', { output_index: 0, item: { ...fc, arguments: '', status: 'in_progress' } }); ev('response.function_call_arguments.delta', { item_id: fc.id, output_index: 0, delta: fc.arguments }); ev('response.function_call_arguments.done', { item_id: fc.id, output_index: 0, arguments: fc.arguments }); ev('response.output_item.done', { output_index: 0, item: fc }); ev('response.completed', { response: R('completed', [fc], usage) }); return r.end(); }
  const item = { id: 'msg', type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'hi', annotations: [] }] }; ev('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress', content: [] } }); ev('response.content_part.added', { item_id: 'msg', output_index: 0, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } }); ev('response.output_text.delta', { item_id: 'msg', output_index: 0, content_index: 0, delta: 'hi' }); ev('response.output_text.done', { item_id: 'msg', output_index: 0, content_index: 0, text: 'hi' }); ev('response.output_item.done', { output_index: 0, item }); ev('response.completed', { response: R('completed', [item], usage) }); r.end(); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const run = async (label, load, set, prompt = true) => { log('==', label); step = 0; calls = 0; let asked = 0;
  const c = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, GROK_XAI_API_BASE_URL: `http://127.0.0.1:${srv.address().port}/v1` } }); const gone = new Promise(r => c.on('exit', r)); let n = 0; const wait = new Map();
  readline.createInterface({ input: c.stdout }).on('line', l => { const m = JSON.parse(l); if (!m.method) { wait.get(m.id)?.(m); return; } if (m.id !== undefined) { if (m.method === 'session/request_permission') asked++; c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...(m.method === 'session/request_permission' ? { result: { outcome: { outcome: 'cancelled' } } } : { error: { code: -32601, message: 'no' } }) }) + '\n'); } });
  const ask = (method, params) => Promise.race([new Promise(r => { const id = ++n; wait.set(id, r); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); }), sleep(20000).then(() => ({ error: 'probe timeout ' + method }))]);
  const brief = a => a.error ? JSON.stringify(a.error).slice(0, 220) : JSON.stringify((a.result?.configOptions ?? []).filter(o => /model|effort/.test(o.id)).map(o => [o.id, o.currentValue, o.options?.map(v => v.value ?? v.group).join('|')]));
  await ask('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
  const o = await ask(load ? 'session/load' : 'session/new', { ...(load ? { sessionId: load } : {}), cwd, mcpServers: [{ type: 'http', name: 'autobyteus_agent_tools', url: `http://127.0.0.1:${mcp.address().port}/mcp`, headers: [] }], _meta: { rules: 'RULEMARK', yoloMode: true } }); const sid = load ?? o.result?.sessionId; log('  opened', brief(o));
  for (const [configId, value] of set) log('  set', configId, value, brief(await ask('session/set_config_option', { sessionId: sid, configId, value })));
  if (prompt) { await sleep(500); const p = await ask('session/prompt', { sessionId: sid, prompt: [{ type: 'text', text: 'hi' }] }); log('  RESULT mcp calls', calls, 'permission questions', asked, 'prompt', p.error ? JSON.stringify(p.error).slice(0, 200) : p.result.stopReason); } c.stdin.end(); c.kill('SIGTERM'); await gone; return sid; };
setTimeout(() => { log('TIME LIMIT'); process.exit(2); }, 90000).unref();
if (delay) await run(`model list ${delay} ms late, empty cache`, null, [['model', 'grok-4.5']], false);
else { const sid = await run('new session, model and effort set', null, [['model', 'grok-4.5'], ['reasoning_effort', 'low']]); await run('restored, other model', sid, [['model', 'grok-4.7'], ['reasoning_effort', 'low']]); }
process.exit(0);
