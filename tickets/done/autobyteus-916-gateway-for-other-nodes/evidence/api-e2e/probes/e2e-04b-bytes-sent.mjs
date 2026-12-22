// E2E-04b (AC-005): every byte the Linux node puts on the wire to the "other computer", from a capture on the Linux node
// (the receiving side can lose bytes that are followed by a reset). Compared with the same call to the real node.
// Env: AB916_INSTANCE, AB916_TART_DIR, AB916_WORK, AB916_MAC_IP.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { log, sleep, until } from './lib.mjs';
import { inVm, instance, probes, vmJourney, worktree } from './desktop.mjs';

const info = instance();
const app = (...args) => JSON.parse(execFileSync('pnpm', ['--silent', '--dir', worktree, 'isolated-app', ...args], { encoding: 'utf8' }));
const port = info.serverPort;
const captured = async (label) => {
  await inVm(`sudo rm -f ~/ab916/e2e04b.pcap; sudo sh -c 'nohup tcpdump -U -i enp0s1 -w /home/admin/ab916/e2e04b.pcap host ${process.env.AB916_MAC_IP} and tcp port ${port} >/dev/null 2>&1 & echo $! > /home/admin/ab916/tcpdump.pid'; sleep 2`);
  log(`\n--- ${label}`);
  log((await vmJourney('call', { toolName: 'ab916_mac_echo' })).trim().split('\n').filter((line) => line.startsWith('TOOL RESULT')).join('\n'));
  await inVm('sleep 2; sudo kill "$(cat ~/ab916/tcpdump.pid)"; sleep 1; sudo chmod 644 ~/ab916/e2e04b.pcap');
  log('payload bytes the Linux node sent, per TCP connection:');
  log((await inVm(`tcpdump -r ~/ab916/e2e04b.pcap -n 'dst host ${process.env.AB916_MAC_IP}' 2>/dev/null | awk '{split($3,a,"."); p=a[5]; l=$NF; if (l ~ /^[0-9]+$/ && l > 0) { s[p]=s[p] " " l; t[p]+=l } } END { for (p in s) printf "  from port %s: segments%s = %d bytes\\n", p, s[p], t[p] }'`)).trimEnd());
};

await captured('to the real desktop node (its certificate matches)');

log('\nstop the desktop node:', app('stop', info.instanceId).ok);
const other = spawn(process.execPath, [path.join(probes, 'other-computer.mjs'), String(port), process.env.AB916_WORK], { stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
other.stdout.on('data', (chunk) => { output += chunk; });
try {
  await until('the other computer listening', () => output.includes('listening on'), 30_000);
  await captured('to another computer at the same address (its certificate differs)');
} finally {
  other.kill('SIGTERM');
  await new Promise((resolve) => other.once('exit', resolve));
  log('\nwhat the other computer saw:\n' + output.trim());
}
await sleep(1000);
const started = app('start', '--from-worktree', '--data-root', info.dataRoot, '--server-port', String(port));
fs.writeFileSync(process.env.AB916_INSTANCE, JSON.stringify(started, null, 2));
log('\ndesktop node started again:', started.ok);
process.exit(0);
