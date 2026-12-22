// autobyteus-916 API/E2E: drive the isolated desktop instance built from the commit under test, over its own
// loopback control endpoint. AB916_INSTANCE names the file holding `isolated-app start`'s JSON.
// The window's owner credential and the gateway token are held in memory only and never written or printed.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { nodeApi, redact, until } from './lib.mjs';

export const probes = path.dirname(fileURLToPath(import.meta.url));
export const evidence = path.dirname(probes);
export const worktree = path.resolve(probes, '../../../../../..');
const { chromium } = createRequire(path.join(worktree, 'autobyteus-web/package.json'))('playwright-core');

export const instance = () => JSON.parse(fs.readFileSync(process.env.AB916_INSTANCE, 'utf8')).result;

export const attach = async () => {
  const info = instance();
  const browser = await chromium.connectOverCDP(info.controlEndpoint);
  const context = browser.contexts()[0];
  const page = await until('the app window', () => context.pages().find((item) => !item.url().startsWith('devtools://')), 60_000);
  page.setDefaultTimeout(60_000);
  return { info, browser, context, page };
};

/** The owner API of the instance's own node, with the credential its window sends. */
export const desktopApi = async (page, info) => {
  let credential = null;
  const listener = async (request) => {
    if (credential || !request.url().startsWith(info.backendUrl)) return;
    const value = (await request.allHeaders().catch(() => ({}))).authorization;
    if (value?.startsWith('Bearer own_')) credential = value.slice('Bearer '.length);
  };
  page.on('request', listener);
  await page.reload({ waitUntil: 'load' });
  await until('a window request carrying the owner credential', () => credential, 60_000);
  page.off('request', listener);
  return nodeApi(info.backendUrl, credential);
};

/** Settings → MCP Servers, from wherever the window is; another section is opened first so the page loads anew. */
export const openSettingsMcp = async (page) => {
  const back = page.getByText('Back to Workspace', { exact: true });
  if (!(await back.isVisible())) await page.getByText('Settings', { exact: true }).last().click();
  await page.getByRole('button', { name: 'Language', exact: true }).click();
  await page.getByRole('button', { name: 'MCP Servers', exact: true }).click();
};

export const openSettingsGateway = async (page) => {
  await openSettingsMcp(page);
  await page.locator('#mcp-management-tab-gateway').click();
  await page.getByTestId('mcp-gateway-panel').waitFor();
  await page.getByTestId('mcp-gateway-token-value').waitFor();
  await page.waitForTimeout(1500); // the https rows arrive with their own request
};

export const gatewayRows = (page) => page.getByTestId('mcp-gateway-endpoint-row').evaluateAll((items) => items.map((item) => ({
  reach: item.getAttribute('data-reach'),
  url: item.querySelector('[data-testid="mcp-gateway-endpoint"]')?.textContent.trim(),
  label: item.textContent.replace(/\s+/g, ' ').trim().slice(0, 160),
  checked: item.querySelector('input[type="radio"]')?.checked ?? null,
})));

/** Replaces the page's clipboard, so the person's own clipboard is never touched. */
export const captureClipboard = (page) => page.evaluate(() => {
  window.__ab916Copied = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__ab916Copied.push(text); } } });
});
export const copied = (page) => page.evaluate(() => window.__ab916Copied);

/** Chooses one listed address and returns what the page's two copy buttons put on the clipboard. */
export const copyFor = async (page, reach) => {
  await captureClipboard(page);
  const row = page.locator(`[data-testid="mcp-gateway-endpoint-row"][data-reach="${reach}"]`);
  await row.locator('input[type="radio"]').check();
  await row.getByTestId('mcp-gateway-copy-endpoint').click();
  await page.getByTestId('mcp-gateway-copy-json').click();
  const [address, configText] = await until('both copies', async () => {
    const values = await copied(page);
    return values.length >= 2 ? values : null;
  }, 15_000);
  return { address, configText };
};

/** What the owner does with the copied JSON: press Show, and put the token where the placeholder is. */
export const fillToken = async (page, configText) => {
  const value = page.getByTestId('mcp-gateway-token-value');
  await page.getByTestId('mcp-gateway-token-show').click();
  const token = await until('the shown token', async () => {
    const text = (await value.textContent())?.trim() || (await value.inputValue().catch(() => ''));
    return /^mcpg_[A-Za-z0-9_-]{20,}$/.test(text) ? text : null;
  }, 15_000);
  await page.getByTestId('mcp-gateway-token-show').click();
  const config = JSON.parse(configText);
  const [serverId] = Object.keys(config.mcpServers);
  config.mcpServers[serverId].headers.Authorization = `Bearer ${token}`;
  return { token, serverId, configJson: JSON.stringify(config) };
};

/** Runs a command in the test VM; `input` goes to its stdin and is never put on a command line. */
export const inVm = (script, { input = '', timeout = 600_000 } = {}) => new Promise((resolve, reject) => {
  const tart = `${process.env.AB916_TART_DIR}/x/tart.app/Contents/MacOS/tart`;
  const child = execFile(tart, ['exec', '-i', 'ab916-linux', 'bash', '-c', script], {
    env: { ...process.env, TART_HOME: `${process.env.AB916_TART_DIR}/home` }, timeout, maxBuffer: 32 * 1024 * 1024,
  }, (error, stdout, stderr) => {
    if (error) reject(new Error(`in VM: ${redact(stderr || stdout || error.message).slice(-1500)}`));
    else resolve(stdout);
  });
  child.stdin.end(input);
});

export const vmJourney = (command, request = {}) => inVm(
  `cd ~/ab916/probes && ~/ab916/node/bin/node vm-journey.mjs ${command}`, { input: JSON.stringify(request) },
);
