// The door as its own process: the carrier joins each new stream at a Unix socket; prints its port once.
import net from 'node:net'; import fs from 'node:fs'; import { openDoor } from '../channel/door.mjs'
const [sock, token] = process.argv.slice(2); fs.rmSync(sock, { force: true }); let next; const queue = []
net.createServer((s) => { s.on('error', () => {}); s.pause(); next ? (next(s), next = null) : queue.push(s) }).listen(sock)
const d = await openDoor({ token, log: () => {}, link: () => new Promise((ok) => { queue.length ? ok(queue.shift()) : next = ok }) })
console.log('port ' + d.port)
