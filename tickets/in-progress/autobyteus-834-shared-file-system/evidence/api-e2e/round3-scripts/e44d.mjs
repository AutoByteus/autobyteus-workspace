import { attach, delay, sharePage } from './desk.mjs'
const d = await attach()
const f = await sharePage(d)
await f.locator('#name').fill('netcase'); await f.locator('#folder').fill(process.argv[2]); await delay(600)
const asked = f.locator('#share').click()
await asked
await delay(Number(process.argv[3] ?? 4000))
const msg = async (id) => ((await f.locator(id).isVisible()) ? (await f.locator(id).innerText()).replace(/\s+/g, ' ') : '-')
d.say('| folder:', await msg('#folder-msg'), '| failed:', await msg('#share-failed'))
await d.shot(process.argv[4] ?? 'n-e44d')
await d.browser.close()
