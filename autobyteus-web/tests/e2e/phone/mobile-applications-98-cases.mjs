// MSP-98-1 (autobyteus-98: AC-001, AC-005, AC-010; UC-001, UC-010). Save in an application's Configure on a paired phone,
// with a conversation that already exists.
// Run: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-98-1 --output-dir=<new folder>` after the server and
// mobile builds.
//
// Stack (owned by the case, removed at its end): one node (apps98) on the scripted AGY CLI with two models, one
// application built from the configuration fixture with a Team conversation started by its own backend, and a phone
// (headless Chrome, 390×844) paired through Phone Access.
//   - Save another model: the conversation switches, Configure stays and says so at the agent, in green;
//   - leaving then returns to the application;
//   - Save of the folder alone tells of no conversation and leaves at once, as before;
//   - the same Save on a phone set to Simplified Chinese.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildConfigurationProbePackage } from '../../../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const PHONE_HOST = '192.168.77.34';
const MODEL = 'gemini-3.8-flash-low';
const OTHER_MODEL = 'second-test-model';
const sel = id => `[data-testid="${id}"]`;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
/** The fixture's own page is static; an application the phone opens has to start the frontend SDK. */
const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: ({ rootElement }) => { rootElement.textContent = "Phone switch page"; } });
`;
const buildPage = async (applicationRoot, workDir) => {
  const esbuild = createRequire(path.join(repoRoot, 'autobyteus-application-devkit/package.json'))('esbuild');
  const entry = path.join(workDir, 'page-98.mjs');
  await fs.writeFile(entry, PAGE);
  await esbuild.build({ entryPoints: [entry], bundle: true, format: 'esm', outfile: path.join(applicationRoot, 'ui', 'app.js'), logLevel: 'silent',
    nodePaths: [path.join(repoRoot, 'autobyteus-application-devkit/node_modules'), path.join(repoRoot, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(repoRoot, 'autobyteus-application-frontend-sdk/dist') } });
  await fs.writeFile(path.join(applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Phone Switch</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>');
};

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`,
 *   `evidence`, `waitFor`, `assert`, `sleep`, `redact`.
 */
export const runMobileApplications98Cases = async ({ runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, waitFor, assert, sleep, redact }) => {
  await runCase('MSP-98-1', async () => {
    const hidePass = text => redact(String(text)).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');
    let node = null;
    let browser = null;
    try {
      node = await serverAt('apps98', await freePort(), { AGY_FAKE_EXTRA_MODELS: OTHER_MODEL });
      const nodeRoot = path.dirname(node.dataDir);
      const built = buildConfigurationProbePackage({ destination: path.join(nodeRoot, 'package-98'), applicationId: 'phone-switch' });
      await buildPage(built.applicationRoot, nodeRoot);
      const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
      await fs.writeFile(built.manifestPath, `${JSON.stringify({ ...manifest, name: 'Phone Switch' }, null, 2)}\n`);
      await node.gql('mutation($input: ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}', { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } });
      const applicationId = (await node.gql('query{listApplications{id localApplicationId}}')).listApplications.find(entry => entry.localApplicationId === 'phone-switch')?.id;
      assert(Boolean(applicationId), 'apps98: the application imported', applicationId);
      const base = `/applications/${encodeURIComponent(applicationId)}`;
      const ready = await node.rest('POST', `${base}/backend/ensure-ready`);
      assert(ready.status === 200, 'apps98: the application is ready', ready.status);

      // A Team conversation of the application, started by its own backend, with one answered turn.
      const pagePath = (await node.rest('GET', `${base}/page`)).body.pagePath;
      const launched = await node.rest('POST', `${pagePath}/backend/queries/launchProbeRun`, { input: { launchRequestId: 'msp-98-1', text: 'Phone switch starts' } });
      assert(launched.status === 200, 'apps98: the conversation started', launched.body);
      const { bindingId } = launched.body.result;
      const conversation = async () => (await node.rest('GET', `${pagePath}/agent-conversations/${encodeURIComponent(bindingId)}?version=2&member=%2Fprobe`)).body;
      await waitFor('the first turn to end', async () => {
        const read = await conversation();
        return read.working === false && read.entries.some(entry => entry.kind === 'AGENT_TEXT');
      }, 60_000);

      const origin = `http://${PHONE_HOST}:${node.port}`;
      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'apps98 Phone Access on', settings.status);
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: origin, serverName: 'Apps Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps98 pairing session', pairing.status);
      browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, timezoneId: 'UTC' };
      const watch = target => {
        target.setDefaultTimeout(30_000);
        target.on('console', message => {
          if (message.type() !== 'error') return;
          const favicon = /status of 401/.test(message.text()) && (message.location()?.url ?? '').endsWith('/favicon.ico');
          evidence.browserErrors.push({ case: 'MSP-98-1', line: hidePass(`apps98 phone console: ${message.text()}`), known: favicon });
        });
        target.on('pageerror', error => evidence.browserErrors.push({ case: 'MSP-98-1', line: hidePass(`apps98 pageerror ${error.message}`), known: false }));
      };
      const context = await browser.newContext({ ...phone, locale: 'en-US' });
      const page = await context.newPage();
      watch(page);
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
      await page.locator(sel('mobile-menu-button')).click({ timeout: 60_000 });
      await page.locator(sel('mobile-menu-applications')).click();
      await page.locator(sel(`mobile-application-row-${applicationId}`)).click();

      const openConfigure = async (on) => {
        await on.locator(`${sel('mobile-application-screen')}[data-state="open"]`).waitFor({ timeout: 90_000 });
        await on.locator(sel('mobile-application-menu-button')).click();
        await on.locator(sel('mobile-application-configure-item')).click();
        await on.locator(sel('mobile-application-slot-probeTeam')).waitFor();
        await on.locator(sel('mobile-run-model-select-toggle')).waitFor();
      };
      const chooseModel = async (on, name) => {
        await on.locator(sel('mobile-run-model-select-toggle')).click();
        const option = on.locator(sel('mobile-run-model-select-option')).filter({ hasText: name });
        await option.click({ timeout: 60_000 });
        await on.locator(sel('mobile-run-model-select-sheet')).waitFor({ state: 'detached', timeout: 10_000 });
      };
      const message = on => on.locator(sel('mobile-application-slot-message-probeTeam'));
      const facts = on => on.evaluate(() => {
        const root = document.querySelector('[data-testid="mobile-application-configure"]');
        const told = root?.querySelector('[data-testid="mobile-application-slot-message-probeTeam"]');
        return {
          open: Boolean(root), text: told?.textContent?.replace(/\s+/g, ' ').trim() ?? null, visible: Boolean(told?.checkVisibility()),
          colour: told ? (told.className.includes('amber') ? 'amber' : told.className.includes('emerald') ? 'green' : told.className) : null,
          saveBar: Boolean(root?.querySelector('[data-testid="mobile-application-configure-save-bar"]')),
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      /** Saves and waits for what the entry says, then reads the screen. */
      const save = async (on) => {
        await on.locator(sel('mobile-application-configure-save')).click();
        await message(on).waitFor({ timeout: 90_000 });
        await on.locator(sel('mobile-application-configure-save-bar')).waitFor({ state: 'detached', timeout: 30_000 });
        await message(on).scrollIntoViewIfNeeded();
        return facts(on);
      };

      // ---- Save another model ----
      await openConfigure(page);
      await chooseModel(page, 'Retiring test model');
      const saved = await save(page);
      await page.screenshot({ path: path.join(outputDir, 'MSP-98-1-saved.png') });
      assert(saved.open && saved.visible && saved.text === 'Saved. 1 conversation switched.' && saved.colour === 'green' && !saved.saveBar && saved.sideways <= 0,
        'AC-001/AC-010 Configure stays and says the one conversation switched', saved);
      const switched = (await conversation()).model;
      assert(switched.llmModelIdentifier === OTHER_MODEL, 'AC-001 the conversation is on the saved model', switched);
      await page.setViewportSize({ width: 360, height: 780 });
      await sleep(400);
      const narrow = await facts(page);
      await page.screenshot({ path: path.join(outputDir, 'MSP-98-1-saved-360.png') });
      assert(narrow.visible && narrow.sideways <= 0, 'the message is whole at 360 px, no sideways scroll', narrow);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator(sel('mobile-application-configure-back')).click();
      await page.locator(sel('mobile-application-configure')).waitFor({ state: 'detached', timeout: 20_000 });
      await page.locator(sel('mobile-application-menu-button')).waitFor();
      const afterBack = await page.locator(sel('mobile-application-title')).innerText();
      assert(afterBack.trim() === 'Phone Switch', 'leaving after the Save returns to the application', afterBack);

      // ---- Save of the folder alone: nothing to tell, so Configure leaves at once ----
      const folder = path.join(nodeRoot, 'phone-switch-folder');
      await fs.mkdir(folder, { recursive: true });
      await openConfigure(page);
      await page.locator(sel('mobile-application-folder-probeTeam-toggle')).click();
      await page.locator(sel('mobile-application-folder-path-probeTeam')).fill(folder);
      await page.locator(sel('mobile-application-folder-open-probeTeam')).click();
      await waitFor('the folder on its row', async () => (await page.locator(sel('mobile-application-folder-probeTeam-value')).innerText()).trim() === 'phone-switch-folder', 30_000);
      if (await page.locator(sel('mobile-application-folder-probeTeam-sheet')).count()) await page.keyboard.press('Escape');
      await page.locator(sel('mobile-application-folder-probeTeam-sheet')).waitFor({ state: 'detached', timeout: 10_000 });
      await page.locator(sel('mobile-application-configure-save')).click();
      await page.locator(sel('mobile-application-configure')).waitFor({ state: 'detached', timeout: 30_000 });
      const afterFolder = (await conversation()).model;
      assert(afterFolder.llmModelIdentifier === OTHER_MODEL, 'AC-005 a folder alone switches nothing', afterFolder);

      // ---- the same Save on a phone set to Simplified Chinese ----
      const chinese = await browser.newContext({ ...phone, locale: 'zh-CN', storageState: await context.storageState() });
      let zh;
      try {
        await chinese.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
        const other = await chinese.newPage();
        watch(other);
        await other.goto(`${origin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        await other.locator(sel('mobile-run-list')).waitFor();
        await other.locator(sel('mobile-menu-button')).click();
        await other.locator(sel('mobile-menu-applications')).click();
        await other.locator(sel(`mobile-application-row-${applicationId}`)).click();
        await openConfigure(other);
        await chooseModel(other, 'Gemini test');
        zh = await save(other);
        await other.screenshot({ path: path.join(outputDir, 'MSP-98-1-chinese.png') });
      } finally {
        await chinese.close();
      }
      assert(zh.open && zh.visible && zh.text === '已保存。1 个对话已切换。' && zh.colour === 'green' && zh.sideways <= 0, 'AC-010 the Simplified Chinese message', zh);
      const back = (await conversation()).model;
      assert(back.llmModelIdentifier === MODEL, 'AC-001 the conversation followed the second Save', back);
      return { saved, narrow360: narrow, afterBack, afterFolder: afterFolder.llmModelIdentifier, zh };
    } finally {
      await browser?.close().catch(() => undefined);
      await node?.stop();
    }
  });
};
