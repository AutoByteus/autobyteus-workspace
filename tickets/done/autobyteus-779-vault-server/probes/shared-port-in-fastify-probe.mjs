// Probe H-2 (2026-12-20): http and https on one port of a Fastify app with WebSockets, as the node builds it;
// the certificate is made with node:crypto alone (no openssl program, so also on Windows).
import { createRequire } from 'node:module'; import { generateKeyPairSync, createSign, createHash, randomBytes, X509Certificate } from 'node:crypto'
import net from 'node:net'; import tls from 'node:tls'; import http from 'node:http'; import os from 'node:os'
const require = createRequire(new URL('../../../../autobyteus-server-ts/package.json', import.meta.url))
const fastify = require('fastify'), websocket = require('@fastify/websocket'), WebSocket = require('ws')
const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, x); if (!c) process.exitCode = 1 }
// --- DER
const der = (tag, ...parts) => { const b = Buffer.concat(parts), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [tag, n] : n < 256 ? [tag, 0x81, n] : [tag, 0x82, n >> 8, n & 255]), b]) }
const oid = (hex) => der(0x06, Buffer.from(hex, 'hex')), seq = (...p) => der(0x30, ...p)
const ECDSA_SHA256 = seq(oid('2a8648ce3d040302'))
const makeCertificate = () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const serial = randomBytes(16); serial[0] = (serial[0] & 0x7f) | 0x40
  const name = seq(der(0x31, seq(oid('550403'), der(0x0c, Buffer.from('AutoByteus node')))))
  const tbs = seq(der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, serial), ECDSA_SHA256, name,
    seq(der(0x17, Buffer.from('200101000000Z')), der(0x18, Buffer.from('99991231235959Z'))), name, publicKey.export({ type: 'spki', format: 'der' }))
  const signature = createSign('SHA256').update(tbs).sign(privateKey)
  const cert = seq(tbs, ECDSA_SHA256, der(0x03, Buffer.from([0]), signature))
  return { cert: `-----BEGIN CERTIFICATE-----\n${cert.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`, key: privateKey.export({ type: 'pkcs8', format: 'pem' }), fingerprint: createHash('sha256').update(cert).digest('base64url') }
}
const made = makeCertificate(), x = new X509Certificate(made.cert)
ok('certificate made without openssl is valid and self-signed', x.verify(x.publicKey), `${x.subject}, until ${x.validTo}`)
ok('fingerprint equals the one Node reports', Buffer.from(x.fingerprint256.replaceAll(':', ''), 'hex').toString('base64url') === made.fingerprint)
// --- the node
const callers = new WeakMap()
const app = fastify({ logger: false })
await app.register(websocket)
const facts = (socket) => ({ encrypted: socket.encrypted === true, client: socket.remoteAddress, local: socket.localAddress, caller: callers.get(socket) ?? callers.get(socket._parent) ?? null })
app.get('/facts', async (q) => facts(q.raw.socket))
app.post('/echo', async (q) => q.body)
app.get('/ws', { websocket: true }, (s, q) => s.send(JSON.stringify(facts(q.raw.socket))))
const serveBoth = (server, context) => {
  const listeners = server.listeners('connection'); server.removeAllListeners('connection')
  // Connections nobody owns yet: the first byte or the handshake is missing. Closing must end them, or the server never closes.
  const waiting = new Set(); let closing = false
  const hand = (s, raw = s) => { waiting.delete(raw); if (closing) return s.destroy(); listeners.forEach((l) => l.call(server, s)) }
  const secureSide = tls.createServer({ ...context, handshakeTimeout: 5000 }, (s) => hand(s, s._parent ?? s))
  secureSide.on('tlsClientError', (_e, s) => s.destroy())
  server.on('connection', (raw) => {
    if (closing) return raw.destroy()
    waiting.add(raw); raw.once('close', () => waiting.delete(raw))
    raw.on('error', () => {}); raw.setTimeout(5000, () => raw.destroy())
    raw.once('readable', () => {
      const first = raw.read(1); if (!first) return raw.destroy()
      raw.unshift(first); raw.setTimeout(0)
      if (first[0] !== 0x16) return hand(raw)
      secureSide.emit('connection', raw)
    })
  })
  return () => { closing = true; for (const raw of waiting) raw.destroy() }
}
// The node's own rule for clients that stay connected at shutdown (real file); it must see the handed-over sockets, so it comes first.
const { installClientConnectionClose } = await import('../../../../autobyteus-server-ts/src/shutdown/client-connection-close.ts')
installClientConnectionClose(app)
const closeWaiting = serveBoth(app.server, { key: made.key, cert: made.cert, minVersion: 'TLSv1.3' })
app.addHook('preClose', async () => closeWaiting())
await app.listen({ host: '0.0.0.0', port: 0 })
const port = app.server.address().port
const lan = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address ?? '127.0.0.1'
const pinned = (host) => new Promise((a, b) => { const s = tls.connect({ host, port, rejectUnauthorized: false, minVersion: 'TLSv1.3' }); s.once('secureConnect', () => a(s)); s.once('error', b) })
const call = async (host, secure, path = '/facts', body) => { const s = secure ? await pinned(host) : net.connect(port, host)
  return new Promise((a, b) => { const r = http.request({ createConnection: () => s, host, port, path, method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : {} }, (m) => { let t = ''; m.on('data', (d) => t += d).on('end', () => a(JSON.parse(t))) }); r.on('error', b); r.end(body) }) }
let f = await call(lan, false); ok('plain http works as before, with the client address', !f.encrypted && f.client === lan && f.local === lan, JSON.stringify(f))
f = await call(lan, true); ok('https on the same port, with the same client address', f.encrypted && f.client === lan && f.local === lan, JSON.stringify(f))
const big = JSON.stringify({ t: 'x'.repeat(700_000) }); for (const s of [false, true]) ok(`700 KB body, ${s ? 'https' : 'http'}`, JSON.stringify(await call(lan, s, '/echo', big)) === big)
for (const s of [false, true]) { const w = new WebSocket(`${s ? 'wss' : 'ws'}://${lan}:${port}/ws`, { rejectUnauthorized: false }); const m = JSON.parse(await new Promise((a, b) => { w.once('message', (d) => a(String(d))); w.once('error', b) })); w.close(); ok(`WebSocket over ${s ? 'https' : 'http'}`, m.encrypted === s && m.client === lan) }
// the private network hands its connections over with emit('connection')
const unix = `/tmp/ab779-h2-${process.pid}.sock`, hand = net.createServer((s) => { callers.set(s, { machine: 'm1' }); app.server.emit('connection', s) }); await new Promise((a) => hand.listen(unix, a))
const viaUnix = async (secure) => { const raw = net.connect(unix); const s = secure ? tls.connect({ socket: raw, rejectUnauthorized: false }) : raw; if (secure) await new Promise((a, b) => { s.once('secureConnect', a); s.once('error', b) })
  return new Promise((a, b) => http.request({ createConnection: () => s, path: '/facts' }, (m) => { let t = ''; m.on('data', (d) => t += d).on('end', () => a(JSON.parse(t))) }).on('error', b).end()) }
for (const s of [false, true]) { const r = await viaUnix(s); ok(`private network connection, ${s ? 'https' : 'http'}, keeps its caller`, r.encrypted === s && r.caller?.machine === 'm1') }
const n = net.connect(port, lan); const t0 = Date.now(); await new Promise((a) => n.once('close', a)); ok('a silent connection is closed', Date.now() - t0 < 6000, `${Date.now() - t0} ms`)
hand.close()
// close with every kind of connection still open: silent, in its handshake, secure and unused, secure and kept alive, WebSocket
const silent = net.connect(port, lan); silent.on('error', () => {}); const unused = await pinned(lan); unused.on('error', () => {})
const kept = new WebSocket(`wss://${lan}:${port}/ws`, { rejectUnauthorized: false }); kept.on('error', () => {}); await new Promise((a) => kept.once('message', a))
const shaking = tls.connect({ host: lan, port, rejectUnauthorized: false }); shaking.on('error', () => {}); await new Promise((a) => shaking.once('connect', a))
const limit = setTimeout(() => { ok('close ends', false, `${app.server._connections} connections left`); process.exit(1) }, 5000)
const c0 = Date.now(); await app.close(); clearTimeout(limit); ok('close ends with open connections of every kind', true, `${Date.now() - c0} ms`); process.exit()
