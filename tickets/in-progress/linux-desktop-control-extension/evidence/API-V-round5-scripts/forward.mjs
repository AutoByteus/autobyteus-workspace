// Publishes the node's loopback port on the container's own address, so the node sees loopback requests.
import net from 'node:net'; import os from 'node:os'
const port = Number(process.argv[2])
const address = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal).address
net.createServer((from) => {
  const to = net.connect(port, '127.0.0.1')
  from.pipe(to); to.pipe(from)
  from.on('error', () => to.destroy()); to.on('error', () => from.destroy())
}).listen(port, address)
