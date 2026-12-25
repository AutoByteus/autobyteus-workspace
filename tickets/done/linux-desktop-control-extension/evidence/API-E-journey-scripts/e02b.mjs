import { openApp } from './card.mjs'
import { gshell, until, deskShot, sleep, sessions } from './env.mjs'
const app = await openApp()
await app.openCardPage()
await app.frame.getByRole('button', { name: 'Allow control', exact: true }).click()
await until('asking', async () => (await app.pageText()).includes('Waiting for your answer'), 15_000)
console.log('PAGE:', await app.pageText())
console.log('CARD:', await app.cardText())
await app.shot('API-E02-asking')
await until('prompt window', () => gshell("global.get_window_actors().some(a => a.meta_window.get_wm_class() === 'xdg-desktop-portal-gnome' && a.meta_window.get_frame_rect().width > 0)").includes("'true'"), 30_000)
await sleep(1500)
deskShot('API-E02-prompt')
console.log('prompt is up; sessions', sessions())
await app.browser.close()
