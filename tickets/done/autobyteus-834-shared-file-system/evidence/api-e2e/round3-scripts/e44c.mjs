import { attach, delay, sharePage, bodyOf } from './desk.mjs'
const d = await attach()
await d.page.evaluate(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'))
await d.page.reload(); await delay(5000)
if (!/#\/settings/.test(d.page.url())) await d.page.getByText('Settings', { exact: true }).first().click({ timeout: 5000 }).catch(() => {})
await delay(800); await d.page.getByText('Extensions', { exact: true }).first().click(); await delay(1500)
const find = async () => { for (const x of d.page.frames()) if (x !== d.page.mainFrame() && (await x.locator('#share').count().catch(() => 0))) return x }
let f = await find()
if (!f) { await d.page.locator('[data-testid="extension-toggle-page-shared-file-system"]').click(); for (let i = 0; i < 100 && !f; i++) { await delay(200); f = await find() } }
await delay(1500)
await f.locator('#name').fill('imagecase'); await f.locator('#folder').fill('/Volumes/e834vol/project'); await delay(600); await f.locator('#share').click()
for (let i = 0; i < 40; i++) { await delay(500); if ((await f.locator('[data-act="askStop"], [data-act="stop"]').count()) > 0) break }
d.say((await bodyOf(f)).split('\n').slice(0, 14)); await d.shot('R3-E44-en-control-shared')
await f.locator('[data-act="askStop"]').click(); await delay(800); await f.locator('[data-act="stop"]').first().click(); await delay(3000)
d.say((await bodyOf(f)).split('\n').slice(0, 10))
await d.browser.close()
