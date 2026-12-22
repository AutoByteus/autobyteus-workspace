#!/usr/bin/env node
// autobyteus-916 IMP-10: the MCP Gateway page rendered against a test-owned node, and one real connection with the copied
// address. Implementation self-check, not API/E2E.
//
// Usage: node IMP-10-rendered-gateway-page.mjs <worktree> <output-dir>
//   after `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-ts build`.
//
// Owned and removed at the end: `autobyteus-server-ts/dist/app.js` on 0.0.0.0 with a temporary data folder and HOME and
// the probe's own launch credential; `nuxt dev` pointed at it; headless Chrome. The system clipboard is not touched (the
// page's clipboard is replaced). The gateway token is never shown, printed or saved.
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
const appEntry = path.join(serverDir, 'dist', 'app.js');
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const fixtures = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')));
const { waitForDevServerReady } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/dev-server-ready.mjs')));
const { HttpManagedMcpServer } = await import(pathToFileURL(path.join(repoDir, 'autobyteus-ts/dist/tools/mcp/server/http-managed-mcp-server.js')));
const { StreamableHttpMcpServerConfig } = await import(pathToFileURL(path.join(repoDir, 'autobyteus-ts/dist/tools/mcp/types.js')));
const { attachToBrowserContext, ownerHeaders, redactCredentials, withNodeCredential } = fixtures;
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const report = [];
// The computer's tailnet name is not part of the evidence.
const note = (line) => { const text = redactCredentials(line).replace(/[A-Za-z0-9-]+\.tail[0-9a-f]+\.ts\.net/g, '<tailnet-host>'); report.push(text); console.log(text); };
const check = (id, what, ok, seen = '') => { note(`${ok ? 'PASS' : 'FAIL'} ${id} ${what}${seen ? ` | seen: ${seen}` : ''}`); if (!ok) process.exitCode = 1; };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (what, predicate, timeout = 120_000) => {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { const value = await predicate(); if (value) return value; } catch (error) { last = error; } await sleep(250); }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
};
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer(); server.once('error', reject);
  server.listen(0, '0.0.0.0', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'autobyteus-916-rendered-'));
const home = path.join(root, 'home'); const dataDir = path.join(root, 'data');
await fsp.mkdir(home, { recursive: true }); await fsp.mkdir(dataDir, { recursive: true });
const port = await freePort(); const frontendPort = await freePort();
const nodeUrl = `http://127.0.0.1:${port}`; const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const children = [];
const spawnOwned = (cmd, args, cwd, env, name) => {
  const log = fs.createWriteStream(path.join(root, `${name}.log`));
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  children.push(child);
  return child;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${nodeUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new Error(`${method} ${route}: ${response.status}`);
  return response.json();
};

let browser;
try {
  note(`commit ${execFileSync('git', ['-C', repoDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()}; ${new Date().toISOString()}; ${os.platform()} ${os.release()}; node ${process.version}`);
  const nodeEnv = withNodeCredential({ PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), APP_ENV: 'production',
    AUTOBYTEUS_SERVER_HOST: nodeUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl });
  await fsp.writeFile(path.join(dataDir, '.env'), ['APP_ENV', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS'].map((k) => `${k}=${nodeEnv[k]}`).join('\n') + '\n', { mode: 0o600 });
  const node = spawnOwned(process.execPath, [appEntry, '--host', '0.0.0.0', '--port', String(port), '--data-dir', dataDir], serverDir, nodeEnv, 'node');
  await waitFor('node health', async () => { if (node.exitCode !== null) throw new Error('node exited'); return (await fetch(`${nodeUrl}/rest/health`)).ok; }, 300_000);

  const ws = nodeUrl.replace(/^http/, 'ws');
  spawnOwned(process.execPath, [path.join(webDir, 'node_modules/nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir(), NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: nodeUrl, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await waitFor('frontend', async () => (await fetch(frontendUrl)).ok, 300_000);
  await waitForDevServerReady(frontendUrl, { timeoutMs: 300_000 });

  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-mock-keychain', '--password-store=basic'],
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: os.tmpdir() } });
  const openContext = async (viewport, language) => {
    const context = await browser.newContext({ viewport, locale: language });
    await attachToBrowserContext(context);
    await context.addInitScript((mode) => {
      window.localStorage.setItem('autobyteus.localization.preference-mode', mode);
      window.__copied = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__copied.push(text); } } });
    }, language);
    return context;
  };
  const openGateway = async (page) => {
    await page.goto(`${frontendUrl}/tools`, { waitUntil: 'load' });
    const sections = page.locator('header:has(h1:text-is("Tools")) nav button');
    await sections.nth(1).waitFor({ timeout: 120_000 });
    await waitFor('the gateway tab', async () => { await sections.nth(1).click(); return page.locator('#mcp-management-tab-gateway').isVisible(); });
    await page.locator('#mcp-management-tab-gateway').click();
    await page.getByTestId('mcp-gateway-panel').waitFor();
    await page.getByTestId('mcp-gateway-token-value').waitFor({ timeout: 60_000 });
  };
  const rows = (page) => page.getByTestId('mcp-gateway-endpoint-row').evaluateAll((items) => items.map((item) => ({
    reach: item.dataset.reach,
    label: item.querySelector('label span').textContent.trim(),
    url: item.querySelector('[data-testid="mcp-gateway-endpoint"]').title,
    radio: Boolean(item.querySelector('input[type="radio"]')),
    checked: Boolean(item.querySelector('input[type="radio"]')?.checked),
  })));
  const configUrl = async (page) => JSON.parse(await page.locator('[data-testid="mcp-gateway-panel"] pre code').textContent()).mcpServers.autobyteus.url;
  const shot = async (page, name) => { await page.getByTestId('mcp-gateway-panel').screenshot({ path: path.join(outDir, `IMP-10-${name}.png`) }); };
  const describe = (list) => list.map((row) => `${row.reach}${row.checked ? '*' : ''}`).join(', ');
  const listed = async () => rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent(nodeUrl)}`);
  const problems = [];

  const context = await openContext({ width: 1280, height: 900 }, 'en');
  const page = await context.newPage();
  const elsewhere = [];
  const report1 = (text) => (page.url().startsWith(`${frontendUrl}/tools`) ? problems : elsewhere).push(text);
  page.on('pageerror', (error) => report1(`pageerror ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error' || /Vue warn|intlify/.test(message.text())) report1(`console ${message.type()} ${message.text()} @ ${message.location().url}`); });
  page.on('requestfailed', (request) => { report1(`requestfailed ${request.method()} ${request.url().split('?')[0]} ${request.failure()?.errorText}`); });

  // A: the local network is not accepted yet (the node's start state).
  const before = await rest('GET', '/remote-access/network');
  note(`node network at start: localNetwork=${before.network.localNetwork ? `allowed ${before.network.localNetwork.allowed}, ${before.network.localNetwork.addresses.length} address(es)` : 'none'}; tailscale ${before.network.tailscale ? 'yes' : 'no'}; container ${before.network.runsInContainer}`);
  await openGateway(page);
  const a = await rows(page);
  check('A1', 'local network not accepted: no local-network row', !a.some((row) => row.reach === 'local-network'), describe(a));
  const refused = page.getByTestId('mcp-gateway-local-network-refused');
  check('A2', 'the refused line and its link are shown', await refused.isVisible() && (await refused.locator('a').getAttribute('href')) === '/nodes?nodeTab=phoneSetup', (await refused.textContent()).trim());
  check('A3', 'window row first, radios picked on it, config uses it', a[0].reach === 'window' && a[0].url === `${nodeUrl}/mcp/gateway` && (a.length === 1 || a[0].checked) && (await configUrl(page)) === `${nodeUrl}/mcp/gateway`, await configUrl(page));
  await shot(page, 'en-local-network-not-allowed');
  const listedBefore = await listed();
  note(`addresses the node lists while the local network is not accepted: ${listedBefore.addresses.map((entry) => entry.reach).join(', ') || 'none'}; localNetworkRefused=${listedBefore.localNetworkRefused}`);
  await refused.locator('a').click();
  await waitFor('the phone setup tab', async () => page.url().includes('/nodes?nodeTab=phoneSetup'));
  await page.getByTestId('phone-tab-local_network').waitFor({ timeout: 180_000 });
  check('A4', 'the link opens Phone setup', /nodeTab=phoneSetup/.test(page.url()) && await page.getByTestId('phone-tab-local_network').isVisible(), page.url().replace(frontendUrl, ''));
  await page.getByTestId('phone-tab-local_network').click();
  await page.getByTestId('phone-wifi-question').waitFor();
  const action = page.getByTestId('phone-show-qr');
  const actionLabel = (await action.textContent()).trim();
  await page.getByTestId('phone-panel-local_network').screenshot({ path: path.join(outDir, 'IMP-10-en-phone-setup-from-the-link.png') });
  // The press is the decision. Nothing is saved after it: the panel then shows a pairing QR code.
  await action.click();
  await waitFor('the local network accepted', async () => (await rest('GET', '/remote-access/network')).network.localNetwork.allowed === true);
  check('A5', 'on its Same Wi-Fi tab the question is asked, and one press accepts the local network', true, `button "${actionLabel}"`);

  // B: the local network accepted.
  const networkId = before.network.localNetwork.networkId;
  await openGateway(page);
  const b = await rows(page);
  const local = b.find((row) => row.reach === 'local-network');
  check('B1', 'opened again after accepting: the local-network row is there and the refused line is gone (AC-004)', Boolean(local) && !(await page.getByTestId('mcp-gateway-local-network-refused').count()), describe(b));
  check('B2', 'every listed row is https with the certificate part', b.slice(1).every((row) => /^https:\/\/[^#]+\/mcp\/gateway#cert-sha256=[A-Za-z0-9_-]{43}$/.test(row.url)), b.slice(1).map((row) => row.url).join(' '));
  check('B3', 'the https note is shown with a choice', await page.getByTestId('mcp-gateway-https-note').isVisible());
  await shot(page, 'en-addresses');

  // Each box: whether it overflows; for the certificate part, the width it has on screen, whether it is cut, and whether
  // it took a line of its own.
  const measureBoxes = (target) => target.getByTestId('mcp-gateway-endpoint').evaluateAll((boxes) => boxes.map((box) => {
    const [shown, part] = box.children;
    const panel = box.closest('[data-testid="mcp-gateway-panel"]');
    return { overflows: box.scrollWidth > box.clientWidth + 1, insidePanel: box.getBoundingClientRect().right <= panel.getBoundingClientRect().right + 1,
      partWidth: part ? Math.round(part.getBoundingClientRect().width) : null, cut: part ? part.scrollWidth > part.clientWidth : null,
      ownLine: part ? part.getBoundingClientRect().top >= shown.getBoundingClientRect().bottom - 1 : null };
  }));
  const partSeen = (box) => !box.overflows && box.insidePanel && (box.partWidth === null || box.partWidth >= 45);
  const wide = await measureBoxes(page);
  check('E0', 'at 1280px every certificate part is visible, cut, inside its box', wide.every(partSeen), JSON.stringify(wide));

  // C: pick a row, copy it, copy the config.
  const index = b.findIndex((row) => row.reach === 'local-network');
  await page.getByTestId('mcp-gateway-endpoint-row').nth(index).locator('input[type="radio"]').check();
  check('C1', 'picking a row puts its whole address in the config', (await configUrl(page)) === local.url, await configUrl(page));
  await page.getByTestId('mcp-gateway-endpoint-row').nth(index).getByTestId('mcp-gateway-copy-endpoint').click();
  await page.getByTestId('mcp-gateway-copy-json').click();
  const copied = await page.evaluate(() => window.__copied);
  check('C2', 'Copy copies the whole address; Copy JSON holds it', copied[0] === local.url && JSON.parse(copied[1]).mcpServers.autobyteus.url === local.url, copied[0]);
  check('C3', 'the config holds a placeholder, never the token', !/mcpg_/.test(copied[1]) && !/mcpg_/.test(await page.locator('[data-testid="mcp-gateway-panel"] pre code').textContent()));

  // D: keyboard. Radios move with the arrows; Tab reaches each Copy; Enter copies.
  await page.getByTestId('mcp-gateway-endpoint-row').nth(0).locator('input[type="radio"]').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  const d = await rows(page);
  check('D1', 'arrow keys move the choice, and the config follows', d[1].checked && (await configUrl(page)) === d[1].url, describe(d));
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => ({ testid: document.activeElement?.dataset.testid, describedBy: document.getElementById(document.activeElement?.getAttribute('aria-describedby') ?? '')?.textContent.trim() }));
  await shot(page, 'en-keyboard-focus');
  await page.evaluate(() => { window.__copied = []; });
  await page.keyboard.press('Enter');
  const byKeyboard = await page.evaluate(() => window.__copied);
  check('D2', 'Tab from a radio reaches a Copy button named by its row, and Enter copies that row', focused.testid === 'mcp-gateway-copy-endpoint' && byKeyboard.length === 1 && d.some((row) => row.url === byKeyboard[0] && row.label === focused.describedBy), `${focused.testid} "${focused.describedBy}"`);

  // E: narrow window.
  await page.setViewportSize({ width: 420, height: 900 });
  await sleep(500);
  const narrow = await measureBoxes(page);
  check('E1', 'at 420px every address box keeps inside the page, and every certificate part is still visible', narrow.every(partSeen), JSON.stringify(narrow));
  await shot(page, 'en-narrow');
  await page.setViewportSize({ width: 1280, height: 900 });

  // F: the address list cannot be read.
  const failing = await openContext({ width: 1280, height: 900 }, 'en');
  await failing.route('**/rest/mcp-gateway/addresses**', (route) => route.fulfill({ status: 500, body: '{}' }));
  const failingPage = await failing.newPage();
  await openGateway(failingPage);
  await sleep(1000);
  const f = await rows(failingPage);
  check('F1', 'list request fails: only the window row, no radio, no note or line, config works', f.length === 1 && !f[0].radio && !(await failingPage.getByTestId('mcp-gateway-https-note').count()) && !(await failingPage.getByTestId('mcp-gateway-local-network-refused').count()) && (await configUrl(failingPage)) === `${nodeUrl}/mcp/gateway`, describe(f));
  await shot(failingPage, 'en-list-unavailable');
  await failing.close();

  // G: Chinese.
  const chinese = await openContext({ width: 1280, height: 900 }, 'zh-CN');
  const zhPage = await chinese.newPage();
  zhPage.on('console', (message) => { if (/Vue warn|intlify/.test(message.text())) problems.push(`console zh ${message.text()}`); });
  await openGateway(zhPage);
  await sleep(1000);
  const zh = await rows(zhPage);
  check('G1', 'Chinese: every row label and the note are Chinese', zh.every((row) => /[\u4e00-\u9fff]/.test(row.label)) && /[\u4e00-\u9fff]/.test(await zhPage.getByTestId('mcp-gateway-https-note').textContent()), zh.map((row) => row.label).join(' / '));
  await shot(zhPage, 'zh-addresses');
  await chinese.close();
  await rest('PUT', `/remote-access/network/local-networks/${encodeURIComponent(networkId)}`, { allowed: false });
  const chineseRefused = await openContext({ width: 1280, height: 900 }, 'zh-CN');
  const zhRefused = await chineseRefused.newPage();
  await openGateway(zhRefused);
  await sleep(1000);
  const line = zhRefused.getByTestId('mcp-gateway-local-network-refused');
  check('G2', 'Chinese: the refused line', await line.isVisible() && /[\u4e00-\u9fff]/.test(await line.textContent()), (await line.textContent()).trim());
  await shot(zhRefused, 'zh-local-network-not-allowed');
  await chineseRefused.close();

  check('P1', 'no page errors, console errors, failed requests or missing-text warnings on the gateway page', problems.length === 0, [...new Set(problems)].slice(0, 8).join(' || '));
  note(`seen on other pages (Phone setup), not the gateway page: ${[...new Set(elsewhere)].slice(0, 4).join(' || ') || 'nothing'}`);

  // H: the built MCP client connects with the copied local-network address and the node's token (never printed), and
  // calls a tool of an MCP server configured on the node (evidence/mcp-echo.mjs). From this computer, so the node admits
  // it by its own-address rule whether or not the local network is allowed (NA-3): refusal needs a second machine.
  const gql = async (query, variables) => {
    const body = await (await fetch(`${nodeUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
    if (body.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(body.errors).slice(0, 300)}`);
    return body.data;
  };
  await gql('mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { ... on StdioMcpServerConfig { serverId } } } }',
    { input: { serverId: 'echo', transportType: 'STDIO', enabled: true, stdioConfig: { command: process.execPath, args: [path.join(outDir, 'mcp-echo.mjs'), 'node-under-test'] } } });
  const discovered = await gql('mutation($serverId: String!) { discoverAndRegisterMcpServerTools(serverId: $serverId) { success message discoveredTools { name } } }', { serverId: 'echo' });
  note(`node MCP server: ${discovered.discoverAndRegisterMcpServerTools.message}`);
  const { token } = await rest('GET', '/mcp-gateway/token');
  const through = async (url) => {
    const server = new HttpManagedMcpServer(new StreamableHttpMcpServerConfig({ server_id: 'gateway', url, token, enabled: true }));
    try {
      await server.connect();
      const names = (await server.listRemoteTools()).map((tool) => tool.name);
      const answer = names.includes('poc_echo') ? JSON.stringify((await server.callTool('poc_echo', { text: 'hello' })).content) : '';
      return { names, answer };
    } catch (error) { return { error: `${error.name}: ${error.message}` }; }
    finally { await server.close(); }
  };
  await rest('PUT', `/remote-access/network/local-networks/${encodeURIComponent(networkId)}`, { allowed: true });
  for (const [id, row] of b.filter((entry) => entry.reach === 'local-network' || entry.reach === 'private-network').map((entry, i) => [`H${i + 1}`, entry])) {
    const real = await through(row.url);
    check(id, `the copied ${row.reach} address and token list and call the node's tool`, /from node-under-test/.test(real.answer ?? ''), real.error ?? `${real.names.join(', ')} -> ${real.answer}`);
  }
  const wrong = local.url.replace(/#cert-sha256=.*/, `#cert-sha256=${'A'.repeat(43)}`);
  const other = await through(wrong);
  check('H3', 'another certificate part: refused as another computer', /Another computer answered/.test(other.error ?? ''), other.error);
  check('H4', 'no error text holds the token', !other.error?.includes(token));
} catch (error) {
  note(`FAIL probe ${error.stack ?? error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  for (const child of children) { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ } }
  await sleep(3000);
  for (const child of children) { if (child.exitCode === null && child.signalCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } } }
  if (process.exitCode) note(`logs kept in ${root}`); else await fsp.rm(root, { recursive: true, force: true });
  await fsp.writeFile(path.join(outDir, 'IMP-10-rendered-gateway-page.txt'), `IMP-10 rendered check of the MCP Gateway page\ncommand: node evidence/IMP-10-rendered-gateway-page.mjs <worktree> <evidence dir> (under env -i)\n\n${report.join('\n')}\n`);
}
