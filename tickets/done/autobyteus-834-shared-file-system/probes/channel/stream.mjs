// Prototype (autobyteus-834, throwaway): the stream between two nodes. A WebSocket whose upgrade is signed with the node
// key (the existing peer request text), then TLS 1.3 over it with both sides' certificates pinned: the opener's
// fingerprint is in the signed query, the accepter's is in its first frame, signed with its node key.
import { createHash, randomBytes, sign, verify, X509Certificate } from 'node:crypto'
import tls from 'node:tls'
import { createRequire } from 'node:module'
const require = createRequire(process.env.DEPS + '/x.js')
export const WS = require('ws')
export const fingerprint = (pem) => createHash('sha256').update(new X509Certificate(pem).raw).digest('base64url')
const sha = (b) => createHash('sha256').update(b).digest('hex')
const text = (f) => [f.from, f.to, f.ts, f.nonce, 'GET', f.path, sha('')].join('\n')
const acceptText = (request, cert) => ['accepts', request, cert].join('\n')
const duplexOf = (ws) => WS.createWebSocketStream(ws, { highWaterMark: 1 << 20 })

export const openStream = async ({ url, me, peer, opening, onPing }) => {
  const u = new URL(url); u.searchParams.set('certificate', me.fingerprint)
  const f = { from: me.id, to: peer.id, ts: String(Date.now()), nonce: randomBytes(16).toString('base64url'), path: u.pathname + u.search }
  const signature = sign(null, Buffer.from(text(f)), me.key).toString('base64url')
  const ws = new WS(u, { headers: { 'x-from': f.from, 'x-to': f.to, 'x-ts': f.ts, 'x-nonce': f.nonce, 'x-signature': signature }, handshakeTimeout: 5000, perMessageDeflate: false })
  await new Promise((ok, no) => { ws.once('open', ok); ws.once('error', no) })
  const first = new Promise((ok, no) => { ws.once('message', (d) => ok(JSON.parse(d))); ws.once('close', () => no(new Error('closed before the answer'))) })
  ws.send(JSON.stringify(opening))
  const answer = await first
  if (!answer.accepted) throw new Error('refused: ' + answer.code)
  if (!verify(null, Buffer.from(acceptText(signature, answer.certificate)), peer.publicKey, Buffer.from(answer.signature, 'base64url'))) throw new Error('the answer is not signed by the peer')
  const duplex = duplexOf(ws)
  const secure = tls.connect({ socket: duplex, cert: me.cert, key: me.certKey, minVersion: 'TLSv1.3', rejectUnauthorized: false })
  await new Promise((ok, no) => { secure.once('secureConnect', ok); secure.once('error', no); duplex.once('error', no) })
  if (createHash('sha256').update(secure.getPeerCertificate().raw).digest('base64url') !== answer.certificate) throw new Error('another certificate')
  // Liveness: a ping every 2 s; silence for 6 s ends the stream.
  let heard = Date.now(); ws.on('pong', () => { heard = Date.now() }); secure.on('data', () => { heard = Date.now() }); secure.pause()
  const timer = setInterval(() => { if (Date.now() - heard > 6000) { ws.terminate(); secure.destroy() } else if (ws.readyState === 1) ws.ping() }, 2000)
  secure.once('close', () => { clearInterval(timer); ws.terminate() }); duplex.on('error', () => secure.destroy()); ws.on('close', () => secure.destroy())
  secure.on('error', (e) => console.log('opener tls: ' + e.message)); ws.on('error', (e) => console.log('opener ws: ' + e.message)); ws.on('close', (c, r) => console.log('opener ws closed ' + c + ' ' + r))
  return secure
}

export const acceptStream = async (ws, req, { me, peerOf, accept }) => {
  ws.on('error', () => {})
  const h = req.headers, f = { from: h['x-from'], to: h['x-to'], ts: h['x-ts'], nonce: h['x-nonce'], path: req.url }
  const peer = peerOf(f.from)
  if (!peer || f.to !== me.id || !verify(null, Buffer.from(text(f)), peer.publicKey, Buffer.from(h['x-signature'] ?? '', 'base64url'))) return ws.close(4401)
  const opening = await new Promise((ok) => ws.once('message', (d) => ok(JSON.parse(d))))
  const taken = await accept(peer, opening)
  if (taken.refused) { ws.send(JSON.stringify({ accepted: false, code: taken.refused })); return ws.close(1000) }
  ws.send(JSON.stringify({ accepted: true, certificate: me.fingerprint, signature: sign(null, Buffer.from(acceptText(h['x-signature'], me.fingerprint)), me.key).toString('base64url') }))
  const pinned = new URL(req.url, 'http://x').searchParams.get('certificate')
  const duplex = duplexOf(ws)
  const secure = new tls.TLSSocket(duplex, { isServer: true, cert: me.cert, key: me.certKey, minVersion: 'TLSv1.3', requestCert: true, rejectUnauthorized: false })
  secure.on('error', (e) => console.log('accepter tls: ' + e.message)); duplex.on('error', (e) => { console.log('accepter duplex: ' + e.message); secure.destroy() }); ws.on('close', (c) => { console.log('accepter ws closed ' + c); secure.destroy() })
  secure.once('secure', () => {
    const raw = secure.getPeerCertificate().raw
    if (!raw || createHash('sha256').update(raw).digest('base64url') !== pinned) return secure.destroy()
    taken.stream(secure)
  })
}
