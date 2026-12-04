#!/usr/bin/env node
// IMP-11 (implementation self-check, autobyteus-39 Round A): an application page in Studio, in real headless Chromium,
// against a real built node. Not product code; the API/E2E proof with the maintained apps and Electron is separate.
//
// A probe-owned node (`autobyteus-server-ts/dist/app.js`, own data root) imports the configuration fixture package with a
// probe page in `ui/` that starts with the real frontend SDK (bundled by esbuild, as the devkit bundles apps). A probe-owned
// Nuxt dev server serves Studio; the browser context attaches the owner credential to every node request, as the desktop
// does. The probe opens the app, enters it, and checks:
//   a. the iframe is sandboxed and loads from `/rest/application-pages/<id>/<token>/assets/...`; the page's origin is "null";
//   b. the handshake completes (the SDK's onBootstrapped runs) and the page's backend query answers through the transport;
//      notifications open;
//   c. from the page, node GraphQL, a Studio REST route, a Studio WebSocket and another page path are refused;
//      localStorage throws; parent DOM is out of reach;
//   d. Studio's console lines never contain the page token.
// Run: node tickets/in-progress/application-configuration-follow-ups/probes/IMP-11-isolated-page-probe.mjs --output-dir=<dir>
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { buildConfigurationProbePackage } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(os.tmpdir(), `imp-11-${Date.now()}`)));
const timeoutMs = 180000;
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: {}, browserErrors: [], error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
const run = (command, args, cwd, env, logPath) => new Promise((resolve, reject) => {
  const child = start(command, args, cwd, env, logPath);
  child.once('close', code => (code === 0 ? resolve() : reject(new Error(`${command} exited ${code}; see ${logPath}`))));
});
const stop = async child => {
  if (!child || exited(child)) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
};

// The probe page: the real frontend SDK; on bootstrap it calls its backend, opens notifications, then tries to leave its box.
const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
const outcome = async (label, fn) => { try { return { label, ok: true, value: await fn() }; } catch (error) { return { label, ok: false, error: String(error && error.message || error) }; } };
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: async ({ applicationClient, runtimeBootstrap, rootElement }) => {
    const transport = runtimeBootstrap.transport;
    const node = new URL(transport.backendBaseUrl).origin;
    const wsNode = node.replace("http", "ws");
    const otherPage = transport.backendBaseUrl.replace(/application-pages\\/[^/]+\\//, "application-pages/other-app/");
    const socketOutcome = (url) => new Promise((resolve) => {
      const socket = new WebSocket(url);
      socket.onopen = () => { resolve("opened"); socket.close(); };
      socket.onerror = () => resolve("refused");
    });
    const results = {
      origin: self.origin,
      query: await outcome("query", () => applicationClient.backend.query("readConfiguration")),
      notifications: await socketOutcome(transport.backendNotificationsUrl),
      graphql: await outcome("graphql", async () => (await fetch(node + "/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "{ __typename }" }) })).status),
      studioRest: await outcome("studioRest", async () => (await fetch(node + "/rest/applications/" + encodeURIComponent(runtimeBootstrap.application.applicationId) + "/configuration")).status),
      ownerAction: await outcome("ownerAction", async () => (await fetch(node + "/rest/node-access")).status),
      otherPage: await outcome("otherPage", async () => (await fetch(otherPage + "/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status),
      studioSocket: await socketOutcome(wsNode + "/ws/projects"),
      localStorage: await outcome("localStorage", () => window.localStorage.getItem("x")),
      parentDom: await outcome("parentDom", () => window.parent.document.title),
    };
    rootElement.textContent = "Probe page bootstrapped";
    document.body.dataset.probe = JSON.stringify(results);
  },
});
`;

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'imp-11-isolated-page-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const databasePath = path.join(dataRoot, 'db', 'probe.db');
  await fs.mkdir(path.dirname(databasePath), { recursive: true });
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const databaseUrl = pathToFileURL(databasePath).href;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', DB_TYPE: 'sqlite', DATABASE_URL: databaseUrl, AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_LOG_DIR: path.join(dataRoot, 'logs'), AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_MEMORY_DIR: path.join(dataRoot, 'memory'), AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', 'DB_TYPE=sqlite', `DATABASE_URL=${databaseUrl}`, `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const { packageRoot, applicationRoot } = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package') });
  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: path.join(applicationRoot, 'ui', 'app.js'),
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  await fs.writeFile(path.join(applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');

  await run('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'], root, backendEnv, path.join(outputDir, 'migrate.log'));
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false));
  const graphql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json()).data;
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(app => app.localApplicationId === 'configuration-probe').id;
  const descriptor = await (await fetch(`${backendUrl}/rest/applications/${encodeURIComponent(applicationId)}/page`, { headers: ownerHeaders() })).json();
  const pageToken = descriptor.pagePath.split('/').at(-1);
  evidence.cases.descriptor = { pagePathShape: descriptor.pagePath.replace(pageToken, '<token>'), tokenLength: pageToken.length };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => fetch(`${frontendUrl}/applications`).then(r => r.ok).catch(() => false));

  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  const consoleLines = [];
  page.on('console', message => { consoleLines.push(message.text()); if (message.type() === 'error') evidence.browserErrors.push(message.text()); });
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const enter = page.getByRole('button', { name: 'Enter application' });
  await waitFor('Enter enabled', async () => enter.isEnabled());
  await page.screenshot({ path: path.join(outputDir, 'IMP-11-01-setup.png') });
  await enter.click();

  const iframe = page.locator('iframe').first();
  await iframe.waitFor({ state: 'attached', timeout: timeoutMs });
  const sandbox = await iframe.getAttribute('sandbox');
  const allow = await iframe.getAttribute('allow');
  const src = await iframe.getAttribute('src');
  const frame = await waitFor('page frame', async () => page.frames().find(f => f.url().includes('/application-pages/')));
  const probe = JSON.parse(await waitFor('page probe result', async () => frame.evaluate(() => document.body.dataset.probe)));
  await waitFor('canvas revealed', async () => (await page.locator('[data-testid="application-surface-canvas"]').getAttribute('class')).includes('opacity-100'));
  await page.screenshot({ path: path.join(outputDir, 'IMP-11-02-entered.png') });

  evidence.cases.a = { sandbox, allow, srcIsPagePath: src.startsWith(`${backendUrl}/rest/application-pages/`), origin: probe.origin };
  assert(sandbox === 'allow-scripts allow-forms allow-modals' && allow === 'clipboard-write', 'iframe sandbox and allow');
  assert(evidence.cases.a.srcIsPagePath && probe.origin === 'null', 'page path src and opaque origin');
  evidence.cases.b = { query: probe.query, notifications: probe.notifications };
  assert(probe.query.ok && probe.query.value?.secrets?.apiKey === 'NOT_SET', `backend query: ${JSON.stringify(probe.query)}`);
  assert(probe.notifications === 'opened', 'notifications WebSocket opened');
  evidence.cases.c = Object.fromEntries(['graphql', 'studioRest', 'ownerAction', 'otherPage', 'studioSocket', 'localStorage', 'parentDom'].map(k => [k, probe[k]]));
  for (const key of ['graphql', 'studioRest', 'ownerAction']) assert(!probe[key].ok, `${key} must be refused: ${JSON.stringify(probe[key])}`);
  assert(!probe.otherPage.ok || probe.otherPage.value === 404, `another page path must be refused: ${JSON.stringify(probe.otherPage)}`);
  assert(probe.studioSocket === 'refused', 'Studio WebSocket must be refused');
  assert(!probe.localStorage.ok && !probe.parentDom.ok, 'no storage, no parent DOM');
  // The node itself refuses the same requests sent with Origin null and the owner credential (not only the browser).
  const direct = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ origin: 'null', 'content-type': 'application/json' }), body: '{"query":"{ __typename }"}' });
  evidence.cases.c.directGraphqlStatus = direct.status;
  assert(direct.status === 403, 'node refuses Origin null on /graphql');
  evidence.cases.d = { consoleLines: consoleLines.length, consoleLinesWithToken: consoleLines.filter(line => line.includes(pageToken)).length };
  assert(evidence.cases.d.consoleLinesWithToken === 0, 'console holds the page token');
  const backendLog = await fs.readFile(path.join(outputDir, 'backend.log'), 'utf8');
  evidence.cases.d.backendLogLinesWithToken = backendLog.split('\n').filter(line => line.includes(pageToken)).length;
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(() => undefined);
  await stop(frontend);
  await stop(backend);
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  process.stdout.write(`${redactCredentials(JSON.stringify({ result: evidence.result, cases: evidence.cases, error: evidence.error }, null, 2))}\n`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}
