// The app's page in headless Chrome, served by my Nuxt dev server (its proxy adds the node credential). The stand-in for
// the desktop shell is the one the project's own extensions probe uses: the window is its node's own window.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const W = `${process.env.HOME}/.cache/e834-api`
const require = createRequire(`${W}/ab/autobyteus-web/package.json`)
const { chromium } = require('playwright-core')
export const WEB = 'http://127.0.0.1:3841'
const at = (vm) => { try { return `http://${readFileSync(`${W}/ip-${vm}`, 'utf8').trim()}:8000` } catch { return 'http://127.0.0.1:1' } }
export const NODE = { office: ['e834-a', at('e834-a')], laptop: ['e834-b', at('e834-b')], study: ['e834-c', at('e834-c')], mac: ['e834-m', at('e834-m')] }
export const errors = []
export async function open({ node = 'office', locale = 'en', width = 1440, height = 900 } = {}) {
  const [vm, nodeUrl] = NODE[node]
  const credential = readFileSync(`${W}/cred-${vm}`, 'utf8').trim()
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
  const context = await browser.newContext({ viewport: { width, height }, locale: locale === 'zh-CN' ? 'zh-CN' : 'en-US' })
  // As the desktop's main process does: the node's credential on every request to that node, and nowhere else.
  await context.setExtraHTTPHeaders({ authorization: `Bearer ${credential}` })
  await context.route((url) => url.host !== new URL(nodeUrl).host, (route) => { const headers = { ...route.request().headers() }; delete headers.authorization; return route.fallback({ headers }) })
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
    window.electronAPI = new Proxy(known, { get: (target, key) => (key in target ? target[key] : (key.startsWith('on') ? () => () => undefined : async () => undefined)) })
  }, { mode: locale, nodeUrl })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().slice(0, 200)}`) })
  return { browser, context, page }
}
export const shot = (page, name) => page.screenshot({ path: `${W}/shots/${name}.png` })
export async function extensions(page) {
  await page.goto(`${WEB}/settings?section=extensions`, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-testid="extension-card-shared-file-system"]').waitFor({ state: 'visible', timeout: 120_000 })
}
export const card = async (page) => (await page.locator('[data-testid="extension-card-shared-file-system"]').innerText()).replace(/\s+/g, ' ').trim()
export async function sharePage(page) {
  const toggle = page.locator('[data-testid="extension-toggle-page-shared-file-system"]')
  if (!(await page.locator('[data-testid="extension-page-shared-file-system"] iframe').count())) await toggle.click()
  const frame = page.frameLocator('[data-testid="extension-page-shared-file-system"] iframe')
  await frame.locator('#main').waitFor({ state: 'visible', timeout: 60_000 })
  return frame
}
export const frameText = async (frame) => (await frame.locator('body').innerText()).replace(/\n+/g, ' | ')
