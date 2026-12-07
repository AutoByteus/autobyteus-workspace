#!/usr/bin/env node
// The application page (autobyteus-732's design) of an application whose bundled default cannot run, in a real browser against a
// real node (autobyteus-55 SR-005: AC-003..AC-008, AC-012, AC-021, AC-023, AC-028, AC-029).
//
// A probe-owned built node imports three applications (the third, a runnable one that is entered for the Configure panel, is built from the fixture as is): "Brief Studio" (one team slot whose
// default is Codex App Server, no settings) and "Lead Radar" (one team slot, and settings: sites to search and a required
// Tavily key). A probe-owned Nuxt dev server serves Studio and headless Chromium (owner credential on every request, as the
// desktop does) opens them at 1280x800, in English and in Chinese.
//
// LIMIT, stated plainly: this sandbox has no Codex account, and a node without the Codex CLI does not report a signed-out Codex
// the way a node with the CLI does. So the probe rewrites ONE response, `GET .../execution-resource-configurations`:
//   - Brief Studio, no saved choice: the shape the server's own red-to-green e2e proves a node returns for a signed-out Codex
//     (`HOST_REQUIREMENT_MISSING`, `HOST_CAPABILITY` issues with `cause: SIGN_IN_REQUIRED`);
//   - Brief Studio, step 4: the shape of a saved shared team that was deleted later (`SAVED_RESOURCE_UNAVAILABLE`, no baseline);
//   - Lead Radar, always: runnable, as it is for a user whose Codex works (Ryan's case, AC-021).
// Everything else (the page, the saves, the node's answers to the saves) is real. The server side of the signed-out state is
// evidenced by the server e2e, not by this probe.
//
//   1. Brief Studio, signed-out default: the page opens (never an error page); under Agents, one plain notice (title, one
//      problem line, what it affects, the fixes, "Check again") with no identifier, code or server sentence, in English and
//      Chinese; no raw issue box in the agent card; Enter is disabled with the plain reason under it. With one agent change
//      unsaved, "Check again" (the account signed in: the rewrite off) takes the node's new reading and keeps the change.
//   2. Brief Studio, another choice: another runtime and a model, "Save" stores the choice on the node (read back through REST).
//   3. Lead Radar, Ryan's case (AC-021, SR-008): from the top of the page, scroll only as far as the Reddit checkbox needs to be
//      visible, tick it, scroll no further, and capture that one view: it must show Enter disabled with "Save or cancel your
//      changes first." under it AND the Settings section's Save and Cancel row. When it does not, the probe records a FINDING
//      (printed, in result.json, with the screenshot) instead of failing; the layout is not changed. Save then enables Enter.
//      `--lead-radar-package=<folder with applications/lead-radar>` imports the real Lead Radar 1.0.0 package (its agent slot and
//      five settings) instead of the stand-in built from the configuration fixture.
//   4. A saved choice that no longer works (rewritten response): the agent line, the notice and the reason under Enter say it in
//      plain words, no identifier and no server sentence, and the team shows no "Loading current team members" line.
//   5. AC-031 (SR-009): the Save/Cancel row of a part with unsaved changes stays at the bottom of the view inside its own part:
//      an agent card taller than the view, Lead Radar's agent card and Settings both with changes (the rows never overlap), and the
//      Configure side panel of an entered application. Each is scanned top to bottom: sticky, inside its part, in view while its
//      part is on screen. (A smaller window height makes the card or the panel taller than the view; the height is recorded.)
//
// Prerequisites: `pnpm -C autobyteus-server-ts build` (this worktree), a Chromium (see --browser-executable).
// Run: `pnpm -C autobyteus-web test:e2e:application-setup-without-default-runtime -- --output-dir=<new folder>`.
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
const outputDir = path.resolve(arg('output-dir', path.join(webDir, 'test-results/application-setup-without-default-runtime', new Date().toISOString().replace(/[:.]/g, '-'))));
const executablePath = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH)
  || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const timeoutMs = Number(arg('timeout-ms', '180000'));
const leadRadarPackage = arg('lead-radar-package', null);
/** Lead Radar as the probe imports it: the real 1.0.0 package when given (an agent slot, its sites field is `platforms`), else a stand-in. */
const radar = leadRadarPackage
  ? { localId: 'lead-radar', slotKey: 'leadFinder', sitesKey: 'platforms', resetSites: { key: 'platforms', action: 'SET_VALUE', value: ['hackernews'] }, storedAfterTick: ['reddit', 'hackernews'] }
  : { localId: 'lead-radar-probe', slotKey: 'probeTeam', sitesKey: 'sites', resetSites: { key: 'sites', action: 'CLEAR' }, storedAfterTick: ['reddit'] };
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', findings: [], failures: [], leadRadarPackage: leadRadarPackage ?? 'stand-in from the configuration fixture', platform: `${process.platform}-${process.arch}`, node: process.version, browserExecutable: executablePath || 'playwright-default', cases: {}, error: null };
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

// Written out from the requirements (TXT-*), not read from the catalogs under test.
const TEXTS = {
  en: {
    title: "Brief Studio can't run yet",
    problem: "Brief Studio is set to use Codex App Server, which isn't signed in on this computer.",
    reason: "Can't run yet: Codex App Server isn't signed in.",
    chooseFix: 'Choose another runtime or model below (for example Claude, a model with an API key, or a local model), then press Save.',
    checkAgain: 'Check again',
    saveOrCancel: 'Save or cancel your changes first.',
    staleName: 'Your earlier choice', staleTag: "isn't available any more", useApp: "Use the app's team",
    staleProblem: 'Your saved choice for Brief Studio team no longer works with this version of Brief Studio.',
    staleReason: "Can't run yet: the saved choice no longer works.",
    staleFix: 'Press Reset to defaults, or choose again and press Save.',
  },
  'zh-CN': {
    title: 'Brief Studio 暂时还不能运行',
    problem: 'Brief Studio 设置为使用 Codex App Server，但这台电脑上的 Codex App Server 尚未登录。',
    reason: '暂时还不能运行：Codex App Server 尚未登录。',
    chooseFix: '在下方选择其他运行时或模型（例如 Claude、使用 API 密钥的模型或本地模型），然后点击“保存”。',
    checkAgain: '重新检查',
    saveOrCancel: '请先保存或取消你的更改。',
    staleName: '你之前的选择', staleTag: '已不可用', useApp: '使用应用的团队',
    staleProblem: '你为 Brief Studio team 保存的选择已不适用于当前版本的 Brief Studio。',
    staleReason: '暂时还不能运行：保存的选择已失效。',
    staleFix: '点击“恢复默认”，或重新选择后点击“保存”。',
  },
};
const IDENTIFIERS = /RUNTIME_AUTHENTICATION_UNAVAILABLE|HOST_CAPABILITY|HOST_REQUIREMENT_MISSING|HOST_OVERRIDE|SAVED_RESOURCE_UNAVAILABLE|SIGN_IN_REQUIRED|codex_app_server|PACKAGE_AGENT_DEFAULT|application-local:|deleted-team-42|was not found|no logged-in account|AGENT_TEAM/;
const LEAD_RADAR_TAVILY = 'dummy-lead-radar-key-0001';
const VIEWPORT = { width: 1280, height: 800 };

let ownedRoot, backend, frontend, browser, currentPage;
await fs.mkdir(outputDir, { recursive: true });
try {
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build');
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'application-setup-without-default-runtime-'));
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

  // Brief Studio: one team slot defaulting to Codex App Server, no settings. Lead Radar: one team slot and settings.
  const briefStudio = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package-brief'), applicationId: 'brief-studio-probe', runtimeKind: 'codex_app_server', model: 'gpt-5.5' });
  const briefManifest = JSON.parse(await fs.readFile(briefStudio.manifestPath, 'utf8'));
  briefManifest.name = 'Brief Studio';
  delete briefManifest.configurationFields;
  briefManifest.executionResourceSlots[0].name = 'Brief Studio team';
  briefManifest.executionResourceSlots[0].required = true;
  await fs.writeFile(briefStudio.manifestPath, `${JSON.stringify(briefManifest, null, 2)}\n`);

  let radarPackageRoot = leadRadarPackage ? path.resolve(leadRadarPackage) : null;
  if (!radarPackageRoot) {
    const standIn = buildConfigurationProbePackage({
      destination: path.join(ownedRoot, 'package-radar'), applicationId: 'lead-radar-probe',
      fields: [
        { key: 'sites', label: 'Sites to search', kind: 'multiChoice', default: [], options: [{ value: 'reddit', label: 'Reddit' }, { value: 'hackernews', label: 'Hacker News' }] },
        { key: 'tavilyApiKey', label: 'Tavily API key', kind: 'secret', required: true },
      ],
    });
    const radarManifest = JSON.parse(await fs.readFile(standIn.manifestPath, 'utf8'));
    radarManifest.name = 'Lead Radar';
    radarManifest.executionResourceSlots[0].name = 'Lead Radar team';
    radarManifest.executionResourceSlots[0].required = true;
    await fs.writeFile(standIn.manifestPath, `${JSON.stringify(radarManifest, null, 2)}\n`);
    radarPackageRoot = standIn.packageRoot;
  }

  await run('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'], root, backendEnv, path.join(outputDir, 'migrate.log'));
  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot],
    serverDir, withNodeCredential(backendEnv), path.join(outputDir, 'backend.log'));
  await waitFor('backend health', async () => {
    if (exited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetch(`${backendUrl}/rest/health`).then(r => r.ok).catch(() => false);
  });
  const graphql = async (query, variables) => (await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json()).data;
  // A third application for the Configure panel (AC-031): the fixture's own default slot, which this node can run, so it can be entered.
  const configureApp = buildConfigurationProbePackage({ destination: path.join(ownedRoot, 'package-configure'), applicationId: 'configure-panel-probe' });
  for (const packageRoot of [briefStudio.packageRoot, radarPackageRoot, configureApp.packageRoot]) {
    await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
  }
  const listed = (await graphql('{ listApplications { id localApplicationId } }')).listApplications;
  const briefId = listed.find(app => app.localApplicationId === 'brief-studio-probe')?.id;
  const radarId = listed.find(app => app.localApplicationId === radar.localId)?.id;
  const configureId = listed.find(app => app.localApplicationId === 'configure-panel-probe')?.id;
  assert(briefId && radarId && configureId, 'the three applications are listed');
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  const launchView = async id => (await rest('GET', `/applications/${encodeURIComponent(id)}/execution-resource-configurations`)).body;
  const settingsView = async id => (await rest('GET', `/applications/${encodeURIComponent(id)}/configuration`)).body;
  // Lead Radar starts "settings complete": its required Tavily key is saved (a dummy), as a user would have done before.
  const keySaved = await rest('PUT', `/applications/${encodeURIComponent(radarId)}/configuration`, { changes: [{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: LEAD_RADAR_TAVILY }] });
  assert(keySaved.status === 200, `the Tavily key is saved: ${keySaved.status}`);
  const realBrief = await launchView(briefId);
  assert(realBrief.slots.length === 1 && realBrief.slots[0].slot.slotKey === 'probeTeam', 'Brief Studio has its one team slot');
  evidence.nodeReadinessOfBriefStudioWithoutRewrite = realBrief.readiness.status;

  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => {
    if (exited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetch(`${frontendUrl}/applications`).then(r => r.ok).catch(() => false);
  });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const test = id => `[data-testid="${id}"]`;

  /** Brief Studio's rewritten response: Codex signed out while the slot has no saved choice. */
  const signedOut = { on: true };
  /** The other rewritten shape: the slot's saved choice is a shared team that was deleted later. */
  const stale = { on: false, message: "Agent team definition 'deleted-team-42' was not found." };
  const installRewrite = async page => {
    await page.route(/\/rest\/applications\/[^/]+\/execution-resource-configurations$/, async route => {
      if (route.request().method() !== 'GET') return route.continue();
      const response = await route.fetch();
      const body = await response.json();
      const target = body.slots.find(view => view.slot.slotKey === 'probeTeam');
      const forApp = id => route.request().url().includes(`/applications/${encodeURIComponent(id)}/`);
      if (forApp(radarId)) {
        for (const view of body.slots) view.issues = [];
        body.readiness = { status: 'RUNNABLE', issues: [] };
      } else if (!forApp(briefId)) {
        // the Configure panel's application: the node's own answer
      } else if (stale.on && target) {
        const issue = { severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE', slotKey: 'probeTeam', memberAddress: null, message: stale.message };
        Object.assign(target, {
          savedOverride: { executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: 'deleted-team-42' }, launchOverride: null },
          savedOverrideState: 'INVALID', selectedResourceBaseline: null, effectiveConfiguration: null, canResetToPackageDefaults: true, issues: [issue],
        });
        body.readiness = { status: 'HOST_REQUIREMENT_MISSING', issues: [issue] };
      } else if (signedOut.on && target && !target.savedOverride) {
        const issues = ['/', '/probe'].map(memberAddress => ({
          severity: 'blocking', scope: 'HOST_CAPABILITY', code: 'RUNTIME_AUTHENTICATION_UNAVAILABLE', slotKey: 'probeTeam', memberAddress,
          message: 'Codex App Server authentication is unavailable: no logged-in account.',
          cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' },
        }));
        body.readiness = { status: 'HOST_REQUIREMENT_MISSING', issues };
        target.issues = issues;
      }
      return route.fulfill({ response, json: body });
    });
  };
  /** One reading of each named part and its Save/Cancel row per scroll position, top to bottom (AC-031). */
  const scanRows = (page, scrollerSelector, parts) => page.evaluate(async ({ scrollerSelector, parts }) => {
    const scroller = document.querySelector(scrollerSelector);
    const box = element => { const rect = element.getBoundingClientRect(); return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) }; };
    const max = scroller.scrollHeight - scroller.clientHeight;
    const readings = [];
    for (let top = 0; ; top += 120) {
      scroller.scrollTop = Math.min(top, max);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      readings.push({
        scrollTop: Math.round(scroller.scrollTop), view: box(scroller),
        parts: parts.map(part => {
          const partElement = document.querySelector(part.part);
          const rowElement = partElement?.querySelector(part.row);
          if (!rowElement) return { name: part.name, row: null };
          // The highest a sticky row can sit: the top of its containing block's content box plus its own top margin.
          const block = rowElement.parentElement;
          const blockStyle = getComputedStyle(block);
          const highestRowTop = Math.round(block.getBoundingClientRect().top + parseFloat(blockStyle.borderTopWidth) + parseFloat(blockStyle.paddingTop) + parseFloat(getComputedStyle(rowElement).marginTop));
          return { name: part.name, part: box(partElement), row: box(rowElement), highestRowTop, position: getComputedStyle(rowElement).position };
        }),
      });
      if (top >= max) break;
    }
    scroller.scrollTop = 0;
    return { scrollable: max > 0, readings };
  }, { scrollerSelector, parts });
  /** What must hold at every scroll position: pinned (sticky), inside its own part, in view while there is room, never over another row. */
  const rowProblems = (scan, label) => {
    const problems = [];
    for (const { scrollTop, view, parts } of scan.readings) {
      const present = parts.filter(part => part.row);
      for (const part of present) {
        if (part.position !== 'sticky') problems.push(`${label}: the ${part.name} row is ${part.position}, not sticky (scroll ${scrollTop})`);
        if (part.row.top < part.part.top - 1 || part.row.bottom > part.part.bottom + 1) problems.push(`${label}: the ${part.name} row leaves its own part at scroll ${scrollTop}: ${JSON.stringify(part)}`);
        const onScreen = part.part.bottom > view.top && part.part.top < view.bottom;
        // Room to show the whole row: sticky cannot lift it above its containing block's content box (the part's top padding
        // and the row's own margin), so a part that only peeks into the view has no room yet.
        const roomForRow = part.highestRowTop + (part.row.bottom - part.row.top) <= view.bottom;
        if (onScreen && roomForRow && part.row.bottom > view.bottom + 1) problems.push(`${label}: the ${part.name} row is below the view at scroll ${scrollTop}: ${JSON.stringify({ view, ...part })}`);
      }
      for (let first = 0; first < present.length; first++) for (let second = first + 1; second < present.length; second++) {
        if (present[first].row.top < present[second].row.bottom && present[second].row.top < present[first].row.bottom) problems.push(`${label}: the ${present[first].name} and ${present[second].name} rows overlap at scroll ${scrollTop}`);
      }
    }
    return problems;
  };
  /** At some scroll position the part reaches below the view and its row is in the view, well above the end of the part where it would sit unpinned. */
  const pinnedAt = (scan, name) => scan.readings.find(({ view, parts }) => {
    const part = parts.find(entry => entry.name === name);
    return part?.row && part.part.bottom > view.bottom && part.row.top >= view.top && part.row.bottom <= view.bottom && part.part.bottom - part.row.bottom > 30;
  })?.scrollTop ?? null;
  const AGENT_PART = { name: 'agent', part: '[data-testid="application-launch-setup-slot"]', row: '[data-testid="application-launch-setup-slot-actions"]' };
  const SETTINGS_PART = { name: 'settings', part: '[data-testid="application-configuration-section"]', row: '[data-testid="application-configuration-actions"]' };
  const PAGE_SCROLLER = '[data-testid="application-setup-phase"]';
  const shot = (page, locale, name) => page.screenshot({ path: path.join(outputDir, `application-setup-without-default-runtime-${locale}-${name}.png`) });

  for (const locale of ['en', 'zh-CN']) {
    const text = TEXTS[locale];
    const context = await browser.newContext({ viewport: VIEWPORT, locale: locale === 'en' ? 'en-US' : 'zh-CN' });
    await attachToBrowserContext(context);
    await context.addInitScript(mode => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', mode); }, locale);
    const page = currentPage = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await installRewrite(page);
    const record = (evidence.cases[locale] = {});
    signedOut.on = true;
    stale.on = false;
    // (the node keeps what the English run saved; start each language from a node without a saved choice)
    await rest('DELETE', `/applications/${encodeURIComponent(briefId)}/execution-resource-configurations/probeTeam`);
    await rest('PUT', `/applications/${encodeURIComponent(radarId)}/configuration`, { changes: [radar.resetSites] });
    const notice = page.locator(test('application-launch-readiness-notice'));
    const enter = page.locator(test('application-page-enter'));
    const entryReason = page.locator(test('application-page-entry-reason'));
    const checkAgain = page.locator(test('application-launch-readiness-check-again'));
    const open = async id => {
      await page.goto(`${frontendUrl}/applications/${encodeURIComponent(id)}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      await page.waitForSelector(test('application-launch-setup-panel'), { timeout: timeoutMs });
    };

    // 1. Brief Studio, signed-out default
    await open(briefId);
    await waitFor(`${locale} the notice`, async () => (await notice.count()) > 0);
    assert(await page.locator(test('application-launch-setup-load-error')).count() === 0 && await page.getByText(/Unable to load|Couldn't load/).count() === 0, `${locale}: no error page`);
    assert((await page.locator(test('application-launch-readiness-title')).innerText()).trim() === text.title, `${locale} notice title`);
    const problems = (await page.locator(test('application-launch-readiness-problem')).allInnerTexts()).map(row => row.trim());
    assert(JSON.stringify(problems) === JSON.stringify([text.problem]), `${locale} notice problems: ${JSON.stringify(problems)}`);
    const noticeText = await notice.innerText();
    assert(!IDENTIFIERS.test(noticeText), `${locale} the notice shows no identifier or code: ${noticeText}`);
    assert(noticeText.includes(text.chooseFix) && noticeText.includes(text.checkAgain), `${locale} the notice offers choosing another and Check again`);
    assert(await page.locator(test('application-launch-slot-issues')).count() === 0, `${locale} no raw issue box in the agent card`);
    const pageText = await page.locator(test('application-launch-setup-panel')).innerText();
    assert(!IDENTIFIERS.test(pageText), `${locale} the Agents section shows no identifier or server sentence: ${pageText}`);
    assert((await entryReason.innerText()).trim() === text.reason, `${locale} the reason under Enter: ${await entryReason.innerText()}`);
    assert(await enter.isDisabled(), `${locale} Enter is disabled`);
    await shot(page, locale, 'brief-studio-notice');
    record.notice = { title: text.title, problems, reasonUnderEnter: (await entryReason.innerText()).trim() };

    // an unsaved change, then the account is signed in (the rewrite off) and "Check again": the node's reading is taken, the change stays
    const runtimeSelect = page.locator(`${test('application-launch-setup-slot')} select`).first();
    const otherRuntime = await runtimeSelect.evaluate(select => [...select.options].find(option => option.value && option.value !== 'codex_app_server' && !option.disabled)?.value ?? null);
    assert(otherRuntime, `${locale} the page offers another runtime`);
    await runtimeSelect.selectOption(otherRuntime);
    await waitFor(`${locale} the agent's Save and Cancel appear`, async () => (await page.locator(test('application-launch-setup-save-probeTeam')).count()) === 1);
    signedOut.on = false;
    await checkAgain.click();
    await waitFor(`${locale} Check again finished`, async () => (await checkAgain.count()) === 0 || (await checkAgain.innerText()).trim() === text.checkAgain);
    await sleep(500);
    assert(await runtimeSelect.inputValue() === otherRuntime, `${locale} Check again keeps the unsaved runtime`);
    assert(await page.locator(test('application-launch-setup-save-probeTeam')).count() === 1, `${locale} Check again keeps the agent's Save and Cancel`);
    const afterCheck = (await notice.count()) ? await notice.innerText() : '';
    assert(!IDENTIFIERS.test(afterCheck), `${locale} the notice after Check again is plain: ${afterCheck}`);
    await shot(page, locale, 'brief-studio-after-check-again');
    record.checkAgain = { unsavedRuntimeKept: otherRuntime, noticeAfter: afterCheck.replace(/\s+/g, ' ').slice(0, 300) };
    signedOut.on = true;

    // 2. Brief Studio, another choice: reopen, pick another runtime and a model of it, Save stores it on the node
    await open(briefId);
    await waitFor(`${locale} the notice again`, async () => (await notice.count()) > 0);
    await runtimeSelect.selectOption(otherRuntime);
    const pickedModel = await waitFor(`${locale} a model of the other runtime`, async () => page.evaluate(async () => {
      const trigger = document.querySelector('[data-testid="application-launch-setup-slot"] button[aria-haspopup="listbox"]');
      if (!trigger || trigger.disabled) return null;
      trigger.click();
      await new Promise(resolve => setTimeout(resolve, 600));
      const option = document.querySelector('[role="option"]');
      if (!option) return null;
      const label = option.textContent.trim();
      option.click();
      return label;
    }));
    const save = page.locator(test('application-launch-setup-save-probeTeam'));
    await waitFor(`${locale} Save is possible`, async () => (await save.count()) === 1 && await save.isEnabled());
    await shot(page, locale, 'brief-studio-changed');
    await save.click();
    await waitFor(`${locale} the node stores the choice`, async () => (await launchView(briefId)).slots[0].savedOverride !== null);
    const stored = (await launchView(briefId)).slots[0].savedOverride;
    assert(stored.launchOverride?.kind === 'AGENT_TEAM' && stored.launchOverride.defaults?.runtimeKind === otherRuntime, `${locale} the node stored the other runtime: ${JSON.stringify(stored.launchOverride).slice(0, 300)}`);
    assert(await page.locator(test('application-immersive-phase')).count() === 0, `${locale} Save never enters`);
    await sleep(500);
    await shot(page, locale, 'brief-studio-saved');
    record.anotherChoice = { runtime: otherRuntime, modelPicked: pickedModel, stored: { runtimeKind: stored.launchOverride.defaults.runtimeKind, model: stored.launchOverride.defaults.llmModelIdentifier ?? null } };

    // 3. Lead Radar, Ryan's case (AC-021, SR-008): from the top, scroll only as far as the Reddit checkbox needs, tick it, scroll no
    //    further, and look at that one view: Enter disabled with its reason AND the Settings Save/Cancel row.
    await open(radarId);
    await page.waitForSelector(test('application-configuration-section'), { timeout: timeoutMs });
    assert(await notice.count() === 0, `${locale} Lead Radar (runnable) has no notice`);
    await waitFor(`${locale} Lead Radar's Enter is open`, async () => !(await enter.isDisabled()));
    const reddit = page.locator(`[data-testid="application-configuration-field-${radar.sitesKey}"] input[type="checkbox"]`).first();
    const scrollPositions = () => page.evaluate(() => {
      const positions = [['window', window.scrollY]];
      for (const element of document.querySelectorAll('*')) if (element.scrollTop > 0) positions.push([element.getAttribute('data-testid') || element.tagName, element.scrollTop]);
      return positions;
    });
    await page.evaluate(() => { window.scrollTo(0, 0); for (const element of document.querySelectorAll('*')) if (element.scrollTop > 0) element.scrollTop = 0; });
    await sleep(300);
    await reddit.evaluate(element => element.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    await sleep(300);
    const scrollBefore = await scrollPositions();
    const redditBox = await reddit.boundingBox();
    const sectionBefore = await page.locator(test('application-configuration-section')).boundingBox();
    assert(redditBox && redditBox.y >= 0 && redditBox.y + redditBox.height <= VIEWPORT.height, `${locale} the Reddit checkbox is visible before ticking: ${JSON.stringify(redditBox)}`);
    await page.mouse.click(redditBox.x + redditBox.width / 2, redditBox.y + redditBox.height / 2);
    const actions = page.locator(test('application-configuration-actions'));
    await waitFor(`${locale} the Settings Save and Cancel row`, async () => (await actions.count()) === 1);
    await sleep(300);
    const scrollAfter = await scrollPositions();
    assert(JSON.stringify(scrollAfter) === JSON.stringify(scrollBefore), `${locale} ticking did not scroll the page: ${JSON.stringify(scrollBefore)} then ${JSON.stringify(scrollAfter)}`);
    /** In this one view: inside the window and not covered by anything else at its centre. */
    const inThisView = locator => locator.evaluate(element => {
      const box = element.getBoundingClientRect();
      const inside = box.width > 0 && box.height > 0 && box.top >= 0 && box.bottom <= window.innerHeight && box.left >= 0 && box.right <= window.innerWidth;
      const hit = inside ? document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) : null;
      return { inside, uncovered: Boolean(hit && element.contains(hit)), top: Math.round(box.top), bottom: Math.round(box.bottom) };
    });
    const oneView = {
      reddit: await inThisView(reddit),
      enter: await inThisView(enter),
      reasonUnderEnter: await inThisView(entryReason),
      saveAndCancelRow: await inThisView(actions),
      enterDisabled: await enter.isDisabled(),
      reasonText: (await entryReason.count()) ? (await entryReason.innerText()).trim() : null,
      scrolledTo: scrollAfter,
      redditBeforeTick: { top: Math.round(redditBox.y), bottom: Math.round(redditBox.y + redditBox.height) },
      settingsSectionTopBeforeAndAfter: [Math.round(sectionBefore.y), Math.round((await page.locator(test('application-configuration-section')).boundingBox()).y)],
    };
    await shot(page, locale, 'lead-radar-ryan-case-one-view');
    const seen = ['enter', 'reasonUnderEnter', 'saveAndCancelRow'].every(name => oneView[name].inside && oneView[name].uncovered);
    const reasonOk = oneView.enterDisabled && oneView.reasonText === text.saveOrCancel;
    assert(reasonOk, `${locale} AC-021: after ticking, Enter is disabled with "${text.saveOrCancel}" under it: ${JSON.stringify(oneView)}`);
    if (!seen) {
      const finding = `${locale} AC-021: after ticking Reddit with no further scrolling, Enter, its reason and the Settings Save/Cancel row are NOT all in the one 1280x800 view: ${JSON.stringify(oneView)}`;
      evidence.findings.push(finding);
      process.stdout.write(`FINDING ${finding}\n`);
    }
    await page.locator(test('application-configuration-save')).click();
    await waitFor(`${locale} Enter enables after the save`, async () => !(await enter.isDisabled()));
    const storedSites = (await settingsView(radarId)).fields.find(entry => entry.field.key === radar.sitesKey).state.value;
    assert(JSON.stringify([...storedSites].sort()) === JSON.stringify([...radar.storedAfterTick].sort()), `${locale} the node stored the ticked site: ${JSON.stringify(storedSites)}`);
    await sleep(300);
    await shot(page, locale, 'lead-radar-saved-enter-open');
    record.leadRadarRyanCase = { oneViewShowsEnterReasonAndSaveCancelRow: seen, oneView, afterSave: 'Enter enabled', storedSites };

    // 4. a saved choice that no longer works (the rewrite shows the node's answer for a shared team deleted after it was saved)
    stale.on = true;
    await open(briefId);
    await page.waitForSelector(test('application-slot-resource-tag'), { timeout: timeoutMs });
    const card = page.locator(test('application-launch-setup-slot'));
    const cardText = await card.innerText();
    assert(!IDENTIFIERS.test(cardText), `${locale} the agent card shows no identifier or server sentence: ${cardText}`);
    assert(await page.locator(test('application-selection-preview-error')).count() === 0, `${locale} the agent line says it once: no second line under it`);
    const line = (await page.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' ');
    assert(line.includes(text.staleName) && line.includes(text.staleTag) && line.includes(text.useApp), `${locale} the agent line is plain: ${line}`);
    assert(await page.locator(test('application-team-members-loading')).count() === 0, `${locale} no "Loading current team members" line for a team that cannot be used`);
    assert((await page.locator(test('application-launch-readiness-problem')).first().innerText()).trim() === text.staleProblem, `${locale} the notice's problem`);
    assert((await notice.innerText()).includes(text.staleFix), `${locale} the notice's fix`);
    assert((await entryReason.innerText()).trim() === text.staleReason, `${locale} the reason under Enter: ${await entryReason.innerText()}`);
    assert(!IDENTIFIERS.test(await page.locator(test('application-setup-phase')).innerText()), `${locale} the page shows no identifier or server sentence`);
    await page.evaluate(() => document.querySelector('[data-testid="application-launch-setup-slot"]')?.scrollIntoView({ block: 'center' }));
    await sleep(500);
    await shot(page, locale, 'brief-studio-stale-choice');
    record.staleSavedChoice = { secondLine: 'none', name: text.staleName, tag: text.staleTag, reasonUnderEnter: text.staleReason, noLoadingLine: true };
    stale.on = false;

    // 5. AC-031 (SR-009): the Save/Cancel row of a part with unsaved changes stays at the bottom of the view inside its own part
    const ac031 = record.ac031 = {};
    //  a. an agent card taller than the view: Brief Studio's team with its members open and a runtime change
    await rest('DELETE', `/applications/${encodeURIComponent(briefId)}/execution-resource-configurations/probeTeam`);
    await open(briefId);
    await waitFor(`${locale} the notice for AC-031`, async () => (await notice.count()) > 0);
    await runtimeSelect.selectOption(otherRuntime);
    await page.locator(`${test('application-launch-setup-slot')} details`).first().evaluate(details => { details.open = true; });
    await page.locator(test('application-launch-setup-slot-actions')).waitFor({ timeout: timeoutMs });
    const cardHeight = await page.locator(test('application-launch-setup-slot')).evaluate(card => Math.round(card.getBoundingClientRect().height));
    const shortHeight = Math.max(420, Math.min(VIEWPORT.height, cardHeight - 120));
    await page.setViewportSize({ width: VIEWPORT.width, height: shortHeight });
    await sleep(400);
    const agentScan = await scanRows(page, PAGE_SCROLLER, [AGENT_PART]);
    assert(agentScan.scrollable, `${locale} AC-031 the agent card page scrolls at ${shortHeight}px`);
    const agentProblems = rowProblems(agentScan, `${locale} AC-031 agent card`);
    const agentPinnedAt = pinnedAt(agentScan, 'agent');
    assert(agentPinnedAt !== null, `${locale} AC-031 the agent row is pinned to the bottom of the view while its place is below: ${JSON.stringify(agentScan.readings)}`);
    await page.evaluate(([selector, top]) => { document.querySelector(selector).scrollTop = top; }, [PAGE_SCROLLER, agentPinnedAt]);
    await sleep(300);
    await shot(page, locale, 'ac031-agent-card-taller-than-the-view');
    ac031.agentCard = { cardHeight, viewHeight: shortHeight, problems: agentProblems };
    await page.setViewportSize(VIEWPORT);
    await sleep(300);
    await page.locator(test('application-launch-setup-reset-probeTeam')).click();
    //  b. Lead Radar: the agent card and Settings both changed: the two rows never overlap
    await open(radarId);
    await page.waitForSelector(test('application-configuration-section'), { timeout: timeoutMs });
    const radarRuntime = page.locator(`${test('application-launch-setup-slot')} select`).first();
    await radarRuntime.selectOption(await radarRuntime.evaluate(select => [...select.options].find(option => option.value && !option.disabled && option.value !== select.value)?.value));
    await page.locator(`[data-testid="application-configuration-field-${radar.sitesKey}"] input[type="checkbox"]`).first().click();
    await page.locator(test('application-launch-setup-slot-actions')).waitFor({ timeout: timeoutMs });
    await page.locator(test('application-configuration-actions')).waitFor({ timeout: timeoutMs });
    await sleep(300);
    const bothScan = await scanRows(page, PAGE_SCROLLER, [AGENT_PART, SETTINGS_PART]);
    ac031.twoParts = { scrollable: bothScan.scrollable, problems: rowProblems(bothScan, `${locale} AC-031 two parts`) };
    await page.evaluate(selector => { document.querySelector(selector).scrollTop = 200; }, PAGE_SCROLLER);
    await sleep(300);
    await shot(page, locale, 'ac031-lead-radar-two-changed-parts');
    await page.locator(test('application-configuration-reset')).click();
    await page.locator(test(`application-launch-setup-reset-${radar.slotKey}`)).click();
    //  c. the Configure side panel of an entered application, with a changed setting
    await open(configureId);
    await waitFor(`${locale} the Configure panel's application can be entered`, async () => !(await enter.isDisabled()));
    await enter.click();
    // Configure is in the ⋯ menu of the entered application's running row (autobyteus-749 REQ-002; it was 732's bar menu).
    await page.waitForSelector(test('application-controls-menu-button-row'), { timeout: timeoutMs });
    await page.locator(test('application-controls-menu-button-row')).click();
    await page.locator(test('application-controls-configure')).click();
    const panel = test('application-configure-panel');
    await page.waitForSelector(`${panel} ${test('application-configuration-section')}`, { timeout: timeoutMs });
    await page.setViewportSize({ width: VIEWPORT.width, height: 520 });
    await sleep(400);
    await page.locator(`${panel} #application-configuration-greeting`).fill('changed in the panel');
    await page.locator(`${panel} ${test('application-configuration-actions')}`).waitFor({ timeout: timeoutMs });
    const panelScan = await scanRows(page, `${panel} .overflow-y-auto`, [SETTINGS_PART]);
    assert(panelScan.scrollable, `${locale} AC-031 the Configure panel scrolls at 520px`);
    const panelProblems = rowProblems(panelScan, `${locale} AC-031 Configure panel`);
    const panelPinnedAt = pinnedAt(panelScan, 'settings');
    assert(panelPinnedAt !== null, `${locale} AC-031 the Settings row is pinned to the bottom of the Configure panel while its place is below: ${JSON.stringify(panelScan.readings)}`);
    await page.evaluate(([selector, top]) => { document.querySelector(selector).scrollTop = top; }, [`${panel} .overflow-y-auto`, panelPinnedAt]);
    await sleep(300);
    await shot(page, locale, 'ac031-configure-panel');
    ac031.configurePanel = { viewHeight: 520, problems: panelProblems };
    await page.setViewportSize(VIEWPORT);
    for (const [name, found] of Object.entries(ac031)) evidence.failures.push(...found.problems.slice(0, 3).map(problem => `${name}: ${problem}`));

    record.pageErrors = errors.map(message => message.slice(0, 160));
    await context.close();
  }
  assert(evidence.failures.length === 0, `AC-031: ${evidence.failures.join(' | ')}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${evidence.error}\n`);
  await currentPage?.screenshot({ path: path.join(outputDir, 'failure.png') }).catch(() => undefined);
} finally {
  if (browser) await browser.close().catch(() => undefined);
  await stop(frontend);
  await stop(backend);
  if (ownedRoot) await fs.rm(ownedRoot, { recursive: true, force: true }).catch(() => undefined);
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 2)));
  process.stdout.write(`${redactCredentials(JSON.stringify({ result: evidence.result, findings: evidence.findings, cases: evidence.cases, error: evidence.error }, null, 2))}\n`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}
