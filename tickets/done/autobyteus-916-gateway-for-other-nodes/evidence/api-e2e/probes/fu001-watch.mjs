// autobyteus-916 (diagnostic, FU-001): the two test nodes use each other's gateway. One call to the doubled tool name,
// watching the desktop node's network report, its response time and the connections from the other node.
import { execFileSync } from 'node:child_process';
import { log, sleep } from './lib.mjs';
import { attach, desktopApi } from './desktop.mjs';

const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const { token } = await api.rest('GET', '/mcp-gateway/token');
const port = new URL(info.backendUrl).port;
const connections = () => execFileSync('netstat', ['-an', '-p', 'tcp'], { encoding: 'utf8' }).split('\n')
  .filter((line) => line.includes(`.${port} `) && line.includes('192.168.2.172') && line.includes('ESTABLISHED')).length;
const load = () => execFileSync('sysctl', ['-n', 'vm.loadavg'], { encoding: 'utf8' }).trim();
const started = Date.now();
let done = false;
const call = fetch(`${info.backendUrl}/mcp/gateway`, {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'ab916_mac_echo', arguments: { text: 'loop' } } }),
  signal: AbortSignal.timeout(150_000),
}).then(async (response) => `${response.status} ${(await response.text()).slice(0, 200)}`, (error) => `failed: ${error.message}`)
  .finally(() => { done = true; });
let after = 0;
while (after < 8 && Date.now() - started < 180_000) {
  const asked = Date.now();
  const { localNetwork } = (await api.rest('GET', '/remote-access/network')).network;
  log(`t=${String(Math.round((asked - started) / 1000)).padStart(3)}s networkId=${localNetwork.networkId} allowed=${localNetwork.allowed} answer=${Date.now() - asked}ms connectionsFromOtherNode=${connections()} load=${load()}${done ? ' (call ended)' : ''}`);
  if (done) after += 1;
  await sleep(2000);
}
log('the call ended with:', await call);
await browser.close();
process.exit(0);
