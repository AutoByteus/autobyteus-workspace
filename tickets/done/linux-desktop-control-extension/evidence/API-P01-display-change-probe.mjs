// API-P01: a display change while an agent's session is held (within the two idle minutes).
// Run: node API-P01-display-change-probe.mjs <extensions checkout> <scale|rotate|monitor-plugged|monitor-unplugged> ...
// Everything runs in the test desktop's container; nothing reaches the host's desktop.
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const [repo, ...changes] = process.argv.slice(2)
const { testDesktop } = await import(path.join(repo, 'tests/desktop-control-live/test-desktop.mjs'))

const gdctl = (args) => desktop.sh(`gdctl set ${args} 2>&1 || true`).trim()
// A second monitor (API-P01-second-monitor.py, beside this file): plugged in while the program runs.
const plug = () => {
  const program = fs.readFileSync(new URL('./API-P01-second-monitor.py', import.meta.url)).toString('base64')
  desktop.sh(`echo ${program} | base64 -d > /tmp/monitor.py; setsid nohup python3 /tmp/monitor.py >/tmp/monitor.log 2>&1 &`)
  return 'second monitor plugged in'
}
const unplug = () => { desktop.sh('pkill -f "[m]onitor.py" || true'); return 'second monitor pulled out' }
// What the desktop has before the agent's session opens.
const PREPARE = { 'monitor-unplugged': plug }
const CHANGES = {
  'monitor-plugged': plug,
  'monitor-unplugged': unplug,
  // Settings → Displays → Scale
  scale: () => gdctl('--logical-monitor --primary --scale 2 --monitor Meta-0'),
  // Settings → Displays → Orientation
  rotate: () => gdctl('--logical-monitor --primary --transform 90 --monitor Meta-0'),
}
const RESTORE = {
  'monitor-plugged': unplug,
  'monitor-unplugged': unplug,
  scale: () => gdctl('--logical-monitor --primary --scale 1 --monitor Meta-0'),
  rotate: () => gdctl('--logical-monitor --primary --scale 1 --monitor Meta-0'),
}
const monitors = () => desktop.sh('gdctl show 2>&1 || true')
const connectors = () => [...new Set(monitors().match(/(?<=Monitor )Meta-\d+/g) ?? [])].join(' ')

const desktop = await testDesktop({ screen: [2560, 1600] })
const say = (label, value) => console.log(`${new Date().toISOString().slice(11, 19)} ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
// What the caller of a tool would get: the answer, or the error the part raised.
const call = async (run) => {
  try {
    const answer = await run()
    return answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer
  } catch (error) {
    return { threw: error.message }
  }
}
const click = { type: 'click', x: 784, y: 490, button: 'left', count: 1 }
const state = async (part, logged) => {
  const page = await desktop.page(part)
  say('   card', { state: page.state, inUse: page.inUse, notice: page.notice, message: page.message })
  say('   record.stopped / portal sessions', `${desktop.record()?.stopped} / ${desktop.sessions()}`)
  say('   extension log since the change', desktop.logs.slice(logged))
}

try {
  for (const name of changes) {
    for (const firstCall of ['view', 'click']) {
      console.log(`\n=== change: ${name}; the agent's first call after it: ${firstCall}`)
      const part = await desktop.part()
      if ((await desktop.page(part)).state !== 'allowed') await desktop.allow(part)
      await desktop.window()
      if (PREPARE[name]) { say('prepare', PREPARE[name]()); await sleep(5_000) }
      say('before: monitors', connectors())
      say('before: view', await call(() => desktop.view(part)))
      const baseline = desktop.events().length
      say('before: click', await call(() => desktop.act(part, click)))
      await sleep(1_000)
      say('   reached the window', desktop.events().slice(baseline).filter((entry) => entry.event !== 'motion'))
      const logged = desktop.logs.length
      say('change', CHANGES[name]() || '(applied, no output)')
      await sleep(5_000)
      say('after: monitors', connectors())
      say('monitors after the change', monitors().split('\n').filter((line) => /Monitor|scale|transform|Meta-|Virtual/i.test(line)).map((line) => line.trim()).join(' | '))
      await state(part, logged)
      const run = firstCall === 'view' ? () => desktop.view(part) : () => desktop.act(part, click)
      const before = desktop.events().length
      say(`1st call after the change (${firstCall})`, await call(run))
      await sleep(1_000)
      say('   reached the window', desktop.events().slice(before).filter((entry) => entry.event !== 'motion'))
      await state(part, logged)
      say('2nd call: view', await call(() => desktop.view(part)))
      const then = desktop.events().length
      say('3rd call: click', await call(() => desktop.act(part, click)))
      await sleep(1_000)
      say('   reached the window', desktop.events().slice(then).filter((entry) => entry.event !== 'motion'))
      if ((await desktop.page(part)).state === 'stopped') await part.actions.resume(desktop.ctx)
      await part.stop(desktop.ctx)
      say('restore', RESTORE[name]() || '(applied)')
      await sleep(3_000)
    }
  }
} finally {
  await desktop.remove()
}
