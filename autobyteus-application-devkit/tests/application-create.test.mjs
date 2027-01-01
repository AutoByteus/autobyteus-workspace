import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { packageManagerCommand } from '../dist/create/project-package-install.js';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const scratch = async (t) => {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'create-test-'));
  t.after(() => fs.rm(cwd, { recursive: true, force: true }));
  return cwd;
};

test('refusals write nothing; names with JSON and HTML characters stay text', async (t) => {
  const cwd = await scratch(t);
  const create = (...args) => spawnSync(process.execPath, [cli, 'create', ...args], {
    cwd, env: { ...process.env, HOME: cwd }, encoding: 'utf8',
  });
  for (const [args, reason] of [
    [['app'], /--template react or --template vue/],
    [['app', '--template', 'svelte'], /svelte.*react or vue/],
    [['!!!', '--template', 'vue'], /no application id.*--id/],
    [['app', '--template', '../basic'], /react or vue/],
  ]) {
    const result = create(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, reason);
    assert.deepEqual(await fs.readdir(cwd), []);
  }
  const name = 'Garden "A" & </title> $&';
  const result = create('app', '--template', 'react', '--name', name);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(await fs.readFile(path.join(cwd, 'app/application.json'))).name, name);
  assert.match(await fs.readFile(path.join(cwd, 'app/src/frontend/index.html'), 'utf8'), /&lt;\/title&gt;/);
  assert.match(create('app').stderr, /not empty/);
});

test('Windows uses one fixed command line, other platforms use argument arrays', () => {
  for (const packageManager of ['npm', 'pnpm']) {
    for (const args of [['install'], ['run', 'install:app']]) {
      assert.deepEqual(packageManagerCommand({ packageManager, args, platform: 'win32' }),
        { command: [packageManager, ...args].join(' '), args: [], shell: true });
      assert.deepEqual(packageManagerCommand({ packageManager, args, platform: 'darwin' }),
        { command: packageManager, args, shell: false });
    }
  }
});

// A real terminal for Clack. Answer only when a question appears; the package managers are stand-ins.
const driver = String.raw`
import os, pty, select, sys, json, time, errno, fcntl, termios, struct
pid, terminal = pty.fork()
if pid == 0:
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack('HHHH', 40, 120, 0, 0))
    os.execv(sys.argv[1], sys.argv[1:5])
data = b''
steps = json.loads(sys.argv[5])
end = time.monotonic() + 12
while True:
    if time.monotonic() > end:
        os.kill(pid, 9)
        raise Exception(data)
    if not select.select([terminal], [], [], 0.1)[0]: continue
    try: chunk = os.read(terminal, 4096)
    except OSError as e:
        if e.errno == errno.EIO: break
        raise
    if not chunk: break
    data += chunk
    if steps and steps[0][0].encode() in data:
        os.write(terminal, steps.pop(0)[1].encode())
print(data.decode(errors='replace'))
if steps: raise Exception(steps)
sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]))
`;

test('interactive create: cancellation, both managers, yes/no, failed install and failed install:app',
  { skip: process.platform === 'win32' }, async (t) => {
    const cwd = await scratch(t);
    for (const manager of ['npm', 'pnpm']) {
      await fs.writeFile(path.join(cwd, manager), `#!/bin/sh
test -f application.json || exit 2
echo "${manager} $*" >> calls
test "$*" != "$FAIL"
`, { mode: 0o755 });
    }
    const steps = [['Which framework?', '\r'], ['Application name?', 'Sample\r'], ['Put it into AutoByteus now?', 'y\r']];
    const run = (folder, answers, manager = 'npm', fail = '') => spawnSync('python3',
      ['-c', driver, process.execPath, cli, 'create', folder, JSON.stringify(answers)], {
        cwd, encoding: 'utf8', timeout: 16000,
        env: { ...process.env, HOME: cwd, TERM: 'xterm', PATH: cwd + path.delimiter + process.env.PATH,
          npm_config_user_agent: manager + '/10', FAIL: fail },
      });
    for (let i = 0; i < steps.length; i++) {
      const result = run('cancel', [...steps.slice(0, i), [steps[i][0], '\x03']]);
      assert.match(result.stdout, /Nothing was written/, result.stderr);
      await assert.rejects(fs.access(path.join(cwd, 'cancel')));
    }
    for (const [folder, manager, yes, fail] of [
      ['one', 'npm', true, ''], ['two', 'pnpm', false, ''], ['three', 'pnpm', true, 'install'], ['four', 'npm', true, 'run install:app'],
    ]) {
      const result = run(folder, [...steps.slice(0, 2), [steps[2][0], yes ? 'y\r' : 'n\r']], manager, fail);
      assert.equal(result.status, fail ? 1 : 0, result.stdout + result.stderr);
      assert.equal(await fs.readFile(path.join(cwd, folder, 'calls'), 'utf8'),
        `${manager} install\n` + (yes && fail !== 'install' ? `${manager} run install:app\n` : ''));
      if (fail) assert.ok(result.stdout.includes(`cd ${folder} && ${manager} ${fail}`), result.stdout);
    }
    const full = run('one', []);
    assert.match(full.stdout, /not empty/);
    assert.doesNotMatch(full.stdout, /Which framework/);
  });
