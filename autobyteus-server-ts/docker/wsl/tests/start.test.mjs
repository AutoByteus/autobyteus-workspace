// The root program is never run as root. Redirect its fixed paths into a test-owned
// tree and replace every mount, ownership, signal and process-launch operation.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const source = readFileSync(new URL('../layer/autobyteus-wsl-start', import.meta.url), 'utf8')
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
    .replaceAll(file('/usr/bin/node') + ' -e', process.execPath + ' -e')
    .replaceAll(/\b(pgrep|pkill)\b/g, 'fixture_$1')
  assert.ok(body.includes(desktop) && body.includes(user))
  const mocks = `#!/bin/bash
# Record both TERM and liveness probes. A fake process exits on the first probe.
kill() { echo "signal $*" >> @/events; [[ $1 != -0 ]]; }
fixture_pgrep() {
  [[ -e @/daemons ]] || return 1
  echo "probe $*" >> @/events
  cat @/daemons
}
fixture_pkill() {
  echo "sweep $*" >> @/events
  if [[ $1 == -KILL || ! -e @/stubborn ]]; then rm -f @/daemons; fi
}
sleep() { echo "wait $*" >> @/events; }
date() { echo 20261213T172000Z; }
# macOS has no mv -T. Emulate the no-replace case, including a directory collision.
mv() {
  if [[ $1 == -nT ]]; then
    [[ -e $4 || -L $4 ]] || command mv -- "$3" "$4"
  else command mv "$@"; fi
}
chown() { echo "owner $*" >> @/events; }
chmod() { echo "mode $*" >> @/events; }
install() { mkdir -p "\${!#}"; }
mountpoint() { [[ \${!#} == *'Old Folder' || \${!#} == */Busy || ( -e @/swap && \${!#} == "$shared" ) ]]; }
umount() { echo "detach $*" >> @/events; [[ $* != *Busy* || $1 == -l ]]; }
stat() {
  if [[ $1 == -c && $2 == %u:%a ]]; then
    if [[ -e @/not-root ]]; then echo 1000:755; else echo 0:755; fi
  elif [[ $1 == -c && $2 == %u && $3 == @/proc/* ]]; then
    cat "$3/uid"
  else command stat "$@"; fi
}
rmdir() {
  if [[ \${!#} == "$shared" ]]; then
    echo "rmdir $*" >> @/events
    rm -f @/not-root
  fi
  command rmdir "$@"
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
  write('/start', mocks.replaceAll('@/', dir + '/') + body)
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
  return { stop, file, write, proc, run, read }
}

test('stop sweeps detached user sessions only after starter and desktop exit', t => {
  const { stop, write } = stopFixture(t, '6', '9')
  write('/daemons', '42 ssh-agent\n43 gpg-agent\n44 xiccd\n')
  assert.deepEqual(stop(), [
    'signal -TERM 6', 'signal -0 6', 'signal -TERM 9', 'signal -0 9',
    'probe -l -U 1000', 'sweep -TERM -U 1000',
  ])
})

test('only residual uid 1000 tasks get KILL after the five-second grace', t => {
  const { stop, write } = stopFixture(t, '6', '9')
  write('/daemons', '44 xiccd\n')
  write('/stubborn', '')
  const events = stop()
  assert.equal(events.filter(line => line === 'wait .1').length, 50)
  assert.equal(events.at(-1), 'sweep -KILL -U 1000')
})

test('start clears and logs orphan names before mapping folders, never on a short share call', t => {
  const { run, read, file, write } = setup(t)
  write('/daemons', '43 gpg-agent\n')
  assert.equal(run(['--share', 'rw', 'D:\\Tax', file('/mnt/d/Tax')], '').status, 0)
  assert.doesNotMatch(read('/events'), /sweep/)
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /43 gpg-agent/)
  assert.match(read('/events'), /sweep -TERM -U 1000[\s\S]*mount --no-canonicalize/)
})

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

test('start removes a leftover X99 socket and lock before the desktop starts', t => {
  const { file, read, write, run } = setup(t)
  mkdirSync(file('/tmp/.X11-unix'), { recursive: true })
  const [socket, lock, other] = ['/tmp/.X11-unix/X99', '/tmp/.X99-lock', '/tmp/.X11-unix/X0'].map(file)
  for (const path of [socket, lock, other]) writeFileSync(path, '')
  write('/usr/local/bin/supervisord', '#!/bin/bash\nfor path in ' + [socket, lock, other].join(' ') +
    '; do [[ -e $path ]] && echo "$path"; done > ' + file('/at-desktop-start') + '\n')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.equal(read('/at-desktop-start'), other + '\n', 'only the other display is left for supervisor')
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
    assert.ok(server.includes('AUTOBYTEUS_SHARED_ROOT_FROM_HOST=1'))
    assert.doesNotMatch(read('/desktop-env'), /AUTOBYTEUS_SHARED_ROOT_FROM_HOST/)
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

const moved = 'AutoByteus-Shared.moved-20261213T172000Z'

for (const kind of ['link', 'file', 'non-empty directory']) {
  test('preserves a planted ' + kind + ' and mounts a new pinned directory', t => {
    const { file, read, write, run, shared } = setup(t)
    const saved = file('/home/vncuser/' + moved)
    write('/target', 'untouched')
    if (kind === 'link') symlinkSync(file('/target'), shared[3])
    else if (kind === 'file') writeFileSync(shared[3], 'kept')
    else {
      mkdirSync(shared[3])
      writeFileSync(join(shared[3], '.hidden'), 'kept')
    }
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(JSON.parse(result.stdout), { share: shared[2], movedAside: moved })
    if (kind === 'link') assert.equal(readlinkSync(saved), file('/target'))
    else assert.equal(readFileSync(kind === 'file' ? saved : join(saved, '.hidden'), 'utf8'), 'kept')
    assert.equal(read('/target'), 'untouched')
    assert.match(read('/events'), /mount --no-canonicalize -t drvfs/)
    assert.equal(run().stdout, '', 'the new root is reused')
  })
}

test('replaces an empty user directory and keeps the new root-owned one', t => {
  const { read, write, run, shared } = setup(t)
  mkdirSync(shared[3])
  write('/not-root', '')
  for (let i = 0; i < 2; i++) {
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, '')
  }
  assert.equal(read('/events').match(/^rmdir /gm)?.length, 1)
  assert.equal(read('/events').match(/^mount --no-canonicalize/gm)?.length, 2)
})

test('a move-aside collision overwrites neither entry and does not mount', t => {
  const { file, read, write, run, shared } = setup(t)
  writeFileSync(shared[3], 'new')
  write('/home/vncuser/' + moved, 'old')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), { share: shared[2], error: 'Mount failed' })
  assert.equal(readFileSync(shared[3], 'utf8'), 'new')
  assert.equal(readFileSync(file('/home/vncuser/' + moved), 'utf8'), 'old')
  assert.doesNotMatch(read('/events'), /drvfs/)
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
