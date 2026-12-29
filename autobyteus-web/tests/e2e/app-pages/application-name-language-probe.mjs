#!/usr/bin/env node
// An application's name in the user's language, from the manifest to every screen that names it (autobyteus-1001
// AC-001…AC-007, AC-010, AC-012; API/E2E).
//
// A probe-owned built node (own data root, the agent runtime scripted by `agy-failure-cli.mjs`) reads a public list that
// the probe serves (HTTPS on loopback, signed with its own key) and imports packages of the configuration fixture with
// and without `translations`: Garden Planner (installed from the list; name and description in zh-CN; a team run; a
// secret), Meadow Journal (only listed), Zebra Notes (zh-CN name only; a team run; a
// secret), Plain Probe (none), French Probe (a language AutoByteus does not offer), Null Probe (`null`), Radar Probe
// (later refused, with translations), Broken Probe (later refused for its translations), File Probe and Swift Log (from
// `.tar.gz` files), and Later Probe (installed from a second window). A probe-owned Nuxt dev server serves the web app;
// headless Chromium drives it. "A new window" has its own storage and has visited nothing else.
//   NL-01 the node refuses each wrong declaration naming the language and field, lists each right one as written, and
//         lists a refused application's valid translations or none
//   NL-04 Chinese, new window: the run list's application folders
//   NL-05 Chinese, new window: the notice on an application's run
//   NL-06 Chinese, new window: the Agents page's owners, group order, search by both names and an agent's detail
//   NL-07 Chinese, new window: the Agent Teams page's owner and search by both names
//   NL-08 new window: Key Vault → Others names its owners and orders them by the shown names, Chinese and English
//   NL-09 Chinese, new window: the replace question
//   NL-02 the Applications page (cards, order, descriptions, an available one, info, menu, remove question) in Chinese,
//         then in English
//   autobyteus-1003 AC-001,002,007: NL-10 first own screen Chinese; NL-03 changes inside the hidden page too.
//   NL-10 Chinese: the application's page header; the started page still reads the manifest's name
//   NL-03 English → Chinese → English in Settings with the page open: the sidebar row, its menu and Stop question change
//         at once; the page is not loaded again and the list is not read again. The chat keeps the draft and
//         the reader's place even when translated steps wrap differently (autobyteus-1029 AC-004).
//   NL-12 a new window that never chose a language follows the system: Chinese on a Chinese system, English otherwise
//   NL-11 an application installed and entered in a second window shows its running row in the first one
//   NL-13 a newer version with a Chinese name installed over an English-only one: the window shows it without a reload
//   NL-14 a removed application's runs are ordinary runs again: no stale name from the window before, and no error
//   NL-15 a window whose application list cannot be read shows the recorded names (run list, run notice, Agents page)
//         and no error (QR-001)
// The probe fails on any console error or page error in its windows, except a favicon request (and, while warming up,
// the cold dev server's dependency re-optimization).
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` and the application SDK packages built. Invented applications only.
// Run: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR"
//   PLAYWRIGHT_BROWSERS_PATH=<browser cache> pnpm -C autobyteus-web test:e2e:application-name-language --
//   --output-dir=<new folder>` (`--browser-executable=<path>` instead of the browser cache)
import { serveGardenChat, startReading, checkReading } from '../helpers/garden-chat.mjs';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, redactCredentials, withNodeCredential } from '../fixtures/probe-node-access.mjs';
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const serverDir = path.join(root, 'autobyteus-server-ts');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-name-language', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH) || undefined;
const timeoutMs = Number(arg('timeout-ms', '120000'));

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version,
  cases: {}, browserErrors: [], cleanup: {}, error: null };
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

/** Each application of the probe: its manifest's texts. Chinese sorts by pinyin and before Latin names in `zh-CN`. */
const GARDEN = { name: 'Garden Planner', description: 'Plan your beds.', translations: { 'zh-CN': { name: '花园规划', description: '规划你的花圃。' } } };
const ZEBRA = { name: 'Zebra Notes', description: 'Striped notes.', translations: { 'zh-CN': { name: '斑马笔记' }, fr: { name: 'Notes zébrées' } } };
const PLAIN = { name: 'Plain Probe', description: 'Only English.' };
const FRENCH = { name: 'French Probe', description: 'Has a French name.', translations: { fr: { name: 'Sonde française' } } };
const NULLED = { name: 'Null Probe', description: 'Says null.', translations: null };
const RADAR = { name: 'Radar Probe', description: 'Refused.', translations: { 'zh-CN': { name: '雷达探针' } } };
const BROKEN = { name: 'Broken Probe', description: 'Refused.' };
const FILED = { name: 'File Probe', description: 'From a file.', translations: { 'zh-CN': { name: '文件探针' } } };
const SWIFT = { name: 'Swift Log', description: 'Quick notes.' };
const SWIFT_NEXT = { ...SWIFT, translations: { 'zh-CN': { name: '迅捷日志', description: '快速记录。' } } };
const LATER = { name: 'Later Probe', description: 'Installed elsewhere.', translations: { 'zh-CN': { name: '后来的探针' } } };
const MEADOW = { name: 'Meadow Journal', description: 'Walks and notes.', translations: { 'zh-CN': { name: '草地日记', description: '记录散步。' } } };
const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** A wrong declaration and the sentence that names its language and field (the one rule in the SDK contracts). */
const REFUSED = [
  ['not an object', ['花园'], 'translations must be an object of languages.'],
  ['the key zh-cn', { 'zh-cn': { name: '名' } }, "translations has the key 'zh-cn': use the language tag 'zh-CN'."],
  ['the key zh_CN', { zh_CN: { name: '名' } }, "translations has the key 'zh_CN': use a language tag such as 'zh-CN'."],
  ['an empty key', { '': { name: '名' } }, "translations has the key '': use a language tag such as 'zh-CN'."],
  ['a language that is no object', { 'zh-CN': '名' }, 'translations.zh-CN must be an object.'],
  ['a language with no text', { 'zh-CN': {} }, 'translations.zh-CN must have a name or a description.'],
  ['an unknown key', { 'zh-CN': { title: '名' } }, "translations.zh-CN contains unsupported key 'title'."],
  ['an empty name', { 'zh-CN': { name: '  ' } }, 'translations.zh-CN.name must be a non-empty text.'],
  ['a description that is no text', { 'zh-CN': { description: 7 } }, 'translations.zh-CN.description must be a non-empty text.'],
];

// Assert the whole history, so even a brief first render in the wrong language fails.
const checkPage = async (frame, tags) => {
  const expected = tags.map(tag => ({ tag, heading: tag === 'zh-CN' ? '你的花圃' : 'Your beds' }));
  const shown = await frame.evaluate(() => ({
    history: window.__renders, heading: document.querySelector('#beds').textContent, lang: document.documentElement.lang,
  }));
  assert(isDeepStrictEqual(shown.history, expected) && shown.lang === tags.at(-1)
    && shown.heading === expected.at(-1).heading, JSON.stringify(shown));
  return shown;
};

let ownedRoot, backend, frontend, browser, publisher;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'application-name-language-probe-')));
  const dataRoot = path.join(ownedRoot, 'server-data');
  for (const folder of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, folder), { recursive: true });
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  /** Only what a child needs to run; nothing else of this process reaches the node or the dev server. */
  const system = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'USER', 'LOGNAME', 'LANG', 'SHELL']
    .filter(key => process.env[key] !== undefined).map(key => [key, process.env[key]]));
  const backendEnv = {
    ...system, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    ANTIGRAVITY_CLI_COMMAND: path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'), RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  };
  await fs.writeFile(path.join(dataRoot, '.env'), ['APP_ENV=development', `AUTOBYTEUS_SERVER_HOST=${backendUrl}`].join('\n') + '\n');

  const sourceFile = fileURLToPath(new URL('../helpers/bilingual-application-page.mjs', import.meta.url));
  const bundle = path.join(ownedRoot, 'app.js');
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, format: 'esm', outfile: bundle,
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/dist') }, logLevel: 'silent' });
  const editManifest = async (pkg, change) => {
    const file = path.join(pkg.applicationRoot, 'application.json');
    await fs.writeFile(file, JSON.stringify({ ...JSON.parse(await fs.readFile(file, 'utf8')), ...change }, null, 2));
  };
  const makePackage = async (folder, applicationId, texts, { secret = false } = {}) => {
    const pkg = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'packages', folder), applicationId, agent: true, ...(secret ? {} : { fields: [] }) });
    await fs.copyFile(bundle, path.join(pkg.applicationRoot, 'ui', 'app.js'));
    await fs.writeFile(path.join(pkg.applicationRoot, 'ui', 'index.html'),
      '<!doctype html><html><head><meta charset="utf-8"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
    await editManifest(pkg, texts);
    return pkg;
  };
  const tarballOf = (pkg, name) => {
    const tarball = path.join(ownedRoot, `${name}.tar.gz`);
    execFileSync('tar', ['-czf', tarball, '-C', pkg.packageRoot, 'applications'], { env: { ...system, COPYFILE_DISABLE: '1' } });
    return tarball;
  };

  const startBackend = async () => {
    backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
      serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
    await waitFor('backend health', async () => {
      if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
      return fetch(`${backendUrl}/rest/health`).then(response => response.ok).catch(() => false);
    });
  };
  const graphqlAnswer = async (query, variables) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) });
    return response.json();
  };
  const graphql = async (query, variables) => {
    const body = await graphqlAnswer(query, variables);
    assert(!body.errors?.length, `GraphQL failed: ${JSON.stringify(body.errors)}`);
    return body.data;
  };
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body === undefined ? {} : { 'content-type': 'application/json' }),
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  const IMPORT = 'mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }';
  const install = (source, answers = {}) => graphql(IMPORT, { input: { sourceKind: 'LOCAL_PATH', source, ...answers } });
  const idOf = async localId => (await graphql('{ listApplications { id localApplicationId } }')).listApplications.find(app => app.localApplicationId === localId).id;
  const launchRun = async (id, text) => {
    const page = await rest('GET', `/applications/${encodeURIComponent(id)}/page`);
    assert(page.status === 200, `page of ${id}: ${JSON.stringify(page)}`);
    const started = await rest('POST', `${page.body.pagePath}/backend/queries/launchProbeRun`, { input: { launchRequestId: `nl-${Date.now()}`, text } });
    assert(started.status === 200, `launch: ${JSON.stringify(started.body)}`);
  };

  const garden = await makePackage('garden', 'garden-planner', GARDEN, { secret: true });
  const zebra = await makePackage('zebra', 'zebra-notes', ZEBRA, { secret: true });
  const plain = await makePackage('plain', 'plain-probe', PLAIN);
  const french = await makePackage('french', 'french-probe', FRENCH);
  const nulled = await makePackage('nulled', 'null-probe', NULLED);
  const radar = await makePackage('radar', 'radar-probe', RADAR);
  const broken = await makePackage('broken', 'broken-probe', BROKEN);
  const later = await makePackage('later', 'later-probe', LATER);
  const fileTarball = tarballOf(await makePackage('file', 'file-probe', FILED), 'file-probe-1.0.0');
  const swiftTarball = tarballOf(await makePackage('swift', 'swift-log', SWIFT), 'swift-log-1.0.0');
  const swiftNextTarball = tarballOf(await makePackage('swift-next', 'swift-log', SWIFT_NEXT), 'swift-log-1.1.0');

  // The public list, served by the probe: Garden Planner is installed from it, Meadow Journal is only listed.
  const tls = path.join(ownedRoot, 'tls');
  await fs.mkdir(tls);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
    '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
  const keys = generateKeyPairSync('ed25519');
  const files = new Map();
  publisher = https.createServer({ key: readFileSync(path.join(tls, 'key.pem')), cert: readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
    const body = files.get(request.url);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => publisher.listen(0, '127.0.0.1', resolve));
  const publisherUrl = `https://127.0.0.1:${publisher.address().port}`;
  const gardenBytes = await fs.readFile(tarballOf(garden, 'garden-planner-1.0.0'));
  files.set('/garden-planner-1.0.0.tar.gz', gardenBytes);
  const listed = (id, texts) => ({ id: `acme/${id}`, ...texts, publisher: 'Acme Labs', version: '1.0.0', icon: ICON, requires: {},
    packageUrl: `${publisherUrl}/garden-planner-1.0.0.tar.gz`, sha256: createHash('sha256').update(gardenBytes).digest('hex') });
  const list = Buffer.from(JSON.stringify({ applications: [listed('garden-planner', GARDEN), listed('meadow-journal', MEADOW)] }));
  files.set('/applications-listing.json', list);
  files.set('/applications-listing.json.sig', Buffer.from(sign(null, list, keys.privateKey).toString('base64')));
  Object.assign(backendEnv, {
    AUTOBYTEUS_APPLICATIONS_LISTING_URL: `${publisherUrl}/applications-listing.json`,
    AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    NODE_EXTRA_CA_CERTS: path.join(tls, 'cert.pem'),
  });

  await startBackend();
  await graphql('mutation { installListedApplication(listingId: "acme/garden-planner") { status } }');
  for (const pkg of [zebra, plain, french, nulled, radar, broken]) await install(pkg.packageRoot);
  for (const tarball of [fileTarball, swiftTarball]) await install(tarball, { acceptUncheckedFile: true });
  await graphql('mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }', { k: 'AUTOBYTEUS_SHOW_APPLICATION_RUNS', v: 'true' });
  // Two installed applications become refused ones: a contract AutoByteus does not support, and wrong translations.
  const radarManifest = JSON.parse(await fs.readFile(path.join(radar.applicationRoot, 'application.json'), 'utf8'));
  await editManifest(radar, { ui: { ...radarManifest.ui, frontendSdkContractVersion: '6' } });
  await editManifest(broken, { translations: { 'zh-cn': { name: '坏的' } } });
  await stop(backend);
  await startBackend();
  const gardenId = await idOf('garden-planner');
  const zebraId = await idOf('zebra-notes');
  for (const [id, text] of [[gardenId, 'water the beds'], [zebraId, 'count the stripes']]) {
    await rest('POST', `/applications/${encodeURIComponent(id)}/backend/ensure-ready`);
    await launchRun(id, text);
  }

  const kase = async (id, title, fn) => {
    const record = { title, result: 'Fail', observed: {}, error: null };
    evidence.cases[id] = record;
    const errorsBefore = evidence.browserErrors.length;
    try {
      await fn(record.observed);
      const errors = evidence.browserErrors.slice(errorsBefore).filter(line => !/favicon/.test(line));
      assert(errors.length === 0, `browser errors: ${JSON.stringify(errors)}`);
      record.result = 'Pass';
    } catch (error) {
      record.error = redactCredentials(error?.stack || String(error));
      let index = 0;
      for (const context of browser?.contexts() ?? []) for (const page of context.pages()) {
        await page.screenshot({ path: path.join(outputDir, `${id}-failure-${index += 1}.png`) }).catch(() => undefined);
      }
    } finally {
      for (const context of browser?.contexts() ?? []) await context.close().catch(() => undefined);
      process.stdout.write(`${record.result} ${id} ${title}\n`);
    }
  };

  await kase('NL-01', 'The node refuses wrong declarations by language and field and lists the right ones', async observed => {
    observed.refused = [];
    for (const [index, [label, translations, sentence]] of REFUSED.entries()) {
      const pkg = await makePackage(`refused-${index}`, `refused-${index}`, { name: `Refused ${index}`, translations });
      const answer = await graphqlAnswer(IMPORT, { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
      const message = answer.errors?.[0]?.message ?? '';
      observed.refused.push({ label, message });
      assert(message.includes(sentence), `${label}: expected "${sentence}" in "${message}"`);
    }
    const lists = await graphql('{ listApplications { name description translations } listUnavailableApplications { name translations refusal detail } }');
    observed.lists = lists;
    const listed = Object.fromEntries(lists.listApplications.map(app => [app.name, app.translations]));
    for (const manifest of [GARDEN, ZEBRA, FRENCH, FILED]) assert(isDeepStrictEqual(listed[manifest.name], manifest.translations), `${manifest.name}: ${JSON.stringify(listed[manifest.name])}`);
    for (const manifest of [PLAIN, NULLED, SWIFT]) assert(listed[manifest.name] === null, `${manifest.name} has none: ${JSON.stringify(listed[manifest.name])}`);
    assert(!Object.keys(listed).some(name => name.startsWith('Refused ')), 'a refused package was not installed');
    const unavailable = Object.fromEntries(lists.listUnavailableApplications.map(app => [app.name, app]));
    assert(isDeepStrictEqual(unavailable['Radar Probe'].translations, RADAR.translations), `Radar: ${JSON.stringify(unavailable['Radar Probe'])}`);
    assert(unavailable['Broken Probe'].translations === null, 'broken translations are null');
    assert(unavailable['Broken Probe'].detail.includes("translations has the key 'zh-cn': use the language tag 'zh-CN'."), unavailable['Broken Probe'].detail);
  });

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...system, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
      AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL,
      AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(response => response.ok).catch(() => false);
  }, 600000);

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  evidence.browserVersion = browser.version();
  /** A new window: its own storage, AutoByteus in that language (`null`: never chosen), nothing visited before. */
  const openWindow = async (language, { locale = 'en-US' } = {}) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale, timezoneId: 'UTC' });
    await attachToBrowserContext(context);
    if (language) await context.addInitScript(preference => {
      if (window !== window.top) return;
      if (!localStorage.getItem('autobyteus.localization.preference-mode')) localStorage.setItem('autobyteus.localization.preference-mode', preference);
    }, language);
    const page = await context.newPage();
    await serveGardenChat(page);
    page.setDefaultTimeout(timeoutMs);
    page.on('pageerror', error => evidence.browserErrors.push(`pageerror: ${redactCredentials(error.message)}`));
    page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${redactCredentials(message.text())}`); });
    return page;
  };
  const go = (page, route) => page.goto(`${frontendUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  // A dialog is "visible" to Playwright before it starts to fade in: the picture waits until no transition is running.
  const shot = async (page, name) => {
    await page.waitForFunction(() => !document.querySelector('[class*="-enter-active"], [class*="-leave-active"]'), undefined, { timeout: timeoutMs });
    await page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  };
  const bodyText = page => page.locator('body').innerText();
  const main = page => page.locator('main').first().innerText();
  const has = (page, text) => waitFor(`"${text}"`, async () => (await bodyText(page)).includes(text), 60000);
  // The sidebar already shows names while a page's own content loads: wait on `main` before reading or denying it.
  const mainHas = (page, ...texts) => waitFor(`main shows ${texts}`, async () => { const all = await main(page).catch(() => ''); return texts.every(text => all.includes(text)); }, 60000);
  const lacks = async (page, ...texts) => { const all = await bodyText(page); for (const text of texts) assert(!all.includes(text), `"${text}" is shown`); };
  /** `names` appear in `text`, each after the one before it. */
  const inOrder = (text, names) => names.every((name, index) => text.includes(name) && (index === 0 || text.indexOf(name) > text.indexOf(names[index - 1])));
  const nav = (page, label) => page.locator('[data-test="app-left-panel-primary-nav"] button', { hasText: label }).first().click();
  const cardTitles = page => page.locator('[data-testid="applications-installed"] h3').allInnerTexts().then(titles => titles.map(title => title.trim()));
  const card = (page, name) => page.locator('[data-testid="application-card"]', { has: page.locator('h3', { hasText: name }) });
  const installThroughDialog = async (page, source) => {
    await page.locator('[data-testid="applications-install-your-own"]').click();
    await page.fill('[data-testid="application-path-input"]', source);
    await page.locator('[data-testid="application-path-install"]').click();
  };
  const appPage = async page => {
    const frame = await waitFor('the application page', async () => page.frames().find(candidate => candidate.url().includes('/application-pages/')));
    await waitFor('the application page ready', () => frame.evaluate(() => document.body.dataset.ready === '1'));
    return frame;
  };
  const rows = page => page.locator('[data-test="running-application-row"]');

  // The cold dev server re-optimizes dependencies on first visits; its errors are not the product's.
  const warm = await openWindow('en');
  for (const route of ['/applications', '/settings?section=language', '/settings?section=vault', '/workspace', '/agents', '/agent-teams', `/applications/${encodeURIComponent(gardenId)}`]) {
    await warm.goto(`${frontendUrl}${route}`, { waitUntil: 'networkidle', timeout: timeoutMs }).catch(() => undefined);
    await sleep(1500);
  }
  await warm.context().close();
  evidence.warmupBrowserErrors = evidence.browserErrors.splice(0);

  await kase('NL-04', 'Chinese, new window: the run list names the application folders', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/workspace');
    const folders = page.locator('button', { has: page.locator('[data-test="workspace-row-application-tile"]') });
    await waitFor('both application folders', async () => (await folders.count()) === 2);
    await has(page, '花园规划');
    await has(page, '斑马笔记');
    observed.folders = (await folders.allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim());
    assert(observed.folders.some(text => text.includes('花园规划')) && observed.folders.some(text => text.includes('斑马笔记')), JSON.stringify(observed.folders));
    await lacks(page, 'Garden Planner', 'Zebra Notes');
    await shot(page, 'NL-04-run-list-zh');
  });

  // The shown name, and the manifest's. `Garden` alone would also match the listed application's package ID
  // (`application-listing:acme/garden-planner`); with the space only its manifest name does.
  const SEARCHES = [['花园', 'shown-name'], ['Garden Planner', 'manifest-name']];

  /** Nothing tells the user: no toast and no alert. */
  const quiet = async page => {
    const toasts = (await page.locator('[data-testid="toast-container"]').allInnerTexts()).join(' ').trim();
    const alerts = await page.locator('[role="alert"]:visible').allInnerTexts();
    assert(!toasts && alerts.length === 0, `an error is shown: ${JSON.stringify({ toasts, alerts })}`);
  };

  const openGardenRun = async (page, folderName) => {
    const folder = page.locator('button', { has: page.locator('[data-test="workspace-row-application-tile"]') }).filter({ hasText: folderName }).first();
    await waitFor(`the folder ${folderName}`, () => folder.isVisible());
    const title = page.getByText('water the beds').first();
    if (!(await title.isVisible().catch(() => false))) await folder.click();
    const team = page.getByText('Probe Team', { exact: false }).first();
    await waitFor('the team row', async () => (await team.isVisible()) || (await title.isVisible()));
    if (!(await title.isVisible().catch(() => false))) await team.click();
    await waitFor('the run row', () => title.isVisible());
    await title.click();
  };

  await kase('NL-05', 'Chinese, new window: the notice on an application run', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/workspace');
    await openGardenRun(page, '花园规划');
    const notice = page.locator('[data-testid="application-owned-run-notice"]').first();
    await waitFor('the notice', async () => (await notice.isVisible()) && (await notice.innerText()).includes('花园规划'));
    observed.notice = await notice.innerText();
    await lacks(page, 'Garden Planner');
    await shot(page, 'NL-05-run-notice-zh');
  });

  await kase('NL-06', 'Chinese, new window: Agents page owners, group order, search by both names, agent detail', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/agents');
    await mainHas(page, '斑马笔记', '花园规划', '文件探针', 'Plain Probe', 'Swift Log');
    const text = await main(page);
    observed.lines = text.split('\n').filter(line => /花园规划|斑马笔记|文件探针|Plain Probe|Swift Log/.test(line));
    // By shown name in zh-CN: 斑 ban, 花 hua, 文 wen, then Latin. By manifest name Garden would come before Zebra and after File.
    assert(inOrder(text, ['斑马笔记', '花园规划', '文件探针', 'Plain Probe', 'Swift Log']), `groups by shown name: ${JSON.stringify(observed.lines)}`);
    await lacks(page, 'Garden Planner', 'Zebra Notes', 'File Probe');
    await shot(page, 'NL-06-agents-zh');
    observed.search = {};
    for (const [query, picture] of SEARCHES) {
      // Both queries find the same one, so each starts from the full list: what it shows is this query's own result.
      await page.fill('input[name="agent-search"]', '');
      await mainHas(page, '斑马笔记', '花园规划', 'Plain Probe');
      await page.fill('input[name="agent-search"]', query);
      await waitFor(`search ${query}`, async () => !(await main(page)).includes('斑马笔记'));
      const found = await main(page);
      observed.search[query] = found.split('\n').filter(line => /Probe Solo|花园规划|Probe Team/.test(line));
      assert(found.includes('Probe Solo') && found.includes('花园规划') && !found.includes('Plain Probe'), `search ${query}: ${found}`);
      await shot(page, `NL-06-agents-search-${picture}`);
    }
    await page.locator('main button', { hasText: '查看详情' }).first().click();
    await waitFor('the agent detail', async () => (await page.locator('main h1').first().innerText()).includes('Probe Solo'));
    observed.detail = (await main(page)).split('\n').filter(line => /花园规划|Garden/.test(line));
    assert(observed.detail.length > 0, 'the detail names the application');
    await lacks(page, 'Garden Planner');
    await shot(page, 'NL-06-agent-detail-zh');
  });

  await kase('NL-07', 'Chinese, new window: Agent Teams owner and search by both names', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/agent-teams');
    await mainHas(page, '斑马笔记', '花园规划', '文件探针', 'Plain Probe', 'Swift Log');
    await lacks(page, 'Garden Planner', 'Zebra Notes');
    await shot(page, 'NL-07-teams-zh');
    observed.search = {};
    for (const [query, picture] of SEARCHES) {
      // Both queries find the same one, so each starts from the full list: what it shows is this query's own result.
      await page.fill('#team-search', '');
      await mainHas(page, '斑马笔记', '花园规划', 'Plain Probe');
      await page.fill('#team-search', query);
      await waitFor(`search ${query}`, async () => !(await main(page)).includes('斑马笔记'));
      const found = await main(page);
      observed.search[query] = found.split('\n').filter(line => /花园规划|Probe Team/.test(line));
      assert(found.includes('Probe Team') && found.includes('花园规划') && !found.includes('Plain Probe'), `search ${query}: ${found}`);
      await shot(page, `NL-07-teams-search-${picture}`);
    }
  });

  const vaultOwners = async (language, expected, name) => {
    const page = await openWindow(language);
    await go(page, '/settings?section=vault');
    await page.locator('[data-testid="vault-tab-other"]').click();
    const menu = page.locator('[data-testid="vault-owners"]');
    await waitFor('both owners', async () => { const text = await menu.innerText(); return expected.every(owner => text.includes(owner)); });
    const listed = await menu.innerText();
    assert(inOrder(listed, expected), `owners in order ${expected}: ${listed}`);
    await waitFor('the first owner is open', async () => (await page.locator('#vault-owner-name').innerText()).trim() === expected[0]);
    await shot(page, name);
    return listed.split('\n').filter(Boolean);
  };

  await kase('NL-08', 'New window: Key Vault → Others names and orders its owners by the shown names', async observed => {
    observed.chinese = await vaultOwners('zh-CN', ['斑马笔记', '花园规划'], 'NL-08-vault-zh');
    assert(!observed.chinese.join('\n').match(/Garden Planner|Zebra Notes/), JSON.stringify(observed.chinese));
    observed.english = await vaultOwners('en', ['Garden Planner', 'Zebra Notes'], 'NL-08-vault-en');
  });

  await kase('NL-09', 'Chinese, new window: the replace question names the installed application as shown', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/applications');
    await installThroughDialog(page, fileTarball);
    await page.locator('[data-testid="application-file-install"]').click();
    const question = page.locator('[data-testid="application-file-replace"]');
    await waitFor('the replace question', () => question.isVisible());
    observed.question = await question.innerText();
    assert(observed.question.includes('文件探针') && !observed.question.includes('File Probe'), observed.question);
    await shot(page, 'NL-09-replace-question-zh');
    await page.locator('[data-testid="application-file-replace-cancel"]').click();
  });

  await kase('NL-02', 'The Applications page, info, menu and remove question in Chinese, then English as written', async observed => {
    const zhOrder = ['斑马笔记', '花园规划', '雷达探针', '文件探针', 'Broken Probe', 'French Probe', 'Null Probe', 'Plain Probe', 'Swift Log'];
    const enOrder = ['Broken Probe', 'File Probe', 'French Probe', 'Garden Planner', 'Null Probe', 'Plain Probe', 'Radar Probe', 'Swift Log', 'Zebra Notes'];
    for (const [language, order, gardenName, gardenDescription] of [['zh-CN', zhOrder, '花园规划', '规划你的花圃。'], ['en', enOrder, 'Garden Planner', 'Plan your beds.']]) {
      const page = await openWindow(language);
      await go(page, '/applications');
      await waitFor('every installed card', async () => (await cardTitles(page)).length === order.length);
      await waitFor(`cards as ${order}`, async () => isDeepStrictEqual(await cardTitles(page), order), 20000).catch(() => undefined);
      const titles = await cardTitles(page);
      const installed = page.locator('[data-testid="applications-installed"]');
      const text = await installed.innerText();
      const seen = observed[language] = { titles };
      assert(isDeepStrictEqual(titles, order), `order ${JSON.stringify(titles)}`);
      for (const description of [gardenDescription, 'Striped notes.', 'Only English.', 'Has a French name.']) assert(text.includes(description), `${description} is shown`);
      const available = page.locator('[data-testid="applications-available"]');
      const [listedName, listedDescription] = language === 'en' ? [MEADOW.name, MEADOW.description] : ['草地日记', '记录散步。'];
      await waitFor('the listed application', async () => (await available.innerText()).includes(listedName));
      seen.available = await available.innerText();
      assert(seen.available.includes(listedDescription), seen.available);
      if (language === 'zh-CN') for (const hidden of ['Garden Planner', 'Plan your beds.', 'Zebra Notes', 'Radar Probe', 'File Probe']) assert(!text.includes(hidden), `${hidden} is shown`);
      else assert(!/[一-鿿]/.test(text), 'no Chinese text in English');
      await installed.screenshot({ path: path.join(outputDir, `NL-02-applications-${language}.png`) });
      const gardenCard = card(page, gardenName);
      seen.menuLabel = await gardenCard.locator('[data-testid="application-card-menu-button"]').getAttribute('aria-label');
      assert(seen.menuLabel.includes(gardenName), seen.menuLabel);
      await gardenCard.locator('[data-testid="application-card-menu-button"]').click();
      await page.locator('[data-testid="application-card-info"]').click();
      const info = page.locator('[data-testid="application-info-dialog"]');
      await waitFor('the info dialog', () => info.isVisible());
      seen.info = await info.innerText();
      assert(seen.info.includes(gardenName) && !seen.info.includes(language === 'en' ? '花园' : 'Garden Planner'), seen.info);
      await shot(page, `NL-02-info-${language}`);
      await page.locator('[data-testid="application-info-overlay"]').click({ position: { x: 5, y: 5 } });
      await waitFor('info closed', async () => !(await info.isVisible()));
      await gardenCard.locator('[data-testid="application-card-menu-button"]').click();
      await page.locator('[data-testid="application-card-remove"]').click();
      const remove = page.locator('[data-testid="application-remove-dialog"]');
      await waitFor('the remove question', () => remove.isVisible());
      seen.removeQuestion = await remove.innerText();
      assert(seen.removeQuestion.includes(gardenName) && !seen.removeQuestion.includes(language === 'en' ? '花园' : 'Garden Planner'), seen.removeQuestion);
      await shot(page, `NL-02-remove-question-${language}`);
      await page.keyboard.press('Escape');
      await waitFor('remove question closed', async () => !(await remove.isVisible()));
      await page.context().close();
    }
  });

  await kase('NL-10', 'Chinese: the application page header; the started page reads the manifest name', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, `/applications/${encodeURIComponent(gardenId)}`);
    await has(page, '规划你的花圃。');
    await has(page, '花园规划');
    observed.header = await page.locator('[data-testid="application-page-header"]').innerText();
    assert(observed.header.includes('花园规划') && observed.header.includes('规划你的花圃。'), observed.header);
    await lacks(page, 'Garden Planner', 'Plan your beds.');
    await shot(page, 'NL-10-application-page-zh');
    await page.locator('[data-testid="application-page-enter"]').click();
    const frame = await appPage(page);
    await frame.locator('#beds').waitFor();
    observed.first = await checkPage(frame, ['zh-CN']);
    await frame.getByRole('button', { name: '与智能体对话', exact: true }).waitFor();
    observed.pageReads = await frame.locator('#own-name').innerText();
    assert(observed.pageReads === 'Garden Planner', `the page's own name: ${observed.pageReads}`);
    await shot(page, 'NL-10-entered-zh');
  });

  await kase('NL-03', 'A language switch in Settings with the page open changes every name at once', async observed => {
    const page = await openWindow('en');
    let pageRequests = 0;
    let listReads = 0;
    page.on('request', request => {
      if (request.url().includes('/application-pages/')) pageRequests += 1;
      if (request.url().endsWith('/graphql') && /listApplications/.test(request.postData() ?? '')) listReads += 1;
    });
    await go(page, `/applications/${encodeURIComponent(gardenId)}`);
    await has(page, 'Plan your beds.');
    await lacks(page, '花园规划');
    await page.locator('[data-testid="application-page-enter"]').click();
    const frame = await appPage(page);
    const tags = ['en'];
    observed.first = await checkPage(frame, tags);
    await frame.fill('#note', 'kept through the switch');
    // 1029 AC-004: the step list above the first visible reply wraps only in English.
    observed.reading = await startReading(frame);
    const loadId = await frame.evaluate(() => window.__loadId);
    // The counters' control: they saw the list read on load and the page's own files on entering it.
    const before = { pageRequests, listReads };
    assert(before.pageRequests > 0 && before.listReads > 0, `the counters see requests: ${JSON.stringify(before)}`);
    const row = rows(page).filter({ hasText: /Garden Planner|花园规划/ }).first();
    const rowMenu = page.locator('[data-test="running-application-row-shown"] [data-testid="application-controls-menu-button-row"]');
    observed.steps = [];
    for (const [language, name, other] of [['zh-CN', '花园规划', 'Garden Planner'], ['en', 'Garden Planner', '花园规划']]) {
      await page.locator('[data-test="app-left-panel-shell"] footer button').first().click();
      await page.locator('[data-testid="settings-nav-language"]').click();
      await page.locator('[data-testid="settings-language-select"]').selectOption(language);
      await waitFor('the switch', async () => (await page.locator('[data-testid="settings-language-select"]').inputValue()) === language);
      // The application must hear the switch while Settings is still open, not on re-entry.
      tags.push(language);
      await waitFor('the kept page language', () => frame.evaluate(tag => document.documentElement.lang === tag, language));
      const kept = await checkPage(frame, tags);
      await page.locator('[data-testid="settings-nav-back"]').click();
      await waitFor('the running row', () => row.isVisible());
      await waitFor(`the row says ${name}`, async () => (await row.innerText()).includes(name), 20000);
      await row.click();
      // An element inside a hidden frame still counts as visible to Playwright, so the host is asked too.
      await waitFor('back in the app', async () => page.url().includes('view=app')
        && await page.locator('[data-testid="application-full-mode"]:not([aria-hidden]) [data-testid^="application-kept-page-"]:not([aria-hidden])').isVisible()
        && await frame.locator('#note').isVisible());
      const step = { language, kept, returned: await checkPage(frame, tags), row: (await row.innerText()).trim(), note: await frame.inputValue('#note'), sameLoad: (await frame.evaluate(() => window.__loadId)) === loadId };
      step.reading = await checkReading(frame, language, observed.steps.at(-1)?.reading ?? observed.reading);
      await shot(page, `NL-03-entered-${language}`);
      await rowMenu.click();
      const menu = page.locator('[data-testid="application-controls-menu-row"]');
      await waitFor('the row menu', () => menu.isVisible());
      // The row's menu lists actions only; the name is what it and its ⋯ are called.
      step.menu = await menu.getAttribute('aria-label');
      step.menuButton = await rowMenu.getAttribute('aria-label');
      await shot(page, `NL-03-row-menu-${language}`);
      await page.locator('[data-testid="application-controls-stop"]').click();
      const stopBody = page.locator('[data-testid="application-stop-body"]');
      await waitFor('the Stop question', () => stopBody.isVisible());
      step.stopQuestion = await stopBody.locator('xpath=ancestor::*[.//h3][1]').innerText();
      await shot(page, `NL-03-stop-question-${language}`);
      await page.getByRole('button', { name: language === 'zh-CN' ? '取消' : 'Cancel', exact: true }).click();
      await waitFor('the Stop question closed', async () => !(await stopBody.isVisible()));
      // With the sidebar collapsed to its strip, the shown application's menu is headed by the name.
      await page.locator('[data-test="app-left-panel-collapse"]').click();
      await page.locator('[data-test="strip-shown-application"]').click();
      const stripMenu = page.locator('[data-testid="application-controls-menu-strip"]');
      await waitFor('the strip menu', () => stripMenu.isVisible());
      step.stripMenu = (await stripMenu.innerText()).replace(/\s+/g, ' ').trim();
      await shot(page, `NL-03-strip-menu-${language}`);
      await page.keyboard.press('Escape');
      await waitFor('the strip menu closed', async () => !(await stripMenu.isVisible()));
      // The strip's workspaces button docks the sidebar again.
      await page.locator('[data-test="workspace-left-strip-workspaces"]').click();
      await waitFor('the sidebar back', () => row.isVisible());
      for (const text of [step.row, step.menu, step.menuButton, step.stopQuestion, step.stripMenu]) assert(text && text.includes(name) && !text.includes(other), `${language}: ${text}`);
      observed.steps.push(step);
    }
    observed.requests = { before, after: { pageRequests, listReads } };
    assert(observed.steps.every(step => step.sameLoad && step.note === 'kept through the switch'), JSON.stringify(observed.steps));
    assert(pageRequests === before.pageRequests, `the application page made ${pageRequests - before.pageRequests} requests`);
    assert(listReads === before.listReads, `the switches read the list ${listReads - before.listReads} times`);
  });

  await kase('NL-12', 'A window that never chose a language follows the system', async observed => {
    for (const [locale, name] of [['zh-CN', '花园规划'], ['en-US', 'Garden Planner']]) {
      const page = await openWindow(null, { locale });
      await go(page, '/applications');
      await waitFor(`${name} for ${locale}`, async () => (await cardTitles(page)).includes(name), 60000);
      observed[locale] = { titles: await cardTitles(page), stored: await page.evaluate(() => localStorage.getItem('autobyteus.localization.preference-mode')) };
      assert(observed[locale].stored === null || observed[locale].stored === 'system', `no language was chosen: ${observed[locale].stored}`);
      await shot(page, `NL-12-system-${locale}`);
      await page.context().close();
    }
  });

  await kase('NL-11', 'An application installed and entered in a second window shows its row in the first', async observed => {
    const first = await openWindow('zh-CN');
    await go(first, '/workspace');
    await waitFor('the running rows', async () => (await rows(first).count()) === 2);
    await first.evaluate(() => { window.__sameWindow = true; });
    const second = await openWindow('zh-CN');
    await go(second, '/applications');
    await installThroughDialog(second, later.packageRoot);
    await waitFor('the installed card', () => card(second, '后来的探针').isVisible());
    await card(second, '后来的探针').locator('[data-testid="application-card-open-button"]').click();
    await second.locator('[data-testid="application-page-enter"]').click();
    await appPage(second);
    await waitFor('the row in the first window', async () => (await rows(first).allInnerTexts()).some(text => text.includes('后来的探针')), 60000);
    observed.rows = (await rows(first).allInnerTexts()).map(text => text.trim());
    observed.firstWindow = { path: new URL(first.url()).pathname, notReloaded: await first.evaluate(() => window.__sameWindow === true) };
    assert(observed.firstWindow.path === '/workspace' && observed.firstWindow.notReloaded, JSON.stringify(observed.firstWindow));
    await lacks(first, 'Later Probe');
    await shot(first, 'NL-11-row-in-the-first-window');
  });

  await kase('NL-13', 'A newer version with a Chinese name installed over an English-only one', async observed => {
    const page = await openWindow('zh-CN');
    await go(page, '/agents');
    await has(page, 'Swift Log');
    await page.evaluate(() => { window.__sameWindow = true; });
    await nav(page, '应用程序');
    await waitFor('the old card', () => card(page, 'Swift Log').isVisible());
    await installThroughDialog(page, swiftNextTarball);
    await page.locator('[data-testid="application-file-install"]').click();
    const question = page.locator('[data-testid="application-file-replace"]');
    await waitFor('the replace question', () => question.isVisible());
    observed.question = await question.innerText();
    assert(observed.question.includes('Swift Log'), observed.question);
    await page.locator('[data-testid="application-file-replace-confirm"]').click();
    await waitFor('the new card', () => card(page, '迅捷日志').isVisible());
    await waitFor('the replace dialog closed', async () => !(await question.isVisible()));
    observed.card = await card(page, '迅捷日志').innerText();
    assert(observed.card.includes('快速记录。'), observed.card);
    await shot(page, 'NL-13-card-after-replace');
    await nav(page, '智能体');
    // The Applications page it leaves already says the new name: wait for the Agents page itself before reading.
    await waitFor('the Agents page', async () => new URL(page.url()).pathname === '/agents'
      && await page.locator('input[name="agent-search"]').isVisible()
      && await page.locator('[data-testid="applications-installed"]').count() === 0);
    await waitFor('the new name on the Agents page', async () => (await main(page)).includes('迅捷日志'), 60000);
    observed.agents = (await main(page)).split('\n').filter(line => /迅捷日志|Swift Log/.test(line));
    await lacks(page, 'Swift Log');
    observed.notReloaded = await page.evaluate(() => window.__sameWindow === true);
    assert(observed.notReloaded, 'the window was not reloaded');
    // Its group sorts last in `zh-CN`: bring it into the picture.
    await page.locator('main').getByText('迅捷日志').last().scrollIntoViewIfNeeded();
    await shot(page, 'NL-13-agents-after-replace');
  });

  await kase('NL-14', 'A removed application: its runs are ordinary again, with no stale name and no error', async observed => {
    const folders = page => page.locator('button', { has: page.locator('[data-test="workspace-row-application-tile"]') });
    const owner = await openWindow('zh-CN');
    // Its runs sit in its own folder while it is installed: remember which folder that is.
    await go(owner, '/workspace');
    const ownFolder = owner.locator('[data-test="workspace-row"]').filter({ hasText: '斑马笔记' });
    await waitFor('its own folder before the removal', () => ownFolder.isVisible());
    const removedRoot = await ownFolder.getAttribute('data-workspace-root');
    assert(removedRoot, 'the folder has a workspace root');
    await go(owner, '/applications');
    await card(owner, '斑马笔记').locator('[data-testid="application-card-menu-button"]').click();
    await owner.locator('[data-testid="application-card-remove"]').click();
    const remove = owner.locator('[data-testid="application-remove-dialog"]');
    await waitFor('the remove question', () => remove.isVisible());
    await remove.getByRole('button').last().click();
    await waitFor('the card gone', async () => (await card(owner, '斑马笔记').count()) === 0);
    await owner.context().close();
    const page = await openWindow('zh-CN');
    await go(page, '/workspace');
    await has(page, '花园规划');
    await waitFor('one application folder', async () => (await folders(page).count()) === 1);
    observed.applicationFolders = (await folders(page).allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim());
    // The same folder, now an ordinary one, still lists the removed application's run.
    const section = page.locator(`section:has(> [data-test="workspace-row"][data-workspace-root=${JSON.stringify(removedRoot)}])`);
    const folderRow = section.locator(':scope > [data-test="workspace-row"]');
    await waitFor('the folder after the removal', () => folderRow.isVisible());
    assert(await folderRow.locator('[data-test="workspace-row-application-tile"]').count() === 0, 'it is an ordinary folder');
    const title = section.getByText('count the stripes').first();
    if (!(await title.isVisible())) await folderRow.locator('button').first().click();
    const team = section.getByText('Probe Team', { exact: false }).first();
    await waitFor('the team row', async () => (await team.isVisible()) || (await title.isVisible()));
    if (!(await title.isVisible())) await team.click();
    await waitFor('the removed application\'s run in the ordinary folder', () => title.isVisible());
    observed.removedFolder = (await section.innerText()).split('\n').filter(Boolean);
    observed.runList = (await page.locator('[data-test="app-left-panel-run-history"]').innerText()).split('\n').filter(Boolean);
    await lacks(page, '斑马笔记');
    await quiet(page);
    await shot(page, 'NL-14-after-removal');
  });

  await kase('NL-15', 'A window that cannot read the application list shows the recorded names and no error', async observed => {
    const page = await openWindow('zh-CN');
    observed.abortedReads = 0;
    await page.route('**/graphql', route => {
      let operation;
      try { operation = JSON.parse(route.request().postData() || '{}').operationName; } catch { operation = undefined; }
      if (operation !== 'ListApplications') return route.fallback();
      observed.abortedReads += 1;
      return route.abort('failed');
    });
    const errorsBefore = evidence.browserErrors.length;
    await go(page, '/workspace');
    await openGardenRun(page, 'Garden Planner');
    const notice = page.locator('[data-testid="application-owned-run-notice"]').first();
    await waitFor('the notice', async () => (await notice.isVisible()) && (await notice.innerText()).includes('Garden Planner'));
    observed.notice = await notice.innerText();
    await waitFor('a refused list read', () => observed.abortedReads > 0);
    await sleep(1500);
    await lacks(page, '花园规划');
    await quiet(page);
    await shot(page, 'NL-15-unreadable-list-run');
    await go(page, '/agents');
    await mainHas(page, 'Garden Planner');
    await sleep(1500);
    await lacks(page, '花园规划');
    await quiet(page);
    observed.agentsLines = (await main(page)).split('\n').filter(line => /Garden Planner/.test(line));
    await shot(page, 'NL-15-unreadable-list-agents');
    // The aborted request and the store's own log line are the expected console output; anything else still fails.
    const expected = line => /^console: (Failed to load resource: net::ERR_FAILED|Failed to fetch applications)/.test(line);
    observed.expectedConsole = evidence.browserErrors.slice(errorsBefore).filter(expected);
    evidence.browserErrors = [...evidence.browserErrors.slice(0, errorsBefore), ...evidence.browserErrors.slice(errorsBefore).filter(line => !expected(line))];
  });

  evidence.unexpectedBrowserErrors = evidence.browserErrors.filter(line => !/favicon/.test(line));
  const failed = Object.entries(evidence.cases).filter(([, record]) => record.result !== 'Pass').map(([id]) => id);
  assert(failed.length === 0, `failed cases: ${failed.join(', ')}`);
  assert(evidence.unexpectedBrowserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.unexpectedBrowserErrors)}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = redactCredentials(error?.stack || String(error));
  process.stderr.write(`${evidence.error}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.cleanup.browserError = error.message; });
  if (publisher) publisher.close();
  try { evidence.cleanup.frontend = await stop(frontend); } catch (error) { evidence.cleanup.frontendError = error.message; }
  try { evidence.cleanup.backend = await stop(backend); } catch (error) { evidence.cleanup.backendError = error.message; }
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).then(() => { evidence.cleanup.tempRoot = 'removed'; }, error => { evidence.cleanup.tempRootError = error.message; });
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
