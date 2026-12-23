#!/usr/bin/env node
// autobyteus-916 IMP-19 (AC-004, CR-001): the MCP Gateway page of a node whose local network is accepted only by
// AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS (never allowed in Phone Setup). Implementation self-check, not API/E2E.
//
// Usage: node IMP-19-accepted-by-setting.mjs <worktree> <output-dir>, after `pnpm -C autobyteus-server-ts build`.
// Same owned stack as IMP-10 (built node with temporary data and HOME, `nuxt dev`, headless Chrome); the node is
// restarted on the same port with each value of the setting. The gateway token is never shown, printed or saved.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [repoDir, outDir] = process.argv.slice(2).map((value) => path.resolve(value));
const webDir = path.join(repoDir, 'autobyteus-web');
const serverDir = path.join(repoDir, 'autobyteus-server-ts');
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const { attachToBrowserContext, ownerHeaders, redactCredentials, withNodeCredential } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')));
const { waitForDevServerReady } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/dev-server-ready.mjs')));

const report = [];
const note = (line) => { const text = redactCredentials(line); report.push(text); console.log(text); };
const check = (id, what, ok, seen = '') => { note(`${ok ? 'PASS' : 'FAIL'} ${id} ${what}${seen ? ` | seen: ${seen}` : ''}`); if (!ok) process.exitCode = 1; };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (what, predicate, timeout = 300_000) => {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { const value = await predicate(); if (value) return value; } catch (error) { last = error; } await sleep(250); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer(); server.once('error', reject);
  server.listen(0, '0.0.0.0', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'autobyteus-916-setting-'));
const home = path.join(root, 'home'); const dataDir = path.join(root, 'data');
await fsp.mkdir(home, { recursive: true }); await fsp.mkdir(dataDir, { recursive: true });
const port = await freePort(); const frontendPort = await freePort();
const nodeUrl = `http://127.0.0.1:${port}`; const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const spawnOwned = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(root, `${name}.log`), { flags: 'a' });
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  return child;
};
const stop = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { return; }
  await waitFor('owned process exit', () => child.exitCode !== null || child.signalCode !== null, 20_000)
    .catch(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } });
};
const rest = async (route) => {
  const response = await fetch(`${nodeUrl}/rest${route}`, { headers: ownerHeaders({}) });
  if (!response.ok) throw new Error(`GET ${route}: ${response.status}`);
  return response.json();
};

let node; let frontend; let browser;
const startNode = async (listed) => {
  await stop(node);
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), APP_ENV: 'production',
    AUTOBYTEUS_SERVER_HOST: nodeUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, ...(listed ? { AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS: listed } : {}) });
  const keys = ['APP_ENV', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS', ...(listed ? ['AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS'] : [])];
  await fsp.writeFile(path.join(dataDir, '.env'), keys.map((k) => `${k}=${env[k]}`).join('\n') + '\n', { mode: 0o600 });
  node = spawnOwned(process.execPath, [path.join(serverDir, 'dist', 'app.js'), '--host', '0.0.0.0', '--port', String(port), '--data-dir', dataDir], serverDir, env, 'node');
  await waitFor('node health', async () => { if (node.exitCode !== null) throw new Error('node exited'); return (await fetch(`${nodeUrl}/rest/health`)).ok; });
};

try {
  note(`commit ${execFileSync('git', ['-C', repoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()}; ${new Date().toISOString()}; ${os.platform()} ${os.release()}; node ${process.version}`);
  await startNode(null);
  const own = (await rest('/remote-access/network')).network.localNetwork.addresses[0];
  const cidr = Object.values(os.networkInterfaces()).flat().find((entry) => entry.address === own).cidr;
  const [a, b, c, d] = own.split('.').map(Number);
  const otherHost = `${a}.${b}.${c}.${d === 77 ? 78 : 77}/32`;
  note(`this computer on its local network: ${cidr}`);

  const ws = nodeUrl.replace(/^http/, 'ws');
  frontend = spawnOwned(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: nodeUrl, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await waitFor('frontend', async () => (await fetch(frontendUrl)).ok);
  await waitForDevServerReady(frontendUrl, { timeoutMs: 300_000 });
  browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
    args: ['--use-mock-keychain', '--password-store=basic'], env: { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir() } });

  const see = async (name) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en' });
    await attachToBrowserContext(context);
    await context.addInitScript(() => window.localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    const page = await context.newPage();
    // Registered before the page loads: the gateway panel can ask for the addresses before its tab is clicked.
    const listed = page.waitForResponse((response) => response.url().includes('/rest/mcp-gateway/addresses'), { timeout: 300_000 });
    await page.goto(`${frontendUrl}/tools`, { waitUntil: 'load' });
    const sections = page.locator('header:has(h1:text-is("Tools")) nav button');
    await sections.nth(1).waitFor({ timeout: 180_000 });
    await waitFor('the gateway tab', async () => { await sections.nth(1).click(); return page.locator('#mcp-management-tab-gateway').isVisible(); });
    await page.locator('#mcp-management-tab-gateway').click();
    const answer = await (await listed).json();
    await page.getByTestId('mcp-gateway-token-value').waitFor({ timeout: 60_000 });
    await sleep(500);
    const reaches = await page.getByTestId('mcp-gateway-endpoint-row').evaluateAll((items) => items.map((item) => item.dataset.reach));
    const line = await page.getByTestId('mcp-gateway-local-network-refused').count();
    const allowed = (await rest('/remote-access/network')).network.localNetwork.allowed;
    await page.getByTestId('mcp-gateway-panel').screenshot({ path: path.join(outDir, `IMP-19-${name}.png`) });
    await context.close();
    return { reaches, line, allowed, refused: answer.localNetworkRefused, seen: `rows ${reaches.join(', ')}; line ${line}; localNetworkRefused ${answer.localNetworkRefused}; allowed in Phone Setup ${allowed}` };
  };

  for (const [id, listed, name, accepted] of [
    ['J1', cidr, 'listed-whole-network', true],
    ['J2', otherHost, 'listed-one-other-computer', true],
    ['J3', '172.31.255.0/24', 'listed-another-network', false],
    ['J4', null, 'nothing-listed', false],
  ]) {
    await startNode(listed);
    const seen = await see(name);
    check(id, `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=${listed ?? '(unset)'}: ${accepted ? 'the local-network row, no line' : 'no local-network row, the line'}`,
      seen.allowed === false && seen.reaches.includes('local-network') === accepted && seen.line === (accepted ? 0 : 1) && seen.refused === !accepted, seen.seen);
  }
} catch (error) {
  note(`FAIL probe ${error.stack ?? error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  await stop(frontend); await stop(node);
  if (process.exitCode) note(`logs kept in ${root}`); else await fsp.rm(root, { recursive: true, force: true });
  await fsp.writeFile(path.join(outDir, 'IMP-19-accepted-by-setting.txt'), `IMP-19 the gateway page when the local network is accepted only by the setting\ncommand: node evidence/IMP-19-accepted-by-setting.mjs <worktree> <evidence dir> (under env -i)\n\n${report.join('\n')}\n`);
}
