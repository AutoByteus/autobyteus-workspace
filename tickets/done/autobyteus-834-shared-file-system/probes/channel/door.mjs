// Prototype: the private door on a connected computer. The operating system's NFS client connects to it on 127.0.0.1; it
// carries each call over one stream to the storage computer. While the stream is gone it holds calls for up to HOLD ms,
// then answers each with NFS3ERR_IO at once, so nothing hangs, and the mount itself never breaks.
import net from 'node:net'
const HOLD = 5000
// At most this much is on its way (a call and its answer): then the storage side can always read, and a ping never waits behind data.
const WINDOW = 16 << 20
const ERROR_WORDS = [0, 0, 2, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 4, 3, 1, 1, 1, 1, 1, 2] // zero words after the status, per NFSv3 procedure
export const records = (onRecord, onBad) => {
  let have = Buffer.alloc(0)
  return (chunk) => {
    have = have.length ? Buffer.concat([have, chunk]) : chunk
    while (have.length >= 4) {
      const word = have.readUInt32BE(0), size = word & 0x7fffffff
      if (!(word >>> 31) || size < 8 || size > (4 << 20)) return onBad()
      if (have.length < 4 + size) return
      onRecord(have.subarray(0, 4 + size)); have = have.subarray(4 + size)
    }
  }
}
export const openDoor = async ({ token, link, log = () => {} }) => {
  let stream = null, lostAt = Date.now(), nextXid = 1, tokenUsed = false, closed = false
  const pending = new Map() // our xid -> { conn, xid, record, program, procedure, since }
  const ioError = (p) => {
    const words = ERROR_WORDS[p.procedure] ?? 0, reply = Buffer.alloc(4 + 24 + (p.procedure ? 4 + 4 * words : 0))
    reply.writeUInt32BE(0x80000000 + reply.length - 4, 0); reply.writeUInt32BE(p.xid, 4); reply.writeUInt32BE(1, 8)
    if (p.procedure) reply.writeUInt32BE(5, 28)
    return reply
  }
  let onTheWay = 0; const waiting = new Set()
  const weight = (r, procedure) => r.length + (procedure === 6 ? 1 << 18 : 1024)
  const done = (key, p) => { pending.delete(key); onTheWay -= p.weight; if (onTheWay < WINDOW / 2) { for (const c of waiting) c.resume(); waiting.clear() } }
  const fail = (key, p) => { done(key, p); if (!p.conn.destroyed) p.conn.write(ioError(p)) }
  const sweep = setInterval(() => { if (!stream && Date.now() - lostAt > HOLD) for (const [k, p] of pending) fail(k, p) }, 250)
  const relink = async () => {
    while (!closed) {
      try {
        const next = await link(); lostAt = null; stream = next; log('linked, ' + pending.size + ' calls sent again')
        for (const p of pending.values()) stream.write(p.record)
        await new Promise((over) => {
          next.on('data', records((r) => {
            const key = r.readUInt32BE(4), p = pending.get(key); if (!p) return
            done(key, p); const out = Buffer.from(r); out.writeUInt32BE(p.xid, 4); if (!p.conn.destroyed) p.conn.write(out)
          }, () => next.destroy()))
          next.once("close", over); next.resume()
        })
        log('link lost')
      } catch (e) { log('link: ' + e.message) }
      stream = null; lostAt ??= Date.now(); if (!closed) await new Promise((r) => setTimeout(r, 1000))
    }
  }
  const server = net.createServer((conn) => {
    conn.setNoDelay(true); conn.on('error', () => {})
    conn.on('data', records((r) => {
      const xid = r.readUInt32BE(4), program = r.readUInt32BE(16), procedure = r.readUInt32BE(24)
      if (program === 100005 && procedure === 1) { // MNT: only with the token, once
        let at = 28; at += 8 + ((r.readUInt32BE(at + 4) + 3) & ~3); at += 8 + ((r.readUInt32BE(at + 4) + 3) & ~3)
        const asked = r.subarray(at + 4, at + 4 + r.readUInt32BE(at)).toString()
        if (tokenUsed || asked !== '/' + token) { log('refused a mount without the token'); return conn.destroy() }
        tokenUsed = true
      }
      const key = nextXid = (nextXid % 0xffffffff) + 1, record = Buffer.from(r); record.writeUInt32BE(key, 4)
      const p = { conn, xid, record, procedure: program === 100003 ? procedure : 0, weight: weight(record, procedure) }
      if (!stream && lostAt !== null && Date.now() - lostAt > HOLD) return conn.write(ioError(p))
      pending.set(key, p); onTheWay += p.weight; stream?.write(record); if (onTheWay > WINDOW) { conn.pause(); waiting.add(conn) }
    }, () => conn.destroy()))
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); void relink()
  return { port: server.address().port, close: () => { closed = true; clearInterval(sweep); server.close(); stream?.destroy() } }
}
