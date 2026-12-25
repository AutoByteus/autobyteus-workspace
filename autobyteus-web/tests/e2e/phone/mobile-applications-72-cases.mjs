// MSP-72-1 (autobyteus-72: AC-008, AC-009; UC-005, UC-006). An application that requires extensions, on a paired phone.
// Run: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-72-1 --output-dir=<new folder>` after the server and
// mobile builds.
//
// Stack (owned by the case, removed at its end): one node (apps72) reading a signed stand-in extension catalog on
// loopback, one application built from the configuration fixture with a page on the real frontend SDK, and a phone
// (headless Chrome, 390×844) paired through Phone Access.
//   - the application opens on the phone with its extensions missing, and its page reads them with
//     `applicationClient.requiredExtensions.list()`;
//   - ⋮ › Configure says first which extension is missing on which computer and what to do there, with no link, at 390
//     and 360 px without sideways scroll, and "Check again" is a touch target;
//   - the owner installs the extension on the computer; "Check again" on the phone drops its line;
//   - an application whose extension needs a newer AutoByteus says to update AutoByteus on that computer, with no link;
//   - the phone never asks the node's extension manager for anything.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { importPhoneProbeApplications } from './mobile-applications-781-cases.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { create: createTar } = createRequire(path.join(path.dirname(webDir), 'autobyteus-server-ts/package.json'))('tar');
const PHONE_HOST = '192.168.77.33';
const NODE_NAME = 'Apps Test Node';
const sel = id => `[data-testid="${id}"]`;

const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
startApplication({
  rootElement: document.getElementById("app"),
  onBootstrapped: async ({ rootElement, applicationClient }) => {
    rootElement.innerHTML = '<h1 style="font:20px system-ui;padding:16px">Phone engine page</h1>';
    window.__required = await applicationClient.requiredExtensions.list();
    document.body.dataset.ready = "1";
  },
});
`;

const SERVER_PART = `
export default {
  async install() {},
  async start() {},
  async status() { return { ready: true, message: "Ready." }; },
  async stop() {},
  actions: {},
};
`;

/**
 * A signed catalog on loopback: a Computer Engine stand-in this node can install, one offered on no such computer, and
 * one built for a newer AutoByteus.
 */
const startCatalog = async (folder) => {
  const describe = (id, name, extra) => ({
    id, name, description: `${name}: a stand-in of the phone probe.`, version: '1.0.0', contractVersion: 1,
    offeredOn: 'every-node', platforms: [`${process.platform}-${process.arch}`], ...extra,
  });
  const files = new Map();
  const entries = [];
  const server = http.createServer((request, response) => {
    const body = files.get(new URL(request.url, 'http://loopback').pathname);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const description of [
    describe('computer-engine', 'Computer Engine', { contractVersion: 4, provides: 'computer-engine', translations: { 'zh-CN': { name: '电脑引擎', description: '探针用替身。' } } }),
    describe('elsewhere-thing', 'Elsewhere Thing', { platforms: ['plan9-mips'] }),
    describe('newer-thing', 'Newer Thing', { contractVersion: 99 }),
  ]) {
    const sources = { 'extension.json': JSON.stringify(description), 'server/index.mjs': SERVER_PART, 'ui/index.html': '<!doctype html><title>page</title>' };
    const root = path.join(folder, description.id);
    for (const [name, text] of Object.entries(sources)) {
      await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
      await fs.writeFile(path.join(root, name), text);
    }
    const archive = path.join(folder, `${description.id}.tar.gz`);
    await createTar({ gzip: true, file: archive, cwd: root, portable: true }, Object.keys(sources));
    const bytes = await fs.readFile(archive);
    files.set(`/${description.id}.tar.gz`, bytes);
    entries.push({ ...description, packageUrl: `${base}/${description.id}.tar.gz`, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const keys = generateKeyPairSync('ed25519');
  const catalog = Buffer.from(JSON.stringify({ extensions: entries }));
  files.set('/extensions-catalog.json', catalog);
  files.set('/extensions-catalog.json.sig', Buffer.from(sign(null, catalog, keys.privateKey).toString('base64')));
  return {
    environment: {
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${base}/extensions-catalog.json`,
      AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    },
    stop: () => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }),
  };
};

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`,
 *   `evidence`, `waitFor`, `assert`, `redact`.
 */
export const runMobileApplications72Cases = async ({ runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, waitFor, assert, redact }) => {
  await runCase('MSP-72-1', async () => {
    const hidePass = text => redact(String(text)).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');
    let node = null;
    let catalog = null;
    let browser = null;
    let work = null;
    try {
      const port = await freePort();
      // The node's own folder exists once it starts; the catalog's packages are built beside it first.
      work = await fs.mkdtemp(path.join(outputDir, 'msp-72-work-'));
      catalog = await startCatalog(work);
      node = await serverAt('apps72', port, catalog.environment);
      const { app } = await importPhoneProbeApplications({
        gql: node.gql, packagesRoot: path.join(path.dirname(node.dataDir), 'packages'), linkUrl: 'http://links.example.test/unused',
        specs: [{ localId: 'phone-engine', name: 'Phone Engine', fields: [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }],
          requiredExtensions: ['computer-engine', 'elsewhere-thing'], page: PAGE },
        { localId: 'phone-newer', name: 'Phone Newer', fields: [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello' }],
          requiredExtensions: ['newer-thing'], page: PAGE }],
      });
      const applicationId = app['phone-engine'];
      const newerId = app['phone-newer'];
      assert(applicationId && newerId, 'apps72: the applications imported', app);

      const origin = `http://${PHONE_HOST}:${node.port}`;
      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'apps72 Phone Access on', settings.status);
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: origin, serverName: NODE_NAME, trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps72 pairing session', pairing.status);
      browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      const extensionOperations = [];
      page.on('request', request => {
        const body = request.url().endsWith('/graphql') ? request.postData() ?? '' : '';
        if (/\b(extensions|extensionLog|installExtension|updateExtension|removeExtension|setExtensionEnabled)\b/.test(body)) extensionOperations.push(body.slice(0, 200));
      });
      const browserError = (text, sourceUrl = '') => {
        const favicon = /status of 401/.test(text) && sourceUrl.startsWith(origin) && new URL(sourceUrl).pathname === '/favicon.ico';
        evidence.browserErrors.push({ case: 'MSP-72-1', line: hidePass(`apps72 phone console: ${text}`), known: favicon });
      };
      page.on('console', message => { if (message.type() === 'error') browserError(message.text(), message.location()?.url ?? ''); });
      page.on('pageerror', error => browserError(`pageerror ${error.message}`));

      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
      await page.locator(sel('mobile-menu-button')).click({ timeout: 60_000 });
      await page.locator(sel('mobile-menu-applications')).click();
      await page.locator(sel(`mobile-application-row-${applicationId}`)).click();

      // The application opens with both extensions missing, and its own page reads them.
      let frame = null;
      await waitFor('the application page on the phone', async () => {
        frame = page.frames().find(candidate => candidate.url().includes(`/application-pages/${encodeURIComponent(applicationId)}/`)) ?? null;
        return Boolean(frame) && (await frame.evaluate(() => document.body?.dataset.ready === '1').catch(() => false));
      }, 60_000);
      const read = await frame.evaluate(() => window.__required);
      const expected = [
        { id: 'computer-engine', name: 'Computer Engine', nameTranslations: { 'zh-CN': '电脑引擎' }, state: 'notInstalled' },
        { id: 'elsewhere-thing', name: 'Elsewhere Thing', nameTranslations: null, state: 'notAvailable' },
      ];
      assert(JSON.stringify(read) === JSON.stringify(expected), 'the page reads its required extensions on the phone', read);

      await page.locator(sel('mobile-application-menu-button')).click();
      await page.locator(sel('mobile-application-configure-item')).click();
      const notice = page.locator(sel('application-required-extensions-notice'));
      await notice.waitFor();
      const facts = () => notice.evaluate(element => {
        const text = node => node.innerText.replace(/\s+/g, ' ').trim();
        const button = element.querySelector('[data-testid="application-required-extensions-check-again"]');
        return {
          title: text(element.querySelector('[data-testid="application-required-extensions-title"]')),
          lines: [...element.querySelectorAll('[data-testid="application-required-extensions-line"]')].map(text),
          effect: text(element.querySelector('[data-testid="application-required-extensions-effect"]')),
          links: element.querySelectorAll('a').length,
          first: element.closest('[data-testid="mobile-application-configure-scroll"]')?.querySelector('[data-testid="application-required-extensions-notice"], [data-testid="mobile-application-settings"], [data-testid^="mobile-application-slot-"], [data-testid="mobile-application-readiness-notice"]') === element,
          checkAgainHeight: button ? Math.round(button.getBoundingClientRect().height) : null,
          sideways: element.scrollWidth - element.clientWidth + (document.documentElement.scrollWidth - document.documentElement.clientWidth),
        };
      });
      const before = await facts();
      assert(before.title === 'Phone Engine needs Computer Engine and Elsewhere Thing', 'the phone notice title', before);
      assert(JSON.stringify(before.lines) === JSON.stringify([
        `Computer Engine isn't installed on ${NODE_NAME}. Install it there in Settings → Extensions.`,
        `Elsewhere Thing isn't available on ${NODE_NAME}.`,
      ]), 'the phone notice names the computer and what to do there', before);
      assert(before.effect === 'You can still use the rest of Phone Engine.', 'the phone notice effect', before);
      assert(before.links === 0, 'the phone notice has no link', before);
      assert(before.first, 'the notice comes before the settings', before);
      assert(before.checkAgainHeight >= 44 && before.sideways === 0, 'a touch-sized Check again and no sideways scroll at 390 px', before);
      // Nothing is blocked: the team's own settings load beneath the notice.
      await page.locator('[data-testid^="mobile-application-slot-"]').first().waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(outputDir, 'MSP-72-1-notice.png') });
      await page.setViewportSize({ width: 360, height: 780 });
      const narrow = await facts();
      assert(narrow.sideways === 0, 'no sideways scroll at 360 px', narrow);
      await page.setViewportSize({ width: 390, height: 844 });

      await node.gql('mutation { installExtension(id: "computer-engine") { id } }');
      await waitFor('the stand-in ready on the computer', async () => {
        const item = (await node.gql('{ extensions { extensions { id state ready enabled failureMessage } } }')).extensions.extensions.find(entry => entry.id === 'computer-engine');
        if (item.state === 'failed') throw new Error(`install failed: ${item.failureMessage}`);
        return item.state === 'installed' && item.enabled && item.ready;
      }, 60_000);
      await page.locator(sel('application-required-extensions-check-again')).tap();
      await waitFor('the engine line gone', async () => (await notice.locator(sel('application-required-extensions-line')).count()) === 1, 30_000);
      const after = await facts();
      assert(after.title === 'Phone Engine needs Elsewhere Thing' && after.checkAgainHeight === null, 'only what nothing can change is left, with nothing to check again', after);
      await page.screenshot({ path: path.join(outputDir, 'MSP-72-1-after-install.png') });

      // Too new for this AutoByteus: the phone says to update the computer's AutoByteus, and links nowhere.
      await page.locator(sel('mobile-application-configure-back')).click();
      await page.locator(sel('mobile-application-back')).click();
      await page.locator(sel(`mobile-application-row-${newerId}`)).click();
      await page.locator(sel('mobile-application-menu-button')).click();
      await page.locator(sel('mobile-application-configure-item')).click();
      await notice.waitFor();
      const newer = await facts();
      assert(newer.title === 'Phone Newer needs Newer Thing', 'the phone notice of a too new extension', newer);
      assert(JSON.stringify(newer.lines) === JSON.stringify([
        `Newer Thing needs a newer AutoByteus on ${NODE_NAME}. Update AutoByteus there first.`,
      ]), 'the phone says to update AutoByteus on that computer', newer);
      assert(newer.links === 0, 'no link to updating on the phone', newer);
      await page.locator('[data-testid^="mobile-application-slot-"]').first().waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(outputDir, 'MSP-72-1-needs-newer.png') });
      assert(extensionOperations.length === 0, 'the phone asked the extension manager for nothing', extensionOperations);
      return { pageRead: read, before, narrow360Sideways: narrow.sideways, after, needsNewer: newer, extensionOperations: extensionOperations.length };
    } finally {
      await browser?.close().catch(() => undefined);
      await node?.stop();
      await catalog?.stop();
      if (work) await fs.rm(work, { recursive: true, force: true });
    }
  });
};
