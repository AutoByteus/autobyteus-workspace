// The real installer against a test-owned tree (LAYER_ROOT). A non-root test cannot give files to root and
// macOS has no `mv -T`, so those two are stood in for; BASH_ENV leaves the installer's own bytes untouched.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync,
  symlinkSync, unlinkSync, utimesSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const layer = fileURLToPath(new URL('../layer/', import.meta.url))
const copies = {
  '/etc/wsl.conf': 'wsl.conf',
  '/etc/supervisor/wsl/supervisord.conf': 'supervisord-wsl.conf',
  '/usr/local/bin/autobyteus-wsl-start': 'autobyteus-wsl-start',
  '/usr/local/bin/wait-for-x-wsl.sh': 'wait-for-x-wsl.sh',
}
const installed = {
  '/usr/local/bin/wait-for-x-wsl.sh': 0o755,
  '/usr/local/bin/start-vnc-wsl.sh': 0o755,
  '/etc/supervisor/wsl/desktop-wsl.conf': 0o644,
  '/etc/supervisor/wsl/supervisord.conf': 0o644,
  '/usr/local/bin/autobyteus-wsl-start': 0o755,
  '/etc/wsl.conf': 0o644,
}
const mark = '/etc/autobyteus/wsl-layer-id'
const program = name => '[program:' + name + ']\ncommand=/usr/local/bin/start-' + (name === 'tigervnc' ? 'vnc' : name) + '.sh\n\n'
const baseConf = ['dbus', 'tigervnc', 'xfce', 'fcitx', 'disable_screensaver', 'copyq', 'chrome'].map(program).join('')

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'layer-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = dir + '/root'
  const file = path => root + path
  for (const path of ['/etc/supervisor/conf.d', '/usr/local/bin', '/usr/bin', '/opt']) mkdirSync(file(path), { recursive: true })
  writeFileSync(file('/etc/supervisor/conf.d/base.conf'), baseConf)
  writeFileSync(file('/usr/local/bin/start-vnc.sh'), '#!/bin/bash\nexec Xtigervnc :99 -rfbport 5900 -localhost\n')
  symlinkSync(process.execPath, file('/usr/bin/node'))
  const bundle = dir + '/bundle'
  cpSync(layer, bundle, { recursive: true })
  writeFileSync(dir + '/stand-ins', `
install() {
  local args=()
  while (($#)); do case $1 in -o|-g) shift 2 ;; *) args+=("$1"); shift ;; esac; done
  echo "install \${args[*]}" >> ${dir}/events
  command install "\${args[@]}"
}
mv() {
  [[ $1 == -fT ]] && shift
  echo "mv $*" >> ${dir}/events
  if [[ -e ${dir}/interrupt && $* == *desktop-wsl.conf* ]]; then return 1; fi
  command mv -f "$@"
}
`)
  const run = (args = [bundle]) => spawnSync('/bin/bash', [bundle + '/install-wsl-layer.sh', ...args],
    { encoding: 'utf8', env: { PATH: '/usr/bin:/bin', LAYER_ROOT: root, BASH_ENV: dir + '/stand-ins' } })
  const read = path => readFileSync(file(path), 'utf8')
  const events = () => existsSync(dir + '/events') ? readFileSync(dir + '/events', 'utf8').split('\n').filter(Boolean) : []
  function id() {
    const result = run(['--id', bundle])
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /^[0-9a-f]{64}\n$/)
    return result.stdout.trim()
  }
  function ok() {
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }
  /** Every installed file and the mark with its bytes and time, set to a date no new write would give. */
  function snapshot() {
    const old = new Date('2020-01-01T00:00:00Z')
    return [...Object.keys(installed), mark].map(path => {
      utimesSync(file(path), old, old)
      return [path, read(path), statSync(file(path)).mtimeMs]
    })
  }
  const unchanged = before => before.map(([path]) => [path, read(path), statSync(file(path)).mtimeMs])
  const leftovers = () => [...Object.keys(installed), mark].map(path => path + '.new').concat('/etc/autobyteus/.layer-staging')
    .filter(path => existsSync(file(path)))
  return { dir, bundle, file, read, run, ok, id, events, snapshot, unchanged, leftovers }
}

test('a first run installs every file with its mode and writes the id', t => {
  const { bundle, file, read, ok, id, events, leftovers } = setup(t)
  assert.equal(ok(), 'LAYER installed ' + id() + ' restart\n')
  for (const [path, mode] of Object.entries(installed)) assert.equal(statSync(file(path)).mode & 0o777, mode, path)
  for (const [path, source] of Object.entries(copies)) assert.equal(read(path), readFileSync(join(bundle, source), 'utf8'), path)
  assert.match(read('/etc/supervisor/wsl/desktop-wsl.conf'), /command=\/usr\/local\/bin\/wait-for-x-wsl\.sh \/usr\/local\/bin\/start-xfce\.sh/)
  assert.doesNotMatch(read('/etc/supervisor/wsl/desktop-wsl.conf'), /program:chrome/)
  assert.match(read('/usr/local/bin/start-vnc-wsl.sh'), /-rfbport -1 -rfbunixpath \/run\/autobyteus\/vnc\.sock -rfbunixmode 0600/)
  assert.equal(read(mark), id() + '\n')
  assert.deepEqual(leftovers(), [])
})

test('every new file is written before any is replaced; what others name goes first, wsl.conf and then the mark last', t => {
  const { ok, events, file } = setup(t)
  ok()
  const moves = events().filter(line => line.startsWith('mv '))
  assert.deepEqual(moves.map(line => line.split(' ').at(-1)), [...Object.keys(installed), mark].map(file))
  const lastWrite = events().findLastIndex(line => line.startsWith('install ') && line.endsWith('.new') && !line.includes('wsl-layer-id'))
  assert.ok(lastWrite < events().findIndex(line => line.startsWith('mv ')))
})

test('a second run with the same files reports unchanged and writes nothing', t => {
  const { ok, id, snapshot, unchanged, events } = setup(t)
  ok()
  const before = snapshot()
  const writes = events()
  assert.equal(ok(), 'LAYER unchanged ' + id() + '\n')
  assert.deepEqual(unchanged(before), before)
  assert.deepEqual(events(), writes)
})

test('the id covers every file in the layer folder', t => {
  const { bundle, id } = setup(t)
  const seen = new Set([id()])
  for (const name of readdirSync(layer)) {
    appendFileSync(join(bundle, name), '\n# changed\n')
    const next = id()
    assert.ok(!seen.has(next), name + ' must change the id')
    seen.add(next)
  }
})

test('a changed file installs again, and only a changed wsl.conf asks for a restart of the Linux', t => {
  const { bundle, read, ok, id } = setup(t)
  ok()
  appendFileSync(join(bundle, 'wait-for-x-wsl.sh'), '# newer\n')
  assert.equal(ok(), 'LAYER installed ' + id() + '\n')
  assert.match(read('/usr/local/bin/wait-for-x-wsl.sh'), /# newer\n$/)
  appendFileSync(join(bundle, 'wsl.conf'), '# newer\n')
  assert.equal(ok(), 'LAYER installed ' + id() + ' restart\n')
})

for (const [label, breakIt] of [
  ['a shell script with a syntax error', ({ bundle }) => appendFileSync(join(bundle, 'autobyteus-wsl-start'), 'if\n')],
  ['a base.conf the desktop check rejects', ({ file }) => writeFileSync(file('/etc/supervisor/conf.d/base.conf'), program('dbus'))],
  ['a base without start-vnc.sh', ({ file }) => unlinkSync(file('/usr/local/bin/start-vnc.sh'))],
  ['a VNC script without the port to replace', ({ file }) => writeFileSync(file('/usr/local/bin/start-vnc.sh'), '#!/bin/bash\n')],
  ['a missing layer file', ({ bundle }) => unlinkSync(join(bundle, 'wsl.conf'))],
]) {
  test(label + ' changes nothing', t => {
    const box = setup(t)
    box.ok()
    const before = box.snapshot()
    appendFileSync(join(box.bundle, 'wait-for-x-wsl.sh'), '# newer\n')
    breakIt(box)
    const result = box.run()
    assert.notEqual(result.status, 0)
    assert.equal(result.stdout.includes('LAYER'), false)
    assert.deepEqual(box.unchanged(before), before)
  })
}

test('an interrupted replace leaves no mark, and the next run completes and clears what was left', t => {
  const { dir, bundle, read, run, ok, id, leftovers } = setup(t)
  ok()
  const earlier = id()
  appendFileSync(join(bundle, 'autobyteus-wsl-start'), '# newer\n')
  writeFileSync(dir + '/interrupt', '')
  assert.notEqual(run().status, 0)
  assert.equal(read(mark), earlier + '\n')
  assert.notDeepEqual(leftovers(), [])
  unlinkSync(dir + '/interrupt')
  assert.equal(ok(), 'LAYER installed ' + id() + '\n')
  assert.equal(read(mark), id() + '\n')
  assert.match(read('/usr/local/bin/autobyteus-wsl-start'), /# newer\n$/)
  assert.deepEqual(leftovers(), [])
})
