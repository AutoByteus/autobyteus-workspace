// Prototype: the node's side. Real Fastify with @fastify/websocket and the node's one-byte look at each new connection
// (node-https-port.ts). The route hands the raw socket to the carrier before the 101 answer.
import fs from 'node:fs'; import net from 'node:net'; import { fork } from 'node:child_process'; import { createPrivateKey, createPublicKey, randomBytes, sign, verify, createHash } from 'node:crypto'
import Fastify from 'fastify'; import websocket from '@fastify/websocket'
const sha = (b) => createHash('sha256').update(b).digest('hex'), text = (f) => [f.from, f.to, f.ts, f.nonce, 'GET', f.path, sha('')].join('\n')
export const startNode = async ({ id, keys, port, socketPath, carrierFile, accept, log = () => {} }) => {
  const own = createPrivateKey(keys[id].key), publicOf = (n) => createPublicKey(createPrivateKey(keys[n].key)).export({ type: 'spki', format: 'pem' })
  const carrier = fork(carrierFile, [], { env: { PATH: process.env.PATH, CARRIER_PEM: keys[id].pem.replaceAll('\n', '|') }, execArgv: [], stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
  const waiting = new Map(), ended = new Map(); let n = 0, fingerprint, ready; const isReady = new Promise((r) => { ready = r })
  carrier.on('message', async (m) => {
    if (m.ready) { fingerprint = m.ready; ready() } else if (m.opened) { waiting.get(m.opened)?.(m); waiting.delete(m.opened) }
    else if (m.ended) { log('ended ' + m.ended + ': ' + m.why); ended.get(m.ended)?.(m.why); ended.delete(m.ended) }
    else if (m.ask) carrier.send({ answer: m.ask, ...await accept(m.input) }) })
  await isReady
  const app = Fastify(); await app.register(websocket)
  app.get('/stream', { websocket: true, preHandler: (request, reply, done) => {
    const h = request.headers, f = { from: h['x-from'], to: h['x-to'], ts: h['x-ts'], nonce: h['x-nonce'], path: request.raw.url }
    if (!keys[f.from] || f.to !== id || !verify(null, Buffer.from(text(f)), publicOf(f.from), Buffer.from(h['x-signature'] ?? '', 'base64url'))) return void reply.code(403).send({ accepted: false, code: 'NOT_AN_OWN_NODE' })
    reply.hijack(); const socket = request.raw.socket, sid = id + 'in' + ++n; reply.raw.detachSocket(socket); socket.removeAllListeners('error'); socket.on('error', () => {})
    carrier.send({ accept: sid, pinned: request.query.certificate, request: { method: 'GET', url: request.raw.url, headers: h },
      accepted: { accepted: true, nodeId: id, certificate: fingerprint, signature: sign(null, Buffer.from(['extension-stream-accepted', h['x-signature'], fingerprint].join('\n')), own).toString('base64url') } }, socket, (e) => e && log('hand over: ' + e.message))
  } }, () => {})
  await app.ready()
  const server = app.server, listeners = server.listeners('connection'); server.removeAllListeners('connection') // as node-https-port.ts
  const take = (raw) => raw.once('readable', () => { const b = raw.read(1); if (!b) return raw.destroy(); raw.unshift(b); for (const l of listeners) l.call(server, raw) })
  server.on('connection', take); await new Promise((ok) => server.listen(port, '127.0.0.1', ok))
  if (socketPath) { fs.rmSync(socketPath, { force: true }); net.createServer(take).listen(socketPath) } // as private-network-listener.ts
  const open = ({ peer, peerPort, input, to, viaSocket, lie }) => new Promise((ok) => {
    const path = '/stream?certificate=' + fingerprint, f = { from: id, to: peer, ts: String(Date.now()), nonce: randomBytes(16).toString('base64url'), path }
    const signature = sign(null, Buffer.from(text(f)), own).toString('base64url'), sid = id + 'out' + ++n; waiting.set(sid, (m) => ok({ ...m, id: sid, ended: new Promise((r) => ended.set(sid, r)) }))
    carrier.send({ open: sid, url: `ws://127.0.0.1:${peerPort}${lie ? path + 'x' : path}`, headers: { 'x-from': f.from, 'x-to': f.to, 'x-ts': f.ts, 'x-nonce': f.nonce, 'x-signature': signature }, signature, peerKey: publicOf(peer), input, to, viaSocket }) })
  return { open, end: (sid) => carrier.send({ end: sid }), carrier, close: () => { carrier.disconnect(); server.closeAllConnections?.(); server.close() } }
}
