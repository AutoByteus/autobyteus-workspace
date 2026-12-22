// E2E-05 (AC-002 other direction, AC-006, UC-002/004): the desktop node takes the Linux node's listed address through
// its real Bulk Import and Sync Tools controls; an agent on the desktop then calls a tool of the Linux node. Entries
// with a wrong certificate part are refused when they connect, with nothing sent; an https entry without one behaves
// as any https server.
// Env: AB916_INSTANCE, AB916_TART_DIR, AB916_WORK.
import fs from 'node:fs';
import path from 'node:path';
import {
  createRun, createScriptedAgent, log, openStream, startScriptedModel, terminateRun, turn, until,
} from './lib.mjs';
import { attach, desktopApi, evidence, inVm, openSettingsMcp } from './desktop.mjs';

const check = (label, ok, seen = '') => { log(`${ok ? 'PASS' : 'FAIL'} ${label}${seen ? ` | seen: ${seen}` : ''}`); if (!ok) process.exitCode = 1; };
const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const remote = JSON.parse(await inVm('cd ~/ab916/probes && ~/ab916/node/bin/node vm-journey.mjs gateway-secret', { input: JSON.stringify({ reach: 'local-network' }) }));
log('the Linux node lists:', remote.url);
const entry = (url) => ({ type: 'streamable-http', url, headers: { Authorization: `Bearer ${remote.token}` } });
const savedUrls = async () => Object.fromEntries((await api.gql('{ mcpServers { __typename ... on StreamableHttpMcpServerConfig { serverId url } ... on StdioMcpServerConfig { serverId } } }'))
  .mcpServers.map((server) => [server.serverId, server.url ?? '(stdio)']));

const bulkImport = async (servers) => {
  await openSettingsMcp(page);
  await page.getByRole('button', { name: 'Bulk Import', exact: true }).click();
  await page.locator('#bulk-json-input').fill(JSON.stringify({ mcpServers: servers }, null, 2));
  await page.locator('#bulk-json-input').locator('xpath=following::button[contains(., "Import")][1]').click();
};

await bulkImport({ autobyteus: entry(remote.url) });
await until('the entry saved', async () => (await savedUrls()).autobyteus === remote.url, 30_000);
log('saved on the desktop node:', await savedUrls());
await openSettingsMcp(page);
const card = page.locator('div.flex.flex-col', { has: page.getByRole('button', { name: 'Sync Tools' }) }).filter({ hasText: 'autobyteus' }).last();
await card.getByRole('button', { name: 'Sync Tools' }).click();
const tools = await until('the Linux node\'s tool registered', async () => {
  const names = (await api.gql('{ tools(origin: MCP) { name } }')).tools.map((tool) => tool.name);
  return names.includes('ab916_linux_echo') ? names : null;
}, 60_000, 500);
check('Sync Tools registers the Linux node\'s tool over https with the certificate part', true, tools.join(', '));
await page.waitForTimeout(1500);
await page.screenshot({ path: path.join(evidence, 'E2E-05-desktop-linux-node-tools.png') });

const model = await startScriptedModel({ toolName: 'ab916_linux_echo', port: 18918 });
const agent = await createScriptedAgent(api, { modelUrl: 'http://127.0.0.1:18918/v1', toolName: 'ab916_linux_echo', label: 'desktop' });
const workspace = path.join(process.env.AB916_WORK, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const runId = await createRun(api, agent, workspace);
const stream = await openStream(api, runId);
await turn(stream, 'Please use your tool.');
const result = model.results.at(-1)?.content ?? '';
check('the desktop agent\'s call ran on the Linux node', /ran on ubuntu \(linux\)/.test(result), result.slice(0, 200));
stream.close();
await terminateRun(api, runId);
await model.close();

const pin = remote.url.split('=')[1];
const plain = remote.url.split('#')[0];
await bulkImport({
  'ab916-http-with-part': entry(`${plain.replace('https://', 'http://')}#cert-sha256=${pin}`),
  'ab916-short-part': entry(`${plain}#cert-sha256=abc`),
  'ab916-no-part': entry(plain),
});
await until("the three entries saved", async () => { const ids = Object.keys(await savedUrls()); return ["ab916-http-with-part", "ab916-short-part", "ab916-no-part"].every((id) => ids.includes(id)); }, 30_000);
log('\nsaved like any entry (the requirement refuses them when they connect):', await savedUrls());

// Sync Tools on each, with a capture on the Linux node of anything the desktop node sends to its port meanwhile.
const sync = async (serverId) => {
  await openSettingsMcp(page);
  await inVm(`sudo rm -f ~/ab916/e2e05.pcap; sudo sh -c 'nohup tcpdump -U -i enp0s1 -w /home/admin/ab916/e2e05.pcap src host ${process.env.AB916_MAC_IP} and tcp dst port 8000 >/dev/null 2>&1 & echo $! > /home/admin/ab916/tcpdump.pid'; sleep 2`);
  const before = new Set((await page.locator('body').innerText()).split('\n'));
  await page.locator(`#mcp-server-${serverId}`).getByRole('button', { name: 'Sync Tools' }).click();
  const shown = await until(`a message for ${serverId}`, async () => {
    const fresh = (await page.locator('body').innerText()).split('\n').map((line) => line.trim()).filter((line) => line && !before.has(line));
    return fresh.some((line) => /fail|error|refus|certificate|success/i.test(line)) ? fresh.join(' / ') : null;
  }, 60_000, 300);
  await page.screenshot({ path: path.join(evidence, `E2E-05-sync-${serverId}.png`) });
  await inVm('sleep 1; sudo kill "$(cat ~/ab916/tcpdump.pid)"; sleep 1; sudo chmod 644 ~/ab916/e2e05.pcap');
  const packets = Number((await inVm("tcpdump -r ~/ab916/e2e05.pcap -n 2>/dev/null | wc -l")).trim());
  log(`Sync Tools on ${serverId}: ${shown.slice(0, 300)} | packets the desktop node sent to the Linux node: ${packets}`);
  return { shown, packets };
};
const httpWithPart = await sync('ab916-http-with-part');
const shortPart = await sync('ab916-short-part');
const noPart = await sync('ab916-no-part');
check('the entry with the part on http is refused and nothing is sent', /fail|refus|error/i.test(httpWithPart.shown) && httpWithPart.packets === 0, `${httpWithPart.packets} packets`);
check('the entry with a malformed part is refused and nothing is sent', /fail|refus|error/i.test(shortPart.shown) && shortPart.packets === 0, `${shortPart.packets} packets`);
check('without the part, the node\'s own certificate is refused as for any https server', /fail|error/i.test(noPart.shown) && noPart.packets > 0, `${noPart.packets} packets (a TLS handshake that ends at the certificate)`);
const saved = await savedUrls();
check('the https entry without a part is saved unchanged', saved['ab916-no-part'] === plain, saved['ab916-no-part']);
for (const serverId of ['ab916-http-with-part', 'ab916-short-part']) {
  const answer = (await api.gql('mutation($s:String!){discoverAndRegisterMcpServerTools(serverId:$s){success message}}', { s: serverId }).catch((error) => ({ discoverAndRegisterMcpServerTools: { success: false, message: error.message } }))).discoverAndRegisterMcpServerTools;
  log(`the node's own answer for ${serverId}:`, answer.success, answer.message.slice(0, 260));
  await api.gql('mutation($s:String!){deleteMcpServer(serverId:$s){success}}', { s: serverId });
}
await api.gql('mutation($s:String!){deleteMcpServer(serverId:$s){success}}', { s: 'ab916-no-part' });
log('server entries left:', Object.keys(await savedUrls()));
await browser.close();
process.exit(process.exitCode ?? 0);
