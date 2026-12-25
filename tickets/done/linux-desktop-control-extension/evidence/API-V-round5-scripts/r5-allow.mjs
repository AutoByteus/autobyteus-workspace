import { until, sleep, deskClick, deskShot, sessions, sh, appIdentity } from './env.mjs'
import { openApp } from './card.mjs'
import { PROMPT, promptUp } from './prompt.mjs'
deskClick(PROMPT.title, PROMPT.interaction)
deskShot('API-V15-desktop-prompt-switch-on')
deskClick(PROMPT.share)
await until('prompt closed', () => !promptUp(), 30_000)
const app = await openApp(); await app.openCardPage()
await until('allowed', async () => (await app.pageText()).startsWith('Allowed'), 30_000)
console.log('PAGE:', (await app.pageText()).slice(0, 80))
console.log('CARD:', (await app.cardText()).replace(/^.*download\. /, ''))
await app.shot('API-V15-card-allowed')
await app.browser.close()
await sleep(1500)
console.log('open sessions:', sessions())
console.log(appIdentity())
