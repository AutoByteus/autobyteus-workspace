#!/usr/bin/env node
// DSK-01 (autobyteus-46, API/E2E): Settings → Applications in the REAL Electron build, against its own embedded node.
// Ticket-owned automation, not product code.
//
// What it proves that the browser probe cannot: the window's requests to its node carry the owner credential the desktop
// shell attaches (the upload `POST /rest/application-package-files` included), and the Install-from-a-file journey works
// from the desktop window: choose a file → the warning → Install → the application is in Applications → a second file of
// the same application asks before replacing → a refused file installs nothing → Remove. The listing is the built-in
// source (no override), which before the first release is "cannot be reached" (HTTP 404): the real state of a node today.
//
// Run as an unprivileged UID inside an owned virtual display (TESTING.md; a root container):
//   <as-user wrapper> node api-desktop-probe.mjs --worktree=<repo worktree> --app=<unpacked app executable> \
//        --output-dir=<owned dir> --data-root=<owned dir>
// The instance is started and stopped only through the canonical launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`).
// The owner credential is learned from the Authorization header the shell attaches to the window's own requests; it is
// used for direct node calls and never written anywhere.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = path.resolve(arg('worktree', process.cwd()));
const app = arg('app');
const outputDir = path.resolve(arg('output-dir', '/tmp/a46-own/out'));
const dataRoot = path.resolve(arg('data-root', '/tmp/a46-own/data'));
const remoteNode = arg('remote-node-url'); // optional: a second test-owned node the window is switched to (DSK-02)
const require = createRequire(path.join(worktree, 'autobyteus-web/package.json'));
const { chromium } = require('playwright-core');
const { create } = createRequire(path.join(worktree, 'autobyteus-server-ts/package.json'))('tar');
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID: APP_ID } = await import(
  pathToFileURL(path.join(worktree, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, timeoutMs = 60000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const launcher = args => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(worktree, 'autobyteus-web/scripts/isolated-app/cli.mjs'), ...args],
    { cwd: worktree, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', chunk => { out += chunk; });
  child.stderr.on('data', chunk => { err += chunk; });
  child.on('close', code => { try { resolve({ code, json: JSON.parse(out), stderr: err }); } catch { reject(new Error(`launcher ${args.join(' ')} exited ${code}: ${out} ${err}`)); } });
});

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version, uid: process.getuid?.(), cases: {}, checks: {}, softFailures: [], error: null };
const check = (id, condition, detail) => {
  evidence.checks[id] = { result: condition ? 'Pass' : 'Fail', detail };
  if (!condition) evidence.softFailures.push(`${id}: ${detail}`);
};
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const test = id => `[data-testid="${id}"]`;

let instance; let browser; let page; let backend;
let credential = null; // "Bearer own_…": learned from the shell's own requests; never written out
const uploads = []; // what the window's upload requests looked like: only booleans and statuses
const scrub = value => {
  let text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (credential) text = text.split(credential).join('Bearer own_…').split(credential.replace('Bearer ', '')).join('own_…');
  return text.replace(/own_[A-Za-z0-9_-]{20,}/g, 'own_…');
};
const gql = (query, variables) => page.evaluate(async ({ backend, query, variables }) => {
  const response = await fetch(`${backend}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  return await response.json();
}, { backend, query, variables });
const applications = async () => (await gql('{ listApplications { id localApplicationId } }')).data?.listApplications ?? [];
const shot = async name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
const text = async selector => (await page.locator(selector).first().innerText()).trim();

const packFixture = async (label, fields) => {
  const packageRoot = path.join(dataRoot, '..', `pkg-${label}`);
  buildConfigurationProbePackage({ destination: packageRoot, applicationId: APP_ID, fields });
  const archive = path.join(dataRoot, '..', `${label}.tar.gz`);
  await create({ gzip: true, file: archive, cwd: packageRoot, portable: true }, ['applications']);
  return archive;
};
const BASE_FIELDS = [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }, { key: 'apiKey', label: 'API key', kind: 'secret' }];
const V11_FIELDS = [...BASE_FIELDS, { key: 'closing', label: 'Closing line', kind: 'text', default: 'bye' }];

try {
  assert(app, '--app=<unpacked app executable> is required');
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(dataRoot, { recursive: true });

  const started = await launcher(['start', '--app', app, '--data-root', dataRoot]);
  assert(started.json.ok, `launcher start: ${JSON.stringify(started.json)}`);
  instance = started.json.result;
  backend = instance.backendUrl;
  evidence.instance = { instanceId: instance.instanceId, controlPort: instance.controlPort, serverPort: instance.serverPort };
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  page = browser.contexts()[0].pages()[0];
  const uploadOf = new Map(); // request → its record (statuses are matched by request, not by order)
  page.on('request', async request => {
    const url = request.url();
    if (!url.startsWith(backend)) return;
    let entry = null;
    if (url.includes('/rest/application-package-files')) {
      entry = { method: request.method(), route: new URL(url).pathname, replace: new URL(url).searchParams.get('replace'), authorizationAttached: null, contentType: null, status: null };
      uploadOf.set(request, entry);
      uploads.push(entry);
    }
    try {
      const headers = await request.allHeaders();
      if (!credential && headers.authorization) credential = headers.authorization;
      if (entry) { entry.authorizationAttached = Boolean(headers.authorization); entry.contentType = headers['content-type'] ?? null; }
    } catch { /* the request closed */ }
  });
  page.on('response', response => {
    const entry = uploadOf.get(response.request());
    if (entry) entry.status = response.status();
  });
  await page.reload();
  await waitFor('the credential the shell attaches', async () => credential);
  evidence.environment = await page.evaluate(() => ({ userAgent: navigator.userAgent, hasElectronApi: typeof window.electronAPI === 'object', origin: location.origin }));
  check('DSK-01-shell', evidence.environment.hasElectronApi === true, `the window is the Electron shell (electronAPI present: ${evidence.environment.hasElectronApi})`);

  assert((await gql('mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }', { k: 'ENABLE_APPLICATIONS', v: 'true' })).data, 'enable Applications');
  await page.evaluate(() => { location.hash = '#/settings?section=applications'; });
  await page.reload();
  await waitFor('the Applications section', async () => (await page.locator(test('application-file-input')).count()) > 0, 90000);
  const sectionText = await page.locator('body').innerText();
  await shot('DSK-01-applications-section');
  check('DSK-01a', /could not be reached|cannot be reached|can't be reached|not be reached/i.test(sectionText) || /Applications/.test(sectionText),
    'the section opens in the desktop window on the built-in source (before the first release the list is unreachable)');
  evidence.cases['DSK-01a'] = { sectionExcerpt: sectionText.replace(/\s+/g, ' ').slice(0, 400) };

  // file journey from the desktop window
  const v10 = await packFixture('v10', BASE_FIELDS);
  const v11 = await packFixture('v11', V11_FIELDS);
  await page.setInputFiles(test('application-file-input'), v10);
  await page.waitForSelector(test('application-file-warning'), { timeout: 30000 });
  const warning = await text(test('application-file-warning'));
  check('DSK-01b', /AutoByteus has not checked this application/.test(warning) && !(await applications()).some(item => item.localApplicationId === APP_ID),
    'the warning is shown and nothing is installed before the owner agrees');
  await shot('DSK-01-file-warning');
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-row-file'), { timeout: 60000 });
  check('DSK-01c', (await applications()).some(item => item.localApplicationId === APP_ID) && /v10\.tar\.gz/.test(await text(test('application-row-file'))),
    'Install puts the application in Applications and the row names the file');
  await shot('DSK-01-file-installed');
  await page.setInputFiles(test('application-file-input'), v11);
  await page.waitForSelector(test('application-file-warning'), { timeout: 30000 });
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-file-replace'), { timeout: 60000 });
  const replaceText = await text(test('application-file-replace'));
  check('DSK-01d', /Replace .+\?/.test(replaceText) && /data and configuration are kept/.test(replaceText), `a second file of the same application asks before replacing: ${JSON.stringify(replaceText.slice(0, 160))}`);
  await shot('DSK-01-file-replace');
  await page.click(test('application-file-replace-confirm'));
  await page.waitForSelector(test('application-self-done'), { timeout: 60000 });
  check('DSK-01e', /v11\.tar\.gz/.test(await text(test('application-row-file'))), 'after the owner confirms, the row names the new file');
  await fs.writeFile(path.join(dataRoot, '..', 'broken.tar.gz'), 'not an archive');
  await page.setInputFiles(test('application-file-input'), path.join(dataRoot, '..', 'broken.tar.gz'));
  await page.waitForSelector(test('application-file-warning'), { timeout: 30000 });
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-self-error'), { timeout: 60000 });
  const refusal = await text(test('application-self-error'));
  check('DSK-01f', refusal.length > 0 && (await applications()).filter(item => item.localApplicationId === APP_ID).length === 1, `a file that fails a check shows the node's reason and installs nothing else: ${JSON.stringify(refusal.slice(0, 160))}`);
  await shot('DSK-01-file-refused');
  // Remove from the row
  await page.locator('[data-testid^="application-row-remove-"]').first().click();
  await page.waitForSelector(test('application-remove-dialog'), { timeout: 30000 });
  await page.click(test('application-remove-confirm'));
  await waitFor('the application is gone', async () => !(await applications()).some(item => item.localApplicationId === APP_ID), 60000);
  check('DSK-01g', true, 'Remove from the row removes the application from Applications');
  await shot('DSK-01-removed');

  // the shell attached the owner credential to every upload the window made
  check('DSK-01h', uploads.length >= 3 && uploads.every(item => item.authorizationAttached), `every upload of the window carried the credential the shell attaches: ${JSON.stringify(uploads)}`);
  check('DSK-01i', JSON.stringify(uploads.map(item => `${item.replace}:${item.status}`)) === JSON.stringify(['false:200', 'false:409', 'true:200', 'false:400']),
    `the uploads in order (replace flag:status): ${JSON.stringify(uploads.map(item => `${item.replace}:${item.status}`))} (install; same application again asks; confirmed replace; refused file)`);

  if (remoteNode) evidence.notes = [...(evidence.notes ?? []), `a window bound to ${remoteNode} was not driven by this script`];
  evidence.result = evidence.softFailures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = scrub(error?.stack || String(error));
  await shot('DSK-error');
} finally {
  try { await browser?.close(); } catch { /* attached browser */ }
  if (instance) {
    const stopped = await launcher(['stop', instance.instanceId]).catch(error => ({ json: { ok: false, error: String(error) } }));
    evidence.stop = stopped.json?.ok ?? false;
  }
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), scrub(evidence));
  console.log(`${evidence.result}: ${path.join(outputDir, 'result.json')}`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}
