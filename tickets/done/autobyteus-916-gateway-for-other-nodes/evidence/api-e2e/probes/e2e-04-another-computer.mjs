// E2E-04 (AC-005, UC-003): the address the Linux node saved is answered by something with another certificate.
// (1) another computer answers there (the desktop node stopped, another TLS server on its port);
// (2) the desktop node's own certificate was replaced (new data); (3) copying the address again recovers.
// Needs E2E-02 (the Linux node holds the desktop node's configuration and has an agent with its tool).
// Env: AB916_INSTANCE, AB916_TART_DIR, AB916_WORK.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { log, sleep, until } from './lib.mjs';
import { attach, copyFor, desktopApi, fillToken, inVm, instance, openSettingsGateway, probes, vmJourney, worktree } from './desktop.mjs';

const work = process.env.AB916_WORK;
const app = (...args) => JSON.parse(execFileSync('pnpm', ['--silent', '--dir', worktree, 'isolated-app', ...args], { encoding: 'utf8' }));
const start = (info) => {
  const started = app('start', '--from-worktree', '--data-root', info.dataRoot, '--server-port', String(info.serverPort));
  if (!started.ok) throw new Error(JSON.stringify(started.error));
  fs.writeFileSync(process.env.AB916_INSTANCE, JSON.stringify(started, null, 2));
  return started.result;
};
const listedUrl = async () => {
  const { browser, page, info } = await attach();
  const api = await desktopApi(page, info);
  const list = await api.rest('GET', `/mcp-gateway/addresses?address=${encodeURIComponent(info.backendUrl)}`);
  await browser.close();
  return list.addresses.find((item) => item.reach === 'local-network').url;
};
const call = async () => (await vmJourney('call', { toolName: 'ab916_mac_echo' })).trim();
let info = instance();
const oldUrl = await listedUrl();
log('the address the Linux node saved:', oldUrl);
log('\n--- (0) before: the call succeeds');
log(await call());

log('\n--- (1) the desktop node is stopped and another computer answers at its address');
log('stop:', app('stop', info.instanceId).ok);
const other = spawn(process.execPath, [path.join(probes, 'other-computer.mjs'), String(info.serverPort), work], { stdio: ['ignore', 'pipe', 'pipe'] });
let otherOutput = '';
other.stdout.on('data', (chunk) => { otherOutput += chunk; });
other.stderr.on('data', (chunk) => { otherOutput += chunk; });
try {
  await until('the other computer listening', () => otherOutput.includes('listening on'), 30_000);
  log(await call());
  await sleep(2000);
} finally {
  other.kill('SIGTERM');
  await new Promise((resolve) => other.once('exit', resolve));
  log('\nwhat the other computer saw:\n' + otherOutput.trim());
}

log('\n--- (2) the desktop node has a new certificate');
const certificate = path.join(info.dataRoot, 'server-data/node-certificate/node.pem');
fs.rmSync(certificate);
log('removed from the instance\'s own data: server-data/node-certificate/node.pem (a new one is made at the next start or listing)');
info = start(info);
const newUrl = await listedUrl();
log('listed now:', newUrl);
log('the fingerprint changed:', newUrl.split('=')[1] !== oldUrl.split('=')[1]);
log(await call());

log('\n--- (3) the person copies the address again and imports it on the Linux node');
const { browser, page } = await attach();
await openSettingsGateway(page);
const { configText } = await copyFor(page, 'local-network');
const { configJson } = await fillToken(page, configText);
await browser.close();
log((await vmJourney('import', { configJson })).trim());
log(await call());
log((await inVm('grep -c "Another computer answered at this address" ~/ab916/logs/server.log | sed "s/^/lines of the Linux node log with the message: /"')).trim());
process.exit(0);
