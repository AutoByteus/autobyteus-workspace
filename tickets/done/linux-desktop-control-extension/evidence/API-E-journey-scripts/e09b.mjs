import { sh, until, testWindow, events } from './env.mjs'
import { openApp } from './card.mjs'
const app = await openApp(); await app.openCardPage()
console.log('PAGE before:', (await app.pageText()).slice(0, 40))
await app.frame.getByRole('button', { name: 'Check again', exact: true }).click()
await until('allowed', async () => (await app.pageText()).startsWith('Allowed'), 30_000)
await new Promise((r) => setTimeout(r, 5000))
console.log('PAGE after Check again:', (await app.pageText()).slice(0, 60), '| CARD:', (await app.cardText()).replace(/^.*download\. /, ''))
await app.shot('API-E09-card-after-check-again'); await app.browser.close()
const zh = await openApp({ locale: 'zh-CN' }); await zh.openCardPage()
console.log('zh-CN PAGE:', await zh.pageText()); await zh.shot('API-E09-card-allowed-zh-CN'); await zh.browser.close()
