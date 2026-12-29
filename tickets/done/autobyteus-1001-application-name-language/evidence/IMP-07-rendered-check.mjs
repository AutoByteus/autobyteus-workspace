#!/usr/bin/env node
// autobyteus-1001, implementation self-check (rendered; not a permanent probe). Invented applications only.
// A built node with its own data root and a Nuxt dev server; headless Chromium. Infrastructure copied from
// autobyteus-web/tests/e2e/app-pages/application-full-mode-probe.mjs.
// Applications: Garden Planner (name and description in zh-CN; it runs, starts a team run and has a secret), Zebra Notes
// (zh-CN name only), Plain Probe (none), Radar Probe (refused, with translations), Broken Probe (refused for its
// translations), File Probe (a .tar.gz, for the replace question).
// Run: env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="$TMPDIR" node <this file> --output-dir=<new folder>
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const timeoutMs = Number(arg('timeout-ms', '180000'));

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: {}, browserErrors: [], cleanup: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (description, fn, ms = timeoutMs) => {
  const deadline = Date.now() + ms;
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
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log); child.stderr.pipe(log);
  return child;
};
const stop = async child => {
  if (!child) return 'not-started';
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } }
  await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(10000)]);
  if (!exited(child)) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } await sleep(1000); }
  assert(exited(child), `Owned child ${child.pid} did not exit`);
  return `terminated:${child.pid}`;
};

const PAGE_SOURCE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: ({ rootElement, runtimeBootstrap }) => {
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:32px"><h1 id="own-name" style="font-size:22px"></h1><p><input id="note" placeholder="Type here"></p></div>';
    rootElement.querySelector("#own-name").textContent = runtimeBootstrap.application.name;
    window.__loadId = Math.random().toString(36).slice(2);
    document.body.dataset.ready = "1";
  },
});
`;

let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'application-language-check-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const backendEnv = {
    ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  delete backendEnv.AUTOBYTEUS_TEST_VAULT;
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const sourceFile = path.join(ownedRoot, 'probe-page.mjs');
  await fs.writeFile(sourceFile, PAGE_SOURCE);
  const bundle = path.join(ownedRoot, 'app.js');
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: bundle,
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist/index.js') }, logLevel: 'silent' });
  const editManifest = async (pkg, change) => {
    const file = path.join(pkg.applicationRoot, 'application.json');
    await fs.writeFile(file, JSON.stringify({ ...JSON.parse(await fs.readFile(file, 'utf8')), ...change }, null, 2));
  };
  const makePackage = async (applicationId, texts, options = {}) => {
    const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'packages', applicationId), applicationId, agent: true, ...(options.secret ? {} : { fields: [] }) });
    await fs.copyFile(bundle, path.join(pkg.applicationRoot, 'ui', 'app.js'));
    await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
      '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
    await editManifest(pkg, texts);
    return pkg;
  };
  const garden = await makePackage('garden-planner', { name: 'Garden Planner', description: 'Plan your beds.', translations: { 'zh-CN': { name: '花园规划', description: '规划你的花圃。' } } }, { secret: true });
  const zebra = await makePackage('zebra-notes', { name: 'Zebra Notes', description: 'Striped notes.', translations: { 'zh-CN': { name: '斑马笔记' }, fr: { name: 'Notes zébrées' } } });
  const plain = await makePackage('plain-probe', { name: 'Plain Probe', description: 'Only English.' });
  const radar = await makePackage('radar-probe', { name: 'Radar Probe', description: 'Refused.', translations: { 'zh-CN': { name: '雷达探针' } } });
  const broken = await makePackage('broken-probe', { name: 'Broken Probe', description: 'Refused.' });
  const file = await makePackage('file-probe', { name: 'File Probe', description: 'From a file.', translations: { 'zh-CN': { name: '文件探针' } } });
  const later = await makePackage('later-probe', { name: 'Later Probe', description: 'Installed elsewhere.', translations: { 'zh-CN': { name: '后来的探针' } } });
  const tarball = path.join(ownedRoot, 'file-probe-1.0.0.tar.gz');
  execFileSync('tar', ['-czf', tarball, '-C', file.packageRoot, 'applications'], { env: { ...process.env, COPYFILE_DISABLE: '1' } });

  const startBackend = async () => {
    backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
      serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
    await waitFor('backend health', async () => {
      if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
      return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
    });
  };
  const graphql = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    const body = await response.json();
    assert(response.ok && !body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body === undefined ? {} : { 'content-type': 'application/json' }),
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  const install = pkg => graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }',
    { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const idOf = async localId => (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(app => app.localApplicationId === localId).id;
  const pageQuery = async (id, name, input = {}) => {
    const page = await rest('GET', `/applications/${encodeURIComponent(id)}/page`);
    assert(page.status === 200, `page of ${id}: ${JSON.stringify(page)}`);
    return rest('POST', `${page.body.pagePath}/backend/queries/${name}`, { input });
  };
  const enter = id => rest('POST', `/applications/${encodeURIComponent(id)}/backend/ensure-ready`);
  const launchRun = async (id, text) => {
    const started = await pageQuery(id, 'launchProbeRun', { launchRequestId: `rc-${Date.now()}`, text });
    assert(started.status === 200, `launch: ${JSON.stringify(started.body)}`);
    return started.body.result.teamRunId;
  };

  await startBackend();
  for (const pkg of [garden, zebra, plain, radar, broken]) await install(pkg);
  await graphql('mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }', { k: 'AUTOBYTEUS_SHOW_APPLICATION_RUNS', v: 'true' });
  const gardenId = await idOf('garden-planner');
  // Two installed applications become refused ones: a contract AutoByteus does not support, and wrong translations.
  const radarManifest = JSON.parse(await fs.readFile(path.join(radar.applicationRoot, 'application.json'), 'utf8'));
  await editManifest(radar, { ui: { ...radarManifest.ui, frontendSdkContractVersion: '6' } });
  await editManifest(broken, { translations: { 'zh-cn': { name: '坏的' } } });
  await stop(backend);
  await startBackend();
  await enter(gardenId);
  await launchRun(gardenId, 'water the beds');
  const contract = await graphql('{ listApplications { name description translations } listUnavailableApplications { name translations refusal detail } }');
  evidence.cases.contract = contract;
  assert(contract.listApplications.find(app => app.name === 'Plain Probe').translations === null, 'no translations are null');
  assert(contract.listUnavailableApplications.find(app => app.name === 'Radar Probe').translations['zh-CN'].name === '雷达探针', 'the refused one has its translations');
  assert(contract.listUnavailableApplications.find(app => app.name === 'Broken Probe').translations === null, 'broken translations are null');

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, 600000);

  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  /** A new window: its own storage, AutoByteus in that language, nothing visited before. */
  const openWindow = async (language) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    await context.addInitScript(preference => {
      if (window !== window.top) return;
      if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', preference);
    }, language);
    const page = await context.newPage();
    page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });
    return page;
  };
  const go = (page, route) => page.goto(`${frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const shot = (page, name, clip) => page.screenshot({ path: path.join(outputDir, `${name}.png`), ...(clip ? { clip } : {}) });
  const main = page => page.locator('main').first().innerText();
  const has = (page, text) => waitFor(`"${text}"`, async () => (await page.locator('body').innerText()).includes(text), 60000);
  const lacks = async (page, ...texts) => { const all = await page.locator('body').innerText(); for (const text of texts) assert(!all.includes(text), `"${text}" is still shown`); };
  const inOrder = (text, names) => names.every((name, index) => text.includes(name) && (index === 0 || text.indexOf(name) > text.indexOf(names[index - 1])));

  const warm = await openWindow('en');
  for (const route of ['/applications', '/settings?section=language', '/settings?section=vault', '/workspace', '/chat', '/agents', '/agent-teams', `/applications/${encodeURIComponent(gardenId)}`]) {
    await warm.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  await warm.context().close();
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);

  // AC-005: each place is the first screen of a new window in Chinese; Applications was never visited there.
  {
    const page = await openWindow('zh-CN');
    await go(page, '/workspace');
    const tile = page.locator('[data-test="workspace-row-application-tile"]').first();
    await waitFor('the application\'s folder in the run list', () => tile.isVisible());
    await has(page, '花园规划');
    evidence.cases.runList = { folder: (await tile.locator('xpath=ancestor::*[self::button or @data-test][1]/..').first().innerText()).split('\n').slice(0, 3) };
    await lacks(page, 'Garden Planner');
    await shot(page, 'AC-005-run-list');
    const folderRow = tile.locator('xpath=ancestor::button[1]');
    const runRow = page.getByText('Probe Team', { exact: false }).first();
    if (!(await runRow.isVisible().catch(() => false))) await folderRow.click();
    await waitFor('the team row', () => runRow.isVisible());
    const title = page.getByText('water the beds').first();
    if (!(await title.isVisible().catch(() => false))) await runRow.click();
    await waitFor('the run row', () => title.isVisible());
    await title.click();
    const notice = page.locator('[data-testid="application-owned-run-notice"]').first();
    await waitFor('the notice on the run', () => notice.isVisible());
    evidence.cases.runNotice = await notice.innerText();
    assert(evidence.cases.runNotice.split('花园规划').length === 4, `the notice: ${evidence.cases.runNotice}`);
    await lacks(page, 'Garden Planner');
    await shot(page, 'AC-005-run-notice');
    await page.context().close();
  }
  {
    const page = await openWindow('zh-CN');
    await go(page, '/agents');
    await has(page, '花园规划');
    const text = await main(page);
    evidence.cases.agents = { groupsInChinese: text.split('\n').filter(line => /花园规划|斑马笔记|Plain Probe/.test(line)) };
    const collator = new Intl.Collator('zh-CN');
    const sorted = ['花园规划', '斑马笔记', 'Plain Probe'].sort(collator.compare);
    assert(inOrder(text, sorted), `groups in the order ${sorted}: ${evidence.cases.agents.groupsInChinese}`);
    await lacks(page, 'Garden Planner');
    await shot(page, 'AC-005-agents');
    for (const query of ['花园', 'garden pl']) {
      await page.fill('input[name="agent-search"]', query);
      await sleep(400);
      const found = await main(page);
      assert(found.includes('Probe Solo') && !found.includes('斑马笔记'), `search ${query}: ${found}`);
    }
    await shot(page, 'AC-006-agents-search');
    await page.context().close();
  }
  {
    const page = await openWindow('zh-CN');
    await go(page, '/agent-teams');
    await has(page, '花园规划');
    await lacks(page, 'Garden Planner');
    for (const query of ['花园', 'garden pl']) {
      await page.fill('#team-search', query);
      await sleep(400);
      const found = await main(page);
      assert(found.includes('花园规划') && !found.includes('斑马笔记'), `team search ${query}: ${found}`);
    }
    await shot(page, 'AC-005-006-teams');
    await page.context().close();
  }
  {
    const page = await openWindow('zh-CN');
    await go(page, '/settings?section=vault');
    const tab = page.locator('[data-testid="vault-tab-other"]');
    await waitFor('Key Vault', () => tab.isVisible());
    await tab.click();
    await waitFor('the owner', async () => (await page.locator('#vault-owner-name').innerText()) === '花园规划');
    evidence.cases.vault = (await page.locator('[data-testid="vault-other-secrets"]').innerText()).split('\n').slice(0, 6);
    await lacks(page, 'Garden Planner');
    await shot(page, 'AC-005-vault-others');
    await page.context().close();
  }

  // AC-003, AC-007: the Applications page and the application page in Chinese, then in English as today.
  {
    const page = await openWindow('zh-CN');
    await go(page, '/applications');
    await has(page, '规划你的花圃。');
    const text = await main(page);
    const collator = new Intl.Collator('zh-CN');
    const order = ['花园规划', '斑马笔记', 'Plain Probe', '雷达探针', 'Broken Probe'].sort(collator.compare);
    const at = order.map(name => [name, text.indexOf(name)]).sort((left, right) => left[1] - right[1]).map(([name]) => name);
    evidence.cases.applicationsInChinese = { expectedOrder: order, order: at };
    assert(JSON.stringify(at) === JSON.stringify(order), `cards in order ${order}: ${at}`);
    for (const shown of ['Striped notes.', 'Only English.']) assert(text.includes(shown), `${shown} is shown`);
    await lacks(page, 'Garden Planner', 'Zebra Notes', 'Radar Probe', 'Plan your beds.');
    // Without the section of the public listing: evidence shows invented applications only.
    await shot(page, 'AC-003-applications-zh', { x: 0, y: 0, width: 1440, height: 535 });

    // The replace question: install the file twice.
    const installFile = async () => {
      await page.locator('[data-testid="applications-install-your-own"]').click();
      await page.fill('[data-testid="application-path-input"]', tarball);
      await page.locator('[data-testid="application-path-install"]').click();
      await page.locator('[data-testid="application-file-install"]').click({ timeout: 60000 });
    };
    await installFile();
    await has(page, '文件探针');
    await waitFor('the dialog closed', async () => !(await page.locator('[data-testid="application-install-dialog"]').isVisible().catch(() => false)));
    await installFile();
    const question = page.locator('[data-testid="application-file-replace"]');
    await waitFor('the replace question', () => question.isVisible());
    evidence.cases.replaceQuestion = await question.innerText();
    assert(evidence.cases.replaceQuestion.includes('文件探针') && !evidence.cases.replaceQuestion.includes('File Probe'), `replace: ${evidence.cases.replaceQuestion}`);
    await shot(page, 'AC-005-replace-question');
    await page.locator('[data-testid="application-file-replace-cancel"]').click();
    await page.keyboard.press('Escape');

    await go(page, `/applications/${encodeURIComponent(gardenId)}`);
    await has(page, '规划你的花圃。');
    await lacks(page, 'Garden Planner', 'Plan your beds.');
    await shot(page, 'AC-003-application-page-zh');
    // AC-010: the page starts in Chinese and is told the manifest's own name.
    await page.locator('[data-testid="application-page-enter"]').click();
    const frame = await waitFor('the app page', async () => page.frames().find(candidate => candidate.url().includes('/application-pages/')));
    await waitFor('the app page ready', () => frame.evaluate(() => document.body.dataset.ready === '1'));
    evidence.cases.pageStartName = await frame.locator('#own-name').innerText();
    assert(evidence.cases.pageStartName === 'Garden Planner', `the page's own name: ${evidence.cases.pageStartName}`);
    await shot(page, 'AC-010-entered-zh');
    await page.context().close();
  }

  // AC-004: English → Chinese → English in Settings, with the application's page open; the page is never loaded again.
  {
    const page = await openWindow('en');
    let documentRequests = 0;
    let listReads = 0;
    page.on('request', request => {
      if (request.url().includes('/application-pages/')) documentRequests += 1;
      if (request.url().endsWith('/graphql') && /listApplications/.test(request.postData() ?? '')) listReads += 1;
    });
    await go(page, `/applications/${encodeURIComponent(gardenId)}`);
    await has(page, 'Plan your beds.');
    await lacks(page, '花园规划');
    await shot(page, 'AC-003-application-page-en');
    await page.locator('[data-testid="application-page-enter"]').click();
    const appFrames = () => page.frames().filter(candidate => candidate.url().includes('/application-pages/'));
    const frame = await waitFor('the app page', async () => appFrames()[0]);
    await waitFor('the app page ready', () => frame.evaluate(() => document.body.dataset.ready === '1'));
    await frame.fill('#note', 'kept through the switch');
    const loadId = await frame.evaluate(() => window.__loadId);
    // The counters' control: they saw the list read on load and the page's own files on entering it.
    const before = { documentRequests, listReads };
    assert(before.documentRequests > 0 && before.listReads > 0, `the counters see requests: ${JSON.stringify(before)}`);
    const row = page.locator('[data-test="running-application-row"]').first();
    const steps = [];
    const settingsAndLanguage = async () => {
      await page.locator('[data-test="app-left-panel-shell"] footer button').first().click();
      await page.locator('[data-testid="settings-nav-language"]').click();
    };
    const back = async () => {
      await page.locator('[data-testid="settings-nav-back"]').click();
      await waitFor('the running row', () => row.isVisible());
    };
    for (const [language, name] of [['zh-CN', '花园规划'], ['en', 'Garden Planner']]) {
      await settingsAndLanguage();
      await page.locator('[data-testid="settings-language-select"]').selectOption(language);
      await waitFor('the switch', async () => (await page.locator('[data-testid="settings-language-select"]').inputValue()) === language);
      await shot(page, `AC-004-settings-${language}`);
      await back();
      await waitFor(`the row says ${name}`, async () => (await row.innerText()).includes(name), 20000);
      await row.click();
      // An element inside a hidden frame still counts as visible to Playwright, so the host is asked too.
      await waitFor('back in the app', async () => page.url().includes('view=app')
        && await page.locator('[data-testid="application-full-mode"]:not([aria-hidden]) [data-testid^="application-kept-page-"]:not([aria-hidden])').isVisible()
        && await frame.locator('#note').isVisible());
      steps.push({ language, row: (await row.innerText()).trim(), note: await frame.inputValue('#note'), sameLoad: (await frame.evaluate(() => window.__loadId)) === loadId, frames: appFrames().length });
      await shot(page, `AC-004-entered-${language}`);
    }
    evidence.cases.switch = { steps, before, after: { documentRequests, listReads } };
    assert(steps.every(step => step.sameLoad && step.note === 'kept through the switch' && step.frames === 1), `the page stayed: ${JSON.stringify(steps)}`);
    assert(documentRequests === before.documentRequests, `the application's page made ${documentRequests - before.documentRequests} requests`);
    assert(listReads === before.listReads, `the switch read the list ${listReads - before.listReads} times`);
    await page.context().close();
  }

  // AC-012: an application installed and entered elsewhere while this window is open and Applications is not visited.
  {
    const page = await openWindow('zh-CN');
    await go(page, '/agents');
    await has(page, '花园规划');
    await install(later);
    await enter(await idOf('later-probe'));
    await waitFor('the later application\'s row', async () => (await page.locator('[data-test="running-application-row"]').allInnerTexts()).some(text => text.includes('后来的探针')), 60000);
    evidence.cases.installedElsewhere = await page.locator('[data-test="running-application-row"]').allInnerTexts();
    await shot(page, 'AC-012-installed-elsewhere');
    await page.context().close();
  }

  evidence.unexpectedBrowserErrors = evidence.browserErrors.filter(line => !/favicon/.test(line));
  assert(evidence.unexpectedBrowserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.unexpectedBrowserErrors)}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
  for (const context of browser?.contexts() ?? []) for (const page of context.pages()) await page.screenshot({ path: path.join(outputDir, 'failure.png') }).catch(() => undefined);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).then(() => { evidence.cleanup.tempRoot = 'removed'; }, error => { evidence.cleanup.tempRootError = error.message; });
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
