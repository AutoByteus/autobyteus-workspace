// `autobyteus-app config set-secret` at a REAL terminal (autobyteus-39 REQ-008, AC-009): the command runs as the child of a
// pseudo-terminal, so its stdin is a TTY and the hidden prompt uses raw mode. The test types as a person does: characters,
// Backspace, Enter, Ctrl-C. Nothing typed may be echoed to the terminal, and the secret that reaches the running host's
// backend is exactly what the typist ended up with. Values are synthetic. Needs `python3` with its `pty` module (not on
// Windows): the test says so and skips otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { materializeApplicationTemplate } from '../dist/index.js';
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from '../../autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs';

const devkitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(devkitRoot, 'dist', 'cli.js');
const root = path.join(devkitRoot, '.tmp-tests', `${Date.now()}-${process.pid}-config-terminal`);
const home = path.join(root, 'home');
const projectRoot = path.join(root, 'configuration-probe');
const dataDir = path.join(root, 'data');

const hasPty = process.platform !== 'win32'
  && spawnSync('python3', ['-c', 'import pty'], { stdio: 'ignore' }).status === 0;
const skip = hasPty ? false : 'a pseudo-terminal needs python3 with its pty module (not on Windows)';

/**
 * Runs `node cli.js <args>` as the child of a pseudo-terminal. `steps` is a list of `{ wait, send }`: wait until the
 * terminal output contains `wait`, then type `send` byte for byte. Returns the exit code and everything the terminal
 * showed (what a person would have seen on screen).
 */
const PTY_DRIVER = `
import json, os, pty, select, sys, time
argv, steps, cwd, env = json.loads(sys.argv[1]), json.loads(sys.argv[2]), sys.argv[3], json.loads(sys.argv[4])
pid, fd = pty.fork()
if pid == 0:
    os.chdir(cwd)
    os.execvpe(argv[0], argv, env)
screen = b''
def pump(until, timeout):
    global screen
    end = time.time() + timeout
    while time.time() < end:
        if until is not None and until.encode() in screen:
            return True
        ready, _, _ = select.select([fd], [], [], 0.2)
        if ready:
            try:
                data = os.read(fd, 65536)
            except OSError:
                return False
            if not data:
                return False
            screen += data
    return until is None
ok = True
for step in steps:
    if not pump(step['wait'], step.get('timeout', 180)):
        ok = False
        break
    time.sleep(step.get('pause', 0.15))
    os.write(fd, step['send'].encode())
pump(None, 0)
# let the command finish and drain what it prints
end = time.time() + 120
status = None
while time.time() < end:
    try:
        done, raw = os.waitpid(pid, os.WNOHANG)
    except ChildProcessError:
        break
    if done:
        status = os.waitstatus_to_exitcode(raw)
        break
    ready, _, _ = select.select([fd], [], [], 0.2)
    if ready:
        try:
            data = os.read(fd, 65536)
        except OSError:
            data = b''
        screen += data
try:
    while True:
        ready, _, _ = select.select([fd], [], [], 0.2)
        if not ready:
            break
        data = os.read(fd, 65536)
        if not data:
            break
        screen += data
except OSError:
    pass
print(json.dumps({'ok': ok, 'exit': status, 'screen': screen.decode('utf-8', 'replace')}))
`;

const runInTerminal = (args, steps, env = {}) => new Promise((resolve, reject) => {
  const argv = [process.execPath, cliPath, 'config', ...args];
  const child = spawn('python3', ['-I', '-c', PTY_DRIVER, JSON.stringify(argv), JSON.stringify(steps), projectRoot,
    JSON.stringify({ PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', TERM: 'xterm', ...env })],
  { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  let err = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  child.stderr.on('data', (chunk) => { err += chunk; });
  child.on('error', reject);
  child.on('exit', () => {
    try { resolve({ ...JSON.parse(out.trim().split('\n').at(-1)), argv }); } catch { reject(new Error(`terminal driver: ${out} ${err}`)); }
  });
});

/** A loopback service that records the Authorization header of each call (the backend's use of the secret). */
const startService = async () => {
  const received = [];
  const server = http.createServer((request, response) => {
    received.push(String(request.headers.authorization ?? ''));
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"ok":true}');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, received, close: () => new Promise((resolve) => server.close(resolve)) };
};

const startHost = (packageRoot) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [cliPath, 'start', '--package-root', packageRoot, '--data-dir', dataDir, '--port', '0'], {
    cwd: projectRoot,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: root, AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '', APP_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const host = { child, logs: '', url: null };
  const timer = setTimeout(() => reject(new Error(`the standalone host did not start\n${host.logs}`)), 240_000);
  child.stdout.on('data', (chunk) => {
    host.logs += chunk;
    const ready = /Standalone application ready: (\S+)/.exec(host.logs);
    if (ready && !host.url) { host.url = ready[1]; clearTimeout(timer); resolve(host); }
  });
  child.stderr.on('data', (chunk) => { host.logs += chunk; });
  child.once('exit', (code) => { clearTimeout(timer); if (!host.url) reject(new Error(`the standalone host exited ${code}\n${host.logs}`)); });
});

const stopHost = async (host) => {
  if (!host || host.child.exitCode !== null) return;
  const exited = new Promise((resolve) => host.child.once('exit', resolve));
  host.child.kill('SIGTERM');
  const timer = setTimeout(() => host.child.kill('SIGKILL'), 30_000);
  await exited;
  clearTimeout(timer);
};

const callBackend = async (host, name, input) => {
  const response = await fetch(`${host.url}/_autobyteus/backend/queries/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input }),
  });
  return await response.json();
};

let packageRoot;
let host;
let service;

test.before(async () => {
  if (!hasPty) return;
  await fs.mkdir(home, { recursive: true });
  await materializeApplicationTemplate({ targetDirectory: projectRoot, applicationId: CONFIGURATION_PROBE_APPLICATION_ID, applicationName: 'Configuration Probe' });
  ({ packageRoot } = buildConfigurationProbePackage({ destination: path.join(root, 'package') }));
  service = await startService();
  host = await startHost(packageRoot);
});

test.after(async () => {
  await stopHost(host);
  await service?.close();
  await fs.rm(root, { recursive: true, force: true });
});

const PROMPT = 'Secret for apiKey: ';
const pkg = () => ['--package-root', packageRoot, '--data-dir', dataDir];
/** What the running backend sends to a service when it uses the secret: the exact value, as the service saw it. */
const secretAsUsed = async () => {
  service.received.length = 0;
  const answer = await callBackend(host, 'useWithFakeService', { url: service.url });
  assert.equal(answer.result?.status, 200, JSON.stringify(answer));
  assert.equal(service.received.length, 1);
  return service.received[0];
};

test('a person types the secret at the hidden prompt: nothing is echoed, Backspace edits it, Enter saves it, the running backend resolves exactly what was typed', { skip, timeout: 600_000 }, async () => {
  // Typed: "Zq9x", Backspace, "k" (now "Zq9k"), Backspace ×6 (four erase it, two more find nothing to erase), then "m-7".
  // The secret the typist ended up with is "m-7".
  const typed = 'Zq9x\u007fk\u007f\u007f\u007f\u007f\u007f\u007fm-7';
  const result = await runInTerminal(['set-secret', 'apiKey', ...pkg()], [{ wait: PROMPT, send: `${typed}\r` }]);
  assert.equal(result.ok, true, result.screen);
  assert.equal(result.exit, 0, result.screen);
  // What the terminal showed: the prompt, then a new line (the characters typed in between are not echoed), later the
  // command's own lines. The distinctive characters typed appear nowhere on the screen.
  assert.match(result.screen.slice(result.screen.indexOf(PROMPT) + PROMPT.length), /^\r?\n/, `something was echoed after the prompt\n${result.screen}`);
  for (const echoed of ['Zq9', 'm-7', typed]) assert.equal(result.screen.includes(echoed), false, `echoed ${JSON.stringify(echoed)}\n${result.screen}`);
  assert.match(result.screen, /apiKey {5}secret {7}Set\r?\n$/);
  assert.equal(result.argv.some((argument) => argument.includes('m-7')), false, 'the secret is never in argv');
  assert.equal(await secretAsUsed(), 'Bearer m-7', 'the backend used exactly the secret the typist ended up with');
});

test('Ctrl-C at the prompt prints "Cancelled; nothing changed." and leaves the saved secret as it was', { skip, timeout: 600_000 }, async () => {
  const before = await secretAsUsed();
  const result = await runInTerminal(['set-secret', 'apiKey', ...pkg()], [{ wait: PROMPT, send: 'half-typed\u0003' }]);
  assert.equal(result.ok, true, result.screen);
  assert.equal(result.exit, 1, result.screen);
  assert.ok(result.screen.includes('Cancelled; nothing changed.'), result.screen);
  assert.match(result.screen.slice(result.screen.indexOf(PROMPT) + PROMPT.length), /^\r?\n/, 'nothing typed is echoed');
  assert.equal(result.screen.includes('half-typed'), false, 'nothing typed is echoed');
  assert.equal(await secretAsUsed(), before, 'the saved secret is unchanged');
});

test('Enter with nothing typed is refused ("a secret value is required") and changes nothing', { skip, timeout: 600_000 }, async () => {
  const before = await secretAsUsed();
  const result = await runInTerminal(['set-secret', 'apiKey', ...pkg()], [{ wait: PROMPT, send: '\r' }]);
  assert.equal(result.exit, 1, result.screen);
  assert.ok(result.screen.includes('apiKey: a secret value is required; nothing changed.'), result.screen);
  assert.equal(await secretAsUsed(), before);
});

test('list at a terminal prints only the command\'s lines (the field lines and the readiness line)', { skip, timeout: 600_000 }, async () => {
  const result = await runInTerminal(['list', ...pkg()], []);
  assert.equal(result.exit, 0, result.screen);
  assert.match(result.screen, /apiKey {5}secret {7}Set/);
  assert.match(result.screen, /\r?\nReady\r?\n$/);
});

/**
 * Keys a person presses by habit at a hidden prompt. Whatever the command does with them, the secret it saves must hold
 * no control character (a secret the backend cannot even send as an HTTP header is a wrong secret the typist cannot see):
 * it ignores the key, or it refuses and changes nothing.
 */
for (const [name, typed] of [
  ['the left arrow', 'ab\u001b[Dc'],
  ['the Delete key', 'abc\u001b[3~d'],
  ['Ctrl-D', 'ab\u0004c'],
  ['Ctrl-U', 'abc\u0015d'],
]) {
  test(`${name} at the hidden prompt does not put control characters into the secret`, { skip, timeout: 600_000 }, async () => {
    const before = await secretAsUsed();
    const result = await runInTerminal(['set-secret', 'apiKey', ...pkg()], [{ wait: PROMPT, send: `${typed}\r` }]);
    service.received.length = 0;
    const answer = await callBackend(host, 'useWithFakeService', { url: service.url });
    const after = service.received[0];
    if (result.exit !== 0) {
      assert.equal(after, before, `the command refused (exit ${result.exit}) but the saved secret changed`);
      return;
    }
    assert.ok(after !== undefined && /^Bearer [\x20-\x7e]+$/.test(after),
      `the saved secret holds a control character (the backend could not use it: ${JSON.stringify(answer).slice(0, 200)})`);
  });
}
