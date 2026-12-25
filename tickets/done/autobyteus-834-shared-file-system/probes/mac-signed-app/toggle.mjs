// the card's switch, with macOS-independent timing: press, confirm when asked, wait for the card to settle
import { attach, delay, sharePage, bodyOf } from './desk.mjs'
const d = await attach(); await sharePage(d).catch(() => {})
const sw = d.page.getByRole('switch').first()
await sw.click(); await delay(600)
const dialog = d.page.getByRole('button', { name: 'Turn off', exact: true })
if (await dialog.count()) { await dialog.last().click() }
const t0 = Date.now(); d.say('pressed')
let last = ''
for (; Date.now() - t0 < Number(process.argv[2] ?? 12) * 1000; await delay(100)) {
  const now = `${await sw.getAttribute('aria-checked')} disabled=${await sw.isDisabled()}`
  if (now !== last) d.say(last = now)
}
await d.shot('toggle'); await d.browser.close()
