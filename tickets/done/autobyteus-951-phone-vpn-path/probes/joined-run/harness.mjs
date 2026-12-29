// autobyteus-951 joined run: a test-owned node, a test catalog with the packed VPN extension, the web app in headless
// Chrome, and step files run one at a time against the open page.
//   node harness.mjs <worktree> <extensions worktree> <program release folder> <run folder>
// Steps: write <run>/steps/<name>.js (body of an async function of `h`); the result appears as <name>.out.
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [worktree, extensionsRepo, programRelease, run] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.join(worktree, 'autobyteus-web');
const serverDir = path.join(worktree, 'autobyteus-server-ts');
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const access = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
access.attachToProbeProcess();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const choosePort = () => new Promise((resolve) => {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1', () => { const { port } = socket.address(); socket.close(() => resolve(port)); });
});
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
const data = path.join(run, 'node');
for (const folder of ['logs', 'memory', 'temp_workspace', 'home']) await fs.mkdir(path.join(data, folder), { recursive: true });

// The test catalog: the packed extension, signed with a throwaway key, on loopback.
const { packExtension } = await import(pathToFileURL(path.join(extensionsRepo, 'scripts', 'pack.mjs')).href);
const { file, sha256, description } = await packExtension('private-network-autobyteus', { outDir: path.join(run, 'catalog') });
const catalogPort = await choosePort();
const catalogBase = `http://127.0.0.1:${catalogPort}`;
const keys = generateKeyPairSync('ed25519');
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${catalogBase}/${path.basename(file)}`, sha256 }] }));
const served = new Map([
  [path.basename(file), await fs.readFile(file)],
  ['extensions-catalog.json', catalog],
  ['extensions-catalog.json.sig', Buffer.from(sign(null, catalog, keys.privateKey).toString('base64'))],
]);
const catalogServer = http.createServer((request, response) => {
  const body = served.get(path.basename(new URL(request.url, catalogBase).pathname));
  if (!body) { response.statusCode = 404; response.end(); return; }
  response.end(body);
});
await new Promise((resolve) => catalogServer.listen(catalogPort, '127.0.0.1', resolve));

const nodePort = await choosePort();
const nodeUrl = `http://127.0.0.1:${nodePort}`;
const webPort = await choosePort();
const webUrl = `http://127.0.0.1:${webPort}`;
const base = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, USER: process.env.USER };
const nodeEnv = access.withNodeCredential({
  ...base, HOME: path.join(data, 'home'), APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: nodeUrl,
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS: '', AUTOBYTEUS_SKILLS_PATHS: '',
  AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'), AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
  AUTOBYTEUS_ALLOWED_ORIGINS: webUrl, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9',
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${catalogBase}/extensions-catalog.json`,
  AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  AUTOBYTEUS_VPN_PROGRAM_URL: programRelease, CHECKPOINT_DISABLE: '1',
  NODE_OPTIONS: `--import ${path.join(serverDir, 'tests/setup/user-install-node.mjs')} --import ${path.join(here, 'fake-host.mjs')}`,
});
await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${nodeUrl}\n`);
const node = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(nodePort), '--data-dir', data],
  serverDir, nodeEnv, path.join(run, 'node.log'));
await until('the node', async () => node.exitCode === null && (await fetch(`${nodeUrl}/rest/health`)).ok);
start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(webPort)], webDir,
  { ...base, HOME: process.env.HOME, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: nodeUrl }, path.join(run, 'web.log'));
await until('the web app', async () => (await fetch(webUrl)).ok, 300000);

const executablePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath, args: ['--password-store=basic', '--use-mock-keychain'] });
const pageErrors = [];
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' });
await access.attachToBrowserContext(context);
await context.addInitScript(({ url }) => {
  if (window !== window.top) return;
  localStorage.setItem('autobyteus.localization.preference-mode', 'en');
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

await fs.writeFile(path.join(run, 'ready.json'), JSON.stringify({ nodePort, webPort, pid: process.pid }));
console.log('ready');

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const done = new Set();
let stopping = false;
while (!stopping) {
  const names = (await fs.readdir(path.join(run, 'steps'))).filter((name) => name.endsWith('.js') && !done.has(name)).sort();
  for (const name of names) {
    done.add(name);
    if (name.endsWith('stop.js')) { stopping = true; break; }
    let result;
    try {
      const code = await fs.readFile(path.join(run, 'steps', name), 'utf8');
      result = { ok: true, value: await new AsyncFunction('h', code)(h) };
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
