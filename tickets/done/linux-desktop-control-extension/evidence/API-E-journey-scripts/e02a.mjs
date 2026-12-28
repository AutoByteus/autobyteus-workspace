import { appIdentity } from './env.mjs'
import { openApp } from './card.mjs'
import { sh, stopNode, startNode, until, deskShot } from './env.mjs'
console.log('dockerenv:', sh('test -f /.dockerenv && echo present || echo absent').trim())
await stopNode(); await startNode()
const app = await openApp()
console.log('CARD before install:', await app.cardText())
await app.shot('API-E02-before-install')
await app.page.locator('[data-testid="extension-install-desktop-control"]').click()
await until('installed', async () => !/Not installed|Installing/.test(await app.cardText()), 120_000)
console.log('CARD after install:', await app.cardText())
await app.openCardPage()
console.log('PAGE:', await app.pageText())
await app.shot('API-E02-installed-not-allowed')
console.log('APPID after install:', appIdentity())
console.log('record:', sh('ls -l /home/tester/node-data/extensions/*desktop-control* /home/tester/node-data/extensions 2>&1; find /home/tester/node-data/extensions -maxdepth 3 | head -30'))
console.log('desktop:', deskShot('API-E02-desktop-before-allow'))
console.log('page errors:', app.errors)
await app.browser.close()
