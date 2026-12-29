#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-10): how long the built server takes to answer /rest/health on this build and
// on the base build (see base-dist.mjs), first start (migrations) and second start on the same data. Order: this, base,
// base, this, so that drift in the host's load cancels. Run alone (it changes `dist`, and restores it):
//   env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --backup=<folder> --output=<file.json>
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, '../../../../../autobyteus-server-ts');
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const backup = path.resolve(arg('backup'));
const output = path.resolve(arg('output'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const baseDist = mode => console.log(execFileSync(process.execPath, [path.join(here, 'base-dist.mjs'), mode, backup]).toString().trim());
const freePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const MARKS = { migrationsStart: 'Running Prisma migrations', migrationsDone: 'Database migrations completed', vault: 'Secret vault' };

const start = async dataDir => {
  const port = await freePort();
  fs.writeFileSync(path.join(dataDir, '.env'), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\n`);
  const load = os.loadavg()[0].toFixed(1);
  const t0 = Date.now();
  const marks = {};
  const child = spawn(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataDir],
    { cwd: serverDir, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, APP_ENV: 'test' } });
  let text = '';
  const onData = chunk => {
    text += chunk;
    for (const [key, needle] of Object.entries(MARKS)) if (marks[key] === undefined && text.includes(needle)) marks[key] = Date.now() - t0;
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  try {
    for (;;) {
      if (child.exitCode !== null) throw new Error(`the server exited ${child.exitCode}: ${text.slice(-1500)}`);
      if (await fetch(`http://127.0.0.1:${port}/rest/health`).then(r => r.ok, () => false)) break;
      if (Date.now() - t0 > 600_000) throw new Error(`no health after 600 s: ${text.slice(-1500)}`);
      await sleep(250);
    }
    return { load, ...marks, healthMs: Date.now() - t0 };
  } finally {
    child.kill('SIGTERM');
    for (let i = 0; i < 300 && child.exitCode === null && child.signalCode === null; i += 1) await sleep(100);
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
};

const runs = [];
let applied = false;
try {
  for (const build of ['this', 'base', 'base', 'this']) {
    if (build === 'base' && !applied) { baseDist('apply'); applied = true; }
    if (build === 'this' && applied) { baseDist('restore'); applied = false; }
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ab98s-'));
    try {
      for (const kind of ['first', 'second']) {
        const measured = { build, kind, ...(await start(dataDir)) };
        runs.push(measured);
        console.log(JSON.stringify(measured));
        fs.writeFileSync(output, JSON.stringify(runs, null, 1));
      }
    } finally {
      if (/\/ab98s-[A-Za-z0-9]{6}$/.test(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
    }
  }
} finally {
  if (applied) baseDist('restore');
}
