// MSP-1001-1 (autobyteus-1001: AC-008, AC-007, AC-010; UC-006, UC-007). A paired phone whose language is Chinese names
// each application in Chinese; the same phone in English shows the manifests' own names, as before.
// MSP-1003-1: the page itself starts in Chinese despite an English browser (AC-003).
// MSP-1029-1: the chat on a paired phone uses Chinese despite an English browser (autobyteus-1029 AC-001).
// Run: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1001-1,MSP-1003-1,MSP-1029-1 --output-dir=<new folder>` after the server and
// mobile builds.
//
// Stack (owned by the case, removed at its end): one node (apps1001) on the scripted AGY CLI with four applications
// built from the configuration fixture, and a phone (headless Chrome, 390×844) paired through Phone Access.
//   - Garden Planner (name and description in zh-CN) and Zebra Notes (zh-CN name only) run; Radar Probe is refused and
//     has a zh-CN name; Broken Probe is refused for its `translations`;
//   - the list in Chinese: rows by shown name, refused rows last; the opened application's screen heading (read by
//     screen readers: the bar itself reads "Applications") and the Configure screen's visible header; the
//     application's own page still reads the manifest's name;
//   - the list in English, with the same pairing: the manifests' names, ordered by them.
import { serveGardenChat } from '../helpers/garden-chat.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildConfigurationProbePackage } from '../../../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const PHONE_HOST = '192.168.77.35';
const sel = id => `[data-testid="${id}"]`;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
/** The fixture's own page is static; this one starts the frontend SDK and prints the name the page is told. */
const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: ({ rootElement, runtimeBootstrap }) => {
  rootElement.innerHTML = '<h1 id="own-name"></h1>';
  rootElement.querySelector("#own-name").textContent = runtimeBootstrap.application.name;
} });
`;
const APPLICATIONS = {
  'garden-planner': { name: 'Garden Planner', description: 'Plan your beds.', translations: { 'zh-CN': { name: '花园规划', description: '规划你的花圃。' } } },
  'zebra-notes': { name: 'Zebra Notes', description: 'Striped notes.', translations: { 'zh-CN': { name: '斑马笔记' } } },
  'radar-probe': { name: 'Radar Probe', description: 'Refused.', translations: { 'zh-CN': { name: '雷达探针' } } },
  'broken-probe': { name: 'Broken Probe', description: 'Refused.' },
};

const buildPackage = async (workDir, id, pageEntry) => {
  const built = buildConfigurationProbePackage({ destination: path.join(workDir, `package-${id}`), applicationId: id, fields: [] });
  const esbuild = createRequire(path.join(repoRoot, 'autobyteus-application-devkit/package.json'))('esbuild');
  const entry = pageEntry ?? path.join(workDir, 'page-1001.mjs');
  if (!pageEntry) await fs.writeFile(entry, PAGE);
  await esbuild.build({ entryPoints: [entry], bundle: true, format: 'esm', outfile: path.join(built.applicationRoot, 'ui', 'app.js'), logLevel: 'silent',
    nodePaths: [path.join(repoRoot, 'autobyteus-application-devkit/node_modules'), path.join(repoRoot, 'node_modules')],
    alias: { '@autobyteus/application-frontend-sdk': path.join(repoRoot, 'autobyteus-application-frontend-sdk/dist') } });
  await fs.writeFile(path.join(built.applicationRoot, 'ui', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Probe</title></head><body><main id="app"></main><script type="module" src="./app.js"></script></body></html>\n');
  const manifest = { ...JSON.parse(await fs.readFile(built.manifestPath, 'utf8')), ...APPLICATIONS[id] };
  await fs.writeFile(built.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { ...built, manifest };
};

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`,
 *   `evidence`, `waitFor`, `assert`, `redact`.
 */
export const runMobileApplications1001Cases = async ({ runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, waitFor, assert, redact }) => {
  await runCase('MSP-1001-1', () => openGarden('MSP-1001-1'));
  await runCase('MSP-1003-1', () => openGarden('MSP-1003-1'));

  await runCase('MSP-1029-1', () => openGarden('MSP-1029-1'));

  async function openGarden(caseId) {
    const bilingual = caseId !== 'MSP-1001-1';
    const nodeName = 'apps' + caseId.split('-')[1];
    const hidePass = text => redact(String(text)).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');
    let node = null;
    let browser = null;
    try {
      node = await serverAt(nodeName, await freePort());
      const workDir = path.dirname(node.dataDir);
      const entry = bilingual ? fileURLToPath(new URL('../helpers/bilingual-application-page.mjs', import.meta.url)) : undefined;
      const packages = {};
      for (const id of bilingual ? ['garden-planner'] : Object.keys(APPLICATIONS)) {
        packages[id] = await buildPackage(workDir, id, entry);
        await node.gql('mutation($input: ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}', { input: { sourceKind: 'LOCAL_PATH', source: packages[id].packageRoot } });
      }
      const installed = (await node.gql('query{listApplications{id localApplicationId}}')).listApplications;
      const ids = Object.fromEntries(installed.map(entry => [entry.localApplicationId, entry.id]));
      if (!bilingual) {
        // Two installed applications become refused ones: a contract AutoByteus does not support, and wrong translations.
        const edit = (id, change) => fs.writeFile(packages[id].manifestPath, JSON.stringify({ ...packages[id].manifest, ...change }, null, 2));
        await edit('radar-probe', { ui: { ...packages['radar-probe'].manifest.ui, frontendSdkContractVersion: '6' } });
        await edit('broken-probe', { translations: { 'zh-cn': { name: '坏的' } } });
        await node.stop();
        await node.start();
      }
      for (const id of bilingual ? ['garden-planner'] : ['garden-planner', 'zebra-notes']) {
        const ready = await node.rest('POST', `/applications/${encodeURIComponent(ids[id])}/backend/ensure-ready`);
        assert(ready.status === 200, `${nodeName}: ${id} is ready`, ready.status);
      }

      const origin = `http://${PHONE_HOST}:${node.port}`;
      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'Phone Access on', settings.status);
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: origin, serverName: 'Apps Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'pairing session', pairing.status);
      browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      /** The first case follows the system language; the bilingual page tests an explicit choice. */
      const openPhone = async (locale, storageState) => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, timezoneId: 'UTC', locale, ...(storageState ? { storageState } : {}) });
        const page = await context.newPage();
        page.setDefaultTimeout(30_000);
        page.on('console', message => {
          if (message.type() !== 'error') return;
          const favicon = /status of 401/.test(message.text()) && (message.location()?.url ?? '').endsWith('/favicon.ico');
          evidence.browserErrors.push({ case: caseId, line: hidePass(`${nodeName} phone console: ${message.text()}`), known: favicon });
        });
        page.on('pageerror', error => evidence.browserErrors.push({ case: caseId, line: hidePass(`${nodeName} pageerror ${error.message}`), known: false }));
        return { context, page };
      };
      const openList = async page => {
        await page.locator(sel('mobile-menu-button')).click({ timeout: 60_000 });
        await page.locator(sel('mobile-menu-applications')).click();
        await page.locator(sel('mobile-applications-list')).waitFor({ timeout: 60_000 });
      };
      const rows = page => page.locator(`${sel('mobile-applications-list')} li`);
      const rowTexts = async page => (await rows(page).allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim());
      const listIn = async (page, names) => {
        await waitFor('the four rows', async () => (await rows(page).count()) === names.length, 60_000);
        const texts = await rowTexts(page);
        assert(names.every((name, index) => texts[index].includes(name)), `${nodeName}: rows in order ${names.join(', ')}`, texts);
        return texts;
      };

      // An English browser makes an absent host message observable: navigator.language is NOT zh-CN.
      const chinese = bilingual ? await openPhone('en-US', { cookies: [], origins: [
        { origin, localStorage: [{ name: 'autobyteus.localization.preference-mode', value: 'zh-CN' }] },
      ] }) : await openPhone('zh-CN');
      const page = chinese.page;
      if (bilingual) await serveGardenChat(page);
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
      await openList(page);
      if (bilingual) {
        const row = page.locator(sel(`mobile-application-row-${ids['garden-planner']}`));
        await row.waitFor();
        assert((await row.innerText()).includes('花园规划'), 'phone shell in Chinese');
        await row.tap();
        await page.locator(`${sel('mobile-application-screen')}[data-state="open"]`).waitFor({ timeout: 90_000 });
        const heading = page.frameLocator('iframe').locator('#beds');
        await heading.waitFor({ timeout: 90_000 });
        const first = await heading.evaluate(el => ({
          browser: navigator.language, lang: document.documentElement.lang, text: el.innerText, history: window.__renders,
        }));
        assert(first.browser === 'en-US' && first.lang === 'zh-CN' && first.text === '你的花圃'
          && first.history.length === 1 && first.history[0].tag === 'zh-CN', 'Chinese first own screen', first);
        if (caseId === 'MSP-1029-1') {
          const frame = page.frameLocator('iframe');
          await frame.getByRole('button', { name: '与智能体对话', exact: true }).tap();
          await frame.getByText('Sensor 31: 71%', { exact: true }).waitFor();
          const input = frame.getByTestId('agent-chat-input');
          first.placeholder = await input.getAttribute('placeholder');
          first.panel = await frame.locator('.abc-panel').getAttribute('aria-label');
          assert(first.placeholder === '给智能体发消息' && first.panel === '与 Fern 对话', 'Chinese SDK panel', first);
          await page.screenshot({ path: path.join(outputDir, caseId + '-placeholder.png') });
          await input.fill('浇水');
          await frame.getByRole('button', { name: '发送', exact: true }).waitFor();
        }
        await page.screenshot({ path: path.join(outputDir, caseId + '-first.png') });
        return first;
      }
      // By shown name in zh-CN (斑 ban, 花 hua); refused rows after the runnable ones (雷 before Latin).
      const zhRows = await listIn(page, ['斑马笔记', '花园规划', '雷达探针', 'Broken Probe']);
      assert(zhRows[0].includes('Striped notes.') && zhRows[1].includes('规划你的花圃。'), 'apps1001: each text in Chinese, else the manifest\'s', zhRows);
      assert(!/Garden Planner|Zebra Notes|Radar Probe|Plan your beds/.test(zhRows.join('\n')), 'apps1001: no English text where Chinese is given', zhRows);
      await page.screenshot({ path: path.join(outputDir, 'MSP-1001-1-list-zh.png') });

      await page.locator(sel(`mobile-application-row-${ids['garden-planner']}`)).click();
      await page.locator(`${sel('mobile-application-screen')}[data-state="open"]`).waitFor({ timeout: 90_000 });
      const title = (await page.locator(sel('mobile-application-title')).textContent()).trim();
      assert(title === '花园规划', 'apps1001: the application screen\'s heading (for screen readers) is in Chinese', title);
      const frame = page.frameLocator('iframe');
      await frame.locator('#own-name').waitFor({ timeout: 90_000 });
      const pageReads = (await frame.locator('#own-name').innerText()).trim();
      assert(pageReads === 'Garden Planner', 'apps1001: the page reads the manifest\'s name', pageReads);
      await page.screenshot({ path: path.join(outputDir, 'MSP-1001-1-open-zh.png') });
      await page.locator(sel('mobile-application-menu-button')).click();
      await page.locator(sel('mobile-application-configure-item')).click();
      const configure = page.locator(sel('mobile-application-configure'));
      await configure.waitFor();
      const header = (await configure.locator(sel('mobile-application-configure-back')).innerText()).trim();
      assert(header === '花园规划', 'apps1001: the Configure screen\'s visible header is in Chinese', header);
      await configure.getByText('Loading…').waitFor({ state: 'hidden', timeout: 60_000 });
      assert(!(await configure.innerText()).includes('Garden Planner'), 'apps1001: no English name on the loaded Configure screen', await configure.innerText());
      await page.screenshot({ path: path.join(outputDir, 'MSP-1001-1-configure-zh.png') });

      const english = await openPhone('en-US', await chinese.context.storageState());
      await chinese.context.close();
      await english.page.goto(`${origin}/mobile`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await openList(english.page);
      const enRows = await listIn(english.page, ['Garden Planner', 'Zebra Notes', 'Broken Probe', 'Radar Probe']);
      assert(!/[一-鿿]/.test(enRows.join('\n')), 'apps1001: no Chinese text in English', enRows);
      await english.page.screenshot({ path: path.join(outputDir, 'MSP-1001-1-list-en.png') });
      return { zhRows, title, header, pageReads, enRows };
    } finally {
      if (browser) await browser.close().catch(() => undefined);
      if (node) await node.stop();
    }
  }
};
