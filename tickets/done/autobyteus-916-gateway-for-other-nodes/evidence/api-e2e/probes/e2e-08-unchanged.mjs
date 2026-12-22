// E2E-08 (AC-006 and the unchanged behaviour): programs that are not AutoByteus, plain http, and public https.
// Env: AB916_INSTANCE, AB916_TART_DIR.
import { execFile } from 'node:child_process';
import { DISCOVER_MCP, IMPORT_MCP, log } from './lib.mjs';
import { attach, desktopApi, vmJourney } from './desktop.mjs';

const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const { token } = await api.rest('GET', '/mcp-gateway/token');
const port = new URL(info.backendUrl).port;
const lan = (await api.rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent(info.backendUrl)}`)).addresses.find((item) => item.reach === 'local-network').url;
const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'curl', version: '1' } } });
const curl = (url, withToken) => new Promise((resolve) => {
  // The token goes to curl on stdin (-H @-), never on the command line.
  const child = execFile('curl', ['-sS', '-m', '20', '-o', '/dev/null', '-w', 'HTTP %{http_code}', '-H', '@-', '-H', 'content-type: application/json', '-H', 'accept: application/json, text/event-stream', '-d', body, url],
    (error, stdout, stderr) => resolve(`${stdout}${error ? ` curl exit ${error.code}: ${stderr.trim().split('\n')[0]}` : ''}`));
  child.stdin.end(withToken ? `authorization: Bearer ${token}\n` : 'x-ab916: none\n');
});

log('--- curl on this computer (a program that does not check the fingerprint)');
log('https listed address, loopback host:', await curl(`https://127.0.0.1:${port}/mcp/gateway`, true));
log('https listed address, local-network host:', await curl(lan, true));
log('http window address, no token:', await curl(`${info.backendUrl}/mcp/gateway`, false));
log('http window address, with token:', await curl(`${info.backendUrl}/mcp/gateway`, true));

log('\n--- the Linux node with an http entry for the desktop node (no certificate part, as before the change)');
const http = `${lan.split('#')[0].replace('https://', 'http://')}`;
log('entry url:', http);
log((await vmJourney('delete', { serverId: 'autobyteus' })).trim());
log((await vmJourney('import', { configJson: JSON.stringify({ mcpServers: { 'ab916-plain-http': { type: 'streamable-http', url: http, headers: { Authorization: `Bearer ${token}` } } } }) })).trim());
log((await vmJourney('call', { toolName: 'ab916_mac_echo' })).trim().split('\n').filter((line) => /TOOL RESULT|ERROR/.test(line)).join('\n'));
log((await vmJourney('delete', { serverId: 'ab916-plain-http' })).trim());

log('\n--- a public https MCP server on the desktop node (no certificate part, ordinary certificate checking)');
const url = 'https://mcp.deepwiki.com/mcp';
const imported = (await api.gql(IMPORT_MCP, { j: JSON.stringify({ mcpServers: { 'ab916-public': { type: 'streamable-http', url } } }) })).importMcpServerConfigs;
log('import:', imported.message);
const found = (await api.gql(DISCOVER_MCP, { s: 'ab916-public' }).catch((error) => ({ discoverAndRegisterMcpServerTools: { success: false, message: error.message, discoveredTools: [] } }))).discoverAndRegisterMcpServerTools;
log('discover:', found.success, found.message, found.discoveredTools.map((tool) => tool.name));
await api.gql('mutation($s:String!){deleteMcpServer(serverId:$s){success}}', { s: 'ab916-public' });
await browser.close();
process.exit(0);
