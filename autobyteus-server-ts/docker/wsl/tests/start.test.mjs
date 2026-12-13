// The root program is never run as root. Redirect its fixed paths into a test-owned
// tree and replace every mount, ownership, signal and process-launch operation.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const source = readFileSync(new URL('../autobyteus-wsl-start', import.meta.url), 'utf8')
function setup(t, answer = 'echo nat') {
  const dir = mkdtempSync(join(tmpdir(), 'wsl-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = p => dir + p
  const read = p => readFileSync(file(p), 'utf8')
  const write = (p, value) => writeFileSync(file(p), value, { mode: 0o700 })
  for (const p of ['/run/autobyteus-root', '/run/autobyteus', '/run/user', '/tmp', '/var/run', '/proc/self',
    '/usr/local/bin', '/usr/bin', '/mnt/d/Old Folder', '/mnt/wsl/not-ours', '/mnt/wslg/not-ours',
    '/home/vncuser', '/home/autobyteus/data', '/home/autobyteus/server-packages']) mkdirSync(file(p), { recursive: true })
  const marker = 'dummy-sentinel'
  const desktop = file('/usr/local/bin/supervisord')
  const user = file('/usr/bin/setpriv')
  write('/usr/local/bin/supervisord', '#!/bin/bash\n/usr/bin/env > ' + dir + '/desktop-env\n/bin/bash -c "/usr/bin/env" > ' + dir + '/desktop-child')
  write('/usr/bin/setpriv', '#!/bin/bash\n/usr/bin/env > ' + dir + '/starter-env\n')
  write('/proc/self/mounts', [
    'x ' + file('/mnt/d/Old\\040Folder') + ' 9p rw',
    'x ' + file('/mnt/wsl/not-ours') + ' tmpfs rw',
    'x ' + file('/mnt/wslg/not-ours') + ' tmpfs rw',
  ].join('\n') + '\n')
  write('/home/autobyteus/data/.env', 'kept')
  const body = source.replaceAll(/(?<![a-zA-Z0-9_])\/(home|mnt|proc|run|tmp|var|usr|opt|etc)(?=\/)/g, dir + '/$1')
    .replace('export PATH=', 'export PATH=/bin:/usr/bin:')
    .replace('mv -fT', 'mv -f')
    .replace(file('/usr/bin/node') + ' -e', process.execPath + ' -e')
  assert.ok(body.includes(desktop) && body.includes(user))
  const mocks = `#!/bin/bash
kill() { echo "signal $*" >> @/events; }
chown() { echo "owner $*" >> @/events; }
chmod() { echo "mode $*" >> @/events; }
install() { mkdir -p "\${!#}"; }
mountpoint() { [[ \${!#} == *'Old Folder' || \${!#} == */Busy ]]; }
umount() { echo "detach $*" >> @/events; [[ $* != *Busy* || $1 == -l ]]; }
mount() { echo "mount $*" >> @/events; [[ $* != *Missing* ]]; }
realpath() { echo "\${!#}"; }
tac() { cat "$1"; }
wslinfo() { ${answer}; }
`
  write('/start', mocks.replaceAll('@', dir) + body)
  const shared = ['--share', 'rw', 'C:\\Users\\Me\\AutoByteus-Shared', file('/home/vncuser/AutoByteus-Shared')]
  function run(args = shared, input = marker + '\r\n') {
    const result = spawnSync('/bin/bash', [file('/start'), ...args], { encoding: 'utf8', input, env: {
      AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:29700',
      AUTOBYTEUS_SERVER_PORT: '29700', DISPLAY: ':0', WAYLAND_DISPLAY: 'bad', PULSE_SERVER: 'bad',
    } })
    assert.equal((result.stderr + result.stdout).includes(marker), false)
    return result
  }
  return { file, read, write, shared, run, marker }
}

test('no launch line refuses before starting anything', t => {
  const { run, file } = setup(t)
  assert.equal(run(undefined, '').status, 3)
  assert.equal(existsSync(file('/desktop-env')), false)
})

for (const [command, mode] of [
  ['echo " mirrored "', 'mirrored'], ['echo nat', 'nat'], ['return 127', 'nat'],
  ['echo mirrored; return 1', 'nat'], ['echo mirrored-other', 'nat'],
]) {
  test('running mode: ' + command, t => {
    const { run, read, marker } = setup(t, command)
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    for (const path of ['/desktop-env', '/desktop-child']) {
      assert.doesNotMatch(read(path), /LAUNCH_OWNER|WAYLAND|PULSE_SERVER|AUTOBYTEUS_SERVER/)
      assert.match(read(path), /DISPLAY=:99/)
    }
    const server = read('/starter-env')
    assert.ok(server.includes('AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=' + marker + '\n'))
    assert.ok(server.includes('AUTOBYTEUS_WSL_NETWORKING=' + mode))
    assert.ok(server.includes('AUTOBYTEUS_BIND_HOST=' + (mode === 'mirrored' ? '0.0.0.0' : '127.0.0.1')))
    assert.doesNotMatch(server, /WAYLAND|PULSE_SERVER/)
    assert.equal(read('/home/autobyteus/data/.env'), 'kept')
  })
}

test('restart detaches only our shares, removes empty paths on failure and replaces pid links', t => {
  const { file, read, write, run, shared } = setup(t)
  write('/sentinel', 'untouched')
  for (const folder of ['autobyteus', 'autobyteus-root']) symlinkSync(file('/sentinel'), file('/run/' + folder + '/starter.pid'))
  const result = run([...shared, '--share', 'ro', 'D:\\Parent\\Missing', file('/mnt/d/Parent/Missing'),
    '--share', 'rw', 'D:\\Tax 2025', file('/mnt/d/Tax 2025')])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).share, 'D:\\Parent\\Missing')
  assert.equal(read('/sentinel'), 'untouched')
  assert.match(read('/run/autobyteus-root/starter.pid'), /^\d+\n$/)
  const events = read('/events')
  assert.match(events, /detach -- .*Old Folder/)
  assert.match(events, /mode 0755 .*\/mnt\/d/)
  assert.match(events, /Tax 2025 -o rw,uid=1000,gid=1000/)
  assert.ok(events.indexOf('detach --') < events.indexOf('mount -t drvfs'))
  assert.doesNotMatch(events, /\/mnt\/wsl/)
  assert.equal(existsSync(file('/mnt/d/Parent')), false)
  assert.equal(existsSync(file('/mnt/d/Old Folder')), false)
  write('/run/autobyteus-root/starter.pid', '12345\n')
  assert.equal(run(['--stop'], '').status, 0)
  assert.doesNotMatch(read('/events'), /signal/)
  for (const folder of ['wsl', 'wslg']) assert.ok(existsSync(file('/mnt/' + folder + '/not-ours')))
})

test('short calls do not require stdin, detach busy folders lazily and refuse WSL paths', t => {
  const { run, file, read } = setup(t)
  assert.equal(run(['--share', 'ro', 'D:\\Tax 2025', file('/mnt/d/Tax 2025')], '').status, 0)
  assert.match(read('/events'), /Tax 2025 -o ro,uid=1000,gid=1000/)
  assert.deepEqual(JSON.parse(run(['--unshare', file('/mnt/d/Busy')], '').stdout), { lazy: true })
  assert.equal(run(['--unshare', file('/mnt/wsl/not-ours')], '').status, 2)
})
