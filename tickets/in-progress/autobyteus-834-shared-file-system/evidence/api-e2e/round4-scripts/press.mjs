// Press a button on the Shared File System page; print the VM's clock at the press and when the row first offers Connect again.
import { attach, delay, bodyOf, sharePage } from './desk.mjs'
const [selector = '[data-act="disconnect"]', label = 'n-after', done = '\\nConnect\\b', ask = '[data-act="askDisconnect"]'] = process.argv.slice(2)
const d = await attach()
const find = async () => { for (const f of d.page.frames()) if (f !== d.page.mainFrame() && (await f.locator('#share, [data-act]').count().catch(() => 0))) return f }
const f = (await find()) ?? (await sharePage(d))
if (ask !== '-') { await f.locator(ask).first().click(); await delay(600); await d.shot(label + '-question') }
const button = f.locator(selector).first()
await button.waitFor({ state: 'visible', timeout: 20_000 })
const pressed = await button.evaluate((b) => { const at = Date.now(); b.click(); return at })
let answered, last
for (let i = 0; i < 400; i++) {
  last = await bodyOf(f).catch((e) => String(e.message))
  if (new RegExp(done).test(last)) { answered = await f.evaluate(() => Date.now()); break }
  await delay(50)
}
d.say('pressed', String(pressed), answered ? `answered +${answered - pressed} ms` : 'no answer in 20 s')
d.say(last.split('\n').slice(0, 8))
await d.shot(label)
await d.browser.close()
