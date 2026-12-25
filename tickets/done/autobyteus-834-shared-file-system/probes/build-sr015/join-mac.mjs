// autobyteus-834 IR-007, macOS test VM only: it mounts. The built extension part twice (the storing "office" and the
// connecting "laptop", joined over local sockets), the built file server program with its real `door`, real NFS mounts and
// macOS's real diskutil. macOS's protection is off in this VM, so what it refuses after "Don't Allow" is stood in:
//   `refused`  the program's `look` answers "not allowed" and `umount` refuses;
//   `keeps`    after the disk service took the folder, it gets the immutable flag (so `rmdir` really fails with EPERM) and
//              `mount_nfs` is refused, until "let through";
//   `blocked`  the disk service fails too.
//
// usage: node join-mac.mjs <work folder>
// The work folder holds: index.mjs (shared-file-system/server/) and rel/ (the program's archive and SHA256SUMS).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const base = path.resolve(process.argv[2])
process.env.AUTOBYTEUS_FILE_SERVER_PROGRAM_URL = path.join(base, 'rel')
const { createSharedFileSystem, thisComputer } = await import(path.join(base, 'index.mjs'))

const nodes = new Map()
const streams = new Set()
function join(from, to, local, far) {
  const sockets = [net.createConnection(local.socketPath), net.createConnection(far.socketPath)]
  if (far.firstLine) sockets[1].write(`${far.firstLine}\n`)
  sockets[0].pipe(sockets[1])
  sockets[1].pipe(sockets[0])
  let done
  const ended = new Promise((resolve) => { done = resolve })
  const stream = { end() { if (!streams.delete(stream)) return; for (const socket of sockets) socket.destroy(); done('ended') } }
  for (const socket of sockets) socket.on('error', () => stream.end()).on('close', () => stream.end())
  streams.add(stream)
  return { ended, end: () => stream.end() }
}
const network = (nodeId) => ({
  list: async () => [...nodes.values()].filter((node) => node.id !== nodeId).map(({ id, name }) => ({ nodeId: id, name })),
  async ask(to, input) {
    const node = nodes.get(to)
    return node.on ? { ok: true, output: await node.part.fromOwnNode.ask(node.ctx, { nodeId, name: nodes.get(nodeId).name }, input) }
      : { ok: false, reason: 'off' }
  },
  async open(to, input, local) {
    const node = nodes.get(to)
    if (!node.on) return { ok: false, reason: 'off' }
    const answer = await node.part.fromOwnNode.open(node.ctx, { nodeId, name: nodes.get(nodeId).name }, input)
    if ('refused' in answer) return { ok: false, reason: 'refused', output: answer.refused }
    const connection = join(nodeId, to, local, answer.to)
    answer.joined?.(connection)
    return { ok: true, output: answer.output, connection }
  },
})

const logs = []
const started = Date.now()
const clock = () => `${((Date.now() - started) / 1000).toFixed(1)} s`
async function computer(id, name) {
  const at = path.join(base, id)
  const root = path.join(at, 'files')
  await fs.mkdir(path.join(root, '.skills'), { recursive: true })
  await fs.chmod(root, 0o555)
  await fs.mkdir(path.join(at, 'data'), { recursive: true })
  const host = { ...thisComputer(), root }
  const node = { id, name, host, on: false, part: createSharedFileSystem({ host }) }
  node.ctx = { dir: path.join(at, 'data'), shortDir: `/tmp/sr015-${id}`, platform: 'darwin-arm64',
    log: (line) => { logs.push(`${name}: ${line}`); console.log(`  [${name} ${clock()}] ${line}`) },
    ownNodes: network(id), sharesChanged: async () => {} }
  node.act = (action, json = {}) => node.part.actions[action](node.ctx, { json })
  nodes.set(id, node)
  await node.part.install({ ...node.ctx, progress() {} })
  node.on = true
  await node.part.start(node.ctx)
  return node
}
async function until(what, condition) {
  const start = Date.now()
  while (!(await condition())) {
    if (Date.now() - start > 40_000) throw new Error(`timed out: ${what}`)
    await delay(100)
  }
  return Date.now() - start
}
const check = (what, ok) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) process.exitCode = 1
}
const mountLine = (folder) => execFileSync('/sbin/mount').toString().split('\n').find((line) => line.includes(` on ${folder} (`))
/** The folder's mount gone, and the action returned: the two can differ, as the door ends after the unmount. */
const timed = async (what, folder, job) => {
  const start = Date.now()
  let returned = 0
  let failed = null
  const done = job().then(() => { returned = Date.now() - start }, (error) => { failed = error; returned = Date.now() - start })
  let gone = 0
  while (!gone && !failed && Date.now() - start < 15_000) {
    if (!mountLine(folder)) gone = Date.now() - start
    else await delay(50)
  }
  await done
  console.log(`  ${what}: mount gone after ${gone || '(still there)'} ms, returned after ${returned} ms${failed ? `: ${failed.message}` : ''}`)
  return failed
}

const office = await computer('a', 'office')
const laptop = await computer('b', 'laptop')

const shared = path.join(base, 'shared')
await office.act('share', { name: 'projects', folder: shared })
await until('sharing', async () => (await office.act('state')).share?.state === 'ok')
const folder = path.join(laptop.host.root, 'projects')
const row = async () => (await laptop.act('state')).others.find((other) => other.nodeId === office.id)
const rowIs = (state) => until(state, async () => (await row())?.state === state)
const connect = async () => {
  await until('offered', async () => (await row())?.state === 'available')
  await laptop.act('connect', { nodeId: office.id, name: 'projects' })
}
const disconnect = () => laptop.act('disconnect', { nodeId: office.id, name: 'projects' })
/** Long enough that macOS asks the file client again before it lets go: it remembers a folder for 3 s. */
const forget = () => delay(4_000)
const entry = () => fs.lstat(folder).then(() => 'there', () => 'gone')
const records = async () => JSON.parse(await fs.readFile(path.join(laptop.ctx.dir, 'connections.json'), 'utf8').catch(() => '[]')).length
const doorList = () => execFileSync('/bin/ps', ['-axo', 'pid=,command=']).toString().split('\n')
  .filter((line) => line.includes('autobyteus-file-server') && line.includes(' door --socket /tmp/sr015-b/'))
  .map((line) => `${line.trim().split(' ')[0]}:${line.split('/').pop()}`)
const doors = () => doorList().length
const note = (what) => console.log(`  (${clock()}, ${what}: doors ${doorList().join(' ') || 'none'})`)

const flag = (name) => path.join(base, name)
const set = (...names) => Promise.all(names.map((name) => fs.writeFile(flag(name), '')))
const unset = (...names) => Promise.all(names.map((name) => fs.rm(flag(name), { force: true })))
const letThrough = async () => {
  execFileSync('/usr/bin/chflags', ['nouchg', folder])
  await unset('keeps', 'refusing')
}
const standIn = async (name, body) => {
  await fs.writeFile(flag(name), `#!/bin/sh\n${body}\n`, { mode: 0o755 })
  return flag(name)
}

const program = path.join(laptop.ctx.dir, 'program', '0.3.0', 'autobyteus-file-server')
await fs.rename(program, `${program}.real`)
await fs.writeFile(program, `#!/bin/sh
if [ "$1" = look ] && [ -f ${flag('refused')} ]; then echo '{"allowed": false}'; exit 0; fi
exec ${program}.real "$@"
`, { mode: 0o755 })
laptop.host.umount = await standIn('umount-stand-in', `if [ -f ${flag('refused')} ]; then echo "umount: unmount($2): Operation not permitted" >&2; exit 1; fi
exec /sbin/umount "$@"`)
laptop.host.diskutil = await standIn('diskutil-stand-in', `if [ -f ${flag('blocked')} ]; then echo "Unmount failed" >&2; exit 1; fi
now() { /usr/bin/perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
from=$(now)
said=$(/usr/sbin/diskutil "$@" 2>&1); status=$?
echo "pid $$ from $from to $(now) status $status: $said" >> ${flag('diskutil.log')}
[ $status = 0 ] || exit 1
if [ -f ${flag('keeps')} ]; then /usr/bin/chflags uchg "$3"; touch ${flag('refusing')}; fi`)
laptop.host.mountNfs = await standIn('mount-stand-in', `if [ -f ${flag('refusing')} ]; then echo "mount_nfs: can't mount $3 onto $4: Operation not permitted" >&2; exit 1; fi
exec /sbin/mount_nfs "$@"`)

console.log('== 1. allowed: connect, write, Disconnect')
await connect()
await rowIs('connected')
await fs.writeFile(path.join(folder, 'note.txt'), 'written through the mount\n')
check('the file is on the storing side', await fs.readFile(path.join(shared, 'note.txt'), 'utf8') === 'written through the mount\n')
await forget()
await timed('disconnect', folder, disconnect)
check(`folder ${await entry()}, records ${await records()}, doors ${doors()}`, await entry() === 'gone' && await records() === 0 && doors() === 0)

console.log('== 2. refused, and macOS keeps the folder: Disconnect')
await set('refused')
await connect()
await rowIs('notAllowedHere')
await set('keeps')
await forget()
await timed('disconnect', folder, disconnect)
await until('offered', async () => (await row())?.state === 'available')
check(`row available and not used: ${JSON.stringify([(await row()).state, (await row()).used])}`, (await row()).used === false)
check(`folder ${await entry()} (kept), records ${await records()}, doors ${doors()}`, await entry() === 'there' && await records() === 0 && doors() === 0)
check('logged once: The empty folder stays: rmdir EPERM', logs.filter((line) => line.endsWith('The empty folder stays: rmdir EPERM')).length === 1)

console.log('== 3. Connect while macOS refuses the mount')
await connect()
check(`right after Connect: ${(await row()).state}, used ${(await row()).used}, failure ${JSON.stringify((await row()).failure)}`,
  (await row()).state === 'notAllowedHere' && (await row()).used && !(await row()).failure)
const seen = new Set()
let mostDoors = 0
for (const end = Date.now() + 17_000; Date.now() < end; await delay(100)) {
  seen.add((await row()).state)
  mostDoors = Math.max(mostDoors, doors())
}
check(`states over 17 s: ${[...seen].join(', ')}; most door programs at once: ${mostDoors}`, seen.size === 1 && seen.has('notAllowedHere') && mostDoors <= 1)
check(`"mounting failed" lines in the log: ${logs.filter((line) => line.includes('mounting failed')).length}`,
  logs.filter((line) => line.includes('mounting failed')).length === 1)
await timed('disconnect', folder, disconnect)
check(`records ${await records()}, doors ${doors()}`, await records() === 0 && doors() === 0)

console.log('== 4. Connect again, then macOS lets it through: it goes on by itself')
await connect()
await rowIs('notAllowedHere')
await unset('refused')
await letThrough()
console.log(`  connected ${await rowIs('connected')} ms after it was let through`)
check('the file is read through the mount', await fs.readFile(path.join(folder, 'note.txt'), 'utf8') === 'written through the mount\n')
check(`doors ${doors()}, streams ${streams.size}`, doors() === 1 && streams.size === 1)
await forget()
await timed('disconnect', folder, disconnect)

console.log('== 5. refused: Turn off and on')
await set('refused')
await connect()
await rowIs('notAllowedHere')
await set('keeps')
await forget()
laptop.on = false
for (const stream of [...streams]) stream.end()
await timed('turn off', folder, () => laptop.part.stop(laptop.ctx))
check(`folder ${await entry()} (kept), records ${await records()}`, await entry() === 'there' && await records() === 1)
note('Turn off returned and the folder is gone')
await until('its door stopped', () => doors() === 0)
note('a moment later')
laptop.part = createSharedFileSystem({ host: laptop.host })
laptop.on = true
await laptop.part.start(laptop.ctx)
await rowIs('notAllowedHere')
await delay(6_000)
check(`after Turn on, while the mount is refused: ${(await row()).state}`, (await row()).state === 'notAllowedHere' && !mountLine(folder))
await unset('refused')
await letThrough()
console.log(`  connected ${await rowIs('connected')} ms after it was let through`)

check(`after Turn off and on: doors ${doors()}`, doors() === 1)
console.log('== 6. both ways to unmount fail: Disconnect says so, and works at the next press')
await forget()
await disconnect()
await set('refused')
await connect()
await rowIs('notAllowedHere')
note('connected and refused')
await set('blocked')
await forget()
const failed = await timed('disconnect', folder, disconnect)
check(`it failed: ${failed?.message}`, failed?.message === 'unmounting failed')
await rowIs('notAllowedHere')
await delay(1_000)
check(`still mounted, records ${await records()}, streams ${streams.size}, doors ${doors()}`,
  Boolean(mountLine(folder)) && await records() === 1 && streams.size === 1 && doors() === 1)
note('after the failed press')
await unset('blocked')
await forget()
await timed('disconnect', folder, disconnect)
check(`records ${await records()}, streams ${streams.size}, doors ${doors()}`, await records() === 0 && streams.size === 0 && doors() === 0)

console.log('== 7. refused: the storing computer stops sharing, then Dismiss')
await connect()
await rowIs('notAllowedHere')
await set('keeps')
await forget()
await office.act('stopSharing')
console.log(`  "No longer shared" ${await rowIs('ended')} ms after Stop sharing; mounted: ${Boolean(mountLine(folder))}`)
await laptop.act('dismiss', { nodeId: office.id, name: 'projects' })
check(`row ${await row()}, folder ${await entry()} (kept), records ${await records()}`,
  !(await row()) && await entry() === 'there' && await records() === 0)

console.log('== 8. the next start removes the folder that was left')
await unset('refused')
await letThrough()
await laptop.part.stop(laptop.ctx)
laptop.part = createSharedFileSystem({ host: laptop.host })
await laptop.part.start(laptop.ctx)
check(`folder ${await entry()}`, await entry() === 'gone')

if (process.argv[3] === 'again-at-once') {
  // What AutoByteus does: Turn off ends the streams, stop() returns after at most 4.5 s while the unmount goes on, and
  // Turn on (the same part) or an Update (a new one) can start at once. Reported, not judged.
  //   'gone'    the new start comes the moment the folder is gone, while the old release may still be running;
  //   'not yet known'  the connection is not yet known as refused when it is turned off.
  await office.act('share', { name: 'projects', folder: shared })
  await until('sharing again', async () => (await office.act('state')).share?.state === 'ok')
  for (let turn = 1; turn <= 8; turn += 1) {
    const when = turn % 2 ? 'gone' : 'not yet known'
    console.log(`== 9.${turn} Turn off, then Turn on (${turn % 4 < 2 ? 'the same part' : 'a new part, as an Update'}), ${when}`)
    await unset('refused', 'diskutil.log')
    if (!(await row()) || (await row()).state === 'available') await connect()
    await rowIs('connected')
    if (when === 'gone') {
      await set('refused')
      await disconnect()
      await connect()
      await rowIs('notAllowedHere')
      await forget()
    } else await set('refused')
    laptop.on = false
    for (const stream of [...streams]) stream.end()
    const before = doorList()
    const start = Date.now()
    const stopped = laptop.part.stop(laptop.ctx)
    if (when === 'gone') while (mountLine(folder)) await delay(20)
    else await stopped
    console.log(`  Turn on after ${Date.now() - start} ms; folder mounted: ${Boolean(mountLine(folder))}`)
    await stopped
    if (turn % 4 >= 2) laptop.part = createSharedFileSystem({ host: laptop.host })
    laptop.on = true
    await laptop.part.start(laptop.ctx)
    await rowIs('notAllowedHere')
    await delay(7_000)
    console.log(`  7 s later: mounted ${Boolean(mountLine(folder))}, doors before ${before.join(' ')}, now ${doorList().join(' ')}`)
    console.log((await fs.readFile(flag('diskutil.log'), 'utf8').catch(() => '  no disk service run')).trim().replace(/^/gm, '    '))
    await unset('refused')
    await forget()
    await disconnect()
    console.log(`  after Disconnect: doors ${doorList().join(' ') || 'none'}`)
  }
}

for (const node of [laptop, office]) await node.part.stop(node.ctx)
await delay(1_000)
check(`door programs left: ${doors()}`, doors() === 0)
console.log(process.exitCode ? '== done, with failures' : '== done')
process.exit()
