// API-12: isolated 789 node for native phone verification; derived from the 781 harness.
// Provide --root=<new temp folder> --phone-host=<LAN IPv4 or 10.0.2.2> --port=<port> --package=<extracted release>
import fs from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../../../../..');
const web = path.join(repo, 'autobyteus-web');
const server = path.join(repo, 'autobyteus-server-ts');
const { probeNodeEnvironment, ownerHeaders, redactCredentials } = await import(pathToFileURL(path.join(web, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
const { importPhoneProbeApplications, PHONE_PROBE_APPLICATIONS } = await import(pathToFileURL(path.join(web, 'tests/e2e/mobile-applications-781-cases.mjs')).href);

const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const root = path.resolve(arg('root'));
const phoneHost = arg('phone-host');
const port = Number(arg('port'));

const readback = process.argv.includes('--readback');
const nodeName = arg('name') ?? 'Apps Test Node';
if (!root || !phoneHost || !port) throw new Error('usage: --root= --phone-host= --port= --package=');
const MODEL = 'gemini-3.8-flash-low';
const RUNTIME = 'antigravity_cli';
const log = (...parts) => console.log(`[789-native] ${new Date().toISOString()} ${redactCredentials(parts.join(' '))}`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const dataDir = path.join(root, 'data');
const home = path.join(root, 'home');
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(home, { recursive: true });
const baseUrl = `http://127.0.0.1:${port}`;
if (!existsSync(path.join(dataDir, '.env'))) await fs.writeFile(path.join(dataDir, '.env'), `AUTOBYTEUS_SERVER_HOST=${baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\n`);
const serverLog = createWriteStream(path.join(root, 'server.log'), { flags: 'a' });
const child = spawn(process.execPath, [path.join(server, 'dist/app.js'), '--host', readback ? '127.0.0.1' : '0.0.0.0', '--port', String(port), '--data-dir', dataDir], {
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

if (readback) {
  const prior = JSON.parse(await fs.readFile(path.join(root, 'stack-info.json'), 'utf8'));
  const {status, body} = await rest('GET', appRoute(prior.applications['Lead Radar'], '/configuration'));
  if (status !== 200) { child.kill(); throw new Error('configuration: ' + status); }
  for (const {field, state} of body.fields) {
    if (field.kind !== 'secret' && state?.kind === 'VALUE') log(field.key, JSON.stringify(state.value));
  }
  await stop();
}
const info = {nodeName, port, phoneHost, controlPort: port+1, phoneOrigin: 'http://'+phoneHost+':'+port, applications:{}, setup:{}};
const linkUrl = info.phoneOrigin;
if (!(await gql('query { listApplications { name } }')).listApplications.some(entry => entry.name === 'Lead Radar')) {
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', {input:{sourceKind:'LOCAL_PATH',source:arg('package')}});
}
if (!(await gql('query { listApplications { name } }')).listApplications.some(entry => entry.name === 'Phone Probe')) {
  await importPhoneProbeApplications({ gql, packagesRoot: path.join(root, 'packages'), linkUrl, specs: PHONE_PROBE_APPLICATIONS.filter(spec => spec.localId === 'phone-probe') });
}
const all = (await gql('query { listApplications { id localApplicationId name } }')).listApplications;
for (const name of ['Lead Radar', 'Phone Probe']) info.applications[name] = all.find(entry => entry.name === name)?.id ?? null;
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
http.createServer(async (req,res) => {
  if(req.method === 'POST' && req.url === '/pairing') {
    await newPairing(); res.end("OK"); return;
  }
  res.end('ready');
}).listen(port + 1, '127.0.0.1');
