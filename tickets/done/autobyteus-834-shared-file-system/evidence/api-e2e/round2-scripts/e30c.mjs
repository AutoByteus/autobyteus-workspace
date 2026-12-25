import { phone, text, marks, shot, errors } from './phone.mjs'
import { say } from './vm.mjs'
const { browser, page } = await phone()
await page.locator('button:visible').filter({ has: page.locator('span, svg') }).last().click()
await page.waitForTimeout(2000)
await page.locator('[data-testid="mobile-run-workspace-select-toggle"]').click()
await page.waitForTimeout(2000)
await shot(page, 'E30-04-folder-menu')
say('folder menu:', (await text(page)).slice(0, 500))
say('marks:', (await marks(page)).filter((m) => /workspace|folder|shared/i.test(m)))
say('errors:', errors.slice(0, 5))
await browser.close()
