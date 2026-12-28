// Drives the running beta.7 window over its debugging port. Argument 1: a step name; argument 2: a test id or text to click.
const { createRequire } = require('node:module')
const req = createRequire('/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/autobyteus-web/package.json')
const { chromium } = req('playwright-core')
;(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
  const pages = browser.contexts().flatMap((c) => c.pages())
  const page = pages.find((p) => !p.url().startsWith('devtools:'))
  const [shot, ...clicks] = process.argv.slice(2)
  for (const target of clicks) {
    if (target.startsWith('testid:')) await page.locator(`[data-testid="${target.slice(7)}"]`).first().click({ timeout: 20000 })
    else if (target.startsWith('text:')) await page.getByText(target.slice(5), { exact: true }).first().click({ timeout: 20000 })
    else if (target.startsWith('goto:')) await page.goto(target.slice(5))
    await page.waitForTimeout(2500)
  }
  await page.setViewportSize({ width: 1440, height: 1000 }).catch(() => {})
  await page.waitForTimeout(800)
  console.log('url:', page.url())
  await page.screenshot({ path: `/journey/out/${shot}.png` })
  console.log('text:', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 900))
  await browser.close()
})().catch((e) => { console.error(e.message.slice(0, 600)); process.exit(1) })
