// CRR-005: looks at a still screen, with the test desktop slowed down by CPU limits and by other work in it.
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
const [repo, looks, ...conditions] = process.argv.slice(2) // condition: cpus:busy
const { testDesktop } = await import(path.join(repo, 'tests/desktop-control-live/test-desktop.mjs'))
const desktop = await testDesktop()
const name = `desktop-control-live-${process.pid}-1280`
try {
  await desktop.window()
  const first = await desktop.part(); await desktop.allow(first).catch((e) => { console.log(desktop.logs); throw e }); await first.stop(desktop.ctx)
  for (const condition of conditions) {
    const [cpus, busy] = condition.split(':')
    execFileSync('docker', ['update', '--cpus', cpus, name]); desktop.sh('pkill -f "[b]usyloop" || true')
    if (Number(busy)) execFileSync('docker', ['exec', '-d', '-u', 'tester', name, 'sh', '-c', `for i in $(seq ${busy}); do python3 -c 'busyloop=1
while busyloop: pass' & done; wait`])
    desktop.sh('rm -f /tmp/frames.log'); let failed = 0
    const click = (x, y, button, count) => ({ type: 'click', x, y, button, count })
    for (let i = 0; i < Number(looks); i += 1) {
      const part = await desktop.part()
      const call = async (run) => { try { await run() } catch (e) { failed += 1; console.log('   ', e.message) } }
      await call(() => desktop.view(part))
      for (const c of [[640, 111, 'left', 1], [640, 111, 'left', 2], [100, 340, 'right', 1], [100, 340, 'middle', 1]]) await call(() => desktop.act(part, click(...c)))
      await call(() => desktop.act(part, { type: 'drag', x: 300, y: 316, toX: 900, toY: 350 }))
      for (let k = 0; k < 40; k += 1) await call(() => desktop.view(part))
      await part.stop(desktop.ctx)
    }
    const lines = desktop.sh('cat /tmp/frames.log').trim().split('\n')
    const nudged = lines.filter((l) => l.includes('nudge'))
    console.log(`== cpus ${cpus}, busy ${busy}: frames ${lines.length}, without a nudge ${lines.length - nudged.length}, nudged ${nudged.length}, nudged again ${lines.filter((l) => l.includes('again')).length}, NO FRAME ${lines.filter((l) => l.includes('NOTHING')).length}, calls failed ${failed}`)
    const t = lines.map((l) => Number(l.split(' ')[0])).sort((a, b) => a - b); console.log('    seconds: median', t[t.length >> 1], 'p99', t[Math.floor(t.length * .99)], 'max', t.at(-1), 'over 0.2:', t.filter((x) => x > .2).length); console.log('   ', [...new Set(nudged)].sort().slice(-6).join(' | '))
  }
} finally { await desktop.remove() }
process.exit(0)
