// Many calls written at once, without waiting for `drain`, as the door does after a relink.
import http from 'node:http'; import fs from 'node:fs'; import { createPrivateKey, createPublicKey } from 'node:crypto'
import { WS, openStream, acceptStream, fingerprint } from './stream.mjs'
const keys = JSON.parse(fs.readFileSync('keys.json')), load = (id) => ({ id, key: createPrivateKey(keys[id].key), publicKey: createPublicKey(createPrivateKey(keys[id].key)), cert: keys[id].pem, certKey: keys[id].pem, fingerprint: fingerprint(keys[id].pem) })
const A = load('A'), B = load('B'), server = http.createServer(), wss = new WS.WebSocketServer({ server, perMessageDeflate: false })
wss.on('connection', (ws, req) => acceptStream(ws, req, { me: A, peerOf: () => B, accept: async () => ({ stream: (s) => { let n = 0; s.on('data', (d) => { n += d.length; while (n >= SIZE) { n -= SIZE; s.write('k') } }) } }) }))
const SIZE = Number(process.argv[2]), COUNT = Number(process.argv[3])
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const s = await openStream({ url: `ws://127.0.0.1:${server.address().port}/stream`, me: B, peer: A, opening: {} }); let got = 0; const t = performance.now()
s.on('data', (d) => { got += d.length; if (got === COUNT) { console.log(`all ${COUNT} answered in ${(performance.now() - t).toFixed(0)} ms`); process.exit(0) } }); s.on('close', () => { console.log('closed after', got, 'answers'); process.exit(1) }); s.resume()
for (let i = 0; i < COUNT; i++) s.write(Buffer.alloc(SIZE, i)); setTimeout(() => { console.log('stuck after', got, 'answers'); process.exit(1) }, 8000)
