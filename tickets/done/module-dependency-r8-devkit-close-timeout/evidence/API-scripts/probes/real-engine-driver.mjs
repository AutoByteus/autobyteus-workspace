// Real-engine journey: `autobyteus-app start` of a sample application against the repository's built server (the engine),
// then a real signal. usage: node real-engine-driver.mjs <checkout-root> <app> <SIGNAL> <group|single> <port> <data-dir>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [rootArg, app, signal, mode, port, dataDir, freezeArg] = process.argv.slice(2);
const freeze = freezeArg === 'freeze';
const root = path.resolve(rootArg);
const cli = path.join(root, 'autobyteus-application-devkit/dist/cli.js');
const projectRoot = path.isAbsolute(app) ? app : path.join(root, 'applications', app);
fs.mkdirSync(dataDir, { recursive: true });

const children = (pid) => fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => {
  try { return Number(fs.readFileSync(`/proc/${n}/stat`, 'utf8').replace(/^.*\) \S+ /, '').split(' ')[0]) === pid; } catch { return false; }
}).map(Number);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const sandboxProcesses = () => fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => {
  try { return fs.readlinkSync(`/proc/${n}/cwd`).startsWith(root) && Number(n) !== process.pid; } catch { return false; }
});

const started = Date.now();
const proc = spawn(process.execPath, [cli, 'start', '--project-root', projectRoot, '--autobyteus', path.join(root, 'autobyteus-server-ts'), '--port', port, '--data-dir', dataDir], {
  cwd: projectRoot, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
});
let output = '';
let ready = null;
const onData = (d) => { output += d; const m = /Standalone application ready: (\S+)/.exec(output); if (m && !ready) ready = m[1]; };
proc.stdout.on('data', onData); proc.stderr.on('data', onData);
let gone = false;
const exited = new Promise((resolve) => proc.on('close', (code, sig) => { gone = true; resolve({ code, sig }); }));

const waitFor = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const gotReady = await waitFor(() => ready || gone, 120000) && ready;
const report = { app, signal, mode, ready: Boolean(gotReady) };
if (!gotReady) {
  report.exitedBeforeReady = gone; report.output = output.split('\n').filter((l) => !/Successfully registered|Registered required|Registering/.test(l)).slice(-6).join('\n').slice(-900);
  try { process.kill(-proc.pid, 'SIGKILL'); } catch {}
  console.log(JSON.stringify(report)); process.exit(1);
}
const descendants = (pid) => children(pid).flatMap((c) => [c, ...descendants(c)]);
const engines = descendants(proc.pid);
report.enginePids = engines.length;
try { const res = await fetch(ready, { signal: AbortSignal.timeout(5000) }); report.httpStatus = res.status; } catch (e) { report.httpStatus = 'fetch failed: ' + e.message; }
if (freeze) {
  // A real engine that cannot answer the stop request: the engine process (the devkit's direct child) is stopped with SIGSTOP; only SIGKILL ends it.
  const cmd = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').join(' '); } catch { return ''; } };
  report.descendantCmdlines = engines.map((pid) => cmd(pid).replace(root, '<root>').slice(0, 120));
  const runner = children(proc.pid).find((pid) => /autobyteus-engine-runner/.test(cmd(pid)));
  if (!runner) { report.frozenEnginePid = 'NO RUNNER FOUND'; console.log(JSON.stringify(report)); try { process.kill(-proc.pid, 'SIGKILL'); } catch {} process.exit(1); }
  process.kill(runner, 'SIGSTOP');
  report.frozenEnginePid = 'the engine runner process (SIGSTOP)';
  await new Promise((r) => setTimeout(r, 300));
}
const signalStart = Date.now();
try { process.kill(mode === 'group' ? -proc.pid : proc.pid, signal); } catch (e) { report.signalError = e.message; }
const exit = await Promise.race([exited, new Promise((r) => setTimeout(() => r({ code: 'TIMEOUT-35s' }), 35000))]);
report.exitCode = exit.code; report.exitSignal = exit.sig ?? null;
const took = Date.now() - signalStart;
report.stoppedInMs = took < 2000 ? '<2s' : took < 10000 ? '<10s' : took < 14000 ? '10-14s' : took < 22000 ? '14-22s (the 15 s budget plus the kill)' : '>=22s';
report.forceStopLine = /The AutoByteus engine did not close within 15000ms\. It was force-stopped\./.test(output);
report.applicationProcessTimeoutLine = /Application process did not close/.test(output);
report.enginePidsStillAlive = engines.filter(alive).length;
report.survivorsAtExit = engines.filter(alive).map((pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').join(' ').replace(root, '<root>').slice(0, 110); } catch { return 'gone'; } });
{ const t0 = Date.now(); while (engines.some(alive) && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50)); report.descendantsGoneAfterMs = Date.now() - t0 < 300 ? '<300' : Date.now() - t0 < 1500 ? '<1500' : engines.some(alive) ? 'STILL ALIVE after 8000' : '<8000'; }
await new Promise((r) => setTimeout(r, 500));
const projectDir = projectRoot;
const leftByCwd = fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => { try { return fs.readlinkSync(`/proc/${n}/cwd`).startsWith(projectDir) && Number(n) !== process.pid; } catch { return false; } });
report.sandboxProcessesLeft = leftByCwd.length;
report.outputTail = output.trim().split('\n').slice(-3).map((l) => l.replace(root, '<root>').replace(dataDir, '<data>').slice(0, 140));
console.log(JSON.stringify(report));
if (report.enginePidsStillAlive || report.sandboxProcessesLeft) { for (const n of [...engines.filter(alive), ...leftByCwd.map(Number)]) { try { process.kill(n, 'SIGKILL'); } catch {} } }
