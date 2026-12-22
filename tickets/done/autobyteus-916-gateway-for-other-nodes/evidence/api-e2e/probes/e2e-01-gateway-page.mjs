// E2E-01 (AC-001, AC-004, UC-001/002): the MCP Gateway page in the desktop app built from the commit under test.
// Fresh data: the local network is not accepted. The person follows the page's link to Phone setup, accepts the
// network there, comes back, picks an address and copies it. The person's own clipboard is not touched.
// Env: AB916_INSTANCE.
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { createHash } from 'node:crypto';
import { log, until } from './lib.mjs';
import { attach, copyFor, desktopApi, evidence, gatewayRows, openSettingsGateway } from './desktop.mjs';

const check = (label, ok, seen = '') => { log(`${ok ? 'PASS' : 'FAIL'} ${label}${seen ? ` | seen: ${seen}` : ''}`); if (!ok) process.exitCode = 1; };
const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const port = new URL(info.backendUrl).port;
const panel = () => page.getByTestId('mcp-gateway-panel');
const refused = () => page.getByTestId('mcp-gateway-local-network-refused');
const describe = (rows) => rows.map((row) => `${row.reach}=${row.url}`).join(' ; ');
const served = (host) => new Promise((resolve, reject) => {
  const socket = tls.connect({ host, port: Number(port), rejectUnauthorized: false }, () => {
    resolve(createHash('sha256').update(socket.getPeerCertificate(true).raw).digest('base64url'));
    socket.destroy();
  });
  socket.on('error', reject);
});

const before = (await api.rest('GET', '/remote-access/network')).network;
log('node network before:', { allowed: before.localNetwork.allowed, addresses: before.localNetwork.addresses });
await openSettingsGateway(page);
const first = await gatewayRows(page);
log('rows before:', describe(first));
check('the first row is the window\'s own http address', first[0]?.url === `${info.backendUrl}/mcp/gateway`, first[0]?.url);
check('a "Docker on this computer" row is listed (macOS, window on this computer)', first.some((row) => row.reach === 'docker-same-computer'));
check('no local-network row while the network is not accepted', !first.some((row) => row.reach === 'local-network'));
const line = await refused().isVisible() ? (await refused().textContent()).replace(/\s+/g, ' ').trim() : '';
check('the page says the local network is not accepted and links to Phone setup', Boolean(line) && (await refused().locator('a').getAttribute('href'))?.includes('nodeTab=phoneSetup'), line);
await panel().screenshot({ path: path.join(evidence, 'E2E-01-desktop-network-not-allowed.png') });

await refused().locator('a').click();
await page.getByTestId('phone-tab-local_network').waitFor();
check('the link opens Phone setup', /nodeTab=phoneSetup/.test(page.url()), page.url().replace(/^.*?#/, '#'));
await page.getByTestId('phone-tab-local_network').click();
await page.getByTestId('phone-wifi-question').waitFor();
const action = page.getByTestId('phone-show-qr');
log('pressing on Same Wi-Fi:', (await action.textContent()).trim());
await action.click();
await until('the local network accepted', async () => (await api.rest('GET', '/remote-access/network')).network.localNetwork.allowed === true, 30_000);
log('the node now accepts its local network');

await openSettingsGateway(page);
await until('the local-network row', async () => (await gatewayRows(page)).some((row) => row.reach === 'local-network'), 30_000);
const after = await gatewayRows(page);
log('rows after:', describe(after));
const local = after.find((row) => row.reach === 'local-network');
check('the local-network row has this computer\'s address', before.localNetwork.addresses.some((address) => local?.url.startsWith(`https://${address}:${port}/mcp/gateway#cert-sha256=`)), local?.url);
check('the refused line is gone', !(await refused().count()));
check('the https note is shown', await page.getByTestId('mcp-gateway-https-note').isVisible(), (await page.getByTestId('mcp-gateway-https-note').textContent()).replace(/\s+/g, ' ').trim());
const fingerprint = await served('127.0.0.1');
for (const row of after.slice(1)) {
  check(`${row.reach}: https, with the fingerprint of the certificate the node's port serves`, new RegExp(`^https://[^#]+:${port}/mcp/gateway#cert-sha256=${fingerprint}$`).test(row.url), row.url);
}
await panel().screenshot({ path: path.join(evidence, 'E2E-01-desktop-addresses.png') });

for (const row of after) {
  const { address, configText } = await copyFor(page, row.reach);
  const entry = Object.values(JSON.parse(configText).mcpServers)[0];
  check(`${row.reach}: both copy buttons give that address, the JSON with a placeholder and no token`, address === row.url && entry.url === row.url && !/mcpg_/.test(configText), `${address} | Authorization: ${entry.headers.Authorization}`);
}
const { configText } = await copyFor(page, 'local-network');
log('copied JSON for the local network:\n' + configText);
await panel().screenshot({ path: path.join(evidence, 'E2E-01-desktop-local-network-chosen.png') });
fs.writeFileSync(path.join(process.env.AB916_WORK, 'listed.json'), JSON.stringify({ fingerprint, rows: after.map(({ reach, url }) => ({ reach, url })) }));
await browser.close();
