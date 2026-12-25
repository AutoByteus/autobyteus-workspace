import { appIdentity } from './env.mjs'
import { openApp } from './card.mjs'
import { stopNode, startNode, gshell, sessions, sh, sleep } from './env.mjs'
await stopNode(); await startNode()
await sleep(3000)
const prompt = () => gshell("global.get_window_actors().filter(a => a.meta_window.get_wm_class() === 'xdg-desktop-portal-gnome').length")
console.log('portal windows after restart:', prompt().trim(), 'sessions:', sessions())
const app = await openApp()
await app.openCardPage()
console.log('CARD:', await app.cardText())
console.log('PAGE:', (await app.pageText()).slice(0, 60))
await app.shot('API-E02-after-restart')
console.log('APPID after restart:', appIdentity())
console.log(sh('grep -E "start:|allow:" /home/tester/node-data/extensions/desktop-control/extension.log | tail -3'))
await app.browser.close()
