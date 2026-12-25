// The card's switch: turn Shared File System off or on, the way a user does. Prints the card and any question.
import { attach, delay } from './desk.mjs'
const [label = 'toggle'] = process.argv.slice(2)
const d = await attach()
const s = d.page.locator('[data-testid="extension-toggle-page-shared-file-system"]')
const sw = d.page.getByRole('switch').first()
const pressed = await sw.evaluate((b) => { const at = Date.now(); b.click(); return at })
await delay(2500)
await d.shot(label)
d.say('pressed', String(pressed))
d.say((await d.text()).slice((await d.text()).indexOf('Optional capabilities'), (await d.text()).indexOf('NETWORK PROVIDERS')))
await d.browser.close()
