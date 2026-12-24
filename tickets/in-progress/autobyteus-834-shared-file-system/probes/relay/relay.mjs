// Throwaway probe for autobyteus-834: stands in for the two AutoByteus nodes' connection. Listens on 127.0.0.1:<listen>
// (the client node's private door) and forwards each TCP connection to 127.0.0.1:<target> (the storage node's file server),
// adding <delayMs> to every chunk in each direction (so a round trip costs about 2 × delay), like a distant network.
import net from 'node:net'
const [listen, target, delayMs] = process.argv.slice(2).map(Number)
const later = (fn) => (delayMs > 0 ? setTimeout(fn, delayMs) : fn())
net.createServer((client) => {
  const server = net.connect(target, '127.0.0.1')
  client.on('data', (d) => later(() => server.write(d)))
  server.on('data', (d) => later(() => client.write(d)))
  const end = () => { client.destroy(); server.destroy() }
  client.on('error', end); server.on('error', end); client.on('close', end); server.on('close', end)
}).listen(listen, '127.0.0.1', () => console.log(`relay 127.0.0.1:${listen} -> ${target}, ${delayMs} ms per direction`))
