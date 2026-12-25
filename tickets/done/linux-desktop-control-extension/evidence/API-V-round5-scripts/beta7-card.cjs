const { createRequire } = require('node:module')
const req = createRequire('/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use/autobyteus-web/package.json')
const { chromium } = req('playwright-core')
;(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
  const page = browser.contexts().flatMap((c) => c.pages())[0]
  const card = page.locator('[data-testid="extension-card-desktop-control"]')
  await card.scrollIntoViewIfNeeded()
  console.log('CARD:', (await card.innerText()).replace(/\s+/g, ' '))
  console.log('buttons in the card:', await card.locator('button').allInnerTexts())
  await page.screenshot({ path: '/journey/out/API-V14-beta7-card.png' })
  const answer = await page.evaluate(async () => {
    const run = async (query) => { const r = await fetch('http://127.0.0.1:29695/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }); return `${r.status} ${(await r.text()).slice(0, 400)}` }
    return { install: await run('mutation { installExtension(id: "desktop-control") { state } }'),
      after: await run('{ extensions { id state availability { kind reason } } }') }
  }).catch((e) => ({ error: e.message.slice(0, 300) }))
  console.log(JSON.stringify(answer))
  await browser.close()
})().catch((e) => { console.error(e.message.slice(0, 600)); process.exit(1) })
