// The chat page, driven as the project's own live chat probe drives it (tests/e2e/composer/chat-entry-live-probe.mjs).
import { WEB, shot } from './page.mjs'
const sel = (t) => `[data-test="${t}"]`
const RUN = '[data-testid="agent-workspace-surface"]'
export async function newChat(page) {
  await page.goto(`${WEB}/chat`, { waitUntil: 'domcontentloaded' })
  await page.locator(sel('chat-new')).waitFor({ timeout: 120_000 })
}
export async function pickModel(page, runtime, model) {
  await page.locator(sel('chat-model-trigger')).click()
  const list = page.locator(sel(`chat-model-list-${runtime}`)), row = page.locator(sel(`chat-runtime-${runtime}`))
  for (let i = 0; i < 6 && !(await list.isVisible().catch(() => false)); i += 1) {
    await row.hover().catch(() => {}); await page.waitForTimeout(400)
    if (!(await list.isVisible().catch(() => false))) { await row.click().catch(() => {}); await page.waitForTimeout(700) }
  }
  const option = list.locator(sel(`chat-model-option-${model}`))
  await option.waitFor({ timeout: 120_000 })
  const rowBox = await row.boundingBox().catch(() => null), listBox = await list.boundingBox().catch(() => null)
  if (rowBox && listBox && listBox.x > rowBox.x) await page.mouse.move(listBox.x + 12, Math.min(Math.max(rowBox.y + rowBox.height / 2, listBox.y + 6), listBox.y + listBox.height - 6), { steps: 5 })
  await option.click()
  return (await page.locator(sel('chat-model-trigger')).innerText()).trim()
}
/** Opens the workspace menu and returns the Shared File System group's lines; `choose` picks that share. */
export async function sharedGroup(page, choose = null) {
  await page.locator(sel('chat-workspace-trigger')).click()
  await page.locator(sel('chat-workspace-menu')).waitFor({ timeout: 30_000 })
  await page.waitForTimeout(1500)
  const lines = (await page.locator(sel('chat-workspace-menu')).innerText()).replace(/\n+/g, ' | ')
  if (choose) {
    // Offered in the share group until it is one of the workspaces; from then on under Your workspaces (UI spec).
    const shared = page.locator(sel(`chat-workspace-shared-${choose}`))
    if (await shared.count()) await shared.click()
    else await page.locator('[data-test^="chat-workspace-option-"]').filter({ hasText: `/Volumes/autobyteus-files/${choose}` }).first().click()
  }
  return lines
}
export async function autoApprove(page) {
  const toggle = page.locator(sel('chat-approval-toggle'))
  const before = (await toggle.innerText()).trim()
  if (!/auto/i.test(before)) await toggle.click().catch(() => {})
  return (await toggle.innerText()).trim()
}
export async function sendNew(page, text) {
  await page.locator(`${sel('chat-composer')} textarea`).first().fill(text)
  await page.locator(sel('chat-primary-action')).first().click()
}
export const status = async (page) => (await page.locator(`${RUN} [title^="Agent Status:"]`).first().innerText().catch(() => '?')).trim()
export async function sendRun(page, text) {
  await page.locator(`${RUN} textarea`).first().fill(text)
  await page.locator(`${RUN} button[aria-label="Send message"]`).first().click()
}
export const surface = async (page) => (await page.locator(RUN).innerText().catch(() => page.locator('body').innerText())).replace(/\n{2,}/g, '\n')
/** Waits until the agent is idle again after working (or `marker` shows), at most `ms`. Returns the seconds it took. */
export async function turnDone(page, ms = 180_000) {
  const start = Date.now()
  let worked = false
  while (Date.now() - start < ms) {
    const s = await status(page)
    if (/running|thinking|working|executing|analyz|initializ|processing|responding|queued|starting/i.test(s)) worked = true
    if (worked && /idle|error|offline|stopped/i.test(s)) return (Date.now() - start) / 1000
    if (!worked && Date.now() - start > 20_000 && /idle|error/i.test(s)) return (Date.now() - start) / 1000
    await page.waitForTimeout(500)
  }
  return -1
}
export { shot }
