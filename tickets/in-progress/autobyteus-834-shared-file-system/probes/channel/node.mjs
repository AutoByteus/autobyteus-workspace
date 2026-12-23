// Prototype: one node. `storage` serves /stream and hands each accepted stream to the file server's Unix socket.
// `client` opens a door for one share and prints its port. Keys and certificates come from keys.json (made by keys.mjs).
import http from 'node:http'; import net from 'node:net'; import fs from 'node:fs'
import { createPrivateKey, createPublicKey, randomBytes } from 'node:crypto'
import { WS, openStream, acceptStream, fingerprint } from './stream.mjs'; import { openDoor } from './door.mjs'
const [role, port, extra] = process.argv.slice(2), keys = JSON.parse(fs.readFileSync(new URL('./keys.json', import.meta.url)))
const load = (id) => ({ id, key: createPrivateKey(keys[id].key), publicKey: createPublicKey(createPrivateKey(keys[id].key)), cert: keys[id].pem, certKey: keys[id].pem, fingerprint: fingerprint(keys[id].pem) })
const A = load('A'), B = load('B'), log = (l) => console.log(new Date().toISOString().slice(11, 23), l)
if (role === 'storage') {
  const server = http.createServer(), wss = new WS.WebSocketServer({ server, perMessageDeflate: false })
  wss.on('connection', (ws, req) => acceptStream(ws, req, { me: A, peerOf: (id) => id === 'B' ? B : null, accept: async (peer, opening) => {
    if (opening.share !== 'projects') return { refused: 'NO_SUCH_SHARE' }
    return { stream: (stream) => {
      const files = net.connect(extra); files.write(JSON.stringify({ uid: opening.uid, gid: opening.gid, token: opening.token }) + '\n')
      stream.pipe(files); files.pipe(stream); const end = (e) => { log('ends: ' + (e?.message ?? e)); files.destroy(); stream.destroy() }
      files.on('error', end); files.on('close', end); stream.on('close', end); log('stream from ' + peer.id)
    } }
  } }))
  server.listen(Number(port), '127.0.0.1', () => log('storage on ' + port))
} else {
  const token = randomBytes(24).toString('base64url')
  const door = await openDoor({ token, log, link: () => openStream({ url: `ws://127.0.0.1:${port}/stream`, me: B, peer: A, opening: { share: extra ?? 'projects', uid: process.getuid(), gid: process.getgid(), token } }) })
  fs.writeFileSync('door.json', JSON.stringify({ port: door.port, token })); log('door ' + door.port)
}
