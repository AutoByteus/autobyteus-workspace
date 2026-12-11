#!/usr/bin/env node
// autobyteus-781 implementation self-check: renders the phone's Applications components (the preview page beside this
// script, installed under pages/ only while this runs) in Nuxt dev at 390×844, with the node's REST answers faked here, and
// saves one screenshot per state. Not API/E2E evidence: no node, no real application page.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(process.argv[2]);
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('playwright-core');
const installedPagePath = path.join(webDir, 'pages/impl-781-phone-preview.vue');
const outputDir = path.join(scriptDir, 'shots');
const executablePath = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

const fields = [
  { key: 'disclosureName', label: 'Your name', kind: 'text', required: true },
  { key: 'maxLeads', label: 'Maximum leads', kind: 'number' },
  { key: 'apiKey', label: 'Tavily API key', kind: 'secret', required: true },
];
const configurationView = (appId, scenario) => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET', secretState: appId === 'vault' ? 'NOT_SET' : scenario === 'vault-unavailable' ? 'UNAVAILABLE' : 'SET' }
      : field.key === 'disclosureName' && appId === 'tide'
        ? { kind: 'VALUE', source: 'NONE', value: null, issue: null }
        : { kind: 'VALUE', source: 'SAVED', value: field.kind === 'number' ? 10 : 'Ryan', issue: null },
  })),
  readiness: appId === 'tide'
    ? { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] }
    : appId === 'vault'
      ? { status: 'INCOMPLETE', issues: [{ fieldKey: 'apiKey', code: 'REQUIRED_MISSING', message: 'Tavily API key is required.' }] }
      : { status: 'READY', issues: [] },
});
const agentRef = (localId) => ({ source: 'bundle', kind: 'AGENT', localId });
const slot = (slotKey, name) => ({
  slot: { slotKey, defaultExecutionResourceRef: agentRef(slotKey) },
  resourceName: name,
  packageBaseline: {
    slotKey, executionResourceRef: agentRef(slotKey), resourceDefinitionId: `bundle-${slotKey}`, resourceKind: 'AGENT',
    leaves: [{ memberAddress: null, displayName: name, agentDefinitionId: `bundle-${slotKey}`, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null } }],
    teamScopes: [],
  },
  savedOverride: null, savedOverrideState: 'ABSENT', effectiveConfiguration: null, issues: [], canResetToPackageDefaults: false, updatedAt: null,
});
const launchView = (appId, scenario) => ({
  applicationId: appId,
  slots: [slot('planner', 'Week Planner Agent'), slot('reviewer', 'Plan Reviewer')],
  readiness: scenario === 'notice'
    ? { status: 'HOST_REQUIREMENT_MISSING', issues: [{ severity: 'blocking', scope: 'HOST_CAPABILITY', code: 'RUNTIME_AUTHENTICATION_UNAVAILABLE', slotKey: 'planner', memberAddress: null, message: 'Codex App Server authentication is unavailable.', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } }] }
    : { status: 'RUNNABLE', issues: [] },
  defaultWorkspaceRootPath: `/Users/you/.autobyteus/applications/${appId}/workspace`,
});

const CASES = [
  { name: 'VIS-002-list', query: 'view=list' },
  { name: 'VIS-003-list-loading', query: 'view=list&scenario=loading' },
  { name: 'VIS-004-list-empty', query: 'view=list&scenario=empty' },
  { name: 'VIS-005-list-offline', query: 'view=list&scenario=offline' },
  { name: 'VIS-015-not-set-up-phone', query: 'view=host&screen=app&app=tide' },
  { name: 'VIS-016-not-set-up-computer', query: 'view=host&screen=app&app=vault' },
  { name: 'VIS-009-starting', query: 'view=host&screen=app&app=signal&scenario=starting' },
  { name: 'VIS-011-couldnt-start', query: 'view=host&screen=app&app=signal&scenario=start-failed' },
  { name: 'VIS-010-couldnt-open', query: 'view=host&screen=app&app=atlas' },
  { name: 'VIS-012-restarted', query: 'view=host&screen=app&app=atlas', then: 'restart' },
  { name: 'VIS-013-stopped', query: 'view=host&screen=app&app=atlas', then: 'stop' },
  { name: 'VIS-014-link-sheet', query: 'view=host&screen=app&app=atlas', then: 'link' },
  { name: 'VIS-017-configure', query: 'view=configure' },
  { name: 'VIS-018-configure-notice', query: 'view=configure&scenario=notice' },
  { name: 'VIS-019-configure-keys-unavailable', query: 'view=configure&scenario=vault-unavailable', scroll: true },
];

await fs.mkdir(outputDir, { recursive: true });
const results = [];
let nuxt = null;
let browser = null;
try {
  if (existsSync(installedPagePath)) throw new Error(`Refusing to overwrite ${installedPagePath}`);
  await fs.copyFile(path.join(scriptDir, 'impl-781-phone-preview.vue'), installedPagePath);
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const log = createWriteStream(path.join(scriptDir, 'nuxt.log'));
  nuxt = spawn('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: webDir, detached: true, env: { ...process.env, BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  nuxt.stdout.pipe(log);
  nuxt.stderr.pipe(log);
  const deadline = Date.now() + 300_000;
  while (Date.now() < deadline) {
    try { if ((await fetch(`${baseUrl}/impl-781-phone-preview`)).ok) break; } catch { /* not yet */ }
    await sleep(1_000);
  }
  browser = await chromium.launch({ headless: true, executablePath });
  for (const item of CASES) {
    const scenario = new URLSearchParams(item.query).get('scenario') ?? '';
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'en-US', colorScheme: 'light', isMobile: true, hasTouch: true });
    await context.route('**/rest/**', async (route) => {
      const url = new URL(route.request().url());
      const parts = url.pathname.split('/');
      const appId = parts[parts.indexOf('applications') + 1];
      const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
      if (url.pathname.endsWith('/health')) return json({ status: 'ok' });
      if (url.pathname.endsWith('/configuration')) return json(configurationView(appId, scenario));
      if (url.pathname.endsWith('/execution-resource-configurations')) return json(launchView(appId, scenario));
      if (url.pathname.endsWith('/backend/ensure-ready')) {
        if (scenario === 'starting') return undefined; // the start never answers: "Starting…" stays
        if (scenario === 'start-failed') return json({ detail: 'Codex App Server isn’t signed in on Office Mac.' }, 409);
        return json({ state: 'ready', ready: true });
      }
      if (url.pathname.endsWith('/page')) return json({ detail: 'The application page did not answer.' }, 503);
      return json({ detail: 'not in this preview' }, 404);
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
    const target = `${baseUrl}/impl-781-phone-preview?${item.query}`;
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 300_000 });
    try {
      await page.waitForFunction(() => Boolean(window.__phonePreview), null, { timeout: 60_000 });
    } catch {
      // A cold dev server re-optimizes dependencies and reloads once: open again.
      await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 300_000 });
      try {
        await page.waitForFunction(() => Boolean(window.__phonePreview), null, { timeout: 120_000 });
      } catch (cause) {
        console.error('no preview at', page.url(), errors.slice(0, 5), (await page.content()).slice(0, 800));
        throw cause;
      }
    }
    await sleep(2_500);
    if (item.then === 'link') await page.evaluate(() => window.__phonePreview.link('atlas'));
    else if (item.then) await page.evaluate((action) => window.__phonePreview[action](), item.then);
    await sleep(800);
    if (item.scroll) await page.evaluate(() => { const el = document.querySelector('[data-testid="mobile-application-configure-scroll"]'); if (el) el.scrollTop = el.scrollHeight; });
    await sleep(300);
    const file = path.join(outputDir, `${item.name}.png`);
    await page.screenshot({ path: file });
    const text = await page.evaluate(() => document.body.innerText.slice(0, 600));
    results.push({ case: item.name, query: item.query, errors, text });
    await context.close();
  }
} finally {
  await browser?.close().catch(() => undefined);
  if (nuxt?.pid) { try { process.kill(-nuxt.pid, 'SIGTERM'); } catch { /* gone */ } }
  await fs.rm(installedPagePath, { force: true });
  await fs.writeFile(path.join(scriptDir, 'phone-preview-results.json'), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results.map(({ case: name, errors }) => ({ name, errors: errors.length })), null, 0));
