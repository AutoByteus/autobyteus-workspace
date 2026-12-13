#!/usr/bin/env node
// A team root its restore admission refuses: its reason at the connect, and no row in the run list (autobyteus-461
// CR-461-069, CR-461-073, O-10a; API-REV-010): real Nuxt dev frontend + built backend + fresh headless Chrome, on a
// released-shape data root that a server test kept while its token consolidation was still blocked (synthesized data,
// never user data):
//   cd autobyteus-server-ts && env -i PATH HOME=<temp> TMPDIR USER TEAM_RUN_V1_KEEP_BLOCKED=<dir> pnpm exec vitest run \
//     tests/e2e/app-data-migrations/team-run-v1-production-upgrade.e2e.test.ts -t "keeps the server healthy" --no-watch
// Then, from the repository root: node autobyteus-web/tests/e2e/teams/blocked-team-root-reason-probe.mjs --kept <dir> --output-dir <fresh dir>
// BTR-01: the backend's answer at the team view's connect (its own stream: the admission's code and its text, then close
// 4004), the one place the refusal can arrive; and the run list does not offer the refused root, neither the backend's
// listing nor the page. That is the base's decided behavior: autobyteus-461 code review, round 10 (CRR-039), O-10a "Reject
// (base's behavior)": the team history catalog lists only roots its admission accepts (team-run-history-catalog-service.ts,
// `listWorkspaceRunHistory`). Until autobyteus-697 I-1 the probe asserted a page row for the root and was never green: 461's
// round 10 recorded it Unclear, and it is red at 461's merge d5d4fc7c81, at cb5e1c80f3 and at 9a77fba5bc (697 IMP-I1-01).
// Listing a refused root with its reason would be new product behavior, not this probe's.
// The probe owns a copy of the kept root, free ports, the backend and Nuxt process groups and Chrome, and removes them in
// finally. It never uses the installed app or user data.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const WebSocket = require('ws');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const getArg = (name, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback;
};
const outputDir = path.resolve(getArg('output-dir', 'test-results/blocked-team-root-reason'));
const keptDir = path.resolve(getArg('kept', ''));
const executablePath = getArg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (label, predicate, ms = 30000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await predicate(); if (v) return v; } catch (e) { last = e; } await sleep(150); }
  throw new Error(`Timed out: ${label}${last ? ` (${last.message})` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const evidence = { startedAt: new Date().toISOString(), executablePath, cases: {}, cleanup: {}, failures: [] };
const evidencePath = path.join(outputDir, 'evidence.json');
const save = () => fsp.writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
const stack = { dataRoot: '', backendUrl: '', frontendUrl: '', backend: null, frontend: null };
const exited = (c) => !c || c.exitCode !== null || c.signalCode !== null;
const stopGroup = async (child) => {
  if (exited(child)) return { pid: child?.pid ?? null, status: 'not-running' };
  process.kill(-child.pid, 'SIGTERM');
  await until('owned process exit', () => exited(child), 15000).catch(async () => {
    process.kill(-child.pid, 'SIGKILL'); await until('owned process killed', () => exited(child), 5000);
  });
  return { pid: child.pid, status: 'terminated', exit: child.exitCode ?? child.signalCode };
};
const spawnLogged = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(outputDir, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.output = '';
  child.stdout.on('data', (d) => { child.output += d; log.write(d); });
  child.stderr.on('data', (d) => { child.output += d; log.write(d); });
  child.once('close', () => log.end());
  return child;
};

const startStack = async (kept) => {
  stack.dataRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'blocked-team-root-'));
  const dataDir = path.join(stack.dataRoot, 'root');
  await fsp.cp(path.join(keptDir, 'root'), dataDir, { recursive: true });
  await fsp.mkdir(path.join(dataDir, 'db'), { recursive: true });
  const dbPath = path.join(dataDir, 'db', 'production.db');
  await fsp.copyFile(path.join(keptDir, 'production.db'), dbPath);
  const backendPort = await freePort(); const frontendPort = await freePort();
  stack.backendUrl = `http://127.0.0.1:${backendPort}`; stack.frontendUrl = `http://127.0.0.1:${frontendPort}`;
  // The kept root's settings, with this copy's ports. APP_ENV production names the copied database: the server opens
  // its data folder's own <data dir>/db/<APP_ENV>.db (autobyteus-623).
  const fixed = { APP_ENV: 'production', AUTOBYTEUS_SERVER_HOST: stack.backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: stack.frontendUrl };
  const lines = (await fsp.readFile(path.join(dataDir, '.env'), 'utf8').catch(() => '')).split('\n')
    .filter((line) => line && !Object.keys(fixed).some((key) => line.startsWith(`${key}=`)));
  await fsp.writeFile(path.join(dataDir, '.env'), `${[...lines, ...Object.entries(fixed).map(([k, v]) => `${k}=${v}`)].join('\n')}\n`, { mode: 0o600 });
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AUTOBYTEUS_') && k !== 'DATABASE_URL')),
    ...fixed, HOME: path.join(stack.dataRoot, 'home') };
  await fsp.mkdir(env.HOME, { recursive: true });
  stack.backend = spawnLogged(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataDir],
    serverDir, withNodeCredential(env), 'backend');
  await until('backend listening', () => { if (exited(stack.backend)) throw new Error('backend exited'); return stack.backend.output.includes('listening'); }, 180000);
  await until('backend GraphQL', async () => (await fetch(`${stack.backendUrl}/graphql`, { method: 'POST',
    headers: { 'content-type': 'application/json' }, body: '{"query":"{__typename}"}' })).ok, 60000);
  const ws = stack.backendUrl.replace(/^http/, 'ws');
  stack.frontend = spawnLogged('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1', BACKEND_NODE_BASE_URL: stack.backendUrl,
      BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`, BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`,
      BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await until('frontend', async () => { if (exited(stack.frontend)) throw new Error('Nuxt exited'); return (await fetch(stack.frontendUrl)).ok; }, 240000);
  evidence.stack = { backendUrl: stack.backendUrl, frontendUrl: stack.frontendUrl, rootTeamRunId: kept.rootTeamRunId };
};

/** The backend's own answer at the team view's connect: its frames and close code. */
const connectAnswer = async (teamRunId) => {
  const socket = new WebSocket(`${stack.backendUrl.replace(/^http/, 'ws')}/ws/agent-team/${teamRunId}`);
  const frames = [];
  socket.on('message', (raw) => frames.push(JSON.parse(String(raw))));
  const closed = new Promise((resolve) => socket.once('close', (code) => resolve(code)));
  const code = await Promise.race([closed, sleep(20000).then(() => 'open after 20 s')]);
  socket.terminate();
  return { closeCode: code, frames: frames.map((f) => ({ type: f.type, code: f.payload?.code, message: f.payload?.message })) };
};

let result = 'Pass';
let browser = null;
try {
  if (fs.existsSync(evidencePath)) throw new Error(`Refusing to overwrite ${evidencePath}; use a fresh --output-dir`);
  await fsp.mkdir(outputDir, { recursive: true });
  if (!keptDir || !fs.existsSync(path.join(keptDir, 'kept.json'))) throw new Error('Pass --kept <dir> written by the server test (TEAM_RUN_V1_KEEP_BLOCKED)');
  if (!executablePath) throw new Error('No Chrome found; pass --browser-executable');
  const kept = JSON.parse(await fsp.readFile(path.join(keptDir, 'kept.json'), 'utf8'));
  await startStack(kept);
  const details = { expectedCode: kept.expectedCode };
  evidence.cases['BTR-01'] = { description: "the token-blocked team root: its reason at the connect; the run list leaves it out (461 O-10a)", details };
  details.connect = await connectAnswer(kept.rootTeamRunId);
  const error = details.connect.frames.find((f) => f.type === 'ERROR');
  // The admission's code and its own text (token-usage-capability.ts), then close 4004.
  const admissionText = 'The token-usage history migration has not succeeded yet. Settings → Migrations shows its status and log.';
  if (!error || error.code !== kept.expectedCode || !(error.message ?? '').includes(admissionText)
    || /missing required field|rootTeam\.members/.test(error.message ?? '') || details.connect.closeCode !== 4004) {
    throw Object.assign(new Error(`the connect does not answer ${kept.expectedCode} with its text and close 4004`), { details: details.connect });
  }
  details.listed = await fetch(`${stack.backendUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: '{listWorkspaceRunHistory{workspaceRootPath teamDefinitions{teamDefinitionId teamDefinitionName runs{teamRunId}}}}' }) })
    .then((r) => r.json()).catch((e) => ({ error: String(e) }));
  const listedRuns = details.listed?.data?.listWorkspaceRunHistory?.flatMap((w) => w.teamDefinitions.flatMap((d) => d.runs.map((run) => run.teamRunId)));
  if (!Array.isArray(listedRuns)) throw Object.assign(new Error('the run history listing did not answer'), { details: details.listed });
  details.listedOffersRoot = listedRuns.includes(kept.rootTeamRunId);
  if (details.listedOffersRoot) throw Object.assign(new Error('the run history listing offers the refused root (O-10a: only admitted roots)'), { details });
  browser = await chromium.launch({ headless: true, executablePath });
  evidence.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'en-US' });
  await attachToBrowserContext(context);
  const page = await context.newPage();
  try {
    await page.goto(`${stack.frontendUrl}/workspace`, { waitUntil: 'networkidle', timeout: 120000 });
    await sleep(3000);
    // Expand every workspace and team definition the run list offers: none of them is the refused root's row.
    for (const row of await page.locator('[data-test="workspace-row"]').all()) await row.click().catch(() => undefined);
    await sleep(1000);
    for (const row of await page.locator('[data-test^="workspace-team-definition-row-"]').all()) await row.click().catch(() => undefined);
    await sleep(1500);
    details.workspaceRowsShown = await page.locator('[data-test="workspace-row"]').count();
    details.rowOffered = (await page.locator(`[data-test="workspace-team-row-${kept.rootTeamRunId}"]`).count()) > 0;
    details.teamRowsShown = await page.locator('[data-test^="workspace-team-row-"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-test')));
    const body = await page.locator('body').innerText();
    await page.screenshot({ path: path.join(outputDir, 'BTR-01-run-list.png'), fullPage: true });
    details.schemaErrorShown = /missing required field|rootTeam\.members/.test(body);
    if (details.workspaceRowsShown < 1) throw Object.assign(new Error('the run list did not render its workspace'), { details });
    if (details.rowOffered) throw Object.assign(new Error('the run list offers the refused root (O-10a: only admitted roots)'), { details });
    if (details.schemaErrorShown) throw Object.assign(new Error('the page shows a schema error'), { details });
  } finally { await context.close(); }
  evidence.cases['BTR-01'].result = 'Pass';
} catch (error) {
  result = 'Fail';
  if (evidence.cases['BTR-01']) evidence.cases['BTR-01'].result = 'Fail';
  evidence.failures.push({ id: 'BTR-01', message: error.message, details: error.details });
} finally {
  try { await browser?.close(); evidence.cleanup.browser = browser ? 'closed' : 'not-started'; } catch (e) { result = 'Fail'; evidence.cleanup.browser = `failed: ${e.message}`; }
  try { evidence.cleanup.frontend = await stopGroup(stack.frontend); } catch (e) { result = 'Fail'; evidence.cleanup.frontend = `failed: ${e.message}`; }
  try { evidence.cleanup.backend = await stopGroup(stack.backend); } catch (e) { result = 'Fail'; evidence.cleanup.backend = `failed: ${e.message}`; }
  try { if (stack.dataRoot) await fsp.rm(stack.dataRoot, { recursive: true, force: true }); evidence.cleanup.dataRootRemoved = !stack.dataRoot || !fs.existsSync(stack.dataRoot); }
  catch (e) { result = 'Fail'; evidence.cleanup.dataRootRemoved = `failed: ${e.message}`; }
  evidence.result = result; evidence.finishedAt = new Date().toISOString();
  if (fs.existsSync(outputDir)) await save();
}
process.stdout.write(`Blocked team root reason probe: ${result}. Evidence: ${evidencePath}\n`);
process.exit(result === 'Pass' ? 0 : 1);
