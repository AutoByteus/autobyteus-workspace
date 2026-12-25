import { phone, text, shot, errors } from './phone.mjs'
import { say, must } from './vm.mjs'
const { browser, page } = await phone()
await page.getByText('Read the file e30/word.txt', { exact: false }).first().click()
await page.waitForTimeout(3000)
await shot(page, 'E30-07-approval')
for (let n = 0; n < 4; n++) {
  const approve = page.locator('button:visible', { hasText: /^Approve$/ }).first()
  if (!(await approve.count())) break
  await approve.click(); say('tapped Approve'); await page.waitForTimeout(8000)
}
await page.waitForTimeout(4000)
await shot(page, 'E30-08-agent-done')
say('on the phone:', (await text(page)).slice(-260))
say('on the storage computer e30/answer.txt:', must('office', 'cat ~/j/real-projects/e30/answer.txt 2>/dev/null; true'))
say('errors:', errors.slice(0, 5))
await browser.close()
