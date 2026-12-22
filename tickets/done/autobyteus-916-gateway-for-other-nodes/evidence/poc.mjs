import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const dir = import.meta.dirname; const run = fs.mkdtempSync(path.join(dir, 'run-'));
const APP = '/Applications/AutoByteus.app/Contents'; const PA = 39695, PB = 38001;
const NAME = 'ab916-poc-node-b';
const cred = () => 'own_' + randomBytes(32).toString('base64url');
const secrets = []; const hide = (s) => secrets.reduce((t, v) => t.split(v).join('<secret>'), s);
const log = (...a) => console.log(hide(a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')));
const ca = cred(); let cb; secrets.push(ca);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const gql = async (port, c, query, variables = {}) => {
  const r = await fetch(`http://127.0.0.1:${port}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${c}` }, body: JSON.stringify({ query, variables }) });
  const j = await r.json(); if (!r.ok) throw new Error(r.status + JSON.stringify(j)); if (j.errors) throw new Error(JSON.stringify(j.errors.map((e) => e.message))); return j.data;
};
const health = async (port) => { for (let i = 0; i < 180; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/rest/health`)).ok) return; } catch {} await sleep(1000); } throw new Error('no health ' + port); };
const IMPORT = 'mutation($j:String!){importMcpServerConfigs(jsonString:$j){success message failures{serverId reason} storedSecrets{serverId field}}}';
const DISC = 'mutation($s:String!){discoverAndRegisterMcpServerTools(serverId:$s){success message discoveredTools{name}}}';
const gwToken = async (port, c) => { const t = (await (await fetch(`http://127.0.0.1:${port}/rest/mcp-gateway/token`, { headers: { authorization: `Bearer ${c}` } })).json()).token; secrets.push(t); return t; };
const callGw = async (url, token, name, args) => {
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: name ? 'tools/call' : 'tools/list', params: name ? { name, arguments: args } : {} }) });
  return `${r.status} ${(await r.text()).slice(0, 400)}`;
};
const cfg = (host, token, id = 'autobyteus') => JSON.stringify({ mcpServers: { [id]: { type: 'streamable-http', url: `http://${host}:${PA}/mcp/gateway`, headers: { Authorization: `Bearer ${token}` } } } });
let a;
try {
  fs.mkdirSync(path.join(run, 'home')); fs.mkdirSync(path.join(run, 'a')); fs.writeFileSync(path.join(run, 'a/.env'), '');
  const out = fs.openSync(path.join(run, 'a.log'), 'w');
  a = spawn(`${APP}/MacOS/AutoByteus`, [`${APP}/Resources/server/dist/app.js`, '--port', String(PA), '--data-dir', path.join(run, 'a')], { stdio: ['ignore', out, out], cwd: run,
    env: { ELECTRON_RUN_AS_NODE: '1', HOME: path.join(run, 'home'), PATH: '/usr/bin:/bin:/usr/sbin:/sbin', TMPDIR: os.tmpdir(), AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${PA}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: ca, APP_ENV: 'production', DB_TYPE: 'sqlite' } });
  execFileSync('docker', ['run', '-d', '--rm', '--name', NAME, '--pull', 'never', '-p', `127.0.0.1:${PB}:8000`, '-e', `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${PB}`, '--cap-add', 'SYS_ADMIN', '--security-opt', 'seccomp=unconfined', 'autobyteus/autobyteus-server:beta']);
  await health(PA); log('A up'); await health(PB); log('B up');
  { const SC = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>process.stdout.write(JSON.stringify({setupCode:JSON.parse(d).setupCode})));';
    const { setupCode } = JSON.parse(execFileSync('docker', ['exec', NAME, 'node', '-e', SC, '/home/autobyteus/data/node-access/local-control.sock']).toString());
    const x = await fetch(`http://127.0.0.1:${PB}/rest/node-access/setup-exchanges`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ setupCode, desktopName: 'poc' }) });
    cb = (await x.json()).credential; if (!cb) throw new Error('no B credential'); secrets.push(cb); }
  const node = process.execPath;
  log('A import', await gql(PA, ca, IMPORT, { j: JSON.stringify({ mcpServers: { poc: { command: node, args: [path.join(dir, 'mcp-echo.mjs'), 'A'] } } }) }));
  log('A discover', await gql(PA, ca, DISC, { s: 'poc' }));
  const ta = await gwToken(PA, ca), tb = await gwToken(PB, cb);
  const lan = execFileSync('ipconfig', ['getifaddr', 'en0']).toString().trim();
  const ts = Object.values(os.networkInterfaces()).flat().find((i) => i.address.startsWith('100.'))?.address;
  for (const [label, host] of [['host.docker.internal', 'host.docker.internal'], ['tailscale', ts], ['lan', lan], ['loopback', '127.0.0.1']]) {
    try {
      log(label, 'import', await gql(PB, cb, IMPORT, { j: cfg(host, ta) }));
      log(label, 'discover', await gql(PB, cb, DISC, { s: 'autobyteus' }));
      log(label, 'call through B', await callGw(`http://127.0.0.1:${PB}/mcp/gateway`, tb, 'poc_echo', { text: label }));
    } catch (e) { log(label, 'ERR', String(e.message)); }
    try { log(label, 'raw no-token from container', execFileSync('docker', ['exec', NAME, 'sh', '-c', `curl -s -m 5 -o - -w ' %{http_code}' -X POST http://${host}:${PA}/mcp/gateway`]).toString()); } catch (e) { log(label, 'raw ERR', String(e.message).slice(0, 200)); }
  }
  // Two-way: A also uses B.
  log('two-way: B back to A over host.docker.internal', await gql(PB, cb, IMPORT, { j: cfg('host.docker.internal', ta) }), await gql(PB, cb, DISC, { s: 'autobyteus' }));
  log('A imports B', await gql(PA, ca, IMPORT, { j: JSON.stringify({ mcpServers: { autobyteus: { type: 'streamable-http', url: `http://127.0.0.1:${PB}/mcp/gateway`, headers: { Authorization: `Bearer ${tb}` } } } }) }), await gql(PA, ca, DISC, { s: 'autobyteus' }));
  const t0 = Date.now(); let r; try { r = await callGw(`http://127.0.0.1:${PA}/mcp/gateway`, ta, 'poc_echo', { text: 'loop?' }); } catch (e) { r = 'ERR ' + e.message; }
  log('two-way call on A', r, `${Date.now() - t0} ms`);
} catch (e) { log('FAILED', String(e.stack)); }
finally {
  try { fs.writeFileSync(path.join(run, 'b.log'), hide(execFileSync('docker', ['logs', NAME], { stdio: ['ignore', 'pipe', 'pipe'] }).toString())); } catch {}
  try { execFileSync('docker', ['rm', '-f', '-v', NAME]); } catch (e) { log('rm', String(e.message)); }
  a?.kill('SIGTERM'); await sleep(3000); a?.kill('SIGKILL'); log('run dir', run);
}
