import { attach, delay, sharePage } from './desk.mjs'
const locale = process.argv[2] ?? 'en'
const d = await attach()
if (locale !== 'keep') {
  await d.page.evaluate((mode) => localStorage.setItem('autobyteus.localization.preference-mode', mode), locale)
  await d.page.reload(); await delay(5000)
  if (!/#\/settings/.test(d.page.url())) { await d.page.getByText(locale === 'zh-CN' ? '设置' : 'Settings', { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await delay(800) }
  await d.page.getByText(locale === 'zh-CN' ? '扩展' : 'Extensions', { exact: true }).first().click(); await delay(1500)
}
let f
const find = async () => { for (const x of d.page.frames()) if (x !== d.page.mainFrame() && (await x.locator('#share').count().catch(() => 0))) return x }
f = await find()
if (!f) { await d.page.locator('[data-testid="extension-toggle-page-shared-file-system"]').click(); for (let i = 0; i < 100 && !f; i++) { await delay(200); f = await find() } }
await delay(1500)
const msg = async (id) => ((await f.locator(id).isVisible()) ? (await f.locator(id).innerText()).replace(/\s+/g, ' ') : '-')
const tries = [['netcase', '/Users/admin/j/smbmnt/project'], ['netcase', '/Users/admin/j/nfsmnt/project'], ['netcase', '/Users/admin/link-to-smb'], ['netcase', '/Users/admin/j/smbmnt'], ['projects', '/Users/admin/j/nfsmnt/project']]
let n = 0
for (const [name, folder] of tries) {
  await f.locator('#name').fill(name); await f.locator('#folder').fill(folder); await delay(600)
  await f.locator('#share').click(); await delay(2500)
  d.say(JSON.stringify(name), folder, '| name:', await msg('#name-msg'), '| folder:', await msg('#folder-msg'), '| failed:', await msg('#share-failed'))
  await d.shot(`R3-E44-${locale}-${++n}`)
}
await d.browser.close()
