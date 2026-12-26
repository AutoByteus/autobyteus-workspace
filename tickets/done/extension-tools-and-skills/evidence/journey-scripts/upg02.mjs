// UPG-02: what the person sees with Desktop Control 1.0.0 on this build (card, its page, the operator's pages). Reads only.
import fs from 'node:fs'; import path from 'node:path'
import { J, OUT, sleep, gql } from './env.mjs'
import { openApp } from './ui.mjs'
const { definitionId } = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
const report = {}
for (const locale of ['en', 'zh-CN']) {
  const app = await openApp({ locale })
  const { page } = app
  await app.go('/settings?section=extensions')
  const card = page.locator('[data-testid="extension-card-desktop-control"]')
  await card.waitFor({ state: 'visible', timeout: 240_000 })
  await sleep(3_000)
  report[`${locale}:card`] = await app.text('[data-testid="extension-card-desktop-control"]')
  await app.shot(`UPG-02-card-${locale}`)
  if (locale === 'en') {
    const toggle = page.locator('[data-testid="extension-toggle-page-desktop-control"]')
    if (await toggle.count()) {
      if (!(await page.locator('[data-testid="extension-page-desktop-control"] iframe').count())) await toggle.click()
      const root = page.frameLocator('[data-testid="extension-page-desktop-control"] iframe').locator('#root')
      await root.waitFor({ timeout: 60_000 }); await sleep(4_000)
      report['en:cardPage'] = (await root.innerText()).replace(/\s+/g, ' ').trim()
      await app.shot('UPG-02-card-page-en')
    } else report['en:cardPage'] = 'no page toggle'
  }
  await app.go(`/agents?view=detail&id=${definitionId}`)
  await page.getByText('Computer Use Operator').first().waitFor({ timeout: 240_000 }); await sleep(3_000)
  report[`${locale}:detail`] = await app.text('main')
  await app.shot(`UPG-02-operator-detail-${locale}`)
  await app.go(`/agents?view=edit&id=${definitionId}`)
  await page.locator('input[type="text"]').first().waitFor({ timeout: 240_000 }); await sleep(4_000)
  report[`${locale}:edit`] = await app.text('main')
  report[`${locale}:editExtensionChecks`] = await page.locator('[id^="agent-extension-check-"]').evaluateAll((els) => els.map((e) => ({ id: e.id, checked: e.checked, disabled: e.disabled })))
  await app.shot(`UPG-02-operator-edit-${locale}`)
  report[`${locale}:pageErrors`] = app.errors
  await app.browser.close()
}
report.node = (await gql('{ extensions(refreshCatalog: true) { catalog extensions { id state enabled ready message installedVersion catalogVersion update agentTools agentSkills notAvailableReason failureMessage } } }')).extensions
fs.writeFileSync(path.join(OUT, 'UPG-02-rendered.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
