// Ticket autobyteus-925 (IMP-DI1): how Grok 2 names and announces a message that missed its turn, beside its own wakes.
// Real Grok, scripted local model, no account. Made from the harness of autobyteus-882 (self-started-turns.mjs).
// usage: env -i PATH=/usr/bin:/bin HOME=<new folder> TMPDIR=<folder> XAI_API_KEY=fake-key GROK_SUBAGENTS=0 GROK_WORKFLOWS=0 GROK_ASK_USER_QUESTION=0 GROK_FOLDER_TRUST=0 node grok-prompt-names.mjs <grok> <case>
// cases: idle | error | empty | two-and-wake | goal-end | goal-empty | stop-and-wake
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
import { mkdtempSync, realpathSync } from 'node:fs'; import { join } from 'node:path'; import { randomUUID } from 'node:crypto';
const [exe, kase] = process.argv.slice(2); const cwd = realpathSync(mkdtempSync(join(process.env.TMPDIR, 'ws-'))); const t0 = Date.now();
const ids = new Map(); const label = s => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, u => ids.get(u) ?? (ids.set(u, 'U' + (ids.size + 1)), ids.get(u)));
const log = (...a) => console.log(String(Date.now() - t0).padStart(6), ...a.map(x => label(typeof x === 'string' ? x : JSON.stringify(x) ?? '').slice(0, 300)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (text, wait = 0) => ({ text, wait }); const shell = (command, back) => ({ name: 'Shell', args: { command, description: command, ...(back ? { block_until_ms: 0 } : { block_until_ms: 60000 }) } });
const goal = { name: 'CreateGoal', args: { objective: 'finish the job', description: 'finish the job' } };
const STEPS = {
  idle: [say('FIRST'), say('ANSWER TO MESSAGE')], error: [say('FIRST'), { status: 400 }, { status: 400 }, { status: 400 }], empty: [say('FIRST'), say('')],
  'two-and-wake': [shell('sleep 3; echo job', true), say('STARTED'), say('ANSWER 1', 5000), say('NEXT A', 500), say('NEXT B', 500), say('NEXT C')],
  'goal-end': [goal, say('STARTED'), say('A', 500), say('B', 500), say('C', 500), say('D'), say('E')], 'goal-empty': [goal, say('STARTED'), say('A'), say('B'), say('C'), say('D'), say('E')],
  'stop-and-wake': [shell('sleep 3; echo job', true), shell('sleep 30', false), say('A', 500), say('B', 500), say('C')],
}[kase];
const model = http.createServer(async (req, res) => { let b = ''; for await (const c of req.setEncoding('utf8')) b += c;
  if (req.method === 'GET') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: [{ id: 'grok-4.7', object: 'model' }] }));
  if (!/responses/.test(req.url)) return res.writeHead(404).end('{}');
  const m = JSON.parse(b); const agent = (m.tools ?? []).length > 5; const s = agent ? STEPS.shift() ?? say('EXTRA') : say('side');
  if (agent) log('   MODEL asked, answers', s.status ?? s.text ?? s.args.command ?? s.name); if (s.wait) await sleep(s.wait); if (res.destroyed) return;
  if (s.status) return res.writeHead(s.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'scripted failure', type: 'invalid_request_error' } }));
  res.writeHead(200, { 'content-type': 'text/event-stream' }); const n = Math.random().toString(36).slice(2, 8); const args = JSON.stringify(s.args ?? {});
  let q = 0; const e = (type, o) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: q++, ...o })}\n\n`); const r = (status, output) => ({ id: n, object: 'response', created_at: 1, model: m.model, status, output, usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120 } });
  const isText = s.text !== undefined; const item = isText ? { id: 'msg' + n, type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: s.text, annotations: [] }] } : { id: 'fc' + n, type: 'function_call', call_id: 'call_' + n, name: s.name, arguments: args, status: 'completed' }; const p = { item_id: item.id, output_index: 0 };
  e('response.created', { response: r('in_progress', []) });
  if (isText) { e('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress', content: [] } }); e('response.content_part.added', { ...p, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } }); if (s.text) e('response.output_text.delta', { ...p, content_index: 0, delta: s.text }); e('response.output_text.done', { ...p, content_index: 0, text: s.text }); }
  else { e('response.output_item.added', { output_index: 0, item: { ...item, arguments: '', status: 'in_progress' } }); e('response.function_call_arguments.delta', { ...p, delta: args }); e('response.function_call_arguments.done', { ...p, arguments: args }); }
  e('response.output_item.done', { output_index: 0, item }); e('response.completed', { response: r('completed', [item]) }); res.end(); });
await new Promise(r => model.listen(0, '127.0.0.1', r));
const child = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, GROK_DISABLE_AUTOUPDATER: '1', GROK_XAI_API_BASE_URL: `http://127.0.0.1:${model.address().port}/v1` } });
let n = 0, sessionId, ended = 0, ownStarts = 0; const waits = new Map();
const send = (method, params, note) => new Promise(r => { const id = note ? undefined : ++n; if (id) waits.set(id, r); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); if (!id) r(); });
const interject = text => { log('>> interject', text); void send('_x.ai/interject', { sessionId, interjectionId: randomUUID(), text }).then(r => log('interject answer', r.error ?? r.result)); };
const cancel = () => { log('>> session/cancel'); void send('session/cancel', { sessionId }, true); };
readline.createInterface({ input: child.stdout }).on('line', l => { const m = JSON.parse(l);
  if (m.method && m.id !== undefined) { const o = m.params.options?.find(x => x.kind === 'allow_once'); return child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...(o ? { result: { outcome: { outcome: 'selected', optionId: o.optionId } } } : { error: { code: -32601, message: 'no' } }) }) + '\n'); }
  if (!m.method) { const w = waits.get(m.id); waits.delete(m.id); return w?.(m); }
  const p = m.params ?? {}, u = p.update ?? {}, k = u.sessionUpdate; const { sessionId: _, ...rest } = p;
  if (m.method === '_x.ai/queue/changed') { log('queue/changed', rest); if (p.runningPromptId?.startsWith('remote-turn-') && ++ownStarts === 4 && kase === 'goal-empty') { interject('Message in the empty wake'); } return; }
  if (/steer_settled/.test(m.method)) return log('steer_settled', rest);
  if (/_message_chunk|_thought_chunk|^tool_call/.test(k ?? '')) return log(k, u.content?.text ?? u.title ?? u.status ?? '', '| _meta.promptId', p._meta?.promptId ?? 'none');
  if (k === 'turn_completed') { log('turn_completed', { prompt_id: u.prompt_id, stop_reason: u.stop_reason, error: u.error, agent_result: u.agent_result, usage: !!u.usage }); if (++ended === 1 && kase === 'goal-end') interject('Message right at the end'); } });
await send('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } }); await send('authenticate', { methodId: 'xai.api_key' });
sessionId = (await send('session/new', { cwd, mcpServers: [], _meta: { yoloMode: true } })).result?.sessionId; await sleep(800);
const first = send('session/prompt', { sessionId, prompt: [{ type: 'text', text: 'go' }] }).then(r => log('prompt response', r.error ?? r.result.stopReason));
if (kase === 'stop-and-wake') { await sleep(2000); interject('Message before Stop'); await sleep(600); cancel(); } else await first;
if (['idle', 'error', 'empty'].includes(kase)) { interject('Missed message'); } if (kase === 'two-and-wake') { interject('Missed 1'); interject('Missed 2'); }
await sleep(kase === 'two-and-wake' ? 11000 : 9000); child.kill(); await sleep(400); process.exit(0);
