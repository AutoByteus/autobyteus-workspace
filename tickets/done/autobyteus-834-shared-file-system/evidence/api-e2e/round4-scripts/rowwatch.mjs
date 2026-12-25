// Print each change of the connection's row, with the Mac's clock, for some seconds. It only reads.
import { attach, delay, bodyOf, sharePage } from './desk.mjs'
const [seconds = '60'] = process.argv.slice(2)
const d = await attach()
const find = async () => { for (const f of d.page.frames()) if (f !== d.page.mainFrame() && (await f.locator('#share, [data-act]').count().catch(() => 0))) return f }
let f = (await find()) ?? (await sharePage(d)), last
const end = Date.now() + Number(seconds) * 1000
while (Date.now() < end) {
  const text = await bodyOf(f).catch(() => null)
  if (text === null) { f = (await find()) ?? f; await delay(200); continue }
  const row = text.slice(text.indexOf('Shared from other computers') + 27, text.indexOf('Shared from this computer')).trim().split('\n').join(' | ').replace(/Agents working in it.*?goes on by itself\./, '(sentence)')
  if (row !== last) { console.log(await f.evaluate(() => Date.now()), row); last = row }
  await delay(100)
}
await d.browser.close()
