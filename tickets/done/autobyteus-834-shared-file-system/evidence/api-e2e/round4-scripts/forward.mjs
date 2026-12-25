// On this Mac, on the VMs' bridge address only: each VM reaches the others through here (the VMs are isolated).
// For E14 it also stands for the plain network: what passes can be captured (E834_CAPTURE=<file>), and one bit can be
// changed on the way (create the file named by E834_TAMPER: one bit of the next large chunk is flipped, file removed).
import net from 'node:net'
import { appendFileSync, existsSync, rmSync } from 'node:fs'
import { Transform } from 'node:stream'
const map = JSON.parse(process.argv[2])
const { E834_CAPTURE: capture, E834_TAMPER: tamper } = process.env
let seq = 0
const wire = (way, seen) => new Transform({
  transform(chunk, _encoding, done) {
    if (tamper && chunk.length > 4000 && existsSync(tamper)) {
      rmSync(tamper)
      chunk = Buffer.from(chunk)
      chunk[chunk.length >> 1] ^= 0x01
      console.log(new Date().toISOString(), 'changed one bit in a chunk of', chunk.length, 'bytes,', way)
    }
    if (capture) appendFileSync(capture, chunk)
    seen.bytes += chunk.length
    done(null, chunk)
  },
})
for (const [port, target] of Object.entries(map)) {
  net.createServer((client) => {
    const [host, hostPort = 8000] = String(target).split(':')
    const far = net.connect(Number(hostPort), host)
    const id = `#${++seq}`, born = Date.now(), seen = { bytes: 0 }
    client.once('close', () => { if (seen.bytes > 100_000) console.log(new Date().toISOString(), 'closed', id, port, 'after', ((Date.now() - born) / 1000).toFixed(1), 's,', seen.bytes, 'bytes') })
    const end = () => { client.destroy(); far.destroy() }
    for (const socket of [client, far]) socket.on('error', end).on('close', end)
    client.pipe(wire(`to ${port} ${id}`, seen)).pipe(far)
    far.pipe(wire(`from ${port} ${id}`, seen)).pipe(client)
  }).listen(Number(port), '192.168.64.1', () => console.log(`192.168.64.1:${port} -> ${target}`))
}
