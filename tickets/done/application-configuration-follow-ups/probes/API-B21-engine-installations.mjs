#!/usr/bin/env node
// API/E2E Round B rerun 4 (autobyteus-39, API-REV-006): `autobyteus-app config` against real AUTOBYTEUS INSTALLATIONS, the two
// the repository gates cannot reach. Ticket-owned automation, not product code. Values are synthetic.
//
//   --older=<server folder>        an older AutoByteus engine: the server of origin/personal 76049d5fe1, built (it has the engine
//                                  entry's validate/start exports and not `configureStandaloneApplication`).
//   --installation=<folder>        a packaged AutoByteus (Linux: `linux-arm64-unpacked` or an extracted AppImage's squashfs-root):
//                                  `<folder>/autobyteus` runs the server on its own Node (ELECTRON_RUN_AS_NODE=1).
//
//   O1..O4  (older engine) the command is refused before any secret is asked for, whether the secret would come by a hidden
//           prompt on a terminal or piped: exit 1, stdout empty, the fixed line "This AutoByteus cannot configure standalone
//           applications. Update AutoByteus.", the prompt never shown, nothing stored; `list`, `set`, `clear` are refused the same
//           way; `validate` still passes on that engine (unchanged).
//   I1..I8  (installation) list/set typed by kind/set-secret by hidden prompt and by stdin/clear; the secret in no output, no
//           argv and no environment of the devkit or the installation's runner; stdout only the command's lines; the wait for
//           a lock another connection holds (released soon -> saves; held past the bound -> the fixed busy line).
// Run: node probes/API-B21-engine-installations.mjs --output-dir=<dir> [--older=<dir>] [--installation=<dir>]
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
const outputDir = path.resolve(arg('output-dir', path.join(os.tmpdir(), `api-b21-${Date.now()}`)));
const older = arg('older', null);
const installation = arg('installation', null);
const cliPath = path.join(worktree, 'autobyteus-application-devkit/dist/cli.js');
const { materializeApplicationTemplate } = await import(pathToFileURL(path.join(worktree, 'autobyteus-application-devkit/dist/index.js')).href);
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(worktree, 'autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs')).href);

const SECRET = 'synthetic typed marker for the installation script';
const SECRET_PIPED = 'synthetic piped marker for the installation script';
const REFUSAL = 'This AutoByteus cannot configure standalone applications. Update AutoByteus.';
const BUSY_LINE = 'The standalone data dir is busy; run the command again.';
const BOUNDED_WAIT_MS = 5000;
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'a39-b21-')));
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
const results = [];
const check = (id, passed, detail) => { results.push({ id, passed: Boolean(passed), detail }); console.error(`${passed ? 'PASS' : 'FAIL'} ${id}${detail ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

await fs.mkdir(home, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });
await materializeApplicationTemplate({ targetDirectory: projectRoot, applicationId: 'configuration-probe', applicationName: 'Configuration Probe' });
const { packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') });

const env = (extra = {}) => ({ PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test', ...extra });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const argvOf = (command, args, engine, data) => [cliPath, command, ...args, '--package-root', packageRoot, ...(command === 'validate' ? [] : ['--data-dir', data]), '--autobyteus', engine];

/** The command in its own process; stdin piped. `onStarted(pid, stderr)` runs once the process exists. */
const run = (command, args, { engine, data, stdin = '', onStarted } = {}) => new Promise((resolve) => {
  const startedAt = Date.now();
  const child = spawn(process.execPath, argvOf(command, args, engine, data), { cwd: projectRoot, env: env(), stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.stdin.end(stdin);
  onStarted?.(child.pid, () => stderr);
  child.on('exit', (code) => resolve({ code, stdout, stderr, ms: Date.now() - startedAt }));
});

/** The command on a real pseudo-terminal (python's pty); `type` is typed one key at a time once `waitFor` has appeared. */
const PTY_DRIVER = String.raw`
import json, os, pty, select, sys, time
spec = json.loads(sys.argv[1])
pid, master = pty.fork()
if pid == 0:
    os.chdir(spec['cwd'])
    os.execve(spec['argv'][0], spec['argv'], spec['env'])
seen = b''
typed = False
deadline = time.time() + spec['timeout']
status = None
while time.time() < deadline:
    r, _, _ = select.select([master], [], [], 0.2)
    if r:
        try:
            chunk = os.read(master, 4096)
        except OSError:
            chunk = b''
        if chunk:
            seen += chunk
    if spec.get('waitFor') and not typed and spec['waitFor'].encode() in seen:
        typed = True
        time.sleep(0.4)
        for ch in spec['type']:
            os.write(master, ch.encode())
            time.sleep(0.02)
        os.write(master, b'\r')
    done, st = os.waitpid(pid, os.WNOHANG)
    if done:
        status = st
        # drain what is left
        for _ in range(10):
            r, _, _ = select.select([master], [], [], 0.1)
            if not r: break
            try:
                chunk = os.read(master, 4096)
            except OSError:
                break
            if not chunk: break
            seen += chunk
        break
timedOut = status is None
if timedOut:
    try: os.write(master, b'\x03')
    except OSError: pass
    time.sleep(1)
    try: os.kill(pid, 9)
    except OSError: pass
    try: os.waitpid(pid, 0)
    except OSError: pass
print(json.dumps({'status': (os.waitstatus_to_exitcode(status) if status is not None else None), 'timedOut': timedOut, 'output': seen.decode('utf8', 'replace')}))
`;
const runOnTerminal = (command, args, { engine, data, waitFor, type = '', timeout = 120 } = {}) => new Promise((resolve) => {
  const spec = { argv: [process.execPath, ...argvOf(command, args, engine, data)], cwd: projectRoot, env: env({ TERM: 'xterm' }), waitFor, type, timeout };
  const child = spawn('python3', ['-I', '-c', PTY_DRIVER, JSON.stringify(spec)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.on('exit', () => { try { resolve({ ...JSON.parse(stdout.trim().split('\n').at(-1)), driverStderr: stderr }); } catch { resolve({ status: null, timedOut: true, output: '', driverStderr: `${stdout}\n${stderr}` }); } });
});

const procChildren = (pid) => {
  const found = [];
  for (const entry of readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try { const stat = readFileSync(`/proc/${entry}/stat`, 'utf8'); if (Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]) === pid) found.push(Number(entry)); } catch { /* gone */ }
  }
  return found;
};
const treeOf = (pid) => { const all = [pid]; for (let i = 0; i < all.length; i += 1) all.push(...procChildren(all[i])); return all; };
const readProc = (pid, name) => { try { return readFileSync(`/proc/${pid}/${name}`).toString('latin1'); } catch { return null; } };
const listFiles = async (folder) => { try { return (await fs.readdir(folder, { recursive: true })).sort(); } catch { return null; } };
const FIELD_LINE = /^[A-Za-z][A-Za-z0-9]* {1,}(text|number|boolean|choice|multiChoice|secret|\S+) {1,}\S.*$/;
const onlyCommandLines = (stdout) => stdout.split('\n').filter(Boolean).every((line) => line === 'Ready' || /^Not ready: \d+ issue/.test(line) || FIELD_LINE.test(line));
const platformDatabase = async (data) => (await fs.readdir(path.join(data, 'applications'), { recursive: true })).map((entry) => path.join(data, 'applications', entry)).find((file) => file.endsWith('platform.sqlite'));

try {
  if (older) {
    const data = path.join(root, 'older-data');
    // O1: piped secret, the older engine
    const piped = await run('config', ['set-secret', 'apiKey'], { engine: older, data, stdin: `${SECRET_PIPED}\n` });
    check('O1.piped: exit 1, stdout empty, the fixed refusal on stderr, the secret in no output', piped.code === 1 && piped.stdout === '' && piped.stderr.includes(REFUSAL) && !(piped.stdout + piped.stderr).includes(SECRET_PIPED), { code: piped.code, stdout: piped.stdout, refusal: piped.stderr.includes(REFUSAL), announce: piped.stderr.split('\n').filter((line) => /Using /.test(line)).slice(0, 1) });
    // O2: a real terminal: the prompt must never appear and the typed secret must reach nothing
    const terminal = await runOnTerminal('config', ['set-secret', 'apiKey'], { engine: older, data, waitFor: 'Secret for', type: SECRET });
    check('O2.terminal: exit 1, the fixed refusal, the prompt "Secret for apiKey:" never shown, no hang', terminal.status === 1 && !terminal.timedOut && terminal.output.includes(REFUSAL) && !terminal.output.includes('Secret for'), { status: terminal.status, timedOut: terminal.timedOut, promptShown: terminal.output.includes('Secret for'), refusal: terminal.output.includes(REFUSAL) });
    check('O2.terminal: the secret is in no output', !terminal.output.includes(SECRET));
    // O3: list / set / clear are refused the same way
    const outcomes = [];
    for (const args of [['list'], ['set', 'greeting', 'x'], ['clear', 'greeting']]) {
      const result = await run('config', args, { engine: older, data });
      outcomes.push({ args: args.join(' '), code: result.code, stdout: result.stdout, refusal: result.stderr.includes(REFUSAL) });
    }
    check('O3.list, set and clear are refused the same way (exit 1, stdout empty, the fixed line)', outcomes.every((item) => item.code === 1 && item.stdout === '' && item.refusal), outcomes);
    // nothing stored: the data dir holds no application storage and no vault
    const files = await listFiles(data);
    const stored = (files ?? []).filter((file) => /applications|\.db|secret/i.test(file));
    check('O3.nothing is stored by the refused commands (no application storage, no database, no vault key)', stored.length === 0, { files });
    // O4: validate still passes on that engine (standalone target through the engine)
    const validated = await run('validate', ['--target', 'standalone'], { engine: older });
    check('O4.validate --target standalone passes on the older engine (unchanged)', validated.code === 0, { code: validated.code, lastStderr: validated.stderr.trim().split('\n').at(-1) });
  }

  if (installation) {
    const data = path.join(root, 'installation-data');
    const first = await run('config', ['list'], { engine: installation, data });
    check('I1.list: exit 0, stdout only the command lines, the installation announced on stderr with its version', first.code === 0 && onlyCommandLines(first.stdout) && /Using AutoByteus \S+ at /.test(first.stderr) && !/Using AutoByteus/.test(first.stdout), { code: first.code, stdout: first.stdout, announce: first.stderr.split('\n').find((line) => /Using /.test(line)) });
    const text = await run('config', ['set', 'greeting', 'installed hello'], { engine: installation, data });
    const number = await run('config', ['set', 'maxLeads', '25'], { engine: installation, data });
    const multi = await run('config', ['set', 'platforms', 'reddit, hackernews'], { engine: installation, data });
    const bool = await run('config', ['set', 'verbose', 'true'], { engine: installation, data });
    check('I2.set typed by kind: text, number, multiChoice, boolean each exit 0 and print their one line', [text, number, multi, bool].every((item) => item.code === 0 && onlyCommandLines(item.stdout)), [text, number, multi, bool].map((item) => ({ code: item.code, stdout: item.stdout })));
    const wrongNumber = await run('config', ['set', 'maxLeads', 'abc'], { engine: installation, data });
    check('I2.a refused value: exit 1, stdout empty, one line per field on stderr, nothing changed', wrongNumber.code === 1 && wrongNumber.stdout === '' && /maxLeads: /.test(wrongNumber.stderr), { code: wrongNumber.code, line: wrongNumber.stderr.split('\n').find((line) => line.startsWith('maxLeads:')) });
    const afterSet = await run('config', ['list'], { engine: installation, data });
    check('I2.list shows the saved values', /greeting {3}text {9}= installed hello/.test(afterSet.stdout) && /maxLeads {3}number {7}= 25/.test(afterSet.stdout) && /platforms {2}multiChoice {2}= reddit, hackernews/.test(afterSet.stdout) && /verbose {4}boolean {6}= true/.test(afterSet.stdout), afterSet.stdout);

    // hidden prompt on a real terminal
    const prompted = await runOnTerminal('config', ['set-secret', 'apiKey'], { engine: installation, data, waitFor: 'Secret for apiKey: ', type: SECRET });
    check('I3.set-secret by the hidden prompt: exit 0, the prompt shown, the secret never echoed, "apiKey secret Set"', prompted.status === 0 && !prompted.timedOut && prompted.output.includes('Secret for apiKey:') && !prompted.output.includes(SECRET) && /apiKey {5}secret {7}Set/.test(prompted.output), { status: prompted.status, timedOut: prompted.timedOut, echoed: prompted.output.includes(SECRET), tail: prompted.output.split('\n').slice(-3).join('|').slice(0, 200) });
    const afterPrompt = await run('config', ['list'], { engine: installation, data });
    check('I3.list: the secret field is Set and its value is never shown', /apiKey {5}secret {7}Set/.test(afterPrompt.stdout) && !afterPrompt.stdout.includes(SECRET), afterPrompt.stdout.split('\n').find((line) => line.startsWith('apiKey')));

    // piped, while the data dir is locked: the processes exist and hold the secret; scan them
    const lockFile = await platformDatabase(data);
    const lock = new DatabaseSync(lockFile);
    lock.exec('BEGIN EXCLUSIVE');
    let scanned = null;
    let releasedAt = null;
    const piped = await run('config', ['set-secret', 'apiKey'], {
      engine: installation, data, stdin: `${SECRET_PIPED}\n`,
      onStarted: (pid, stderr) => {
        (async () => {
          const deadline = Date.now() + 90_000;
          while (Date.now() < deadline && !/Secret vault:/.test(stderr())) await sleep(50);
          await sleep(1500);
          const processes = treeOf(pid);
          scanned = processes.map((id) => ({ id, cmdline: readProc(id, 'cmdline') ?? '', environ: readProc(id, 'environ') })).filter((item) => item.cmdline);
          lock.exec('ROLLBACK'); lock.close(); releasedAt = Date.now();
        })();
      },
    });
    check('I4.set-secret piped behind a lock released after ~1.5 s: waited, exit 0, saved; stdout the one line', piped.code === 0 && /^apiKey {5}secret {7}Set\n$/.test(piped.stdout), { code: piped.code, stdout: piped.stdout, lastStderr: piped.stderr.trim().split('\n').at(-1) });
    const own = (scanned ?? []).filter((item) => /autobyteus|dist\/cli\.js|runner|engine/i.test(item.cmdline) || item.cmdline.length > 0);
    const runnerSeen = own.some((item) => /AutoByteus|autobyteus/.test(item.cmdline) && !/dist\/cli\.js/.test(item.cmdline));
    check('I5.the secret is in no argv and no environment of the devkit or of the installation runner (both processes scanned while the run waited)', scanned !== null && own.length >= 2 && runnerSeen && own.every((item) => !item.cmdline.includes(SECRET_PIPED) && !(item.environ ?? '').includes(SECRET_PIPED)), { processes: own.map((item) => item.cmdline.replace(/\0/g, ' ').slice(0, 110)) });
    check('I5.the secret is in no output of that run', !(piped.stdout + piped.stderr).includes(SECRET_PIPED));
    const afterPiped = await run('config', ['list'], { engine: installation, data });
    check('I5.list after the piped secret: Set, never the value', /apiKey {5}secret {7}Set/.test(afterPiped.stdout) && !(afterPiped.stdout + afterPiped.stderr).includes(SECRET_PIPED));

    const cleared = await run('config', ['clear', 'greeting'], { engine: installation, data });
    const clearedSecret = await run('config', ['clear', 'apiKey'], { engine: installation, data });
    check('I6.clear: a field goes back to its default, a secret to Not set', cleared.code === 0 && /greeting {3}text {9}= hello \(default\)/.test(cleared.stdout) && clearedSecret.code === 0 && /apiKey {5}secret {7}Not set/.test(clearedSecret.stdout), { cleared: cleared.stdout, clearedSecret: clearedSecret.stdout });

    // the bound: a lock held past it is refused with the fixed line after the wait
    const lock2 = new DatabaseSync(await platformDatabase(data));
    lock2.exec('BEGIN EXCLUSIVE');
    let openedAt = null;
    let refused;
    try {
      refused = await run('config', ['set', 'greeting', 'while locked'], {
        engine: installation, data,
        onStarted: (pid, stderr) => { (async () => { while (openedAt === null) { if (/Secret vault:/.test(stderr())) { openedAt = Date.now(); break; } await sleep(25); } })(); },
      });
    } finally { lock2.exec('ROLLBACK'); lock2.close(); }
    const finishedAt = Date.now();
    check('I7.a lock held past the bound: exit 1, stdout empty, the fixed busy line', refused.code === 1 && refused.stdout === '' && refused.stderr.includes(BUSY_LINE), { code: refused.code, stdout: refused.stdout, lastStderr: refused.stderr.trim().split('\n').at(-1) });
    const waited = openedAt === null ? null : (finishedAt - openedAt);
    check('I7.it waited about the bound first (the installation runs on its own Node, which honours the busy timeout)', openedAt !== null && refused.ms >= BOUNDED_WAIT_MS, { waitedMsFromDataDirOpen: waited, commandMs: refused.ms, boundMs: BOUNDED_WAIT_MS });
    const final = await run('config', ['list'], { engine: installation, data });
    check('I8.nothing changed by the refused run (greeting is still the default)', /greeting {3}text {9}= hello \(default\)/.test(final.stdout), final.stdout.split('\n').find((line) => line.startsWith('greeting')));

    // nothing in plaintext
    const plain = [];
    for (const file of (await fs.readdir(root, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile())) {
      const full = path.join(file.parentPath ?? file.path, file.name);
      try { const content = await fs.readFile(full); if (content.includes(SECRET) || content.includes(SECRET_PIPED)) plain.push(path.relative(root, full)); } catch { /* unreadable */ }
    }
    check('I8.the secrets are in no file under the test root in plain text', plain.length === 0, { files: plain });
  }
} catch (error) {
  check('probe.no unexpected error', false, error?.stack ?? String(error));
} finally {
  const failed = results.filter((item) => !item.passed).map((item) => item.id);
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify({ startedAt: new Date().toISOString(), node: process.version, older, installation, result: failed.length === 0 && results.length > 0 ? 'Pass' : 'Fail', failed, results }, null, 2));
  console.log(JSON.stringify({ result: failed.length === 0 && results.length > 0 ? 'Pass' : 'Fail', failed, checks: results.length }));
  await fs.rm(root, { recursive: true, force: true });
  process.exit(failed.length === 0 && results.length > 0 ? 0 : 1);
}
