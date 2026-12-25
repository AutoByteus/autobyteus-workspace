import { openApp } from './card.mjs'
import { sessions, sh } from './env.mjs'
const app = await openApp(); await app.openCardPage()
console.log('PAGE:', await app.pageText()); console.log('sessions', sessions())
console.log(sh('tail -3 /home/tester/node-data/extensions/desktop-control/extension.log; date -u +%T'))
await app.browser.close()
