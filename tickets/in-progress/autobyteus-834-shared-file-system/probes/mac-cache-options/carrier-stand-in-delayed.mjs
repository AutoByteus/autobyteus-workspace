// autobyteus-834: build-step-2/carrier-stand-in.mjs with a delay each way (DELAY_MS), so that a mount in one VM costs what a network costs.
import net from 'node:net'

const [door, share, uid, gid, token] = process.argv.slice(2)
const delay = Number(process.env.DELAY_MS ?? 0)
const near = net.connect(door)
const far = net.connect(share)
near.setNoDelay(true)
far.setNoDelay(true)
far.write(JSON.stringify({ uid: Number(uid), gid: Number(gid), token, system: process.platform }) + '\n')
const carry = (from, to) => from.on('data', (bytes) => (delay ? setTimeout(() => to.write(bytes), delay) : to.write(bytes)))
carry(near, far)
carry(far, near)
for (const socket of [near, far]) {
  socket.on('error', () => process.exit(1))
  socket.on('close', () => process.exit(0))
}
