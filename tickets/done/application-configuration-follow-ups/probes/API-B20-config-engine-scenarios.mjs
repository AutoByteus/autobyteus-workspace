#!/usr/bin/env node
// API/E2E Round B rerun 4 (autobyteus-39, API-REV-006): `autobyteus-app config` THROUGH THE ENGINE (SR-007, SR-008), the
// scenarios the repository's gates do not run. Ticket-owned automation, not product code. Values are synthetic.
//
//   S1  stdout carries only the command's lines on every path (success, refusal, an engine that cannot start): stdout is
//       matched line by line against the command's own line shapes; the engine's output and "Using AutoByteus …" are on stderr.
//   S2  the secret is in no argument and no environment of the devkit or of the runner it started, scanned in /proc while the
//       run waits behind a lock another connection holds (both processes hold the secret then), in no output, and in no
//       file of the data dir in plain text.
//   S3  an unknown change action is refused before anything is written (the real export, in this process): the whole call
//       is refused with the fixed, value-free line; the earlier change of the same call is not applied.
//   S4  the command's value for a secret field: `set apiKey <value>` is refused value-free, nothing saved.
//   S5  APP_ENV: a host and a command with different APP_ENV use different databases (the documented limit): the
//       command's change is not seen by the other, and the documentation says so.
//   S6  an `--autobyteus` path that is no AutoByteus: a value-free refusal, exit non-zero, stdout empty, no prompt.
// Run: node probes/API-B20-config-engine-scenarios.mjs --output-dir=<dir> [--autobyteus=<server folder or installation>]
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { mkdtempSync, readFileSync, realpathSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const here = path.dirname(fileURLToPath(import.meta.url));
const worktree = path.resolve(here, '../../../..');
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir', path.join(os.tmpdir(), `api-b20-${Date.now()}`)));
const engine = path.resolve(arg('autobyteus', path.join(worktree, 'autobyteus-server-ts')));
const cliPath = path.join(worktree, 'autobyteus-application-devkit/dist/cli.js');
const { materializeApplicationTemplate } = await import(pathToFileURL(path.join(worktree, 'autobyteus-application-devkit/dist/index.js')).href);
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(worktree, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);

const SECRET = 'synthetic first marker for the scenario script';
const SECRET_B = 'synthetic second marker for the scenario script';
const BUSY_LINE = 'The standalone data dir is busy; run the command again.';
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'a39-b20-')));
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
const dataDir = path.join(root, 'data');
const results = [];
const check = (id, passed, detail) => { results.push({ id, passed: Boolean(passed), detail }); console.error(`${passed ? 'PASS' : 'FAIL'} ${id}${detail ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

await fs.mkdir(home, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });
await materializeApplicationTemplate({ targetDirectory: projectRoot, applicationId: 'configuration-probe', applicationName: 'Configuration Probe' });
const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') });

const baseEnv = (extra = {}) => ({ PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test', ...extra });
/** The command as a person runs it; `onStarted(pid)` runs once the process exists (to look at it while it works). */
const config = (args, { stdin = '', env = {}, autobyteus = engine, data = dataDir, onStarted } = {}) => new Promise((resolve) => {
  const argv = [cliPath, 'config', ...args, '--package-root', packageRoot, '--data-dir', data, '--autobyteus', autobyteus];
  const child = spawn(process.execPath, argv, { cwd: projectRoot, env: baseEnv(env), stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.stdin.end(stdin);
  onStarted?.(child.pid, () => stderr);
  child.on('exit', (code) => resolve({ code, stdout, stderr, argv }));
});

// ---- the shapes of the command's own lines (what stdout may hold) ----
const FIELD_LINE = /^[A-Za-z][A-Za-z0-9]* {1,}(text|number|boolean|choice|multiChoice|secret|\S+) {1,}\S.*$/;
const stdoutOnlyCommandLines = (stdout) => {
  const lines = stdout.split('\n').filter(Boolean);
  return lines.every((line) => line === 'Ready' || /^Not ready: \d+ issue/.test(line) || FIELD_LINE.test(line));
};

const procChildren = (pid) => {
  const found = [];
  for (const entry of readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = readFileSync(`/proc/${entry}/stat`, 'utf8');
      const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
      if (ppid === pid) found.push(Number(entry));
    } catch { /* gone */ }
  }
  return found;
};
const treeOf = (pid) => { const all = [pid]; for (let i = 0; i < all.length; i += 1) all.push(...procChildren(all[i])); return all; };
const readProc = (pid, name) => { try { return readFileSync(`/proc/${pid}/${name}`).toString('latin1'); } catch { return null; } };

const platformDatabase = async (data = dataDir) => (await fs.readdir(path.join(data, 'applications'), { recursive: true }))
  .map((entry) => path.join(data, 'applications', entry)).find((file) => file.endsWith('platform.sqlite'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const walkFiles = async (folder) => {
  const out = [];
  for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) out.push(...await walkFiles(full)); else out.push(full);
  }
  return out;
};

try {
  // ---- S1 ----
  const listed = await config(['list']);
  check('S1.list exits 0 and stdout holds only the command lines', listed.code === 0 && stdoutOnlyCommandLines(listed.stdout), { code: listed.code, stdout: listed.stdout });
  check('S1.list: the engine announcement and the data dir lines are on stderr', /Using (the )?AutoByteus/.test(listed.stderr) && /Secret vault:/.test(listed.stderr) && !/Using (the )?AutoByteus/.test(listed.stdout), listed.stderr.split('\n').filter(Boolean).slice(0, 4));
  const refusedKey = await config(['set', 'maxLeads', 'many']);
  check('S1.refusal: exit 1, stdout empty, the field message on stderr', refusedKey.code === 1 && refusedKey.stdout === '' && refusedKey.stderr.includes('Maximum leads must be a number.'), { code: refusedKey.code, stdout: refusedKey.stdout });

  // ---- S4 ----
  const onSecretField = await config(['set', 'apiKey', SECRET_B]);
  const afterS4 = await config(['list']);
  check('S4.set on a secret field is refused, the value is not echoed, nothing saved',
    onSecretField.code === 1 && onSecretField.stdout === '' && ![onSecretField.stdout, onSecretField.stderr, afterS4.stdout].some((text) => text.includes(SECRET_B)) && /apiKey {5}secret {7}Not set/.test(afterS4.stdout),
    { code: onSecretField.code, line: onSecretField.stderr.split('\n').filter(Boolean).at(-1) });

  // ---- S2: the secret behind a held lock; the devkit and its runner both hold it ----
  // (a first save creates the application's storage, which the lock is then taken on)
  const first = await config(['set', 'greeting', 'first value']);
  check('S2.setup: a first save works and prints its one line', first.code === 0 && first.stdout.trim() === 'greeting   text         = first value', { code: first.code, stdout: first.stdout });
  const lock = new DatabaseSync(await platformDatabase());
  lock.exec('BEGIN EXCLUSIVE');
  let tree = []; const scans = []; let released = false;
  let during;
  try {
    during = await config(['set-secret', 'apiKey'], {
      stdin: `${SECRET}\n`,
      onStarted: (pid, stderrSoFar) => {
        (async () => {
          const deadline = Date.now() + 60_000;
          // the data dir is open once the engine printed "Secret vault:"; the next step waits on the lock (up to 5 s)
          while (Date.now() < deadline && !stderrSoFar().includes('Secret vault:')) await sleep(30);
          await sleep(1500);
          tree = treeOf(pid);
          for (const member of tree) scans.push({ pid: member, cmdline: readProc(member, 'cmdline'), environ: readProc(member, 'environ') });
          // the lock goes after the scan: the run behind it has waited, and now saves (the bound is 5 s)
          lock.exec('ROLLBACK'); released = true;
        })();
      },
    });
  } finally { if (!released) { try { lock.exec('ROLLBACK'); } catch { /* none open */ } } lock.close(); }
  const readable = scans.filter((scan) => scan.cmdline !== null);
  check('S2.the devkit and the runner both existed while the run waited, and both were scanned', readable.length >= 2, { processes: readable.map((scan) => scan.cmdline.split('\0').slice(0, 4).join(' ').slice(0, 120)) });
  check('S2.the secret is in no argument and no environment of either process', readable.every((scan) => !scan.cmdline.includes(SECRET) && !(scan.environ ?? '').includes(SECRET)), { scanned: readable.length });
  check('S2.the run behind the lock waited and then saved (exit 0), stdout the one line', during.code === 0 && during.stdout.trim() === 'apiKey     secret       Set', { code: during.code, stdout: during.stdout, lastStderr: during.stderr.trim().split('\n').at(-1) });
  check('S2.the secret is in no output of the run', ![during.stdout, during.stderr].some((text) => text.includes(SECRET)));
  const files = await walkFiles(root);
  const plain = [];
  for (const file of files) { try { if ((await fs.readFile(file)).includes(SECRET)) plain.push(path.relative(root, file)); } catch { /* unreadable */ } }
  check('S2.the secret is in no file under the test root in plain text (the vault encrypts it)', plain.length === 0, { files: plain });
  const shown = await config(['list']);
  check('S2.list shows the secret as Set and never its value', /apiKey {5}secret {7}Set/.test(shown.stdout) && !shown.stdout.includes(SECRET) && !shown.stderr.includes(SECRET));

  // ---- S3: an unknown action is refused before anything is written (the real export, in this process) ----
  const server = await import(pathToFileURL(path.join(engine, 'dist/index.js')).href);
  check('S3.the server exports configureStandaloneApplication', typeof server.configureStandaloneApplication === 'function');
  const input = { packageRoot, localApplicationId: 'configuration-probe', appDataDir: dataDir };
  let refusal = null;
  const before = await server.configureStandaloneApplication({ ...input, changes: [] });
  try {
    await server.configureStandaloneApplication({ ...input, changes: [{ key: 'greeting', action: 'SET_VALUE', value: 'applied before the bad one' }, { key: 'apiKey', action: 'ROTATE' }] });
  } catch (error) { refusal = error; }
  const after = await server.configureStandaloneApplication({ ...input, changes: [] });
  const greetingOf = (result) => result.fields.find((field) => field.key === 'greeting');
  check('S3.the call with an unknown action is refused with the fixed line', refusal && /does not support the configuration change 'ROTATE'. Update AutoByteus\./.test(refusal.message), { message: refusal?.message });
  check('S3.nothing of that call was written (the earlier change of the same call is not applied)', JSON.stringify(greetingOf(before)) === JSON.stringify(greetingOf(after)), { before: greetingOf(before)?.value, after: greetingOf(after)?.value });
  check('S3.the result holds only the frozen members', after.fields.every((field) => Object.keys(field).sort().join() === ['issue', 'key', 'kind', 'required', 'secretState', 'value', 'valueSource'].sort().join()) && Object.keys(after).sort().join() === 'fields,issues,ready', { members: Object.keys(after.fields[0]) });

  // ---- S5: a different APP_ENV is a different database and vault (documented, not detected) ----
  const otherEnv = await config(['list'], { env: { APP_ENV: 'development' } });
  check('S5.a command with another APP_ENV runs, on its own database: the secret saved under test is Not set there',
    otherEnv.code === 0 && /apiKey {5}secret {7}Not set/.test(otherEnv.stdout), { code: otherEnv.code, apiKeyLine: otherEnv.stdout.split('\n').find((line) => line.startsWith('apiKey')) });
  const dbFiles = (await walkFiles(path.join(dataDir, 'db'))).map((file) => path.basename(file)).filter((name) => name.endsWith('.db'));
  check('S5.the data dir holds one database per APP_ENV', dbFiles.includes('test.db') && dbFiles.includes('development.db'), { databases: dbFiles });

  // ---- S6: not an AutoByteus ----
  const notAnEngine = await config(['set-secret', 'apiKey'], { autobyteus: path.join(root, 'no-such-autobyteus'), stdin: `${SECRET}\n` });
  check('S6.an --autobyteus path that is no AutoByteus: exit non-zero, stdout empty, the secret in no output', notAnEngine.code !== 0 && notAnEngine.stdout === '' && !notAnEngine.stderr.includes(SECRET), { code: notAnEngine.code, lastStderr: notAnEngine.stderr.trim().split('\n').at(-1) });
} finally {
  const failed = results.filter((item) => !item.passed);
  const summary = { startedAt: new Date().toISOString(), node: process.version, engine, result: failed.length === 0 ? 'Pass' : 'Fail', failed: failed.map((item) => item.id), results };
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(JSON.stringify(summary, null, 2));
  await fs.rm(root, { recursive: true, force: true });
}
