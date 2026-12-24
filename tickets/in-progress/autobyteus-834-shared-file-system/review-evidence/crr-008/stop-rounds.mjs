// autobyteus-834 IR-006, macOS test VM only: it mounts. The built extension part twice (the storing "office" and the
// connecting "laptop", joined over local sockets), the built file server program, a real NFS mount and macOS's real
// diskutil. macOS's protection is off in this VM, so its refusal is stood in twice: the program's `look` answers
// "not allowed" and `umount` is a script that refuses. The times are until the mount is gone, and until the action returns.
//
// usage: node join-mac.mjs <work folder>
// The work folder holds: index.mjs (shared-file-system/server/), rel/ (the program's archive and SHA256SUMS), and
// nas/, a mounted NFS volume with a folder data/ in it.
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

async function computer(id, name) {
  const at = path.join(base, id)
  const root = path.join(at, 'files')
  await fs.mkdir(path.join(root, '.skills'), { recursive: true })
  await fs.chmod(root, 0o555)
  await fs.mkdir(path.join(at, 'data'), { recursive: true })
  const host = { ...thisComputer(), root }
  const node = { id, name, host, on: false, part: createSharedFileSystem({ host }) }
  node.ctx = { dir: path.join(at, 'data'), shortDir: `/tmp/crr008-${id}`, platform: 'darwin-arm64',
    log: (line) => console.log(`  [${name}] ${line}`), ownNodes: network(id), sharesChanged: async () => {} }
  node.act = (action, json = {}) => node.part.actions[action](node.ctx, { json })
  nodes.set(id, node)
  await node.part.install({ ...node.ctx, progress() {} })
  node.on = true
  await node.part.start(node.ctx)
  return node
}
async function until(what, condition) {
  const end = Date.now() + 30_000
  while (!(await condition())) {
    if (Date.now() > end) throw new Error(`timed out: ${what}`)
    await delay(200)
  }
}
const mountLine = (folder) => execFileSync('/sbin/mount').toString().split('\n').find((line) => line.includes(` on ${folder} (`))
/** The folder's mount gone, and the action returned: the two can differ, as the door ends after the unmount. */
const timed = async (what, folder, job) => {
  const start = Date.now()
  let returned = 0
  const done = job().then(() => { returned = Date.now() - start })
  let gone = 0
  while (!gone && Date.now() - start < 60_000) {
    if (!mountLine(folder)) gone = Date.now() - start
    else await delay(50)
  }
  await done
  console.log(`  ${what}: mount gone after ${gone || '> 60000'} ms, returned after ${returned} ms`)
}

const office = await computer('a', 'office')
const laptop = await computer('b', 'laptop')

console.log('== sharing a folder of this computer, and connecting')
const shared = path.join(base, 'shared')
await office.act('share', { name: 'projects', folder: shared })
await until('sharing', async () => (await office.act('state')).share?.state === 'ok')
const folder = path.join(laptop.host.root, 'projects')
const row = async () => (await laptop.act('state')).others.find((other) => other.nodeId === office.id)
const connect = async () => {
  await until('offered', async () => (await row())?.state === 'available')
  await laptop.act('connect', { nodeId: office.id, name: 'projects' })
  await until('connected', async () => ['connected', 'notAllowedHere'].includes((await row())?.state))
}
const entry = async () => console.log(`  entry: ${await fs.lstat(folder).then(() => 'there', () => 'gone')}`)
const disconnect = () => laptop.act('disconnect', { nodeId: office.id, name: 'projects' })
/** Long enough that macOS asks the file client again before it lets go: it remembers a folder for 3 s. */
const forget = () => delay(4_000)

// The stand-ins for a refusal, switched by files: `refused` makes `look` say so and `umount` refuse.
const flag = path.join(base, 'refused')
const program = path.join(laptop.ctx.dir, 'program', '0.3.0', 'autobyteus-file-server')
await fs.rename(program, `${program}.real`)
await fs.writeFile(program, `#!/bin/sh
if [ "$1" = look ] && [ -f ${flag} ]; then echo '{"allowed": false}'; exit 0; fi
exec ${program}.real "$@"
`, { mode: 0o755 })
const umount = path.join(base, 'umount-refused')
await fs.writeFile(umount, `#!/bin/sh
if [ -f ${flag} ]; then echo "umount: unmount($2): Operation not permitted" >&2; exit 1; fi
exec /sbin/umount "$@"
`, { mode: 0o755 })
laptop.host.umount = umount
const tool = path.join(base, 'diskutil-timed')
await fs.writeFile(tool, `#!/bin/sh
s=$(perl -MTime::HiRes=time -e 'print time')
/usr/sbin/diskutil "$@" 2>&1; c=$?
perl -MTime::HiRes=time -e 'printf "    diskutil: exit %s after %.2f s\\n", $ARGV[1], time-$ARGV[0]' $s $c >> ${path.join(base, 'tools.log')}
exit $c
`, { mode: 0o755 })
laptop.host.diskutil = tool
const refuse = () => fs.writeFile(flag, '')
const allow = () => fs.rm(flag, { force: true })


// CRR-008: "Stop sharing" is pressed on the storing computer while this Mac refuses the folder (AC-013). Times are from
// the press until the mount is gone on the connected Mac.
const stopThere = () => office.act('stopSharing')
const shareAgain = async () => {
  await office.act('share', { name: 'projects', folder: shared })
  await until('sharing', async () => (await office.act('state')).share?.state === 'ok')
}
const dismissed = async () => {
  await until('ended here', async () => ['ended', 'available', undefined].includes((await row())?.state))
  console.log(`  row: ${(await row())?.state}`)
  await laptop.act('disconnect', { nodeId: office.id, name: 'projects' })
}

for (let round = 1; round <= 14; round += 1) {
  await refuse()
  await connect()
  await delay([4000, 1000, 9000][round % 3])
  await fs.writeFile(path.join(base, 'tools.log'), '')
  await timed(`round ${round}, refused: stop sharing`, folder, stopThere)
  await until('ended here', async () => ['ended', 'available', undefined].includes((await row())?.state))
  console.log((await fs.readFile(path.join(base, 'tools.log'), 'utf8')).trimEnd())
  await laptop.act('disconnect', { nodeId: office.id, name: 'projects' })
  await shareAgain()
}
await allow()
await office.act('stopSharing')
for (const node of [laptop, office]) await node.part.stop(node.ctx)
console.log('== done')
process.exit(0)
