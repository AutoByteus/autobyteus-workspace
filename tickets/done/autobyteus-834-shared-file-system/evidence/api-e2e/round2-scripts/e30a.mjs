// E30: a phone pairs with the Mac node the way the desktop's phone screen offers it (its pairing link), then looks at
// the chat's workspace menu. The phone is headless Chrome at 390x844 with a phone user agent and nothing added to its
// requests: what it may do is what its own phone credential allows.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { say, sh, IP } from './vm.mjs'
const W = `${process.env.HOME}/.cache/e834-api`
const require = createRequire(`${W}/ab/autobyteus-web/package.json`)
const { chromium } = require('playwright-core')
const node = `http://${IP.mac}:8000`
const owner = (url, body) => JSON.parse(sh('mac', `curl -s -m 30 -H @$HOME/j/auth -H 'content-type: application/json' --data-binary @- http://127.0.0.1:8000${url}`, JSON.stringify(body)).out)
say('phone access on:', sh('mac', `curl -s -m 30 -X PUT -H @$HOME/j/auth -H 'content-type: application/json' --data '{"phoneAccessEnabled":true}' http://127.0.0.1:8000/rest/remote-access/settings`).out.slice(0, 200))
const session = owner('/rest/remote-access/pairing-sessions', { serverBaseUrl: node, serverName: 'mac', connectionWay: 'local_network', trustedPrivateHttpAcknowledged: true })
if (!session.qrText) throw new Error(`no pairing code: ${JSON.stringify(session).slice(0, 300)}`)
say('the node made a pairing code; link path:', new URL(session.qrText).pathname)
export const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', locale: 'en-US' })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`) })
await page.goto(session.qrText, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3000)
await page.screenshot({ path: `${W}/shots/E30-01-pairing.png` })
const buttons = await page.locator('button:visible').allInnerTexts()
say('pairing screen buttons:', buttons)
await page.locator('[data-testid="mobile-pairing-bootstrap"] button:visible').filter({ hasText: /pair|connect/i }).first().click()
await page.waitForTimeout(6000)
await page.screenshot({ path: `${W}/shots/E30-02-paired.png` })
say('after pairing:', (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 500))
say('devices on the node:', JSON.parse(sh('mac', "curl -s -m 30 -H @$HOME/j/auth http://127.0.0.1:8000/rest/remote-access/devices").out).devices.length)
say('errors:', errors.slice(0, 6))
await context.storageState({ path: `${W}/phone-state.json` })
await browser.close()
