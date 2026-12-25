// API-P06: two screens. The user shares the first one, the agent works on it, then he moves it to the other side.
// Run: node API-P06-rearranged-screens-probe.mjs <extensions checkout> <click|view>
//   click|view: the agent's first call after the screens were rearranged.
// Everything runs in the test desktop's container; nothing reaches the host's desktop.
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const [repo, firstCall] = process.argv.slice(2)
const { testDesktop, until } = await import(path.join(repo, 'tests/desktop-control-live/test-desktop.mjs'))
const desktop = await testDesktop() // first screen 1280x800; plugScreen() adds 1920x1080 to its right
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
const screensNow = () => /\[\[.*\]\]/.exec(desktop.shell('JSON.stringify([...Array(global.display.get_n_monitors()).keys()].map(i => { const g = global.display.get_monitor_geometry(i); return [g.x, g.y, g.width, g.height] }))'))?.[0]
const click = (x, y) => ({ type: 'click', x, y, button: 'left', count: 1 })
const testWindow = "global.get_window_actors().map(a => a.meta_window).find(w => w.get_title() === 'TEST WINDOW')"
const presses = () => desktop.events().filter((entry) => entry.event === 'press')
try {
  await desktop.plugScreen()
  say('screens [x, y, width, height]', screensNow())
  const part = await desktop.part()
  say('allow', (await part.actions.allow(desktop.ctx)).state)
  // The window's title, the FIRST screen's picture, the interaction switch, Share.
  await until(() => desktop.shell("global.get_window_actors().some(a => a.meta_window.get_wm_class() === 'xdg-desktop-portal-gnome' && a.meta_window.get_frame_rect().width > 0)").includes("'true'"))
  await sleep(1_500)
  desktop.click([640, 189], [556, 550], [896, 323], [922, 189])
  await until(async () => (await desktop.page(part)).state !== 'asking')
  say('card after the answer', (await desktop.page(part)).state)

  await desktop.window()
  desktop.shell(`${testWindow}.move_to_monitor(0)`)
  await sleep(1_500)
  say('test window is on screen number', desktop.shell(`${testWindow}.get_monitor()`).trim())
  say('view', await call(() => desktop.view(part)))
  // The button: top centre of the maximized window on the shared screen.
  let before = presses().length
  say('click the button at picture (640, 108)', await call(() => desktop.act(part, click(640, 108))))
  await sleep(1_000)
  say('   presses reaching the window', presses().slice(before).map((e) => [e.x, e.y]))
  say('   pointer on the desktop', pointer())

  const connectors = desktop.sh('gdctl show 2>&1').match(/Monitor (\S+) \(/g)?.map((m) => m.split(' ')[1])
  say('connectors', connectors)
  const [first, second] = connectors
  desktop.sh(`gdctl set -L -M ${second} -x 0 -y 0 -L -p -M ${first} -x 1920 -y 0`)
  await sleep(4_000)
  say('rearranged: screens [x, y, width, height]', screensNow())
  say('test window is on screen number', desktop.shell(`${testWindow}.get_monitor()`).trim())
  say('portal sessions of the extension', desktop.sessions())

  const logged = desktop.logs.length
  before = presses().length
  say(`1st call after the rearrangement (${firstCall})`, await call(firstCall === 'view' ? () => desktop.view(part) : () => desktop.act(part, click(640, 108))))
  await sleep(1_000)
  say('   presses reaching the window', presses().slice(before).map((e) => [e.x, e.y]))
  say('   pointer on the desktop (shared screen is now x 1920 to 3199)', pointer())
  say('2nd call: view', await call(() => desktop.view(part)))
  say('3rd call: view', await call(() => desktop.view(part)))
  before = presses().length
  say('4th call: click the button at picture (640, 108)', await call(() => desktop.act(part, click(640, 108))))
  await sleep(1_000)
  say('   presses reaching the window', presses().slice(before).map((e) => [e.x, e.y]))
  say('   pointer on the desktop', pointer())
  say('extension log since the rearrangement', desktop.logs.slice(logged))
  say('card', (await desktop.page(part)).state)
} finally {
  await desktop.remove()
}
