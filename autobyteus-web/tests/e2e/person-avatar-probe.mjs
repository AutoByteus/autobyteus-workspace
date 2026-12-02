#!/usr/bin/env node
// autobyteus-674 (person-avatar-674) probe: the person's picture beside their messages, desktop and phone.
// Test-owned data only (never a user's data or a copy of it); synthetic pictures only (a plain coloured square with one
// letter, drawn here), never a realistic person.
//
// Stack (owned, removed at the end): this worktree's `autobyteus-server-ts/dist/app.js` on 127.0.0.1 with its own data
// root and HOME, the probe's owner credential (fixtures/probe-node-access.mjs) and the scripted AGY CLI (no inference);
// `nuxt dev` against it for the desktop; the production phone bundle the node serves at /mobile
// (`pnpm build:mobile-web` first), reached as http://192.168.77.69:<port> in a Chrome that maps that address to
// 127.0.0.1, paired through Phone Access.
//
// Data: an agent run with one exchange ("Please draft the plan."), a stopped (stored) agent run, a Team run whose
// member `editor` got a message from the person, and an Org run whose member `planner` got one.
// Cases:
//   S-001 AC-001  Desktop Settings → Profile (1440×900): first in the menu; the default icon; Upload picture → the preview
//                 shows it, the node keeps it (`personProfile`, `<data>/person-profile.json`), Change and Remove appear.
//   D-001 AC-002  Desktop conversation of the agent run: the person's message shows the picture, 36×36, round, named "You".
//   D-002 AC-002  Desktop conversation of the Team member: the same.
//   D-003 AC-002  Desktop conversation of the stored run: the same.
//   O-001 AC-002  Desktop conversation of an Org member (`planner` of an Org run, messaged by the person): the same
//                 (API/E2E, autobyteus-674: REQ-003 names Org runs).
//   P-001 AC-002, AC-004  Phone (390×844): the agent run's and the stored run's conversations show the picture (22×22);
//                 the picture is read with the credential in the Authorization header and nowhere in the address.
//   P-002 AC-002  Phone (390×844): the Team member and the Org member show the picture, 22×22, "You" (API/E2E).
//   B-001 AC-002  A broken address (a file that does not exist): the desktop and the phone show the default icon.
//   R-001 AC-001, AC-002  Settings → Remove: the default icon in Settings and in the conversation; the node keeps none.
//
// Run: node autobyteus-web/tests/e2e/person-avatar-probe.mjs --output-dir <fresh dir> [--keep]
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
const agyCli = path.join(serverDir, 'tests', 'fixtures', 'agy-failure-cli.mjs');
const arg = (name, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const next = process.argv[i + 1];
  return next && !next.startsWith('--') ? next : true;
};
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results', 'person-avatar')));
const keep = arg('keep', false) === true;
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const PHONE_HOST = '192.168.77.69';
const MODEL = 'gemini-3.8-flash-low';
const AGENT_TEXT = 'Please draft the plan.';
const STORED_TEXT = 'Stored run: summarise the notes.';
const MEMBER_TEXT = 'Please check the facts.';
const ORG_TEXT = 'Please plan the release.';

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
const evidence = { probe: 'person-avatar', head: gitHead(), startedAt: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version, cases: {}, cleanup: {}, browserErrors: [], failedResponses: [] };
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
    AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl, ANTIGRAVITY_CLI_COMMAND: agyCli, AGY_FAKE_CASE: 'linked_skills', AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '' });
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
const profile = async () => (await gql('{ personProfile { avatarUrl } }')).personProfile.avatarUrl;
const setAvatar = async (avatarUrl) => (await gql('mutation($a:String){ setPersonAvatar(avatarUrl:$a){ avatarUrl } }', { a: avatarUrl })).setPersonAvatar.avatarUrl;
const profileFile = () => { try { return JSON.parse(fs.readFileSync(path.join(stack.dataDir, 'person-profile.json'), 'utf8')); } catch { return null; } };

// ---------------------------------------------------------------- runs
const config = () => ({ workspaceRootPath: stack.workspace, llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' });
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
      const stored = async () => JSON.stringify(historyEntriesOfFrames((await gql('query($id:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $id }) { conversation: frames }}',
        { id: route.slice('agent-org/'.length), m: orgMemberAddress, a: agentRunId }).catch(() => ({})))?.getAgentOrgMemberRunProjection?.conversation ?? []) ?? '').includes(content);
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
  return { send, close: () => socket.close() };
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
/** The person's avatars in the shown conversation: state, size, shape, name and whether the picture drew. */
const personAvatars = (page) => page.evaluate(() => [...document.querySelectorAll('[data-speaker="user"] [data-test="person-avatar"]')]
  .filter((node) => node.getBoundingClientRect().width > 0)
  .map((node) => { const img = node.querySelector('img'); const box = node.getBoundingClientRect();
    return { state: node.getAttribute('data-avatar-state'), label: node.getAttribute('aria-label'), src: img?.getAttribute('src') ?? null,
      drawn: Boolean(img && img.complete && img.naturalWidth > 0), icon: Boolean(node.querySelector('[data-test="person-avatar-icon"]')),
      width: Math.round(box.width), height: Math.round(box.height), radius: getComputedStyle(node).borderRadius }; }));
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
const openAgentRun = async (page, definitionId, runId, text) => {
  await openWorkspace(page);
  const group = page.locator(`[data-test="workspace-agent-row"][data-agent-definition-id="${definitionId}"]`).first();
  await group.waitFor({ timeout: 60_000 });
  if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
  await page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`).click({ timeout: 30_000 });
  await page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};
const openTeamMember = async (page, teamName, teamRunId, member, text) => {
  await openWorkspace(page);
  await page.locator(`[data-test="workspace-team-definition-row-${slug(teamName)}"]`).click({ timeout: 60_000 });
  await page.locator(`[data-test="workspace-team-row-${teamRunId}"]`).click({ timeout: 30_000 });
  await page.locator(`[data-test="workspace-team-member-${teamRunId}-/${member}"]`).click({ timeout: 30_000 });
  await page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};
const openOrgMember = async (page, orgName, orgRunId, memberRunId, text) => {
  await openWorkspace(page);
  await page.locator(`[data-test="agent-org-definition-${slug(orgName)}"]`).click({ timeout: 60_000 });
  await page.locator(`[data-test="agent-org-run-open-${orgRunId}"]`).click({ timeout: 30_000 });
  await page.locator(`[data-test="agent-org-agent-row-${memberRunId}"]`).click({ timeout: 30_000 });
  await page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};
/** Waits until the person's avatars settle in `state` (a picture drawn, or the icon). */
const settled = async (page, state, what) => {
  let seen = [];
  await waitFor(`${what}: the person's avatar shows the ${state}`, async () => {
    seen = await personAvatars(page);
    return seen.length > 0 && seen.every((a) => a.state === state && (state === 'picture' ? a.drawn : a.icon));
  }, 30_000).catch((error) => { error.details = seen; throw error; });
  return seen;
};
const pairPhone = async () => {
  const phoneOrigin = `http://${PHONE_HOST}:${stack.port}`;
  const settings = await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
  assert(settings.status === 200, 'Phone Access on', settings);
  const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Person Avatar Probe Node', trustedPrivateHttpAcknowledged: true });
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
/** Opens a member of a Team or Org run on the phone: the root row unfolded, then the member's row by its name. */
const openPhoneMember = async (phone, rootId, memberName, text) => {
  await phone.page.goto(`${phone.phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await phone.page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
  const root = phone.page.locator(`[data-testid^="mobile-run-row-"][data-testid$="${rootId}"]`).first();
  await root.waitFor({ timeout: 60_000 });
  if ((await root.getAttribute('aria-expanded')) === 'false') await root.locator('[data-testid="mobile-run-toggle"]').click();
  const member = phone.page.locator('[data-test="mobile-run-row"]').filter({ has: phone.page.locator('[data-testid="mobile-run-name"]', { hasText: new RegExp(`^\\s*${memberName}\\s*$`, 'i') }) }).first();
  await member.waitFor({ timeout: 30_000 });
  await member.locator('[data-testid="mobile-run-open"]').click();
  await phone.page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};
const openPhoneRun = async (phone, runId, text) => {
  await phone.page.goto(`${phone.phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await phone.page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
  const row = phone.page.locator(`[data-testid^="mobile-run-row-"][data-testid*="${runId}"]`).first();
  await row.waitFor({ timeout: 60_000 });
  await row.click();
  await phone.page.locator('[data-speaker="user"]', { hasText: text }).first().waitFor({ timeout: 60_000 });
};

// ---------------------------------------------------------------- main
const ids = {};
const main = async () => {
  await fsp.mkdir(outputDir, { recursive: true });
  root = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'person-avatar-probe-')));
  stack.dataDir = path.join(root, 'desktop', 'server-data'); stack.home = path.join(root, 'home'); stack.workspace = path.join(root, 'desktop', 'workspace');
  for (const dir of [stack.dataDir, stack.home, stack.workspace]) await fsp.mkdir(dir, { recursive: true });
  stack.port = await freePort(); stack.baseUrl = `http://127.0.0.1:${stack.port}`;
  stack.frontendPort = await freePort(); stack.frontendUrl = `http://127.0.0.1:${stack.frontendPort}`;
  assert(fs.existsSync(appEntry), 'Build the server first (autobyteus-server-ts dist/app.js)');
  assert(fs.existsSync(path.join(webDir, 'dist', 'public', 'index.html')), 'Build the phone bundle first (pnpm -C autobyteus-web build:mobile-web)');
  await startBackend();
  const frontendStarting = startFrontend();

  // Data: definitions, an agent run with one exchange, a stopped run, a Team run whose member got a message.
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: stack.workspace } });
  const agent = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: name, instructions: 'Follow the request.', toolNames: [] } })).createAgentDefinition.id;
  ids.writer = await agent('Plan Writer'); ids.lead = await agent('Crew Lead'); ids.editor = await agent('Fact Editor');
  ids.team = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}',
    { input: { name: 'Plan Crew', description: 'Plan Crew', instructions: 'Deliver.', coordinatorMemberName: 'lead',
      nodes: [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'editor', ref: ids.editor, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const createRun = async () => {
    const r = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: ids.writer, ...config() } })).createAgentRun;
    assert(r.success, r.message); return r.runId;
  };
  ids.storedRun = await createRun();
  const stored = await channel(`agent/${ids.storedRun}`);
  await stored.send(ids.storedRun, STORED_TEXT); stored.close();
  const terminated = (await gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id: ids.storedRun })).terminateAgentRun;
  assert(terminated.success, terminated.message);
  ids.agentRun = await createRun();
  const live = await channel(`agent/${ids.agentRun}`);
  await live.send(ids.agentRun, AGENT_TEXT);
  const team = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}',
    { input: { teamDefinitionId: ids.team, teamConfigs: [{ teamAddress: '/', ...config() }],
      memberConfigs: [['lead', ids.lead], ['editor', ids.editor]].map(([m, id]) => ({ memberAddress: `/${m}`, agentDefinitionId: id, ...config() })) } })).createAgentTeamRun;
  assert(team.success, team.message);
  ids.teamRun = team.teamRunId;
  const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: ids.teamRun })).getTeamRunResumeConfig.executionTree;
  ids.editorRun = tree.root_team.members.find((m) => m.address === '/editor').agent_run_id;
  const teamChannel = await channel(`agent-team/${ids.teamRun}`);
  await teamChannel.send(ids.editorRun, MEMBER_TEXT);
  // An Org run whose member `planner` got a message from the person (API/E2E: REQ-003 names Org runs too).
  ids.org = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: { name: 'Plan Org', description: 'Plan Org',
    instructions: 'Deliver.', handoffs: [], members: [{ memberName: 'planner', ref: ids.writer, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
  const orgRun = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
    { i: { agentOrgDefinitionId: ids.org, rootConfiguration: config(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
  assert(orgRun.success, orgRun.message);
  ids.orgRun = orgRun.agentOrgRunId;
  const orgTree = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: ids.orgRun })).getAgentOrgRunConfig.executionTree;
  ids.orgPlanner = orgTree.rootOrg.members.find((m) => m.address === '/planner')?.agentRunId;
  assert(ids.orgPlanner, 'the Org member planner', orgTree);
  const orgChannel = await channel(`agent-org/${ids.orgRun}`);
  await orgChannel.send(ids.orgPlanner, ORG_TEXT, '/planner');
  evidence.data = sanitize({ ...ids });
  await save();
  await frontendStarting;

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  // A cold Nuxt dev server reloads a page the first time its route pulls new dependencies: visit each route once first.
  {
    const { context, page } = await desktopContext();
    for (const route of ['/settings?section=profile', '/workspace']) {
      await page.goto(`${stack.frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await nuxtReady(page).catch(() => undefined); await page.waitForTimeout(3_000);
    }
    await context.close();
  }

  await runCase('S-001', 'Desktop Settings → Profile: first in the menu; Upload picture saves it; the preview shows it; the node keeps it', async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await page.goto(`${stack.frontendUrl}/settings?section=profile`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(page);
    const panel = page.locator('[data-testid="settings-profile-panel"]');
    await panel.waitFor({ timeout: 60_000 });
    const menu = await page.locator('nav li > button').evaluateAll((buttons) => buttons.map((b) => b.textContent.trim()).filter(Boolean));
    const preview = page.locator('[data-testid="settings-profile-preview"]');
    const before = { preview: await preview.getAttribute('data-avatar-state'), upload: (await page.locator('[data-testid="settings-profile-upload"]').textContent()).trim(),
      remove: await page.locator('[data-testid="settings-profile-remove"]').count(), title: (await panel.locator('h2').textContent()).trim(),
      description: (await panel.locator('h2 + p').textContent()).trim() };
    await shot(page, 'desktop-1440x900-settings-profile-empty');
    await page.locator('[data-testid="settings-profile-file-input"]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PICTURE });
    await waitFor('the preview draws the picture', async () => preview.evaluate((n) => n.getAttribute('data-avatar-state') === 'picture' && Boolean(n.querySelector('img')?.naturalWidth)), 30_000);
    const after = { preview: await preview.getAttribute('data-avatar-state'), upload: (await page.locator('[data-testid="settings-profile-upload"]').textContent()).trim(),
      remove: (await page.locator('[data-testid="settings-profile-remove"]').textContent()).trim(),
      previewBox: await preview.evaluate((n) => { const b = n.getBoundingClientRect(); return { width: Math.round(b.width), height: Math.round(b.height), radius: getComputedStyle(n).borderRadius }; }) };
    await shot(page, 'desktop-1440x900-settings-profile-picture');
    const kept = await profile();
    ids.picture = kept;
    const file = profileFile();
    const served = await fetch(`${stack.baseUrl}${kept}`, { headers: ownerHeaders() });
    const bytes = Buffer.from(await served.arrayBuffer());
    await context.close();
    assert(menu[1] === 'Profile', 'Profile is first in the Settings menu (after Back)', menu);
    assert(before.preview === 'fallback' && before.upload === 'Upload picture' && before.remove === 0, 'no picture: the icon, Upload, no Remove', before);
    assert(before.title === 'Your picture' && before.description === 'Shown beside your messages on this node, on the desktop and the phone.', 'the texts', before);
    assert(after.preview === 'picture' && after.upload === 'Change picture' && after.remove === 'Remove picture', 'with a picture: Change and Remove', after);
    assert(/^\/rest\/files\/images\/[0-9a-f-]+\.png$/.test(kept ?? ''), 'the node keeps the uploaded address', kept);
    assert(file?.avatarUrl === kept, 'person-profile.json keeps it', file);
    assert(served.status === 200 && bytes.equals(PICTURE), 'the node serves the picture\'s bytes', served.status);
    return { menu: menu.slice(0, 3), before, after, kept, file };
  });

  const conversationCase = async (id, what, open, name) => runCase(id, `Desktop (1440×900) ${what}: the person's message shows the picture, 36×36, round, named "You"`, async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await open(page);
    const shown = await settled(page, 'picture', what);
    await shot(page, `desktop-1440x900-${name}`);
    await context.close();
    assert(shown.every((a) => a.width === 36 && a.height === 36 && a.radius === '9999px' && a.label === 'You'), '36×36, round, "You"', shown);
    assert(shown.every((a) => a.src === `${stack.baseUrl}${ids.picture}`), 'the picture from the bound node', shown);
    return { shown };
  });
  await conversationCase('D-001', 'agent run', (page) => openAgentRun(page, ids.writer, ids.agentRun, AGENT_TEXT), 'agent-run');
  await conversationCase('D-002', 'Team member', (page) => openTeamMember(page, 'Plan Crew', ids.teamRun, 'editor', MEMBER_TEXT), 'team-member');
  await conversationCase('D-003', 'stored run', (page) => openAgentRun(page, ids.writer, ids.storedRun, STORED_TEXT), 'stored-run');
  await conversationCase('O-001', 'Org member', (page) => openOrgMember(page, 'Plan Org', ids.orgRun, ids.orgPlanner, ORG_TEXT), 'org-member');

  await runCase('P-001', 'Phone (390×844): the agent run and the stored run show the picture (22×22); read with the credential in the Authorization header only', async () => {
    const phone = await pairPhone(); casePage = phone.page;
    requestLog.length = 0;
    const out = {};
    for (const [name, runId, text] of [['agent-run', ids.agentRun, AGENT_TEXT], ['stored-run', ids.storedRun, STORED_TEXT]]) {
      await openPhoneRun(phone, runId, text);
      out[name] = await settled(phone.page, 'picture', `phone ${name}`);
      await shot(phone.page, `phone-390x844-${name}`);
    }
    const fetches = requestLog.filter((r) => r.page === 'phone').map((r) => ({ path: new URL(r.url).pathname + new URL(r.url).search, origin: new URL(r.url).origin.replace(/:\d+$/, ':<port>'),
      authorization: r.headers.authorization === `Bearer ${phone.credential}` ? 'Bearer <phone credential>' : (r.headers.authorization ? 'other' : null) }));
    const credentialInAddress = requestLog.some((r) => r.url.includes(phone.credential) || /access_token|credential|token=/i.test(new URL(r.url).search));
    await phone.context.close();
    const all = Object.values(out).flat();
    assert(all.every((a) => a.width === 22 && a.height === 22 && a.label === 'You' && (a.src ?? '').startsWith('blob:')), 'the phone: 22×22, "You", from an object URL', out);
    assert(fetches.length >= 1 && fetches.every((f) => f.path === ids.picture && f.authorization === 'Bearer <phone credential>'), 'the picture read with the credential in the Authorization header', fetches);
    assert(!credentialInAddress, 'no credential in the picture\'s address', fetches);
    return { shown: out, fetches };
  });

  await runCase('P-002', 'Phone (390×844): a Team member and an Org member show the picture (22×22, "You")', async () => {
    const phone = await pairPhone(); casePage = phone.page;
    const out = {};
    await openPhoneMember(phone, ids.teamRun, 'editor', MEMBER_TEXT);
    out.teamMember = await settled(phone.page, 'picture', 'phone Team member');
    await shot(phone.page, 'phone-390x844-team-member');
    await openPhoneMember(phone, ids.orgRun, 'planner', ORG_TEXT);
    out.orgMember = await settled(phone.page, 'picture', 'phone Org member');
    await shot(phone.page, 'phone-390x844-org-member');
    await phone.context.close();
    const all = Object.values(out).flat();
    assert(all.every((a) => a.width === 22 && a.height === 22 && a.label === 'You' && (a.src ?? '').startsWith('blob:') && a.drawn), 'the phone: 22×22, "You", drawn from an object URL', out);
    return { shown: out };
  });

  await runCase('B-001', 'A broken address: the desktop and the phone show the default icon', async () => {
    const broken = '/rest/files/images/00000000-0000-0000-0000-000000000000.png';
    assert(await setAvatar(broken) === broken, 'the broken address saved');
    const { context, page } = await desktopContext(); casePage = page;
    await openAgentRun(page, ids.writer, ids.agentRun, AGENT_TEXT);
    const desktop = await settled(page, 'fallback', 'desktop broken');
    await shot(page, 'desktop-1440x900-broken-address');
    await context.close();
    const phone = await pairPhone(); casePage = phone.page;
    await openPhoneRun(phone, ids.agentRun, AGENT_TEXT);
    const onPhone = await settled(phone.page, 'fallback', 'phone broken');
    await shot(phone.page, 'phone-390x844-broken-address');
    await phone.context.close();
    assert(await setAvatar(ids.picture) === ids.picture, 'the picture saved again');
    assert(desktop.every((a) => a.width === 36 && a.height === 36) && onPhone.every((a) => a.width === 22 && a.height === 22), 'the slot keeps its size', { desktop, onPhone });
    return { desktop, phone: onPhone };
  });

  await runCase('R-001', 'Settings → Remove: the default icon in Settings and in the conversation; the node keeps none', async () => {
    const { context, page } = await desktopContext(); casePage = page;
    await page.goto(`${stack.frontendUrl}/settings?section=profile`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await nuxtReady(page);
    const preview = page.locator('[data-testid="settings-profile-preview"]');
    await waitFor('the preview shows the picture', async () => (await preview.getAttribute('data-avatar-state')) === 'picture', 30_000);
    await page.locator('[data-testid="settings-profile-remove"]').click();
    await waitFor('the preview shows the icon', async () => (await preview.getAttribute('data-avatar-state')) === 'fallback', 30_000);
    await shot(page, 'desktop-1440x900-settings-profile-removed');
    const kept = await profile(); const file = profileFile();
    await openAgentRun(page, ids.writer, ids.agentRun, AGENT_TEXT);
    const shown = await settled(page, 'fallback', 'after Remove');
    await shot(page, 'desktop-1440x900-agent-run-removed');
    await context.close();
    assert(kept === null && file && Object.keys(file).length === 0, 'the node keeps no picture ({})', { kept, file });
    return { kept, file, shown };
  });
};

const cleanup = async () => {
  for (const socket of sockets) { try { socket.terminate(); } catch { /* closed */ } }
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stopGroup(stack.frontend);
  evidence.cleanup.backend = await stopGroup(stack.backend);
  if (root && !keep) { await fsp.rm(root, { recursive: true, force: true }); evidence.cleanup.root = 'removed'; }
  for (const name of ['backend.log', 'frontend.log']) {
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
console.log(`person-avatar probe: ${Object.keys(evidence.cases).length - failed.length} passed, ${failed.length} failed${failed.length ? ` (${failed.join(', ')})` : ''}${evidence.failure ? `; stopped: ${evidence.failure}` : ''}`);
process.exit(failed.length || evidence.failure ? 1 : 0);
