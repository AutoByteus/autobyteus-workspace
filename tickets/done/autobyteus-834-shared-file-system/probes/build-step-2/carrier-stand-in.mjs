// autobyteus-834 N-4 probe: stands in for the two nodes' carriers. It joins the door's socket to the share program's and
// writes the opening line, as the design's part 3 does. SIGUSR1 makes it behave as a frozen link does: nothing moves, and
// after 6 s without a byte the real carriers end the stream.
import net from 'node:net'

const [door, share, uid, gid, token] = process.argv.slice(2)
const near = net.connect(door)
// tcp:<host>:<port> is a share program on another test VM, behind storage-side.mjs.
const far = share.startsWith('tcp:') ? net.connect(Number(share.split(':')[2]), share.split(':')[1]) : net.connect(share)
// The system is the connected computer's; the probes run the stand-in on that computer.
far.write(JSON.stringify({ uid: Number(uid), gid: Number(gid), token, system: process.platform }) + '\n')
near.pipe(far)
far.pipe(near)
for (const socket of [near, far]) {
  socket.on('error', () => process.exit(1))
  socket.on('close', () => process.exit(0))
}
process.on('SIGUSR1', () => {
  near.unpipe(far)
  far.unpipe(near)
  near.pause()
  far.pause()
  setTimeout(() => process.exit(0), 6000)
})
