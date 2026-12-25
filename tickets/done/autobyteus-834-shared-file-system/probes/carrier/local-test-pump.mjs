import fs from 'node:fs'; import net from 'node:net'; import { randomBytes } from 'node:crypto'
const D = process.env.T; let first = 0, sock; fs.rmSync(D + '/client.sock', { force: true })
net.createServer((s) => { let head = true; s.on('error', () => {}); s.on('data', (d) => { if (head) { head = false; if (d.subarray(0, 6).toString() === 'FIRST\n') { first++; d = d.subarray(6) } } if (d.length) s.write(d) }) }).listen(D + '/echo.sock')
net.createServer((s) => { s.on('error', () => {}); sock = s }).listen(D + '/client.sock', () => process.send({ up: 1 }))
process.on('message', async ({ go }) => { const end = Date.now() + go; let done = 0, worst = 0, wrong = 0
  while (Date.now() < end) { const b = randomBytes(65536), t = Date.now(); sock.write(b); let have = Buffer.alloc(0); await new Promise((ok) => { const f = (d) => { have = Buffer.concat([have, d]); if (have.length >= b.length) { sock.off('data', f); ok() } }; sock.on('data', f) }); if (!have.equals(b)) wrong++; worst = Math.max(worst, Date.now() - t); done++ }
  process.send({ done, worst, wrong, first }) })
