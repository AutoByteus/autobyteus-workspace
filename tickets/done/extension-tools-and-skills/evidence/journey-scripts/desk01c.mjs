// DESK-01 (c): the desktop is released after two idle minutes; Forget on the extension's page, then Allow again.
import fs from 'node:fs'; import path from 'node:path'
import { J, OUT, sleep, sessions, deskClick, deskShot, promptUp, until } from './env.mjs'
import { openApp } from './ui.mjs'
import { tell } from './talk.mjs'
const { runId } = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
const report = {}
const told = (r, id) => r.received.replace(`CASE:${id} go`, '').replace(/\{"content".*$/gm, '').trim().slice(0, 700)
const step = async (id, steps = [{ look: true }]) => { const r = await tell(runId, id, steps); report[id] = { result: r.results[0]?.slice(0, 260) ?? null, told: told(r, id), sessions: sessions() }; console.log(id, JSON.stringify(report[id])) }
const app = await openApp({ locale: 'en' })
const { page } = app
const card = page.locator('[data-testid="extension-card-desktop-control"]')
const frame = page.frameLocator('[data-testid="extension-page-desktop-control"] iframe')
const cardText = () => app.text('[data-testid="extension-card-desktop-control"]')
const pageText = async () => (await frame.locator('#root').innerText()).replace(/\s+/g, ' ').trim()
const openPage = async () => {
  await app.go('/settings?section=extensions')
  await card.waitFor({ state: 'visible', timeout: 240_000 }); await sleep(2_000)
  if (!(await page.locator('[data-testid="extension-page-desktop-control"] iframe').count())) await page.locator('[data-testid="extension-toggle-page-desktop-control"]').click()
  await until('card page', async () => (await pageText()).length > 0 && !(await pageText()).includes('Loading'))
}
const t0 = Date.now()
await until('idle release', () => sessions() === 0, 200_000)
report.idleReleaseAfterSeconds = Math.round((Date.now() - t0) / 1000)
await openPage()
await frame.getByRole('button', { name: 'Forget permission' }).click()
await until('forgotten', async () => (await pageText()).includes('Allow control'), 30_000); await sleep(2_000)
report.pageAfterForget = await pageText(); report.cardAfterForget = await cardText(); report.sessionsForgot = sessions()
await step('DESK-G')
await frame.getByRole('button', { name: 'Allow control' }).click()
await until('the permission prompt', promptUp, 60_000)
await sleep(2_500)
deskShot('DESK-01-prompt-new')
report.pageErrors = app.errors
await app.browser.close()
fs.writeFileSync(path.join(OUT, 'DESK-01c.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
