#!/usr/bin/env node
// Application configuration in a real browser against a real node (autobyteus-37, AC-002, AC-003, AC-004, AC-006, AC-007).
//
// A probe-owned built node (own data root, own database vault) imports the configuration fixture application
// (`autobyteus-server-ts/tests/fixtures/application-configuration/`, built into a package by `build-package.mjs`) with two
// required fields: a text and a secret. A probe-owned Nuxt dev server serves the web app and headless Chromium drives the
// user's journey with a unique dummy secret:
//   1. the setup page lists the fields in declared order with defaults; Enter is disabled with the reason;
//   2. a number outside its range shows the field message and cannot be saved;
//   3. unsaved edits block Enter; saving a valid text alone leaves the required secret blocking; setting the secret and
//      saving opens the gate; the secret input is a password field and the saved state is `Set`;
//   4. Enter opens the application (beside the navigation, autobyteus-732); the Configure panel (bar ⋯ menu) shows the
//      secret saved and replaces it; a required secret offers no Remove;
//   5. the node's backend resolves the secret the page saved (a fake HTTP service receives the exact value), the page
//      and every network response, the DOM, web storage and the console never hold the value, and no file of the node's
//      data folder holds it (the value appears in the PUT request bodies only, which is where the user sends it).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree). Values are dummy only.
// The fixture's model is an Antigravity one: the node uses the repository's scripted CLI, which offers it without an
// account, unless `ANTIGRAVITY_CLI_COMMAND` names another program.
// Run: `pnpm -C autobyteus-web test:e2e:application-configuration -- --output-dir=<new folder>` (a fresh output folder).
import { createWriteStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-configuration', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));

const SECRET = `dummy-ui-${randomBytes(8).toString('hex')}-unique`;
const SECRET_2 = `dummy-ui-${randomBytes(8).toString('hex')}-rotated`;
const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  browserExecutable: executablePath || 'playwright-default', cases: {}, browserErrors: [], cleanup: {}, error: null,
  search: {},
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(200);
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
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const run = (command, args, cwd, env, logPath) => new Promise((resolve, reject) => {
  const child = start(command, args, cwd, env, logPath);
  child.once('error', reject);
  child.once('close', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}/${signal}; see ${logPath}`)));
});
const stop = async child => {
  if (!child) return 'not-started';
  const signal = name => { try { process.kill(-child.pid, name); } catch { child.kill(name); } };
  if (!exited(child)) { signal('SIGTERM'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]); }
  if (!exited(child)) { signal('SIGKILL'); await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const walk = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(directory, entry.name);
  return entry.isDirectory() ? walk(full) : entry.isFile() ? [full] : [];
});
const holds = (buffer, value) => buffer.includes(Buffer.from(value)) || buffer.includes(Buffer.from(JSON.stringify(value).slice(1, -1)));
const count = (text, value) => String(text).split(value).length - 1;

let ownedRoot, backend, frontend, browser, fakeService;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-app-config-probe-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const databasePath = path.join(dataRoot, 'db', 'development.db');
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), DISABLE_HTTP_REQUEST_LOGS: 'false',
    ANTIGRAVITY_CLI_COMMAND: process.env.ANTIGRAVITY_CLI_COMMAND || path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'),
  };
  // This probe saves a secret: its node always uses its own database vault, never a selected test vault.
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort };

  // The application: the fixture with a required text and a required secret in front of its own fields.
  const fixtureManifest = JSON.parse(readFileSync(path.join(serverDir, 'tests/fixtures/application-configuration/application.json'), 'utf8'));
  const fields = [
    { key: 'operator', label: 'Operator name', kind: 'text', required: true, maxLength: 20 },
    ...fixtureManifest.configurationFields.filter(field => field.key !== 'apiKey'),
    { key: 'apiKey', label: 'API key', kind: 'secret', required: true },
  ];
  const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package'), fields });

  fakeService = http.createServer((request, response) => {
    (fakeService.received ??= []).push(String(request.headers.authorization ?? ''));
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ results: [] }));
  });
  await new Promise(resolve => fakeService.listen(0, '127.0.0.1', resolve));
  const fakeUrl = `http://127.0.0.1:${fakeService.address().port}/search`;

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  await graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
    { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  const applicationId = (await graphql('{ listApplications { id localApplicationId } }')).listApplications
    .find(app => app.localApplicationId === 'configuration-probe').id;
  const restGet = async route => (await fetch(`${backendUrl}/rest${route}`, { headers: ownerHeaders() })).json();
  const configurationView = () => restGet(`/applications/${encodeURIComponent(applicationId)}/configuration`);
  /** A backend query as the application page sends it: under its page path, from Studio's page descriptor. */
  const backendQuery = async (name, input) => {
    const { pagePath } = await restGet(`/applications/${encodeURIComponent(applicationId)}/page`);
    return fetch(`${backendUrl}/rest${pagePath}/backend/queries/${name}`, {
      method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ input }),
    });
  };

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend readiness', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  // Only the web app's own window: the application page runs in a sandboxed frame, where web storage throws.
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  const consoleLines = [];
  page.on('console', message => { consoleLines.push(message.text()); if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  // Every response the page receives, and every request it sends (the PUT bodies carry the value by design).
  const responses = [];
  const requests = [];
  page.on('request', request => requests.push({ method: request.method(), url: request.url(), body: request.postData() ?? '' }));
  page.on('response', async response => {
    const url = response.url();
    if (!url.startsWith(backendUrl) && !url.startsWith(frontendUrl)) return;
    let body = '';
    try { body = await response.text(); } catch { /* streaming or redirect without a body */ }
    responses.push({ url, status: response.status(), body });
  });
  // The page scrolls inside its own container, so the settings section is captured as an element (and the page as a whole).
  const shot = async name => {
    const section = page.locator('[data-testid="application-configuration-section"]');
    if (await section.count()) {
      await section.first().scrollIntoViewIfNeeded();
      await section.first().screenshot({ path: path.join(outputDir, name.replace('.png', '-section.png')) });
    }
    await page.screenshot({ path: path.join(outputDir, name) });
  };
  const test = id => `[data-testid="${id}"]`;
  // The application page's Enter, with its plain reason under it when the app cannot be entered yet (autobyteus-732 REQ-009).
  const enter = () => page.locator(test('application-page-enter'));
  // Inside the entered app the settings are in the Configure panel; before that, on the application page.
  let scope = page;
  const save = { click: () => scope.locator(test('application-configuration-save')).click(), isDisabled: () => scope.locator(test('application-configuration-save')).isDisabled() };
  // The secret is one password field (autobyteus-732, founder round 3): its placeholder says "Not set" or "Saved. Type to
  // change it."; typing a value and Save sets or replaces it; a required secret has no Remove.
  const secretInput = () => scope.locator(test('application-configuration-secret-input-apiKey'));
  const secretState = async () => {
    const placeholder = (await secretInput().getAttribute('placeholder')) ?? '';
    return placeholder === 'Not set' ? 'Not set' : /^Saved\b/.test(placeholder) ? 'Set' : placeholder;
  };

  await page.goto(`${frontendUrl}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.waitForSelector(test('application-configuration-section'), { timeout: timeoutMs });

  // 1. declared order, defaults, Enter blocked with the reason
  const labels = await page.$$eval('[data-testid^="application-configuration-field-"] > div > label:first-child', nodes => nodes.map(node => node.textContent.trim()));
  assert(JSON.stringify(labels) === JSON.stringify(['Operator name', 'Greeting', 'Draft tone', 'Platforms', 'Maximum leads', 'Verbose', 'API key']), `field order: ${JSON.stringify(labels)}`);
  assert(await page.inputValue('#application-configuration-greeting') === 'hello', 'text default');
  assert(await page.inputValue('#application-configuration-maxLeads') === '10', 'number default');
  assert(await page.inputValue('#application-configuration-draftTone') === 'friendly', 'choice default');
  assert(await enter().isDisabled(), 'Enter must be disabled on first visit');
  const firstReason = (await page.locator(test('application-page-entry-reason')).innerText()).replace(/\s+/g, ' ');
  assert(/required|set/i.test(firstReason), `reason shown: ${firstReason}`);
  assert((await secretState()).trim() === 'Not set', 'secret starts Not set');
  await shot('API-30-01-first-visit.png');
  evidence.cases['API-30a'] = { result: 'Pass', labels, enterDisabled: true, reason: firstReason };

  // 2. a number out of range: field message, Save disabled
  await page.fill('#application-configuration-maxLeads', '500');
  await page.locator(test('application-configuration-issue-maxLeads')).waitFor({ state: 'visible', timeout: timeoutMs });
  const rangeMessage = (await page.locator(test('application-configuration-issue-maxLeads')).textContent()).trim();
  assert(/at most 50/i.test(rangeMessage), `range message: ${rangeMessage}`);
  assert(await save.isDisabled(), 'Save must be disabled for an invalid value');
  await shot('API-30-02-invalid-number.png');
  await page.fill('#application-configuration-maxLeads', '20');
  evidence.cases['API-30b'] = { result: 'Pass', rangeMessage, saveDisabled: true };

  // 3. unsaved edits block; text alone leaves the required secret blocking; the secret opens the gate
  await page.fill('#application-configuration-operator', 'Ada Lovelace');
  await page.selectOption('#application-configuration-draftTone', 'direct');
  await page.getByLabel('Hacker News').check();
  await page.locator('#application-configuration-verbose').check();
  assert(await enter().isDisabled(), 'unsaved edits must block Enter');
  const unsavedReason = (await page.locator(test('application-page-entry-reason')).innerText()).replace(/\s+/g, ' ');
  await save.click();
  await waitFor('text saved', async () => (await configurationView()).fields.find(entry => entry.field.key === 'operator').state.source === 'SAVED');
  const savedStates = Object.fromEntries((await configurationView()).fields.map(entry => [entry.field.key, entry.state.value]));
  assert(savedStates.draftTone === 'direct' && savedStates.verbose === true && JSON.stringify(savedStates.platforms) === JSON.stringify(['reddit', 'hackernews']) && savedStates.maxLeads === 20,
    `the node saved every kind the page edited: ${JSON.stringify(savedStates)}`);
  evidence.cases['API-30c-kinds'] = { result: 'Pass', savedStates };
  assert(await enter().isDisabled(), 'a required secret that is not set must still block Enter');
  const secretReason = (await page.locator(test('application-page-entry-reason')).innerText()).replace(/\s+/g, ' ');
  assert(await page.locator('input[type="password"]').count() === 1, 'the secret is one password input');
  await secretInput().fill(SECRET);
  assert(await secretInput().inputValue() === SECRET, 'the typed secret is in the password field');
  await shot('API-30-03-secret-entry-masked.png');
  await save.click();
  await waitFor('secret Set', async () => (await secretState()).trim() === 'Set');
  await waitFor('Enter enabled', async () => enter().isEnabled());
  assert(await secretInput().inputValue() === '', 'the password field is empty after save');
  assert(!(await page.content()).includes(SECRET), 'the DOM holds the secret after save');
  await shot('API-30-04-saved-set.png');
  evidence.cases['API-30c'] = { result: 'Pass', unsavedReason, secretReason, secretState: 'Set', enterEnabled: true, passwordFieldType: 'password' };

  // the node's backend uses what the page saved: the fake service receives the exact value
  const used = await (await backendQuery('useWithFakeService', { url: fakeUrl })).json();
  assert(used.result?.status === 200 && fakeService.received.at(-1) === `Bearer ${SECRET}`, 'the backend resolved the value the page saved');
  evidence.cases['API-30d'] = { result: 'Pass', fakeServiceReceivedExactValue: true };

  // reload: the page shows Set and never the value
  await page.reload({ waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await page.waitForSelector(test('application-configuration-secret-input-apiKey'), { timeout: timeoutMs });
  assert((await secretState()).trim() === 'Set', 'Set after reload');
  assert(await page.inputValue('#application-configuration-operator') === 'Ada Lovelace', 'saved text after reload');
  assert(await page.inputValue('#application-configuration-maxLeads') === '20', 'saved number after reload');

  // 4. enter, then the Configure panel: replace, then remove
  await waitFor('Enter enabled after reload', async () => enter().isEnabled());
  await enter().click();
  // The entered app beside the navigation; Configure is in the ⋯ menu of its running row (autobyteus-749 REQ-002; it was
  // 732's bar menu).
  await page.waitForSelector(test('application-controls-menu-button-row'), { timeout: timeoutMs });
  await page.locator(test('application-controls-menu-button-row')).click();
  await page.getByRole('menuitem', { name: 'Configure' }).click();
  await page.waitForSelector(`${test('application-configure-panel')} ${test('application-configuration-section')}`, { timeout: timeoutMs });
  await shot('API-30-05-configure-panel.png');
  scope = page.locator(test('application-configure-panel'));
  assert(await secretState() === 'Set', 'the Configure panel shows the secret saved');
  await secretInput().fill(SECRET_2);
  await save.click();
  await waitFor('secret Set after replace', async () => (await secretState()) === 'Set' && (await secretInput().inputValue()) === '');
  await page.locator('iframe').first().waitFor({ state: 'attached', timeout: timeoutMs }).catch(() => undefined);
  await backendQuery('useWithFakeService', { url: fakeUrl });
  assert(fakeService.received.at(-1) === `Bearer ${SECRET_2}`, 'the next backend call uses the replaced value');
  // A required secret has no Remove (autobyteus-732, founder round 3): the Configure panel offers none.
  assert(await scope.locator(test('application-configuration-secret-remove-apiKey')).count() === 0, 'no Remove for a required secret');
  await shot('API-30-06-replaced.png');
  evidence.cases['API-30e'] = { result: 'Pass', replacedValueUsedByBackend: true, requiredSecretHasNoRemove: true };

  // 5. byte search of everything the page saw
  await sleep(500);
  const pageText = await page.content();
  const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
  const bodiesHolding = responses.filter(item => count(item.body, SECRET) + count(item.body, SECRET_2) > 0);
  const requestsHolding = requests.filter(item => count(item.body, SECRET) + count(item.body, SECRET_2) > 0);
  evidence.search = {
    responsesSeen: responses.length, responsesHoldingSecret: bodiesHolding.map(item => item.url),
    requestsSeen: requests.length, requestsHoldingSecret: requestsHolding.map(item => `${item.method} ${item.url.replace(backendUrl, '')}`),
    domHoldsSecret: count(pageText, SECRET) + count(pageText, SECRET_2), storageHoldsSecret: count(storage, SECRET) + count(storage, SECRET_2),
    consoleHoldsSecret: consoleLines.filter(line => line.includes(SECRET) || line.includes(SECRET_2)).length,
  };
  assert(bodiesHolding.length === 0, `responses hold the secret: ${bodiesHolding.map(item => item.url)}`);
  assert(evidence.search.domHoldsSecret === 0 && evidence.search.storageHoldsSecret === 0 && evidence.search.consoleHoldsSecret === 0, 'DOM, storage or console hold the secret');
  assert(requestsHolding.length === 2 && requestsHolding.every(item => item.method === 'PUT' && item.url.endsWith('/configuration')),
    `only the two PUT requests carry the value: ${JSON.stringify(evidence.search.requestsHoldingSecret)}`);
  await fs.writeFile(path.join(outputDir, 'API-30-final-dom.html'), pageText);
  evidence.consoleLineCount = consoleLines.length;

  // the node's data folder, the package and the logs
  const filesHolding = [dataRoot, path.dirname(databasePath), packageRoot]
    .flatMap(folder => existsSync(folder) ? walk(folder) : [])
    .filter(file => { try { return statSync(file).size < 200 * 1024 * 1024 && [SECRET, SECRET_2].some(value => holds(readFileSync(file), value)); } catch { return false; } });
  evidence.search.dataFilesSearched = [dataRoot, path.dirname(databasePath), packageRoot].flatMap(folder => walk(folder)).length;
  evidence.search.dataFilesHoldingSecret = filesHolding.map(file => path.relative(ownedRoot, file));
  assert(filesHolding.length === 0, `files hold the secret: ${evidence.search.dataFilesHoldingSecret}`);
  evidence.cases['API-30f'] = { result: 'Pass', ...evidence.search };
  assert(evidence.browserErrors.every(item => !/Failed to load resource.*(40[0-9]|50[0-9])/.test(item) || /favicon/.test(item)), `browser errors: ${evidence.browserErrors.join(' | ')}`);
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (fakeService) await new Promise(resolve => fakeService.close(resolve));
  if (ownedRoot) {
    // The node's own logs are part of the search: read them before the data folder is removed.
    try {
      const logFiles = existsSync(ownedRoot) ? walk(ownedRoot).filter(file => /\.log$/.test(file)) : [];
      evidence.search.logFilesSearched = logFiles.length;
      evidence.search.logFilesHoldingSecret = logFiles.filter(file => [SECRET, SECRET_2].some(value => holds(readFileSync(file), value))).length;
      const outputLogs = walk(outputDir).filter(file => /\.log$/.test(file));
      evidence.search.probeLogFilesHoldingSecret = outputLogs.filter(file => [SECRET, SECRET_2].some(value => holds(readFileSync(file), value))).length;
      if (evidence.search.logFilesHoldingSecret || evidence.search.probeLogFilesHoldingSecret) evidence.result = 'Fail';
    } catch (error) { evidence.cleanup.logSearchError = error.message; }
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
