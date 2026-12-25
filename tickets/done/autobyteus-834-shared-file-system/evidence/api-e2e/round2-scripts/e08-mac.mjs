// AC-010 / QR-001: the storage computer is away 3 s, away 14 s, and frozen 30 s, while programs on both connected
// computers keep saving and looking. Every call is timed; every save reported as done is checked on the storage disk.
import { readFileSync } from 'node:fs'
import { say, sh, must, shares } from './vm.mjs'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const source = readFileSync(`${process.env.HOME}/.cache/e834-api/tools/probe8.py`, 'utf8')
const NODES = ['mac', 'laptop'], KINDS = ['save', 'look']
must('office', 'rm -rf ~/j/real-projects/e08')
for (const node of NODES) {
  must(node, 'cat > ~/j/probe8.py', source)
  must(node, `rm -f ~/j/probe.stop ~/j/e08-*.log; for k in ${KINDS.join(' ')}; do (nohup /usr/bin/python3 -I ~/j/probe8.py $k >~/j/probe8-$k.out 2>&1 &); done; true`)
}
const windows = []
const now = () => Date.now() / 1000
const clockOf = (node) => Number(must(node, 'python3 -I -c "import time; print(time.time())"'))
const offset = {}
for (const node of ['office', ...NODES]) { const a = now(); const c = clockOf(node); offset[node] = c - (a + now()) / 2; say(node, 'clock differs from this computer by', offset[node].toFixed(1), 's') }
async function loss(name, seconds, cut, restore) {
  await sleep(12_000)
  // Times are taken from the storage computer's clock, which the three virtual machines share to within a second.
  const from = clockOf('office'); cut(); say(`--- ${name}: lost`)
  await sleep(seconds * 1000)
  restore(); const to = clockOf('office'); say(`--- ${name}: back after ${(to - from).toFixed(1)}s`)
  await sleep(20_000)
  windows.push({ name, from, to })
  for (const node of NODES) say(node, 'state', shares(node).find((s) => s.name === 'projects')?.state)
}
const link = (word) => must('office', `sudo ip link set enp0s1 ${word}`)
await loss('away 3 s', 3, () => link('down'), () => link('up'))
await loss('away 14 s', 14, () => link('down'), () => link('up'))
const pid = must('office', "pgrep -f 'bin/node dist/app.js --host' | head -1")
const all = [pid, ...must('office', `pgrep -P ${pid}`).split('\n')].join(' ')
say('frozen processes:', must('office', `ps -o pid=,args= -p ${all.split(' ').join(',')} | cut -c1-70`).replace(/\n/g, ' | '))
await loss('frozen 30 s', 30, () => must('office', `sudo kill -STOP ${all}`), () => must('office', `sudo kill -CONT ${all}`))
for (const node of NODES) must(node, 'touch ~/j/probe.stop')
await sleep(3000)
for (const node of NODES) for (const kind of KINDS) {
  const calls = must(node, `cat ~/j/e08-${kind}.log`).split('\n').map((l) => { const [at, result, dur, i] = l.split(' '); return { at: Number(at) - offset[node] + offset.office, result, dur: Number(dur), i: Number(i) } })
  say(node, kind, 'calls', calls.length, 'errors', calls.filter((c) => c.result !== 'ok').length, 'longest', Math.max(...calls.map((c) => c.dur)).toFixed(2), 's')
  for (const w of windows) {
    const touched = calls.filter((c) => c.at + c.dur > w.from && c.at < w.to + 12)
    const failed = touched.filter((c) => c.result !== 'ok')
    const firstErr = failed[0] ? (failed[0].at + failed[0].dur - w.from).toFixed(1) + 's after the loss (' + failed[0].result + ')' : 'none'
    const okAgain = calls.find((c) => c.at >= w.to && c.result === 'ok')
    const lastErr = calls.filter((c) => c.result !== 'ok' && c.at >= w.from && c.at < w.to + 20).at(-1)
    say('   ', w.name.padEnd(11), 'longest call', Math.max(0, ...touched.map((c) => c.dur)).toFixed(2), 's | errors', failed.length, 'first', firstErr,
      '| last error ended', lastErr ? (lastErr.at + lastErr.dur - w.to).toFixed(1) + 's after the return' : '-', '| first good call after the return', okAgain ? (okAgain.at + okAgain.dur - w.to).toFixed(1) + 's' : 'NONE')
  }
  if (kind === 'save') {
    const saved = calls.filter((c) => c.result === 'ok').map((c) => c.i)
    const host = must(node, 'hostname')
    const check = must('office', `python3 -I - <<'EOF'
import os
base = os.path.expanduser('~/j/real-projects/e08/${host}')
bad = [i for i in [${saved.join(',')}] if not os.path.isfile('%s/f%d.txt' % (base, i)) or open('%s/f%d.txt' % (base, i)).read() != 'line %d from ${host}\\n' % i]
print(len(bad), bad[:5])
EOF`)
    say(node, 'saves reported done:', saved.length, '| missing or wrong on the storage disk:', check)
  }
}
