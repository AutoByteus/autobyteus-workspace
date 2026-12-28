// The paired phone again: the same storage the pairing left behind, 390x844.
import { createRequire } from 'node:module'
import { say, IP } from './vm.mjs'
const W = `${process.env.HOME}/.cache/e834-api`
const require = createRequire(`${W}/ab/autobyteus-web/package.json`)
const { chromium } = require('playwright-core')
export const node = `http://${IP.mac}:8000`
export const errors = []
export async function phone() {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
  const context = await browser.newContext({ storageState: `${W}/phone-state.json`, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', locale: 'en-US' })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', async (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`)
    if (new URL(r.url()).pathname === '/graphql') { const b = await r.json().catch(() => null); if (b?.errors) errors.push(`graphql ${r.request().postData()?.slice(0, 80)} -> ${b.errors[0].message.slice(0, 120)}`) }
  })
  await page.goto(`${node}/mobile`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(4000)
  return { browser, context, page }
}
export const text = async (page) => (await page.locator('body').innerText()).replace(/\n+/g, ' | ')
export const marks = (page) => page.evaluate(() => [...document.querySelectorAll('[data-test],[data-testid]')].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => e.getAttribute('data-test') || e.getAttribute('data-testid')).filter((v, i, a) => a.indexOf(v) === i))
export const shot = (page, name) => page.screenshot({ path: `${W}/shots/${name}.png` })
