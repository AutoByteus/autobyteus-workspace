#!/usr/bin/env node
// autobyteus-60 API/E2E journeys: where the compaction card is drawn on a real node, live, reloaded and reconnected.
// Test-owned data only. No model: the node's Claude backend and SDK drive the scripted CLI
// (autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs).
//
// Stack (owned, removed at the end): this worktree's server `dist/app.js` with its own data root, HOME and owner
// credential; `nuxi dev` for the desktop (1440x900), reaching the node through a TCP proxy of this process, which the
// probe cuts to lose the page's connection (its own GraphQL and sends go to the node directly); headless Chromium.
//
// Run (under env -i): node <this> --output-dir=<fresh dir> [--cases=API-07,...] [--control] [--keep]
// --control: record the drawn rows without asserting them (the negative control on the base web sources).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, ownerSocketUrl, redactCredentials, withNodeCredential } from '../../../../autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from '../../../../autobyteus-web/tests/e2e/fixtures/dev-server-ready.mjs';

attachToProbeProcess();
const repoDir = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'));
const webDir = path.join(repoDir, 'autobyteus-web');
const serverDir = path.join(repoDir, 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const scriptedCli = path.join(serverDir, 'tests', 'fixtures', 'claude-compaction', 'claude-scripted-turn-cli.mjs');
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const WebSocket = require('ws');

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const flag = (name) => process.argv.includes(`--${name}`);
const outputDir = arg('output-dir');
if (!outputDir) throw new Error('--output-dir=<fresh dir> is required');
const selected = arg('cases')?.split(',') ?? null;
const control = flag('control');
const keep = flag('keep');
const executablePath = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, predicate, timeout = 60_000) => {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(100); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const assert = (cond, message, details) => { if (!cond) { const e = new Error(message); e.details = details; throw e; } };
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const git = (...args) => execFileSync('git', ['-C', repoDir, ...args], { encoding: 'utf8' }).trim();

// ---------------------------------------------------------------- the connection the probe can lose
class Proxy {
  sockets = new Set(); lost = false; server = null; port = 0; refused = 0; accepted = 0;
  async listen(targetPort) {
    this.server = net.createServer((client) => {
      if (this.lost) { this.refused += 1; client.destroy(); return; }
      this.accepted += 1;
      const upstream = net.connect(targetPort, '127.0.0.1');
      for (const socket of [client, upstream]) {
        this.sockets.add(socket);
        socket.on('error', () => undefined);
        socket.on('close', () => { this.sockets.delete(socket); client.destroy(); upstream.destroy(); });
      }
      client.pipe(upstream); upstream.pipe(client);
    });
    await new Promise((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    this.port = this.server.address().port;
  }
  lose() { this.lost = true; for (const socket of this.sockets) socket.destroy(); }
  restore() { this.lost = false; }
  async close() { this.lose(); await new Promise((resolve) => this.server ? this.server.close(() => resolve()) : resolve()); }
}

// ---------------------------------------------------------------- evidence
const evidence = { probe: 'api-compaction-card', control, head: git('rev-parse', '--short', 'HEAD'),
  webChanges: git('status', '--short', '--', 'autobyteus-web').split('\n').filter(Boolean),
  startedAt: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version, cases: {}, browserErrors: [], cleanup: {} };
let root = '';
const sanitize = (value) => JSON.parse(redactCredentials(JSON.stringify(value ?? null))
  .split(root || '\u0000').join('<probe-root>').split(repoDir).join('<worktree>').split(os.homedir()).join('~'));
const save = () => fsp.writeFile(path.join(outputDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
let casePages = [];
const runCase = async (id, description, fn) => {
  if (selected && !selected.includes(id)) return;
  const startedAt = Date.now();
  console.log(`[${new Date().toISOString()}] ${id} start: ${description}`);
  const d = { checks: [] };
  try {
    await fn(d);
    evidence.cases[id] = { result: control ? 'Recorded' : 'Pass', description, ms: Date.now() - startedAt, details: sanitize(d) };
  } catch (e) {
    for (const [name, page] of casePages) await page.screenshot({ path: path.join(outputDir, `${id}-${name}-at-failure.png`) }).catch(() => undefined);
    evidence.cases[id] = { result: 'Fail', description, ms: Date.now() - startedAt, message: sanitize(e.message), failedCheck: sanitize(e.details), details: sanitize(d) };
  }
  console.log(`[${new Date().toISOString()}] ${id} ${evidence.cases[id].result}${evidence.cases[id].message ? `: ${evidence.cases[id].message}` : ''}`);
  casePages = [];
  proxy.restore();
  await save();
};

// ---------------------------------------------------------------- stack
const proxy = new Proxy();
const stack = {};
const children = [];
const exited = (c) => !c || c.exitCode !== null || c.signalCode !== null;
const spawnLogged = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(outputDir, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  children.push([name, child]);
  return child;
};
const stopGroup = async (child) => {
  if (exited(child)) return 'not-running';
  try { process.kill(-child.pid, 'SIGTERM'); } catch { return 'gone'; }
  await waitFor('owned process exit', () => exited(child), 20_000).catch(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } });
  return 'terminated';
};
const startBackend = async () => {
  const userData = path.join(os.homedir(), '.autobyteus');
  assert(path.relative(userData, stack.dataDir).startsWith('..'), 'Refusing to start a server on data under ~/.autobyteus');
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: stack.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'production',
    AUTOBYTEUS_SERVER_HOST: stack.baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl, CLAUDE_CODE_EXECUTABLE_PATH: scriptedCli });
  assert(!Object.keys(env).some((k) => /^ENABLE_|_API_KEY$/.test(k)), 'no inherited ENABLE_* or *_API_KEY');
  const fileEnv = ['APP_ENV', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS'].map((k) => `${k}=${env[k]}`).join('\n');
  await fsp.writeFile(path.join(stack.dataDir, '.env'), `${fileEnv}\n`, { mode: 0o600 });
  const child = spawnLogged(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(stack.port), '--data-dir', stack.dataDir], serverDir, env, 'backend');
  await waitFor('backend health', async () => { if (exited(child)) throw new Error('backend exited'); return (await fetch(`${stack.baseUrl}/rest/health`)).ok; }, 300_000);
};
const startFrontend = async () => {
  const http = `http://127.0.0.1:${proxy.port}`;
  const ws = `ws://127.0.0.1:${proxy.port}`;
  const child = spawnLogged('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(stack.frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: stack.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: http, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await waitFor('frontend', async () => { if (exited(child)) throw new Error('Nuxt exited'); return (await fetch(stack.frontendUrl)).ok; }, 300_000);
  await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 300_000 });
};
const gql = async (query, variables = {}) => {
  const body = await (await fetch(`${stack.baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  assert(!body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)?.slice(0, 400)}`, body.errors);
  return body.data;
};
const sockets = [];
const sendOver = async (route, payload) => {
  const socket = new WebSocket(ownerSocketUrl(`${stack.baseUrl.replace(/^http/, 'ws')}/ws/${route}`)); sockets.push(socket);
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await sleep(400);
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `probe:${randomUUID()}`, context_file_paths: [], image_urls: [], ...payload } }));
  await sleep(600);
  socket.close();
};
/** The stored history the node serves for one agent run (a member named with its root). */
const storedHistory = async (agentRunId, root_ = null) => {
  const query = root_
    ? 'query($a:String!,$k:String!,$r:String!){agentRunHistoryPage(agentRunId:$a,root:{kind:$k,runId:$r}){frames earlier}}'
    : 'query($a:String!){agentRunHistoryPage(agentRunId:$a){frames earlier}}';
  return (await gql(query, root_ ? { a: agentRunId, k: root_.kind, r: root_.runId } : { a: agentRunId })).agentRunHistoryPage;
};
const storedKinds = (read) => (read.frames ?? []).map((f) => `${f.type}${f.payload?.status ? `:${f.payload.status}` : ''}`);

// ---------------------------------------------------------------- the scripted turn
const A = 'Alpha part, before any compaction.';
const B = 'Bravo part, between the compactions.';
const C = 'Charlie part, after both compactions.';
const D = 'Delta closing words.';
const MARKERS = [A, 'echo alpha-one', B, 'echo bravo-two', C, 'echo charlie-three', D];
const BLOCK_A = `AGENT[${A} | echo alpha-one]`;
const BLOCK_B = `AGENT[${B} | echo bravo-two]`;
const BLOCK_C = `AGENT[${C} | echo charlie-three]`;
const BLOCK_C_DONE = `AGENT[${C} | echo charlie-three | ${D}]`;
const DONE = 'CARD(completed)';
const FAILED = 'CARD(failed)';
const RUNNING = 'CARD(compacting)';
const full = (card) => ['USER', BLOCK_A, card, BLOCK_B, card, BLOCK_C_DONE];

/** One turn compacted twice; `kind` says how both compactions end. Gates g1..g5 hold it where a journey needs. */
const newTurn = async (name, { kind = 'completed', burst = false, gated = true } = {}) => {
  const dir = path.join(root, 'turns', name);
  await fsp.mkdir(dir, { recursive: true });
  const end = kind === 'failed' ? { compactionFailed: true } : { compacted: true };
  const gate = (g) => (gated ? [{ gate: g }] : []);
  const steps = burst
    ? [{ text: A }, { tool: 'echo alpha-one' }, { burst: [{ compacting: true }, end, { text: B }] }, { tool: 'echo bravo-two' },
      { burst: [{ compacting: true }, end, { text: C }] }, { tool: 'echo charlie-three' }, { text: D }]
    : [{ text: A }, { tool: 'echo alpha-one' }, ...gate('g1'), { compacting: true }, ...gate('g2'), end,
      { text: B }, { tool: 'echo bravo-two' }, ...gate('g3'), { compacting: true }, ...gate('g4'), end,
      { text: C }, { tool: 'echo charlie-three' }, ...gate('g5'), { text: D }];
  const file = path.join(dir, 'script.json');
  await fsp.writeFile(file, JSON.stringify({ gates: dir, steps }));
  return {
    content: `Journey ${name}: run the long job. SCRIPT_FILE:${file}`,
    reached: (g) => waitFor(`the runtime at ${g}`, () => fs.existsSync(path.join(dir, `${g}.reached`))),
    open: (...gs) => { for (const g of gs) fs.writeFileSync(path.join(dir, g), ''); },
  };
};

// ---------------------------------------------------------------- browser
let browser;
const SHOWN_FEED = `(() => {
  const area = (node) => { const r = node.getBoundingClientRect();
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0); const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && w > 0 && h > 0 ? w * h : 0; };
  return [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].map((node) => [node, area(node)]).filter(([, a]) => a > 0).sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
})()`;
/** The drawn rows in order: USER, AGENT[the markers it holds, in reading order], CARD(how it ended). */
const rowsOf = (page) => page.evaluate(([shown, markers]) => {
  const feed = (0, eval)(shown);
  if (!feed) return null;
  return [...feed.querySelectorAll('.conv-row')].map((row) => {
    const card = row.querySelector('[data-testid="compaction-status-row"]');
    const text = (card ?? row).textContent.replace(/\s+/g, ' ').trim();
    if (card) return `CARD(${/boundary recorded/i.test(text) ? 'completed' : /started/i.test(text) ? 'compacting' : /failed|too_few_groups/i.test(text) ? 'failed' : text})`;
    if (row.getAttribute('data-speaker') === 'user') return 'USER';
    const found = markers.map((m) => [text.indexOf(m), m]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]).map(([, m]) => m);
    return `${String(row.getAttribute('data-speaker')).toUpperCase()}[${found.join(' | ')}]`;
  });
}, [SHOWN_FEED, MARKERS]);
const nuxtReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 120_000 });
/** A desktop window; it records each stream socket, each snapshot it receives and the times of the turn's frames. */
const newDesktop = async (label) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await attachToBrowserContext(context);
  const page = await context.newPage();
  page.wire = { snapshots: [], frames: [], sockets: 0 };
  page.on('pageerror', (e) => evidence.browserErrors.push({ page: label, line: sanitize(`pageerror ${e.message}`).slice(0, 300) }));
  page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push({ page: label, line: sanitize(m.text()).slice(0, 200) }); });
  page.on('websocket', (ws) => {
    if (!/\/ws\/agent(\/|-)/.test(ws.url())) return;
    page.wire.sockets += 1;
    const route = new URL(ws.url()).pathname;
    ws.on('framereceived', ({ payload }) => {
      let m; try { m = JSON.parse(String(payload)); } catch { return; }
      if (m.type === 'AGENT_STREAM_SNAPSHOT') page.wire.snapshots.push({ at: Date.now(), route });
      if (m.type === 'COMPACTION_STATUS' || m.type === 'SEGMENT_START') {
        page.wire.frames.push({ type: m.type, status: m.payload?.status ?? null, segment: m.payload?.segment_type ?? null,
          occurredAt: m.occurred_at ?? m.payload?.occurred_at ?? null });
      }
    });
  });
  page.label = label;
  casePages.push([label, page]);
  return page;
};
const closeDesktop = (page) => page.context().close();
/** The feed shows exactly these rows (waited for, then still the same a second later). */
const expectRows = async (d, page, when, expected, { shot = false } = {}) => {
  let rows = null;
  if (control) { await sleep(3_000); rows = await rowsOf(page); } else {
    await waitFor(`${when}: ${JSON.stringify(expected)}`, async () => {
      rows = await rowsOf(page);
      return JSON.stringify(rows) === JSON.stringify(expected);
    }, 45_000).catch(() => undefined);
    await sleep(1_000);
    rows = await rowsOf(page);
  }
  const ok = JSON.stringify(rows) === JSON.stringify(expected);
  d.checks.push({ when, ok, rows, ...(ok ? {} : { expected }) });
  if (shot) await page.screenshot({ path: path.join(outputDir, `${shot}.png`) });
  if (!control) assert(ok, `${when}: the drawn rows differ`, { rows, expected });
};
const waitSnapshot = (page, after, what) => waitFor(`a snapshot ${what}`, () => page.wire.snapshots.length > after, 60_000);

// ---------------------------------------------------------------- runs
let defs; let launch;
const newAgentRun = async () => {
  const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}',
    { input: { agentDefinitionId: defs.solo, ...launch } })).createAgentRun;
  assert(created.success, created.message);
  return created.runId;
};
const send = (runId, content) => sendOver(`agent/${runId}`, { agent_run_id: runId, content });
const openRun = async (page, runId) => {
  const before = page.wire.snapshots.length;
  await page.goto(`${stack.frontendUrl}/chat?id=${runId}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await nuxtReady(page);
  await waitSnapshot(page, before, `of run ${runId}`);
};
const terminate = async (runId) => {
  const done = (await gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: runId })).terminateAgentRun;
  assert(done.success, done.message);
};
/** Loses the page's connection, runs `meanwhile`, restores it and waits for the page's new snapshot. */
const loseConnection = async (d, page, meanwhile) => {
  const before = page.wire.snapshots.length;
  const shownBefore = await rowsOf(page);
  proxy.lose();
  await sleep(500);
  await meanwhile();
  await sleep(1_500);
  const whileLost = await rowsOf(page);
  d.checks.push({ when: 'while the connection is lost', ok: JSON.stringify(whileLost) === JSON.stringify(shownBefore), rows: whileLost, refusedConnections: proxy.refused });
  proxy.restore();
  await waitSnapshot(page, before, 'after the reconnect');
  d.checks.push({ when: 'reconnected', snapshotsReceived: page.wire.snapshots.length - before, ok: true });
};

// ---------------------------------------------------------------- journeys
const journeys = async () => {
  await runCase('API-07', 'Live with two compactions in one turn, reloaded and reopened stopped; compactions that succeed, then compactions that fail', async (d) => {
    for (const kind of ['completed', 'failed']) {
      const card = kind === 'failed' ? FAILED : DONE;
      // Once the turn is stored, a successful compaction has moved what came before it out of the chat (FU-003).
      const stored = kind === 'failed' ? full(FAILED) : [DONE, BLOCK_C_DONE];
      const page = await newDesktop(`07-${kind}`);
      const runId = await newAgentRun();
      const turn = await newTurn(`07-${kind}`, { kind });
      await openRun(page, runId);
      await send(runId, turn.content);
      await turn.reached('g1');
      await expectRows(d, page, `${kind}: live before the first compaction`, ['USER', BLOCK_A]);
      turn.open('g1'); await turn.reached('g2');
      await expectRows(d, page, `${kind}: live while compacting`, ['USER', BLOCK_A, RUNNING], { shot: `API-07-${kind}-1-compacting` });
      turn.open('g2'); await turn.reached('g3');
      await expectRows(d, page, `${kind}: live after the first compaction`, ['USER', BLOCK_A, card, BLOCK_B]);
      turn.open('g3'); await turn.reached('g4'); turn.open('g4'); await turn.reached('g5');
      await expectRows(d, page, `${kind}: live after the second compaction`, ['USER', BLOCK_A, card, BLOCK_B, card, BLOCK_C]);
      turn.open('g5');
      await expectRows(d, page, `${kind}: live, turn finished`, full(card), { shot: `API-07-${kind}-2-live-finished` });
      d[`${kind}LiveFrameTimes`] = page.wire.frames;
      await sleep(1_000);
      d[`${kind}Stored`] = storedKinds(await storedHistory(runId));
      await openRun(page, runId);
      await expectRows(d, page, `${kind}: page reloaded, run idle`, stored, { shot: `API-07-${kind}-3-reloaded` });
      await terminate(runId);
      await sleep(1_000);
      await openRun(page, runId);
      await expectRows(d, page, `${kind}: stopped run reopened`, stored, { shot: `API-07-${kind}-4-stopped-reopened` });
      await closeDesktop(page);
    }
  });

  await runCase('API-11', 'A running run opened before its compaction (then compacting live), and reloaded after a compaction while it still runs', async (d) => {
    const page = await newDesktop('11');
    const runId = await newAgentRun();
    const turn = await newTurn('11');
    await send(runId, turn.content);
    await turn.reached('g1');
    await openRun(page, runId);
    await expectRows(d, page, 'opened mid-turn, before the compaction', ['USER', BLOCK_A]);
    turn.open('g1'); await turn.reached('g2');
    await expectRows(d, page, 'opened mid-turn: compacting live', ['USER', BLOCK_A, RUNNING]);
    turn.open('g2'); await turn.reached('g3');
    await expectRows(d, page, 'opened mid-turn: live output after the live compaction', ['USER', BLOCK_A, DONE, BLOCK_B], { shot: 'API-11-1-opened-then-compacted' });
    await openRun(page, runId);
    await expectRows(d, page, 'reloaded while the turn runs', ['USER', BLOCK_A, DONE, BLOCK_B], { shot: 'API-11-2-reloaded-while-running' });
    turn.open('g3'); await turn.reached('g4');
    await expectRows(d, page, 'reloaded: compacting live', ['USER', BLOCK_A, DONE, BLOCK_B, RUNNING]);
    await openRun(page, runId);
    await expectRows(d, page, 'reloaded while compacting', ['USER', BLOCK_A, DONE, BLOCK_B, RUNNING], { shot: 'API-11-3-reloaded-while-compacting' });
    turn.open('g4'); await turn.reached('g5'); turn.open('g5');
    await expectRows(d, page, 'turn finished after the reloads', full(DONE), { shot: 'API-11-4-finished' });
    await closeDesktop(page);
  });

  await runCase('API-08', 'The connection is lost after the first compaction, the turn compacts and writes meanwhile, the page reconnects', async (d) => {
    const page = await newDesktop('08');
    const runId = await newAgentRun();
    const turn = await newTurn('08');
    await openRun(page, runId);
    await send(runId, turn.content);
    await turn.reached('g1'); turn.open('g1'); await turn.reached('g2'); turn.open('g2'); await turn.reached('g3');
    await expectRows(d, page, 'before the connection is lost', ['USER', BLOCK_A, DONE, BLOCK_B], { shot: 'API-08-1-before-lost' });
    await loseConnection(d, page, async () => { turn.open('g3'); await turn.reached('g4'); turn.open('g4'); await turn.reached('g5'); });
    await expectRows(d, page, 'reconnected while the turn runs', ['USER', BLOCK_A, DONE, BLOCK_B, DONE, BLOCK_C], { shot: 'API-08-2-reconnected' });
    turn.open('g5');
    await expectRows(d, page, 'live output after the reconnect', full(DONE), { shot: 'API-08-3-finished' });
    // A reconnect that brings no news: the same rows again.
    const again = await newTurn('08b');
    const second = await newAgentRun();
    await openRun(page, second);
    await send(second, again.content);
    await again.reached('g1'); again.open('g1'); await again.reached('g2'); again.open('g2'); await again.reached('g3');
    await loseConnection(d, page, async () => undefined);
    await expectRows(d, page, 'reconnected with nothing new', ['USER', BLOCK_A, DONE, BLOCK_B]);
    again.open('g3'); await again.reached('g4'); again.open('g4'); await again.reached('g5'); again.open('g5');
    await expectRows(d, page, 'the second compaction after that reconnect', full(DONE), { shot: 'API-08-4-compacted-after-reconnect' });
    await closeDesktop(page);
  });

  await runCase('API-09', 'The connection is lost while a compaction is running: back while it still compacts, and back after it ended', async (d) => {
    const page = await newDesktop('09');
    const runId = await newAgentRun();
    const turn = await newTurn('09');
    await openRun(page, runId);
    await send(runId, turn.content);
    await turn.reached('g1'); turn.open('g1'); await turn.reached('g2');
    await expectRows(d, page, 'compacting', ['USER', BLOCK_A, RUNNING]);
    await loseConnection(d, page, async () => undefined);
    await expectRows(d, page, 'reconnected while still compacting', ['USER', BLOCK_A, RUNNING], { shot: 'API-09-1-reconnected-while-compacting' });
    turn.open('g2'); await turn.reached('g3');
    await expectRows(d, page, 'the compaction ends live after that reconnect', ['USER', BLOCK_A, DONE, BLOCK_B], { shot: 'API-09-2-ended-after-reconnect' });
    turn.open('g3'); await turn.reached('g4');
    await expectRows(d, page, 'compacting again', ['USER', BLOCK_A, DONE, BLOCK_B, RUNNING]);
    await loseConnection(d, page, async () => { turn.open('g4'); await turn.reached('g5'); });
    await expectRows(d, page, 'back after the compaction ended while away', ['USER', BLOCK_A, DONE, BLOCK_B, DONE, BLOCK_C], { shot: 'API-09-3-back-after-it-ended' });
    turn.open('g5');
    await expectRows(d, page, 'turn finished', full(DONE), { shot: 'API-09-4-finished' });
    await closeDesktop(page);
  });

  await runCase('API-10', 'The page is hidden for more than 30 s while the run compacts and writes, then shown again', async (d) => {
    const page = await newDesktop('10');
    const runId = await newAgentRun();
    const turn = await newTurn('10');
    await openRun(page, runId);
    await send(runId, turn.content);
    await turn.reached('g1'); turn.open('g1'); await turn.reached('g2'); turn.open('g2'); await turn.reached('g3');
    await expectRows(d, page, 'before the page is hidden', ['USER', BLOCK_A, DONE, BLOCK_B]);
    // Headless Chromium has no window to hide: the page is given the same signal a hidden window gives it.
    const visibility = (state) => page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value === 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
    await visibility('hidden');
    turn.open('g3'); await turn.reached('g4'); turn.open('g4'); await turn.reached('g5');
    await sleep(32_000);
    const before = page.wire.snapshots.length;
    await visibility('visible');
    await waitSnapshot(page, before, 'after the page is shown again');
    d.checks.push({ when: 'shown again', ok: true, newSnapshots: page.wire.snapshots.length - before });
    await expectRows(d, page, 'shown again after 32 s', ['USER', BLOCK_A, DONE, BLOCK_B, DONE, BLOCK_C], { shot: 'API-10-1-shown-again' });
    turn.open('g5');
    await expectRows(d, page, 'live output after the resynchronization', full(DONE), { shot: 'API-10-2-finished' });
    await closeDesktop(page);
  });

  await runCase('API-12', 'A Claude member of a Team and of an Org: live, connection lost, reloaded while running and after the turn', async (d) => {
    // The Team member, opened by its address in the workspace.
    {
      const page = await newDesktop('12-team');
      const created = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
        teamDefinitionId: defs.team, teamConfigs: [{ teamAddress: '/', ...launch }],
        memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: defs.lead, ...launch }, { memberAddress: '/worker', agentDefinitionId: defs.worker, ...launch }] } })).createAgentTeamRun;
      assert(created.success, created.message);
      const teamId = created.teamRunId;
      const treeFile = path.join(stack.dataDir, 'memory', 'agent_teams', teamId, 'team_run_execution_tree.json');
      const tree = await waitFor('the Team tree', async () => JSON.parse(await fsp.readFile(treeFile, 'utf8')));
      const worker = tree.rootTeam.members.find((m) => m.address === '/worker').agentRunId;
      const openMember = async () => {
        const before = page.wire.snapshots.length;
        await page.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${teamId}&workspaceExecutionAgentRunId=${worker}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        await nuxtReady(page);
        await waitSnapshot(page, before, 'of the Team member');
      };
      const turn = await newTurn('12-team');
      await openMember();
      await sendOver(`agent-team/${teamId}`, { agent_run_id: worker, content: turn.content });
      await memberJourney(d, page, turn, 'Team member', openMember, 'team');
      d.teamStored = storedKinds(await storedHistory(worker, { kind: 'agent_team', runId: teamId }));
      await closeDesktop(page);
    }
    // The Org member, opened from the workspace's Org run tree.
    {
      const page = await newDesktop('12-org');
      const created = (await gql('mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}', { input: {
        agentOrgDefinitionId: defs.org, rootConfiguration: launch, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
      assert(created.success, created.message);
      const orgId = created.agentOrgRunId;
      const tree = (await gql('query($o:String!){getAgentOrgRunConfig(orgRunId:$o){executionTree}}', { o: orgId })).getAgentOrgRunConfig.executionTree;
      const member = (typeof tree === 'string' ? JSON.parse(tree) : tree).rootOrg.members.find((m) => m.agentRunId).agentRunId;
      const openMember = async () => {
        await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        await nuxtReady(page);
        const row = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
        await row.waitFor({ timeout: 60_000 });
        if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
        const runOpen = page.locator(`[data-test="agent-org-run-open-${orgId}"]`);
        if (!(await runOpen.isVisible().catch(() => false))) await page.locator(`[data-test="agent-org-definition-${defs.org}"]`).click({ timeout: 60_000 });
        await runOpen.click({ timeout: 30_000 });
        const before = page.wire.snapshots.length;
        await page.locator(`[data-test="agent-org-agent-row-${member}"]`).click({ timeout: 30_000 });
        await waitFor('the Org member\'s feed', async () => page.wire.snapshots.length > before || (await rowsOf(page))?.length > 0, 60_000);
      };
      const turn = await newTurn('12-org');
      await openMember();
      await sendOver(`agent-org/${orgId}`, { root_subject_kind: 'agent_org', root_run_id: orgId, target_agent_run_id: member, command_id: randomUUID(), content: turn.content });
      await memberJourney(d, page, turn, 'Org member', openMember, 'org');
      d.orgStored = storedKinds(await storedHistory(member, { kind: 'agent_org', runId: orgId }));
      await closeDesktop(page);
    }
  });

  await runCase('API-14', 'ASM-001 on the node: every compaction frame and the output after it written in one write; the times they get', async (d) => {
    const page = await newDesktop('14');
    const outcomes = [];
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const runId = await newAgentRun();
      const turn = await newTurn(`14-${attempt}`, { burst: true });
      await openRun(page, runId);
      await send(runId, turn.content);
      await waitFor('the burst turn\'s end', async () => (await rowsOf(page))?.some((r) => r.includes(D)), 60_000);
      await sleep(1_500);
      const rows = await rowsOf(page);
      const times = await page.evaluate((id) => {
        const stores = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s;
        const messages = stores.get('agentContexts')?.getRun(id)?.state.conversation.messages ?? [];
        return {
          blocks: messages.filter((m) => m.type === 'ai').map((m) => new Date(m.timestamp).getTime()),
          cards: (stores.get('agentActivity')?.getCompactionActivities(id) ?? []).map((c) => new Date(c.centerTimelineTimestamp ?? c.timestamp).getTime()),
        };
      }, runId);
      outcomes.push({ attempt, rows, cardTimes: times.cards, blockTimes: times.blocks,
        nextBlockMinusCardMs: times.cards.map((card, i) => (times.blocks[i + 1] ?? NaN) - card),
        asExpected: JSON.stringify(rows) === JSON.stringify(full(DONE)) });
    }
    d.outcomes = outcomes;
    await page.screenshot({ path: path.join(outputDir, 'API-14-last-burst-turn.png') });
    await closeDesktop(page);
  });
};

/** A member's turn: live to the first compaction, a lost connection, a reload while running, live to the end, reload. */
const memberJourney = async (d, page, turn, who, openMember, shotName) => {
  await turn.reached('g1'); turn.open('g1'); await turn.reached('g2'); turn.open('g2'); await turn.reached('g3');
  await expectRows(d, page, `${who}: live after the first compaction`, ['USER', BLOCK_A, DONE, BLOCK_B]);
  await loseConnection(d, page, async () => { turn.open('g3'); await turn.reached('g4'); turn.open('g4'); await turn.reached('g5'); });
  await expectRows(d, page, `${who}: reconnected while the turn runs`, ['USER', BLOCK_A, DONE, BLOCK_B, DONE, BLOCK_C], { shot: `API-12-${shotName}-1-reconnected` });
  await openMember();
  await expectRows(d, page, `${who}: reloaded while the turn runs`, ['USER', BLOCK_A, DONE, BLOCK_B, DONE, BLOCK_C], { shot: `API-12-${shotName}-2-reloaded-while-running` });
  turn.open('g5');
  await expectRows(d, page, `${who}: live to the end after the reload`, full(DONE), { shot: `API-12-${shotName}-3-finished` });
  await sleep(1_000);
  await openMember();
  await expectRows(d, page, `${who}: reloaded after the turn`, [DONE, BLOCK_C_DONE], { shot: `API-12-${shotName}-4-reloaded-after-turn` });
};

// ---------------------------------------------------------------- definitions
const writeFile = async (file, content) => { await fsp.mkdir(path.dirname(file), { recursive: true }); await fsp.writeFile(file, content); };
const writePackage = async () => {
  const pack = path.join(root, 'packages', 'compaction-pack');
  const agent = async (dir, name) => {
    await writeFile(path.join(dir, 'agent.md'), `---\nname: ${name}\ndescription: ${name} (probe)\n---\n\nRun the job you are given.\n`);
    await writeFile(path.join(dir, 'agent-config.json'), `${JSON.stringify({ toolNames: [] }, null, 2)}\n`);
  };
  await agent(path.join(pack, 'agents', 'solo'), 'Compaction Solo');
  const crew = path.join(pack, 'agent-teams', 'crew');
  await writeFile(path.join(crew, 'team.md'), '---\nname: Compaction Crew\ndescription: Compaction Crew (probe)\n---\n\nRun the job.\n');
  await writeFile(path.join(crew, 'team-config.json'), `${JSON.stringify({ coordinatorMemberName: 'lead', members: [
    { memberName: 'lead', ref: 'lead', refScope: 'team_local' }, { memberName: 'worker', ref: 'worker', refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2)}\n`);
  await agent(path.join(crew, 'agents', 'lead'), 'Compaction Lead');
  await agent(path.join(crew, 'agents', 'worker'), 'Compaction Worker');
  const org = path.join(pack, 'agent-orgs', 'office');
  await writeFile(path.join(org, 'org.md'), '---\nname: Compaction Office\ndescription: Compaction Office (probe)\n---\n\nRun the job.\n');
  await writeFile(path.join(org, 'org-config.json'), `${JSON.stringify({ members: [{ memberName: 'solo', ref: 'solo', refType: 'agent', refScope: 'shared' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2)}\n`);
  return pack;
};

// ---------------------------------------------------------------- main
const main = async () => {
  await fsp.mkdir(outputDir, { recursive: true });
  root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'compaction-card-probe-')));
  stack.dataDir = path.join(root, 'server-data'); stack.home = path.join(root, 'home'); stack.workspace = path.join(root, 'workspace');
  for (const dir of [stack.dataDir, stack.home, stack.workspace]) await fsp.mkdir(dir, { recursive: true });
  stack.port = await freePort(); stack.baseUrl = `http://127.0.0.1:${stack.port}`;
  stack.frontendPort = await freePort(); stack.frontendUrl = `http://127.0.0.1:${stack.frontendPort}`;
  assert(fs.existsSync(appEntry), 'Build the server first (autobyteus-server-ts dist/app.js)');
  await proxy.listen(stack.port);
  const pack = await writePackage();
  await startBackend();
  const frontendStarting = startFrontend();
  await gql('mutation($input:ImportAgentPackageInput!){importAgentPackage(input:$input){packageId}}', { input: { source: pack, sourceKind: 'LOCAL_PATH' } });
  defs = await waitFor('the package\'s definitions', async () => {
    const data = await gql('{ agentDefinitions { id name } agentTeamDefinitions { id name } agentOrgDefinitions { id name } }');
    const by = (list, name) => list.find((x) => x.name === name)?.id;
    const found = { solo: by(data.agentDefinitions, 'Compaction Solo'), lead: by(data.agentDefinitions, 'Compaction Lead'), worker: by(data.agentDefinitions, 'Compaction Worker'),
      team: by(data.agentTeamDefinitions, 'Compaction Crew'), org: by(data.agentOrgDefinitions, 'Compaction Office') };
    return Object.values(found).every(Boolean) ? found : null;
  });
  launch = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-fake-sonnet', autoExecuteTools: true, workspaceRootPath: stack.workspace, llmConfig: null };
  await frontendStarting;
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  // A cold Nuxt dev server reloads a page the first time its route pulls new dependencies: visit the routes once first.
  const warm = await newDesktop('warm');
  for (const route of ['/workspace', '/chat']) { await warm.goto(`${stack.frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 120_000 }); await nuxtReady(warm).catch(() => undefined); await warm.waitForTimeout(3_000); }
  await closeDesktop(warm);
  casePages = [];
  evidence.proxiedConnectionsAfterWarmUp = proxy.accepted;
  await journeys();
};

const cleanup = async () => {
  for (const socket of sockets) { try { socket.terminate(); } catch { /* closed */ } }
  await browser?.close().catch(() => undefined);
  for (const [name, child] of children.reverse()) evidence.cleanup[name] = await stopGroup(child);
  await proxy.close().catch(() => undefined);
  if (root && !keep) { await fsp.rm(root, { recursive: true, force: true }); evidence.cleanup.root = 'removed'; }
  for (const name of ['backend.log', 'frontend.log']) {
    const file = path.join(outputDir, name);
    if (fs.existsSync(file)) await fsp.writeFile(file, redactCredentials(await fsp.readFile(file, 'utf8')));
  }
  evidence.finishedAt = new Date().toISOString();
  await save();
};

try {
  await main();
} catch (error) {
  evidence.failure = sanitize(`${error.message}`);
  console.error(redactCredentials(String(error.stack ?? error)));
} finally {
  await cleanup();
}
const failed = Object.entries(evidence.cases).filter(([, c]) => c.result === 'Fail').map(([id]) => id);
console.log(`compaction-card probe: ${Object.keys(evidence.cases).length - failed.length} done, ${failed.length} failed${failed.length ? ` (${failed.join(', ')})` : ''}${evidence.failure ? `; stopped: ${evidence.failure}` : ''}`);
process.exit(failed.length || evidence.failure ? 1 : 0);
