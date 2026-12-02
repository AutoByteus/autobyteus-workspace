#!/usr/bin/env node
// autobyteus-677 (message-sender-677) probe: who wrote each message, desktop and phone. Test-owned data only (never a
// user's data or a copy of it); synthetic pictures only (a plain coloured square with one letter, drawn here).
//
// Stack (owned, removed at the end): this worktree's `autobyteus-server-ts/dist/app.js` twice on 127.0.0.1, each with
// its own data root and HOME: node "beta" (the window's node: `nuxt dev` for the desktop, its `/mobile` phone bundle at
// http://192.168.77.69:<port>, paired through Phone Access) and node "alpha" (a paired peer). The native runtime talks to
// the probe's own LM Studio stand-in: `NATIVE_CALL:{…}` in the last user message makes the model call that tool;
// anything else is answered `OK` (no inference).
//
// Data on beta (its person's synthetic picture set): a lead agent's run delegates to "Plan Writer" (a delegated agent
// run) and to "Plan Crew" (a delegated Team); the person writes into each. Alpha's agent delegates to beta's "Beta
// Analyst" (a peer's delegated run); alpha's owner writes into it through alpha's `/ws/peer-run`.
// Cases:
//   D-001 AC-001, AC-002  Desktop (1440×900) delegated agent run: its first row is a "New task" notice (no picture, no
//                 "You"); the person's own message shows the picture and "You". The same after a reload.
//   D-002 AC-001, AC-002  Desktop: the delegated Team's coordinator: the same.
//   D-003 AC-003  Desktop: the peer's delegated run: its packet is a "New task" notice; alpha's owner's message shows
//                 "Owner of node alpha" with the default icon, never this node's picture or "You". The same after a reload.
//   O-001 AC-001  Desktop: an Org task agent (the Org's manager delegated to its worker): its first row is a "New task"
//                 notice; the same after a reload (API/E2E).
//   O-002 AC-002  Desktop: the Org manager: the person's own message shows "You" and the picture (API/E2E).
//   D-004 AC-003  Desktop: beta's person holds the peer's run busy (the model holds that turn); alpha's owner's message
//                 sent meanwhile is pending ("queued") as "Owner of node alpha" with the default icon, and stays so once
//                 forwarded; beta's person's own row is "You" with the picture (API/E2E).
//   P-001 AC-001 … AC-003  Phone (390×844): the delegated agent run, the Team's coordinator, the peer's run (after D-004:
//                 alpha's owner, the person, alpha's owner) and the Org task agent: the same.
//
// Run: node autobyteus-web/tests/e2e/message-sender-probe.mjs --output-dir <fresh dir> [--keep]
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, ownerSocketUrl, redactCredentials, withNodeCredential } from './fixtures/probe-node-access.mjs';
import { waitForDevServerReady } from './fixtures/dev-server-ready.mjs';
import { waitRunSocketReady } from './fixtures/run-socket-ready.mjs';

import { historyEntriesOfFrames } from './history-entries.mjs';
attachToProbeProcess();
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const WebSocket = require('ws');

const webDir = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const repoDir = path.dirname(webDir);
const serverDir = path.join(repoDir, 'autobyteus-server-ts');
const appEntry = path.join(serverDir, 'dist', 'app.js');
const arg = (name, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const next = process.argv[i + 1];
  return next && !next.startsWith('--') ? next : true;
};
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results', 'message-sender')));
const keep = arg('keep', false) === true;
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const PHONE_HOST = '192.168.77.69';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, predicate, timeout = 60_000) => {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(250); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const assert = (cond, message, details) => { if (!cond) { const e = new Error(message); e.details = details; throw e; } };
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const exited = (c) => !c || c.exitCode !== null || c.signalCode !== null;
const gitHead = () => { try { return execFileSync('git', ['-C', repoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return null; } };
const segment = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const slug = (name) => segment(name).replace(/_/g, '-');

// ---------------------------------------------------------------- a synthetic picture
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const pngChunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const GLYPH_Y = ['10001', '10001', '01010', '00100', '00100', '00100', '00100'];
/** A plain amber square with a white "Y": a synthetic picture, nothing like a person. */
const syntheticPng = ([r, g, b] = [217, 119, 6], size = 96) => {
  const cell = Math.floor(size / 10); const ox = Math.floor((size - 5 * cell) / 2); const oy = Math.floor((size - 7 * cell) / 2);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - ox) / cell), gy = Math.floor((y - oy) / cell);
      const on = gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && x >= ox && y >= oy && GLYPH_Y[gy][gx] === '1';
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = on ? 255 : r; raw[o + 1] = on ? 255 : g; raw[o + 2] = on ? 255 : b;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
};
const PICTURE = syntheticPng();

// ---------------------------------------------------------------- evidence
const evidence = { probe: 'message-sender', head: gitHead(), startedAt: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version, cases: {}, cleanup: {}, browserErrors: [], failedResponses: [] };
const save = () => fsp.writeFile(path.join(outputDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
let root = '';
let casePage = null;
const sanitize = (value) => JSON.parse(redactCredentials(JSON.stringify(value)).split(root || '\u0000').join('<probe-root>').split(repoDir).join('<worktree>').split(os.homedir()).join('~'));
const runCase = async (id, description, fn) => {
  const startedAt = Date.now();
  console.log(`[${new Date().toISOString()}] ${id} start: ${description}`);
  try {
    const details = await fn();
    evidence.cases[id] = { result: 'Pass', description, ms: Date.now() - startedAt, details: sanitize(details ?? null) };
    console.log(`[${new Date().toISOString()}] ${id} Pass`);
  } catch (e) {
    if (casePage) await casePage.screenshot({ path: path.join(outputDir, `${id}-at-failure.png`) }).catch(() => undefined);
    evidence.cases[id] = { result: 'Fail', description, ms: Date.now() - startedAt, message: sanitize(e.message), details: sanitize(e.details ?? null) };
    console.log(`[${new Date().toISOString()}] ${id} Fail: ${e.message}`);
  }
  casePage = null;
  await save();
};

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
const startBackend = async () => {
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: stack.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'production',
    DB_TYPE: 'sqlite', DATABASE_URL: `file:${path.join(stack.dataDir, 'db', 'production.db')}`, AUTOBYTEUS_SERVER_HOST: stack.baseUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl, LMSTUDIO_HOSTS: lm.origin, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' });
  const fileEnv = ['APP_ENV', 'DB_TYPE', 'DATABASE_URL', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS'].map((k) => `${k}=${env[k]}`).join('\n');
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
  assert(!body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)?.slice(0, 400)}`, body.errors);
  return body.data;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${stack.baseUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  const text = await response.text(); let parsed = text; try { parsed = JSON.parse(text); } catch { /* text */ }
  return { status: response.status, body: parsed };
};
const setAvatar = async (avatarUrl) => (await gql('mutation($a:String){ setPersonAvatar(avatarUrl:$a){ avatarUrl } }', { a: avatarUrl })).setPersonAvatar.avatarUrl;

// ---------------------------------------------------------------- runs
const config = () => ({ workspaceRootPath: stack.workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: 'autobyteus' });
const sockets = [];
/** A run's command channel; `send` sends the person's message to one of its agents and waits for that agent's reply. */
const channel = async (route) => {
  const socket = new WebSocket(ownerSocketUrl(`${stack.baseUrl.replace(/^http/, 'ws')}/ws/${route}`)); sockets.push(socket);
  const frames = [];
  socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))); } catch { /* not JSON */ } });
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await waitRunSocketReady(frames, route);
  const send = async (agentRunId, content, orgMemberAddress = null) => {
    const mark = frames.length;
    // An Org run's channel names its root and the member (autobyteus-461); an agent or Team channel names the agent run.
    const target = route.startsWith('agent-org/')
      ? { root_subject_kind: 'agent_org', root_run_id: route.slice('agent-org/'.length), target_agent_run_id: agentRunId, command_id: randomUUID() }
      : { agent_run_id: agentRunId };
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { ...target, message_id: `pa-${randomUUID()}`, dedupe_key: `agent_run_input:pa:${randomUUID()}`, content, context_file_paths: [], image_urls: [] } }));
    if (route.startsWith('agent-org/')) {
      // An Org member's turn: the message is stored in the member's projection (what its "You" row is drawn from).
      // Each stored entry's own content (a JSON text of the whole conversation would escape the content's quotes).
      const stored = async () => (historyEntriesOfFrames((await gql('query($id:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $id }) { conversation: frames }}',
        { id: route.slice('agent-org/'.length), m: orgMemberAddress, a: agentRunId }).catch(() => ({})))?.getAgentOrgMemberRunProjection?.conversation ?? []) ?? [])
        .some((entry) => String(entry?.content ?? '').includes(content));
      await waitFor(`${route}: "${content}" stored (frames: ${[...new Set(frames.slice(mark).map((f) => f?.type))].join(', ')})`, stored, 90_000);
    } else if (route.startsWith('agent-team/')) {
      // A Team member's turn is on its own stream (autobyteus-688 C-6); the Team stream carries its status: running, then idle.
      const statusOf = (f) => f?.type === 'AGENT_STATUS' && f.payload?.agent_run_id === agentRunId ? f.payload.status : null;
      await waitFor(`${route}: the reply to "${content}"`, () => {
        const after = frames.slice(mark);
        const ran = after.findIndex((f) => statusOf(f) === 'running');
        return after.some((f) => f?.type === 'ERROR') || (ran >= 0 && after.slice(ran + 1).some((f) => statusOf(f) === 'idle'));
      }, 90_000);
    } else {
      await waitFor(`${route}: the reply to "${content}"`, () => frames.slice(mark).some((f) => f?.type === 'TURN_COMPLETED' || f?.type === 'ERROR'), 90_000);
    }
    const errors = frames.slice(mark).filter((f) => f?.type === 'ERROR');
    assert(errors.length === 0, `${route}: the turn failed`, errors.map((f) => f.payload));
  };
  /** Sends the person's message without waiting for the turn (D-004 keeps that turn busy). */
  const raw = (agentRunId, content) => socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: agentRunId, message_id: `pa-${randomUUID()}`,
    dedupe_key: `agent_run_input:pa:${randomUUID()}`, content, context_file_paths: [], image_urls: [] } }));
  return { send, raw, close: () => socket.close() };
};

// ---------------------------------------------------------------- browser helpers
let browser;
const requestLog = [];
const watchPage = (page, label) => {
  page.on('console', (m) => { if (m.type() === 'error' && !/Outdated Optimize Dep|dynamically imported module|error caught during app initialization/.test(m.text())) evidence.browserErrors.push({ page: label, line: sanitize(m.text()).slice(0, 300) }); });
  page.on('pageerror', (e) => evidence.browserErrors.push({ page: label, line: sanitize(`pageerror ${e.message}`).slice(0, 300) }));
  page.on('request', (request) => { if (request.url().includes('/rest/files/')) requestLog.push({ page: label, url: request.url(), headers: request.headers() }); });
  // Which requests failed (the console names only the status): their path and status, no query (credentials stay out).
  page.on('response', (response) => { if (response.status() >= 400) evidence.failedResponses.push({ page: label, status: response.status(), path: new URL(response.url()).pathname }); });
};
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
const nuxtReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 120_000 });
const desktopContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await attachToBrowserContext(context);
  const page = await context.newPage(); watchPage(page, 'desktop');
  return { context, page };
};
const openWorkspace = async (page) => {
  await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await nuxtReady(page);
  const row = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
  await row.waitFor({ timeout: 60_000 });
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
};
const pairPhone = async () => {
  const phoneOrigin = `http://${PHONE_HOST}:${stack.port}`;
  const settings = await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
  assert(settings.status === 200, 'Phone Access on', settings);
  const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Message Sender Probe Node', trustedPrivateHttpAcknowledged: true });
  assert(pairing.status === 201 && pairing.body.mobileUrl, 'pairing session', pairing.status);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' });
  const page = await context.newPage(); watchPage(page, 'phone');
  await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
  await page.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });
  const credential = await page.evaluate(() => {
    for (let i = 0; i < localStorage.length; i++) { const v = localStorage.getItem(localStorage.key(i)); const m = /"credential"\s*:\s*"([^"]+)"/.exec(v ?? ''); if (m) return m[1]; }
    return null;
  });
  assert(credential, 'the phone holds its credential');
  return { context, page, phoneOrigin, credential };
};

// ---------------------------------------------------------------- the model and the peer node
let lm = null;
let model = '';
/** The probe's LM Studio stand-in: `NATIVE_CALL:{…}` makes the model call that tool; anything else is answered `OK`. */
const startModel = async () => {
  const http = await import('node:http');
  const requests = [];
  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ models: [{ key: 'ms-probe', max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] })); return; }
    let raw = ''; for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw); requests.push(body);
    const last = body.messages.at(-1) ?? {};
    const text = typeof last.content === 'string' ? last.content : JSON.stringify(last.content ?? '');
    const call = last.role === 'user' ? /NATIVE_CALL:(\{.*\})/s.exec(text) : null;
    // `HOLD-TURN` keeps this turn busy for HOLD_MS (API/E2E: a message sent meanwhile waits as a pending input).
    if (last.role === 'user' && text.includes('HOLD-TURN')) await sleep(HOLD_MS);
    const chunk = (delta, finish) => `data: ${JSON.stringify({ id: `ms-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    if (call) {
      const { name, arguments: args } = JSON.parse(call[1]);
      res.write(chunk({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: 'function', function: { name, arguments: JSON.stringify(args) } }] }, null));
      res.write(chunk({}, 'tool_calls'));
    } else {
      res.write(chunk({ role: 'assistant', content: last.role === 'tool' ? 'Delegated.' : 'OK' }, null));
      res.write(chunk({}, 'stop'));
    }
    res.end('data: [DONE]\n\n');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, requests, close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); } };
};
const HOLD_MS = 20_000;
const live = {}; // sockets the later cases reuse (alpha's peer-run link)
const alpha = { backend: null, port: 0, baseUrl: '', dataDir: '', home: '' };
const startAlpha = async () => {
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: alpha.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'production',
    DB_TYPE: 'sqlite', DATABASE_URL: `file:${path.join(alpha.dataDir, 'db', 'production.db')}`, AUTOBYTEUS_SERVER_HOST: alpha.baseUrl,
    LMSTUDIO_HOSTS: lm.origin, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' });
  await fsp.writeFile(path.join(alpha.dataDir, '.env'), ['APP_ENV', 'DB_TYPE', 'DATABASE_URL', 'AUTOBYTEUS_SERVER_HOST'].map((k) => `${k}=${env[k]}`).join('\n') + '\n', { mode: 0o600 });
  alpha.backend = spawnLogged(process.execPath, [appEntry, '--host', '127.0.0.1', '--port', String(alpha.port), '--data-dir', alpha.dataDir], serverDir, env, 'alpha');
  await waitFor('alpha health', async () => { if (exited(alpha.backend)) throw new Error('alpha exited'); return (await fetch(`${alpha.baseUrl}/rest/health`)).ok; }, 300_000);
};
const gqlAt = async (baseUrl, query, variables = {}) => {
  const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  assert(!body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)?.slice(0, 400)}`, body.errors);
  return body.data;
};
/** The trace file where `marker` is a recorded "New task" notice (a delegated run's), not a delegator's own message. */
const packetTraceOf = (memoryDir, marker) => traceFilesHolding(memoryDir, marker).find((file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)
  .some((line) => { const record = JSON.parse(line); return record.trace_type === 'system_task_notification' && String(record.content).includes(marker); }));
const traceFilesHolding = (memoryDir, marker) => {
  const found = [];
  const walk = (dir) => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, entry.name); if (entry.isDirectory()) walk(full); else if (/raw_traces.*\.jsonl$/.test(entry.name) && fs.readFileSync(full, 'utf8').includes(marker)) found.push(full); } };
  if (fs.existsSync(memoryDir)) walk(memoryDir);
  return found;
};

// ---------------------------------------------------------------- what the rows show
/** Every row of the shown conversation: its kind, its speaker (label or name), its avatar's state and its text's start. */
const rowsOn = (page) => page.evaluate(() => [...document.querySelectorAll('[data-speaker]')].filter((row) => row.getBoundingClientRect().height > 0).map((row) => {
  const avatar = row.querySelector('[data-test="person-avatar"]');
  const notice = row.querySelector('[data-testid="system-task-notification-label"]');
  const box = avatar?.getBoundingClientRect();
  return { speaker: row.getAttribute('data-speaker'), label: notice?.textContent?.trim() ?? avatar?.getAttribute('aria-label') ?? null,
    avatar: avatar?.getAttribute('data-avatar-state') ?? null, drawn: Boolean(avatar?.querySelector('img')?.naturalWidth),
    size: box ? `${Math.round(box.width)}x${Math.round(box.height)}` : null, text: row.textContent.replace(/\s+/g, ' ').trim().slice(0, 600) };
}));
/** The checks every view of a delegated run makes: a "New task" notice for the packet; the given user rows. */
const checkRows = (rows, marker, expectedUsers, what) => {
  const notices = rows.filter((row) => row.label === 'New task');
  assert(notices.length === 1 && notices[0].text.includes(marker), `${what}: one "New task" notice holding the packet`, rows);
  assert(!rows.some((row) => row.speaker === 'user' && row.text.includes(marker)), `${what}: the packet is no user row`, rows);
  const users = rows.filter((row) => row.speaker === 'user').map((row) => ({ label: row.label, avatar: row.avatar, drawn: row.drawn, size: row.size }));
  assert(JSON.stringify(users) === JSON.stringify(expectedUsers), `${what}: the user rows`, { users, expectedUsers });
  return rows;
};
const waitRows = async (page, check, what) => {
  let last = [];
  let reason = null;
  await waitFor(what, async () => { last = await rowsOn(page); try { check(last); return true; } catch (error) { reason = error; return false; } }, 30_000)
    .catch((error) => { error.details = { rows: last, check: reason?.message, expected: reason?.details }; throw error; });
  return check(last);
};
const openDelegated = async (page, runId, text) => {
  await openWorkspace(page);
  const row = page.locator(`[data-run-id="${runId}"], [data-agent-run-id="${runId}"]`).first();
  if (!(await row.isVisible().catch(() => false))) {
    // A run a peer started is in this node's Temp Workspace.
    for (const folder of await page.locator('[data-test="workspace-row"]').all()) if ((await folder.getAttribute('aria-expanded')) !== 'true') await folder.click();
    for (const group of await page.locator('[data-test="workspace-agent-row"]').all()) if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
    for (const runRow of await page.locator('[data-test="workspace-agent-run-row"]').all()) await runRow.click().catch(() => undefined);
    // A delegated Team's members show once its row is unfolded.
    for (const disclosure of await page.locator('[data-test="workspace-team-transient-disclosure"]').all()) {
      const owner = disclosure.locator('xpath=ancestor::*[@aria-expanded][1]');
      if ((await owner.getAttribute('aria-expanded').catch(() => null)) !== 'true') await disclosure.click().catch(() => undefined);
    }
  }
  await row.waitFor({ timeout: 30_000 });
  await row.click();
  await page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};

// ---------------------------------------------------------------- main
const ids = {};
const PERSON_OWN = 'Please also add dates.';
const PEER_TEXT = 'status? from alpha';
const ORG_DELEGATION = `NATIVE_CALL:${JSON.stringify({ name: 'delegate_task', arguments: { recipient_address: '/worker', description: 'Write the notes. MARKER-ORG-PACKET' } })}`;
const PENDING_TEXT = 'status? PENDING-FROM-ALPHA';
const main = async () => {
  await fsp.mkdir(outputDir, { recursive: true });
  root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'message-sender-probe-')));
  stack.dataDir = path.join(root, 'beta', 'server-data'); stack.home = path.join(root, 'beta-home'); stack.workspace = path.join(root, 'workspace');
  alpha.dataDir = path.join(root, 'alpha', 'server-data'); alpha.home = path.join(root, 'alpha-home');
  for (const dir of [stack.dataDir, stack.home, stack.workspace, alpha.dataDir, alpha.home]) await fsp.mkdir(dir, { recursive: true });
  stack.port = await freePort(); stack.baseUrl = `http://127.0.0.1:${stack.port}`;
  stack.frontendPort = await freePort(); stack.frontendUrl = `http://127.0.0.1:${stack.frontendPort}`;
  alpha.port = await freePort(); alpha.baseUrl = `http://127.0.0.1:${alpha.port}`;
  assert(fs.existsSync(appEntry), 'Build the server first (autobyteus-server-ts dist/app.js)');
  assert(fs.existsSync(path.join(webDir, 'dist', 'public', 'index.html')), 'Build the phone bundle first (pnpm -C autobyteus-web build:mobile-web)');
  lm = await startModel();
  await startBackend();
  await startAlpha();
  const frontendStarting = startFrontend();
  for (const baseUrl of [stack.baseUrl, alpha.baseUrl]) {
    await gqlAt(baseUrl, 'mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}', { p: 'LMSTUDIO', r: 'autobyteus' });
  }
  model = (await gql('query{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots
    .flatMap((s) => s.llmModels.map((m) => m.modelIdentifier)).find((id) => id.startsWith('ms-probe:'));
  assert(model, 'the LM Studio stand-in model is offered');

  // The person's synthetic picture on beta (674).
  const form = new FormData(); form.append('file', new Blob([PICTURE], { type: 'image/png' }), 'me.png');
  const uploaded = await (await fetch(`${stack.baseUrl}/rest/upload-file`, { method: 'POST', headers: ownerHeaders({}), body: form })).json();
  ids.picture = await setAvatar(uploaded.fileUrl);
  assert(ids.picture, 'the person\'s picture is set');

  // Beta: a lead delegates to an agent and to a Team; the person writes into each.
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: stack.workspace } });
  const defaults = { runtimeKind: 'autobyteus', llmModelIdentifier: model };
  const agentAt = async (baseUrl, name, toolNames) => (await gqlAt(baseUrl, 'mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: name, instructions: 'Follow the request.', toolNames, defaultLaunchConfig: defaults } })).createAgentDefinition.id;
  ids.lead = await agentAt(stack.baseUrl, 'Plan Lead', ['delegate_task']);
  ids.writer = await agentAt(stack.baseUrl, 'Plan Writer', []);
  ids.coordinator = await agentAt(stack.baseUrl, 'Crew Coordinator', []);
  await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: 'Plan Crew', description: 'Plan Crew',
    instructions: 'Deliver.', coordinatorMemberName: 'coordinator', nodes: [{ memberName: 'coordinator', ref: ids.coordinator, refScope: 'SHARED' }] } });
  const leadRun = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: ids.lead, ...config() } })).createAgentRun;
  assert(leadRun.success, leadRun.message); ids.leadRun = leadRun.runId;
  const lead = await channel(`agent/${ids.leadRun}`);
  await lead.send(ids.leadRun, `NATIVE_CALL:${JSON.stringify({ name: 'delegate_task', arguments: { recipient_address: '/plan_writer', description: 'Draft the plan. MARKER-AGENT-PACKET' } })}`);
  await lead.send(ids.leadRun, `NATIVE_CALL:${JSON.stringify({ name: 'delegate_task', arguments: { recipient_address: '/plan_crew', description: 'Review the plan. MARKER-TEAM-PACKET' } })}`);
  lead.close();
  const memory = path.join(stack.dataDir, 'memory');
  await waitFor('both delegated runs recorded their packets as notices', () => packetTraceOf(memory, 'MARKER-AGENT-PACKET') && packetTraceOf(memory, 'MARKER-TEAM-PACKET'), 90_000);
  ids.writerRun = path.basename(path.dirname(packetTraceOf(memory, 'MARKER-AGENT-PACKET')));
  const coordinatorTrace = packetTraceOf(memory, 'MARKER-TEAM-PACKET');
  ids.coordinatorRun = path.basename(path.dirname(coordinatorTrace)); ids.crewRun = path.basename(path.dirname(path.dirname(coordinatorTrace)));
  const writer = await channel(`agent/${ids.writerRun}`); await writer.send(ids.writerRun, PERSON_OWN); writer.close();
  const crew = await channel(`agent-team/${ids.crewRun}`); await crew.send(ids.coordinatorRun, PERSON_OWN); crew.close();

  // Alpha: paired; its agent delegates to beta's analyst; alpha's owner writes into that peer run.
  for (const baseUrl of [stack.baseUrl, alpha.baseUrl]) await gqlAt(baseUrl, 'mutation{setRemoteCollaborationEnabled(enabled:true){enabled}}');
  const invite = await gql('mutation{createPeerInvite{inviteText}}');
  const paired = (await gqlAt(alpha.baseUrl, 'mutation($t:String!,$n:String!,$m:String){acceptPeerInvite(inviteText:$t,name:$n,nameOnInviter:$m){nodeId}}',
    { t: invite.createPeerInvite.inviteText, n: 'beta', m: 'alpha' })).acceptPeerInvite;
  ids.analyst = await agentAt(stack.baseUrl, 'Beta Analyst', []);
  const alphaLeadDefinition = await agentAt(alpha.baseUrl, 'Alpha Lead', ['delegate_task']);
  const alphaLead = (await gqlAt(alpha.baseUrl, 'mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: alphaLeadDefinition,
    workspaceRootPath: stack.workspace, llmModelIdentifier: (await gqlAt(alpha.baseUrl, 'query{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots
      .flatMap((s) => s.llmModels.map((m) => m.modelIdentifier)).find((id) => id.startsWith('ms-probe:')), llmConfig: null, autoExecuteTools: true, runtimeKind: 'autobyteus' } })).createAgentRun;
  assert(alphaLead.success, alphaLead.message);
  const alphaSocket = new WebSocket(ownerSocketUrl(`${alpha.baseUrl.replace(/^http/, 'ws')}/ws/agent/${alphaLead.runId}`)); sockets.push(alphaSocket);
  const alphaFrames = []; alphaSocket.on('message', (raw) => { try { alphaFrames.push(JSON.parse(String(raw))); } catch { /* not JSON */ } });
  await new Promise((resolve, reject) => { alphaSocket.once('open', resolve); alphaSocket.once('error', reject); });
  await waitRunSocketReady(alphaFrames, `agent/${alphaLead.runId}`);
  alphaSocket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: alphaLead.runId, message_id: `ms-${randomUUID()}`, dedupe_key: `agent_run_input:ms:${randomUUID()}`, content: `NATIVE_CALL:${JSON.stringify({ name: 'delegate_task', arguments: { node: 'beta', recipient_address: '/beta_analyst', description: 'Analyze the numbers. MARKER-PEER-PACKET' } })}`, context_file_paths: [], image_urls: [] } }));
  await waitFor('beta\'s peer-delegated run recorded its packet as a notice', () => packetTraceOf(memory, 'MARKER-PEER-PACKET'), 90_000);
  ids.peerRun = path.basename(path.dirname(packetTraceOf(memory, 'MARKER-PEER-PACKET')));
  const peerSocket = new WebSocket(ownerSocketUrl(`${alpha.baseUrl.replace(/^http/, 'ws')}/ws/peer-run/${encodeURIComponent(paired.nodeId)}/agent/${encodeURIComponent(ids.peerRun)}/${encodeURIComponent(ids.peerRun)}`)); sockets.push(peerSocket);
  const peerFrames = []; peerSocket.on('message', (raw) => { try { peerFrames.push(JSON.parse(String(raw))); } catch { /* not JSON */ } });
  await new Promise((resolve, reject) => { peerSocket.once('open', resolve); peerSocket.once('error', reject); });
  await waitFor('the peer run on alpha', () => peerFrames.some((frame) => frame.type === 'AGENT_STREAM_SNAPSHOT'), 60_000);
  peerSocket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: ids.peerRun, message_id: `ms-${randomUUID()}`, dedupe_key: `agent_run_input:ms:${randomUUID()}`, content: PEER_TEXT, context_file_paths: [], image_urls: [] } }));
  await waitFor('alpha\'s owner\'s message stored on beta', () => traceFilesHolding(memory, PEER_TEXT).length > 0, 60_000);
  live.peerSocket = peerSocket;

  // Beta: an Org whose manager delegates to its worker (an Org task agent's packet; API/E2E: REQ-002 names Org runs).
  ids.orgManagerDefinition = await agentAt(stack.baseUrl, 'Org Manager', ['delegate_task']);
  ids.orgWorkerDefinition = await agentAt(stack.baseUrl, 'Org Worker', []);
  ids.org = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: { name: 'Plan Org', description: 'Plan Org', instructions: 'Deliver.',
    handoffs: [], members: [{ memberName: 'manager', ref: ids.orgManagerDefinition, refType: 'AGENT', refScope: 'SHARED' }, { memberName: 'worker', ref: ids.orgWorkerDefinition, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
  const orgRun = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
    { i: { agentOrgDefinitionId: ids.org, rootConfiguration: config(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
  assert(orgRun.success, orgRun.message); ids.orgRun = orgRun.agentOrgRunId;
  ids.orgManagerRun = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: ids.orgRun })).getAgentOrgRunConfig.executionTree
    .rootOrg.members.find((m) => m.address === '/manager').agentRunId;
  const orgChannel = await channel(`agent-org/${ids.orgRun}`);
  await orgChannel.send(ids.orgManagerRun, ORG_DELEGATION, '/manager');
  orgChannel.close();
  await waitFor('the Org task agent recorded its packet as a notice', () => packetTraceOf(memory, 'MARKER-ORG-PACKET'), 90_000);
  ids.orgTaskRun = path.basename(path.dirname(packetTraceOf(memory, 'MARKER-ORG-PACKET')));
  await sleep(1_500);
  evidence.data = sanitize({ ...ids });
  await save();
  await frontendStarting;

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  {
    const { context, page } = await desktopContext();
    await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(page).catch(() => undefined); await page.waitForTimeout(3_000);
    await context.close();
  }
  const own = (size) => ({ label: 'You', avatar: 'picture', drawn: true, size });
  const peer = (size) => ({ label: 'Owner of node alpha', avatar: 'fallback', drawn: false, size });

  const desktopCase = (id, what, open, marker, users, name) => runCase(id, `Desktop (1440×900) ${what}`, async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await open(page);
    const shown = await waitRows(page, (rows) => checkRows(rows, marker, users, what), `${what}: the rows`);
    await shot(page, `desktop-1440x900-${name}`);
    await page.reload({ waitUntil: 'domcontentloaded' }); await nuxtReady(page);
    await open(page);
    const reloaded = await waitRows(page, (rows) => checkRows(rows, marker, users, `${what} after a reload`), `${what} after a reload`);
    await shot(page, `desktop-1440x900-${name}-reloaded`);
    await context.close();
    return { shown, reloaded };
  });
  await desktopCase('D-001', 'delegated agent run', (page) => openDelegated(page, ids.writerRun, PERSON_OWN), 'MARKER-AGENT-PACKET', [own('36x36')], 'delegated-agent-run');
  await desktopCase('D-002', 'delegated Team\'s coordinator', (page) => openDelegated(page, ids.coordinatorRun, PERSON_OWN), 'MARKER-TEAM-PACKET', [own('36x36')], 'delegated-team-coordinator');
  await desktopCase('D-003', 'a peer\'s delegated run with its owner\'s message', (page) => openDelegated(page, ids.peerRun, PEER_TEXT), 'MARKER-PEER-PACKET', [peer('36x36')], 'peer-owner-message');

  // API/E2E: an Org task agent (its packet) and the Org manager (the person's own message).
  const openOrg = async (page) => {
    await openWorkspace(page);
    await page.locator(`[data-test="agent-org-definition-${slug('Plan Org')}"]`).click({ timeout: 60_000 });
    await page.locator(`[data-test="agent-org-run-open-${ids.orgRun}"]`).click({ timeout: 30_000 });
  };
  const openOrgTaskAgent = async (page) => {
    await openOrg(page);
    await page.locator(`[data-agent-run-id="${ids.orgTaskRun}"]`).first().click({ timeout: 30_000 });
    await page.locator('[data-speaker]', { hasText: 'MARKER-ORG-PACKET' }).first().waitFor({ timeout: 60_000 });
  };
  await desktopCase('O-001', 'an Org task agent (delegated by the Org\'s manager)', openOrgTaskAgent, 'MARKER-ORG-PACKET', [], 'org-task-agent');
  await runCase('O-002', 'Desktop (1440×900) the Org manager: the person\'s own message shows "You" and the picture', async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await openOrg(page);
    await page.locator(`[data-test="agent-org-agent-row-${ids.orgManagerRun}"]`).click({ timeout: 30_000 });
    await page.locator('[data-speaker="user"]', { hasText: 'MARKER-ORG-PACKET' }).first().waitFor({ timeout: 60_000 });
    const users = await waitRows(page, (rows) => { const u = rows.filter((row) => row.speaker === 'user'); assert(u.length >= 1 && u.every((row) => row.label === 'You' && row.avatar === 'picture' && row.drawn && row.size === '36x36'), 'the manager\'s user rows are the person\'s', rows); return u; }, 'Org manager rows');
    await shot(page, 'desktop-1440x900-org-manager');
    await context.close();
    return { users };
  });

  // API/E2E: alpha's owner's message while beta's run is busy: pending, then forwarded; never "You" or the picture.
  await runCase('D-004', 'Desktop (1440×900) a peer owner\'s message while the run is busy: pending ("queued") as "Owner of node alpha" with the icon, then forwarded', async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await openDelegated(page, ids.peerRun, PEER_TEXT);
    const busy = await channel(`agent/${ids.peerRun}`);
    busy.raw(ids.peerRun, 'HOLD-TURN: please wait.'); // beta's person: a turn the model holds
    await sleep(2_500);
    live.peerSocket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: ids.peerRun, message_id: `ms-${randomUUID()}`, dedupe_key: `agent_run_input:ms:${randomUUID()}`, content: PENDING_TEXT, context_file_paths: [], image_urls: [] } }));
    const rowOf = async () => page.evaluate((text) => {
      const row = [...document.querySelectorAll('[data-speaker="user"]')].find((r) => r.textContent.includes(text));
      if (!row) return null;
      const avatar = row.querySelector('[data-test="person-avatar"]');
      return { label: avatar?.getAttribute('aria-label') ?? null, avatar: avatar?.getAttribute('data-avatar-state') ?? null, drawn: Boolean(avatar?.querySelector('img')?.naturalWidth),
        peerOwnerNode: avatar?.getAttribute('data-peer-owner-node') ?? null, status: row.querySelector('[role="status"]')?.textContent?.trim() ?? null };
    }, PENDING_TEXT);
    let pending = null;
    await waitFor('the pending row', async () => Boolean((pending = await rowOf())?.status), 15_000).catch(() => undefined);
    await shot(page, 'desktop-1440x900-peer-owner-pending');
    const holdRow = await page.evaluate(() => { const row = [...document.querySelectorAll('[data-speaker="user"]')].find((r) => r.textContent.includes('HOLD-TURN'));
      const avatar = row?.querySelector('[data-test="person-avatar"]'); return row ? { label: avatar?.getAttribute('aria-label'), avatar: avatar?.getAttribute('data-avatar-state') } : null; });
    let forwarded = null;
    await waitFor('the row forwarded', async () => { forwarded = await rowOf(); return forwarded && !forwarded.status; }, HOLD_MS + 40_000).catch(() => undefined);
    await shot(page, 'desktop-1440x900-peer-owner-forwarded');
    busy.close();
    await context.close();
    const details = { pending, holdRow, forwarded };
    assert(pending?.status && pending.label === 'Owner of node alpha' && pending.avatar === 'fallback' && !pending.drawn && pending.peerOwnerNode === 'alpha', 'pending: "Owner of node alpha", the icon, queued', details);
    assert(holdRow?.label === 'You' && holdRow.avatar === 'picture', 'beta\'s person\'s own message: "You" and the picture', details);
    assert(forwarded && !forwarded.status && forwarded.label === 'Owner of node alpha' && forwarded.avatar === 'fallback', 'forwarded: still "Owner of node alpha" with the icon', details);
    return details;
  });

  await runCase('P-001', 'Phone (390×844): the delegated agent run, the Team\'s coordinator and the peer\'s run', async () => {
    const phone = await pairPhone(); casePage = phone.page;
    const out = {};
    const openOnPhone = async (runId, rootId, text) => {
      await phone.page.goto(`${phone.phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await phone.page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
      const row = phone.page.locator(`[data-testid^="mobile-run-row-"][data-testid*="${runId}"]`).first();
      if (!(await row.isVisible().catch(() => false))) {
        const parent = phone.page.locator(`[data-testid^="mobile-run-row-"][data-testid*="${rootId}"]`).first();
        if ((await parent.getAttribute('aria-expanded')) === 'false') await parent.locator('[data-testid="mobile-run-toggle"]').click();
      }
      await row.waitFor({ timeout: 30_000 });
      const open = row.locator('[data-testid="mobile-run-open"]');
      if (await open.count()) await open.first().click(); else await row.click();
      await phone.page.locator('[data-speaker]', { hasText: text }).first().waitFor({ timeout: 60_000 });
    };
    for (const [name, runId, rootId, text, marker, users] of [
      ['delegated-agent-run', ids.writerRun, ids.leadRun, PERSON_OWN, 'MARKER-AGENT-PACKET', [own('22x22')]],
      ['delegated-team-coordinator', ids.coordinatorRun, ids.crewRun, PERSON_OWN, 'MARKER-TEAM-PACKET', [own('22x22')]],
      ['peer-owner-message', ids.peerRun, ids.peerRun, PEER_TEXT, 'MARKER-PEER-PACKET', [peer('22x22'), own('22x22'), peer('22x22')]],
      ['org-task-agent', ids.orgTaskRun, ids.orgRun, 'MARKER-ORG-PACKET', 'MARKER-ORG-PACKET', []],
    ]) {
      await openOnPhone(runId, rootId, text);
      out[name] = await waitRows(phone.page, (rows) => checkRows(rows, marker, users, `phone ${name}`), `phone ${name}`);
      await shot(phone.page, `phone-390x844-${name}`);
    }
    await phone.context.close();
    return out;
  });
};

const cleanup = async () => {
  for (const socket of sockets) { try { socket.terminate(); } catch { /* closed */ } }
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stopGroup(stack.frontend);
  evidence.cleanup.backend = await stopGroup(stack.backend);
  evidence.cleanup.alpha = await stopGroup(alpha.backend);
  await lm?.close();
  if (root && !keep) { await fsp.rm(root, { recursive: true, force: true }); evidence.cleanup.root = 'removed'; }
  for (const name of ['backend.log', 'frontend.log', 'alpha.log']) {
    const file = path.join(outputDir, name);
    if (fs.existsSync(file)) await fsp.writeFile(file, sanitize(await fsp.readFile(file, 'utf8')));
  }
  evidence.finishedAt = new Date().toISOString();
  await save();
};

try {
  await main();
} catch (error) {
  evidence.failure = sanitize(`${error.message}`);
  console.error(error);
} finally {
  await cleanup();
}
const failed = Object.entries(evidence.cases).filter(([, c]) => c.result !== 'Pass').map(([id]) => id);
console.log(`message-sender probe: ${Object.keys(evidence.cases).length - failed.length} passed, ${failed.length} failed${failed.length ? ` (${failed.join(', ')})` : ''}${evidence.failure ? `; stopped: ${evidence.failure}` : ''}`);
process.exit(failed.length || evidence.failure ? 1 : 0);
