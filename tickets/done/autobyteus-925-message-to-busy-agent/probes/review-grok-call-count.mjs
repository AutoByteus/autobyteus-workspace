// Ticket autobyteus-925, architecture review round 10 (SR-015): frame orders the 19 cases of grok-call-count.mjs leave out, above all
// a reply that holds text AND tool calls. That probe with other cases; replay the logs with grok-call-count-rule.py.
// Round 11 (SR-016) adds the stop-args-*, stop-between-calls-* and stop-both-* cases: Stop while a tool call is still being written.
// usage: env -i PATH=/usr/bin:/bin HOME=<new folder> TMPDIR=<folder> XAI_API_KEY=fake-key GROK_SUBAGENTS=0 GROK_WORKFLOWS=0 GROK_ASK_USER_QUESTION=0 GROK_FOLDER_TRUST=0 node review-grok-call-count.mjs <grok> <case>
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
import { mkdtempSync, realpathSync } from 'node:fs'; import { join } from 'node:path'; import { randomUUID } from 'node:crypto';
const [exe, kase] = process.argv.slice(2); const cwd = realpathSync(mkdtempSync(join(process.env.TMPDIR, 'ws-'))); const t0 = Date.now();
const ids = new Map(); const label = s => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, u => ids.get(u) ?? (ids.set(u, 'U' + (ids.size + 1)), ids.get(u)));
const log = (...a) => console.log(String(Date.now() - t0).padStart(6), ...a.map(x => label(typeof x === 'string' ? x : JSON.stringify(x) ?? '').slice(0, 700)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// argsHold: wait in the middle of a tool call's arguments
// before: wait before the first byte; hold: wait between the two halves of the text, or between text and tool call; at: messages sent `at` ms after the request arrives
const say = (text, o = {}) => ({ text, ...o }); const shell = (command, o = {}) => ({ name: 'Shell', args: { command, description: command, block_until_ms: o.back ? 0 : 60000 }, ...o });
const both = (text, command, o = {}) => ({ text, name: 'Shell', calls: [command].flat().map(c => ({ command: c, description: c, block_until_ms: 60000 })), ...o });
const CASES = {
  'both-message-in-command': [both('LET ME CHECK', 'sleep 3', { at: [1000] }), say('ANSWER TO MESSAGE')],
  'both-message-in-text': [both('LET ME CHECK', 'echo a', { hold: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'both-message-before-text': [both('LET ME CHECK', 'echo a', { before: 1500, at: [700] }), say('ANSWER TO MESSAGE')],
  'both-parallel': [both('LET ME CHECK', ['sleep 3', 'echo b'], { at: [1000] }), say('ANSWER TO MESSAGE')],
  'both-every-round': [both('ROUND ONE', 'sleep 2', { at: [700] }), both('ROUND TWO', 'sleep 2', { at: [700] }), say('FIRST ANSWER', { hold: 1500, at: [700] }), both('ROUND THREE', 'echo c'), say('LAST ANSWER')],
  'both-moved-ends-in-answer': [both('LET ME CHECK', 'sleep 5', { at: [1000], move: 2000 }), say('FIRST ANSWER', { hold: 5000, at: [700] }), say('ANSWER TO MESSAGE')],
  'tool-before-text': [both('SAID LATER', 'sleep 3', { at: [1000], toolFirst: true }), say('ANSWER TO MESSAGE')],
  'stop-after-taken-and-both': [say('FIRST ANSWER', { hold: 1500, at: [700] }), both('LET ME CHECK', 'sleep 9')],
  'stop-args-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), shell('echo b', { argsHold: 4000 })],
  'stop-args-after-tool-and-taken': [shell('echo a'), say('FIRST ANSWER', { hold: 1200, at: [500] }), shell('echo b', { argsHold: 4000 })],
  'stop-between-calls-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), both('LET ME CHECK', ['echo b', 'echo c'], { argsHold: 4000, holdFrom: 1 })],
  'stop-both-then-answer-taken': [both('LET ME CHECK', 'echo a'), say('FIRST ANSWER', { hold: 800, at: [400] }), say('ANSWER TO MESSAGE', { hold: 4000 })],
  'args-hold-to-end': [say('FIRST ANSWER', { hold: 1500, at: [700] }), shell('echo b', { argsHold: 1500 }), say('ANSWER TO MESSAGE')],
  'retry-after-taken': [say('FIRST ANSWER', { hold: 1500, at: [700] }), say('', { status: 500 }), say('ANSWER TO MESSAGE')],
};
const STEPS = CASES[kase]; let asked = 0;
const model = http.createServer(async (req, res) => { let b = ''; for await (const c of req.setEncoding('utf8')) b += c;
  if (req.method === 'GET') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: [{ id: 'grok-4.7', object: 'model' }] }));
  if (!/responses/.test(req.url)) return res.writeHead(404).end('{}');
  const m = JSON.parse(b); const agent = (m.tools ?? []).length > 5; const s = agent ? STEPS.shift() ?? say('EXTRA') : say('side'); const inTok = agent ? 1000 * ++asked : 1;
  if (agent) { log(`   MODEL request ${asked}, answers`, s.text ?? '', s.calls ? s.calls.map(c => c.command).join(' + ') : s.args?.command ?? ''); for (const ms of s.at ?? []) setTimeout(() => interject(`Message at ${ms}`), ms); if (s.move) setTimeout(moveOpen, s.move); } else log('   MODEL side request');
  if (s.before) await sleep(s.before); if (res.destroyed) return;
  if (s.status) return res.writeHead(s.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { message: 'scripted failure', type: 'invalid_request_error' } }));
  res.writeHead(200, { 'content-type': 'text/event-stream' }); const n = Math.random().toString(36).slice(2, 8);
  let q = 0; const e = (type, o) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: q++, ...o })}\n\n`); const r = (status, output) => ({ id: n, object: 'response', created_at: 1, model: m.model, status, output, usage: { input_tokens: inTok, output_tokens: 20, total_tokens: inTok + 20 } });
  const items = []; const text = () => items.push({ id: 'msg' + n, type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: s.text, annotations: [] }] });
  if (s.text !== undefined && !s.toolFirst) text();
  (s.calls ?? (s.args ? [s.args] : [])).forEach((a, i) => items.push({ id: 'fc' + n + i, type: 'function_call', call_id: 'call_' + n + i, name: s.name, arguments: JSON.stringify(a), status: 'completed' }));
  if (s.toolFirst) text();
  e('response.created', { response: r('in_progress', []) });
  for (const [output_index, item] of items.entries()) { const p = { item_id: item.id, output_index };
    if (item.type === 'message') { e('response.output_item.added', { output_index, item: { ...item, status: 'in_progress', content: [] } }); e('response.content_part.added', { ...p, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } });
      const half = Math.ceil(s.text.length / 2); e('response.output_text.delta', { ...p, content_index: 0, delta: s.text.slice(0, half) }); if (s.hold) await sleep(s.hold); e('response.output_text.delta', { ...p, content_index: 0, delta: s.text.slice(half) }); e('response.output_text.done', { ...p, content_index: 0, text: s.text }); }
    else { e('response.output_item.added', { output_index, item: { ...item, arguments: '', status: 'in_progress' } }); const cut = s.argsHold && output_index >= (s.holdFrom ?? 0) + (s.holdFrom ? 1 : 0) ? 12 : item.arguments.length; e('response.function_call_arguments.delta', { ...p, delta: item.arguments.slice(0, cut) }); if (cut < item.arguments.length) { await sleep(s.argsHold); e('response.function_call_arguments.delta', { ...p, delta: item.arguments.slice(cut) }); } e('response.function_call_arguments.done', { ...p, arguments: item.arguments }); }
    e('response.output_item.done', { output_index, item }); }
  e('response.completed', { response: r('completed', items) }); res.end(); });
await new Promise(r => model.listen(0, '127.0.0.1', r));
const child = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, GROK_DISABLE_AUTOUPDATER: '1', GROK_XAI_API_BASE_URL: `http://127.0.0.1:${model.address().port}/v1` } });
let n = 0, sessionId; const waits = new Map();
const send = (method, params) => new Promise(r => { const id = ++n; waits.set(id, r); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
const interject = text => { log('>> interject', text); void send('_x.ai/interject', { sessionId, interjectionId: randomUUID(), text }).then(r => log('interject answer', r.error ?? r.result)); };
const QUIET = /available_commands|hook_|session_info|sessions\/changed|session_summary|announcements|settings|mcp|user_message_chunk/;
const open = new Set(); const moveOpen = () => { for (const id of open) { log('>> terminal/background'); void send('_x.ai/terminal/background', { sessionId, toolCallId: id, terminalId: id }).then(r => log('background answer', r.error ?? r.result)); } };
let live = false;
readline.createInterface({ input: child.stdout }).on('line', l => { const m = JSON.parse(l);
  if (m.method && m.id !== undefined) { const o = m.params.options?.find(x => x.kind === 'allow_once'); return child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...(o ? { result: { outcome: { outcome: 'selected', optionId: o.optionId } } } : { error: { code: -32601, message: 'no' } }) }) + '\n'); }
  if (!m.method) { const w = waits.get(m.id); waits.delete(m.id); return w?.(m); }
  const p = m.params ?? {}, u = p.update ?? {}, k = u.sessionUpdate ?? ''; if (!live || QUIET.test(m.method + ' ' + k)) return;
  if (k === 'tool_call') open.add(u.toolCallId); if (k === 'tool_call_update' && /completed|failed/.test(u.status ?? '')) open.delete(u.toolCallId);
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
await sleep(/moved/.test(kase) ? 7000 : 3000); log('MODEL REQUESTS IN ALL', String(asked)); child.kill(); await sleep(300); process.exit(0);
