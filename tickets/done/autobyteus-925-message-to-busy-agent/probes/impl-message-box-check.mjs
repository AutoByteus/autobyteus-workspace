#!/usr/bin/env node
// autobyteus-925, implementation self-check of the message box (UC-016, REQ-011, AC-015) in the real desktop renderer and
// the phone bundle against a real node. Not an API/E2E suite.
//
// Stack (owned, removed at the end): this worktree's built node on a temp data root and HOME; a scripted LM
// Studio-compatible model (in this process) for the native AutoByteus runtime, whose first answer runs a real shell
// command and which can hold an answer to keep a turn running; `nuxt dev`; headless Chrome. No inference, no keys.
// Refusal: the page's own SEND_MESSAGE whose text holds REFUSE is not forwarded to the node; the page gets the node's
// refusal in that stream's own shape instead (no scripted runtime refuses a send): a standalone run's and an Org's
// AGENT_COMMAND_ACK, a Team's ERROR.
//
// Stopping: each Stop frame is forwarded 2.5 s late, so the page stays in "Stopping…" long enough to type and press Enter.
//
// Prerequisites: `pnpm -C autobyteus-server-ts build`; `pnpm -C autobyteus-web build:mobile-web` (unless --no-phone).
// Run: node <this file> --output-dir <fresh dir> [--no-phone]
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, redactCredentials, withNodeCredential } from '../../../../autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from '../../../../autobyteus-web/tests/e2e/fixtures/dev-server-ready.mjs';

attachToProbeProcess();
const repoDir = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'));
const webDir = path.join(repoDir, 'autobyteus-web');
const serverDir = path.join(repoDir, 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');

const argIndex = process.argv.indexOf('--output-dir');
if (argIndex < 0) throw new Error('--output-dir <fresh dir> is required');
const outputDir = path.resolve(process.argv[argIndex + 1]);
fs.mkdirSync(outputDir, { recursive: true });
if (fs.readdirSync(outputDir).length) throw new Error('The output directory must be empty');
const withPhone = !process.argv.includes('--no-phone');
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const PHONE_HOST = '192.168.77.81';
const MODEL_KEY = 'message-box-fixture';
const SEND = 'Send message';
const STOP = 'Stop generation';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, predicate, timeout = 60_000) => {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(200); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const exited = (c) => !c || c.exitCode !== null || c.signalCode !== null;

// ---------------------------------------------------------------- evidence
const evidence = { check: 'impl-message-box', head: execFileSync('git', ['-C', repoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
  startedAt: new Date().toISOString(), node: process.version, cases: {}, browserErrors: [], cleanup: {} };
let root = '';
const sanitize = (value) => JSON.parse(redactCredentials(JSON.stringify(value ?? null)).split(root || '\u0000').join('<probe-root>').split(repoDir).join('<worktree>').split(os.homedir()).join('~'));
const save = () => fsp.writeFile(path.join(outputDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
let casePage = null;
const runCase = async (id, description, fn) => {
  console.log(`${id} start: ${description}`);
  const steps = [];
  const step = (name, value) => { steps.push({ name, value: sanitize(value) }); console.log(`  ${name}: ${JSON.stringify(sanitize(value))}`); };
  const check = (name, ok, value) => {
    step(`${ok ? 'ok  ' : 'FAIL'} ${name}`, value ?? null);
    if (!ok) throw new Error(name);
  };
  try {
    await fn(step, check);
    evidence.cases[id] = { result: 'Pass', description, steps };
    console.log(`${id} Pass`);
  } catch (e) {
    await casePage?.screenshot({ path: path.join(outputDir, `${id}-at-failure.png`) }).catch(() => undefined);
    evidence.cases[id] = { result: 'Fail', description, message: sanitize(e.message), steps };
    console.log(`${id} Fail: ${e.message}`);
  }
  await save();
};

// ---------------------------------------------------------------- the scripted model
class ScriptedModel {
  scripts = new Map(); releases = new Map(); held = new Map(); server = null; origin = ''; userTexts = new Map();
  script(caseId, steps) { this.scripts.set(caseId, [...steps]); }
  isHolding(caseId) { return this.held.get(caseId) === true; }
  release(caseId) { this.releases.get(caseId)?.(); }
  async listen() {
    this.server = http.createServer((req, res) => void this.handle(req, res).catch((e) => { res.statusCode = 500; res.end(String(e)); }));
    await new Promise((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    this.origin = `http://127.0.0.1:${this.server.address().port}`;
  }
  async close() { this.server?.closeAllConnections(); await new Promise((resolve) => this.server ? this.server.close(() => resolve()) : resolve()); }
  async handle(req, res) {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = '';
    for await (const part of req) raw += part;
    const body = JSON.parse(raw);
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const caseId = JSON.stringify(messages).match(/CASE:([A-Z0-9-]+)/)?.[1] ?? 'unknown';
    const steps = Array.isArray(body.tools) && body.tools.length ? this.scripts.get(caseId) : undefined;
    // What the model was given by the user so far: proof that a message sent mid-turn reached the running turn.
    if (steps) this.userTexts.set(caseId, messages.filter((m) => m.role === 'user').map((m) => JSON.stringify(m.content).slice(0, 80)));
    let reply = { text: 'OK.' };
    if (steps?.length) {
      if (steps[0] === 'HOLD') {
        steps.shift();
        this.held.set(caseId, true);
        await new Promise((resolve) => this.releases.set(caseId, resolve));
        this.held.set(caseId, false);
      }
      reply = steps.shift() ?? reply;
    }
    const calls = (reply.commands ?? []).map((command, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: 'function', function: { name: 'run_bash', arguments: JSON.stringify({ command }) } }));
    const frame = (delta, finish) => `data: ${JSON.stringify({ id: `fixture-${randomUUID().slice(0, 8)}`, object: 'chat.completion.chunk', created: 1, model: MODEL_KEY, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    let out = '';
    if (reply.text) out += frame({ role: 'assistant', content: reply.text }, null);
    if (calls.length) out += frame({ ...(reply.text ? {} : { role: 'assistant' }), tool_calls: calls }, null);
    out += frame({}, calls.length ? 'tool_calls' : 'stop');
    res.end(`${out}data: [DONE]\n\n`);
  }
}
const model = new ScriptedModel();

// ---------------------------------------------------------------- stack
const stack = { backend: null, frontend: null, port: 0, baseUrl: '', frontendPort: 0, frontendUrl: '', dataDir: '', home: '', workspace: '' };
const spawnLogged = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(outputDir, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => log.write(d));
  child.stderr.on('data', (d) => log.write(d));
  child.once('close', () => log.end());
  return child;
};
const stopGroup = async (child) => {
  if (exited(child)) return 'not-running';
  try { process.kill(-child.pid, 'SIGTERM'); } catch { return 'gone'; }
  await waitFor('owned process exit', () => exited(child), 20_000).catch(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } });
  return 'terminated';
};
/** Never a server on the user's own data: refuse a data root under ~/.autobyteus. */
const refuseUserData = (env) => {
  const userData = path.join(os.homedir(), '.autobyteus');
  const relative = path.relative(userData, fs.realpathSync(stack.dataDir));
  if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) throw new Error('Refusing to start a server on data under ~/.autobyteus');
  const inherited = Object.keys(env).filter((k) => /^ENABLE_|_API_KEY$/.test(k));
  if (inherited.length) throw new Error('Refusing to start a server with inherited ENABLE_* or *_API_KEY');
};
const startBackend = async () => {
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: stack.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'production',
    AUTOBYTEUS_SERVER_HOST: stack.baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl, LMSTUDIO_HOSTS: model.origin });
  refuseUserData(env);
  const fileEnv = ['APP_ENV', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS', 'LMSTUDIO_HOSTS'].map((k) => `${k}=${env[k]}`).join('\n');
  await fsp.writeFile(path.join(stack.dataDir, '.env'), `${fileEnv}\n`, { mode: 0o600 });
  stack.backend = spawnLogged(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(stack.port), '--data-dir', stack.dataDir], serverDir, env, 'backend');
  await waitFor('backend health', async () => { if (exited(stack.backend)) throw new Error('backend exited'); return (await fetch(`${stack.baseUrl}/rest/health`)).ok; }, 300_000);
};
const startFrontend = async () => {
  const ws = stack.baseUrl.replace(/^http/, 'ws');
  stack.frontend = spawnLogged('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(stack.frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: stack.baseUrl, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await waitFor('frontend', async () => { if (exited(stack.frontend)) throw new Error('Nuxt exited'); return (await fetch(stack.frontendUrl)).ok; }, 300_000);
  await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 300_000 });
};
const gql = async (query, variables = {}) => {
  const body = await (await fetch(`${stack.baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors).slice(0, 400)}`);
  return body.data;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${stack.baseUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  const text = await response.text(); let parsed = text; try { parsed = JSON.parse(text); } catch { /* text */ }
  return { status: response.status, body: parsed };
};

// ---------------------------------------------------------------- the page
let browser;
const frames = []; // Every command the page sent over a run socket, by type.
/** The node's refusal of one send, as the stream it went over says it. */
const refusalOf = (url, { payload }) => {
  const message = 'Input was refused.';
  if (url.includes('/ws/agent-team/')) return { type: 'ERROR', payload: { code: 'TEAM_SEND_MESSAGE_REJECTED', message, change_sequence: null,
    agent_run_id: payload.agent_run_id, error_scope: null, error_effect: null, turn_id: null, occurred_at: new Date().toISOString() } };
  if (url.includes('/ws/agent-org/')) return { type: 'AGENT_COMMAND_ACK', payload: { root_subject_kind: payload.root_subject_kind, root_run_id: payload.root_run_id,
    command_id: payload.command_id, command_type: 'SEND_MESSAGE', target_agent_run_id: payload.target_agent_run_id, state: 'rejected', code: 'RUNTIME_REJECTED', message } };
  return { type: 'AGENT_COMMAND_ACK', payload: { command_type: 'SEND_MESSAGE', run_id: payload.agent_run_id ?? '', message_id: payload.message_id, dedupe_key: payload.dedupe_key,
    state: 'rejected', accepted: false, duplicate: false, occurred_at: new Date().toISOString(), code: 'RUNTIME_REJECTED', message } };
};
/** The desktop stands for the app's owner; the phone pairs and holds its own token. */
const newContext = async (options, { owner = true } = {}) => {
  const context = await browser.newContext(options);
  if (owner) await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  await context.routeWebSocket(/\/ws\/agent(-team|-org)?\//, (socket) => {
    const server = socket.connectToServer();
    socket.onMessage((data) => {
      let message = null;
      try { message = JSON.parse(String(data)); } catch { /* not JSON */ }
      if (message?.type) frames.push({ type: message.type, content: message.payload?.content ?? null });
      if (message?.type === 'SEND_MESSAGE' && String(message.payload?.content).includes('REFUSE')) {
        socket.send(JSON.stringify(refusalOf(socket.url(), message)));
        return;
      }
      if (message?.type === 'INTERRUPT_GENERATION') { setTimeout(() => server.send(data), 2_500); return; }
      server.send(data);
    });
  });
  return context;
};
const watch = (page, label) => {
  page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push({ page: label, line: sanitize(m.text()).slice(0, 300) }); });
  page.on('pageerror', (e) => evidence.browserErrors.push({ page: label, line: sanitize(`pageerror ${e.message}`).slice(0, 300) }));
};
const nuxtReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 120_000 });
/** The button changes colour over 200 ms: a screenshot waits for it. */
const shot = async (page, name) => { await sleep(400); await page.screenshot({ path: path.join(outputDir, `${name}.png`) }); };
const textarea = (page) => page.locator('textarea.composer-text:visible').last();
const button = (page) => page.locator(`button[aria-label="${SEND}"]:visible, button[aria-label="${STOP}"]:visible, button[aria-label="Stopping…"]:visible`).last();
const buttonState = async (page) => `${await button(page).getAttribute('aria-label')}${await button(page).isEnabled() ? '' : ' (disabled)'}`;
/** The open run's context, whichever kind of run it is. */
const conversation = (page) => page.evaluate(() => {
  const context = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('activeContext')?.activeAgentContext;
  if (!context) return null;
  const { state } = context;
  const part = (segment) => segment.type === 'error' ? `[error ${segment.code}: ${segment.message}]`
    : segment.invocationId ? `[${segment.toolName ?? segment.type} ${segment.status}]` : String(segment.content ?? '').replace(/\s+/g, ' ').slice(0, 40);
  return { status: state.currentStatus, sending: context.submissionPending,
    tray: (state.pendingMessages ?? []).map((m) => m.text),
    rows: state.conversation.messages.map((m) => m.type === 'user' ? `user: ${m.text.slice(0, 60)}` : `agent: ${m.segments.map(part).join(' ')}`) };
});
const stateNow = async (page) => ({ button: await buttonState(page), box: await textarea(page).inputValue(), ...(await conversation(page)) });
const waitButton = (page, label, timeout = 60_000) => waitFor(`button "${label}"`, async () => (await buttonState(page)) === label, timeout);
const sendingEnded = async (page, since) => {
  await waitFor('"sending" ended', async () => (await conversation(page)).sending === false, 30_000);
  return { msAfterTheSend: Date.now() - since };
};
const sentContents = () => frames.filter((f) => f.type === 'SEND_MESSAGE').map((f) => f.content);
const stops = () => frames.filter((f) => f.type === 'INTERRUPT_GENERATION').length;

/**
 * AC-015's journey on the open run: a long command, a refused send, two messages into the running turn (Enter, then the
 * button), an empty box that Enter leaves alone, the turn's end, then a held turn stopped by the button.
 */
const journey = async ({ page, id, caseId, step, check, textComesBack = false }) => {
  model.script(caseId, [{ commands: ['sleep 20; echo first-command-done'] }, 'HOLD', { text: 'I have your later messages.' }, 'HOLD', { text: 'never' }]);
  await textarea(page).fill(`CASE:${caseId} run the long command`);
  await waitButton(page, SEND);
  await textarea(page).press('Enter');
  await waitFor('the command running', async () => (await conversation(page))?.rows.some((r) => /run_bash (executing|running)/.test(r)), 60_000);
  await waitButton(page, STOP);
  step('while the command runs, empty box', await stateNow(page));

  // Refused first: the node never gets it, so nothing waits and the command certainly still runs when the refusal
  // shows (a waiting message moves a running command to the background after 3 s, autobyteus-925 REQ-002).
  const refusedText = `${caseId} REFUSE first message`;
  await textarea(page).fill(refusedText);
  await waitButton(page, SEND, 15_000);
  await textarea(page).press('Enter');
  await waitFor('the refusal shown', async () => (await conversation(page)).rows.some((r) => r.includes('Input was refused.')), 15_000);
  await sleep(800);
  const refused = await stateNow(page);
  await shot(page, `${id}-1-refused-send`);
  step('after the refused send', refused);
  check('the refusal leaves the agent and the command working', refused.status === 'running' && refused.sending === false && refused.rows.some((r) => /run_bash (executing|running)/.test(r)), refused.status);
  check('the refused message stands above its error, not in the tray', !refused.tray.some((t) => t.includes('REFUSE'))
    && refused.rows.findIndex((r) => r.includes('REFUSE')) === refused.rows.findIndex((r) => r.includes('Input was refused.')) - 1, refused.rows);
  if (textComesBack) {
    check('the text is back in the box and the button is Send', refused.box === refusedText && refused.button === SEND, { box: refused.box, button: refused.button });
    await textarea(page).fill('');
    await waitButton(page, STOP, 15_000);
    step('the box emptied', { button: await buttonState(page) });
  } else {
    check('the box stays empty and the button is Stop', refused.box === '' && refused.button === STOP, { box: refused.box, button: refused.button });
  }

  await textarea(page).fill(`${caseId} second message`);
  await waitButton(page, SEND);
  await shot(page, `${id}-2-draft-while-working`);
  const stopsBefore = stops();
  let sentAt = Date.now();
  await textarea(page).press('Enter');
  await waitFor('the box empty', async () => (await textarea(page).inputValue()) === '', 15_000);
  await waitButton(page, STOP, 15_000);
  step('after Enter', await stateNow(page));
  step('"sending" ended', await sendingEnded(page, sentAt));

  await textarea(page).fill(`${caseId} third message`);
  await waitButton(page, SEND, 15_000);
  sentAt = Date.now();
  await button(page).click();
  await waitButton(page, STOP, 15_000);
  step('"sending" ended', await sendingEnded(page, sentAt));
  const afterTwo = await stateNow(page);
  await shot(page, `${id}-3-two-messages-sent`);
  step('after the button', afterTwo);
  const two = sentContents().filter((c) => c === `${caseId} second message` || c === `${caseId} third message`);
  check('both messages left the page, no Stop', two.length === 2 && stops() === stopsBefore, { sent: two, stops: stops() - stopsBefore });
  check('the turn and the command go on', afterTwo.status === 'running' && afterTwo.rows.some((r) => /run_bash (executing|running)/.test(r)), afterTwo.status);

  await textarea(page).press('Enter');
  await sleep(1_500);
  check('Enter on the empty box does nothing', stops() === stopsBefore && (await conversation(page)).status === 'running', { stops: stops() - stopsBefore });

  await waitFor('the command ended and the model asked again', () => model.isHolding(caseId), 90_000);
  step('the model was given these user messages', model.userTexts.get(caseId));
  check('both messages reached the running turn', ['second message', 'third message'].every((t) => model.userTexts.get(caseId).some((u) => u.includes(t))), model.userTexts.get(caseId));
  model.release(caseId);
  await waitFor('the turn ended', async () => (await conversation(page)).status !== 'running', 60_000);
  await sleep(1_000);
  const ended = await stateNow(page);
  await shot(page, `${id}-4-turn-ended`);
  step('the turn ended', ended);
  check('the command succeeded and the tray is empty', ended.rows.some((r) => r.includes('run_bash success')) && ended.tray.length === 0, ended.tray);
  check('an idle run with an empty box: Send, disabled', ended.button === `${SEND} (disabled)`, ended.button);

  await textarea(page).fill(`${caseId} a turn to stop`);
  await textarea(page).press('Enter');
  await waitFor('the held turn', () => model.isHolding(caseId), 60_000);
  await waitButton(page, STOP);
  await textarea(page).fill('a draft kept through the Stop');
  await waitButton(page, SEND, 15_000);
  await textarea(page).fill('');
  await waitButton(page, STOP, 15_000);
  const beforeStop = stops();
  await button(page).click();
  await waitFor('"Stopping…"', async () => (await buttonState(page)) === 'Stopping… (disabled)', 10_000);
  const typed = `${caseId} typed while stopping`;
  await textarea(page).fill(typed);
  await textarea(page).press('Enter');
  await sleep(500);
  const stopping = await stateNow(page);
  await shot(page, `${id}-5-stopping-with-text`);
  check('during "Stopping…" nothing is sent and the text stays', stopping.button === 'Stopping… (disabled)' && stopping.box === typed && !sentContents().includes(typed), { button: stopping.button, box: stopping.box });
  await waitFor('the turn stopped', async () => (await conversation(page)).status !== 'running', 60_000);
  model.release(caseId);
  await sleep(800);
  check('the empty box\'s button stopped the turn; the text is still there to send', stops() === beforeStop + 1 && (await buttonState(page)) === SEND && (await textarea(page).inputValue()) === typed,
    { stops: stops() - beforeStop, button: await buttonState(page) });
  await textarea(page).fill('');
  await waitButton(page, `${SEND} (disabled)`, 15_000);
};

// ---------------------------------------------------------------- main
const writeFile = async (file, content) => { await fsp.mkdir(path.dirname(file), { recursive: true }); await fsp.writeFile(file, content); };
const main = async () => {
  root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'ab925-box-')));
  stack.dataDir = path.join(root, 'server-data'); stack.home = path.join(root, 'home'); stack.workspace = path.join(root, 'workspace');
  for (const dir of [stack.dataDir, stack.home, stack.workspace]) await fsp.mkdir(dir, { recursive: true });
  stack.port = await freePort(); stack.baseUrl = `http://127.0.0.1:${stack.port}`;
  stack.frontendPort = await freePort(); stack.frontendUrl = `http://127.0.0.1:${stack.frontendPort}`;
  if (!fs.existsSync(appEntry)) throw new Error('Build the server first');
  if (withPhone && !fs.existsSync(path.join(webDir, 'dist', 'public', 'index.html'))) throw new Error('Build the phone bundle first');
  await model.listen();
  await startBackend();
  const frontendStarting = startFrontend();

  const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier);
  const modelId = models.find((id) => id.startsWith(MODEL_KEY));
  if (!modelId) throw new Error('the scripted model is not listed');
  const launch = { runtimeKind: 'autobyteus', llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: stack.workspace, llmConfig: null };
  const agentDef = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: `${name} (check)`, instructions: 'Run the command you are asked to run.', toolNames: ['run_bash'] } })).createAgentDefinition.id;
  const soloDef = await agentDef('Box Solo');
  const pack = path.join(root, 'packages', 'box-pack');
  const crew = path.join(pack, 'agent-teams', 'box-crew');
  await writeFile(path.join(crew, 'team.md'), '---\nname: Box Crew\ndescription: Box Crew team (check)\n---\n\nRun the command.\n');
  await writeFile(path.join(crew, 'team-config.json'), `${JSON.stringify({ coordinatorMemberName: 'lead', members: [
    { memberName: 'lead', ref: 'lead', refScope: 'team_local' }, { memberName: 'helper', ref: 'helper', refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2)}\n`);
  for (const [member, name] of [['lead', 'Box Lead'], ['helper', 'Box Helper']]) {
    await writeFile(path.join(crew, 'agents', member, 'agent.md'), `---\nname: ${name}\ndescription: ${name} (check)\n---\n\nRun the command you are asked to run.\n`);
    await writeFile(path.join(crew, 'agents', member, 'agent-config.json'), `${JSON.stringify({ toolNames: ['run_bash'] }, null, 2)}\n`);
  }
  await gql('mutation($input:ImportAgentPackageInput!){importAgentPackage(input:$input){packageId}}', { input: { source: pack, sourceKind: 'LOCAL_PATH' } });
  const teamDef = await waitFor('the Team definition', async () => (await gql('{ agentTeamDefinitions { id name } }')).agentTeamDefinitions.find((t) => t.name === 'Box Crew'));
  const memberIds = await waitFor('the Team\'s agent definitions', async () => {
    const all = (await gql('{ agentDefinitions { id name } }')).agentDefinitions;
    const found = { lead: all.find((a) => a.name === 'Box Lead')?.id, helper: all.find((a) => a.name === 'Box Helper')?.id };
    return found.lead && found.helper ? found : null;
  });
  const orgMember = await agentDef('Box Org Worker');
  const orgDef = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}',
    { i: { name: 'Box Office', description: 'check', instructions: 'Run the command.', handoffs: [],
      members: [{ memberName: 'worker', ref: orgMember, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;

  await frontendStarting;
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  const desktopContext = await newContext({ viewport: { width: 1440, height: 900 } });
  const desk = await desktopContext.newPage(); watch(desk, 'desktop'); casePage = desk;
  // A cold Nuxt dev server reloads a page the first time its route pulls new dependencies: visit the routes once first.
  for (const route of ['/workspace', '/chat']) { await desk.goto(`${stack.frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 120_000 }); await nuxtReady(desk).catch(() => undefined); await desk.waitForTimeout(3_000); }

  await runCase('MB-01', 'Standalone agent, desktop (AC-015)', async (step, check) => {
    const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: soloDef, ...launch } })).createAgentRun;
    if (!created.success) throw new Error(created.message);
    await desk.goto(`${stack.frontendUrl}/chat?id=${created.runId}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await textarea(desk).waitFor({ timeout: 60_000 });
    await sleep(1_500);
    await journey({ page: desk, id: 'MB-01', caseId: 'SOLO', step, check });
  });

  await runCase('MB-02', 'Team member (the coordinator), desktop (AC-015)', async (step, check) => {
    const created = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
      teamDefinitionId: teamDef.id, teamConfigs: [{ teamAddress: '/', ...launch }],
      memberConfigs: ['lead', 'helper'].map((m) => ({ memberAddress: `/${m}`, agentDefinitionId: memberIds[m], ...launch })) } })).createAgentTeamRun;
    if (!created.success) throw new Error(created.message);
    const treeFile = path.join(stack.dataDir, 'memory', 'agent_teams', created.teamRunId, 'team_run_execution_tree.json');
    const tree = await waitFor('the Team\'s execution tree', async () => JSON.parse(await fsp.readFile(treeFile, 'utf8')));
    const lead = tree.rootTeam.members.find((m) => m.address === '/lead').agentRunId;
    await desk.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${created.teamRunId}&workspaceExecutionAgentRunId=${lead}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await textarea(desk).waitFor({ timeout: 60_000 });
    await sleep(2_500);
    await journey({ page: desk, id: 'MB-02', caseId: 'TEAM', step, check, textComesBack: true });
  });

  await runCase('MB-03', 'Org member, desktop (AC-015)', async (step, check) => {
    const created = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
      { i: { agentOrgDefinitionId: orgDef, rootConfiguration: launch, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    if (!created.success) throw new Error(created.message);
    await desk.goto(`${stack.frontendUrl}/workspace?rootSubjectKind=agent_org&definitionId=${orgDef}&orgRunId=${created.agentOrgRunId}&mode=active`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await desk.locator('button[aria-label^="worker,"]').first().click({ timeout: 60_000 });
    await textarea(desk).waitFor({ timeout: 60_000 });
    await sleep(2_500);
    await journey({ page: desk, id: 'MB-03', caseId: 'ORG', step, check, textComesBack: true });
  });

  if (withPhone) {
    await runCase('MB-04', 'Standalone agent, phone bundle (AC-015: the same on the phone)', async (step, check) => {
      const phoneOrigin = `http://${PHONE_HOST}:${stack.port}`;
      if ((await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status !== 200) throw new Error('Phone Access on');
      const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Box Check Node', trustedPrivateHttpAcknowledged: true });
      if (pairing.status !== 201 || !pairing.body.mobileUrl) throw new Error(`pairing session ${pairing.status}`);
      const context = await newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' }, { owner: false });
      const phone = await context.newPage(); watch(phone, 'phone'); casePage = phone;
      await phone.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await phone.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
      await phone.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });
      const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: soloDef, ...launch } })).createAgentRun;
      if (!created.success) throw new Error(created.message);
      await phone.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      const row = phone.locator(`[data-testid="mobile-run-row-agent:${created.runId}"]`);
      await row.waitFor({ timeout: 60_000 });
      await row.locator('[data-testid="mobile-run-open"]').click();
      await textarea(phone).waitFor({ timeout: 60_000 });
      await sleep(2_000);
      await journey({ page: phone, id: 'MB-04', caseId: 'PHONE', step, check });
    });
  }
};

try {
  await main();
} catch (e) {
  evidence.setupError = sanitize(e.message);
  console.log(`setup failed: ${e.message}`);
} finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stopGroup(stack.frontend);
  evidence.cleanup.backend = await stopGroup(stack.backend);
  await model.close();
  if (root) await fsp.rm(root, { recursive: true, force: true });
  evidence.finishedAt = new Date().toISOString();
  await save();
  const results = Object.entries(evidence.cases).map(([id, c]) => `${id} ${c.result}`);
  console.log(`cases: ${results.join(', ') || 'none'}; cleanup: ${JSON.stringify(evidence.cleanup)}; browser errors: ${evidence.browserErrors.length}`);
  process.exit(evidence.setupError || !results.length || results.some((r) => r.endsWith('Fail')) ? 1 : 0);
}
