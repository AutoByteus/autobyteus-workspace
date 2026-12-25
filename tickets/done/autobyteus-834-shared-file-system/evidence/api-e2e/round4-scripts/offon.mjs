// Turn the extension off (with the dialog) and turn it on again as soon as the card's switch lets itself be pressed.
import { attach, delay } from './desk.mjs'
const d = await attach()
const sw = d.page.getByRole('switch').first()
const state = () => sw.evaluate((b) => ({ on: b.getAttribute('aria-checked'), off: b.disabled || b.getAttribute('aria-disabled') === 'true', at: Date.now() }))
await sw.click()
const confirm = d.page.getByRole('button', { name: 'Turn off', exact: true }).last()
await confirm.waitFor({ state: 'visible', timeout: 10_000 })
const offAt = await confirm.evaluate((b) => { const at = Date.now(); b.click(); return at })
let now
for (;;) { now = await state(); if (now.on === 'false' && !now.off) break; if (now.at - offAt > 30_000) throw new Error('switch not free: ' + JSON.stringify(now)); await delay(20) }
const onAt = await sw.evaluate((b) => { const at = Date.now(); b.click(); return at })
d.say('turn off pressed', String(offAt), 'turn on pressed', String(onAt), `(${onAt - offAt} ms later)`)
await delay(3000)
await d.browser.close()
