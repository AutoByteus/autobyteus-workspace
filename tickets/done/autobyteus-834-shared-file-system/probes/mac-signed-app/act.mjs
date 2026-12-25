// act.mjs <data-act selector text> [index] : press a button of the page, then print rows for a while.
import { attach, delay, bodyOf, sharePage } from './desk.mjs'
const [what, index = '0', seconds = '6'] = process.argv.slice(2)
const d = await attach()
let f
for (const x of d.page.frames()) if (x !== d.page.mainFrame() && (await x.locator('#share').count().catch(() => 0))) f = x
f ??= await sharePage(d)
if (what !== '-') { await f.locator(`[data-act="${what}"]`).nth(Number(index)).click(); d.say('pressed', what) }
let last = ''
for (const end = Date.now() + Number(seconds) * 1000; Date.now() < end; await delay(100)) {
  const text = (await bodyOf(f)).split('Shared from this computer')[0].replaceAll('\n', ' | ')
  if (text !== last) d.say(last = text)
}
await d.shot('act'); await d.browser.close()
