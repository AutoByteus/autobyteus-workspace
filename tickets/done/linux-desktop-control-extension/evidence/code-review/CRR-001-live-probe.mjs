// Run from tests/desktop-control-live/ of the extensions repository (Docker). Never against a real desktop.
import path from 'node:path'
const { testDesktop, until } = await import('./test-desktop.mjs')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const desktop = await testDesktop()
try {
  await desktop.window()
  let part = await desktop.part()
  await desktop.allow(part)
  const pid = () => desktop.sh('pgrep -f "[d]esktop_session.py" | head -1').trim()
  const stat = () => { const p = pid(); return desktop.sh(`ls /proc/${p}/fd | wc -l; grep -E "VmRSS|Threads" /proc/${p}/status | tr "\\n" " "`).trim().replace(/\n/g, ' ') }
  const click = (x, y) => ({ type: 'click', x, y, button: 'left', count: 1 })
  const last = () => desktop.events().filter((e) => e.event === 'text').at(-1)?.value
  await desktop.view(part)
  console.log('fds after 1 look:', stat())
  for (let round = 1; round <= 4; round++) {
    const t = Date.now()
    for (let i = 0; i < 25; i++) { const a = await desktop.view(part); if (a.outcome !== 'done') throw new Error(JSON.stringify(a)) }
    console.log(`fds after ${round * 25 + 1} looks:`, stat(), 'ms per look', (Date.now() - t) / 25)
  }
  const copy = (t) => desktop.sh(`printf %s '${t}' | timeout 10 wl-copy >/dev/null 2>&1; true`)
  copy('users first')
  await desktop.act(part, click(640, 196))
  for (const k of ['ü', '€', 'A', '1', '/', '你']) {
    const { answer, got } = await desktop.reaching(() => desktop.act(part, { type: 'keys', keys: k }))
    console.log('key', k, JSON.stringify(answer), JSON.stringify(got.filter((e) => e.event === 'key').map((e) => e.key)), 'field:', JSON.stringify(last()))
  }
  await desktop.act(part, { type: 'keys', keys: 'ctrl+a' }); await desktop.act(part, { type: 'keys', keys: 'backspace' })
  console.log('paste 1', JSON.stringify(await desktop.act(part, { type: 'type', text: 'one ', terminal: false })))
  console.log('clipboard', desktop.sh('timeout 5 wl-paste -n'))
  copy('users second')
  console.log('paste 2', JSON.stringify(await desktop.act(part, { type: 'type', text: 'two', terminal: false })), last())
  console.log('clipboard', desktop.sh('timeout 5 wl-paste -n'))
  await desktop.act(part, { type: 'keys', keys: 'ctrl+a' }); await desktop.act(part, { type: 'keys', keys: 'backspace' })
  const long = 'x'.repeat(9_990) + '你好'
  console.log('long', JSON.stringify(await desktop.act(part, { type: 'type', text: long, terminal: false })))
  await sleep(1500)
  console.log('long arrived', last()?.length, last() === long)
  await part.stop(desktop.ctx); await desktop.noSessions()
  console.log('clipboard after the session', desktop.sh('timeout 5 wl-paste -n'))
  console.log(desktop.logs.join('\n'))
} finally { await desktop.remove() }
process.exit(0)
