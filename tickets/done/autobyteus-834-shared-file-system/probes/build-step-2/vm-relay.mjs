// autobyteus-834 N-6 probe, on the host of the test VMs. The VMs' network keeps two VMs apart, so this passes the two
// ports of storage-side.mjs on. It listens only on the host's address in the VMs' network, never on another one.
//   node vm-relay.mjs <host address in the VM network> <storage VM address> [offset]
// With an offset the host listens on 9834+offset and 9835+offset, for a second storage VM beside the first.
import net from 'node:net'

const [listen, storage, offset = '0'] = process.argv.slice(2)
for (const port of [9834, 9835]) {
  net.createServer((near) => {
    const far = net.connect(port, storage)
    near.pipe(far)
    far.pipe(near)
    for (const socket of [near, far]) {
      socket.on('error', () => socket.destroy())
      socket.on('close', () => { near.destroy(); far.destroy() })
    }
  }).listen(port + Number(offset), listen)
}
