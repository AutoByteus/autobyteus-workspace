// Headless Chrome on the real web client (dev server on the host), with a stand-in for the desktop shell as the extensions probe does.
import { createRequire } from 'node:module'
import { credential, CORE, FRONT_URL, NODE_URL, OUT, sleep } from './env.mjs'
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
  const flat = (t) => t.replace(/\s+/g, ' ').trim()
  return {
    browser, context, page, errors,
    go: (p) => page.goto(`${FRONT_URL}${p}`, { waitUntil: 'domcontentloaded', timeout: 240_000 }),
    text: async (selector) => flat(await page.locator(selector).first().innerText()),
    shot: async (name) => { await sleep(1_200); await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }) },
  }
}
