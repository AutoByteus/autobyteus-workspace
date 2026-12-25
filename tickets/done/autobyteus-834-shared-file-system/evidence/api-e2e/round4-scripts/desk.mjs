// The signed desktop app's own window, over its debugging port (tunnelled). Nothing of the app is replaced.
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/package.json')
const { chromium } = require('playwright-core')
export { delay }
export async function attach() {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
  const page = browser.contexts()[0].pages().find((p) => p.url().includes('app.asar'))
  // The window's own credential for its own node, kept in memory only and never printed.
  let headers
  page.on('request', (request) => { if (request.url().startsWith('http://127.0.0.1:29695/')) request.allHeaders().then((all) => { if (all.authorization) headers = { authorization: all.authorization } }).catch(() => {}) })
  const gql = async (query, variables) => {
    for (let i = 0; i < 100 && !headers; i++) await delay(100)
    if (!headers) throw new Error('no request of the window seen yet')
    const answer = await (await page.evaluate(async ({ headers, body }) => (await fetch('http://127.0.0.1:29695/graphql', { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body })).text(), { headers, body: JSON.stringify({ query, variables }) }))
    const json = JSON.parse(answer)
    if (json.errors?.length) throw new Error(JSON.stringify(json.errors).slice(0, 500))
    return json.data
  }
  const shot = (name) => page.screenshot({ path: `${process.env.HOME}/.cache/e834-api/shots/${name}.png` })
  const text = async () => (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n')
  return { browser, page, gql, shot, text, say: (...p) => console.log(new Date().toISOString().slice(11, 23), ...p.map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))) }
}
// Settings → Extensions → the extension's own page (a sandboxed frame), opened freshly after attaching.
export async function sharePage(d) {
  await d.page.getByText('Settings', { exact: true }).click().catch(() => {}); await delay(700)
  await d.page.getByText('Updates', { exact: true }).click(); await delay(500)
  await d.page.getByText('Extensions', { exact: true }).first().click(); await delay(1200)
  const open = async () => { for (const frame of d.page.frames()) if (frame !== d.page.mainFrame() && (await frame.locator('#share').count().catch(() => 0))) return frame }
  let found = await open()
  if (!found) await d.page.locator('[data-testid="extension-toggle-page-shared-file-system"]').click()
  for (let i = 0; i < 100 && !found; i++) { await delay(200); found = await open() }
  if (!found) throw new Error('no share page')
  await delay(1200)
  return found
}
export const bodyOf = async (frame) => (await frame.locator('body').innerText()).replace(/\n{2,}/g, '\n')
