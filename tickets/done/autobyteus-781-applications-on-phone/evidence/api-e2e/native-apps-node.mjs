// Temporary (autobyteus-781 API/E2E, API-10..12): one isolated node for the real iOS and Android apps.
// Usage: node native-apps-node.mjs --root=<new dir> --phone-host=<LAN IPv4 | 10.0.2.2> --port=<p> --link-port=<p>
//
// - The node is this worktree's `autobyteus-server-ts/dist/app.js`, bound to 0.0.0.0 with its own HOME, data root and
//   port, the scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`) as its Antigravity runtime and a launch owner
//   credential of its own (never the user's node, data or keys; no provider key anywhere).
// - Applications: Lead Radar and Proofline from the public signed list (as the user installs them), each slot set to the
//   scripted AGY runtime and a model it lists, each required secret given a made-up value; Phone Probe (the phone probe's
//   test application, `mobile-applications-781-cases.mjs`) whose link button asks for `http://<phone-host>:<link-port>/781-link/…`,
//   served here and recorded. Lead Radar is started (Running), Proofline and Phone Probe are left stopped.
// - Phone Access on; one pairing session for `http://<phone-host>:<port>`: its link goes to `<root>/secrets.json` (mode 600,
//   read by the UI test only, never printed). `<root>/stack-info.json` names ids, ports and the owner REST endpoint.
// - Control: `GET http://127.0.0.1:<port+1>/` answers the link hits and a few owner reads (running applications, devices);
//   `POST /stop-app?id=` stops an application as the owner (as the computer does); `POST /pairing` writes a new pairing
//   link to the secrets file. SIGINT/SIGTERM stops the node. Started again on the same root, it keeps the node's data.
import fs from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../../../..');
const web = path.join(repo, 'autobyteus-web');
const server = path.join(repo, 'autobyteus-server-ts');
const { probeNodeEnvironment, ownerHeaders, redactCredentials } = await import(pathToFileURL(path.join(web, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
const { importPhoneProbeApplications, PHONE_PROBE_APPLICATIONS } = await import(pathToFileURL(path.join(web, 'tests/e2e/mobile-applications-781-cases.mjs')).href);

const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const root = path.resolve(arg('root'));
const phoneHost = arg('phone-host');
const port = Number(arg('port'));
const linkPort = Number(arg('link-port'));
const nodeName = arg('name') ?? 'Apps Test Node';
if (!root || !phoneHost || !port || !linkPort) throw new Error('usage: --root= --phone-host= --port= --link-port=');
const MODEL = 'gemini-3.8-flash-low';
const RUNTIME = 'antigravity_cli';
const log = (...parts) => console.log(`[781-native] ${new Date().toISOString()} ${redactCredentials(parts.join(' '))}`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const dataDir = path.join(root, 'data');
const home = path.join(root, 'home');
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(home, { recursive: true });
const baseUrl = `http://127.0.0.1:${port}`;
if (!existsSync(path.join(dataDir, '.env'))) await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
const serverLog = createWriteStream(path.join(root, 'server.log'), { flags: 'a' });
const child = spawn(process.execPath, [path.join(server, 'dist/app.js'), '--host', '0.0.0.0', '--port', String(port), '--data-dir', dataDir], {
  cwd: server, stdio: ['ignore', 'pipe', 'pipe'],
  env: { PATH: process.env.PATH, HOME: home, TMPDIR: process.env.TMPDIR, APP_ENV: 'test', LOG_LEVEL: 'WARN', AUTOBYTEUS_HTTP_ACCESS_LOG_MODE: 'all',
    AUTOBYTEUS_SERVER_HOST: baseUrl, ANTIGRAVITY_CLI_COMMAND: path.join(server, 'tests/fixtures/agy-failure-cli.mjs'), ...probeNodeEnvironment() } });
child.stdout.pipe(serverLog); child.stderr.pipe(serverLog);
const stop = async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await Promise.race([new Promise(r => child.once('close', r)), sleep(15_000)]); if (child.exitCode === null) child.kill('SIGKILL'); } process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
for (let i = 0; ; i += 1) {
  if (child.exitCode !== null) throw new Error(`node exited ${child.exitCode}`);
  if (await fetch(`${baseUrl}/rest/health`).then(r => r.ok).catch(() => false)) break;
  if (i > 240) throw new Error('node not healthy in 120 s');
  await sleep(500);
}
log('node healthy on', port);

const gql = async (query, variables) => {
  const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors).slice(0, 600));
  return body.data;
};
const rest = async (method, route, body) => {
  const response = await fetch(`${baseUrl}/rest${route}`, { method, headers: ownerHeaders(body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  let parsed = null; try { parsed = JSON.parse(text); } catch { parsed = text; }
  return { status: response.status, body: parsed };
};
const appRoute = (id, suffix) => `/applications/${encodeURIComponent(id)}${suffix}`;

// ---- the outside-link recorder ---------------------------------------------------------------------------------------
const linkHits = [];
const linkServer = http.createServer((request, response) => { linkHits.push({ at: Date.now(), path: request.url, userAgent: request.headers['user-agent'] ?? null }); response.setHeader('content-type', 'text/html'); response.end('<!doctype html><meta name="viewport" content="width=device-width"><title>Outside link 781</title><h1>Outside link 781</h1>'); });
await new Promise(resolve => linkServer.listen(linkPort, '0.0.0.0', resolve));
const linkUrl = `http://${phoneHost}:${linkPort}/781-link/lead?q=phone`;

// ---- applications ----------------------------------------------------------------------------------------------------
const info = { nodeName, port, phoneHost, linkPort, controlPort: port + 1, phoneOrigin: `http://${phoneHost}:${port}`, linkUrl, applications: {}, setup: {} };
const listing = (await gql('query { applicationListing(refresh: true) { status items { listingId name version installedVersion } } }')).applicationListing;
info.setup.listing = { status: listing.status, items: listing.items.map(item => `${item.name} ${item.version}`) };
for (const item of listing.items.filter(entry => /Lead Radar|Proofline/.test(entry.name) && !entry.installedVersion)) {
  await gql('mutation($id: String!) { installListedApplication(listingId: $id) { status } }', { id: item.listingId });
  log('installed', item.name, item.version);
}
// A restart of this script on the same root keeps what is installed (the node's data) and adds only what is missing.
if (!(await gql('query { listApplications { name } }')).listApplications.some(entry => entry.name === 'Phone Probe')) {
  await importPhoneProbeApplications({ gql, packagesRoot: path.join(root, 'packages'), linkUrl, specs: PHONE_PROBE_APPLICATIONS.filter(spec => spec.localId === 'phone-probe') });
}
const all = (await gql('query { listApplications { id localApplicationId name } }')).listApplications;
for (const name of ['Lead Radar', 'Proofline', 'Phone Probe']) info.applications[name] = all.find(entry => entry.name === name)?.id ?? null;
if (Object.values(info.applications).some(id => !id)) throw new Error(`applications missing: ${JSON.stringify(info.applications)}`);

/** Every slot on the scripted AGY runtime and its model; every required secret a made-up value (no real key). */
for (const [name, id] of Object.entries(info.applications)) {
  const view = (await rest('GET', appRoute(id, '/execution-resource-configurations'))).body;
  const slots = [];
  for (const slot of view.slots ?? []) {
    const key = slot.slot.slotKey;
    const kind = slot.slot.defaultExecutionResourceRef?.kind ?? slot.effectiveConfiguration?.kind;
    const body = kind === 'AGENT_TEAM'
      ? { launchOverride: { kind: 'AGENT_TEAM', defaults: { runtimeKind: RUNTIME, llmModelIdentifier: MODEL },
        memberProfiles: (slot.effectiveConfiguration?.leaves ?? []).map(leaf => ({ memberAddress: leaf.memberAddress, displayName: leaf.displayName,
          agentDefinitionId: leaf.agentDefinitionId, runtimeKind: RUNTIME, llmModelIdentifier: MODEL })) } }
      : { launchOverride: { kind: 'AGENT', runtimeKind: RUNTIME, llmModelIdentifier: MODEL } };
    const put = await rest('PUT', appRoute(id, `/execution-resource-configurations/${encodeURIComponent(key)}`), body);
    slots.push({ key, kind, status: put.status, readiness: put.body?.readiness?.status ?? null });
  }
  const configuration = (await rest('GET', appRoute(id, '/configuration'))).body;
  const secrets = (configuration.fields ?? []).filter(entry => entry.field.kind === 'secret' && entry.field.required);
  const set = secrets.length ? await rest('PUT', appRoute(id, '/configuration'), { changes: secrets.map(entry => ({ key: entry.field.key, action: 'SET_SECRET', secret: `made-up-781-${entry.field.key}` })) }) : null;
  const readiness = (await rest('GET', appRoute(id, '/execution-resource-configurations'))).body?.readiness ?? null;
  info.setup[name] = { slots, requiredSecrets: secrets.map(entry => entry.field.key), secretsSet: set?.status ?? null, readiness };
  log('set up', name, JSON.stringify(info.setup[name]));
}
const leadStart = await rest('POST', appRoute(info.applications['Lead Radar'], '/backend/ensure-ready'));
info.setup.leadRadarStarted = leadStart.status;

// ---- Phone Access and the pairing link -------------------------------------------------------------------------------
info.setup.phoneAccess = (await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status;
/** A new one-time pairing session; its link only into the mode-600 secrets file. */
const newPairing = async () => {
  const pairing = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: info.phoneOrigin, serverName: nodeName, trustedPrivateHttpAcknowledged: true });
  if (pairing.status !== 201 || !pairing.body?.mobileUrl) throw new Error(`pairing session ${pairing.status}`);
  await fs.rm(path.join(root, 'secrets.json'), { force: true });
  await fs.writeFile(path.join(root, 'secrets.json'), JSON.stringify({ lanPairingLink: pairing.body.mobileUrl }), { mode: 0o600 });
  return { pairing: 'written' };
};
await newPairing();
await fs.writeFile(path.join(root, 'stack-info.json'), `${JSON.stringify(info, null, 2)}\n`);
log('ready', JSON.stringify({ ...info, setup: undefined }));

// ---- control ---------------------------------------------------------------------------------------------------------
const runningIds = async () => {
  const WebSocket = createRequire(path.join(web, 'package.json'))('ws');
  const socket = new WebSocket(`${baseUrl.replace(/^http/, 'ws')}/ws/applications/running`, { headers: ownerHeaders() });
  try {
    return await new Promise((resolve, reject) => { socket.once('message', data => resolve(JSON.parse(String(data)).payload)); socket.once('error', reject); setTimeout(() => reject(new Error('no frame')), 10_000); });
  } finally { socket.close(); }
};
http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://control');
  let out;
  try {
    if (request.method === 'POST' && url.pathname === '/stop-app') out = await rest('POST', appRoute(url.searchParams.get('id'), '/backend/stop'));
    else if (request.method === 'POST' && url.pathname === '/pairing') out = await newPairing();
    else {
      const running = await runningIds();
      const names = Object.fromEntries(Object.entries(info.applications).map(([name, id]) => [id, name]));
      out = { linkHits, running: running.applications.map(entry => names[entry.applicationId ?? entry.id] ?? 'other'), nodeInstanceId: running.nodeInstanceId,
        devices: ((await rest('GET', '/remote-access/devices')).body?.devices ?? []).map(device => ({ name: device.name ?? device.deviceName ?? null, revoked: Boolean(device.revokedAt) })) };
    }
  } catch (error) { out = { error: String(error) }; }
  response.setHeader('content-type', 'application/json');
  response.end(redactCredentials(JSON.stringify(out)).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…'));
}).listen(port + 1, '127.0.0.1');
