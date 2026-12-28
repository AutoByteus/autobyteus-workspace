#!/usr/bin/env node
// Provider-free, test-owned Codex app-server (autobyteus-646 E2E). No Codex binary, model or credentials.
// `--version` prints a Codex version; `app-server` speaks the JSON-RPC the server uses:
// - initialize, account/read (signed in), model/list (CODEX_FAKE_MODEL), skills/list, thread/start, thread/resume,
//   thread/unsubscribe, turn/interrupt;
// - while the state says `"refuseThreads": true`, thread/start and thread/resume fail, so a runtime does not start
//   (autobyteus-98);
// - thread/backgroundTerminals/list: empty, unless a turn of the thread had `START_BACKGROUND` in its text; that thread
//   then lists one running command until the state says `"backgroundEnded": true` (autobyteus-98);
// - account/rateLimits/read: while the state says `limit`, the 5-hour window is used up until CODEX_FAKE_RESET_AT
//   (an ISO time), so the runtime's limits read shows the model blocked; otherwise 10 % used.
//   Mode "credits" reports the same 0 % remaining but has credits for a successful turn. `"reported": false` in
//   the state keeps the read at 10 % while turns fail (a limit the runtime's read does not show yet);
// - turn/start: `turn/started`, then, by the state file CODEX_FAKE_STATE ({"mode":"ok"|"limit"|"error"|"credits"}, read per turn):
//   ok    -> one agent message "CODEX_OK <n>" and `turn/completed` (completed);
//   error -> same terminal signals for an ordinary server error, not a usage limit.
//   limit -> the three terminal errors of one turn, as Codex sends them for a used-up limit: the `error` notification
//            (codexErrorInfo usageLimitExceeded, willRetry false), `thread/status/changed` to failed, and
//            `turn/completed` (failed, the same codexErrorInfo); `HOLD_LIMIT:<ms>` in a turn's text holds them that long.
//   `HOLD_TURN:<ms>` in an ok turn's text keeps the turn running that long before it answers. A held turn that is
//   interrupted ends as Codex ends it: the response, the thread idle, then `turn/completed` (interrupted) (autobyteus-98).
//   With `IGNORE_INTERRUPT` in its text the held turn is a program that stopped answering: an interrupt gets no response
//   and the turn ends only when its hold is over. Each interrupt goes to CODEX_FAKE_LOG.interrupts.jsonl ({threadId}).
// Each turn/start is logged to CODEX_FAKE_LOG ({threadId, turnId, model, effort, text, mode}), one JSON line.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import readline from 'node:readline';

const MODEL = process.env.CODEX_FAKE_MODEL || 'gpt-e2e';
if (process.argv[2] === '--version') {
  process.stdout.write('codex-cli 0.163.0\n');
  process.exit(0);
}
const state = () => {
  const file = process.env.CODEX_FAKE_STATE;
  try { return file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { mode: 'ok' }; } catch { return { mode: 'ok' }; }
};
const resetSeconds = () => Math.floor(Date.parse(process.env.CODEX_FAKE_RESET_AT || '2026-11-27T09:00:00.000Z') / 1000);
let nextThread = 1;
let nextTurn = 1;
const threadModels = new Map();
const backgroundThreads = new Set();
// Thread id -> its turn that is being held open, so that an interrupt can end it.
const heldTurns = new Map();
const holdTurn = (threadId, turn, ms, end, ignoresInterrupt = false) => heldTurns.set(threadId,
  { turn, ignoresInterrupt, timer: setTimeout(() => { heldTurns.delete(threadId); end(); }, ms) });
// RC-771H only. Exercise the Agent Tools descriptor handed to the test Codex thread, never a real Codex account.
const delegatedTools = new Map();
const callBudgetProbe = async (server) => {
  const local = new URL(server.url);
  if (!['127.0.0.1', 'localhost'].includes(local.hostname) || local.protocol !== 'http:'
    || !server.enabled_tools.includes('delegate_task') || server.tool_timeout_sec !== 3600) throw new Error('Bad test thread configuration');
  const { Client, StreamableHTTPClientTransport } = await import('@modelcontextprotocol/client');
  const client = new Client({ name: 'codex-peer-budget-fixture', version: '1.0.0' });
  try {
    await client.connect(new StreamableHTTPClientTransport(local));
    const reply = await client.callTool({ name: 'delegate_task', arguments: {
      node: 'beta-node', recipient_address: '/blank_slate', description: 'Peer budget V48. Reply OK.',
    } }, { timeout: server.tool_timeout_sec * 1000 });
    return 'CALLED:' + JSON.stringify(reply);
  } finally { await client.close(); }
};
const send = value => process.stdout.write(`${JSON.stringify(value)}\n`);
const notify = (method, params) => send({ method, params });
const textOf = (input) => (Array.isArray(input) ? input : []).map((part) => typeof part?.text === 'string' ? part.text : '').join('\n');

for await (const line of readline.createInterface({ input: process.stdin })) {
  let message;
  try { message = JSON.parse(line); } catch { continue; }
  const { id, method, params = {} } = message;
  if (id === undefined) continue;
  let result = {};
  if (method === 'initialize') result = { userAgent: 'codex-fake/0.163.0' };
  if (method === 'account/read') result = { account: { type: 'chatgpt', email: 'e2e@example.invalid', planType: 'plus' }, requiresOpenaiAuth: true };
  if (method === 'account/rateLimits/read') {
    const { mode, reported } = state();
    const used = (mode === 'limit' || mode === 'credits') && reported !== false ? 100 : 10;
    result = { rateLimits: { limitId: 'codex', primary: { usedPercent: used, windowDurationMins: 300, resetsAt: resetSeconds() },
      secondary: { usedPercent: 20, windowDurationMins: 10080, resetsAt: resetSeconds() + 86400 }, credits: { hasCredits: mode === 'credits', unlimited: false } } };
  }
  if (method === 'model/list') {
    result = { data: [{ id: MODEL, model: MODEL, displayName: 'GPT E2E', isDefault: true, defaultReasoningEffort: 'medium',
      supportedReasoningEfforts: [{ reasoningEffort: 'low' }, { reasoningEffort: 'medium' }, { reasoningEffort: 'high' }] }], nextCursor: null };
  }
  if (method === 'skills/list') result = { data: [] };
  if (method === 'thread/backgroundTerminals/list') {
    const running = backgroundThreads.has(params.threadId) && !state().backgroundEnded;
    result = { data: running ? [{ itemId: `${params.threadId}-command`, processId: 'background-1', command: 'sleep 600' }] : [], nextCursor: null };
  }
  if ((method === 'thread/start' || method === 'thread/resume') && state().refuseThreads) {
    send({ id, error: { code: -32000, message: 'Codex E2E fake: threads are refused.' } });
    continue;
  }
  if (method === 'thread/start') {
    const threadId = `fake-thread-${process.pid}-${nextThread++}`;
    threadModels.set(threadId, params.model ?? MODEL);
    if (process.env.CODEX_FAKE_PEER_BUDGET === '1') delegatedTools.set(threadId, params.config?.mcp_servers?.autobyteus_agent_tools);
    result = { thread: { id: threadId }, model: params.model ?? MODEL };
  }
  if (method === 'thread/resume') result = { thread: { id: params.threadId }, model: params.model ?? MODEL };
  if (method === 'turn/interrupt' && process.env.CODEX_FAKE_LOG) {
    appendFileSync(`${process.env.CODEX_FAKE_LOG}.interrupts.jsonl`, `${JSON.stringify({ threadId: params.threadId })}\n`);
  }
  if (method === 'turn/interrupt' && heldTurns.get(params.threadId)?.ignoresInterrupt) continue;
  if (method === 'turn/interrupt' && heldTurns.has(params.threadId)) {
    const held = heldTurns.get(params.threadId);
    heldTurns.delete(params.threadId);
    clearTimeout(held.timer);
    send({ id, result });
    notify('thread/status/changed', { threadId: params.threadId, status: { type: 'idle' } });
    notify('turn/completed', { threadId: params.threadId, turn: { ...held.turn, status: 'interrupted', error: null } });
    continue;
  }
  if (method === 'turn/start') {
    // A turn id is unique across processes, as Codex's are: a node restart resumes a thread in a new process whose counter starts at 1 again,
    // and two turns of one thread with one id (the failed turn and the continue turn) are one turn to every client (autobyteus-83, MSP-83-3).
    const turn = { id: `${params.threadId}-turn-${process.pid}-${nextTurn++}` };
    const requested = state().mode;
    const mode = requested === 'limit' || requested === 'error' ? requested : 'ok';
    if (process.env.CODEX_FAKE_LOG) {
      appendFileSync(process.env.CODEX_FAKE_LOG, `${JSON.stringify({ threadId: params.threadId, turnId: turn.id,
        model: params.model ?? threadModels.get(params.threadId) ?? null, effort: params.effort ?? null, text: textOf(params.input), mode })}\n`);
    }
    send({ id, result: { turn } });
    notify('turn/started', { threadId: params.threadId, turn });
    if (textOf(params.input).includes('START_BACKGROUND')) backgroundThreads.add(params.threadId);
    if (mode === 'ok') {
      const probe = process.env.CODEX_FAKE_PEER_BUDGET === '1' && textOf(params.input).includes('CASE:RC-771H');
      const text = probe ? await callBudgetProbe(delegatedTools.get(params.threadId)) : `CODEX_OK ${turn.id}`;
      const answer = () => {
        const item = { type: 'agentMessage', id: `${turn.id}-msg`, text };
        notify('item/started', { threadId: params.threadId, turnId: turn.id, item: { ...item, text: '' } });
        notify('item/agentMessage/delta', { threadId: params.threadId, turnId: turn.id, itemId: item.id, delta: item.text });
        notify('item/completed', { threadId: params.threadId, turnId: turn.id, item });
        notify('turn/completed', { threadId: params.threadId, turn: { ...turn, status: 'completed', error: null } });
      };
      const heldMs = Number(/HOLD_TURN:(\d+)/.exec(textOf(params.input))?.[1] ?? 0);
      if (heldMs > 0) holdTurn(params.threadId, turn, heldMs, answer, textOf(params.input).includes('IGNORE_INTERRUPT'));
      else answer();
    } else {
      const error = mode === 'error'
        ? { message: 'Model service unavailable.', codexErrorInfo: 'internalServerError', additionalDetails: null }
        : { message: "You've hit your usage limit. Try again later.", codexErrorInfo: 'usageLimitExceeded', additionalDetails: null };
      const fail = () => {
        notify('error', { threadId: params.threadId, turnId: turn.id, error, willRetry: false });
        notify('thread/status/changed', { threadId: params.threadId, turnId: turn.id, status: { type: 'failed' } });
        notify('turn/completed', { threadId: params.threadId, turn: { ...turn, status: 'failed', error } });
        if (process.env.CODEX_FAKE_LOG) appendFileSync(`${process.env.CODEX_FAKE_LOG}.ends.jsonl`, `${JSON.stringify({ turnId: turn.id, endedAt: new Date().toISOString() })}\n`);
      };
      // `HOLD_LIMIT:<ms>` in the turn's text keeps the turn running that long before it fails (a turn still at work when
      // a switch arrives); the end's time goes to CODEX_FAKE_LOG.ends.jsonl ({turnId, endedAt}).
      const holdMs = Number(/HOLD_LIMIT:(\d+)/.exec(textOf(params.input))?.[1] ?? 0);
      if (holdMs > 0) holdTurn(params.threadId, turn, holdMs, fail); else fail();
    }
    continue;
  }
  send({ id, result });
}
