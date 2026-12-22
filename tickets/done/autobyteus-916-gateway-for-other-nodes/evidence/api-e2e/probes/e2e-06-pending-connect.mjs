// E2E-06 (CR-002) through a running node: the other computer does not answer (its packets are dropped), so the
// desktop node's connect to it stays pending. Then (A) the person saves that MCP server entry again while another
// program's call is connecting, and (B) stops an agent whose MCP server is connecting. Both are timed.
// Needs: the desktop node holds the VM node's gateway as MCP server `request.serverId` (from E2E-05).
// Env: AB916_INSTANCE, AB916_TART_DIR, AB916_MAC_IP, AB916_WORK.
import fs from 'node:fs';
import path from 'node:path';
import {
  IMPORT_MCP, createRun, createScriptedAgent, log, openStream, redact, sleep, startScriptedModel, terminateRun, until,
} from './lib.mjs';
import { attach, desktopApi, inVm } from './desktop.mjs';

const macIp = process.env.AB916_MAC_IP;
const toolName = 'ab916_linux_echo';
const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
const { token } = await api.rest('GET', '/mcp-gateway/token');
const remote = JSON.parse(await inVm('cd ~/ab916/probes && ~/ab916/node/bin/node vm-journey.mjs gateway-secret', { input: JSON.stringify({ reach: 'local-network' }) }));
const configJson = JSON.stringify({ mcpServers: { autobyteus: { type: 'streamable-http', url: remote.url, headers: { Authorization: `Bearer ${remote.token}` } } } });
log('the other node:', remote.url);

const drop = `-p tcp --dport 8000 -s ${macIp} -j DROP`;
const block = () => inVm(`sudo iptables -I INPUT ${drop}`);
const unblock = () => inVm(`sudo iptables -L INPUT -v -n | grep -c DROP >/dev/null && sudo iptables -L INPUT -v -n | grep DROP | awk '{print "dropped packets: "$1}'; while sudo iptables -C INPUT ${drop} 2>/dev/null; do sudo iptables -D INPUT ${drop}; done`);
const gatewayCall = async () => {
  const response = await fetch(`${info.backendUrl}/mcp/gateway`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: toolName, arguments: { text: 'from a program on the Mac' } } }),
    signal: AbortSignal.timeout(120_000),
  });
  return `${response.status} ${(await response.text()).replace(/\s+/g, ' ').slice(0, 260)}`;
};
const save = async () => {
  const started = Date.now();
  const imported = (await api.gql(IMPORT_MCP, { j: configJson })).importMcpServerConfigs;
  return { ms: Date.now() - started, message: imported.message };
};

try {
  // Reachable: the entry works.
  log('\nsave (other node reachable):', await save());
  log('gateway call (reachable):', redact(await gatewayCall()));

  log('\n--- A. save the entry while a gateway caller\'s connect is pending');
  for (let round = 1; round <= 3; round += 1) {
    await save(); // closes the gateway's earlier instance, so the next call has to connect
    await block();
    const started = Date.now();
    let callMs = null;
    const call = gatewayCall().then((value) => { callMs = Date.now() - started; return value; }, (error) => { callMs = Date.now() - started; return `failed: ${error.message}`; });
    await sleep(1500);
    log(`round ${round}: the call is still connecting after 1.5 s: ${callMs === null}`);
    const saved = await save();
    const answer = await call;
    log(`round ${round}: SAVE took ${saved.ms} ms (${saved.message}); the pending call ended after ${callMs} ms: ${redact(answer)}`);
    log(`round ${round}: ${(await unblock()).trim()}`);
  }

  log('\n--- B. stop an agent whose MCP server is connecting');
  const model = await startScriptedModel({ toolName, port: 18918 });
  const agent = await createScriptedAgent(api, { modelUrl: `http://127.0.0.1:18918/v1`, toolName, label: 'stop' });
  const workspace = path.join(process.env.AB916_WORK, 'workspace');
  fs.mkdirSync(workspace, { recursive: true });
  for (let round = 1; round <= 3; round += 1) {
    await block();
    let started = Date.now();
    const runId = await createRun(api, agent, workspace);
    const createMs = Date.now() - started;
    const stream = await openStream(api, runId);
    stream.send('Please use your tool.');
    await sleep(1500);
    const turnEnded = stream.frames.some((frame) => frame.type === 'TURN_COMPLETED' || frame.type === 'ERROR');
    const toolResults = model.results.length;
    started = Date.now();
    const stopped = await terminateRun(api, runId);
    log(`round ${round}: createAgentRun ${createMs} ms; after 1.5 s turn ended=${turnEnded}, tool results=${toolResults}; STOP took ${Date.now() - started} ms (success=${stopped.success})`);
    stream.close();
    log(`round ${round}: ${(await unblock()).trim()}`);
    await sleep(12_000); // let any connect left over end before the next round
  }
  await model.close();
} finally {
  await unblock();
  await browser.close();
}
process.exit(0);
