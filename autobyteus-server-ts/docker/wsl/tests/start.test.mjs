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
# Record both TERM and liveness probes. A fake process exits on the first probe.
kill() { echo "signal $*" >> @/events; [[ $1 != -0 ]]; }
chown() { echo "owner $*" >> @/events; }
chmod() { echo "mode $*" >> @/events; }
install() { mkdir -p "\${!#}"; }
mountpoint() { [[ \${!#} == *'Old Folder' || \${!#} == */Busy || ( -e @/swap && \${!#} == "$shared" ) ]]; }
umount() { echo "detach $*" >> @/events; [[ $* != *Busy* || $1 == -l ]]; }
stat() {
  if [[ $* == '-c %u:%a .' ]]; then
    if [[ -e @/not-root ]]; then echo 1000:755; else echo 0:755; fi
  elif [[ $1 == -c && $2 == %u && $3 == @/proc/* ]]; then
    cat "$3/uid"
  else command stat "$@"; fi
}
mount() {
  echo "mount $*" >> @/events
  if [[ -e @/swap && $* == *AutoByteus-Shared* ]]; then
    mv -- "$shared" @/original
    ln -s @/other "$shared"
    # The mock runs in the caller's working directory. macOS lacks procfs;
    # Linux can also verify the actual kernel reference passed to mount.
    if [[ $1 == --no-canonicalize && $5 == @/proc/$BASHPID/cwd && . -ef @/original ]] &&
       [[ ! -e /proc/self/cwd || /proc/$BASHPID/cwd -ef @/original ]]; then
      echo pinned >> @/events
    fi
  fi
  [[ $* != *Missing* ]]
}
realpath() { echo "\${!#}"; }
tac() { cat "$1"; }
wslinfo() { ${answer}; }
`
  write('/start', mocks.replaceAll('@', dir) + body)
  const shared = ['--share', 'rw', 'C:\\Users\\Me\\AutoByteus-Shared', file('/home/vncuser/AutoByteus-Shared')]
  function run(args = ['--start', ...shared], input = marker + '\r\n') {
    const result = spawnSync('/bin/bash', [file('/start'), ...args], { encoding: 'utf8', input, env: {
      BASHPID: '321', // bash 3 on macOS lacks BASHPID; Linux bash supplies its own.
      AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:29700',
      AUTOBYTEUS_SERVER_PORT: '29700', DISPLAY: ':0', WAYLAND_DISPLAY: 'bad', PULSE_SERVER: 'bad',
    } })
    assert.equal((result.stderr + result.stdout).includes(marker), false)
    return result
  }
  return { file, read, write, shared, run, marker }
}

function stopFixture(t, nodePid, desktopPid) {
  const { file, write, read, run } = setup(t)
  write('/events', '')
  write('/run/autobyteus-root/starter.pid', nodePid + '\n')
  write('/var/run/supervisord.pid', desktopPid + '\n')
  const proc = '/proc/' + nodePid
  mkdirSync(file(proc))
  symlinkSync(file('/usr/bin/node'), file(proc + '/exe'))
  write(proc + '/uid', '1000\n')
  write(proc + '/cmdline', [file('/usr/bin/node'), file('/opt/autobyteus/starter/starter.mjs'),
    '--launch-credential-from-env', ''].join('\0'))
  mkdirSync(file('/proc/' + desktopPid))
  write('/proc/' + desktopPid + '/cmdline', file('/usr/local/bin/supervisord') + '\0-c\0')
  function stop() {
    const result = run(['--stop'], '')
    assert.equal(result.status, 0, result.stderr)
    return read('/events').split('\n').filter(Boolean)
  }
  return { stop, file, write, proc }
}

for (const [nodePid, desktopPid] of [['6', '9'], ['192', '23']]) {
  test('stop signals the verified starter ' + nodePid + ' before the desktop ' + desktopPid, t => {
    const { stop } = stopFixture(t, nodePid, desktopPid)
    assert.deepEqual(stop(), [
      'signal -TERM ' + nodePid, 'signal -0 ' + nodePid,
      'signal -TERM ' + desktopPid, 'signal -0 ' + desktopPid,
    ])
  })
}

test('stop rejects zero or zero-padded PIDs even with matching identities', t => {
  assert.deepEqual(stopFixture(t, '0', '09').stop(), [])
  assert.deepEqual(stopFixture(t, '06', '0').stop(), [])
})

test('stop skips a reused single-digit PID but still stops the verified desktop', t => {
  for (const mismatch of ['uid', 'cmdline', 'exe']) {
    const { stop, file, write, proc } = stopFixture(t, '6', '9')
    if (mismatch === 'exe') {
      rmSync(file(proc + '/exe'))
      symlinkSync(file('/usr/bin/other'), file(proc + '/exe'))
    } else write(proc + '/' + mismatch, mismatch === 'uid' ? '0\n' : 'another program\0')
    assert.deepEqual(stop(), ['signal -TERM 9', 'signal -0 9'], mismatch)
  }
})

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
  const result = run(['--start', ...shared, '--share', 'ro', 'D:\\Parent\\Missing', file('/mnt/d/Parent/Missing'),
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

test('a same-session rename at mount cannot redirect the implicit share', t => {
  const { file, read, write, run, shared } = setup(t)
  mkdirSync(file('/other'))
  mkdirSync(shared[3])
  write('/swap', '')
  write('/proc/self/mounts', 'x ' + shared[3] + ' 9p rw\n')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), { share: shared[2], error: 'Mount failed' })
  assert.ok(existsSync(file('/original')), 'swap was exercised')
  assert.match(read('/events'), /detach -- .*AutoByteus-Shared/)
  assert.match(read('/events'), /^pinned$/m)
})

test('links and non-root implicit targets are not mounted or repaired through the user path', t => {
  const { file, read, write, run, shared } = setup(t)
  mkdirSync(file('/other'))
  symlinkSync(file('/other'), shared[3])
  for (const kind of ['link', 'non-root']) {
    if (kind === 'non-root') {
      rmSync(shared[3])
      mkdirSync(shared[3])
      write('/not-root', '')
    }
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    assert.equal(JSON.parse(result.stdout).share, shared[2])
    assert.doesNotMatch(read('/events'), /drvfs|AutoByteus-Shared/)
    assert.equal(existsSync(shared[3]), true)
  }
})

test('only --start holds a launch, independent of the order of shares', t => {
  const { file, read, run, shared } = setup(t)
  assert.equal(run(shared, '').status, 2)
  assert.equal(run([], '').status, 2)
  assert.equal(existsSync(file('/desktop-env')), false)
  const result = run(['--start', '--share', 'ro', 'D:\\Tax', file('/mnt/d/Tax'), ...shared])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, '')
  assert.match(read('/events'), /Tax -o ro,uid=1000,gid=1000/)
  assert.match(read('/events'), /--no-canonicalize -t drvfs .*AutoByteus-Shared .* -o rw,uid=1000,gid=1000/)
  assert.ok(existsSync(file('/starter-env')))
})

test('a failed implicit mount leaves no empty mount point on first start or restart', t => {
  const { run, shared } = setup(t)
  for (const existing of [false, true]) {
    if (existing) mkdirSync(shared[3])
    const result = run(['--start', '--share', 'rw', 'C:\\Missing', shared[3]])
    assert.equal(result.status, 0, result.stderr)
    assert.equal(JSON.parse(result.stdout).share, 'C:\\Missing')
    assert.equal(existsSync(shared[3]), false)
  }
})
