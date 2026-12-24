import { phone, text, marks, shot, errors } from './phone.mjs'
import { say } from './vm.mjs'
const { browser, page } = await phone()
await page.locator('button:visible').filter({ has: page.locator('span, svg') }).last().click()
await page.waitForTimeout(2500)
await shot(page, 'E30-03-new-chat')
say('screen:', (await text(page)).slice(0, 400))
say('marks:', await marks(page))
say('errors:', errors.slice(0, 5))
await browser.close()
