// API-P03 (an X11 application on XWayland) and API-P04 (a real terminal, Ptyxis): typing through the real extension.
// Run: node API-P03-P04-probe.mjs <extensions checkout> <scratch>. Everything runs in the test desktop's container.
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { loadTestDesktop } from './API-P03-P05-desktop.mjs'

const [repo, scratch] = process.argv.slice(2)
const { testDesktop, until } = await loadTestDesktop({ repo, scratch })
const desktop = await testDesktop()
const say = (label, value) => console.log(`${new Date().toISOString().slice(11, 19)} ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
const call = async (run) => { try { const answer = await run(); return answer.picture ? { picture: `${answer.picture.width}x${answer.picture.height}` } : answer } catch (error) { return { threw: error.message } } }
const clientTypes = () => desktop.shell("JSON.stringify(global.get_window_actors().map(a => [a.meta_window.get_title(), a.meta_window.get_client_type() === 1 ? 'x11' : 'wayland']))").trim()
const lastText = () => desktop.events().filter((entry) => entry.event === 'text').at(-1)?.value ?? ''
try {
  const part = await desktop.part()
  await desktop.allow(part)
  const type = (text, terminal = false) => call(() => desktop.act(part, { type: 'type', text, terminal }))
  const keys = (names) => call(() => desktop.act(part, { type: 'keys', keys: names }))
  const click = (x, y) => call(() => desktop.act(part, { type: 'click', x, y, button: 'left', count: 1 }))

  console.log('\n=== API-P03: a window of an X11 application')
  desktop.sh('rm -f /tmp/window.log; (XAUTHORITY="$(ls /run/user/1500/.mutter-Xwaylandauth.* | head -1)" DISPLAY=:0 GDK_BACKEND=x11 setsid nohup python3 /test/window.py >/tmp/window.out 2>&1 &)')
  await until(() => desktop.events().some((entry) => entry.event === 'window'), 90_000)
  await sleep(2_000)
  say('windows [title, protocol]', clientTypes())
  say('view', await call(() => desktop.view(part)))
  say('click the text field', await click(640, 196))
  const words = 'Grüße: äöü ÄÖÜ ß € 你好，世界 — 🙂'
  say('type', await type(words))
  await sleep(1_500)
  say('the X11 field holds', lastText())
  say('exact', lastText() === words)
  say('keys ctrl+a', await keys('ctrl+a'))
  const long = Array.from({ length: 1000 }, (_, index) => `${index} äöü€你好 `).join('')
  say(`type ${long.length} characters`, await type(long))
  await sleep(4_000)
  say('the X11 field holds (length, exact)', [lastText().length, lastText() === long])
  desktop.sh('pkill -f "[w]indow.py" || true')
  await sleep(2_000)

  console.log('\n=== API-P04: Ptyxis, a real terminal')
  desktop.sh("(WAYLAND_DISPLAY=wayland-0 setsid nohup ptyxis --standalone -- sh -c 'cat > /tmp/typed.txt; touch /tmp/typed.done; sleep 600' >/tmp/ptyxis.out 2>&1 &)")
  await until(() => clientTypes().includes('wayland') && desktop.sh('test -f /tmp/typed.txt && echo yes || true').trim() === 'yes', 90_000)
  await sleep(3_000)
  say('windows [title, protocol]', clientTypes())
  say('view', await call(() => desktop.view(part)))
  const lines = 'echo "äöü ß € 你好" && ls -l\nsecond line, with $HOME and `ticks`\n'
  say('type with terminal: true', await type(lines, true))
  await sleep(1_500)
  say('type with terminal: false (Ctrl+V is not paste in a terminal)', await type('must not count as typed', false))
  await sleep(1_500)
  // The refused paste left the terminal's own Ctrl+V behind ("take the next key literally"): Return is taken as a
  // character, Ctrl+U then clears that line, and Ctrl+D at the start of a line ends the program.
  say('keys Return', await keys('Return'))
  say('keys ctrl+u', await keys('ctrl+u'))
  say('keys ctrl+d', await keys('ctrl+d'))
  await until(() => desktop.sh('test -f /tmp/typed.done && echo yes || true').trim() === 'yes', 20_000).catch(() => say('cat did not end', 'see what it received'))
  say('the program ended on ctrl+d', desktop.sh('test -f /tmp/typed.done && echo yes || true').trim() === 'yes')
  const typed = desktop.sh('cat /tmp/typed.txt')
  say('the terminal program received', JSON.stringify(typed))
  say('exactly the two typed lines, nothing from the refused paste', typed === lines)
} finally {
  await desktop.remove()
}
