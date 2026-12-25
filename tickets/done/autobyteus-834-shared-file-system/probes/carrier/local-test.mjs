// Runs anywhere, mounts nothing: two nodes in two processes, an echo behind one, a client behind the other; both main
// threads blocked while bytes flow; TCP and Unix socket (private network); refusals; end; crash of the node.
import fs from 'node:fs'; import net from 'node:net'; import { fork } from 'node:child_process'; import { startNode } from './node.mjs'
const D = process.env.T, keys = JSON.parse(fs.readFileSync(D + '/keys.json')), carrierFile = new URL('./carrier.mjs', import.meta.url).pathname
const role = process.argv[2], block = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }
if (role === 'B') { const b = await startNode({ id: 'B', keys, port: 47901, socketPath: D + '/b.sock', carrierFile, log: (l) => console.log('   B', l), accept: async (i) => i.no ? { refused: { code: 'noShare' } } : { output: { hello: i.x }, to: { socketPath: D + '/echo.sock', firstLine: 'FIRST' } } })
  process.on('message', (m) => { if (m.block) { process.send('blocking'); block(m.block); process.send('free') } if (m.die) process.kill(process.pid, 'SIGKILL') }); process.send('up') }
else {
  fs.rmSync(D + '/echo.sock', { force: true }); const pump = fork(new URL('./local-test-pump.mjs', import.meta.url).pathname, [], { env: { ...process.env } }); const pumpSays = (w) => new Promise((r) => { const f = (m) => { if (m[w] !== undefined) { pump.off('message', f); r(m) } }; pump.on('message', f) }); await pumpSays('up')
  let B = fork(process.argv[1], ['B']); await new Promise((r) => B.once('message', r)); const a = await startNode({ id: 'A', keys, port: 47900, carrierFile, accept: async () => ({}), log: (l) => console.log('   A', l) })
  const to = { socketPath: D + '/client.sock' }
  for (const [name, via] of [['TCP', undefined], ['Unix socket', D + '/b.sock']]) {
    const s = await a.open({ peer: 'B', peerPort: 47901, input: { x: name }, to, viaSocket: via }); console.log(name, 'opened', s.ok, JSON.stringify(s.output ?? s.detail))
    pump.send({ go: 6000 }); const said = pumpSays('done'); B.send({ block: 5000 }); await new Promise((r) => setTimeout(r, 300)); block(5000)
    const r = await said; console.log(`  both main threads blocked 5 s: ${r.done} round trips of 64 KB, slowest ${r.worst} ms, wrong ${r.wrong}, first line there ${r.first}`)
    a.end(s.id); console.log('  end():', await s.ended) }
  let r = await a.open({ peer: 'B', peerPort: 47901, input: { no: 1 }, to }); console.log('part refuses:', r.ok, r.reason, JSON.stringify(r.output))
  r = await a.open({ peer: 'B', peerPort: 47901, input: {}, to, lie: true }); console.log('changed address:', r.ok, r.reason, r.detail)
  r = await a.open({ peer: 'B', peerPort: 47999, input: {}, to }); console.log('nobody there:', r.ok, r.reason, r.detail)
  const s = await a.open({ peer: 'B', peerPort: 47901, input: { x: 1 }, to }), t = Date.now(); B.send({ die: 1 }); console.log('other node killed:', await s.ended, Date.now() - t, 'ms')
  a.close(); pump.kill(); setTimeout(() => process.exit(), 200) }
