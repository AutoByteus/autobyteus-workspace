#!/usr/bin/env node
// autobyteus-685 E-4 (FU-A4) trace: does a client reuse a pooled keep-alive socket to a peer process that was restarted on the
// same port, when it sends right after the restart? Deterministic, no machine load. Two clients, as on the RC path:
//   - `fetch`: Node's global fetch (undici's global dispatcher), as alpha's peer client sends (`peer-client.ts` fetchJson);
//   - `http`: `http.request` on Node's global agent (keep-alive since Node 19), as the RC file's CapturingProxy forwards.
// Each client first sends once (a pooled socket), then the peer is restarted on the same port and each client sends at once.
// Ways the peer goes away: `graceful` (SIGTERM, app.close), `kill` (SIGKILL); and each with the client's event loop blocked
// from before the stop until the new peer listens (`…, client blocked`): the client cannot have read the old socket's close
// before its next send, the worst case of a starved client.
// Run: node peer-restart-trace.mjs <server package dir>
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = process.argv[2];
const here = path.dirname(fileURLToPath(import.meta.url));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'e4-trace-'));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let readyCount = 0;
const startPeer = (port) => {
  const ready = path.join(work, `ready-${readyCount += 1}`);
  const child = spawn(process.execPath, [path.join(here, 'peer-restart-server.cjs'), serverDir, String(port), ready], { stdio: 'ignore' });
  return { child, ready };
};
const waitReady = async ({ ready }) => { while (!fs.existsSync(ready)) await new Promise((r) => setTimeout(r, 20)); return Number(fs.readFileSync(ready, 'utf8')); };
const waitReadySync = ({ ready }) => { while (!fs.existsSync(ready) || !fs.readFileSync(ready, 'utf8')) sleepSync(20); return Number(fs.readFileSync(ready, 'utf8')); };
// Exited, read without the event loop: the blocked client cannot reap its child, so an exited peer is a zombie (`Z`).
const exitedSync = (child) => { const stat = spawnSync('ps', ['-o', 'stat=', '-p', String(child.pid)], { encoding: 'utf8' }).stdout.trim(); return stat === '' || stat.startsWith('Z'); };

const body = JSON.stringify({ kind: 'message', messageId: 'trace' });
const viaFetch = (port) => fetch(`http://127.0.0.1:${port}/rest/remote/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
  .then(async (r) => ({ ok: true, status: r.status, pid: (await r.json()).pid }),
    (e) => ({ ok: false, error: e.message, cause: e.cause?.code ?? e.cause?.message ?? null }));
const viaHttp = (port) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, method: 'POST', path: '/rest/remote/messages', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
    let text = ''; res.on('data', (c) => { text += c; }); res.on('end', () => resolve({ ok: true, status: res.statusCode, pid: JSON.parse(text).pid, reusedSocket: req.reusedSocket }));
  });
  req.on('error', (e) => resolve({ ok: false, error: e.message, cause: e.code ?? null, reusedSocket: req.reusedSocket }));
  req.end(body);
});

const trial = async (way, blocked) => {
  const port = await freePort();
  const first = startPeer(port);
  const oldPid = await waitReady(first);
  const warm = { fetch: await viaFetch(port), http: await viaHttp(port) };
  let second;
  let gapMs;
  if (blocked) {
    // From here to the sends, the client's loop does not run: no close event from the old socket is read.
    const t0 = Date.now();
    process.kill(first.child.pid, way === 'kill' ? 'SIGKILL' : 'SIGTERM');
    while (!exitedSync(first.child)) sleepSync(10);
    second = startPeer(port);
    waitReadySync(second);
    gapMs = Date.now() - t0;
  } else {
    const t0 = Date.now();
    const exited = new Promise((r) => first.child.once('exit', r));
    first.child.kill(way === 'kill' ? 'SIGKILL' : 'SIGTERM');
    await exited;
    second = startPeer(port);
    await waitReady(second);
    gapMs = Date.now() - t0;
  }
  const newPid = Number(fs.readFileSync(second.ready, 'utf8'));
  const [afterFetch, afterHttp] = await Promise.all([viaFetch(port), viaHttp(port)]);
  const [againFetch, againHttp] = await Promise.all([viaFetch(port), viaHttp(port)]);
  second.child.kill('SIGKILL');
  return { way: `${way}${blocked ? ', client blocked' : ''}`, oldPid, newPid, restartMs: gapMs, warm, afterRestart: { fetch: afterFetch, http: afterHttp }, next: { fetch: againFetch, http: againHttp } };
};

const results = [];
for (const blocked of [false, true]) for (const way of ['graceful', 'kill']) for (let round = 1; round <= 3; round += 1) results.push({ round, ...await trial(way, blocked) });
const summary = results.map((r) => `${r.way.padEnd(24)} #${r.round}  fetch: ${r.afterRestart.fetch.ok ? `ok (new pid: ${r.afterRestart.fetch.pid === r.newPid})` : `FAIL ${r.afterRestart.fetch.error} [${r.afterRestart.fetch.cause}]`}`
  + `   http: ${r.afterRestart.http.ok ? `ok (reused socket: ${r.afterRestart.http.reusedSocket})` : `FAIL ${r.afterRestart.http.error} (reused socket: ${r.afterRestart.http.reusedSocket})`}`
  + `   next: fetch ${r.next.fetch.ok ? 'ok' : 'FAIL'}, http ${r.next.http.ok ? 'ok' : 'FAIL'}`);
console.log(`node ${process.version}, loadavg ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);
console.log(summary.join('\n'));
fs.writeFileSync(path.join(here, 'peer-restart-trace.json'), `${JSON.stringify({ node: process.version, loadavg: os.loadavg(), results }, null, 2)}\n`);
fs.rmSync(work, { recursive: true, force: true });
