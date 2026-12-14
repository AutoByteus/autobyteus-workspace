import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { verifyListeners } from '../check-listeners.mjs'

const script = fileURLToPath(new URL('../layer/desktop-programs.mjs', import.meta.url))
const run = (mode, input) => spawnSync(process.execPath, [script, mode], { input, encoding: 'utf8' })
const names = ['dbus', 'tigervnc', 'xfce', 'fcitx', 'disable_screensaver', 'copyq']
// The base image writes fcitx as a quoted shell line; supervisor splits it into arguments.
const commands = {
  tigervnc: '/usr/local/bin/start-vnc.sh',
  fcitx: `/bin/bash -lc 'if [ "$IMAGE_VARIANT" = "zh" ]; then exec fcitx5 -D -r; else exec sleep infinity; fi'`,
}
const program = name => '[program:' + name + ']\nuser=vncuser\ncommand=' +
  (commands[name] ?? '/usr/local/bin/start-' + name + '.sh') + '\nautostart=true\n\n'
const wait = '/usr/local/bin/wait-for-x-wsl.sh '
const clients = ['xfce', 'fcitx', 'disable_screensaver', 'copyq']
const waiting = (input, name) => input.replace(program(name), () => program(name).replace('command=', 'command=' + wait))
const desktop = names.map(program).join('')
const expected = clients.reduce(waiting, desktop.replace('start-vnc.sh', 'start-vnc-wsl.sh'))

test('WSL build selects the six named programs, rewrites TigerVNC and makes only the four X programs wait', () => {
  const base = '; pinned base\n' + program('chrome') + desktop + program('socat') +
    program('websockify') + program('xfce-extra') + '[include]\nfiles=unused\n'
  const generated = run('generate', base)
  assert.equal(generated.status, 0, generated.stderr)
  assert.equal(generated.stdout, expected)
  const checked = run('check', generated.stdout)
  assert.equal(checked.status, 0, checked.stderr)
  assert.equal(checked.stdout, '', 'archive size is the sole stdout value')
})

for (const [label, change] of [
  ['missing', input => input.replace(program('dbus'), '')],
  ['duplicate', input => input + program('dbus')],
  ['wrong VNC command', input => input.replace('start-vnc', 'other-vnc')],
]) {
  test('build and archive reject ' + label, () => {
    assert.equal(run('generate', change(desktop)).status, 1)
    assert.equal(run('check', change(expected)).status, 1)
  })
}
test('archive rejects extra sections including a prefix match or the original VNC command', () => {
  for (const extra of ['chrome', 'websockify', 'socat', 'xfce-more']) {
    assert.equal(run('check', expected + program(extra)).status, 1)
  }
  assert.equal(run('check', expected.replace('start-vnc-wsl.sh', 'start-vnc.sh')).status, 1)
})
test('archive rejects an X program that does not wait for the X server', () => {
  for (const name of clients) {
    const unwrapped = expected.replace(waiting(program(name), name), () => program(name))
    assert.notEqual(unwrapped, expected, name)
    assert.equal(run('check', unwrapped).status, 1, name)
  }
})
test('archive rejects a wait on dbus or on the X server itself', () => {
  const wrappedVnc = expected.replace('command=/usr/local/bin/start-vnc-wsl.sh', 'command=' + wait + '/usr/local/bin/start-vnc-wsl.sh')
  for (const wrong of [waiting(expected, 'dbus'), wrappedVnc]) {
    assert.notEqual(wrong, expected)
    assert.equal(run('check', wrong).status, 1)
  }
})

const processes = {
  41: { parent: 6, argv: ['/usr/bin/node', '/opt/autobyteus/server-package/dist/app.js'] },
  45: { parent: 41 },
  48: { parent: 45 },
  50: { parent: 1 },
  60: { parent: 6, argv: ['/usr/bin/node', '/other.js'] },
}
const owner = (pid = 41, name = 'node') => '("' + name + '",pid=' + pid + ',fd=39)'
const line = (port, who = owner(), ip = '127.0.0.1') =>
  'LISTEN 0  511   ' + ip + ':' + port + '  0.0.0.0:*   users:(' + who + ')\n'
const check = snapshot => verifyListeners(snapshot, 29700, 6, pid => processes[pid])
const main = line(29700)

test('archive names the server port, auxiliary loopback port and runtime callback by owner', () => {
  assert.deepEqual(check(main + line(35743) + line(42817, owner(48, 'cli'))), [
    '127.0.0.1:29700 node pid=41 (server)',
    '127.0.0.1:35743 node pid=41 (server)',
    '127.0.0.1:42817 cli pid=48 (server descendant)',
  ])
})
test('archive needs the actual server on its own port', () => {
  for (const wrong of ['', line(35743), line(29700, owner(50)), line(29700, owner(60)), main + main]) {
    assert.throws(() => check(wrong))
  }
})
test('even a server listener must stay on loopback and off desktop ports', () => {
  for (const port of [9222, 9223, 5900, 6080]) {
    assert.throws(() => check(main + line(port)), /Forbidden/)
  }
  for (const ip of ['0.0.0.0', '127.0.0.2', '[::1]', '*', '10.255.255.254']) {
    assert.throws(() => check(main + line(6000, owner(), ip)), /loopback/)
  }
})
test('unidentified, desktop and unrelated node owners fail, including a shared socket', () => {
  for (const who of ['', owner(50, 'chromium'), owner(50), owner() + ',' + owner(50)]) {
    assert.throws(() => check(main + line(6000, who)), /Unknown|Non-server/)
  }
})
