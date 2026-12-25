import { attach, delay } from './desk.mjs'
const d = await attach()
await d.page.getByText('Remove', { exact: true }).first().click(); await delay(1200)
await d.shot(process.argv[2])
const dialog = await d.text()
d.say(dialog.slice(dialog.lastIndexOf('Remove Shared'), dialog.lastIndexOf('Remove Shared') + 400))
await d.browser.close()
