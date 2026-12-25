// Headless Chrome on the real web client, with a stand-in for the desktop shell as the extensions probe does.
import { createRequire } from 'node:module'
import { credential, CORE, FRONT_URL, NODE_URL, OUT, sleep, until } from './env.mjs'
const require = createRequire(`${CORE}/autobyteus-web/package.json`)
const { chromium } = require('playwright-core')
const LOOPBACK = /^(?:https?|wss?):\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\//
export const openApp = async ({ locale = 'en' } = {}) => {
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-dev-shm-usage'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US' })
  await context.setExtraHTTPHeaders({ authorization: `Bearer ${credential}` })
  await context.route((url) => !LOOPBACK.test(url.href), (route) => { const headers = { ...route.request().headers() }; delete headers.authorization; return route.fallback({ headers }) })
  await context.addInitScript(({ mode, nodeUrl }) => {
    if (window !== window.top) return
    localStorage.setItem('autobyteus.localization.preference-mode', mode)
    const now = new Date().toISOString()
    const known = {
      getNodeRegistrySnapshot: async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Embedded Node', baseUrl: nodeUrl, nodeType: 'embedded', createdAt: now, updatedAt: now }] }),
      getWindowContext: async () => ({ windowId: 1, entryId: 'embedded-local' }),
      checkServerHealth: async () => ({ status: 'ok' }),
      getServerStatus: async () => ({ status: 'running', baseUrl: nodeUrl, urls: {} }),
      getNodeAccessStates: async () => ({ 'embedded-local': 'connected' }),
      getAppLocale: async () => mode,
    }
    window.electronAPI = new Proxy(known, { get: (t, k) => (k in t ? t[k] : (k.startsWith('on') ? () => () => undefined : async () => undefined)) })
  }, { mode: locale, nodeUrl: NODE_URL })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${FRONT_URL}/settings?section=extensions`, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-testid="extension-card-desktop-control"]').waitFor({ state: 'visible', timeout: 180_000 })
  const card = page.locator('[data-testid="extension-card-desktop-control"]')
  const frame = page.frameLocator('[data-testid="extension-page-desktop-control"] iframe')
  return {
    browser, context, page, errors, card, frame,
    cardText: async () => (await card.innerText()).replace(/\s+/g, ' ').trim(),
    pageText: async () => (await frame.locator('#root').innerText()).replace(/\s+/g, ' ').trim(),
    openCardPage: async () => {
      if (!(await page.locator('[data-testid="extension-page-desktop-control"] iframe').count())) await page.locator('[data-testid="extension-toggle-page-desktop-control"]').click()
      await until('card page', async () => (await frame.locator('#root').innerText()).trim() !== '' && !(await frame.locator('#root').innerText()).includes('Loading'))
    },
    shot: async (name) => { await sleep(600); await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }) },
  }
}
