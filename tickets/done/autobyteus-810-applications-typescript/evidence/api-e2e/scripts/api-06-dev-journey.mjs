// API-06: a real `autobyteus-app dev` session of the packed starter against a built AutoByteus.app (the engine and the
// application worker run under the desktop's Electron binary in Node mode, R-007).
// AC-004: a handler that throws in a non-entry `.ts` file (src/backend/pricing.ts) shows `pricing.ts:<line>` in the dev
// terminal and in the application's worker.stderr.log; a secret the handler resolved and put into the message is
// redacted everywhere; the page gets the message only (no stack).
// AC-003: a type error saved in the page shows `[typecheck]` lines naming file:line while the app still reloads; the
// fix clears it.
// Usage: node api-06-dev-journey.mjs <project> <AutoByteus.app> <evidence dir>
// Run it under `env -i` (PATH, HOME=<fresh>, TMPDIR, USER, LANG); the dev process gets the same allowlist.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [project, app, evidence] = process.argv.slice(2);
const require = createRequire('/private/tmp/ab810-api/clone/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const SECRET = 'synthetic-810-price-key-7f3a9c';
const started = Date.now();
const transcript = [];
const results = {};
const findings = [];
const log = (line) => { const t = `+${((Date.now() - started) / 1000).toFixed(1)}s ${line}`; console.log(t); };
fs.mkdirSync(evidence, { recursive: true });

const devkit = path.join(project, 'node_modules/@autobyteus/application-devkit/dist/cli.js');
const childEnv = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, USER: process.env.USER, LANG: process.env.LANG ?? 'en_US.UTF-8' };
for (const key of Object.keys(process.env)) {
  if (/^(DATABASE_URL|AUTOBYTEUS_|ENABLE_|.*_API_KEY)/.test(key)) throw new Error(`refusing: ${key} is set in the probe env`);
}

const dev = spawn(process.execPath, [devkit, 'dev', '--autobyteus', app, '--no-open'], { cwd: project, env: childEnv, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
const onData = (stream) => (chunk) => {
  for (const line of chunk.toString('utf8').split('\n')) if (line.length) transcript.push({ t: Date.now() - started, stream, line });
};
dev.stdout.on('data', onData('out'));
dev.stderr.on('data', onData('err'));
let devExit = null;
dev.on('exit', (code, signal) => { devExit = { code, signal }; });

const text = () => transcript.map((e) => e.line).join('\n');
const waitFor = async (label, predicate, timeoutMs, fromIndex = 0) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const hit = transcript.slice(fromIndex).find((e) => predicate(e.line));
    if (hit) { log(`seen: ${label}`); return hit; }
    if (devExit) throw new Error(`dev exited (${JSON.stringify(devExit)}) before: ${label}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`timed out (${timeoutMs} ms) waiting for: ${label}`);
};
const run = (args, input) => {
  try {
    return { code: 0, out: execFileSync(process.execPath, [devkit, ...args], { cwd: project, env: childEnv, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }) };
  } catch (error) { return { code: error.status, out: `${error.stdout ?? ''}${error.stderr ?? ''}` }; }
};

let browser;
try {
  const ready = await waitFor('Standalone application ready', (l) => l.startsWith('Standalone application ready: '), 240_000);
  const url = ready.line.slice('Standalone application ready: '.length).trim();
  results.url = url;
  // R-007: which executable runs the engine and the worker.
  const ps = execFileSync('ps', ['-Ao', 'pid,ppid,command'], { encoding: 'utf8' }).split('\n')
    .filter((l) => l.includes(app) || l.includes(project)).filter((l) => !l.includes('ps -Ao'));
  results.processes = ps.map((l) => l.replace(/\s+/g, ' ').slice(0, 400));
  log(`processes:\n${results.processes.join('\n')}`);

  const setSecret = run(['config', 'set-secret', 'priceServiceKey', '--dev', '--autobyteus', app], `${SECRET}\n`);
  results.setSecret = { code: setSecret.code, out: setSecret.out.split(SECRET).join('<SECRET>') };
  log(`config set-secret --dev: exit ${setSecret.code}`);

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console: ${m.text()}`); });
  await page.goto(url, { waitUntil: 'load' });
  const frame = async () => {
    for (const f of page.frames()) { if (await f.locator('#quote-big').count().catch(() => 0)) return f; }
    return null;
  };
  let target = null;
  const until = Date.now() + 60_000;
  while (!target && Date.now() < until) { target = await frame(); if (!target) await new Promise((r) => setTimeout(r, 250)); }
  if (!target) throw new Error('the page never showed #quote-big');
  results.pageEcho = (await target.locator('.app-card p').nth(1).textContent())?.trim();
  const before = transcript.length;
  await target.locator('#quote-big').click();
  await target.waitForFunction(() => (document.getElementById('quote-result')?.textContent ?? '').length > 0, null, { timeout: 30_000 });
  results.pageAnswer = await target.locator('#quote-result').textContent();
  log(`page answer: ${results.pageAnswer}`);
  await page.screenshot({ path: path.join(evidence, 'API-06-page-after-quote.png') });
  await waitFor('stack line naming pricing.ts', (l) => /pricing\.ts:\d+/.test(l), 30_000, before);
  await new Promise((r) => setTimeout(r, 500)); // the rest of the stack's lines arrive in the same write
  const stackLines = transcript.slice(before).map((e) => `[${e.stream}] ${e.line}`);
  results.terminalStack = stackLines;

  const logs = execFileSync('find', [path.join(project, '.autobyteus'), '-name', 'worker.stderr.log'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  results.workerLogs = logs;
  const workerLog = logs.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  fs.writeFileSync(path.join(evidence, 'API-06-worker.stderr.log.txt'), `# copy of ${logs.join(', ')} after the quote call (AC-004)\n${workerLog}`);

  // AC-003: a type error saved in the page while dev runs.
  const appTs = path.join(project, 'src/frontend/app.ts');
  const original = fs.readFileSync(appTs, 'utf8');
  const saveIndex = transcript.length;
  fs.writeFileSync(appTs, `${original}\nconst typeProbe: number = 'saved during dev';\nvoid typeProbe;\n`);
  log('saved a type error in src/frontend/app.ts');
  await waitFor('[typecheck] error naming app.ts', (l) => /^\[typecheck\].*src\/frontend\/app\.ts\(\d+,\d+\): error TS2322/.test(l), 120_000, saveIndex);
  await waitFor('source change seen', (l) => l.includes('Application source changed: src/frontend/app.ts'), 60_000, saveIndex);
  await waitFor('reloaded after the type error', (l) => l.startsWith('Standalone application ready: '), 240_000, saveIndex);
  await page.goto(url, { waitUntil: 'load' });
  target = null;
  const until2 = Date.now() + 60_000;
  while (!target && Date.now() < until2) { target = await frame(); if (!target) await new Promise((r) => setTimeout(r, 250)); }
  results.pageAfterTypeErrorReload = target ? 'page rendered (#quote-big present) from the rebuilt package' : 'NOT rendered';
  const fixIndex = transcript.length;
  fs.writeFileSync(appTs, original);
  log('restored src/frontend/app.ts');
  await waitFor('[typecheck] cleared', (l) => /^\[typecheck\].*Found 0 errors/.test(l), 120_000, fixIndex);
  await waitFor('reloaded after the fix', (l) => l.startsWith('Standalone application ready: '), 240_000, fixIndex);
  results.pageErrors = pageErrors;
} catch (error) {
  findings.push(String(error?.stack ?? error));
  log(`ERROR ${error}`);
} finally {
  if (browser) await browser.close();
  if (!devExit) {
    process.kill(-dev.pid, 'SIGINT');
    const deadline = Date.now() + 30_000;
    while (!devExit && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
  }
  results.devExit = devExit;
  await new Promise((r) => setTimeout(r, 1000));
  results.leftoverProcesses = execFileSync('ps', ['-Ao', 'pid,command'], { encoding: 'utf8' }).split('\n')
    .filter((l) => (l.includes(project) || l.includes(app)) && !l.includes('ps -Ao')).map((l) => l.trim().slice(0, 300));
  const all = text();
  const workerLogText = fs.existsSync(path.join(evidence, 'API-06-worker.stderr.log.txt')) ? fs.readFileSync(path.join(evidence, 'API-06-worker.stderr.log.txt'), 'utf8') : '';
  let dataFiles = '';
  try { dataFiles = execFileSync('grep', ['-rl', '--', SECRET, path.join(project, '.autobyteus')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (error) { dataFiles = error.status === 1 ? '' : `grep failed: ${error.status}`; }
  results.secretScan = {
    terminal: all.includes(SECRET),
    workerLog: workerLogText.includes(SECRET),
    pageAnswer: String(results.pageAnswer ?? '').includes(SECRET),
    filesUnderDotAutobyteus: dataFiles.trim() ? dataFiles.trim().split('\n') : [],
    redactionMarkerInTerminal: all.includes('<redacted-secret>'),
    redactionMarkerInWorkerLog: workerLogText.includes('<redacted-secret>'),
  };
  results.findings = findings;
  fs.writeFileSync(path.join(evidence, 'API-06-dev-terminal.txt'), `# API-06 dev terminal (stdout [out] / stderr [err]) of: autobyteus-app dev --autobyteus ${app} --no-open\n# project ${project}; ${new Date().toISOString()}\n${transcript.map((e) => `${(e.t / 1000).toFixed(1).padStart(7)}s [${e.stream}] ${e.line}`).join('\n').split(SECRET).join('<SECRET-LEAKED>')}\n`);
  fs.writeFileSync(path.join(evidence, 'API-06-result.json'), JSON.stringify(results, null, 2).split(SECRET).join('<SECRET-LEAKED>'));
  log(`result: ${JSON.stringify({ findings, secretScan: results.secretScan, devExit, leftovers: results.leftoverProcesses })}`);
  process.exit(findings.length ? 1 : 0);
}
