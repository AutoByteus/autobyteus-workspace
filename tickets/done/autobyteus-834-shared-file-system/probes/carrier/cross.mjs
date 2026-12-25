// Two "computers" on one machine, each sharing a folder and using the other's.
import { fork } from 'node:child_process'
const start = (n) => new Promise((ok) => { const c = fork(process.env.HOME + '/p/computer.mjs', [n]); c.once('message', (m) => ok(Object.assign(c, m))) })
const does = (c, m) => new Promise((r) => { const f = (x) => { if (x.done === m) { c.off('message', f); r() } }; c.on('message', f); c.send(m) }), sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let [A, B] = await Promise.all([start('A'), start('B')]); for (const what of process.argv.slice(2)) { console.log('== ' + what)
  if (what === 'one') await does(B, 'one'); if (what === 'both') await Promise.all([does(A, 'loop'), does(B, 'loop')])
  if (what === 'frozen') { const d = does(B, 'loss'); await sleep(2000); A.pids.forEach((p) => process.kill(p, 'SIGSTOP')); await sleep(16000); A.pids.forEach((p) => process.kill(p, 'SIGCONT')); await d }
  if (what === 'gone') { const d = does(B, 'loss'); await sleep(2000); process.kill(A.pids[1], 'SIGKILL'); process.kill(A.pids[0], 'SIGSTOP'); await sleep(12000); process.kill(A.pids[0], 'SIGCONT'); await d } }
B.send('close'); A.send('close'); setTimeout(() => process.exit(), 4000)
