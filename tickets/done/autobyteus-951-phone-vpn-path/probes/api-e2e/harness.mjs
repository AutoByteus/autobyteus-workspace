// autobyteus-951 API/E2E harness (adapted from probes/joined-run): one test-owned node with its own data folder, the web
// app in headless Chrome with a stand-in for the desktop shell, and step files run one at a time against the open page.
//   node harness.mjs <code root> <run folder> <data folder> <catalog folder> <program folder> <node port> <web port>
// The catalog folder and the program folder are read at each request, so a release can be published while the node runs.
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [code, run, data, catalogDir, programDir, nodePortArg, webPortArg] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.join(code, 'autobyteus-web');
const serverDir = path.join(code, 'autobyteus-server-ts');
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const children = [];
const start = (command, args, cwd, env, logFile) => {
  const log = createWriteStream(logFile, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  children.push(child);
  return child;
};
const until = async (what, check, ms = 120000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await check().catch(() => false)) return;
    await sleep(300);
  }
  throw new Error(`timed out waiting for ${what}`);
};

await fs.mkdir(path.join(run, 'steps'), { recursive: true });
for (const folder of ['logs', 'memory', 'temp_workspace', 'home']) await fs.mkdir(path.join(data, folder), { recursive: true });

const catalogPort = Number(nodePortArg) + 1000;
const catalogBase = `http://127.0.0.1:${catalogPort}`;
const catalogServer = http.createServer((request, response) => {
  const file = path.join(catalogDir, path.basename(new URL(request.url, catalogBase).pathname));
  if (!existsSync(file)) { response.statusCode = 404; response.end(); return; }
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => catalogServer.listen(catalogPort, '127.0.0.1', resolve));

const nodeUrl = `http://127.0.0.1:${nodePortArg}`;
const webUrl = `http://127.0.0.1:${webPortArg}`;
const base = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, USER: process.env.USER };
const nodeEnv = access.withNodeCredential({
  ...base, HOME: path.join(data, 'home'), APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: nodeUrl,
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
  AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'), AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
  AUTOBYTEUS_ALLOWED_ORIGINS: webUrl, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${catalogBase}/extensions-catalog.json`,
  AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: await fs.readFile(path.join(catalogDir, '..', 'catalog-public.pem'), 'utf8'),
  AUTOBYTEUS_VPN_PROGRAM_URL: programDir, CHECKPOINT_DISABLE: '1', FAKE_COMPUTER_NAME: process.env.FAKE_COMPUTER_NAME || 'Home Mac',
  NODE_OPTIONS: `--import ${path.join(serverDir, 'tests/setup/user-install-node.mjs')} --import ${path.join(here, 'fake-host.mjs')}`,
});
if (!existsSync(path.join(data, '.env'))) await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${nodeUrl}\n`);
const node = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(nodePortArg), '--data-dir', data],
  serverDir, nodeEnv, path.join(run, 'node.log'));
await until('the node', async () => node.exitCode === null && (await fetch(`${nodeUrl}/rest/health`)).ok);
// A second node shares the first one's web server: two dev servers must not write one project's build folder.
if (!process.env.SHARED_WEB) start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(webPortArg)], webDir,
  { ...base, HOME: process.env.HOME, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: nodeUrl }, path.join(run, 'web.log'));
await until('the web app', async () => (await fetch(webUrl)).ok, 300000);

const executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath, args: ['--password-store=basic', '--use-mock-keychain', '--window-size=1280,987'] });
const pageErrors = [];
// No emulated viewport: with one larger than the window, a sandboxed frame loses the mouse at the bottom (headless).
const context = await browser.newContext({ viewport: null, locale: 'en-US' });
await access.attachToBrowserContext(context);
await context.addInitScript(({ url }) => {
  if (window !== window.top) return;
  localStorage.setItem('autobyteus.localization.preference-mode', localStorage.getItem('autobyteus.localization.preference-mode') || 'en');
  const now = new Date().toISOString();
  const known = {
    getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: url, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
    getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }),
    checkServerHealth: async () => ({ status: 'ok' }),
    getServerStatus: async () => ({ status: 'running', baseUrl: url, urls: {} }),
    getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }),
    getAppLocale: async () => 'en',
  };
  window.electronAPI = new Proxy(known, {
    get: (target, key) => (key in target ? target[key] : (key.startsWith('on') ? () => () => undefined : async () => undefined)),
  });
}, { url: nodeUrl });
const page = await context.newPage();
page.on('pageerror', (error) => pageErrors.push(error.message));

const h = {
  page, context, nodeUrl, webUrl, run, pageErrors, sleep, until,
  go: (route) => page.goto(`${webUrl}${route}`, { waitUntil: 'domcontentloaded' }),
  frame: () => page.frameLocator('[data-testid^="extension-page-private-network-autobyteus"] iframe'),
  text: async (locator) => (await locator.innerText()).replace(/\s+/g, ' ').trim(),
};

await fs.writeFile(path.join(run, 'ready.json'), JSON.stringify({ nodePort: Number(nodePortArg), webPort: Number(webPortArg), pid: process.pid }));
console.log('ready');

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const done = new Set((await fs.readdir(path.join(run, 'steps'))).filter((name) => name.endsWith('.js')));
let stopping = false;
while (!stopping) {
  const names = (await fs.readdir(path.join(run, 'steps'))).filter((name) => name.endsWith('.js') && !done.has(name)).sort();
  for (const name of names) {
    done.add(name);
    if (name.endsWith('stop.js')) { stopping = true; break; }
    let result;
    try {
      const source = await fs.readFile(path.join(run, 'steps', name), 'utf8');
      result = { ok: true, value: await new AsyncFunction('h', source)(h) };
    } catch (error) {
      result = { ok: false, error: access.redactCredentials(error.message).slice(0, 2000) };
    }
    result.pageErrors = pageErrors.splice(0);
    await fs.writeFile(path.join(run, 'steps', `${name.slice(0, -3)}.out`), `${access.redactCredentials(JSON.stringify(result, null, 1))}\n`);
  }
  await sleep(250);
}

await browser.close();
for (const child of children.reverse()) {
  try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
}
await sleep(4000);
for (const child of children) {
  try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
}
catalogServer.close();
process.exit(0);
