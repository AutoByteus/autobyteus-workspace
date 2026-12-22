// Two-node https probe. Node A: the installed app's server, own process, scratch HOME and data. Node B: throwaway container
// from the local beta image with only its MCP client file patched to use pinned-fetch.mjs. Test tokens only.
import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const dir = import.meta.dirname; const run = fs.mkdtempSync(path.join(dir, 'run-'));
const APP = '/Applications/AutoByteus.app/Contents', PA = 39695, PB = 38001, NAME = 'ab916-poc-node-b';
const PKG = '/opt/autobyteus/server-package/node_modules/.pnpm/autobyteus-ts@file+autobyteus-ts_@modelcontextprotocol+sdk@1.32.1_zod@4.3.6__ws@8.22.0/node_modules/autobyteus-ts/dist/tools/mcp/server/';
const secrets = []; const hide = (s) => secrets.reduce((t, v) => t.split(v).join('<secret>'), s);
const log = (...a) => console.log(hide(a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')));
const ca = 'own_' + randomBytes(32).toString('base64url'); secrets.push(ca); let cb, a;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rest = async (port, c, p, method = 'GET', body) => (await fetch(`http://127.0.0.1:${port}/rest${p}`, { method, headers: { authorization: `Bearer ${c}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })).json();
const gql = async (port, c, query, variables) => { const j = await (await fetch(`http://127.0.0.1:${port}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${c}` }, body: JSON.stringify({ query, variables }) })).json(); if (j.errors) throw new Error(JSON.stringify(j.errors.map((e) => e.message))); return j.data; };
const health = async (port) => { for (let i = 0; i < 180; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/rest/health`)).ok) return; } catch {} await sleep(1000); } throw new Error('no health ' + port); };
const IMPORT = 'mutation($j:String!){importMcpServerConfigs(jsonString:$j){success message failures{serverId reason} storedSecrets{serverId field}}}';
const DISC = 'mutation($s:String!){discoverAndRegisterMcpServerTools(serverId:$s){success message discoveredTools{name}}}';
const SHOW = 'query{mcpServers{__typename ... on StreamableHttpMcpServerConfig{serverId url}}}';
const call = async (port, token, name, args) => { const r = await fetch(`http://127.0.0.1:${port}/mcp/gateway`, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }); return `${r.status} ${(await r.text()).slice(0, 300)}`; };
try {
  fs.mkdirSync(path.join(run, 'home')); fs.mkdirSync(path.join(run, 'a')); fs.writeFileSync(path.join(run, 'a/.env'), '');
  const out = fs.openSync(path.join(run, 'a.log'), 'w');
  a = spawn(`${APP}/MacOS/AutoByteus`, [`${APP}/Resources/server/dist/app.js`, '--port', String(PA), '--data-dir', path.join(run, 'a')], { stdio: ['ignore', out, out], cwd: run,
    env: { ELECTRON_RUN_AS_NODE: '1', HOME: path.join(run, 'home'), PATH: '/usr/bin:/bin:/usr/sbin:/sbin', TMPDIR: os.tmpdir(), AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${PA}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: ca, APP_ENV: 'production', DB_TYPE: 'sqlite' } });
  execFileSync('docker', ['create', '--rm', '--name', NAME, '--pull', 'never', '-p', `127.0.0.1:${PB}:8000`, '-e', `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${PB}`, '--cap-add', 'SYS_ADMIN', '--security-opt', 'seccomp=unconfined', 'autobyteus/autobyteus-server:beta']);
  const file = path.join(run, 'client.js'); execFileSync('docker', ['cp', `${NAME}:${PKG}http-managed-mcp-server.js`, file]);
  const before = fs.readFileSync(file, 'utf8');
  const after = `import { pinnedFetchFor } from './pinned-fetch.mjs';\n` + before.replace(/const transport = new StreamableHTTPClientTransport\(new URL\(config\.url\), \{/, 'const pinned = pinnedFetchFor(new URL(config.url));\n        if (pinned) this.registerCleanup(() => pinned.close());\n        const transport = new StreamableHTTPClientTransport(new URL(config.url), {\n            ...(pinned && { fetch: pinned.fetch }),');
  if (after.length < before.length + 200) throw new Error('patch did not apply');
  fs.writeFileSync(file, after); fs.chmodSync(file, 0o644);
  execFileSync('docker', ['cp', file, `${NAME}:${PKG}http-managed-mcp-server.js`]); execFileSync('docker', ['cp', path.join(dir, 'pinned-fetch.mjs'), `${NAME}:${PKG}pinned-fetch.mjs`]);
  execFileSync('docker', ['start', NAME]);
  await health(PA); log('A up'); await health(PB); log('B up');
  const SC = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>process.stdout.write(JSON.stringify({setupCode:JSON.parse(d).setupCode})));';
  const { setupCode } = JSON.parse(execFileSync('docker', ['exec', NAME, 'node', '-e', SC, '/home/autobyteus/data/node-access/local-control.sock']).toString());
  cb = (await (await fetch(`http://127.0.0.1:${PB}/rest/node-access/setup-exchanges`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ setupCode, desktopName: 'poc' }) })).json()).credential; if (!cb) throw new Error('no B credential'); secrets.push(cb);
  await gql(PA, ca, IMPORT, { j: JSON.stringify({ mcpServers: { poc: { command: process.execPath, args: [path.join(dir, 'mcp-echo.mjs'), 'A'] } } }) });
  log('A discover', await gql(PA, ca, DISC, { s: 'poc' }));
  await rest(PA, ca, '/vault/sharing', 'PUT', { sharing: true }); // creates the node's certificate
  const key = await rest(PA, ca, '/vault/sharing/access-keys', 'POST', { name: 'poc' });
  const text = JSON.stringify(key).match(/vak_[\w-]{43}\.([\w-]{43})/); secrets.push(text[0]); const good = text[1];
  await rest(PA, ca, '/vault/sharing', 'PUT', { sharing: false }); log('Key Vault sharing on A is off again');
  const ta = (await rest(PA, ca, '/mcp-gateway/token')).token, tb = (await rest(PB, cb, '/mcp-gateway/token')).token; secrets.push(ta, tb);
  const lan = execFileSync('ipconfig', ['getifaddr', 'en0']).toString().trim(), bad = 'A'.repeat(43);
  const cases = [['lan, right fingerprint', lan, `#cert-sha256=${good}`, ta], ['host.docker.internal, right fingerprint', 'host.docker.internal', `#cert-sha256=${good}`, ta],
    ['lan, wrong fingerprint', lan, `#cert-sha256=${bad}`, ta], ['lan, no fingerprint', lan, '', ta], ['lan, right fingerprint, wrong token', lan, `#cert-sha256=${good}`, 'mcpg_wrong']];
  for (const [i, [label, host, hash, token]] of cases.entries()) {
    const id = `gw${i}`;
    try {
      const imported = await gql(PB, cb, IMPORT, { j: JSON.stringify({ mcpServers: { [id]: { type: 'streamable-http', url: `https://${host}:${PA}/mcp/gateway${hash}`, headers: { Authorization: `Bearer ${token}` } } } }) });
      log(`[${label}] import`, imported.importMcpServerConfigs);
      log(`[${label}] discover`, (await gql(PB, cb, DISC, { s: id })).discoverAndRegisterMcpServerTools);
      if (i < 2) log(`[${label}] call through B`, await call(PB, tb, 'poc_echo', { text: label }));
    } catch (e) { log(`[${label}] ERR`, String(e.message)); }
  }
  log('stored on B', await gql(PB, cb, SHOW, {}));
} catch (e) { log('FAILED', String(e.stack)); }
finally {
  try { execFileSync('docker', ['rm', '-f', '-v', NAME], { stdio: 'ignore' }); } catch {}
  a?.kill('SIGTERM'); await sleep(3000); a?.kill('SIGKILL');
}
