#!/usr/bin/env node
// API/E2E TEMPORARY PROBE (autobyteus-737 round 2, AC-015, REQ-004, REQ-014; not committed): Settings → Nodes and Settings →
// Extensions on a real node. A probe-owned node from this worktree's build, a development catalog signed here (Tailscale
// 1.1.0 packed by the extensions repository's own pack.mjs at its commit, and the released Voice Input entry as a
// non-provider), the scripted network program through the developer override, a Nuxt dev server and headless Chrome with
// the desktop shell stood in (as extensions-page-probe.mjs does). Cases:
//   N1 no provider installed: the card says so and links to Extensions; N2 the link's landing (#network-providers);
//   E1 the "Network providers" group holds Tailscale only; E2 install Tailscale from the page, join (the page's action);
//   N3 joined: "On Tailscale · <account>." (en, zh-CN); N4 off: "Provider: Tailscale", "…turned off…", "Open Tailscale".
// Usage: node tests/e2e/tailscale-provider-ui-probe.mjs --extensions-repo=<worktree> --output-dir=<new folder>
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareOutputDir } from './fixtures/probe-output-dir.mjs';
import { attachToBrowserContext, attachToProbeProcess, ownerHeaders, withNodeCredential } from './fixtures/probe-node-access.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const outputDir = prepareOutputDir(arg('output-dir'));
const extensionsRepo = arg('extensions-repo');
const executablePath = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const evidence = { startedAt: new Date().toISOString(), result: 'Fail', cases: {}, observations: {}, browserErrors: [], cleanup: {} };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const waitFor = async (what, fn, ms = 30000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(300); } throw new Error(`Timed out: ${what}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const start = (command, args, cwd, env, log) => { const out = createWriteStream(log, { flags: 'a' }); const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); child.stdout.pipe(out); child.stderr.pipe(out); return child; };
const exited = (child) => child.exitCode !== null || child.signalCode !== null;
const stop = async (child) => { if (!child) return 'not-started'; for (const signal of ['SIGTERM', 'SIGKILL']) { if (exited(child)) break; try { process.kill(-child.pid, signal); } catch {} await Promise.race([new Promise((r) => child.once('close', r)), sleep(8000)]); } return exited(child) ? `terminated:${child.pid}` : `ALIVE:${child.pid}`; };
const PROGRAM = `#!/usr/bin/env node
const fs = require('node:fs'); const path = require('node:path'); const readline = require('node:readline');
const i = process.argv.indexOf('--state-dir'); const dir = process.argv[i + 1]; fs.mkdirSync(dir, { recursive: true });
const m = path.join(dir, 'membership'); const me = { name: 'home-mac', ip: '100.88.10.10', id: 'nMe', account: 'alex@example.com' };
const joined = () => { try { return fs.readFileSync(m, 'utf8').startsWith('joined') } catch { return false } };
const send = (x) => process.stdout.write(JSON.stringify(x) + '\\n'); setTimeout(() => send({ event: 'ready', result: { version: '0.2.0' } }), 30);
readline.createInterface({ input: process.stdin }).on('line', (line) => { const { id, action, input } = JSON.parse(line); const ok = (r) => send({ id, ok: true, result: r });
  if (action === 'status') return ok(joined() ? { state: 'joined', machine: me, message: 'joined' } : { state: 'notJoined', message: 'not joined' });
  if (action === 'machines') return ok([]); if (action === 'relay') return ok({ port: 41234, credential: 'made-up-relay-credential' });
  if (action === 'useAuthKey') { fs.writeFileSync(m, 'joined\\n'); return ok({ state: 'joined', machine: me, message: 'joined' }); }
  send({ id, ok: false, error: { code: 'UNKNOWN_ACTION', message: action } }); });
`;

let owned, catalogServer, nodeProcess, frontend, browser;
const kase = async (id, title, body) => { const t = Date.now(); try { await body(); evidence.cases[id] = { title, result: 'Pass', ms: Date.now() - t }; } catch (error) { evidence.cases[id] = { title, result: 'Fail', error: error.message }; } console.log(`${evidence.cases[id].result} ${id} ${title}${evidence.cases[id].error ? `: ${evidence.cases[id].error}` : ''}`); };
try {
  assert(extensionsRepo && existsSync(path.join(extensionsRepo, 'private-network-tailscale', 'extension.json')), '--extensions-repo');
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'a737ui-')));
  // The catalog: Tailscale 1.1.0 (packed by the repository's pack.mjs), the released Voice Input entry; the scripted program.
  const repo = path.join(owned, 'ext'); await fs.mkdir(repo);
  execFileSync('/bin/sh', ['-c', `git -C '${extensionsRepo}' archive HEAD | tar -x -C '${repo}'`]);
  execFileSync(process.execPath, ['scripts/pack.mjs', 'private-network-tailscale'], { cwd: repo });
  const tarball = (await fs.readdir(path.join(repo, 'dist'))).find((f) => f.endsWith('.tar.gz'));
  const pkg = await fs.readFile(path.join(repo, 'dist', tarball));
  const tailscale = JSON.parse(await fs.readFile(path.join(repo, 'private-network-tailscale', 'extension.json'), 'utf8'));
  const voice = JSON.parse(await fs.readFile(path.join(repo, 'catalog.json'), 'utf8')).extensions.find((e) => e.id === 'voice-input');
  const { packTarGz } = await import(pathToFileURL(path.join(repo, 'scripts', 'lib', 'tar-gz.mjs')).href);
  const platform = `${process.platform}-${process.arch === 'x64' ? 'x64' : process.arch}`;
  const archiveName = `autobyteus-tailscale-0.2.0-${platform}.tar.gz`;
  const archive = packTarGz([{ name: 'autobyteus-tailscale', data: Buffer.from(PROGRAM), mode: 0o755 }]);
  const files = new Map([[`program/${archiveName}`, archive], ['program/SHA256SUMS', Buffer.from(`${sha(archive)}  ${archiveName}\n`)], [tarball, pkg]]);
  catalogServer = http.createServer((req, res) => { const b = files.get(new URL(req.url, 'http://x').pathname.slice(1)); res.statusCode = b ? 200 : 404; res.end(b ?? ''); });
  await new Promise((r) => catalogServer.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${catalogServer.address().port}`;
  const keys = generateKeyPairSync('ed25519');
  const catalogBytes = Buffer.from(JSON.stringify({ extensions: [voice, { ...tailscale, packageUrl: `${base}/${tarball}`, sha256: sha(pkg) }] }));
  files.set('extensions-catalog.json', catalogBytes); files.set('extensions-catalog.json.sig', Buffer.from(sign(null, catalogBytes, keys.privateKey).toString('base64')));
  // The node (the desktop's own node, as the extensions probe starts it) and the frontend.
  const dataRoot = path.join(owned, 'node'); for (const f of ['home', 'temp_workspace']) await fs.mkdir(path.join(dataRoot, f), { recursive: true });
  const port = await choosePort(); const nodeUrl = `http://127.0.0.1:${port}`;
  const frontendPort = await choosePort(); const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${nodeUrl}\n`);
  const nodeEnv = withNodeCredential({ PATH: process.env.PATH, HOME: path.join(dataRoot, 'home'), TMPDIR: process.env.TMPDIR, APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: nodeUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'), AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
    AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${base}/extensions-catalog.json`, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    AUTOBYTEUS_TAILSCALE_PROGRAM_URL: `${base}/program`, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '' });
  nodeProcess = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataRoot], serverDir, nodeEnv, path.join(outputDir, 'backend.log'));
  await waitFor('backend', async () => { if (exited(nodeProcess)) throw new Error('backend exited'); return (await fetch(`${nodeUrl}/rest/health`).catch(() => null))?.ok; }, 120000);
  attachToProbeProcess();
  const frontendEnv = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, COREPACK_HOME: process.env.COREPACK_HOME, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: nodeUrl };
  frontend = start('pnpm', ['dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, Object.fromEntries(Object.entries(frontendEnv).filter(([, v]) => v)), path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return (await fetch(frontendUrl).catch(() => null))?.ok; }, 300000);
  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'] });
  const open = async (locale) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US' });
    await attachToBrowserContext(context);
    await context.addInitScript(({ mode, nodeUrl: url }) => {
      if (window !== window.top) return;
      localStorage.setItem('autobyteus.localization.preference-mode', mode);
      const now = new Date().toISOString();
      const known = { getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: url, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
        getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }), checkServerHealth: async () => ({ status: 'ok' }),
        getServerStatus: async () => ({ status: 'running', baseUrl: url, urls: {} }), getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }), getAppLocale: async () => mode };
      window.electronAPI = new Proxy(known, { get: (t, k) => (k in t ? t[k] : (String(k).startsWith('on') ? () => () => undefined : async () => undefined)) });
    }, { mode: locale, nodeUrl: frontendUrl });
    const page = await context.newPage();
    page.on('pageerror', (e) => evidence.browserErrors.push(e.message));
    return page;
  };
  const page = await open('en');
  const shot = async (p, name) => { await p.waitForTimeout(400); await p.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true }); };
  const textOf = async (p, sel) => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ').trim();
  const openNodes = async (p) => { await p.goto(`${frontendUrl}/nodes?nodeTab=manage`, { waitUntil: "domcontentloaded" }); };
  const gql = async (query) => (await (await fetch(`${nodeUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query }) })).json()).data;

  await kase('N1', 'Nodes, no provider installed: "No network provider is installed on this node." and "Install one in Extensions"', async () => {
    await openNodes(page);
    const card = page.locator('[data-testid^="private-network-card-"]').first();
    await card.waitFor({ state: 'visible', timeout: 120000 });
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    evidence.observations.N1 = { testid: await card.getAttribute('data-testid'), text };
    assert(text.includes('No network provider is installed on this node.'), text);
    assert((await textOf(page, '[data-testid="private-network-setup-link"]')) === 'Install one in Extensions', 'link text');
    await shot(page, 'N1-nodes-no-provider');
  });
  await kase('N2', 'The link lands on Extensions; where it lands (#network-providers) is recorded', async () => {
    await page.locator('[data-testid="private-network-setup-link"]').click();
    await page.locator('[data-testid="extensions-network-providers"]').waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(1500);
    const landing = await page.evaluate(() => { const g = document.getElementById('network-providers'); const r = g?.getBoundingClientRect(); return { url: location.href, scrollY: window.scrollY, groupTop: r ? Math.round(r.top) : null, groupInView: r ? r.top >= 0 && r.top < window.innerHeight : null }; });
    evidence.observations.N2 = landing;
    assert(landing.url.includes('section=extensions') && landing.url.includes('#network-providers'), landing.url);
    await shot(page, 'N2-extensions-landing');
  });
  await kase('E1', 'The "Network providers" group holds Tailscale only (Voice Input outside it)', async () => {
    const group = page.locator('[data-testid="extensions-network-providers"]');
    const groupText = (await group.innerText()).replace(/\s+/g, ' ');
    const ids = await group.locator('[data-testid^="extension-card-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
    const voiceOutside = await page.locator('[data-testid="extension-card-voice-input"]').count();
    evidence.observations.E1 = { heading: groupText.slice(0, 40), cardsInGroup: ids, voiceCards: voiceOutside };
    assert(ids.length === 1 && ids[0] === 'extension-card-private-network-tailscale', JSON.stringify(ids));
    assert(/network providers/i.test(groupText), groupText.slice(0, 60));
    await shot(page, 'E1-network-providers-group');
  });
  await kase('E2', 'Install Tailscale from the page; it is installed, on and ready; joined through its action', async () => {
    await page.locator('[data-testid="extension-install-private-network-tailscale"]').click();
    let last = null;
    try {
      await waitFor('installed, on and ready', async () => { const items = (await gql('{ extensions(refreshCatalog: false){ extensions{ id state enabled ready message failureMessage installedVersion } } }'))?.extensions?.extensions ?? [];
        const t = items.find((e) => e.id === 'private-network-tailscale'); last = t ?? items; return t?.state === 'installed' && t.enabled && t; }, 120000);
    } finally { evidence.observations.E2item = last; }
    const joined = await (await fetch(`${nodeUrl}/rest/extensions/private-network-tailscale/actions/useAuthKey`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ key: 'tskey-auth-made-up' }) })).json();
    evidence.observations.E2 = { join: joined?.output?.state ?? joined };
    assert(joined?.output?.state === 'joined', JSON.stringify(joined).slice(0, 300));
    await waitFor('ready once joined', async () => { const t = ((await gql('{ extensions(refreshCatalog: false){ extensions{ id ready message } } }'))?.extensions?.extensions ?? []).find((e) => e.id === 'private-network-tailscale'); evidence.observations.E2ready = t; return t?.ready === true; }, 60000);
    await shot(page, 'E2-installed');
  });
  await kase('N3', 'Joined: "On Tailscale · alex@example.com." (en) and its zh-CN form', async () => {
    await openNodes(page);
    const line = page.locator('[data-testid="private-network-card"]');
    await line.waitFor({ state: 'visible', timeout: 60000 });
    const en = (await line.innerText()).replace(/\s+/g, ' ');
    assert(en.includes('On Tailscale · alex@example.com.'), en);
    await shot(page, 'N3-joined-en');
    const zh = await open('zh-CN'); await openNodes(zh);
    const zline = zh.locator('[data-testid="private-network-card"]'); await zline.waitFor({ state: 'visible', timeout: 60000 });
    const zhText = (await zline.innerText()).replace(/\s+/g, ' ');
    evidence.observations.N3 = { en: en.slice(0, 160), zh: zhText.slice(0, 160) };
    assert(zhText.includes('Tailscale') && zhText.includes('alex@example.com') && !zhText.includes('私有网络扩展'), zhText);
    await shot(zh, 'N3-joined-zh-CN');
  });
  await kase('N4', 'Off: "Provider: Tailscale", "Tailscale is installed but turned off on this node.", "Open Tailscale"', async () => {
    await gql('mutation{ setExtensionEnabled(id: "private-network-tailscale", enabled: false){ id } }');
    await openNodes(page);
    await page.locator('[data-testid^="private-network-card"]').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(3000);
    evidence.observations.N4shown = await page.locator('[data-testid^="private-network-card"]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-testid'), text: e.innerText.replace(/\s+/g, ' ').slice(0, 200) })));
    evidence.observations.N4item = ((await gql('{ extensions(refreshCatalog: false){ extensions{ id state enabled ready message } } }'))?.extensions?.extensions ?? []).find((e) => e.id === 'private-network-tailscale');
    await shot(page, 'N4-shown');
    // The card's off state renders in its setup mode (`private-network-card-setup`), with the off texts.
    const card = page.locator('[data-testid^="private-network-card-"]').first(); await card.waitFor({ state: 'visible', timeout: 30000 });
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    evidence.observations.N4 = text.slice(0, 200);
    assert(text.includes('Provider: Tailscale') && text.includes('Tailscale is installed but turned off on this node.') && text.includes('Open Tailscale'), text);
    await shot(page, 'N4-off');
  });
  evidence.result = Object.values(evidence.cases).every((c) => c.result === 'Pass') && evidence.browserErrors.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = error.message; console.log(`ERROR ${error.message}`);
} finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup.frontend = await stop(frontend); evidence.cleanup.backend = await stop(nodeProcess);
  await new Promise((r) => (catalogServer ? catalogServer.close(() => r()) : r()));
  if (owned) await fs.rm(owned, { recursive: true, force: true });
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(evidence, null, 2));
  console.log(`tailscale-provider-ui probe: ${evidence.result}`);
}
