import { openApp } from './card.mjs'
import { sleep, sh, run, until, sessions } from './env.mjs'
import { answer, promptUp } from './prompt.mjs'
const data = '/home/tester/node-data/extensions/desktop-control'
const record = () => sh(`ls ${data}/data/permission.json 2>/dev/null || echo none`).trim().replace(`${data}/data/`, '')
const app = await openApp(); await app.openCardPage()
const allow = () => app.frame.getByRole('button', { name: 'Allow control', exact: true }).click()
const settled = async () => { await until('asking', async () => (await app.pageText()).includes('Waiting for your answer'), 10_000).catch(() => {}); await until('answered', async () => !(await app.pageText()).includes('Waiting for your answer'), 30_000); await sleep(800) }
const first = async () => (await app.pageText()).split(' Press Allow control. Your desktop')[0]
await allow(); await answer(null, 'cancel'); await settled()
console.log('1 after Cancel: PAGE:', await first(), '| record', record(), '| sessions', sessions(), '| window', promptUp())
await app.shot('API-E08-card-after-cancel')
await allow(); await answer('API-E08-prompt-interaction-off', 'share'); await settled()
console.log('2 after Share with interaction off: PAGE:', await first(), '| record', record(), '| sessions', sessions(), '| window', promptUp())
await app.shot('API-E08-card-incomplete')
await allow(); await answer(null, 'interaction', 'share'); await settled()
await until('allowed', async () => (await app.pageText()).startsWith('Allowed'), 30_000)
console.log('3 after Allow with interaction on: PAGE:', (await app.pageText()).slice(0, 60), '| record', record(), '| sessions', sessions())
console.log(sh(`grep -E "allow:" ${data}/extension.log | tail -3`))
await app.browser.close()
