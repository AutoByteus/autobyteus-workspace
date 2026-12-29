#!/usr/bin/env node
// Browser + server probe for a failed turn on the desktop (autobyteus-83): the card, the Error status and Continue, on the
// real stack. A test-owned server built from this worktree runs a Codex run on the scripted app-server
// (`autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs`: no model, no credentials) whose state file says
// whether a turn reaches the usage limit or answers. The web app runs with `nuxt dev` against that server; the browser is
// Chrome through playwright-core at 1440 px (the desktop window; dark context for TF-D-05).
//
// Cases:
//   TF-D-01 AC-001, AC-002  A run whose turn reached the usage limit: ONE card at the turn (title, reset time, guidance,
//                  Continue, the runtime's message behind a disclosure), no separate error row, the run reads Error in the
//                  list and the header.
//   TF-D-02 AC-003  A reload shows the same card once, the run still Error.
//   TF-D-03 AC-005, AC-006  Continue (the state file now answers): one new turn whose text is the continue text, the notice
//                  row "Continued after an error" (not a "You" message), the card keeps its text and loses its buttons,
//                  the model's answer follows, the run leaves Error; a second Continue is not offered.
//   TF-D-04 AC-004, AC-007  A second failure and a graceful server restart: two cards, Continue on the newest only; the
//                  stopped run reads Error (not Stopped) in the list and the header, and the cards stay.
//   TF-D-05        The same card, with its Switch model form open, in a dark window.
//   TF-D-06 AC-012, AC-013  Switch model on the latest card (the node's runtimes: the scripted Antigravity CLI is the one other
//                  runtime that can run): the form lists only what can run now (not the failed, blocked Codex model),
//                  "Switch and continue" switches the run in place and continues once: the switch marker row, then the
//                  continue notice, the answer on the new runtime, the run's launch changed, no Codex turn, the run out of Error.
//                  REQ-011: the continue row carries the hand-over under "Show the full message" (live, in the stored trace, after a reload).
//   TF-D-07 DEC-021  An Org's unit fails on the limit through the Org's own stream: the Org's row in the Runs view reads Error (live),
//                  still Error when the Org is stopped and the page loaded afresh, and leaves Error after the unit is continued.
//
// Prerequisite: `pnpm -C autobyteus-server-ts build`. Run: `node tests/e2e/agent-runs/turn-failure-desktop-probe.mjs`
// (`--output-dir=<dir>`, `--browser-executable=<path>`). About 3 minutes.
import { createWriteStream, existsSync, mkdtempSync, realpathSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, ownerHeaders, ownerSocketUrl, probeNodeEnvironment } from '../fixtures/probe-node-access.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const codexFake = path.join(serverDir, 'tests', 'fixtures', 'codex-usage-limit-app-server.mjs');
const agyFake = path.join(serverDir, 'tests', 'fixtures', 'agy-failure-cli.mjs');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
// --settings=all (or comma-separated case names) runs the paired switch matrix instead of TF-D.
const settings = arg('settings', '');
// --settings=proposal has its own AGY catalog. Do not mix it into the two-model settings matrix.
// --settings=settle exercises the same catalog with only the listener held (AC-030).
const lateLimit = settings === 'proposal' || settings === 'settle';
let provider;
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/turn-failure-desktop'));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const MODEL = 'gpt-e2e';
const AGENT = 'Failing Coder';
const RESET_AT = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 60_000) * 60_000).toISOString();
const CONTINUE_TEXT = 'Continue the task where it was left off.';
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', node: process.version, runId: null, cases: {}, browserErrors: [], outage: null, cleanup: {}, error: null };
/** The browser's console errors with their time: the probe stops the server on purpose once (TF-D-04), and a window's refused sockets then are expected. */
const browserErrorLog = [];
const note = text => browserErrorLog.push({ text, at: Date.now() });
const assert = (condition, message, details) => { if (!condition) throw Object.assign(new Error(message), { details }); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, timeoutMs = 60_000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'turn-failure-desktop-')));
const children = new Set();
const frontendPort = await freePort();
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const serverPort = await freePort();
const baseUrl = `http://127.0.0.1:${serverPort}`;
const dataDir = path.join(root, 'data');
const workspaceDir = path.join(root, 'workspace');
const stateFile = path.join(root, 'codex-state.json');
const turnLog = path.join(root, 'codex-turns.jsonl');
const setCodex = mode => fs.writeFile(stateFile, JSON.stringify({ mode }));

let server, frontend, browser;
const startServer = async () => {
  const log = createWriteStream(path.join(outputDir, 'server.log'), { flags: 'a' });
  const home = path.join(root, 'home');
  await fs.mkdir(home, { recursive: true });
  const preload = settings === 'settle'
    ? ['--import', path.join(webDir, 'tests/e2e/fixtures/hold-usage-limit-listener.mjs')] : [];
  const child = spawn(process.execPath, [...preload, appEntry, '--host', '127.0.0.1', '--port', String(serverPort), '--data-dir', dataDir], {
    cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'test', LOG_LEVEL: 'WARN', HTTP_ACCESS_LOG_MODE: 'off',
      AUTOBYTEUS_SERVER_HOST: baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, CODEX_APP_SERVER_COMMAND: codexFake, CODEX_FAKE_STATE: stateFile,
      CODEX_FAKE_LOG: turnLog, CODEX_FAKE_MODEL: MODEL, CODEX_FAKE_RESET_AT: RESET_AT,
      ...probeNodeEnvironment(), ...(settings
        ? { ANTIGRAVITY_CLI_COMMAND: lateLimit ? agyFake : path.join(root, 'absent'),
          ...(lateLimit ? { AGY_FAKE_CASE: 'runtime_error', AGY_FAKE_EXTRA_MODELS: 'agy-limited',
            AGY_FAKE_USAGE_FILE: path.join(root, 'agy-usage.json') } : {}), LMSTUDIO_HOSTS: provider.origin, OLLAMA_HOSTS: 'http://127.0.0.1:9' }
        : { ANTIGRAVITY_CLI_COMMAND: agyFake, AGY_FAKE_CASE: 'linked_skills' }) } });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  children.add(child);
  await waitFor('server health', async () => {
    if (exited(child)) throw new Error(`server exited ${child.exitCode}`);
    return fetch(`${baseUrl}/rest/health`).then(response => response.ok).catch(() => false);
  }, 120_000);
  return child;
};
const stopServer = async () => {
  if (!server || exited(server)) return;
  const closed = new Promise(resolve => server.once('close', resolve));
  server.kill('SIGTERM');
  await Promise.race([closed, sleep(20_000)]);
  if (!exited(server)) server.kill('SIGKILL');
  children.delete(server);
};
const gql = async (query, variables) => {
  const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
  return body.data;
};
const turnsOf = async () => (existsSync(turnLog) ? (await fs.readFile(turnLog, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line)) : []);
/** The run's raw traces, archived segments first and the active file last: failed turns and continues are records of them. */
const traceRecords = async runId => {
  const runDir = path.join(dataDir, 'memory', 'agents', runId);
  // A runtime switch archives the old runtime's records as `raw_traces_<index>.jsonl` segments beside the active file.
  const files = (await fs.readdir(runDir)).filter(name => /^raw_traces_\d{6}\.jsonl$/.test(name)).sort().map(name => path.join(runDir, name));
  files.push(path.join(runDir, 'raw_traces_active.jsonl'));
  const records = [];
  for (const file of files) if (existsSync(file)) records.push(...(await fs.readFile(file, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line)));
  return records;
};
const failureRecords = async runId => (await traceRecords(runId)).filter(record => record.trace_type === 'turn_failure');
const continueNotices = async runId => (await traceRecords(runId)).filter(record => record.trace_type === 'system_task_notification' && record.sender_id === 'system.failed_turn_continue');
/** The person's message to the run on a second socket, until the turn ends (a failure or an answer). */
const say = async (runId, content, endType) => {
  const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace('http', 'ws')}/ws/agent/${runId}`));
  const frames = [];
  socket.onmessage = event => { try { frames.push(JSON.parse(String(event.data))); } catch { /* ignore */ } };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await sleep(500);
  const id = randomUUID();
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: id, dedupe_key: `agent_run_input:probe:${id}`, context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
  await waitFor(`${endType} for "${content}"`, async () => frames.some(frame => frame.type === endType), 60_000);
  await sleep(500);
  socket.close();
  return frames;
};

await fs.mkdir(outputDir, { recursive: true });
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(workspaceDir, { recursive: true });
try {
  assert(existsSync(appEntry), 'Build the worktree server first: pnpm -C autobyteus-server-ts build');
  await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
  if (settings) provider = await (await import('../fixtures/switch-settings-model.mjs')).startSwitchModel();
  if (lateLimit) await fs.writeFile(path.join(root, 'agy-usage.json'), JSON.stringify({ status: 'SUCCESS', response: '',
    usage: { total_tokens: 0 }, command: { name: 'usage', data: { groups: [{ name: 'Retiring', description: 'Models within this group: Retiring test model',
      buckets: [{ id: 'weekly', name: 'Weekly', window: 'weekly', remaining_fraction: 0, reset_time: RESET_AT }] }] } } }));
  await setCodex(settings ? 'ok' : 'limit');
  server = await startServer();
  let runId;
  if (!settings) {
    const definitionId = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: AGENT, role: 'coder', description: 'Fails with the usage limit (turn failure probe)', instructions: 'Help.', toolNames: [],
        defaultLaunchConfig: { runtimeKind: 'codex_app_server', llmModelIdentifier: MODEL, llmConfig: null } } })).createAgentDefinition.id;
    const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { agentDefinitionId: definitionId, workspaceRootPath: workspaceDir, autoExecuteTools: true, runtimeKind: 'codex_app_server', llmModelIdentifier: MODEL } })).createAgentRun;
    assert(created.success, created.message);
    runId = created.runId;
    evidence.runId = runId;
    const firstFrames = await say(runId, 'Please run the build and fix what breaks.', 'TURN_FAILED');
    evidence.firstTurnFailed = firstFrames.filter(frame => frame.type === 'TURN_FAILED').map(frame => frame.payload);
    assert(evidence.firstTurnFailed.length === 1, 'one TURN_FAILED for the failed turn', evidence.firstTurnFailed);
  }

  const frontendLog = createWriteStream(path.join(outputDir, 'frontend.log'));
  frontend = spawn('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], { cwd: webDir, detached: true,
    stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: baseUrl } });
  frontend.stdout.pipe(frontendLog); frontend.stderr.pipe(frontendLog);
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}`);
    return fetch(frontendUrl).then(response => response.ok).catch(() => false);
  }, 240_000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const open = async (colorScheme = 'light') => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC', colorScheme });
    await attachToBrowserContext(context);
    await context.addInitScript(origin => {
      if (location.origin === origin) localStorage.setItem('autobyteus.localization.preference-mode', 'en');
    }, new URL(frontendUrl).origin);
    const page = await context.newPage();
    page.on('pageerror', error => note(`pageerror: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') note(`console: ${message.text()}`); });
    return { context, page };
  };
  let { page } = await open();
  const shot = (name, target = page) => target.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: false });

  const runRow = () => page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`).first();
  /** Opens the workspace tree and selects the run (its agent row unfolded). */
  const selectRun = async () => {
    const workspaceRow = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
    await workspaceRow.waitFor({ timeout: 180_000 });
    if (await workspaceRow.getAttribute('aria-expanded') !== 'true') await workspaceRow.locator('button').first().click();
    const agentRow = page.locator('[data-test="workspace-agent-row"]', { hasText: AGENT }).first();
    await agentRow.waitFor({ timeout: 60_000 });
    if (await agentRow.getAttribute('aria-expanded') !== 'true') await agentRow.click();
    await runRow().waitFor({ timeout: 60_000 });
    await runRow().click();
    await waitFor('the run selected', async () => new URL(page.url()).searchParams.get('id') === runId, 60_000);
    await page.locator('[data-testid="turn-failure-card"]').first().waitFor({ timeout: 60_000 });
    await sleep(1_000);
  };
  const dotOf = () => runRow().locator('span[aria-hidden="true"]').first().getAttribute('class');
  /** The chat header's status ("Agent Status: Error" in the badge's title), as the person reads it. */
  const headerStatus = () => page.locator('[data-testid="agent-workspace-surface"] [title^="Agent Status: "]').first().getAttribute('title').then(title => title.replace('Agent Status: ', '').toLowerCase());
  const cards = () => page.locator('[data-testid="turn-failure-card"]');
  const cardFacts = () => cards().evaluateAll(list => list.map(card => ({
    turnId: card.getAttribute('data-turn-id'), open: card.getAttribute('data-open'),
    title: card.querySelector('[data-testid="turn-failure-title"]')?.textContent.trim(),
    reset: card.querySelector('[data-testid="turn-failure-reset"]')?.textContent.trim() ?? null,
    guidance: card.querySelector('[data-testid="turn-failure-guidance"]')?.textContent.trim(),
    continueButton: Boolean(card.querySelector('[data-testid="turn-failure-continue"]')),
    runtimeMessage: card.querySelector('details pre')?.textContent.trim() ?? null,
    refusal: card.querySelector('[data-testid="turn-failure-refusal"]')?.textContent.trim() ?? null,
  })));
  const conversationText = () => page.locator('[data-testid="agent-event-monitor"]').first().innerText().then(text => text.replace(/\s+/g, ' '));
  const runCase = async (id, fn) => {
    if (settings && id.startsWith('TF-D-')) return;
    try { evidence.cases[id] = { result: 'Pass', ...(await fn()) }; }
    catch (error) { evidence.cases[id] = { result: 'Fail', error: error.message, details: error.details ?? null }; await shot(`${id}-fail`).catch(() => undefined); }
    console.log(`${id}: ${evidence.cases[id].result}${evidence.cases[id].error ? ` (${evidence.cases[id].error})` : ''}`);
  };

  await page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 240_000 });

  if (settings) {
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    const { runSwitchSettings } = await import('../run-settings/switch-settings-cases.mjs');
    await runSwitchSettings({ settings, provider, runCase, gql, baseUrl, frontendUrl, workspaceDir, chromium, executablePath,
      listenerHeld: async id => (await fs.readFile(path.join(outputDir, 'server.log'), 'utf8')).includes('AC-030 held listener for ' + id),
      page, shot, assert, waitFor, setCodex, turnsOf, note, restart: async () => {
        evidence.outage = { from: new Date().toISOString() };
        await stopServer();
        server = await startServer();
        evidence.outage.to = new Date().toISOString();
      } });
    assert(Object.keys(evidence.cases).length, 'no settings cases selected');
  }

  await runCase('TF-D-01', async () => {
    await selectRun();
    const facts = await cardFacts();
    const dot = await dotOf();
    const status = await headerStatus();
    const text = await conversationText();
    await shot('TF-D-01-failed-card');
    assert(facts.length === 1, 'one card for the one failed turn', facts);
    assert(facts[0].title === 'Codex App Server usage limit reached', 'the usage-limit title', facts[0]);
    assert(/^Resets at /.test(facts[0].reset ?? ''), 'the reset time', facts[0]);
    assert(facts[0].continueButton && facts[0].open === 'true', 'Continue on the latest failed turn', facts[0]);
    assert(/usage limit/i.test(facts[0].runtimeMessage ?? ''), "the runtime's own message behind the disclosure", facts[0]);
    assert(await page.locator('[data-testid="turn-failure-continue"]').first().isEnabled(), 'Continue is enabled');
    assert(status === 'error', 'the header reads Error', { status });
    assert(/red/.test(dot ?? ''), 'the list dot is red', { dot });
    assert(text.split('Please run the build and fix what breaks.').length === 2, 'the person\'s message once', text.slice(0, 300));
    assert(!/Error:|error occurred/i.test(text.replace(facts[0].title, '').replace(facts[0].guidance, '')), 'no separate error row', text.slice(0, 600));
    return { card: facts[0], headerStatus: status, dotClass: dot };
  });

  await runCase('TF-D-02', async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await selectRun();
    const facts = await cardFacts();
    assert(facts.length === 1 && facts[0].continueButton, 'the same single card with Continue after a reload', facts);
    assert(await headerStatus() === 'error', 'still Error after a reload');
    return { cards: facts.length };
  });

  await runCase('TF-D-03', async () => {
    await setCodex('ok');
    const turnsBefore = (await turnsOf()).length;
    await page.locator('[data-testid="turn-failure-continue"]').first().click();
    await waitFor('the continue turn answered', async () => (await conversationText()).includes('CODEX_OK'), 60_000);
    await sleep(1_000);
    const turns = await turnsOf();
    const text = await conversationText();
    const facts = await cardFacts();
    const failures = await failureRecords(runId);
    const notices = await continueNotices(runId);
    await shot('TF-D-03-after-continue');
    assert(turns.length === turnsBefore + 1 && turns.at(-1).text.includes(CONTINUE_TEXT), 'exactly one new turn with the continue text', turns.slice(-2));
    assert(text.includes('Continued after an error'), 'the notice row', text.slice(0, 800));
    assert(!/You\s+Continue the task where it was left off/.test(text), 'the continue text is not a "You" message', text.slice(0, 800));
    assert(facts.length === 1 && !facts[0].continueButton && facts[0].open === 'false', 'the card keeps its text and loses its buttons', facts);
    assert(await page.locator('[data-testid="turn-failure-continue"]').count() === 0, 'no Continue offered after it');
    await waitFor('the run leaves Error', async () => await headerStatus() !== 'error', 30_000);
    assert(!/red/.test((await dotOf()) ?? ''), 'the list dot leaves red');
    assert(failures.length >= 1 && new Set(failures.map(record => record.turn_id)).size === 1 && notices.length === 1,
      "the run's traces hold the one failed turn's failure record(s) and its one continue notice", { failures, notices });
    return { turns: turns.length, headerStatus: await headerStatus(), failureRecords: failures.length, continueNotices: notices.length };
  });

  await runCase('TF-D-04', async () => {
    await setCodex('limit');
    await say(runId, 'Now add the missing test.', 'TURN_FAILED');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await selectRun();
    await waitFor('two cards', async () => (await cards().count()) === 2, 30_000);
    const twoCards = await cardFacts();
    assert(twoCards[0].continueButton === false && twoCards[1].continueButton === true, 'Continue on the newest card only', twoCards);
    await shot('TF-D-04-two-failed-turns');
    // A graceful restart: the run is stopped; its latest turn failed, so the list and header read Error.
    const outageStart = Date.now();
    await stopServer();
    server = await startServer();
    evidence.outage = { from: new Date(outageStart).toISOString(), to: new Date().toISOString() };
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await selectRun();
    await waitFor('two cards after the restart', async () => (await cards().count()) === 2, 60_000);
    const afterRestart = await cardFacts();
    const status = await headerStatus();
    const dot = await dotOf();
    await shot('TF-D-04-after-restart');
    assert(status === 'error', 'a stopped run whose latest turn failed reads Error, not Stopped', { status });
    assert(/red/.test(dot ?? ''), 'the list dot is red for the stopped run', { dot });
    assert(afterRestart.filter(card => card.continueButton).length <= 1 && !afterRestart[0].continueButton, 'at most the newest card offers Continue', afterRestart);
    return { afterRestart, headerStatus: status };
  });

  await runCase('TF-D-05', async () => {
    const dark = await open('dark');
    try {
      await dark.page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      const previous = page;
      page = dark.page;
      await selectRun();
      await page.locator('[data-testid="turn-failure-switch"]').click();
      await page.locator('[data-testid="turn-failure-picker-submit"]').waitFor({ timeout: 30_000 });
      await sleep(500);
      await shot('TF-D-05-dark-card-and-picker', dark.page);
      const colors = await dark.page.evaluate(() => {
        const read = (selector) => { const el = [...document.querySelectorAll(selector)].at(-1); return el ? { background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color } : null; };
        return { card: read('[data-testid="turn-failure-card"]'), picker: read('[data-testid="turn-failure-picker"]') };
      });
      page = previous;
      assert(colors.card.background !== 'rgb(254, 242, 242)', 'the dark card does not keep the light red background', colors);
      assert(colors.picker && colors.picker.background !== 'rgb(255, 255, 255)', 'the dark picker is not white', colors);
      return { colors };
    } finally { await dark.context.close(); }
  });

  await runCase('TF-D-06', async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await selectRun();
    const turnsBefore = (await turnsOf()).length;
    const latest = cards().last();
    await latest.locator('[data-testid="turn-failure-switch"]').click();
    const picker = latest.locator('[data-testid="turn-failure-picker"]');
    await picker.locator('[data-testid="turn-failure-picker-submit"]').waitFor({ timeout: 30_000 });
    await picker.locator('[data-testid="turn-failure-model-row"]').waitFor({ timeout: 30_000 });
    const triggerText = (await picker.locator('[data-test="chat-model-trigger"]').innerText()).replace(/\s+/g, ' ').trim();
    await shot('TF-D-06-picker-open');
    // The menu: only what can run now; Codex's failed, blocked model is not offered (a runtime with none left is not listed).
    await picker.locator('[data-test="chat-model-trigger"]').click();
    await page.locator('[data-test="chat-model-menu"]').waitFor({ timeout: 10_000 });
    const runtimeRows = await page.locator('[data-test^="chat-runtime-"]').evaluateAll(list => list.map(row => row.getAttribute('data-test').replace('chat-runtime-', '')));
    await shot('TF-D-06-model-menu');
    assert(!runtimeRows.includes('codex_app_server'), 'Codex has no model that can run (its one model failed and is blocked): it is not listed', runtimeRows);
    assert(runtimeRows.includes('antigravity_cli'), 'the Antigravity CLI is offered', runtimeRows);
    await page.locator('[data-test="chat-runtime-antigravity_cli"]').click();
    await sleep(500);
    const offered = await page.locator('[data-test="chat-model-menu"] [role="menuitemradio"]').allInnerTexts();
    assert(offered.length > 0, 'the runtime offers models', offered);
    await page.locator('[data-test="chat-model-menu"] [role="menuitemradio"]').first().click();
    await sleep(300);
    const picked = (await picker.locator('[data-test="chat-model-trigger"]').innerText()).replace(/\s+/g, ' ').trim();
    await shot('TF-D-06-model-picked');
    await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
    await waitFor('the switch marker row', async () => (await conversationText()).includes('Agent runtime changed from Codex App Server (gpt-e2e) to Antigravity'), 60_000);
    await waitFor('the answer on the new runtime', async () => (await turnsOf()).length === turnsBefore && /OK|CALLED/.test((await conversationText()).split('Continue the task where it was left off.').pop() ?? ''), 90_000);
    await waitFor('the run leaves Error', async () => await headerStatus() !== 'error', 60_000);
    await sleep(1_000);
    const text = await conversationText();
    const facts = await cardFacts();
    const metadata = JSON.parse(await fs.readFile(path.join(dataDir, 'memory', 'agents', runId, 'run_metadata.json'), 'utf8'));
    await shot('TF-D-06-after-switch');
    assert(text.indexOf('Agent runtime changed from') < text.lastIndexOf('Continued after an error'), 'the switch marker row comes before the continue notice', text.slice(-700));
    assert(text.split('Continue the task where it was left off.').length === 3, 'two continue notices in all: the first Continue, and this one', text.slice(-700));
    assert((await turnsOf()).length === turnsBefore, 'no turn on Codex for the continue', await turnsOf());
    assert(metadata.runtimeKind === 'antigravity_cli', "the run's launch is the picked runtime", metadata);
    assert(facts.length === 2 && facts.every(card => !card.continueButton) && (await page.locator('[data-testid="turn-failure-picker"]').count()) === 0, 'no buttons and no form left', facts);
    const notices = await continueNotices(runId);
    const failedTurns = new Set((await failureRecords(runId)).map(record => record.turn_id));
    assert(notices.length === 2 && failedTurns.size === 2, 'two failed turns, each continued once: two continue notices in the run\'s traces', { failedTurns: [...failedTurns], notices });
    // REQ-011: the continue row after the switch carries the hand-over the agent read, collapsed under "Show the full message"
    // (the first, plain Continue has none): live, as stored in the run's trace, and after a reload.
    const fullMessage = async () => {
      const toggles = page.locator('[data-testid="agent-event-monitor"] [data-testid="full-message"]');
      assert(await toggles.count() === 1, 'one row offers the full message: the continue after the switch', await toggles.count());
      assert(await toggles.first().getAttribute('open') === null, 'the full message starts collapsed');
      await toggles.first().locator('[data-testid="full-message-toggle"]').click();
      return toggles.first().locator('[data-testid="full-message-text"]').innerText();
    };
    const liveFull = await fullMessage();
    await shot('TF-D-06-full-message-open');
    assert(liveFull.startsWith('[System: runtime hand-over]') && liveFull.endsWith(`\n\n${CONTINUE_TEXT}`), 'the full message is the hand-over, a blank line, the continue sentence', liveFull.slice(0, 200));
    const memoryDir = path.join(dataDir, 'memory', 'agents', runId);
    const traces = (await Promise.all((await fs.readdir(memoryDir)).filter(name => /^raw_traces.*\.jsonl$/.test(name))
      .map(name => fs.readFile(path.join(memoryDir, name), 'utf8')))).join('\n').split('\n').filter(Boolean).map(line => JSON.parse(line));
    const continues = traces.filter(trace => trace.trace_type === 'system_task_notification' && trace.sender_id === 'system.failed_turn_continue');
    assert(continues.length === 2 && continues.filter(trace => typeof trace.preface === 'string').length === 1
      && continues.find(trace => trace.preface).preface === liveFull.slice(0, liveFull.length - CONTINUE_TEXT.length - 2), 'the run\'s trace of the switch continue keeps the hand-over as its preface; the plain one has none', continues);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await selectRun();
    await waitFor('the reloaded conversation', async () => (await conversationText()).includes('Agent runtime changed from'), 60_000);
    const reloadedFull = await fullMessage();
    assert(reloadedFull === liveFull, 'after a reload the row offers the same full message', reloadedFull.slice(0, 200));
    // The opened full message in a dark window: its box is not the light one.
    const dark = await open('dark');
    try {
      await dark.page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      const previous = page;
      page = dark.page;
      try {
        await selectRun();
        await waitFor('the conversation in the dark window', async () => (await conversationText()).includes('Agent runtime changed from'), 60_000);
        await fullMessage();
        await shot('TF-D-06-full-message-dark', dark.page);
        const box = await dark.page.locator('[data-testid="full-message-text"]').evaluate(el => ({ background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }));
        assert(box.background !== 'rgb(249, 250, 251)', 'the dark full message does not keep the light grey box', box);
      } finally { page = previous; }
    } finally { await dark.context.close(); }
    return { fullMessageStart: liveFull.split('\n')[0], storedPreface: true, triggerBefore: triggerText, picked, runtimesOffered: runtimeRows, modelsOffered: offered.slice(0, 5), headerStatus: await headerStatus(), launch: { runtimeKind: metadata.runtimeKind, llmModelIdentifier: metadata.llmModelIdentifier } };
  });

  // TF-D-07 (DEC-021, SR-015): an Org's own row in the Runs view reads Error while a unit's failure is open and no unit is working: live,
  // stopped, and it leaves Error when the unit is continued. The Org's unit fails on the limit through the Org's own stream, as the app sends it.
  await runCase('TF-D-07', async () => {
    await setCodex('limit');
    const worker = (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Org Worker', role: 'coder', description: 'Fails with the usage limit (turn failure probe, Org unit)', instructions: 'Help.', toolNames: [],
        defaultLaunchConfig: { runtimeKind: 'codex_app_server', llmModelIdentifier: MODEL, llmConfig: null } } })).createAgentDefinition.id;
    const orgDefinitionId = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}',
      { i: { name: 'Failing Probe Org', description: 'turn failure desktop probe', instructions: 'Deliver.', handoffs: [],
        members: [{ memberName: 'worker', ref: worker, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
    const org = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
      { i: { agentOrgDefinitionId: orgDefinitionId, rootConfiguration: { runtimeKind: 'codex_app_server', llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, workspaceRootPath: workspaceDir },
        agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(org.success, org.message);
    const orgRunId = org.agentOrgRunId;
    const tree = (await gql('query($k:String!,$r:String!){runTree(kind:$k,runId:$r)}', { k: 'agent_org', r: orgRunId })).runTree;
    const rows = Array.isArray(tree) ? tree : tree.rows;
    const unitId = rows.find(row => row.kind === 'org_agent')?.statusIds?.[0];
    assert(unitId, "the Org's tree has its direct unit", rows);
    const connect = async socketPath => {
      const socket = new WebSocket(ownerSocketUrl(`${baseUrl.replace('http', 'ws')}${socketPath}`));
      const frames = [];
      socket.onmessage = event => { try { frames.push(JSON.parse(String(event.data))); } catch { /* ignore */ } };
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      await waitFor(`${socketPath} connected`, async () => frames.some(frame => frame.type === 'CONNECTED' || frame.type === 'AGENT_STREAM_SNAPSHOT' || frame.type === 'ROOT_EXECUTION_VIEW_SNAPSHOT' || frame.type === 'TEAM_EXECUTION_VIEW_SNAPSHOT'), 30_000).catch(() => undefined);
      return { socket, frames };
    };
    const rootStream = await connect(`/ws/agent-org/${orgRunId}`);
    const unitStream = await connect(`/ws/agent/${unitId}?root_kind=agent_org&root_run_id=${orgRunId}`);
    const commandId = randomUUID();
    rootStream.socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { root_subject_kind: 'agent_org', root_run_id: orgRunId, target_agent_run_id: unitId, command_id: commandId,
      content: 'CASE:TF-D-07 Ship the release.', context_file_paths: [], image_urls: [], message_id: commandId, dedupe_key: `agent_run_input:probe:${commandId}` } }));
    const failed = await waitFor('the unit TURN_FAILED', async () => unitStream.frames.find(frame => frame.type === 'TURN_FAILED'), 60_000);
    const turnId = failed.payload.turn_id;
    await sleep(1_000);
    // The Runs view of the left panel (the view menu), where the Org row is.
    await page.goto(`${frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 240_000 });
    const toRuns = async () => {
      if (await page.locator('[data-test="run-list"]').count() > 0) return;
      await page.locator('[data-test="run-section-view-menu"]').first().click();
      await page.locator('[data-test="run-section-view-runs"]').click();
      await page.locator('[data-test="run-list"]').waitFor({ timeout: 60_000 });
    };
    const orgRow = () => page.locator(`[data-test="run-list-row"][data-kind="org"][data-run-id="${orgRunId}"]`).first();
    const orgDot = async want => {
      await orgRow().waitFor({ timeout: 60_000 });
      const dot = () => orgRow().locator('span.rounded-full[aria-label]').first();
      await waitFor(`the Org row's dot reads ${want}`, async () => (await dot().getAttribute('aria-label')) === want, 30_000).catch(() => undefined);
      return { label: await dot().getAttribute('aria-label'), className: await dot().getAttribute('class') };
    };
    await toRuns();
    const live = await orgDot('Error');
    await shot('TF-D-07-org-row-live-error');
    assert(live.label === 'Error', 'the live Org row reads Error while the unit\'s failure is open and nothing is working', live);
    // The Org stopped and the page loaded afresh: the stopped Org's row reads Error from the run-status feed.
    await gql('mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}', { id: orgRunId });
    rootStream.socket.close(); unitStream.socket.close();
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await toRuns();
    const stopped = await orgDot('Error');
    await shot('TF-D-07-org-row-stopped-error');
    assert(stopped.label === 'Error', 'the stopped Org row reads Error', stopped);
    // Continue on the unit (the Org restores, the unit answers): the failure is settled and the row leaves Error.
    await setCodex('ok');
    const again = await connect(`/ws/agent-org/${orgRunId}`);
    const commandAgain = randomUUID();
    again.socket.send(JSON.stringify({ type: 'CONTINUE_TURN', payload: { root_subject_kind: 'agent_org', root_run_id: orgRunId, target_agent_run_id: unitId, command_id: commandAgain, turn_id: turnId, switch_to: null } }));
    const result = await waitFor('the Continue answer', async () => again.frames.find(frame => frame.type === 'CONTINUE_TURN_RESULT'), 90_000);
    assert(result.payload.outcome === 'accepted', 'Continue on the stopped Org\'s unit is accepted', result.payload);
    await waitFor('the unit answered', async () => (await turnsOf()).some(turn => turn.mode === 'ok' && turn.text.includes(CONTINUE_TEXT)), 90_000);
    await sleep(2_000);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 240_000 });
    await toRuns();
    await waitFor('the Org row leaves Error', async () => (await orgRow().locator('span.rounded-full[aria-label]').first().getAttribute('aria-label')) !== 'Error', 30_000).catch(() => undefined);
    const after = { label: await orgRow().locator('span.rounded-full[aria-label]').first().getAttribute('aria-label') };
    await shot('TF-D-07-org-row-after-continue');
    again.socket.close();
    assert(after.label !== 'Error', 'the Org row leaves Error after the unit is continued', after);
    return { orgRunId, unitId, live, stopped, after };
  });

  // A refused socket is expected from the moment the server stops until its sockets reconnect (20 s after it is back).
  const outage = evidence.outage ? [Date.parse(evidence.outage.from), Date.parse(evidence.outage.to) + 20_000] : null;
  evidence.browserErrors = browserErrorLog
    .filter(entry => !(outage && entry.at >= outage[0] && entry.at <= outage[1] && /ERR_CONNECTION_REFUSED|WebSocket error/.test(entry.text)))
    .map(entry => entry.text);
  evidence.result = Object.values(evidence.cases).every(entry => entry.result === 'Pass')
    && evidence.browserErrors.filter(line => !/favicon|DevTools|504 \(Outdated Optimize Dep\)|Failed to fetch dynamically imported module|error caught during app initialization/.test(line)).length === 0 ? 'Pass' : 'Fail';
  if (evidence.result !== 'Pass') process.exitCode = 1;
} catch (error) {
  evidence.error = error instanceof Error ? `${error.stack ?? error.message}${error.details ? `\n${JSON.stringify(error.details).slice(0, 2000)}` : ''}` : String(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (frontend && !exited(frontend)) {
    try { process.kill(-frontend.pid, 'SIGTERM'); } catch { /* gone */ }
    await Promise.race([new Promise(resolve => frontend.once('close', resolve)), sleep(8_000)]);
    if (!exited(frontend)) { try { process.kill(-frontend.pid, 'SIGKILL'); } catch { /* gone */ } }
  }
  for (const child of [...children]) {
    if (!exited(child)) { child.kill('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(10_000)]); if (!exited(child)) child.kill('SIGKILL'); }
    children.delete(child);
  }
  provider?.close();
  await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
  evidence.cleanup = { frontendExited: !frontend || exited(frontend), serversLeft: children.size, rootRemoved: !existsSync(root) };
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'turn-failure-desktop-probe.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`turn-failure desktop probe: ${evidence.result}${evidence.error ? `\n${evidence.error}` : ''}`);
  process.exit(process.exitCode ?? 0);
}
