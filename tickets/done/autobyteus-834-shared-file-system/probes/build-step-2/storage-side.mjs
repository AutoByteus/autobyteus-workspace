// autobyteus-834 N-6 probe, on the storage VM of a two-machine run. Test VMs only: it listens on the VMs' own network.
// Port 9834 joins a connection from the other VM to the share program's socket, as the storage node's carrier would.
// Port 9835 answers what the test asks about the copied file: /size and /cksum.
import { execFileSync } from 'node:child_process'
import { openSync, closeSync, statSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'

const [share, file] = process.argv.slice(2)

net.createServer((far) => {
  const near = net.connect(share)
  near.pipe(far)
  far.pipe(near)
  for (const socket of [near, far]) {
    socket.on('error', () => socket.destroy())
    socket.on('close', () => { near.destroy(); far.destroy() })
  }
}).listen(9834, '0.0.0.0')

const answers = {
  '/size': () => { try { return String(statSync(file).size) } catch { return '0' } },
  '/cksum': () => {
    const input = openSync(file, 'r')
    try { return execFileSync('cksum', [], { stdio: [input, 'pipe', 'inherit'] }).toString().trim() } finally { closeSync(input) }
  },
}
http.createServer((request, response) => {
  try { response.end(answers[request.url]()) } catch { response.statusCode = 500; response.end('failed') }
}).listen(9835, '0.0.0.0')
