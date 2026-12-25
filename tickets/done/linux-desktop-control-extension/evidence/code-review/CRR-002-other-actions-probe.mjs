// API-P02: two screens. The user shares the second one, the agent works on it, then that screen is pulled out.
// CRR-002: every other action after the shared screen is gone (from API-P02). Needs API-P01-second-monitor.py.
// Run: node CRR-002-other-actions-probe.mjs <extensions checkout> click held watch
//   watch: a maximized test window on the primary (not shared) screen logs what reaches that screen.
//   view|click: the agent's first call after the screen is gone; held|idle: a session is still open or not.
// Everything runs in the test desktop's container; nothing reaches the host's desktop.
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const [repo, firstCall, session, watch] = process.argv.slice(2)
const { testDesktop, until } = await import(path.join(repo, 'tests/desktop-control-live/test-desktop.mjs'))
const desktop = await testDesktop() // primary 1280x800
const say = (label, value) => console.log(`${new Date().toISOString().slice(11, 19)} ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
const call = async (run) => {
  try {
    const answer = await run()
    return answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer
  } catch (error) {
    return { threw: error.message }
  }
}
const pointer = () => /\[(\d+),(\d+),/.exec(desktop.shell('JSON.stringify(global.get_pointer())'))?.slice(1, 3).map(Number)
const monitorsNow = () => desktop.shell('JSON.stringify([...Array(global.display.get_n_monitors()).keys()].map(i => { const g = global.display.get_monitor_geometry(i); return [g.x, g.y, g.width, g.height] }))')
  .replace(/^\(true, '"|"'\)\s*$/g, '')
const click = (x, y) => ({ type: 'click', x, y, button: 'left', count: 1 })
try {
  const program = fs.readFileSync(new URL('../API-P01-second-monitor.py', import.meta.url)).toString('base64')
  desktop.sh(`echo ${program} | base64 -d > /tmp/monitor.py; setsid nohup python3 /tmp/monitor.py >/tmp/monitor.log 2>&1 &`)
  await sleep(5_000)
  say('screens [x, y, width, height]', monitorsNow())

  const part = await desktop.part()
  say('allow', (await part.actions.allow(desktop.ctx)).state)
  await until(() => desktop.shell("global.get_window_actors().some(a => a.meta_window.get_wm_class() === 'xdg-desktop-portal-gnome' && a.meta_window.get_frame_rect().width > 0)").includes("'true'"))
  await sleep(2_000)
  // The window's title, the SECOND screen's thumbnail, the interaction switch, Share (positions on the primary screen).
  desktop.click([640, 189], [724, 550], [896, 323], [922, 189])
  await until(async () => (await desktop.page(part)).state !== 'asking')
  say('card after the answer', (await desktop.page(part)).state)
  const onPrimary = () => desktop.events().filter((entry) => ['press', 'key', 'vscroll', 'text'].includes(entry.event))
  const testWindow = "global.get_window_actors().map(a => a.meta_window).find(w => w.get_title() === 'TEST WINDOW')"
  if (watch) {
    await desktop.window()
    desktop.shell(`${testWindow}.move_to_monitor(0)`)
    await sleep(1_500)
    say('test window is on screen number (0 = primary, not shared)', desktop.shell(`${testWindow}.get_monitor()`).trim())
    say('events on it so far', onPrimary())
  }

  say('view', await call(() => desktop.view(part)))
  say('click at picture (784, 441), the middle', await call(() => desktop.act(part, click(784, 441))))
  say('   pointer on the desktop (second screen middle is x=2240, y=540)', pointer())

  desktop.sh('pkill -f "[m]onitor.py" || true')
  await sleep(5_000)
  say('second screen pulled out; screens', monitorsNow())
  for (const action of [{ type: 'keys', keys: 'a' }, click(100, 100), { type: 'type', text: 'secret words', terminal: false }, { type: 'keys', keys: 'enter' },
    { type: 'scroll', x: 100, y: 100, direction: 'down', steps: 3 }, { type: 'drag', x: 100, y: 100, toX: 300, toY: 300 }]) {
    const before = desktop.events().length
    say(`${action.type} ${action.keys ?? ''}`, await call(() => desktop.act(part, action)))
    await sleep(700)
    say('   arrived on the never shared screen', desktop.events().slice(before).filter((e) => e.event !== 'motion').map((e) => [e.event, e.key ?? e.value ?? `${e.x},${e.y}`].join(' ')))
  }
} finally {
  await desktop.remove()
}
