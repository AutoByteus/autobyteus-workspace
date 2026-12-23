// E2E-07 (AC-003, UC-001): a node in Docker on this Mac takes the desktop node's "Docker on this computer" address,
// and its agent calls a tool of the desktop node. The container runs the server package built from the commit under
// test (mounted over the image's built-in one), with its own container and volume names and a loopback-only port.
// Env: AB916_INSTANCE, AB916_WORK, AB916_PACKAGE (the built server package), DOCKER_CONFIG.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  DISCOVER_MCP, IMPORT_MCP, createRun, createScriptedAgent, log, nodeApi, openStream, redact, startScriptedModel,
  terminateRun, turn, until,
} from './lib.mjs';
import { attach, copyFor, desktopApi, fillToken, openSettingsGateway, probes } from './desktop.mjs';

const name = 'ab916-e2e-docker-node';
const nodeUrl = 'http://127.0.0.1:18001';
const modelPort = 18917;
const credentialFile = path.join(process.env.AB916_WORK, 'docker-owner');
const docker = (args, options = {}) => execFileSync('docker', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options });

if (!fs.existsSync(credentialFile)) {
  const { randomBytes } = await import('node:crypto');
  fs.writeFileSync(credentialFile, `own_${randomBytes(32).toString('base64url')}`, { mode: 0o600 });
}
const credential = fs.readFileSync(credentialFile, 'utf8').trim();

if (!docker(['ps', '-a', '--filter', `name=^${name}$`, '--format', '{{.Names}}']).trim()) {
  const boot = 'mkdir -p "$AUTOBYTEUS_DATA_DIR"; [ -f "$AUTOBYTEUS_DATA_DIR/.env" ] || printf "APP_ENV=production\\nAUTOBYTEUS_SERVER_HOST=http://localhost:8000\\n" > "$AUTOBYTEUS_DATA_DIR/.env"; exec node /opt/autobyteus/starter/starter.mjs --launch-credential-from-env';
  docker(['run', '-d', '--name', name, '-p', '127.0.0.1:18001:8000',
    '-v', `${name}-data:/home/autobyteus/data`, '-v', `${name}-packages:/home/autobyteus/server-packages`,
    '-v', `${process.env.AB916_PACKAGE}:/opt/autobyteus/server-package:ro`,
    '-e', 'AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL', '-e', 'AUTOBYTEUS_DATA_DIR=/home/autobyteus/data',
    '--entrypoint', 'bash', 'autobyteus/autobyteus-server:beta', '-c', boot,
  ], { env: { ...process.env, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential } });
}
await until('the Docker node', async () => (await fetch(`${nodeUrl}/rest/health`)).ok, 240_000, 1000);
log('container:', docker(['ps', '--filter', `name=^${name}$`, '--format', '{{.Names}} {{.Image}} {{.Status}} {{.Ports}}']).trim());
log('package mounted:', docker(['exec', name, 'bash', '-c', 'grep -m1 version /opt/autobyteus/server-package/server-package.json; ls /opt/autobyteus/server-package/dist/mcp-gateway/mcp-gateway-addresses.js; ls /.dockerenv']).replace(/\s+/g, ' '));
const nodeDocker = nodeApi(nodeUrl, credential);

const { browser, page, info } = await attach();
const api = await desktopApi(page, info);
await openSettingsGateway(page);
const { address, configText } = await copyFor(page, 'docker-same-computer');
log('copied address:', address);
const { token, serverId, configJson } = await fillToken(page, configText);
await browser.close();

const imported = (await nodeDocker.gql(IMPORT_MCP, { j: configJson })).importMcpServerConfigs;
log('Docker node, import:', imported.message, imported.failures);
const found = (await nodeDocker.gql(DISCOVER_MCP, { s: serverId })).discoverAndRegisterMcpServerTools;
log('Docker node, discover:', found.success, found.message, found.discoveredTools.map((tool) => tool.name));

const model = await startScriptedModel({ toolName: 'ab916_mac_echo', port: modelPort });
const agent = await createScriptedAgent(nodeDocker, { modelUrl: `http://host.docker.internal:${modelPort}/v1`, toolName: 'ab916_mac_echo', label: 'docker' });
const runId = await createRun(nodeDocker, agent, '/home/autobyteus/workspace');
const stream = await openStream(nodeDocker, runId);
const frames = await turn(stream, 'Please use your tool.', 180_000);
for (const call of model.calls) log('the model called the tool', call.direct ? 'directly' : 'through call_tool');
for (const result of model.results) log('TOOL RESULT:', result.content.slice(0, 900));
for (const frame of frames.filter((item) => item.type === 'ERROR')) log('ERROR frame:', redact(frame.payload).slice(0, 600));
stream.close();
log('terminate run:', (await terminateRun(nodeDocker, runId)).success);
await model.close();

log('\n--- from inside the container: the copied address without and with the token');
for (const file of ['lib.mjs', 'raw.mjs', 'secret-scan.mjs']) docker(['cp', path.join(probes, file), `${name}:/tmp/${file}`]);
log(docker(['exec', '-i', name, 'node', '/tmp/raw.mjs'], { input: JSON.stringify({ url: address, token, routes: [{ method: 'GET', path: '/rest/mcp-gateway/token' }] }) }).trim());

log('\n--- logs of both nodes (the gateway token must not be in any log)');
log(docker(['exec', '-i', name, 'node', '/tmp/secret-scan.mjs', '/home/autobyteus/data'], { input: token }).trim());
const containerLog = path.join(process.env.AB916_WORK, 'docker-node.log');
fs.writeFileSync(containerLog, docker(['logs', name], { stdio: ['ignore', 'pipe', 'pipe'] }));
log(execFileSync(process.execPath, [path.join(probes, 'secret-scan.mjs'), containerLog, info.logPath], { input: token, encoding: 'utf8' }).trim());
process.exit(0);
