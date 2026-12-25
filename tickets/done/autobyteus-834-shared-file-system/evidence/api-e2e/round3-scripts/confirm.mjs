// Press the confirming button of the dialog on screen and print the card while it settles.
import { attach, delay } from './desk.mjs'
const [name = 'Turn off', label = 'confirm', wait = '6000'] = process.argv.slice(2)
const d = await attach()
const pressed = await d.page.getByRole('button', { name, exact: true }).last().evaluate((b) => { const at = Date.now(); b.click(); return at })
await delay(Number(wait))
await d.shot(label)
const t = await d.text()
d.say('pressed', String(pressed))
d.say(t.slice(t.indexOf('Shared File System\n'), t.indexOf('NETWORK PROVIDERS')))
await d.browser.close()
