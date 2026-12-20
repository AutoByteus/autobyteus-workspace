// Turns Grok starts itself (a command that ends, watched output, a goal, a monitor, a schedule): every frame that names or describes a prompt, on 1.x and 2.x.
// usage: env -i PATH=/usr/bin:/bin HOME=<new folder> TMPDIR=<folder> XAI_API_KEY=fake-key node self-started-turns.mjs <grok> <case>
// Real Grok, scripted local model, no account. Each uuid gets a label (U1, U2, ...), so that links between frames stay visible.
// cases: after | during-tool | during-answer | two | in-own-turn | stop | restored | next-at-once | next-while-own | next-then-stop | next-stop-twice | 2.x: output goal goal-next goal-next-stop goal-next-stop-twice goal-stop | 1.x: monitor schedule goal-typed
import http from 'node:http'; import { spawn } from 'node:child_process'; import readline from 'node:readline'; import { mkdtempSync, realpathSync } from 'node:fs'; import { join } from 'node:path';
const [exe, kase] = process.argv.slice(2); const cwd = realpathSync(mkdtempSync(join(process.env.TMPDIR, 'ws-'))); const t0 = Date.now();
const ids = new Map(); const label = s => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, u => ids.get(u) ?? (ids.set(u, 'U' + (ids.size + 1)), ids.get(u)));
const log = (...a) => console.log(String(Date.now() - t0).padStart(6), ...a.map(x => label(typeof x === 'string' ? x : JSON.stringify(x))));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let two = null;
const bash = (command, background) => ({ name: two ? 'Shell' : 'run_terminal_command', args: { command, description: command, ...(background ? two ? { block_until_ms: 0 } : { is_background: true, background: true } : {}) } });
const bg = s => () => bash(`sleep ${s}; echo job${s}`, true); const fg = s => () => bash(`sleep ${s}; echo front`, false); const say = (text, wait = 0) => ({ text, wait });
const tool = (name, args) => () => ({ name, args }); const goal = tool('CreateGoal', { objective: 'finish the job' }), done = tool('UpdateGoal', { status: 'complete' });
const STEPS = { output: [tool('Shell', { command: 'sleep 2; echo WAKE one; sleep 6; echo WAKE two; sleep 2', description: 'loop', block_until_ms: 0, notify_on_output: { pattern: '^WAKE', reason: 'loop tick', debounce_ms: 5000 } }), say('STARTED'), say('TICK-1'), say('TICK-2'), say('ENDED')],
  goal: [goal, say('STARTED'), say('WORK-1', 300), say('WORK-2', 300), done, say('COMPLETE')], 'goal-next': [goal, say('STARTED'), say('WORK-1', 1000), say('WORK-2', 1000), say('WORK-3', 1000), done, say('COMPLETE')],
  'goal-stop': [goal, say('STARTED'), say('WORK-1', 4000), say('WORK-2')], 'goal-next-stop-twice': [goal, say('STARTED'), say('WORK-1', 4000), say('WORK-2', 4000), say('WORK-3', 4000)],
  'goal-next-stop': [goal, say('STARTED'), say('WORK-1', 4000), say('WORK-2', 4000), say('WORK-3', 4000)],
  monitor: [tool('monitor', { command: 'sleep 2; echo tick; sleep 2', description: 'tick watcher' }), say('STARTED'), say('SEEN-1'), say('SEEN-2')],
  schedule: [tool('scheduler_create', { interval: '60s', prompt: 'say hi', fire_immediately: true }), say('STARTED'), say('RUN'), say('SEEN-1'), say('SEEN-2')], 'goal-typed': Array(12).fill(say('Done', 200)), after: [bg(2), say('STARTED'), say('SEEN')], 'during-tool': [bg(1), fg(3), say('ANSWER'), say('SEEN')], 'during-answer': [bg(1), say('ANSWER', 4000), say('SEEN')],
  two: [bg(2), bg(2), say('STARTED'), say('SEEN-1', 400), say('SEEN-2', 400), say('SEEN-3')], 'in-own-turn': [bg(1), bg(3), say('STARTED'), say('SEEN-1', 4000), say('SEEN-2'), say('SEEN-3')],
  stop: [bg(2), say('STARTED'), say('NEVER', 6000)], restored: [bg(2), say('STARTED'), say('SEEN'), say('AGAIN')],
  'next-at-once': [bg(1), say('ANSWER', 3000), say('FIRST', 500), say('SECOND', 500), say('THIRD')], 'next-while-own': [bg(2), say('STARTED'), say('FIRST', 3000), say('SECOND', 500), say('THIRD')], 'next-stop-twice': [bg(1), say('ANSWER', 3000), say('FIRST', 4000), say('SECOND', 6000), say('THIRD')], 'next-then-stop': [bg(1), say('ANSWER', 3000), say('FIRST', 4000), say('SECOND', 4000), say('THIRD')] }[kase];
const names = m => (m.tools ?? []).map(t => t.name ?? t.function?.name);
const model = http.createServer(async (req, res) => { let b = ''; for await (const c of req.setEncoding('utf8')) b += c;
  if (req.method === 'GET') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: [{ id: 'grok-4.7', object: 'model' }] }));
  if (!/responses|completions/.test(req.url)) return res.writeHead(404).end('{}');
  const m = JSON.parse(b); two = /responses/.test(req.url); const agent = names(m).length > 5; let s = agent ? STEPS.shift() ?? say('EXTRA') : say('side'); if (typeof s === 'function') s = s();
  if (agent) log('   MODEL asked, answers', s.text ?? s.args.command ?? s.name, '| reminders in the request:', (b.match(/completed \(exit code/g) ?? []).length); if (s.wait) await sleep(s.wait); if (res.destroyed) return;
  res.writeHead(200, { 'content-type': 'text/event-stream' }); const n = Math.random().toString(36).slice(2, 8); const args = JSON.stringify(s.args ?? {});
  if (!two) { const c = (d, f = null) => res.write('data: ' + JSON.stringify({ id: n, object: 'chat.completion.chunk', created: 1, model: m.model, choices: [{ index: 0, delta: d, finish_reason: f }], ...(f ? { usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } } : {}) }) + '\n\n');
    if (s.text) { c({ role: 'assistant', content: s.text }); c({}, 'stop'); } else { c({ role: 'assistant', tool_calls: [{ index: 0, id: 'call_' + n, type: 'function', function: { name: s.name, arguments: args } }] }); c({}, 'tool_calls'); } return res.end('data: [DONE]\n\n'); }
  let q = 0; const e = (type, o) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: q++, ...o })}\n\n`); const r = (status, output) => ({ id: n, object: 'response', created_at: 1, model: m.model, status, output, usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120 } });
  const item = s.text ? { id: 'msg' + n, type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: s.text, annotations: [] }] } : { id: 'fc' + n, type: 'function_call', call_id: 'call_' + n, name: s.name, arguments: args, status: 'completed' }; const p = { item_id: item.id, output_index: 0 };
  e('response.created', { response: r('in_progress', []) });
  if (s.text) { e('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress', content: [] } }); e('response.content_part.added', { ...p, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } }); e('response.output_text.delta', { ...p, content_index: 0, delta: s.text }); e('response.output_text.done', { ...p, content_index: 0, text: s.text }); }
  else { e('response.output_item.added', { output_index: 0, item: { ...item, arguments: '', status: 'in_progress' } }); e('response.function_call_arguments.delta', { ...p, delta: args }); e('response.function_call_arguments.done', { ...p, arguments: args }); }
  e('response.output_item.done', { output_index: 0, item }); e('response.completed', { response: r('completed', [item]) }); res.end(); });
await new Promise(r => model.listen(0, '127.0.0.1', r));
const env = { ...process.env, GROK_SUBAGENTS: '0', GROK_WORKFLOWS: '0', GROK_ASK_USER_QUESTION: '0', GROK_DISABLE_AUTOUPDATER: '1', GROK_XAI_API_BASE_URL: `http://127.0.0.1:${model.address().port}/v1` };
let child, send; const waits = new Map(); let idle = null; let selfTurns = 0, cancelled = false, again = false;
const start = () => { child = spawn(exe, ['agent', '--no-leader', 'stdio'], { cwd, stdio: ['pipe', 'pipe', 'ignore'], env }); let n = 0;
  send = (method, params, note) => new Promise(r => { const id = note ? undefined : ++n; if (id) waits.set(id, r); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); if (!id) r(); });
  readline.createInterface({ input: child.stdout }).on('line', l => { const m = JSON.parse(l); idle = Date.now();
    if (m.method && m.id !== undefined) { const o = m.params.options?.find(x => x.kind === 'allow_once'); return child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...(o ? { result: { outcome: { outcome: 'selected', optionId: o.optionId } } } : { error: { code: -32601, message: 'no' } }) }) + '\n'); }
    if (!m.method) { const w = waits.get(m.id); waits.delete(m.id); return w?.(m); }
    const p = m.params ?? {}; const u = p.update ?? {}; const { sessionId, ...rest } = p;
    if (m.method === '_x.ai/queue/changed') { if (/^.+[0-9a-f]{12}$/.test(p.runningPromptId ?? '') && !/^[0-9a-f-]{36}$/.test(p.runningPromptId)) { selfTurns++; if (kase === 'next-while-own' && selfTurns === 1) setTimeout(() => prompt('next'), 1000); if (kase === 'stop' || (kase === 'goal-stop' && selfTurns === 1) || (/next-.*stop/.test(kase) && selfTurns === 1)) setTimeout(() => { cancelled = true; log('>> session/cancel'); send('session/cancel', { sessionId }, true); }, 1000); } log('queue/changed', rest); if (/next-stop-twice$/.test(kase) && cancelled && /^[0-9a-f-]{36}$/.test(p.runningPromptId ?? '') && !again) { again = true; log('>> session/cancel again'); send('session/cancel', { sessionId }, true); } return; }
    if (/task_completed|task_backgrounded|prompt_complete/.test(m.method)) return log(m.method, JSON.stringify(rest).slice(0, 420));
    if (u.sessionUpdate === 'user_message_chunk' || u.sessionUpdate === 'agent_message_chunk') return log(u.sessionUpdate, u, p._meta ? { paramsMeta: p._meta } : '');
    if (u.sessionUpdate === 'turn_completed') return log('turn_completed', { prompt_id: u.prompt_id, stop_reason: u.stop_reason, total: u.usage?.totalTokens, otherKeys: Object.keys(u).filter(k => !/prompt_id|stop_reason|usage|sessionUpdate/.test(k)) });
    if (u.sessionUpdate === 'tool_call_update' && u.status === 'completed') log('tool completed', u.title ?? ''); }); };
const open = async (method, extra = {}) => { await send('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } }); await send('authenticate', { methodId: 'xai.api_key' }); const r = await send(method, { cwd, mcpServers: [], _meta: { rules: 'R', yoloMode: true }, ...extra }); log(method, r.error ?? 'ok'); return r.result?.sessionId; };
const quiet = async ms => { idle = Date.now(); while (Date.now() - idle < ms) await sleep(100); };
const limit = setTimeout(() => { log('TIME LIMIT'); child?.kill(); process.exit(1); }, 55000);
start(); const sessionId = await open('session/new'); await quiet(800);
const prompt = async text => { log('>> session/prompt', text); const r = await send('session/prompt', { sessionId, prompt: [{ type: 'text', text }] }); log('prompt response', r.error ?? { stopReason: r.result.stopReason, promptId: r.result._meta?.promptId }); };
await prompt(kase === 'goal-typed' ? '/goal finish the job' : 'go'); if (/^goal-next/.test(kase) || /^next-(at-once|then-stop|stop-twice)$/.test(kase)) await prompt('next'); await quiet(kase === 'stop' ? 4000 : 6500);
if (kase === 'restored') { child.kill(); await sleep(1500); log('--- new process, session/load'); start(); await open('session/load', { sessionId }); await quiet(800); await prompt('next'); await quiet(1500); }
log('self-started turns announced:', selfTurns); clearTimeout(limit); child.kill(); await sleep(400); process.exit(0);
