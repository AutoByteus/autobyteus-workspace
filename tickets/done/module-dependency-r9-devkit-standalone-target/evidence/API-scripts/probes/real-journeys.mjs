// Real-engine journeys of the devkit's standalone target (the resolver's two modes, through the CLI and the repository's built server as the engine).
// usage: node real-journeys.mjs <checkout-root> <pristine-starter-dir> <journey> <port> <workdir>
// journeys: start-default | start-default-no-build | start-overrides | dev | dev-rebuild-then-stop | config-dev-refusal
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [rootArg, starterArg, journey, port, workArg] = process.argv.slice(2);
const root = path.resolve(rootArg);
const work = path.resolve(workArg);
const cli = path.join(root, 'autobyteus-application-devkit/dist/cli.js');
const server = path.join(root, 'autobyteus-server-ts');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
const proj = path.join(work, 'proj');
fs.cpSync(starterArg, proj, { recursive: true, verbatimSymlinks: true });

const names = (dir) => { try { return fs.readdirSync(dir).sort(); } catch { return null; } };
const exists = (p) => fs.existsSync(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await sleep(100); } return false; };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const procsUnder = (dirs) => fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n) && Number(n) !== process.pid).filter((n) => {
  try { const c = fs.readlinkSync(`/proc/${n}/cwd`); return dirs.some((d) => c.startsWith(d)); } catch { return false; }
}).map(Number);

const run = (args, cwd = proj) => {
  const proc = spawn(process.execPath, [cli, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const state = { output: '', gone: false, exit: null };
  const onData = (d) => { state.output += d; };
  proc.stdout.on('data', onData); proc.stderr.on('data', onData);
  state.exited = new Promise((resolve) => proc.on('close', (code, sig) => { state.gone = true; state.exit = { code, sig }; resolve(state.exit); }));
  state.proc = proc;
  return state;
};
const readyCount = (s) => (s.output.match(/Standalone application ready: \S+/g) || []).length;
const readyUrl = (s) => (/Standalone application ready: (\S+)/.exec(s.output) || [])[1];
const stopGroup = async (s, sig = 'SIGINT') => {
  try { process.kill(-s.proc.pid, sig); } catch {}
  return Promise.race([s.exited, sleep(40000).then(() => ({ code: 'TIMEOUT-40s' }))]);
};
const httpStatus = async (url) => { try { return (await fetch(url, { signal: AbortSignal.timeout(5000) })).status; } catch (e) { return 'fetch failed: ' + e.message; } };
const clean = (s) => s.split('\n').filter((l) => l && !/Successfully registered|Registered required|Registering/.test(l)).map((l) => l.replace(work, '<work>').replace(root, '<root>')).slice(-8);
const finish = async (report, s) => {
  const t0 = Date.now();
  report.exitCode = s ? (s.exit?.code ?? null) : null;
  await sleep(500);
  const left = procsUnder([proj, work]);
  report.sandboxProcessesLeft = left.length;
  if (left.length) { for (const n of left) { try { process.kill(n, 'SIGKILL'); } catch {} } }
  report.autobytes = { standaloneData: names(path.join(proj, '.autobyteus', 'standalone-data')) ? 'present' : 'absent', dev: names(path.join(proj, '.autobyteus', 'dev')) ? 'present' : 'absent' };
  console.log(JSON.stringify(report));
};

const report = { journey };
const pkgDir = path.join(proj, 'dist', 'importable-package');
report.starterPackageBuilt = exists(path.join(pkgDir, 'application.json')) || exists(pkgDir);
const readyOrGone = async (s, ms) => waitFor(() => readyCount(s) > 0 || s.gone, ms);

if (journey === 'start-default') {
  const s = run(['start', '--autobyteus', server, '--port', port]);
  const ok = await readyOrGone(s, 120000) && readyCount(s) > 0;
  report.ready = ok;
  if (ok) {
    report.httpStatus = await httpStatus(readyUrl(s));
    report.defaultDataDir = { path: '<project>/.autobyteus/standalone-data', entries: names(path.join(proj, '.autobyteus', 'standalone-data')) };
    report.devDirPresentWhileRunning = exists(path.join(proj, '.autobyteus', 'dev'));
    const e = await stopGroup(s); report.stopExit = e;
  } else { report.output = clean(s.output); try { process.kill(-s.proc.pid, 'SIGKILL'); } catch {} await s.exited; }
  report.dataDirHasEngineFiles = (report.defaultDataDir?.entries || []).length > 0;
  await finish(report, s);
} else if (journey === 'start-default-no-build') {
  fs.rmSync(pkgDir, { recursive: true, force: true });
  const s = run(['start', '--autobyteus', server, '--port', port]);
  await Promise.race([s.exited, sleep(60000)]);
  report.exitedWithin60s = s.gone; report.exit = s.exit; report.output = clean(s.output);
  report.noEngineStarted = readyCount(s) === 0;
  await finish(report, s);
} else if (journey === 'start-overrides') {
  const alt = path.join(work, 'alt-package');
  fs.cpSync(pkgDir, alt, { recursive: true });
  fs.rmSync(pkgDir, { recursive: true, force: true });
  report.defaultPackageRemoved = !exists(pkgDir);
  const s = run(['start', '--autobyteus', server, '--port', port, '--package-root', path.join('..', 'alt-package'), '--data-dir', 'rel-data']);
  const ok = await readyOrGone(s, 120000) && readyCount(s) > 0;
  report.ready = ok;
  if (ok) {
    report.httpStatus = await httpStatus(readyUrl(s));
    report.relativeDataDir = { path: '<project>/rel-data (cwd = project)', entries: names(path.join(proj, 'rel-data')) };
    report.defaultDataDirCreated = exists(path.join(proj, '.autobyteus', 'standalone-data'));
    const e = await stopGroup(s); report.stopExit = e;
  } else { report.output = clean(s.output); try { process.kill(-s.proc.pid, 'SIGKILL'); } catch {} await s.exited; }
  report.dataDirHasEngineFiles = (report.relativeDataDir?.entries || []).length > 0;
  await finish(report, s);
} else if (journey === 'dev') {
  fs.rmSync(pkgDir, { recursive: true, force: true });
  report.starterOutputPackageRemovedBeforeDev = !exists(pkgDir);
  const s = run(['dev', '--no-open', '--autobyteus', server, '--port', port]);
  const ok = await readyOrGone(s, 150000) && readyCount(s) > 0;
  report.ready = ok;
  if (ok) {
    report.httpStatus = await httpStatus(readyUrl(s));
    report.devPackage = { path: '<project>/.autobyteus/dev/package', entries: names(path.join(proj, '.autobyteus', 'dev', 'package')), applications: names(path.join(proj, '.autobyteus', 'dev', 'package', 'applications')) };
    report.outputPackagePresentAfterDevPack = exists(pkgDir);
    report.devData = { path: '<project>/.autobyteus/dev/data', entries: names(path.join(proj, '.autobyteus', 'dev', 'data')) };
    report.startDataDirCreated = exists(path.join(proj, '.autobyteus', 'standalone-data'));
    // a source change: the session resolves the target again and starts a new host (one resolver call per rebuild)
    const before = readyCount(s);
    fs.appendFileSync(path.join(proj, 'src', 'frontend', 'app.ts'), '\n// edited by the API/E2E journey\n');
    const rebuilt = await waitFor(() => readyCount(s) > before, 120000);
    report.rebuildStartedANewHost = rebuilt;
    report.sourceChangeLine = /Application source changed: src\/frontend\/app\.ts/.test(s.output);
    if (rebuilt) { report.httpStatusAfterRebuild = await httpStatus(readyUrl(s).replace(/\/$/, '')); }
    report.devPackageAfterRebuild = { applications: names(path.join(proj, '.autobyteus', 'dev', 'package', 'applications')) };
    report.outputPackagePresentAfterRebuild = exists(pkgDir);
    report.startDataDirCreatedAfterRebuild = exists(path.join(proj, '.autobyteus', 'standalone-data'));
    report.stopExit = await stopGroup(s);
  } else { report.output = clean(s.output); try { process.kill(-s.proc.pid, 'SIGKILL'); } catch {} await s.exited; }
  report.devDataHasEngineFiles = (report.devData?.entries || []).length > 0;
  await finish(report, s);
} else if (journey === 'config-dev-refusal') {
  const cases = { packageRootAlone: ['--package-root', path.join(work, 'x')], dataDirAlone: ['--data-dir', path.join(work, 'y')], both: ['--package-root', path.join(work, 'x'), '--data-dir', path.join(work, 'y')] };
  report.results = {};
  for (const [name, extra] of Object.entries(cases)) {
    const s = run(['config', 'list', '--dev', '--autobyteus', server, ...extra]);
    await Promise.race([s.exited, sleep(60000)]);
    report.results[name] = { exit: s.exit?.code ?? 'no exit', message: clean(s.output).filter((l) => /--dev cannot be combined/.test(l)), noDevDirCreated: !exists(path.join(proj, '.autobyteus', 'dev')) };
  }
  await finish(report, null);
} else { console.log('unknown journey'); process.exit(2); }
