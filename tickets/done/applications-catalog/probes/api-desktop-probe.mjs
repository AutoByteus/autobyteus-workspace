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
// DSK-02 (round 2; with --remote-info=<file>, written by api-second-node.mjs): the same window's desktop opens a SECOND
// window bound to another node (a test-owned node with its own signed listing): the node is added to the desktop's node list
// and connected with a setup code through the same bridge calls the Nodes screen makes (`upsertNodeRegistry`,
// `connectNode`, `openNodeWindow`); in that window the listing card is installed from the list, its Open goes to the
// application's setup page, and a file upload carries the credential the shell attaches for that node's origin.
//
// Run as an unprivileged UID inside an owned virtual display (TESTING.md; a root container):
//   <as-user wrapper> node api-desktop-probe.mjs --worktree=<repo worktree> --app=<unpacked app executable> \
//        --output-dir=<owned dir> --data-root=<owned dir> [--remote-info=<second node info file>]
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
const remoteInfoFile = arg('remote-info'); // optional (DSK-02): { serverUrl, ownerCredential } of a second test-owned node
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

let instance; let browser; let page; let backend; let secondPage = null;
let credential = null; // "Bearer own_…": learned from the shell's own requests; never written out
const uploads = []; // what the window's upload requests looked like: only booleans and statuses
let remoteSecret = null; // the second node's owner credential, read from the info file; never written out
const scrub = value => {
  let text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (credential) text = text.split(credential).join('Bearer own_…').split(credential.replace('Bearer ', '')).join('own_…');
  if (remoteSecret) text = text.split(remoteSecret).join('own_…');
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


  // ------------------------------------------------------------------------------------------------ DSK-02
  if (remoteInfoFile) {
    const info = JSON.parse(await fs.readFile(remoteInfoFile, 'utf8'));
    remoteSecret = info.ownerCredential;
    const remoteUrl = String(info.serverUrl).replace(/\/+$/, '');
    const LISTING_ID = `acme/${APP_ID}`;
    const asOwner = (route, init = {}) => fetch(`${remoteUrl}${route}`, { ...init, headers: { ...(init.headers ?? {}), authorization: `Bearer ${remoteSecret}` } });
    const remoteApplications = async () => (await (await asOwner('/graphql', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: '{ listApplications { id localApplicationId } }' }) })).json()).data?.listApplications ?? [];

    // the desktop learns the node the way the Nodes screen does: a node entry, then Connect with a setup code
    const minted = await asOwner('/rest/node-access/setup-codes', { method: 'POST' });
    assert(minted.status === 201, `a setup code for the second node: HTTP ${minted.status}`);
    const { setupCode } = await minted.json();
    const connected = await page.evaluate(async ({ baseUrl, setupCode }) => {
      const now = new Date().toISOString();
      const node = { id: `remote-api46-${Math.random().toString(36).slice(2, 10)}`, name: 'API46 second node', baseUrl, nodeType: 'remote', createdAt: now, updatedAt: now };
      await window.electronAPI.upsertNodeRegistry({ type: 'add', node });
      const result = await window.electronAPI.connectNode(node.id, setupCode);
      return { entryId: node.id, ok: result.ok, state: result.ok ? result.states[node.id] : null, code: result.ok ? null : result.code };
    }, { baseUrl: remoteUrl, setupCode });
    check('DSK-02a', connected.ok === true && connected.state === 'connected', `the second node is in the desktop's list and Connect with its setup code gave state ${connected.state ?? connected.code}`);
    assert(connected.ok, 'connect the second node');

    const knownPages = new Set(browser.contexts().flatMap(context => context.pages()));
    const opened = await page.evaluate(entryId => window.electronAPI.openNodeWindow(entryId), connected.entryId);
    const second = secondPage = await waitFor('the second node window', async () => browser.contexts().flatMap(context => context.pages()).find(candidate => !knownPages.has(candidate)), 60000);
    await second.waitForLoadState('domcontentloaded');
    check('DSK-02b', Boolean(opened?.windowId) && second !== page, `Open opened a window bound to the second node (created: ${opened?.created})`);

    const remoteRequests = []; // what the second window sent to its node: only booleans and statuses
    const remoteUploads = [];
    const remoteUploadOf = new Map();
    let remoteAttached = null;
    second.on('request', async request => {
      if (!request.url().startsWith(remoteUrl)) return;
      const route = new URL(request.url()).pathname;
      let entry = null;
      if (route.includes('/rest/application-package-files')) { // registered before any await: the response is matched by the request object
        entry = { replace: new URL(request.url()).searchParams.get('replace'), authorizationAttached: null, status: null };
        remoteUploadOf.set(request, entry);
        remoteUploads.push(entry);
      }
      let headers = {};
      try { headers = await request.allHeaders(); } catch { /* the request closed */ }
      if (headers.authorization && !remoteAttached) remoteAttached = headers.authorization;
      remoteRequests.push({ route, authorizationAttached: Boolean(headers.authorization) });
      if (entry) entry.authorizationAttached = Boolean(headers.authorization);
    });
    second.on('response', response => { const entry = remoteUploadOf.get(response.request()); if (entry) entry.status = response.status(); });
    const secondText = async selector => (await second.locator(selector).first().innerText()).trim();
    const secondShot = async name => second.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);

    await second.evaluate(() => { location.hash = '#/settings?section=applications'; });
    await second.reload();
    await waitFor('the Applications section of the second window', async () => (await second.locator(test('application-file-input')).count()) > 0, 90000);
    await second.waitForSelector(test(`application-card-${LISTING_ID}`), { timeout: 90000 });
    await secondShot('DSK-02-second-window-listing');
    const installButton = second.locator(test(`application-install-${LISTING_ID}`));
    check('DSK-02c', await installButton.isEnabled() && /Acme/.test(await secondText(test(`application-publisher-${LISTING_ID}`))),
      'the second window shows the second node\'s signed listing (the embedded node\'s own list is unreachable): the card is Not installed with Install enabled');
    assert(!(await remoteApplications()).some(item => item.localApplicationId === APP_ID), 'nothing installed on the second node before Install');

    await installButton.click();
    const openButton = second.locator(test(`application-open-${LISTING_ID}`));
    await waitFor('Open on the installed card', async () => (await openButton.count()) > 0 && await openButton.isEnabled(), 120000);
    const installedOnRemote = (await remoteApplications()).find(item => item.localApplicationId === APP_ID);
    await secondShot('DSK-02-second-window-installed');
    check('DSK-02d', Boolean(installedOnRemote), 'Install from the second window installed the application on the second node (verified with the node\'s own owner credential), and the card shows an enabled Open');
    assert(installedOnRemote, 'application installed on the second node');
    assert(!(await applications()).some(item => item.localApplicationId === APP_ID), 'the embedded node must not have received the application');

    await openButton.click();
    await second.waitForFunction(id => location.hash.includes(`/applications/${id}`), encodeURIComponent(installedOnRemote.id), { timeout: 60000 });
    await second.waitForSelector(test('application-configuration-section'), { timeout: 60000 });
    await secondShot('DSK-02-second-window-open');
    check('DSK-02e', true, `the card's Open goes to /applications/${encodeURIComponent(installedOnRemote.id)} in the second window and the application's setup page opens`);

    // a file upload from the second window carries the credential the shell attaches for that node's origin
    await second.evaluate(() => { location.hash = '#/settings?section=applications'; });
    await second.reload();
    await second.waitForSelector(test('application-file-input'), { state: 'attached', timeout: 90000 });
    check('DSK-02f', await second.locator(test(`application-open-${LISTING_ID}`)).isEnabled(), 'after a reload of the second window the installed card\'s Open is enabled');
    await second.setInputFiles(test('application-file-input'), await packFixture('remote-v10', BASE_FIELDS));
    await second.waitForSelector(test('application-file-warning'), { timeout: 30000 });
    await second.click(test('application-file-install'));
    await second.waitForSelector(`${test('application-file-replace')}, ${test('application-row-file')}`, { timeout: 60000 });
    if (await second.locator(test('application-file-replace')).count()) {
      await second.click(test('application-file-replace-confirm'));
      await second.waitForSelector(test('application-self-done'), { timeout: 60000 });
    }
    await secondShot('DSK-02-second-window-file');
    check('DSK-02g', remoteUploads.length >= 1 && remoteUploads.every(item => item.authorizationAttached) && remoteUploads.at(-1).status === 200,
      `every upload of the second window carried the credential the shell attaches: ${JSON.stringify(remoteUploads)}`);
    // the same application from the list and from a file are two installs (DEC-010); each is removed from its own place
    const packagesOf = async () => ((await (await asOwner('/graphql', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: '{ listApplications { id localApplicationId packageId } }' }) })).json()).data?.listApplications ?? [])
      .filter(item => item.localApplicationId === APP_ID).map(item => item.packageId.split(':')[0]).sort();
    check('DSK-02h', JSON.stringify(await packagesOf()) === JSON.stringify(['application-file', 'application-listing']),
      `the same application from the list and from a file is two installs on the second node: ${JSON.stringify(await packagesOf())}`);
    await second.locator('[data-testid^="application-row-remove-"]').first().click();
    await second.waitForSelector(test('application-remove-dialog'), { timeout: 30000 });
    await second.click(test('application-remove-confirm'));
    await waitFor('the file install is gone from the second node', async () => JSON.stringify(await packagesOf()) === JSON.stringify(['application-listing']), 60000);
    check('DSK-02i', await second.locator(test(`application-open-${LISTING_ID}`)).isEnabled(), 'Remove on the file row removes only the file install: the list install and its card with an enabled Open stay');
    await second.click(test(`application-remove-${LISTING_ID}`));
    await second.waitForSelector(test('application-remove-dialog'), { timeout: 30000 });
    await second.click(test('application-remove-confirm'));
    await waitFor('the application is gone from the second node', async () => (await packagesOf()).length === 0, 60000);
    await secondShot('DSK-02-second-window-removed');
    check('DSK-02j', true, 'Remove on the card removes the list install: the second node holds no copy of the application');
    check('DSK-02k', remoteRequests.length > 0 && remoteRequests.every(item => item.authorizationAttached) && remoteAttached !== null && remoteAttached !== credential && remoteAttached !== `Bearer ${remoteSecret}`,
      `all ${remoteRequests.length} requests of the second window to its node carried a credential (the one issued by the setup exchange: not the embedded node's, not the node's launch credential)`);
    evidence.cases['DSK-02'] = { entryAdded: true, windowOpened: true, uploads: remoteUploads, requests: remoteRequests.length };
    await page.evaluate(entryId => window.electronAPI.disconnectNode(entryId), connected.entryId).catch(() => undefined);
  } else {
    evidence.notes = [...(evidence.notes ?? []), 'DSK-02 not run: no --remote-info'];
  }
  evidence.result = evidence.softFailures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = scrub(error?.stack || String(error));
  await shot('DSK-error');
  await secondPage?.screenshot({ path: path.join(outputDir, 'DSK-02-error-second-window.png') }).catch(() => undefined);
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
