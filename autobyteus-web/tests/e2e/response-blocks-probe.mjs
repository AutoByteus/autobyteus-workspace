#!/usr/bin/env node
// autobyteus-681 (response-blocks-681) probe: one agent response is one block, live and after a load, desktop and phone.
// Test-owned data only (never a user's data or a copy of it); synthetic pictures only (plain coloured squares with one
// letter, drawn here), never a realistic person. Scripted model: no inference.
//
// Stack (owned, removed at the end): this worktree's `autobyteus-server-ts/dist/app.js` on 127.0.0.1 with its own data
// root and HOME and the probe's owner credential (fixtures/probe-node-access.mjs); a scripted LM Studio-compatible model
// (in this process) for the native AutoByteus runtime, whose answers carry text and `read_file` calls and which holds one
// answer to keep a turn running; `nuxt dev` against the node for the desktop (1440×900); the production phone bundle the
// node serves at /mobile (`pnpm build:mobile-web` first), reached as http://192.168.77.81:<port> in a Chrome that maps
// that address to 127.0.0.1, paired through Phone Access (390×844).
//
// Cases:
//   RB-001 (DEC-004)  The stored history carries `turnId` on agent output: a standalone run, a Team member and an Org
//                  member (each read through the one history read, `agentRunHistoryPage`, a member with its root; autobyteus-688).
//   RB-002 AC-001, AC-003, AC-005 (W-1)  A Team whose member /worker reads 130 notes in one turn, 13 batches of ten calls with a
//                  line of text before each, then the model holds its next answer (the turn is still running). The desktop
//                  has the Team open (focused on /lead) the whole time; since autobyteus-688 C-6 its Team stream carries the
//                  worker's status only, so nothing of the worker's calls is held before it is shown. The worker is then opened
//                  (its own stream: the window, then the running turn's frames): its feed shows one agent block. The phone opens
//                  the worker too, and a second desktop window opens the Team directly on the running worker (the stream
//                  snapshot's path, S-6). Released, the turn's last batch and its closing line join that block on all three.
//                  Reloaded, the desktop still shows one block.
//   RB-003 AC-002, AC-003 (W-2)  A standalone run opened mid-turn (three batches done, the model holding): after the release
//                  the rest of the turn joins the loaded block, desktop and phone.
//   RB-004 AC-001, AC-003 (API/E2E)  The same pattern as RB-002 in an Org: the member /reader of an Org of two agents reads 130
//                  notes in one turn while the desktop has the Org open on /planner; opened (a live member load) and on the
//                  phone, released, the Org reopened: one agent block, never a block of one call.
//   RB-005 AC-001, REQ-004 (W-3, API/E2E)  A Team run with approvals on: the worker's call waits for approval while the
//                  desktop has the Team open on /lead; the worker opened (a live member load) shows one block with the
//                  pending call and its enabled Approve control inside it; approved there, the turn finishes in that block.
//
// Run: node autobyteus-web/tests/e2e/response-blocks-probe.mjs --output-dir <fresh dir> [--keep]
// Before/after: run it once on the base sources and once on the change (each with its own phone bundle build).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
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
import { prepareOutputDir, probeOutputDir } from './fixtures/probe-output-dir.mjs';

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
const outputDir = probeOutputDir(webDir, 'response-blocks', typeof arg('output-dir') === 'string' ? arg('output-dir') : null);
prepareOutputDir(outputDir);
const keep = arg('keep', false) === true;
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const PHONE_HOST = '192.168.77.81';
const MODEL_KEY = 'response-blocks-fixture';
const TEAM_BATCHES = 13;
const BATCH = 10;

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
const gitDirty = () => { try { return execFileSync('git', ['-C', repoDir, 'status', '--short', '--', 'autobyteus-web'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean); } catch { return null; } };

// ---------------------------------------------------------------- synthetic pictures
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const pngChunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const GLYPHS = {
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
};
/** A plain square of one colour with one white letter: a synthetic picture, nothing like a person. */
const syntheticPng = (letter, [r, g, b], size = 96) => {
  const glyph = GLYPHS[letter]; const cell = Math.floor(size / 10); const ox = Math.floor((size - 5 * cell) / 2); const oy = Math.floor((size - 7 * cell) / 2);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - ox) / cell), gy = Math.floor((y - oy) / cell);
      const on = gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && x >= ox && y >= oy && glyph[gy][gx] === '1';
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = on ? 255 : r; raw[o + 1] = on ? 255 : g; raw[o + 2] = on ? 255 : b;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
};

// ---------------------------------------------------------------- evidence
const evidence = { probe: 'response-blocks', head: gitHead(), webChanges: gitDirty(), startedAt: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version, cases: {}, cleanup: {}, browserErrors: [] };
const save = () => fsp.writeFile(path.join(outputDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
let root = '';
let casePages = [];
const sanitize = (value) => JSON.parse(redactCredentials(JSON.stringify(value)).split(root || '\u0000').join('<probe-root>').split(repoDir).join('<worktree>').split(os.homedir()).join('~'));
const runCase = async (id, description, fn) => {
  const startedAt = Date.now();
  console.log(`[${new Date().toISOString()}] ${id} start: ${description}`);
  const details = {};
  try {
    await fn(details);
    evidence.cases[id] = { result: 'Pass', description, ms: Date.now() - startedAt, details: sanitize(details) };
    console.log(`[${new Date().toISOString()}] ${id} Pass`);
  } catch (e) {
    for (const [name, page] of casePages) await page.screenshot({ path: path.join(outputDir, `${id}-${name}-at-failure.png`) }).catch(() => undefined);
    evidence.cases[id] = { result: 'Fail', description, ms: Date.now() - startedAt, message: sanitize(e.message), failedCheck: sanitize(e.details ?? null), details: sanitize(details) };
    console.log(`[${new Date().toISOString()}] ${id} Fail: ${e.message}`);
  }
  casePages = [];
  await save();
};

// ---------------------------------------------------------------- the scripted model
/** An LM Studio-compatible model: per case (`CASE:<id>` in the conversation) a list of answers; `'HOLD'` waits for `release`. */
class ScriptedModel {
  scripts = new Map(); served = new Map(); held = new Map(); releases = new Map(); server = null; origin = '';
  script(caseId, steps) { this.scripts.set(caseId, [...steps]); this.served.set(caseId, 0); }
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
    let reply = { text: 'OK.' };
    if (steps?.length) {
      if (steps[0] === 'HOLD') {
        steps.shift();
        this.held.set(caseId, true);
        await new Promise((resolve) => this.releases.set(caseId, resolve));
        this.held.set(caseId, false);
      }
      reply = steps.shift() ?? reply;
      this.served.set(caseId, (this.served.get(caseId) ?? 0) + 1);
    }
    const calls = (reply.calls ?? []).map((args, index) => ({ index, id: `call-${randomUUID().slice(0, 12)}`, type: 'function', function: { name: 'read_file', arguments: JSON.stringify(args) } }));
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
const reads = (workspace, from, count) => Array.from({ length: count }, (_, i) => ({ path: path.join(workspace, `note-${from + i}.txt`) }));

// ---------------------------------------------------------------- stack
const stack = { backend: null, frontend: null, port: 0, baseUrl: '', frontendPort: 0, frontendUrl: '', dataDir: '', home: '', workspace: '' };
const spawnLogged = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(outputDir, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.output = '';
  child.stdout.on('data', (d) => { child.output += d; log.write(d); });
  child.stderr.on('data', (d) => { child.output += d; log.write(d); });
  child.once('close', () => log.end());
  return child;
};
const stopGroup = async (child) => {
  if (exited(child)) return 'not-running';
  try { process.kill(-child.pid, 'SIGTERM'); } catch { return 'gone'; }
  await waitFor('owned process exit', () => exited(child), 20_000).catch(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } });
  return 'terminated';
};
/** Never a server on the user's own data (autobyteus-681 S-5, after autobyteus-675): refuse a data root or database under ~/.autobyteus. */
const refuseUserData = (env) => {
  const userData = path.join(os.homedir(), '.autobyteus');
  const under = (p) => { const r = path.relative(userData, fs.existsSync(p) ? fs.realpathSync(p) : path.resolve(p)); return !r.startsWith('..') && !path.isAbsolute(r); };
  const database = String(env.DATABASE_URL ?? '').replace(/^file:/, '');
  assert(database && !under(database) && !under(stack.dataDir), 'Refusing to start a server on data under ~/.autobyteus', { dataDir: stack.dataDir, database });
  const inherited = Object.keys(env).filter((k) => /^ENABLE_|_API_KEY$/.test(k));
  assert(inherited.length === 0, 'Refusing to start a server with inherited ENABLE_* or *_API_KEY', inherited);
};
const startBackend = async () => {
  // An explicit allowlist (the probe itself runs under `env -i`): nothing else of the caller's environment reaches the node.
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: stack.home, TMPDIR: process.env.TMPDIR ?? os.tmpdir(), APP_ENV: 'production',
    DB_TYPE: 'sqlite', DATABASE_URL: `file:${path.join(stack.dataDir, 'db', 'production.db')}`, AUTOBYTEUS_SERVER_HOST: stack.baseUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl, LMSTUDIO_HOSTS: model.origin });
  refuseUserData(env);
  const fileEnv = ['APP_ENV', 'DB_TYPE', 'DATABASE_URL', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS', 'LMSTUDIO_HOSTS'].map((k) => `${k}=${env[k]}`).join('\n');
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
const sockets = [];
/** Sends one message over a root's stream (`agent/<run>`, `agent-team/<team>` or `agent-org/<org>`). */
const sendOver = async (route, payload) => {
  const socket = new WebSocket(ownerSocketUrl(`${stack.baseUrl.replace(/^http/, 'ws')}/ws/${route}`)); sockets.push(socket);
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  await sleep(400);
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `probe:${randomUUID()}`, context_file_paths: [], image_urls: [], ...payload } }));
  await sleep(800);
  socket.close();
};

// ---------------------------------------------------------------- definitions
const writeFile = async (file, content) => { await fsp.mkdir(path.dirname(file), { recursive: true }); await fsp.writeFile(file, content); };
const agentFiles = async (dir, name, letter, colour) => {
  await writeFile(path.join(dir, 'agent.md'), `---\nname: ${name}\ndescription: ${name} (probe)\n---\n\nRead the notes you are asked to read.\n`);
  await writeFile(path.join(dir, 'agent-config.json'), `${JSON.stringify({ toolNames: ['read_file'] }, null, 2)}\n`);
  await writeFile(path.join(dir, 'avatar.png'), syntheticPng(letter, colour));
};
const writePackage = async () => {
  const pack = path.join(root, 'packages', 'response-blocks-pack');
  await agentFiles(path.join(pack, 'agents', 'scanner'), 'Note Scanner', 'S', [22, 163, 74]);
  const crew = path.join(pack, 'agent-teams', 'crew');
  await writeFile(path.join(crew, 'team.md'), '---\nname: Block Crew\ndescription: Block Crew team (probe)\n---\n\nRead the notes.\n');
  await writeFile(path.join(crew, 'team-config.json'), `${JSON.stringify({ coordinatorMemberName: 'lead', members: [
    { memberName: 'lead', ref: 'lead', refScope: 'team_local' }, { memberName: 'worker', ref: 'worker', refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2)}\n`);
  await writeFile(path.join(crew, 'avatar.png'), syntheticPng('C', [234, 88, 12]));
  await agentFiles(path.join(crew, 'agents', 'lead'), 'Crew Lead', 'L', [124, 58, 237]);
  await agentFiles(path.join(crew, 'agents', 'worker'), 'Note Reader', 'R', [13, 148, 136]);
  const org = path.join(pack, 'agent-orgs', 'office');
  await writeFile(path.join(org, 'org.md'), '---\nname: Note Office\ndescription: Note Office org (probe)\n---\n\nRead the notes.\n');
  await writeFile(path.join(org, 'org-config.json'), `${JSON.stringify({ members: [{ memberName: 'scanner', ref: 'scanner', refType: 'agent', refScope: 'shared' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2)}\n`);
  await writeFile(path.join(org, 'avatar.png'), syntheticPng('O', [30, 58, 138]));
  return pack;
};

// ---------------------------------------------------------------- browser helpers
let browser;
const watchPage = (page, label) => {
  page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push({ page: label, line: sanitize(m.text()).slice(0, 300) }); });
  page.on('pageerror', (e) => evidence.browserErrors.push({ page: label, line: sanitize(`pageerror ${e.message}`).slice(0, 300) }));
};
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
const nuxtReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 120_000 });
/** The shown conversation feed's rows: who speaks, whether the row has an avatar, how many `read_file` cards, its text's start. */
const SHOWN_FEED = `(() => {
  const area = (node) => { const r = node.getBoundingClientRect();
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0); const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && w > 0 && h > 0 ? w * h : 0; };
  return [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].map((node) => [node, area(node)]).filter(([, a]) => a > 0).sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
})()`;
const feedRows = (page) => page.evaluate((shown) => {
  const feed = (0, eval)(shown);
  if (!feed) return null;
  const text = (node) => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  return [...feed.querySelectorAll('.conv-row')].map((row) => ({ speaker: row.getAttribute('data-speaker'), avatar: Boolean(row.querySelector('.conv-avatar')),
    tools: (text(row).match(/read_file/gi) ?? []).length, text: text(row).slice(0, 90), end: text(row).slice(-40) }));
}, SHOWN_FEED);
/** Whether the shown feed's text holds `value`. */
const feedHas = (page, value) => page.evaluate(([shown, v]) => Boolean((0, eval)(shown)?.textContent?.includes(v)), [SHOWN_FEED, value]);
/** Every conversation feed in the page, where it is and whether it shows (diagnosis of an empty screen). */
const feedsOn = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid="agent-conversation-feed"]')].map((node) => {
  const r = node.getBoundingClientRect();
  return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], visible: node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
    rows: node.querySelectorAll('.conv-row').length, busy: node.getAttribute('aria-busy') };
}));
const summary = (rows) => rows && ({ rows: rows.length, agentBlocks: rows.filter((r) => r.speaker === 'agent').length,
  avatars: rows.filter((r) => r.avatar).length, oneToolBlocks: rows.filter((r) => r.speaker === 'agent' && r.tools === 1 && r.text.replace(/read_file.*/i, '').length < 40).length,
  agentRows: rows.filter((r) => r.speaker === 'agent').slice(0, 6), lastRows: rows.slice(-3) });
/** The desktop's store view of one agent's conversation: message kinds and, per agent block, its tool count and turn. */
const storeConversation = (page, kind, rootRunId, agentRunId) => page.evaluate(([k, rootId, runId]) => {
  const stores = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s;
  const agent = k === 'team' ? stores.get('agentTeamContexts')?.getTeamContextById(rootId)?.view.getAgentContext(runId) : stores.get('agentContexts')?.getRun(runId);
  const messages = agent?.state.conversation.messages ?? [];
  return { activities: stores.get('agentActivity')?.getActivities(runId)?.filter((a) => a.kind === 'tool').length ?? null,
    // autobyteus-688 C-4: the view's cursor of the history before its window (null: it shows the run's beginning).
    hasEarlier: agent ? agent.state.historyCursor !== null : null,
    messages: messages.map((m) => m.type === 'ai' ? { type: 'ai', tools: m.segments.filter((s) => s.invocationId).length, texts: m.segments.filter((s) => s.type === 'text').length, turnId: m.turnId ?? null, complete: m.isComplete } : { type: m.type }) };
}, [kind, rootRunId, agentRunId]);
const scrollFeedToEnd = (page) => page.evaluate((shown) => {
  let node = (0, eval)(shown); // Only the feed's own scroll container: scrolling an outer one moves the feed out of view.
  while (node && node !== document.body) { const o = getComputedStyle(node).overflowY; if ((o === 'auto' || o === 'scroll') && node.scrollHeight > node.clientHeight + 4) { node.scrollTop = node.scrollHeight; return; } node = node.parentElement; }
}, SHOWN_FEED);
const rowSel = (key) => `[data-testid="mobile-run-row-${key}"]`;
const phoneRows = (page) => page.evaluate(() => [...document.querySelectorAll('[data-test="mobile-run-row"]')].map((li) => ({
  key: li.getAttribute('data-testid').replace('mobile-run-row-', ''), depth: Number(li.getAttribute('data-depth')), expanded: li.getAttribute('aria-expanded'),
  name: li.querySelector('[data-testid="mobile-run-name"]')?.textContent?.trim() ?? '' })));
const phoneOpen = async (page, key) => {
  await page.locator(`${rowSel(key)} [data-testid="mobile-run-open"]`).click();
  await waitFor(`the phone's run screen of ${key}`, async () => page.evaluate(() => document.querySelector('[data-testid="mobile-run-screen"]')?.getAttribute('data-state') === 'open'), 60_000);
  await sleep(1_500);
};

// ---------------------------------------------------------------- main
const main = async () => {
  await fsp.mkdir(outputDir, { recursive: true });
  root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'response-blocks-probe-')));
  stack.dataDir = path.join(root, 'server-data'); stack.home = path.join(root, 'home'); stack.workspace = path.join(root, 'workspace');
  for (const dir of [stack.dataDir, stack.home, stack.workspace]) await fsp.mkdir(dir, { recursive: true });
  for (let i = 1; i <= 160; i++) await fsp.writeFile(path.join(stack.workspace, `note-${i}.txt`), `Synthetic note ${i}.\n`);
  stack.port = await freePort(); stack.baseUrl = `http://127.0.0.1:${stack.port}`;
  stack.frontendPort = await freePort(); stack.frontendUrl = `http://127.0.0.1:${stack.frontendPort}`;
  assert(fs.existsSync(appEntry), 'Build the server first (autobyteus-server-ts dist/app.js)');
  assert(fs.existsSync(path.join(webDir, 'dist', 'public', 'index.html')), 'Build the phone bundle first (pnpm -C autobyteus-web build:mobile-web)');
  await model.listen();
  const pack = await writePackage();
  await startBackend();
  const frontendStarting = startFrontend();
  await gql('mutation($input:ImportAgentPackageInput!){importAgentPackage(input:$input){packageId}}', { input: { source: pack, sourceKind: 'LOCAL_PATH' } });
  const defs = await waitFor('the package\'s definitions', async () => {
    const d = await gql('{ agentDefinitions { id name avatarUrl } agentTeamDefinitions { id name } agentOrgDefinitions { id name } }');
    const by = (list, name) => list.find((x) => x.name === name);
    const found = { scanner: by(d.agentDefinitions, 'Note Scanner'), lead: by(d.agentDefinitions, 'Crew Lead'), worker: by(d.agentDefinitions, 'Note Reader'),
      team: by(d.agentTeamDefinitions, 'Block Crew'), org: by(d.agentOrgDefinitions, 'Note Office') };
    return Object.values(found).every(Boolean) ? found : null;
  });
  evidence.pictures = { scanner: Boolean(defs.scanner.avatarUrl), worker: Boolean(defs.worker.avatarUrl) };
  const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier);
  const modelId = models.find((id) => id.startsWith(MODEL_KEY));
  assert(modelId, 'the scripted model is listed', models);
  const launch = { runtimeKind: 'autobyteus', llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: stack.workspace, llmConfig: null };

  // The scripts: TEAM (13 batches of ten, held, then 2 more and a closing line), SOLO (3 batches of three, held, 2 more,
  // closing line), ORG (one call and a closing line: only for its projection's turn ids).
  const teamSteps = [];
  for (let b = 0; b < TEAM_BATCHES; b++) teamSteps.push({ text: `Batch ${b + 1} of ${TEAM_BATCHES}: reading notes ${b * BATCH + 1} to ${(b + 1) * BATCH}.`, calls: reads(stack.workspace, b * BATCH + 1, BATCH) });
  model.script('TEAM', [...teamSteps, 'HOLD', { text: 'Last batch: two more notes.', calls: reads(stack.workspace, 131, 2) }, { text: 'All 132 notes read.' }]);
  model.script('SOLO', [
    { text: 'First, notes 1 to 3.', calls: reads(stack.workspace, 1, 3) }, { text: 'Next, notes 4 to 6.', calls: reads(stack.workspace, 4, 3) },
    { text: 'Then notes 7 to 9.', calls: reads(stack.workspace, 7, 3) }, 'HOLD',
    { text: 'Finally, notes 10 and 11.', calls: reads(stack.workspace, 10, 2) }, { text: 'Eleven notes read.' }]);
  model.script('ORG', [{ text: 'Reading note 1.', calls: reads(stack.workspace, 1, 1) }, { text: 'Note read.' }]);

  await frontendStarting;
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await attachToBrowserContext(desktopContext);
  const desk = await desktopContext.newPage(); watchPage(desk, 'desktop');
  // A cold Nuxt dev server reloads a page the first time its route pulls new dependencies: visit the routes once first.
  for (const route of ['/workspace', '/chat']) { await desk.goto(`${stack.frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 120_000 }); await nuxtReady(desk).catch(() => undefined); await desk.waitForTimeout(3_000); }

  // The phone's pairing, once.
  const phoneOrigin = `http://${PHONE_HOST}:${stack.port}`;
  assert((await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'Phone Access on');
  const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Blocks Probe Node', trustedPrivateHttpAcknowledged: true });
  assert(pairing.status === 201 && pairing.body.mobileUrl, 'pairing session', pairing.status);
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' });
  const phone = await phoneContext.newPage(); watchPage(phone, 'phone');
  await phone.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await phone.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
  await phone.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });
  const phoneList = async () => {
    await phone.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await phone.locator('[data-testid="mobile-run-tree"]:visible').waitFor({ timeout: 60_000 });
  };

  // ---------------------------------------------------------------- RB-002: the Team member (W-1)
  const team = {};
  await runCase('RB-002', 'A live Team member with 130 calls and text between batches, opened mid-turn (desktop live member load, phone), released, reloaded: one agent block throughout', async (d) => {
    casePages = [['desktop', desk], ['phone', phone]];
    const created = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
      teamDefinitionId: defs.team.id, teamConfigs: [{ teamAddress: '/', ...launch }],
      memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: defs.lead.id, ...launch }, { memberAddress: '/worker', agentDefinitionId: defs.worker.id, ...launch }] } })).createAgentTeamRun;
    assert(created.success, created.message);
    team.id = created.teamRunId;
    const treeFile = path.join(stack.dataDir, 'memory', 'agent_teams', team.id, 'team_run_execution_tree.json');
    const tree = await waitFor('the Team\'s execution tree', async () => JSON.parse(await fsp.readFile(treeFile, 'utf8')));
    const runOf = (address) => tree.rootTeam.members.find((m) => m.address === address).agentRunId;
    team.lead = runOf('/lead'); team.worker = runOf('/worker');
    // The desktop opens the Team (focused on /lead) before the worker starts. Since autobyteus-688 C-6 the Team's stream carries
    // a member's status only: the worker's conversation comes from its own stream once it is shown.
    await desk.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${team.id}&workspaceExecutionAgentRunId=${team.lead}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await waitFor('the desktop\'s Team stream ready', () => desk.evaluate((id) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('agentTeamRun')?.isTeamStreamReady(id), team.id), 60_000);
    await sendOver(`agent-team/${team.id}`, { agent_run_id: team.worker, content: 'CASE:TEAM Read the notes, ten at a time.' });
    await waitFor('the worker\'s 13 batches, then the held answer', () => model.isHolding('TEAM'), 240_000);
    const stored = await waitFor('the worker\'s stored window holds its whole running turn', async () => {
      // The worker's stored window through its Team (autobyteus-688 C-4, C-5): whole turns only, so its one running turn is
      // in it with every call stored so far, and no earlier page lies before it (the pre-688 read trimmed inside the turn).
      const read = (await gql('query($t:String!,$a:String!){agentRunHistoryPage(agentRunId:$a,root:{kind:"agent_team",runId:$t}){frames earlier}}', { t: team.id, a: team.worker })).agentRunHistoryPage;
      const p = { conversation: historyEntriesOfFrames(read.frames), hasEarlierActiveTraceEvents: read.earlier !== null };
      return !p.hasEarlierActiveTraceEvents && p.conversation.filter((e) => e.kind === 'tool_call').length === TEAM_BATCHES * BATCH ? p : null;
    }, 60_000);
    d.stored = { entries: stored.conversation.length, toolCalls: stored.conversation.filter((e) => e.kind === 'tool_call').length, hasEarlier: stored.hasEarlierActiveTraceEvents,
      kinds: [...new Set(stored.conversation.map((e) => e.kind))] };
    // C-6: nothing of the unfocused worker's turn reached the desktop (no Activity of its calls before it is shown).
    d.liveActivityBeforeOpen = (await storeConversation(desk, 'team', team.id, team.worker)).activities;
    // The live member load: the worker is selected in the open, running Team.
    await desk.evaluate(([t, a]) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('runHistory').inspectTeamMember(t, a), [team.id, team.worker]);
    await waitFor('the worker\'s feed', async () => (await feedRows(desk))?.length > 0, 60_000);
    await sleep(2_000);
    await shot(desk, 'RB-002-desktop-1a-member-opened-unscrolled');
    d.desktopFeedsOpened = await feedsOn(desk);
    await scrollFeedToEnd(desk); await sleep(800);
    await shot(desk, 'RB-002-desktop-1-member-opened-mid-turn');
    d.desktopOpened = { store: await storeConversation(desk, 'team', team.id, team.worker), feed: summary(await feedRows(desk)) };
    // The phone opens the worker of the running Team.
    await phoneList();
    await waitFor('the Team in the phone\'s list', async () => (await phone.locator(rowSel(`team:${team.id}`)).count()) > 0, 60_000);
    const teamRow = phone.locator(rowSel(`team:${team.id}`));
    if ((await teamRow.getAttribute('aria-expanded')) === 'false') await teamRow.locator('[data-testid="mobile-run-toggle"]').click();
    const workerRow = await waitFor('the worker\'s phone row', async () => {
      const rows = await phoneRows(phone); const start = rows.findIndex((r) => r.key === `team:${team.id}`);
      return rows.slice(start + 1).find((r) => r.depth > rows[start].depth && /worker|note reader/i.test(r.name)) ?? null;
    }, 30_000);
    await phoneOpen(phone, workerRow.key);
    await waitFor('the phone\'s feed', async () => (await feedRows(phone))?.length > 0, 60_000);
    await sleep(1_500); await scrollFeedToEnd(phone); await sleep(800);
    await shot(phone, 'RB-002-phone-1-member-opened-mid-turn');
    d.phoneOpened = summary(await feedRows(phone));
    // A second desktop window opens the running Team directly on the worker: the stream snapshot's path (S-6).
    const directContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await attachToBrowserContext(directContext);
    const direct = await directContext.newPage(); watchPage(direct, 'desktop-direct');
    casePages.push(['desktop-direct', direct]);
    await direct.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${team.id}&workspaceExecutionAgentRunId=${team.worker}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(direct);
    await waitFor('the directly opened worker\'s feed', async () => feedHas(direct, 'Batch 13 of 13'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(direct); await sleep(800);
    await shot(direct, 'RB-002-desktop-direct-1-opened-mid-turn');
    d.directOpened = { store: await storeConversation(direct, 'team', team.id, team.worker), feed: summary(await feedRows(direct)) };
    // The rest of the turn, live.
    model.release('TEAM');
    await waitFor('the worker\'s closing line on the desktop', async () => feedHas(desk, 'All 132 notes read.'), 60_000);
    await waitFor('the worker\'s closing line on the phone', async () => feedHas(phone, 'All 132 notes read.'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await scrollFeedToEnd(phone); await sleep(800);
    await shot(desk, 'RB-002-desktop-2-turn-finished-live');
    await shot(phone, 'RB-002-phone-2-turn-finished-live');
    d.desktopFinished = { store: await storeConversation(desk, 'team', team.id, team.worker), feed: summary(await feedRows(desk)) };
    d.phoneFinished = summary(await feedRows(phone));
    await waitFor('the worker\'s closing line in the direct window', async () => feedHas(direct, 'All 132 notes read.'), 60_000);
    await sleep(1_500); await scrollFeedToEnd(direct); await sleep(800);
    await shot(direct, 'RB-002-desktop-direct-2-turn-finished-live');
    d.directFinished = { store: await storeConversation(direct, 'team', team.id, team.worker), feed: summary(await feedRows(direct)) };
    await directContext.close();
    // Reloaded: the Team opens focused on the worker.
    await desk.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${team.id}&workspaceExecutionAgentRunId=${team.worker}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await waitFor('the reloaded worker\'s feed', async () => feedHas(desk, 'All 132 notes read.'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await sleep(800);
    await shot(desk, 'RB-002-desktop-3-reloaded');
    d.desktopReloaded = { store: await storeConversation(desk, 'team', team.id, team.worker), feed: summary(await feedRows(desk)) };
    // The checks (autobyteus-681): one agent block, never a block of one call, on every surface and moment.
    for (const [where, feed] of [['desktop opened', d.desktopOpened.feed], ['phone opened', d.phoneOpened], ['desktop finished', d.desktopFinished.feed],
      ['phone finished', d.phoneFinished], ['desktop opened directly', d.directOpened.feed], ['desktop opened directly, finished', d.directFinished.feed],
      ['desktop reloaded', d.desktopReloaded.feed]]) {
      assert(feed.agentBlocks === 1, `${where}: the turn shows as ${feed.agentBlocks} agent blocks, not one`, feed);
      assert(feed.oneToolBlocks === 0, `${where}: ${feed.oneToolBlocks} blocks of one tool call`, feed);
    }
    assert(d.desktopOpened.store.messages.filter((m) => m.type === 'ai').length === 1, 'desktop opened: the store holds one agent block', d.desktopOpened.store);
    assert(!d.liveActivityBeforeOpen, 'C-6: the Team stream gave the desktop none of the unfocused worker\'s calls before it was shown', { liveActivityBeforeOpen: d.liveActivityBeforeOpen });
  });

  // ---------------------------------------------------------------- RB-003: a standalone run opened mid-turn (W-2)
  const solo = {};
  await runCase('RB-003', 'A standalone run opened mid-turn (desktop, phone): the rest of the turn joins the loaded block', async (d) => {
    casePages = [['desktop', desk], ['phone', phone]];
    const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: defs.scanner.id, ...launch } })).createAgentRun;
    assert(created.success, created.message);
    solo.id = created.runId;
    await sendOver(`agent/${solo.id}`, { agent_run_id: solo.id, content: 'CASE:SOLO Read the notes, three at a time.' });
    await waitFor('three batches, then the held answer', () => model.isHolding('SOLO'), 120_000);
    await sleep(1_500);
    await desk.goto(`${stack.frontendUrl}/chat?id=${solo.id}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await waitFor('the run\'s feed', async () => feedHas(desk, 'Then notes 7 to 9.'), 60_000);
    await sleep(1_500); await scrollFeedToEnd(desk); await sleep(500);
    await shot(desk, 'RB-003-desktop-1-opened-mid-turn');
    d.desktopOpened = { store: await storeConversation(desk, 'agent', null, solo.id), feed: summary(await feedRows(desk)) };
    await phoneList();
    await waitFor('the run in the phone\'s list', async () => (await phone.locator(rowSel(`agent:${solo.id}`)).count()) > 0, 60_000);
    await phoneOpen(phone, `agent:${solo.id}`);
    await waitFor('the phone\'s feed', async () => feedHas(phone, 'Then notes 7 to 9.'), 60_000);
    await sleep(1_500); await scrollFeedToEnd(phone); await sleep(500);
    await shot(phone, 'RB-003-phone-1-opened-mid-turn');
    d.phoneOpened = summary(await feedRows(phone));
    model.release('SOLO');
    await waitFor('the closing line on the desktop', async () => feedHas(desk, 'Eleven notes read.'), 60_000);
    await waitFor('the closing line on the phone', async () => feedHas(phone, 'Eleven notes read.'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await scrollFeedToEnd(phone); await sleep(500);
    await shot(desk, 'RB-003-desktop-2-turn-finished-live');
    await shot(phone, 'RB-003-phone-2-turn-finished-live');
    d.desktopFinished = { store: await storeConversation(desk, 'agent', null, solo.id), feed: summary(await feedRows(desk)) };
    d.phoneFinished = summary(await feedRows(phone));
    for (const [where, feed] of [['desktop opened', d.desktopOpened.feed], ['phone opened', d.phoneOpened], ['desktop finished', d.desktopFinished.feed], ['phone finished', d.phoneFinished]]) {
      assert(feed.agentBlocks === 1, `${where}: the turn shows as ${feed.agentBlocks} agent blocks, not one`, feed);
    }
  });

  // ---------------------------------------------------------------- RB-004: an Org member (API/E2E)
  const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  await runCase('RB-004', 'A live Org member with 130 calls and text between batches, opened mid-turn (desktop live member load, phone), released, reloaded: one agent block throughout', async (d) => {
    casePages = [['desktop', desk], ['phone', phone]];
    const agentDef = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
      { input: { name, role: 'assistant', description: `${name} (probe)`, instructions: 'Read the notes you are asked to read.', toolNames: ['read_file'] } })).createAgentDefinition.id;
    const firstDef = await agentDef('Office Planner');
    const readerDef = await agentDef('Office Reader');
    const orgDef = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: { name: 'Reading Office', description: 'Reading Office',
      instructions: 'Read the notes.', handoffs: [], members: [{ memberName: 'planner', ref: firstDef, refType: 'AGENT', refScope: 'SHARED' }, { memberName: 'reader', ref: readerDef, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
    const orgSteps = [];
    for (let b = 0; b < TEAM_BATCHES; b++) orgSteps.push({ text: `Org batch ${b + 1} of ${TEAM_BATCHES}: notes ${b * BATCH + 1} to ${(b + 1) * BATCH}.`, calls: reads(stack.workspace, b * BATCH + 1, BATCH) });
    model.script('ORGB', [...orgSteps, 'HOLD', { text: 'Org last batch: two more.', calls: reads(stack.workspace, 131, 2) }, { text: 'Office read all 132 notes.' }]);
    const created = (await gql('mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}', { input: {
      agentOrgDefinitionId: orgDef, rootConfiguration: launch, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(created.success, created.message);
    const orgId = created.agentOrgRunId;
    const tree = (await gql('query($o:String!){getAgentOrgRunConfig(orgRunId:$o){executionTree}}', { o: orgId })).getAgentOrgRunConfig.executionTree;
    const members = (typeof tree === 'string' ? JSON.parse(tree) : tree).rootOrg.members;
    const planner = members.find((m) => m.address === '/planner').agentRunId;
    const reader = members.find((m) => m.address === '/reader').agentRunId;
    // The desktop opens the Org (on its planner) before the reader starts: its live stream carries the reader's events.
    const openOrg = async () => {
      await desk.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await nuxtReady(desk);
      const row = desk.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
      await row.waitFor({ timeout: 60_000 });
      if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
      await desk.locator(`[data-test="agent-org-definition-${slugOf('Reading Office')}"]`).click({ timeout: 60_000 });
      await desk.locator(`[data-test="agent-org-run-open-${orgId}"]`).click({ timeout: 30_000 });
    };
    await openOrg();
    await desk.locator(`[data-test="agent-org-agent-row-${planner}"]`).click({ timeout: 30_000 });
    await sleep(3_000);
    await sendOver(`agent-org/${orgId}`, { root_subject_kind: 'agent_org', root_run_id: orgId, target_agent_run_id: reader, command_id: randomUUID(), content: 'CASE:ORGB Read the notes, ten at a time.' });
    await waitFor('the reader\'s 13 batches, then the held answer', () => model.isHolding('ORGB'), 240_000);
    await sleep(2_000);
    // The live member load: the reader's row in the open, running Org.
    await desk.locator(`[data-test="agent-org-agent-row-${reader}"]`).click({ timeout: 30_000 });
    await waitFor('the reader\'s feed', async () => feedHas(desk, `Org batch ${TEAM_BATCHES} of ${TEAM_BATCHES}`), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await sleep(800);
    await shot(desk, 'RB-004-desktop-1-org-member-opened-mid-turn');
    d.desktopOpened = summary(await feedRows(desk));
    // The phone opens the reader of the running Org.
    await phoneList();
    await waitFor('the Org in the phone\'s list', async () => (await phone.locator(rowSel(`org:${orgId}`)).count()) > 0, 60_000);
    const orgRow = phone.locator(rowSel(`org:${orgId}`));
    if ((await orgRow.getAttribute('aria-expanded')) === 'false') await orgRow.locator('[data-testid="mobile-run-toggle"]').click();
    const readerRow = await waitFor('the reader\'s phone row', async () => {
      const rows = await phoneRows(phone); const start = rows.findIndex((r) => r.key === `org:${orgId}`);
      return rows.slice(start + 1).find((r) => r.depth > rows[start].depth && /reader/i.test(r.name)) ?? null;
    }, 30_000);
    await phoneOpen(phone, readerRow.key);
    await waitFor('the phone\'s feed', async () => feedHas(phone, `Org batch ${TEAM_BATCHES} of ${TEAM_BATCHES}`), 60_000);
    await sleep(1_500); await scrollFeedToEnd(phone); await sleep(800);
    await shot(phone, 'RB-004-phone-1-org-member-opened-mid-turn');
    d.phoneOpened = summary(await feedRows(phone));
    model.release('ORGB');
    await waitFor('the reader\'s closing line on the desktop', async () => feedHas(desk, 'Office read all 132 notes.'), 60_000);
    await waitFor('the reader\'s closing line on the phone', async () => feedHas(phone, 'Office read all 132 notes.'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await scrollFeedToEnd(phone); await sleep(800);
    await shot(desk, 'RB-004-desktop-2-turn-finished-live');
    await shot(phone, 'RB-004-phone-2-turn-finished-live');
    d.desktopFinished = summary(await feedRows(desk));
    d.phoneFinished = summary(await feedRows(phone));
    // Reloaded: the Org opened again on the reader.
    await openOrg();
    await desk.locator(`[data-test="agent-org-agent-row-${reader}"]`).click({ timeout: 30_000 });
    await waitFor('the reloaded reader\'s feed', async () => feedHas(desk, 'Office read all 132 notes.'), 60_000);
    await sleep(2_000); await scrollFeedToEnd(desk); await sleep(800);
    await shot(desk, 'RB-004-desktop-3-reloaded');
    d.desktopReloaded = summary(await feedRows(desk));
    for (const [where, feed] of [['desktop opened', d.desktopOpened], ['phone opened', d.phoneOpened], ['desktop finished', d.desktopFinished],
      ['phone finished', d.phoneFinished], ['desktop reloaded', d.desktopReloaded]]) {
      assert(feed.agentBlocks === 1, `${where}: the Org member's turn shows as ${feed.agentBlocks} agent blocks, not one`, feed);
      assert(feed.oneToolBlocks === 0, `${where}: ${feed.oneToolBlocks} blocks of one tool call`, feed);
    }
  });

  // ---------------------------------------------------------------- RB-005: a pending approval at a live member load (W-3, API/E2E)
  await runCase('RB-005', 'A live Team member waiting for a tool approval, opened (desktop live member load): the pending call is in the same block with its controls; approved there, the turn stays one block', async (d) => {
    casePages = [['desktop', desk]];
    model.script('APPR', [{ text: 'Checking note 1 first.', calls: reads(stack.workspace, 1, 1) }, { text: 'Note 1 checked.' }]);
    const manual = { ...launch, autoExecuteTools: false };
    const created = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
      teamDefinitionId: defs.team.id, teamConfigs: [{ teamAddress: '/', ...manual }],
      memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: defs.lead.id, ...manual }, { memberAddress: '/worker', agentDefinitionId: defs.worker.id, ...manual }] } })).createAgentTeamRun;
    assert(created.success, created.message);
    const teamId = created.teamRunId;
    const treeFile = path.join(stack.dataDir, 'memory', 'agent_teams', teamId, 'team_run_execution_tree.json');
    const tree = await waitFor('the Team\'s execution tree', async () => JSON.parse(await fsp.readFile(treeFile, 'utf8')));
    const lead = tree.rootTeam.members.find((m) => m.address === '/lead').agentRunId;
    const worker = tree.rootTeam.members.find((m) => m.address === '/worker').agentRunId;
    await desk.goto(`${stack.frontendUrl}/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${teamId}&workspaceExecutionAgentRunId=${lead}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(desk);
    await waitFor('the desktop\'s Team stream ready', () => desk.evaluate((id) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('agentTeamRun')?.isTeamStreamReady(id), teamId), 60_000);
    await sendOver(`agent-team/${teamId}`, { agent_run_id: worker, content: 'CASE:APPR Check note 1.' });
    await waitFor('the worker asked for the call', () => (model.served.get('APPR') ?? 0) >= 1, 120_000);
    await sleep(3_000); // the call reaches its approval wait
    d.storedBeforeOpen = historyEntriesOfFrames((await gql('query($t:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $t }) { conversation: frames }}', { t: teamId, a: worker }))
      .getTeamMemberRunProjection.conversation ?? []).map((e) => ({ kind: e.kind, status: e.toolStatus ?? e.status ?? null }));
    await desk.evaluate(([t, a]) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('runHistory').inspectTeamMember(t, a), [teamId, worker]);
    await waitFor('the worker\'s feed with the pending call', async () => feedHas(desk, 'Checking note 1 first.'), 60_000);
    const approveIn = () => desk.evaluate((shown) => { const feed = (0, eval)(shown);
      return [...(feed?.querySelectorAll('button') ?? [])].filter((b) => /^approve$/i.test(b.textContent.trim())).map((b) => ({ disabled: b.disabled, inAgentBlock: Boolean(b.closest('[data-speaker="agent"]')) })); }, SHOWN_FEED);
    const controls = await waitFor('the Approve control in the feed', async () => { const c = await approveIn(); return c.length ? c : null; }, 30_000).catch(() => []);
    await sleep(1_000); await scrollFeedToEnd(desk); await sleep(500);
    await shot(desk, 'RB-005-desktop-1-member-opened-pending-approval');
    d.opened = { feed: summary(await feedRows(desk)), controls };
    // Approved in the feed: the call runs and the turn goes on in the same block.
    await desk.evaluate((shown) => { const feed = (0, eval)(shown); [...feed.querySelectorAll('button')].find((b) => /^approve$/i.test(b.textContent.trim()))?.click(); }, SHOWN_FEED);
    await waitFor('the turn goes on after the approval', async () => feedHas(desk, 'Note 1 checked.'), 60_000);
    await sleep(1_500); await scrollFeedToEnd(desk); await sleep(500);
    await shot(desk, 'RB-005-desktop-2-approved-turn-finished');
    d.approved = { feed: summary(await feedRows(desk)), controlsLeft: await approveIn() };
    // A one-call turn: its one block holds the text and the call (the "block of one call" count does not apply here).
    const block = d.opened.feed.agentRows[0];
    assert(d.opened.feed.agentBlocks === 1 && block?.tools === 1 && block.text.includes('Checking note 1 first.'), 'opened: one agent block holding the text and the pending call', d.opened);
    assert(controls.length === 1 && controls[0].inAgentBlock && !controls[0].disabled, 'opened: the pending call shows its enabled Approve control inside the agent block', d.opened);
    assert(d.approved.feed.agentBlocks === 1 && d.approved.controlsLeft.length === 0, 'approved: one agent block, no control left', d.approved);
  });

  // ---------------------------------------------------------------- RB-001: turn ids in the stored projections (DEC-004)
  await runCase('RB-001', 'The standalone, Team member and Org member projections carry turnId on agent output', async (d) => {
    const createdOrg = (await gql('mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}', { input: {
      agentOrgDefinitionId: defs.org.id, rootConfiguration: launch, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(createdOrg.success, createdOrg.message);
    const orgId = createdOrg.agentOrgRunId;
    const orgTree = (await gql('query($o:String!){getAgentOrgRunConfig(orgRunId:$o){executionTree}}', { o: orgId })).getAgentOrgRunConfig.executionTree;
    const orgTreeValue = typeof orgTree === 'string' ? JSON.parse(orgTree) : orgTree;
    const scanner = orgTreeValue.rootOrg.members.find((m) => m.agentRunId);
    await sendOver(`agent-org/${orgId}`, { root_subject_kind: 'agent_org', root_run_id: orgId, target_agent_run_id: scanner.agentRunId, command_id: randomUUID(), content: 'CASE:ORG Read one note.' });
    const withTurns = (conversation) => {
      const output = conversation.filter((e) => (e.kind === 'message' && e.role === 'assistant') || e.kind === 'tool_call' || e.kind === 'reasoning');
      return { agentOutput: output.length, withTurnId: output.filter((e) => typeof e.turnId === 'string' && e.turnId).length,
        others: conversation.filter((e) => !output.includes(e)).map((e) => ({ kind: e.kind, role: e.role ?? null, turnId: e.turnId ?? null })) };
    };
    const org = await waitFor('the Org member\'s stored reply', async () => {
      const p = { conversation: historyEntriesOfFrames((await gql('query($o:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $o }) { conversation: frames }}', { o: orgId, a: scanner.agentRunId })).getAgentOrgMemberRunProjection.conversation) };
      return p.conversation.some((e) => e.kind === 'message' && e.role === 'assistant' && String(e.content).includes('Note read.')) ? p : null;
    }, 120_000);
    d.org = withTurns(org.conversation);
    d.standalone = withTurns(historyEntriesOfFrames((await gql('query($r:String!){getRunProjection: agentRunHistoryPage(agentRunId: $r) { conversation: frames }}', { r: solo.id })).getRunProjection.conversation ?? []));
    d.teamMember = withTurns(historyEntriesOfFrames((await gql('query($t:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $t }) { conversation: frames }}', { t: team.id, a: team.worker })).getTeamMemberRunProjection.conversation ?? []));
    for (const where of ['standalone', 'teamMember', 'org']) {
      assert(d[where].agentOutput > 0 && d[where].withTurnId === d[where].agentOutput, `${where}: agent output without turnId`, d[where]);
    }
  });
};

const cleanup = async () => {
  for (const id of ['TEAM', 'SOLO', 'ORGB']) model.release(id);
  for (const socket of sockets) { try { socket.terminate(); } catch { /* closed */ } }
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stopGroup(stack.frontend);
  evidence.cleanup.backend = await stopGroup(stack.backend);
  await model.close().catch(() => undefined);
  if (root && !keep) { await fsp.rm(root, { recursive: true, force: true }); evidence.cleanup.root = 'removed'; }
  for (const name of ['backend.log', 'frontend.log']) {
    const file = path.join(outputDir, name);
    if (fs.existsSync(file)) await fsp.writeFile(file, sanitize(await fsp.readFile(file, 'utf8')));
  }
  evidence.browserErrors = sanitize(evidence.browserErrors);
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
console.log(`response-blocks probe: ${Object.keys(evidence.cases).length - failed.length} passed, ${failed.length} failed${failed.length ? ` (${failed.join(', ')})` : ''}${evidence.failure ? `; stopped: ${evidence.failure}` : ''}`);
process.exit(failed.length || evidence.failure ? 1 : 0);
