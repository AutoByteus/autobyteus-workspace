import { attach, delay, bodyOf } from './desk.mjs'
const d = await attach()
const find = async () => { for (const f of d.page.frames()) if (f !== d.page.mainFrame() && (await f.locator('#share, [data-act]').count().catch(() => 0))) return f }
let f = await find()
if (!f) { const { sharePage } = await import('./desk.mjs'); f = await sharePage(d) }
d.say(await bodyOf(f))
await d.shot(process.argv[2] ?? 'n-page')
await d.browser.close()
