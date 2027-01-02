#!/usr/bin/env node
// Isolated, synthetic-key browser/API regression for the Settings credential return path.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const arg = (name, fallback) => {
  const value = process.argv.find(item => item.startsWith(`--${name}=`));
  return value ? value.slice(name.length + 3) : fallback;
};
const outputDir = path.resolve(webDir, arg('output-dir', 'test-results/provider-api-key-save'));
const skipServerBuild = process.argv.includes('--skip-server-build');
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '120000'));
const evidence = {
  startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`,
  node: process.version, browserExecutable: executablePath || 'playwright-default',
  cases: {}, writes: [], browserErrors: [], cleanup: {}, error: null,
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { if (await fn()) return; } catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const socket = net.createServer();
  socket.once('error', reject);
  socket.listen(0, '127.0.0.1', () => {
    const port = socket.address().port;
    socket.close(() => resolve(port));
  });
});
const exited = child => child.exitCode !== null || child.signalCode !== null;
const start = (command, args, cwd, env, logPath) => {
  const log = createWriteStream(logPath);
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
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
  if (!exited(child)) {
    if (process.platform !== 'win32') process.kill(-child.pid, 'SIGTERM');
    else child.kill('SIGTERM');
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  }
  if (!exited(child)) {
    if (process.platform !== 'win32') process.kill(-child.pid, 'SIGKILL');
    else child.kill('SIGKILL');
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(5000)]);
  }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};
const statusQuery = `query GetProviderCredentialSettings($runtimeKind: String) { providerCredentialSettings(runtimeKind: $runtimeKind) { provider { id name providerType isCustom baseUrl catalogMode } apiKeyConfigured } }`;
const readStatus = async backendUrl => {
  const response = await fetch(`${backendUrl}/graphql`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: statusQuery, operationName: 'GetProviderCredentialSettings', variables: { runtimeKind: 'autobyteus' } }),
  });
  const body = await response.json();
  assert(response.ok && !body.errors?.length, `Credential status query failed: HTTP ${response.status}`);
  const rows = body.data?.providerCredentialSettings;
  assert(Array.isArray(rows), 'Credential status query did not return an array');
  assert(rows.every(row => Object.keys(row).sort().join(',') === 'apiKeyConfigured,provider'), 'Status row leaked fields beyond provider and configured flag');
  return rows.map(row => ({ id: row.provider.id, configured: row.apiKeyConfigured }));
};

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  if (!skipServerBuild) {
    await run('corepack', ['pnpm', '-C', serverDir, 'build'], root, process.env, path.join(outputDir, 'server-build.log'));
  }
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the worktree server with pnpm -C autobyteus-server-ts build first');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-provider-key-e2e-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  assert(backendPort !== frontendPort, 'Backend and frontend port collision');
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, // the node accepts its frontend's origin (autobyteus-416)
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    DISABLE_HTTP_REQUEST_LOGS: 'false',
  };
  // This probe saves keys: its backend always uses its own database vault, never a selected test vault.
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), [
    'APP_ENV=development',
    `AUTOBYTEUS_SERVER_HOST=${backendUrl}`, 'DISABLE_HTTP_REQUEST_LOGS=false',
  ].join('\n') + '\n');
  evidence.isolation = { tempRoot: ownedRoot, backendPort, frontendPort, liveCredentialTouched: false };
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
  });
  const initial = await readStatus(backendUrl);
  assert(initial.find(row => row.id === 'ANTHROPIC')?.configured === false, 'Fresh isolated Anthropic status is not false');
  assert(initial.find(row => row.id === 'OPENAI')?.configured === false, 'Fresh isolated OpenAI status is not false');
  const envFile = path.join(ownedRoot, 'web.env');
  await fs.writeFile(envFile, '');
  frontend = start('pnpm', ['exec', 'nuxt', 'dev', '--dotenv', envFile, '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend readiness', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/settings?section=vault`).then(response => response.ok).catch(() => false);
  });
  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1512, height: 859 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
  // C13 writes are REST; GraphQL remains the read surface for other consumers.
  const markers = ['synthetic-invalid', 'synthetic-first', 'synthetic-replacement', 'synthetic-personal', 'synthetic-default', 'synthetic-unsaved'];
  const vaultWrite = response => response.url().includes('/rest/vault/keyrings/provider.anthropic.api-key/')
    && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(response.request().method());
  const write = async (button, status) => {
    const [response] = await Promise.all([page.waitForResponse(vaultWrite), button.click()]);
    assert(response.status() === status, 'Unexpected vault write status ' + response.status());
    const body = await response.text();
    assert(!markers.some(value => body.includes(value)), 'Vault response exposed a value');
    evidence.writes.push({ method: response.request().method(), status, valueFree: true });
  };
  const id = name => page.getByTestId('vault-' + name);
  // The open rows for new keys, in the order shown, and what is typed in them: [name, key].
  const rows = id('form-add');
  const rowName = index => rows.nth(index).getByTestId('vault-label-input');
  const rowKey = index => rows.nth(index).getByTestId('vault-key-input');
  const rowSave = index => rows.nth(index).getByTestId('vault-save');
  const typed = async () => JSON.stringify(await Promise.all((await rows.all()).map(async row =>
    [await row.getByTestId('vault-label-input').inputValue(), await row.getByTestId('vault-key-input').inputValue()])));
  const work = id('organization-Work');
  const personal = id('organization-Personal');
  const endpoint = frontendUrl + '/settings?section=vault&provider=ANTHROPIC';
  await page.goto(endpoint, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await id('keys-ANTHROPIC').waitFor({ timeout: timeoutMs });
  await rows.first().waitFor();
  await id('add').waitFor();
  assert(await rows.count() === 1 && await id('add-cancel').count() === 0, 'A provider without a key does not show one row without Cancel');
  await page.screenshot({ path: path.join(outputDir, 'before-save.png') });
  await rowKey(0).fill(markers[4]);
  await id('add').click();
  assert(await rows.count() === 2, 'Add organization did not add a row');
  assert(await rowName(1).evaluate(element => element === document.activeElement), 'The added row did not take the focus');
  // AC-118: neither layer relies on the other to check required fields.
  const posts = [];
  const count = request => { if (request.method() === 'POST' && request.url().endsWith('/organizations')) posts.push(1); };
  page.on('request', count);
  for (const [label, value, message] of [[' ', markers[0], 'Enter a label.'], ['Work', ' ', 'Enter the API key.']]) {
    await rowName(1).fill(label);
    await rowKey(1).fill(value);
    await rowSave(1).click();
    assert(await rows.nth(1).getByTestId('vault-form-error').innerText() === message, 'Required field not named in its row');
    const invalid = await fetch(backendUrl + '/rest/vault/keyrings/provider.anthropic.api-key/organizations', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label, value }),
    });
    assert(invalid.status === 400 && (await invalid.json()).code === 'VAULT_INPUT_INVALID', 'Server accepted incomplete row');
  }
  page.off('request', count);
  assert(!posts.length, 'Incomplete row posted');
  evidence.cases['API-CASE-005'] = { result: 'Pass', missingFieldsRejectedInPageAndServer: true };
  await rowName(1).fill('Work');
  // Simulate a server-side duplicate (a concurrent save) at the REST boundary.
  await page.route('**/rest/vault/keyrings/provider.anthropic.api-key/organizations', route =>
    route.fulfill({ status: 409, json: { code: 'VAULT_LABEL_TAKEN' }, headers: {
      'access-control-allow-origin': frontendUrl, 'access-control-allow-credentials': 'true',
    } }), { times: 1 });
  await rowKey(1).fill(markers[0]);
  await write(rowSave(1), 409);
  await id('form-error').waitFor();
  assert(!(await readStatus(backendUrl)).find(row => row.id === 'ANTHROPIC').configured, 'Rejected save persisted');
  evidence.cases['API-CASE-001'] = { result: 'Pass', rejectedWrite: true };
  const browserErrorsAfterRejection = evidence.browserErrors.length;
  await rowKey(1).fill(markers[1]);
  await write(rowSave(1), 201);
  await work.getByTestId('vault-in-use').waitFor();
  await waitFor('the saved row to close', async () => await rows.count() === 1);
  assert(await typed() === JSON.stringify([['Default', markers[4]]]), 'Saving the second row first lost the Default row');
  await page.screenshot({ path: path.join(outputDir, 'second-row-saved.png') });
  await write(rowSave(0), 201);
  await id('organization-Default').waitFor();
  await waitFor('no open row', async () => await rows.count() === 0);
  const saved = work.getByTestId('vault-key-input');
  assert(await saved.inputValue() === '', 'Saved value was not cleared');
  await saved.fill(markers[2]);
  await write(work.getByTestId('vault-save'), 200);
  await work.getByTestId('vault-save').waitFor({ state: 'detached' });
  assert(await saved.inputValue() === '', 'New value was not cleared');
  await page.reload({ waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await work.getByTestId('vault-in-use').waitFor({ timeout: timeoutMs });
  assert(await saved.inputValue() === '', 'Refresh exposed a credential');
  const configured = await readStatus(backendUrl);
  assert(configured.find(row => row.id === 'ANTHROPIC')?.configured, 'Read-back not configured');
  assert(!configured.find(row => row.id === 'OPENAI')?.configured, 'Unrelated provider changed');
  await id('add').click();
  await rowName(0).fill('Personal');
  await rowKey(0).fill(markers[3]);
  await write(rowSave(0), 201);
  await write(personal.getByTestId('vault-use'), 200);
  await personal.getByTestId('vault-in-use').waitFor();
  const markup = await page.content();
  assert(!markers.some(value => markup.includes(value)), 'Page includes a saved key');
  await page.screenshot({ path: path.join(outputDir, 'after-save.png') });
  await waitFor('no open row', async () => await rows.count() === 0);
  await id('add').click();
  await rowName(0).fill('Unsaved');
  await rowKey(0).fill(markers[5]);
  await personal.getByTestId('vault-remove').click();
  await id('remove-confirm').waitFor();
  await write(id('remove-yes'), 200);
  await personal.getByTestId('vault-no-key').waitFor();
  await personal.getByTestId('vault-in-use').waitFor();
  assert(await typed() === JSON.stringify([['Unsaved', markers[5]]]), 'Remove key did not keep the open row');
  await personal.getByTestId('vault-remove').click();
  await write(id('remove-yes'), 200);
  await id('no-key-in-use').waitFor();
  await work.getByTestId('vault-use').waitFor();
  assert(await typed() === JSON.stringify([['Unsaved', markers[5]]]), 'Remove did not keep the open row');
  await id('add-cancel').click();
  await waitFor('the cancelled row to close', async () => await rows.count() === 0);
  // AC-121: a provider at both widths, not the phone bundle (which has no Key Vault).
  const layouts = [];
  const inspect = async count => {
    for (const language of ['en', 'zh-CN']) {
      const window = await browser.newContext({ locale: language, timezoneId: 'UTC' });
      try {
        await attachToBrowserContext(window);
        await window.addInitScript(value => localStorage.setItem('autobyteus.localization.preference-mode', value), language);
        for (const width of [1512, 390]) {
          const view = await window.newPage();
          view.on('pageerror', () => evidence.browserErrors.push('layout page error'));
          view.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push('layout console error'); });
          await view.setViewportSize({ width, height: 859 });
          await view.goto(endpoint, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
          await view.getByTestId('vault-organization-Work').waitFor();
          const organizations = view.locator('[data-testid^="vault-organization-"]');
          assert(await organizations.count() === count, 'Wrong organization count');
          const add = view.getByTestId('vault-add');
          await add.waitFor();
          assert((await add.innerText()).trim() === (language === 'en' ? 'Add organization' : '添加机构'), 'Wrong Add label');
          assert(await view.getByTestId('vault-head').isVisible() === (count === 2 && width > 390), 'Wrong column heads');
          const text = await view.getByTestId('settings-vault-panel').innerText();
          assert(!/budgets|spending|预算|支出/i.test(text), 'Budget UI on the Key Vault');
          assert(await view.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal page overflow');
          for (const field of await organizations.getByTestId('vault-key-input').all()) {
            assert(await field.inputValue() === '', 'Saved key rendered');
          }
          layouts.push({ width, language, organizations: count });
          await view.screenshot({ path: path.join(outputDir, `organizations-${count}-${language}-${width}.png`) });
          await view.close();
        }
      } finally { await window.close(); }
    }
  };
  await write(work.getByTestId('vault-use'), 200);
  await work.getByTestId('vault-in-use').waitFor();
  await inspect(2);
  await work.getByTestId('vault-remove').click();
  await write(id('remove-yes'), 200);
  await work.getByTestId('vault-no-key').waitFor();
  await work.getByTestId('vault-in-use').waitFor();
  await saved.fill(markers[1]);
  await write(work.getByTestId('vault-save'), 200);
  await work.getByTestId('vault-no-key').waitFor({ state: 'detached' });
  await work.getByTestId('vault-in-use').waitFor();
  const spare = id('organization-Default');
  for (const step of ['key', 'organization']) {
    await spare.getByTestId('vault-remove').click();
    assert((await id('remove-confirm').innerText()).includes(step), 'Confirmation does not say what is removed');
    await write(id('remove-yes'), 200);
    if (step === 'key') await spare.getByTestId('vault-no-key').waitFor();
  }
  await spare.waitFor({ state: 'detached' });
  await inspect(1);
  evidence.cases['API-CASE-004'] = { result: 'Pass', reEntered: true, layouts };
  assert(evidence.browserErrors.length === browserErrorsAfterRejection, 'Browser errors after the deliberate rejection');
  assert(evidence.browserErrors.slice(browserErrorsAfterRejection).every(item => !/Cannot assign to read only|Failed to save API key/i.test(item)),
    'Read-only mutation or false save error after successful browser save');
  evidence.cases['API-CASE-002'] = { result: 'Pass', initialAnthropic: false, firstAndRepeatSave: true,
    refreshConfigured: true, unrelatedOpenAIUnchanged: true, valueFreeResponse: true, noReadOnlyError: true,
    confirmedRemoveWithoutFallback: true };
  evidence.cases['API-CASE-003'] = { result: 'Pass', addKeyBeforeFirstKey: true, addedRowFocused: true,
    secondRowSavedFirst: true, typedDefaultRowKeptAndSaved: true, openRowKeptByRemove: true, cancelClosedRow: true };
  evidence.result = 'Pass';
  await context.close();
} catch (error) {
  evidence.error = redactCredentials(error?.stack || String(error));
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) {
    try { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.tempRoot = 'removed'; }
    catch (error) { evidence.cleanup.tempRootError = error.message; }
  }
  if (Object.keys(evidence.cleanup).some(key => key.endsWith('Error'))) evidence.result = 'Fail';
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
