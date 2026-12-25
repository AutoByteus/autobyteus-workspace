// How often a look finds no frame: argv[2] is the repository, argv[3] rounds (sessions), argv[4] looks per session.
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const [repo, rounds = '10', looks = '20'] = process.argv.slice(2)
const { testDesktop } = await import(path.join(repo, 'tests/desktop-control-live/test-desktop.mjs'))
const desktop = await testDesktop()
const failures = [], times = []
try {
  await desktop.window()
  // A slow machine: the test desktop's own container gets only this much of a processor.
  if (process.env.CPUS) execFileSync('docker', ['update', '--cpus', process.env.CPUS, `desktop-control-live-${process.pid}-1280`])
  for (let round = 0; round < Number(rounds); round += 1) {
    const part = await desktop.part()
    if ((await desktop.page(part)).state !== 'allowed') await desktop.allow(part)
    // What the case before the failing one does in the same session.
    if (process.env.ACT_FIRST) {
      await desktop.view(part)
      for (const [x, y, button, count] of [[640, 111, 'left', 1], [640, 111, 'left', 2], [100, 340, 'right', 1], [100, 340, 'middle', 1]]) {
        await desktop.act(part, { type: 'click', x, y, button, count })
      }
      await desktop.act(part, { type: 'drag', x: 300, y: 316, toX: 900, toY: 350 })
    }
    for (let look = 0; look < Number(looks); look += 1) {
      const started = Date.now()
      try {
        const answer = await desktop.view(part)
        if (answer.outcome !== 'done') failures.push([round, look, answer.reason])
      } catch (error) {
        failures.push([round, look, error.message, Date.now() - started])
      }
      times.push(Date.now() - started)
    }
    await part.stop(desktop.ctx)
    await desktop.noSessions()
  }
} finally {
  await desktop.remove()
}
times.sort((a, b) => a - b)
const at = (share) => times[Math.min(times.length - 1, Math.floor(share * times.length))]
console.log(JSON.stringify({ looks: times.length, failed: failures.length, median: at(0.5), p95: at(0.95), max: at(1), over1s: times.filter((ms) => ms > 1000).length, failures }))
