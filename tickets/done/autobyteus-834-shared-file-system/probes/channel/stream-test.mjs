// The stream alone, without a mount: speed, what the wire shows, and every refusal.
import http from 'node:http'; import net from 'node:net'; import fs from 'node:fs'; import { createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, createHash } from 'node:crypto'
import { WS, openStream, acceptStream, fingerprint } from './stream.mjs'
const keys = JSON.parse(fs.readFileSync('keys.json')), load = (id) => ({ id, key: createPrivateKey(keys[id].key), publicKey: createPublicKey(createPrivateKey(keys[id].key)), cert: keys[id].pem, certKey: keys[id].pem, fingerprint: fingerprint(keys[id].pem) })
const A = load('A'), B = load('B'), server = http.createServer(), wss = new WS.WebSocketServer({ server, perMessageDeflate: false })
wss.on('connection', (ws, req) => acceptStream(ws, req, { me: A, peerOf: (id) => id === 'B' ? B : null, accept: async (_p, o) => o.share === 'projects' ? { stream: (s) => s.pipe(s) } : { refused: 'NO_SUCH_SHARE' } }))
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const port = server.address().port
// A man in the middle that records the bytes and can flip one.
let seen = Buffer.alloc(0), flipAfter = Infinity, passed = 0
const mid = net.createServer((c) => { const s = net.connect(port, '127.0.0.1'); c.on('error', () => {}); s.on('error', () => {}); c.on('close', () => s.destroy()); s.on('close', () => c.destroy())
  c.on('data', (d) => { if (seen.length < 1e6) seen = Buffer.concat([seen, d]); passed += d.length; if (passed > flipAfter) { d = Buffer.from(d); d[d.length - 1] ^= 1; flipAfter = Infinity } s.write(d) }); s.on('data', (d) => c.write(d)) })
await new Promise((ok) => mid.listen(0, '127.0.0.1', ok)); const url = `ws://127.0.0.1:${mid.address().port}/stream`
const open = (over = {}) => openStream({ url, me: B, peer: A, opening: { share: 'projects' }, ...over })
const echo = (s, bytes) => new Promise((ok, no) => { let n = 0; const h = createHash('sha256'); s.on('data', (d) => { h.update(d); n += d.length; if (n >= bytes) { s.removeAllListeners('data'); ok(h.digest('hex')) } }); s.once('close', () => no(new Error('stream closed'))); s.resume() })
const secret = 'THE-SECRET-FILE-CONTENT', s = await open(), t0 = performance.now()
const chunk = Buffer.concat([Buffer.from(secret), randomBytes((1 << 20) - secret.length)]), total = 400, h = createHash('sha256'); const back = echo(s, total << 20)
for (let i = 0; i < total; i++) { h.update(chunk); if (!s.write(chunk)) await new Promise((r) => s.once('drain', r)) }
const same = (await back) === h.digest('hex'), sec = (performance.now() - t0) / 1000
console.log(`speed: ${total} MB there and back in ${sec.toFixed(2)} s = ${(total / sec).toFixed(0)} MB/s each way (one process does both ends); same bytes: ${same}`)
console.log('content readable on the wire:', seen.includes(secret))
let rt = performance.now(); for (let i = 0; i < 2000; i++) await new Promise((r) => { s.once('data', r); s.write('x') }); console.log(`small round trip: ${((performance.now() - rt) / 2000).toFixed(3)} ms`)
s.destroy()
const refused = async (what, over) => { try { const x = await open(over); x.destroy(); console.log(what, '-> OPENED (wrong)') } catch (e) { console.log(what, '->', e.message) } }
const other = generateKeyPairSync('ed25519')
await refused('no such share', { opening: { share: 'x' } })
await refused('opener with another key', { me: { ...B, key: other.privateKey } })
await refused('storage is not the pinned peer', { peer: { id: 'A', publicKey: other.publicKey } })
await refused('signed for another node', { peer: { ...A, id: 'C' } })
const s2 = await open(); flipAfter = passed + 5e6; const back2 = echo(s2, 20 << 20); back2.catch(() => {}); for (let i = 0; i < 20; i++) if (!s2.destroyed) s2.write(chunk)
console.log('one bit changed on the way ->', await back2.then(() => 'NOT NOTICED (wrong)', (e) => e.message)); process.exit(0)
