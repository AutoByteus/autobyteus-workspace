import fs from 'node:fs'
import { until, sleep, deskShot, gql, sh } from './env.mjs'
import { openApp } from './card.mjs'
import { promptUp } from './prompt.mjs'
const app = await openApp()
console.log('CARD before:', await app.cardText())
await app.shot('API-V15-card-before-install')
await app.page.locator('[data-testid="extension-install-desktop-control"]').click()
await until('installed', async () => !/Not installed|Installing/.test(await app.cardText()), 120_000)
console.log('manifest on node:', sh('grep -E "contractVersion|provides|version" /home/tester/node-data/extensions/desktop-control/package/extension.json').trim().replace(/\s+/g, ' '))
await app.openCardPage()
console.log('CARD installed:', await app.cardText())
console.log('PAGE:', await app.pageText())
await app.shot('API-V15-card-installed')
await app.frame.getByRole('button', { name: 'Allow control', exact: true }).click()
await until('prompt window', promptUp, 30_000)
await sleep(2000)
deskShot('API-V15-desktop-prompt')
console.log('page errors:', app.errors.length)
await app.browser.close()
