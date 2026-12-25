import { attach, delay, sharePage } from './desk.mjs'
const d = await attach()
const f = await sharePage(d)
if (await f.locator('[data-act="connect"]').count()) await f.locator('[data-act="connect"]').first().click() // a kept connection has none: macOS asks at the start
await delay(4000)
await d.browser.close()
