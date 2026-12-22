// autobyteus-916 API-07: an MCP server entry saved with the certificate part, and one without it, still work after
// both nodes restart. Two built test servers on this computer with their own data folders: A has the tool, B saves
// A's addresses. The listed https name resolves only in a container, so it is swapped for loopback, as in API-01.
// macOS only. Needs `pnpm -C autobyteus-server-ts build`. Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" node api-07-saved-entry-restart.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DISCOVER_MCP, IMPORT_MCP, echoServerSource, log, nodeApi } from './lib.mjs';
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from '../../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';

const roots = { A: path.join(testRuntimeRoot, `ab916-restart-a-${process.pid}`), B: path.join(testRuntimeRoot, `ab916-restart-b-${process.pid}`) };
const servers = {};
const outputs = [];
const tokens = [];
let failed = 0;
const check = (ok, label, seen) => { if (!ok) failed += 1; log(`${ok ? 'PASS' : 'FAIL'} ${label} | seen: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`); };

const start = async (name, port) => {
  servers[name] = await startBuiltTestServer({ runtimeRoot: roots[name], ...(port ? { port } : {}) });
  const node = servers[name];
  node.api = nodeApi(`http://127.0.0.1:${node.port}`, node.ownerCredential);
  return node;
};
const stop = async (name) => { outputs.push(servers[name].output()); await servers[name].stop(); delete servers[name]; };
const listedUrl = async (a) => {
  const list = await a.api.rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent('http://127.0.0.1:1')}`);
  return list.addresses.find(({ reach }) => reach === 'docker-same-computer').url;
};
const gatewayCall = async (node, token, method, params) => {
  const response = await fetch(`http://127.0.0.1:${node.port}/mcp/gateway`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  return { status: response.status, body: await response.text() };
};
const savedUrls = async (b) => (await b.api.gql('query{ mcpServers { __typename ... on StreamableHttpMcpServerConfig { serverId url } } }'))
  .mcpServers.filter((entry) => entry.serverId).map(({ serverId, url }) => [serverId, url]);
const discover = async (b, serverId) => (await b.api.gql(DISCOVER_MCP, { s: serverId })).discoverAndRegisterMcpServerTools;

try {
  const a = await start('A');
  const script = path.join(roots.A, 'echo.mjs');
  fs.writeFileSync(script, echoServerSource);
  await a.api.gql(IMPORT_MCP, { j: JSON.stringify({ mcpServers: { echo: { command: process.execPath, args: [script, 'ab916_restart_echo'] } } }) });
  await discover(a, 'echo');
  const { token } = await a.api.rest('GET', '/mcp-gateway/token');
  tokens.push(token);
  const listed = await listedUrl(a);
  const pinned = listed.replace('host.docker.internal', '127.0.0.1');
  const plain = `http://127.0.0.1:${a.port}/mcp/gateway`;
  log(`A lists: ${listed}`);

  let b = await start('B');
  const headers = { Authorization: `Bearer ${token}` };
  const entry = (url) => ({ type: 'streamable-http', url, headers });
  const imported = (await b.api.gql(IMPORT_MCP, { j: JSON.stringify({ mcpServers: { 'ab916-plain': entry(plain), 'ab916-pinned': entry(pinned) } }) })).importMcpServerConfigs;
  log(`B import: ${imported.message}`);
  for (const id of ['ab916-plain', 'ab916-pinned']) {
    const result = await discover(b, id);
    check(result.success, `before the restart, Sync Tools on ${id}`, result.message);
  }
  const before = await savedUrls(b);

  const portA = a.port;
  await stop('B');
  await stop('A');
  const a2 = await start('A', portA);
  b = await start('B');
  log('both nodes restarted with their own data folders');
  check((await listedUrl(a2)) === listed, 'A lists the same address with the same certificate part after its restart', await listedUrl(a2));
  const after = await savedUrls(b);
  check(JSON.stringify(after) === JSON.stringify(before) && after.some(([, url]) => url === pinned), 'B holds both entries unchanged', after);

  const { token: tokenB } = await b.api.rest('GET', '/mcp-gateway/token');
  tokens.push(tokenB);
  for (const id of ['ab916-plain', 'ab916-pinned']) {
    const result = await discover(b, id);
    check(result.success, `after the restart, Sync Tools on ${id}`, result.message);
    // The last registered entry owns the tool name, so this call goes through the entry just synced.
    const call = await gatewayCall(b, tokenB, 'tools/call', { name: 'ab916_restart_echo', arguments: { text: `after restart via ${id}` } });
    check(call.status === 200 && call.body.includes(`after restart via ${id}`), `after the restart, a tool call through ${id}`, `${call.status} ${call.body.slice(0, 200)}`);
  }
} finally {
  for (const name of Object.keys(servers)) await stop(name).catch((error) => log(`stop ${name}: ${error.message}`));
  log(`server output of ${outputs.length} runs: gateway tokens=${outputs.reduce((sum, text) => sum + tokens.reduce((n, t) => n + text.split(t).length - 1, 0), 0)}`);
  for (const root of Object.values(roots)) await removeOwnedTestRuntime(root);
}
process.exitCode = failed ? 1 : 0;
