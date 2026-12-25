// Ticket autobyteus-925 (CR-006, SR-015): how many model calls Grok 2 names for a prompt that took a message, beside the calls the
// model really received, and what in Grok's own frames shows the difference. Real Grok, scripted local model, no account.
// Made from grok-prompt-names.mjs. The n-th request reports 1000*n input tokens, so each total shows which requests it holds.
// usage: env -i PATH=/usr/bin:/bin HOME=<new folder> TMPDIR=<folder> XAI_API_KEY=fake-key GROK_SUBAGENTS=0 GROK_WORKFLOWS=0 GROK_ASK_USER_QUESTION=0 GROK_FOLDER_TRUST=0 node grok-call-count.mjs <grok> <case>
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
import { mkdtempSync, realpathSync } from 'node:fs'; import { join } from 'node:path'; import { randomUUID } from 'node:crypto';
const [exe, kase] = process.argv.slice(2); const cwd = realpathSync(mkdtempSync(join(process.env.TMPDIR, 'ws-'))); const t0 = Date.now();
const ids = new Map(); const label = s => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, u => ids.get(u) ?? (ids.set(u, 'U' + (ids.size + 1)), ids.get(u)));
const log = (...a) => console.log(String(Date.now() - t0).padStart(6), ...a.map(x => label(typeof x === 'string' ? x : JSON.stringify(x) ?? '').slice(0, 700)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// before: wait before the first byte; hold: wait between the two halves of the text, or between text and tool call; at: messages sent `at` ms after the request arrives
const say = (text, o = {}) => ({ text, ...o }); const shell = (command, o = {}) => ({ name: 'Shell', args: { command, description: command, block_until_ms: o.back ? 0 : 60000 }, ...o });
const CASES = {
  plain: [say('ONE ANSWER')],
  tool: [shell('echo a'), say('ANSWER AFTER TOOL')],
  answer: [say('FIRST ANSWER', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  thinking: [say('FIRST ANSWER', { before: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'answer-after-tool': [shell('echo a'), say('FIRST ANSWER', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'answer-two-messages': [say('FIRST ANSWER', { hold: 1500, at: [500, 900] }), say('ANSWER TO BOTH')],
  'answer-twice': [say('FIRST ANSWER', { hold: 1500, at: [700] }), say('SECOND ANSWER', { hold: 1500, at: [700] }), say('THIRD ANSWER')],
  'answer-then-tool': [say('FIRST ANSWER', { hold: 1500, at: [700] }), shell('echo b'), say('ANSWER TO MESSAGE')],
  command: [shell('sleep 3'), say('ANSWER TO MESSAGE')],
  'before-tool-call': [shell('echo a', { before: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'command-and-answer': [shell('sleep 3'), say('FIRST ANSWER', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  wake: [shell('sleep 3; echo job', { back: true }), say('STARTED'), say('WAKE ANSWER')],
  'answer-in-wake': [shell('sleep 3; echo job', { back: true }), say('STARTED'), say('WAKE ANSWER', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'background-ends-in-answer': [shell('sleep 2; echo job', { back: true }), say('FIRST ANSWER', { hold: 4000, at: [700] }), say('ANSWER TO MESSAGE')],
  'stop-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE', { hold: 4000 })],
  'stop-after-taken-and-tool': [say('FIRST ANSWER', { hold: 1500, at: [700] }), shell('echo b'), say('ANSWER TO MESSAGE', { hold: 4000 })],
  'stop-after-tool': [shell('echo a'), say('ANSWER', { hold: 4000 })],
  'error-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), say('', { status: 400 }), say('', { status: 400 })],
  'stop-in-command-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), shell('sleep 9')],
  'stop-in-second-command-after-taken': [shell('echo a'), say('FIRST ANSWER', { hold: 1200, at: [500] }), shell('sleep 9')],
  missed: [say('FIRST'), say('ANSWER TO MESSAGE')],
};
const STEPS = CASES[kase]; let asked = 0;
const model = http.createServer(async (req, res) => { let b = ''; for await (const c of req.setEncoding('utf8')) b += c;
  if (req.method === 'GET') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: [{ id: 'grok-4.7', object: 'model' }] }));
  if (!/responses/.test(req.url)) return res.writeHead(404).end('{}');
  const m = JSON.parse(b); const agent = (m.tools ?? []).length > 5; const s = agent ? STEPS.shift() ?? say('EXTRA') : say('side'); const inTok = agent ? 1000 * ++asked : 1;
  if (agent) { log(`   MODEL request ${asked}, answers`, s.text ?? s.args.command); for (const ms of s.at ?? []) setTimeout(() => interject(`Message at ${ms}`), ms); } else log('   MODEL side request');
  if (s.before) await sleep(s.before); if (res.destroyed) return;
  if (s.status) return res.writeHead(s.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'scripted failure', type: 'invalid_request_error' } }));
  res.writeHead(200, { 'content-type': 'text/event-stream' }); const n = Math.random().toString(36).slice(2, 8); const args = JSON.stringify(s.args ?? {});
  let q = 0; const e = (type, o) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: q++, ...o })}\n\n`); const r = (status, output) => ({ id: n, object: 'response', created_at: 1, model: m.model, status, output, usage: { input_tokens: inTok, output_tokens: 20, total_tokens: inTok + 20 } });
  const isText = s.text !== undefined; const item = isText ? { id: 'msg' + n, type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: s.text, annotations: [] }] } : { id: 'fc' + n, type: 'function_call', call_id: 'call_' + n, name: s.name, arguments: args, status: 'completed' }; const p = { item_id: item.id, output_index: 0 };
  e('response.created', { response: r('in_progress', []) });
  if (isText) { e('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress', content: [] } }); e('response.content_part.added', { ...p, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } });
    const half = Math.ceil(s.text.length / 2); e('response.output_text.delta', { ...p, content_index: 0, delta: s.text.slice(0, half) }); if (s.hold) await sleep(s.hold); e('response.output_text.delta', { ...p, content_index: 0, delta: s.text.slice(half) }); e('response.output_text.done', { ...p, content_index: 0, text: s.text }); }
  else { e('response.output_item.added', { output_index: 0, item: { ...item, arguments: '', status: 'in_progress' } }); e('response.function_call_arguments.delta', { ...p, delta: args }); e('response.function_call_arguments.done', { ...p, arguments: args }); }
  e('response.output_item.done', { output_index: 0, item }); e('response.completed', { response: r('completed', [item]) }); res.end(); });
await new Promise(r => model.listen(0, '127.0.0.1', r));
const child = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, GROK_DISABLE_AUTOUPDATER: '1', GROK_XAI_API_BASE_URL: `http://127.0.0.1:${model.address().port}/v1` } });
let n = 0, sessionId; const waits = new Map();
const send = (method, params) => new Promise(r => { const id = ++n; waits.set(id, r); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
const interject = text => { log('>> interject', text); void send('_x.ai/interject', { sessionId, interjectionId: randomUUID(), text }).then(r => log('interject answer', r.error ?? r.result)); };
const QUIET = /available_commands|hook_|session_info|sessions\/changed|session_summary|announcements|settings|mcp|user_message_chunk/;
let live = false;
readline.createInterface({ input: child.stdout }).on('line', l => { const m = JSON.parse(l);
  if (m.method && m.id !== undefined) { const o = m.params.options?.find(x => x.kind === 'allow_once'); return child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...(o ? { result: { outcome: { outcome: 'selected', optionId: o.optionId } } } : { error: { code: -32601, message: 'no' } }) }) + '\n'); }
  if (!m.method) { const w = waits.get(m.id); waits.delete(m.id); return w?.(m); }
  const p = m.params ?? {}, u = p.update ?? {}, k = u.sessionUpdate ?? ''; if (!live || QUIET.test(m.method + ' ' + k)) return;
  if (/_chunk$|^tool_call/.test(k)) return log(k, u.content?.text ?? u.title ?? '', u.status ?? '', '| _meta', p._meta ?? {});
  const { sessionId: _, ...rest } = p; log(m.method.replace('_x.ai/', ''), rest); });
const init = (await send('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } })).result;
await send('authenticate', { methodId: 'xai.api_key' });
sessionId = (await send('session/new', { cwd, mcpServers: [], _meta: { yoloMode: true } })).result?.sessionId; await sleep(800);
live = true; log('CASE', kase, 'grok', init?._meta?.agentVersion);
const first = send('session/prompt', { sessionId, prompt: [{ type: 'text', text: 'go' }] }).then(r => log('prompt response', r.error ?? r.result));
if (/^command/.test(kase)) { await sleep(1500); interject('Message while the command runs'); }
if (/^stop/.test(kase)) { await sleep(2500); log('>> session/cancel'); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'session/cancel', params: { sessionId } }) + '\n'); }
await first; if (kase === 'missed') interject('Missed message');
await sleep(/wake|background/.test(kase) ? 7000 : 3000); log('MODEL REQUESTS IN ALL', String(asked)); child.kill(); await sleep(300); process.exit(0);
