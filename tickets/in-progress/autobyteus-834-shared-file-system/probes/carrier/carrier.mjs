// Prototype (autobyteus-834, throwaway): the carrier. A child process of the node (fork) that carries every encrypted stream
// between own nodes, so the bytes keep flowing while the node's main thread is blocked. The node decides; this process only
// carries. It makes its own certificate; the node's key never comes here.
import net from 'node:net'; import tls from 'node:tls'; import { createHash, createPublicKey, verify, X509Certificate } from 'node:crypto'
import WS, { WebSocketServer, createWebSocketStream } from 'ws'
const pem = process.env.CARRIER_PEM.replaceAll('|', '\n') // in the product: selfSignedCertificate(), made here
const fp = (raw) => createHash('sha256').update(raw).digest('base64url'), mine = fp(new X509Certificate(pem).raw)
const say = (m) => { try { process.send(m) } catch { /* the node is gone */ } }
process.on('disconnect', () => process.exit(0)) // the node ended: so does every stream
const streams = new Map(), questions = new Map(), wss = new WebSocketServer({ noServer: true, perMessageDeflate: false })
const line = (s) => new Promise((ok, no) => { // one line of JSON, at most 64 KB; what follows stays in the stream
  let have = Buffer.alloc(0)
  const read = () => { let c; while ((c = s.read())) { have = Buffer.concat([have, c]); const at = have.indexOf(10)
    if (at < 0 && have.length > 65536) return no(new Error('line too long'))
    if (at >= 0) { s.off('readable', read); if (have.length > at + 1) s.unshift(have.subarray(at + 1)); return ok(JSON.parse(have.subarray(0, at))) } } }
  s.on('readable', read); s.once('close', () => no(new Error('closed'))); read() })
const live = (id, ws, secure) => { // liveness on both ends: a ping every 2 s, 6 s without a byte ends it
  let heard = Date.now(); const hear = () => { heard = Date.now() }; ws.on('ping', hear); ws.on('pong', hear); ws.on('message', hear)
  const t = setInterval(() => { if (Date.now() - heard > 6000) ws.terminate(); else if (ws.readyState === 1) ws.ping() }, 2000)
  let over = false; const end = (why) => { if (over) return; over = true; clearInterval(t); streams.delete(id); ws.terminate(); secure.destroy(); say({ ended: id, why: String(why) }) }
  streams.set(id, end); ws.on('close', (c) => end('ws ' + c)); ws.on('error', (e) => end(e.message)); secure.on('error', (e) => end(e.message)); secure.on('close', () => end('tls closed')); return end }
const join = (secure, to, end) => new Promise((ok, no) => { const s = net.connect(to.socketPath, () => { if (to.firstLine) s.write(to.firstLine + '\n'); ok(() => { secure.pipe(s); s.pipe(secure) }) })
  s.on('error', (e) => { no(e); end(e.message) }); s.on('close', () => end('local socket closed')); secure.on('close', () => s.destroy()) })

process.on('message', async (m, socket) => {
  if (m.end) return streams.get(m.end)?.('ended by the node')
  if (m.answer) return questions.get(m.answer)?.(m)
  if (m.accept) { // the node admitted the caller and handed over the raw socket before the 101
    if (!socket) return say({ ended: m.accept, why: 'no socket' })
    wss.handleUpgrade(m.request, socket, Buffer.alloc(0), async (ws) => {
      const duplex = createWebSocketStream(ws, { highWaterMark: 1 << 20 })
      const secure = new tls.TLSSocket(duplex, { isServer: true, cert: pem, key: pem, minVersion: 'TLSv1.3', requestCert: true, rejectUnauthorized: false })
      const end = live(m.accept, ws, secure); duplex.on('error', (e) => end(e.message))
      ws.send(JSON.stringify(m.accepted))
      secure.once('secure', async () => { try {
        const raw = secure.getPeerCertificate().raw; if (!raw || fp(raw) !== m.pinned) return end('another certificate')
        const input = await line(secure), decided = await new Promise((ok) => { questions.set(m.accept, ok); say({ ask: m.accept, input }) }); questions.delete(m.accept)
        if (decided.refused) { secure.end(JSON.stringify({ ok: false, output: decided.refused }) + '\n'); return }
        const go = await join(secure, decided.to, end); secure.write(JSON.stringify({ ok: true, output: decided.output }) + '\n'); go(); say({ joined: m.accept })
      } catch (e) { end(e.message) } })
    }); return }
  if (m.open) { const id = m.open; let settled = false; const answer = (a) => { if (!settled) { settled = true; say({ opened: id, ...a }) } }
    const ws = new WS(m.url, { headers: m.headers, handshakeTimeout: 5000, perMessageDeflate: false, ...(m.viaSocket ? { createConnection: () => net.connect(m.viaSocket) } : {}) })
    ws.on('error', (e) => answer({ ok: false, reason: 'unreachable', detail: e.message }))
    ws.on('unexpected-response', (_q, r) => { let b = ''; r.on('data', (d) => { b += d }); r.on('end', () => { answer({ ok: false, reason: 'refused by the node', detail: b }); ws.terminate() }) })
    ws.once('message', async (d) => { try {
      const a = JSON.parse(d); if (!verify(null, Buffer.from(['extension-stream-accepted', m.signature, a.certificate].join('\n')), createPublicKey(m.peerKey), Buffer.from(a.signature, 'base64url'))) throw new Error('not signed by the peer')
      const duplex = createWebSocketStream(ws, { highWaterMark: 1 << 20 }), secure = tls.connect({ socket: duplex, cert: pem, key: pem, minVersion: 'TLSv1.3', rejectUnauthorized: false })
      const end = live(id, ws, secure); duplex.on('error', (e) => end(e.message))
      secure.once('secureConnect', async () => { try {
        if (fp(secure.getPeerCertificate().raw) !== a.certificate) return end('another certificate')
        secure.write(JSON.stringify(m.input) + '\n'); const o = await line(secure)
        if (!o.ok) { answer({ ok: false, reason: 'refused', output: o.output }); return end('refused') }
        const go = await join(secure, m.to, end); go(); answer({ ok: true, output: o.output })
      } catch (e) { answer({ ok: false, reason: 'failed', detail: e.message }); end(e.message) } })
      secure.once('close', () => answer({ ok: false, reason: 'failed' }))
    } catch (e) { answer({ ok: false, reason: 'failed', detail: e.message }); ws.terminate() } }) }
})
say({ ready: mine })
