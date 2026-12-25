import { phone, text, shot, errors } from './phone.mjs'
import { say, must, shares, until } from './vm.mjs'
const link = (word) => must('office', `sudo ip link set enp0s1 ${word}`)
link('down')
try {
  await until('the Mac sees it is gone', () => shares('mac').find((s) => s.name === 'projects')?.state !== 'connected', 60_000, 2000)
  say('the Mac says:', shares('mac').map((s) => `${s.name}:${s.state}`))
  const { browser, page } = await phone()
  const id = (t) => page.locator(`[data-testid="${t}"]`)
  await page.locator('button:visible').filter({ has: page.locator('span, svg') }).last().click(); await page.waitForTimeout(2500)
  say('new run sheet:', (await text(page)).slice(0, 200))
  if (!/Folder \| projects/.test(await text(page))) { await id('mobile-run-workspace-select-toggle').click(); await page.waitForTimeout(800); await page.locator('[data-testid="mobile-run-workspace-select-option"]').filter({ hasText: '/Volumes/autobyteus-files/projects' }).click() }
  if (!/Claude Agent SDK/.test(await text(page))) { await id('mobile-run-runtime-select-toggle').click(); await page.waitForTimeout(1000); await page.locator('[data-testid="mobile-run-runtime-select-option"]').filter({ hasText: /Claude/ }).click(); await page.waitForTimeout(3000) }
  if (!/claude-haiku/.test(await text(page))) { await id('mobile-run-model-select-toggle').click(); await page.waitForTimeout(2500); await page.locator('[data-testid="mobile-run-model-select-option"]').filter({ hasText: /haiku/i }).first().click(); await page.waitForTimeout(1500) }
  await id('mobile-run-launch').click(); await page.waitForTimeout(5000)
  if (await page.locator('textarea').count()) {
    await page.locator('textarea').first().fill('Say hello.')
    await page.locator('button[aria-label="Send message"]').first().click(); await page.waitForTimeout(12000)
  }
  await shot(page, 'E30-09-storage-off')
  say('on the phone:', (await text(page)).slice(-420))
  say('errors:', errors.slice(0, 6))
  await browser.close()
} finally {
  link('up')
}
await until('connected again', () => shares('mac').find((s) => s.name === 'projects')?.state === 'connected', 90_000, 1000)
say('after the return the Mac says:', shares('mac').map((s) => `${s.name}:${s.state}`))
