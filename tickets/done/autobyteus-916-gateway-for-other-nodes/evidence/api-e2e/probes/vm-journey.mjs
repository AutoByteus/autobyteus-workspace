// autobyteus-916 API/E2E: the steps taken on the Linux node in the test VM, as its owner takes them.
// Usage (in the VM): node vm-journey.mjs <command>   with one JSON request on stdin.
// Commands: register-echo, import, agent, call, addresses, configure, delete, raw, gateway-secret.
// `gateway-secret` writes this node's gateway token to stdout for the Mac script that pipes it on; nothing else does.
import fs from 'node:fs';
import os from 'node:os';
import {
  DISCOVER_MCP, IMPORT_MCP, createRun, createScriptedAgent, echoServerSource, log, nodeApi, openStream, rawCalls, redact,
  startScriptedModel, terminateRun, turn,
} from './lib.mjs';

const base = `${os.homedir()}/ab916`;
const api = nodeApi('http://127.0.0.1:8000', fs.readFileSync(`${base}/owner`, 'utf8').trim());
const modelPort = 18916;
const command = process.argv[2];
const request = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');

const importAndDiscover = async (configJson) => {
  const imported = (await api.gql(IMPORT_MCP, { j: configJson })).importMcpServerConfigs;
  log('import:', imported.message, imported.failures);
  if (!imported.success) return;
  for (const serverId of Object.keys(JSON.parse(configJson).mcpServers)) {
    const found = (await api.gql(DISCOVER_MCP, { s: serverId })).discoverAndRegisterMcpServerTools;
    log(`discover ${serverId}:`, found.success, found.message, found.discoveredTools.map((tool) => tool.name));
  }
};

if (command === 'register-echo') {
  fs.writeFileSync(`${base}/echo.mjs`, echoServerSource);
  await importAndDiscover(JSON.stringify({
    mcpServers: { [request.serverId]: { command: `${base}/node/bin/node`, args: [`${base}/echo.mjs`, request.toolName] } },
  }));
} else if (command === 'import') {
  await importAndDiscover(request.configJson);
} else if (command === 'agent' || command === 'call') {
  const model = await startScriptedModel({ toolName: request.toolName, port: modelPort });
  const stateFile = `${base}/agent-${request.toolName}.json`;
  if (command === 'agent' || !fs.existsSync(stateFile)) {
    const agent = await createScriptedAgent(api, { modelUrl: `http://127.0.0.1:${modelPort}/v1`, toolName: request.toolName, label: 'vm' });
    fs.writeFileSync(stateFile, JSON.stringify(agent));
    log('agent created for', request.toolName);
  }
  if (command === 'call') {
    const workspace = `${base}/workspace`;
    fs.mkdirSync(workspace, { recursive: true });
    const started = Date.now();
    const runId = await createRun(api, JSON.parse(fs.readFileSync(stateFile, 'utf8')), workspace);
    const stream = await openStream(api, runId);
    const frames = await turn(stream, 'Please use your tool.', 180_000);
    for (const call of model.calls) log('the model called the tool', call.direct ? 'directly' : 'through call_tool');
    for (const result of model.results) log('TOOL RESULT:', result.content.slice(0, 900));
    for (const frame of frames.filter((item) => item.type === 'ERROR')) log('ERROR frame:', redact(frame.payload).slice(0, 600));
    log(`turn took ${Date.now() - started} ms`);
    stream.close();
    log('terminate run:', (await terminateRun(api, runId)).success);
  }
  await model.close();
} else if (command === 'addresses') {
  const window = request.address ?? 'http://127.0.0.1:8000';
  log('window', window, '->', await api.rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent(window)}`));
} else if (command === 'configure') {
  const data = await api.gql('mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }', { input: request.input });
  log('configured', data.configureMcpServer.savedConfig.__typename);
} else if (command === 'delete') {
  log('deleted', request.serverId, (await api.gql('mutation($s:String!){deleteMcpServer(serverId:$s){success}}', { s: request.serverId })).deleteMcpServer.success);
} else if (command === 'raw') {
  await rawCalls(request);
} else if (command === 'gateway-secret') {
  const list = await api.rest('GET', '/mcp-gateway/addresses?address=http%3A%2F%2F127.0.0.1%3A8000');
  const url = list.addresses.find((item) => item.reach === request.reach)?.url;
  const { token } = await api.rest('GET', '/mcp-gateway/token');
  process.stdout.write(JSON.stringify({ url, token }));
} else {
  throw new Error(`unknown command ${command}`);
}
process.exit(0);
