// E2E-03 (AC-002, AC-004, UC-002): the desktop node's listed local-network address, called from the Linux machine:
// without a token, with a wrong one, with its own; other routes without a credential; then with the local network no
// longer accepted, and accepted again. Env: AB916_INSTANCE, AB916_TART_DIR.
import { log } from './lib.mjs';
import { attach, desktopApi, gatewayRows, openSettingsGateway, vmJourney } from './desktop.mjs';

const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const { token } = await api.rest('GET', '/mcp-gateway/token');
const network = (await api.rest('GET', '/remote-access/network')).network;
const networkId = network.localNetwork.networkId;
const list = await api.rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent(info.backendUrl)}`);
const url = list.addresses.find((item) => item.reach === 'local-network').url;
log('listed local-network address:', url);
const routes = [
  { method: 'GET', path: '/rest/health' },
  { method: 'GET', path: '/rest/mcp-gateway/token' },
  { method: 'GET', path: '/rest/vault/shared/keyrings' },
  { method: 'POST', path: '/rest/vault/shared/read', body: '{}' },
  { method: 'POST', path: '/graphql', body: '{"query":"{ __typename }"}' },
];

log('\n--- from the Linux machine, network accepted');
log((await vmJourney('raw', { url, token, routes })).trim());

const setAllowed = (allowed) => api.rest('PUT', `/remote-access/network/local-networks/${encodeURIComponent(networkId)}`, { allowed });
await setAllowed(false);
log('\n--- the local network withdrawn on the desktop node; allowed now:', (await api.rest('GET', '/remote-access/network')).network.localNetwork.allowed);
await openSettingsGateway(page);
log('page rows:', (await gatewayRows(page)).map((row) => row.reach));
log('refused line shown:', await page.getByTestId('mcp-gateway-local-network-refused').isVisible());
log((await vmJourney('raw', { url, token, routes: [{ method: 'GET', path: '/rest/health' }] })).trim());

await setAllowed(true);
log('\n--- allowed again');
await openSettingsGateway(page);
log('page rows:', (await gatewayRows(page)).map((row) => row.reach));
log((await vmJourney('raw', { url, token, routes: [] })).trim());
await browser.close();
process.exit(0);
