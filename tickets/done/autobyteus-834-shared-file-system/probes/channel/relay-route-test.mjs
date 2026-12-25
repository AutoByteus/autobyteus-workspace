// Prototype: does a `ws` client run over a tunnel opened the way PeerConnector.openRelayTunnel does (HTTP CONNECT with a
// credential on 127.0.0.1), with full flow control? Counts the bytes that crossed the CONNECT proxy.
import http from 'node:http'; import net from 'node:net'; import { createHash, randomBytes } from 'node:crypto'; import { createRequire } from 'node:module'
const require = createRequire(process.env.DEPS + '/x.js'), WS = require('ws')
const TOKEN = 'Basic ' + Buffer.from('autobyteus:secret').toString('base64'); let through = 0, refused = 0
const proxy = http.createServer().on('connect', (req, socket, head) => {
  if (req.headers['proxy-authorization'] !== TOKEN) { refused++; return socket.end('HTTP/1.1 407 no\r\n\r\n') }
  const [host, port] = req.url.split(':'), up = net.connect(Number(port), host, () => { socket.write('HTTP/1.1 200 ok\r\n\r\n'); if (head.length) up.write(head); up.pipe(socket); socket.pipe(up) })
  up.on('data', (d) => { through += d.length }); for (const s of [up, socket]) s.on('error', () => { up.destroy(); socket.destroy() })
})
await new Promise((r) => proxy.listen(0, '127.0.0.1', r))
const server = http.createServer(), wss = new WS.WebSocketServer({ server })
wss.on('connection', (ws) => { const d = WS.createWebSocketStream(ws, { highWaterMark: 1 << 20 }); d.on('error', () => {}); d.pipe(d) })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const tunnel = (auth) => new Promise((ok, no) => {
  const target = `127.0.0.1:${server.address().port}`, r = http.request({ host: '127.0.0.1', port: proxy.address().port, method: 'CONNECT', path: target, headers: { host: target, 'proxy-authorization': auth } })
  r.once('connect', (res, socket, head) => { if (res.statusCode !== 200) return no(new Error('relay ' + res.statusCode)); if (head.length) socket.unshift(head); ok(socket) }); r.once('error', no); r.end()
})
await tunnel('Basic wrong').then(() => console.log('WRONG: accepted'), (e) => console.log('wrong credential:', e.message))
const socket = await tunnel(TOKEN), ws = new WS(`ws://127.0.0.1:${server.address().port}/`, { createConnection: () => socket, perMessageDeflate: false })
await new Promise((ok, no) => { ws.once('open', ok); ws.once('error', no) })
const d = WS.createWebSocketStream(ws, { highWaterMark: 1 << 20 }), block = randomBytes(1 << 20), N = 200, a = createHash('sha256'), b = createHash('sha256'); let got = 0, high = 0
const all = new Promise((ok) => d.on('data', (c) => { b.update(c); got += c.length; if (got === N << 20) ok() })), t = Date.now()
for (let i = 0; i < N; i++) { a.update(block); if (!d.write(block)) await new Promise((r) => d.once('drain', r)); high = Math.max(high, ws.bufferedAmount) }
await all; console.log(`${N} MB there and back in ${Date.now() - t} ms, same bytes: ${a.digest('hex') === b.digest('hex')}, through the relay: ${through >> 20} MB, most waiting in memory: ${high >> 20} MB`)
process.exit(0)
