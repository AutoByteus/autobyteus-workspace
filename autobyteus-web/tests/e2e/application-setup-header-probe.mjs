#!/usr/bin/env node
// The application setup header in a real browser against a real node (autobyteus-39 Round B, REQ-010, AC-013, DEC-006).
//
// A probe-owned built node imports three applications built from the configuration fixture: one that declares settings
// only, one that declares an execution-resource slot only, and one that declares both. A probe-owned Nuxt dev server serves
// Studio, and headless Chromium (with the owner credential on every request, as the desktop does) opens each application:
//   1. the setup page shows the DEC-006 pill, heading and description of what the application declares, in English and in
//      Chinese; the slots-only texts are the ones Studio showed before Round B;
//   2. while the setup loads, only the pill "App setup" is shown (no heading, no description);
//   3. after Enter, the in-app Configure panel shows the same header for the same application;
//   4. (DEC-009) on the setup page the application card's pill, the entry gate's title and the gate's description follow the
//      same kind, in both locales; while the setup loads the card pill reads "App setup" and the gate title is the neutral
//      one; and the starting canvas shown while the page is fetched after Enter carries the kind's gate description.
// The expected texts are written out here from the requirements (DEC-006), not read from the catalogs under test.
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree), a Chromium (see --browser-executable).
// Run: `pnpm -C autobyteus-web test:e2e:application-setup-header -- --output-dir=<new folder>`.
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential, redactCredentials } from './fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const { buildConfigurationProbePackage } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-setup-header', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version, browserExecutable: executablePath || 'playwright-default', cases: {}, error: null };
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

// DEC-006 (requirements-doc.md), English and Chinese. Slots only is the text Studio showed before Round B.
const EXPECTED = {
  en: {
    settings: ['App setup', 'Before you start', 'Enter the settings this application needs. Saving never starts a run.'],
    both: ['App setup', 'Resources and settings', 'Choose the agents or teams this application runs, with any runtime, model or workspace defaults, and enter its settings. Saving never starts a run.'],
    slots: ['Launch setup', 'Saved resource and launch defaults', 'Choose app-declared execution resources plus any supported runtime, model, or workspace defaults for later app-owned runs. Saving this form never starts a run.'],
  },
  'zh-CN': {
    settings: ['应用准备', '开始之前', '填写此应用所需的设置。保存不会启动运行。'],
    both: ['应用准备', '资源与设置', '选择此应用运行的智能体或团队，以及运行时、模型或工作区默认值，并填写其设置。保存不会启动运行。'],
    slots: ['启动设置', '已保存的资源与启动默认值', '为应用声明的运行时资源槽选择资源，并按声明可选地保存运行时、模型或工作区默认值，供之后由应用自身启动运行时使用。保存此表单不会启动运行。'],
  },
};
const PILL_WHILE_LOADING = { en: 'App setup', 'zh-CN': '应用准备' };
// DEC-009 (requirements-doc.md "Header texts"): the card pill is the panel pill; the entry gate has its own title and description.
const EXPECTED_GATE = {
  en: {
    settings: { pill: 'App setup', title: 'Check the settings before opening the app', description: 'Review or save the application settings below, then enter the application. This gate never starts a run by itself.' },
    both: { pill: 'App setup', title: 'Check the setup before opening the app', description: 'Review or save the resources and settings below, then enter the application. This gate never starts a run by itself.' },
    slots: { pill: 'Launch setup', title: 'Confirm launch setup before opening the app', description: 'Review or save the host-managed resource and launch defaults below, then enter the application. This gate never starts a run by itself.' },
  },
  'zh-CN': {
    settings: { pill: '应用准备', title: '进入应用前先检查设置', description: '请先查看或保存下方的应用设置，然后再进入应用程序。这个步骤本身不会启动运行。' },
    both: { pill: '应用准备', title: '进入应用前先检查应用准备', description: '请先查看或保存下方的资源与设置，然后再进入应用程序。这个步骤本身不会启动运行。' },
    slots: { pill: '启动设置', title: '进入应用前先确认启动设置', description: '请先查看或保存下方由宿主管理的资源与启动默认值，然后再进入应用程序。这个步骤本身不会启动运行。' },
  },
};


let ownedRoot, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'application-setup-header-'));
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

  // the three applications: the fixture declares both settings and one slot; the variants drop one or the other
  const variants = { both: 'header-both', settings: 'header-settings', slots: 'header-slots' };
  const packages = {};
  for (const [kind, applicationId] of Object.entries(variants)) {
    const built = buildConfigurationProbePackage({ destination: path.join(ownedRoot, `package-${kind}`), applicationId });
    const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
    if (kind === 'settings') manifest.executionResourceSlots = [];
    if (kind === 'slots') delete manifest.configurationFields;
    await fs.writeFile(built.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    packages[kind] = built.packageRoot;
  }

  await run('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'], root, backendEnv, path.join(outputDir, 'migrate.log'));
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false));
  const graphql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json()).data;
  for (const packageRoot of Object.values(packages)) {
    await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  }
  const listed = (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  const idOf = kind => listed.find(app => app.localApplicationId === variants[kind])?.id;
  for (const kind of Object.keys(variants)) assert(idOf(kind), `application ${variants[kind]} is listed`);

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => fetch(`${frontendUrl}/applications`).then(r => r.ok).catch(() => false));

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const test = id => `[data-testid="${id}"]`;
  /** The setup page's card pill, entry gate title and gate description (null when not shown). */
  const gateOf = async page => {
    const text = async selector => {
      const locator = page.locator(selector);
      return (await locator.count()) === 0 ? null : (await locator.first().innerText()).trim();
    };
    return {
      pill: await text(test('application-setup-card-pill')),
      title: await text(test('application-pre-entry-gate-title')),
      description: await text(`${test('application-pre-entry-gate-title')} + p`),
    };
  };
  const headerOf = async scope => {
    const read = async id => {
      const locator = scope.locator(test(id));
      return (await locator.count()) === 0 ? null : (await locator.first().innerText()).trim();
    };
    return [await read('application-launch-setup-title'), await read('application-launch-setup-heading'), await read('application-launch-setup-description')];
  };

  for (const locale of Object.keys(EXPECTED)) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, locale: locale === 'en' ? 'en-US' : 'zh-CN' });
    await attachToBrowserContext(context);
    // (top frame only: the application's sandboxed frame has no localStorage, and the script would throw there)
    await context.addInitScript(mode => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', mode); }, locale);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const record = (evidence.cases[locale] = {});

    for (const kind of ['settings', 'both', 'slots']) {
      const applicationUrl = `${frontendUrl}/applications/${encodeURIComponent(idOf(kind))}`;
      await page.goto(applicationUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      const panel = page.locator(test('application-launch-setup-panel')).first();
      // the page header: wait until the setup has loaded (its heading appears; the loading state has none)
      await waitFor(`${locale}/${kind} setup page header`, async () => (await panel.locator(test('application-launch-setup-heading')).count()) > 0);
      const onPage = await headerOf(panel);
      await page.screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-${kind}-setup-page.png`) });
      assert(JSON.stringify(onPage) === JSON.stringify(EXPECTED[locale][kind]), `${locale}/${kind} setup page header: ${JSON.stringify(onPage)}`);
      record[`${kind}-setup-page`] = onPage;
      // DEC-009: the card pill and the entry gate beside Enter say the same kind (the gate shows its waiting reason, not its
      // description, while the setup is blocked: these three applications are ready, so the description shows)
      const gate = await gateOf(page);
      await page.locator(test('application-pre-entry-gate')).screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-${kind}-entry-gate.png`) });
      assert(JSON.stringify(gate) === JSON.stringify(EXPECTED_GATE[locale][kind]), `${locale}/${kind} card pill and entry gate: ${JSON.stringify(gate)}`);
      record[`${kind}-card-pill-and-entry-gate`] = gate;

      // in-app Configure panel: enter the application, open the control panel, then Configure
      const enter = page.locator('button').filter({ hasText: locale === 'en' ? 'Enter application' : /进入/ }).first();
      await waitFor(`${locale}/${kind} Enter enabled`, async () => enter.isEnabled());
      // the starting canvas (shown while the page's descriptor is fetched after Enter): hold that one request so it can be read
      await page.route('**/rest/applications/*/page', async route => { await sleep(2500); await route.continue().catch(() => undefined); });
      await enter.click();
      const canvas = page.locator(test('application-immersive-loading-canvas'));
      await waitFor(`${locale}/${kind} starting canvas`, async () => (await canvas.count()) > 0);
      const canvasDescription = (await canvas.locator('p').nth(1).innerText()).trim();
      await page.screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-${kind}-starting-canvas.png`) });
      assert(canvasDescription === EXPECTED_GATE[locale][kind].description, `${locale}/${kind} starting canvas description: ${canvasDescription}`);
      record[`${kind}-starting-canvas`] = canvasDescription;
      await waitFor(`${locale}/${kind} the starting canvas gives way to the page`, async () => (await canvas.count()) === 0);
      await page.unroute('**/rest/applications/*/page');
      await page.waitForSelector(test('application-immersive-phase'), { timeout: timeoutMs });
      await page.locator(test('application-immersive-trigger')).click().catch(() => undefined);
      await page.locator(test('application-immersive-configure-toggle')).click();
      const configure = page.locator(test('application-immersive-configure-section'));
      await waitFor(`${locale}/${kind} Configure header`, async () => (await configure.locator(test('application-launch-setup-heading')).count()) > 0);
      const inPanel = await headerOf(configure);
      await page.screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-${kind}-configure-panel.png`) });
      assert(JSON.stringify(inPanel) === JSON.stringify(EXPECTED[locale][kind]), `${locale}/${kind} Configure panel header: ${JSON.stringify(inPanel)}`);
      record[`${kind}-configure-panel`] = inPanel;
    }

    // while the setup loads: only the pill. The node's setup answers are held back so the loading state can be read.
    await page.route('**/execution-resource-configurations', async route => { await sleep(3500); await route.continue().catch(() => undefined); });
    await page.route('**/configuration', async route => { await sleep(3500); await route.continue().catch(() => undefined); });
    await page.goto(`${frontendUrl}/applications/${encodeURIComponent(idOf('both'))}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const loadingPanel = page.locator(test('application-launch-setup-panel')).first();
    await waitFor(`${locale} loading pill`, async () => (await loadingPanel.locator(test('application-launch-setup-title')).count()) > 0);
    const whileLoading = await headerOf(loadingPanel);
    await page.screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-both-loading.png`) });
    assert(whileLoading[0] === PILL_WHILE_LOADING[locale] && whileLoading[1] === null && whileLoading[2] === null,
      `${locale} while loading only the pill: ${JSON.stringify(whileLoading)}`);
    record['both-while-loading'] = whileLoading;
    const gateWhileLoading = await gateOf(page);
    await page.locator(test('application-pre-entry-gate')).screenshot({ path: path.join(outputDir, `application-setup-header-${locale}-both-loading-entry-gate.png`) });
    assert(gateWhileLoading.pill === PILL_WHILE_LOADING[locale] && gateWhileLoading.title === EXPECTED_GATE[locale].both.title && Boolean(gateWhileLoading.description),
      `${locale} while loading: the card pill reads "${PILL_WHILE_LOADING[locale]}" and the gate title is the neutral one: ${JSON.stringify(gateWhileLoading)}`);
    record['both-while-loading-card-pill-and-entry-gate'] = gateWhileLoading;
    await page.unroute('**/execution-resource-configurations');
    await page.unroute('**/configuration');
    await waitFor(`${locale} loaded after the hold`, async () => (await loadingPanel.locator(test('application-launch-setup-heading')).count()) > 0);
    assert(JSON.stringify(await headerOf(loadingPanel)) === JSON.stringify(EXPECTED[locale].both), `${locale} the header after loading`);
    assert(JSON.stringify(await gateOf(page)) === JSON.stringify(EXPECTED_GATE[locale].both), `${locale} the card pill and entry gate after loading`);
    record.pageErrors = errors.map(message => message.slice(0, 160));
    await context.close();
  }
  evidence.result = 'Pass';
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
