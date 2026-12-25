#!/usr/bin/env node
// IR-004 implementation check (autobyteus-60), temporary: the Desktop Control card on the real Settings → Extensions
// page, English and zh-CN, with the real package (contract version 6) installed on the built node of the merged code.
// No desktop session (run under env -i): the part says "not supported"; nothing is opened on any desktop.
//   IR004_DC_PACKAGE=<tar.gz> IR004_DC_DESCRIPTION=<extension.json> IR004_OUT=<folder> node <this file>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';

attachToProbeProcess();
const { chromium } = createRequire(import.meta.url)('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const out = process.env.IR004_OUT;
const ID = 'desktop-control';
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (what, fn, ms = 60000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await fn()) return; } catch { /* again */ } await sleep(250); }
  throw new Error(`Timed out waiting for ${what}`);
};
const choosePort = () => new Promise(resolve => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const start = (command, args, cwd, env, log) => {
  const stream = createWriteStream(path.join(out, log));
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(stream); child.stderr.pipe(stream);
  return child;
};
const stop = async child => {
  if (!child) return;
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    if (child.exitCode !== null || child.signalCode !== null) return;
    try { process.kill(-child.pid, signal); } catch { return; }
    await Promise.race([new Promise(resolve => child.once('close', resolve)), sleep(8000)]);
  }
};

const owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ir4-')));
let node, frontend, browser, catalog;
const errors = [];
try {
  await fs.mkdir(out, { recursive: true });
  const bytes = await fs.readFile(process.env.IR004_DC_PACKAGE);
  const description = JSON.parse(await fs.readFile(process.env.IR004_DC_DESCRIPTION, 'utf8'));
  const keys = generateKeyPairSync('ed25519');
  const catalogPort = await choosePort();
  const base = `http://127.0.0.1:${catalogPort}`;
  const list = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${base}/dc.tar.gz`, sha256: createHash('sha256').update(bytes).digest('hex') }] }));
  const files = { '/dc.tar.gz': bytes, '/extensions-catalog.json': list, '/extensions-catalog.json.sig': Buffer.from(sign(null, list, keys.privateKey).toString('base64')) };
  catalog = http.createServer((request, response) => { const body = files[request.url]; response.statusCode = body ? 200 : 404; response.end(body); });
  await new Promise(resolve => catalog.listen(catalogPort, '127.0.0.1', resolve));

  const data = path.join(owned, 'node');
  for (const folder of ['logs', 'memory', 'temp_workspace', 'home']) await fs.mkdir(path.join(data, folder), { recursive: true });
  const port = await choosePort();
  const url = `http://127.0.0.1:${port}`;
  const frontendPort = await choosePort();
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${url}\n`);
  const env = {
    ...process.env, HOME: path.join(data, 'home'), XDG_DATA_HOME: path.join(owned, 'data-home'), APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: url,
    AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '', AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${base}/extensions-catalog.json`, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl,
  };
  node = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], serverDir, withNodeCredential(env), 'backend.log');
  await waitFor('backend', () => fetch(`${url}/rest/health`).then(r => r.ok), 180000);
  const gql = async (query) => {
    const body = await (await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })).json();
    assert(!body.errors, JSON.stringify(body.errors));
    return body.data;
  };
  const item = async () => (await gql('{ extensions(refreshCatalog: false) { extensions { id state enabled message } } }')).extensions.extensions.find(e => e.id === ID);
  await gql('{ extensions(refreshCatalog: true) { catalog } }');
  await gql(`mutation { installExtension(id: "${ID}") { id } }`);
  await waitFor('installed and on', async () => { const e = await item(); return e.state === 'installed' && e.enabled && e.message; });

  frontend = start('pnpm', ['dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: url }, 'frontend.log');
  await waitFor('frontend', () => fetch(frontendUrl).then(r => r.ok), 240000);
  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-dev-shm-usage', '--password-store=basic', '--use-mock-keychain'] });
  const open = async (locale) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale });
    await attachToBrowserContext(context);
    await context.addInitScript(({ mode, nodeUrl }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      const now = new Date().toISOString();
      const known = {
        getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: nodeUrl, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
        getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }),
        checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
        getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }),
        getAppLocale: async () => mode,
      };
      window.electronAPI = new Proxy(known, { get: (t, k) => (k in t ? t[k] : (k.startsWith('on') ? () => () => undefined : async () => undefined)) });
    }, { mode: locale, nodeUrl: frontendUrl });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${frontendUrl}/settings?section=extensions`, { waitUntil: 'domcontentloaded' });
    await page.locator(`[data-testid="extension-card-${ID}"]`).waitFor({ state: 'visible', timeout: 180000 });
    return { context, page };
  };
  const look = async (locale, name) => {
    const { context, page } = await open(locale);
    await sleep(3000);
    const card = page.locator(`[data-testid="extension-card-${ID}"]`);
    const message = page.locator(`[data-testid="extension-message-${ID}"]`);
    const line = await message.count() ? (await message.first().innerText()).trim() : null;
    console.log(`${name}: line=${JSON.stringify(line)} card=${JSON.stringify((await card.innerText()).replace(/\s+/g, ' ').trim())}`);
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    await context.close();
    return line;
  };
  // The first load warms the dev server, which may reload the page once.
  await (await open('en-US')).context.close();
  const onEn = await look('en', 'on-en');
  const onZh = await look('zh-CN', 'on-zh-CN');
  await gql(`mutation { setExtensionEnabled(id: "${ID}", enabled: false) { id } }`);
  await waitFor('off', async () => (await item()).enabled === false);
  const offEn = await look('en', 'off-en');
  const offZh = await look('zh-CN', 'off-zh-CN');
  console.log(`page errors: ${errors.length}${errors.length ? ` ${JSON.stringify(errors.slice(0, 3))}` : ''}`);
  assert(onEn === 'Not available on this desktop.', `en line ${onEn}`);
  assert(onZh === '此桌面不支持。', `zh line ${onZh}`);
  assert(!offEn && !offZh, `Off shows no line: ${offEn} / ${offZh}`);
  console.log('Pass');
} finally {
  await browser?.close();
  await stop(frontend);
  await stop(node);
  catalog?.close();
  await fs.rm(owned, { recursive: true, force: true });
  console.log('cleanup done');
}
