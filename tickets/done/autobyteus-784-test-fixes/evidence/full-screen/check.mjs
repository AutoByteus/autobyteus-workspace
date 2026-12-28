import { createRequire } from 'node:module'
import http from 'node:http'
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes/autobyteus-web/package.json')
const { chromium } = require('playwright-core')
const s = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<button id=b onclick="document.documentElement.requestFullscreen().then(()=>r=\'ok\',e=>r=String(e))">x</button><script>r="none";errs=[];document.addEventListener("fullscreenerror",()=>errs.push("err"))</script>') }).listen(0, '127.0.0.1')
await new Promise(r => s.once('listening', r)); const url = `http://127.0.0.1:${s.address().port}/`
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const variants = {
  plain: {}, screen: { args: ['--screen-info={1600x1000}'] }, winsize: { args: ['--window-size=1512,952', '--start-maximized'] },
  novp: { novp: true }, defArgs: { ignoreDefaultArgs: ['--hide-scrollbars', '--mute-audio', '--enable-automation'] },
  autofs: { args: ['--enable-features=AutomaticFullscreenContentSetting'], perm: true },
}
for (const [k, v] of Object.entries(variants)) {
  const b = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-mock-keychain', '--password-store=basic', ...(v.args ?? [])], ignoreDefaultArgs: v.ignoreDefaultArgs })
  try {
    const c = await b.newContext(v.novp ? { viewport: null } : {}); const p = await c.newPage(); await p.goto(url)
    if (v.perm) { const cdp = await b.newBrowserCDPSession(); await cdp.send('Browser.setPermission', { permission: { name: 'fullscreen', allowWithoutGesture: true }, setting: 'granted', origin: url.slice(0, -1) }).catch(e => console.log('perm', e.message)) }
    await p.click('#b'); await new Promise(r => setTimeout(r, 1200))
    console.log(k, b.version(), await p.evaluate(() => [r, errs, !!document.fullscreenElement, document.fullscreenEnabled, innerWidth, innerHeight]))
    const cdp = await c.newCDPSession(p)
    const { windowId, bounds } = await cdp.send('Browser.getWindowForTarget'); console.log('  bounds', JSON.stringify(bounds))
    if (k === 'plain') { await cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => {}); await p.evaluate(() => { r = 'none' }); await p.click('#b'); await new Promise(r => setTimeout(r, 1200)); console.log('  after clear', await p.evaluate(() => [r, !!document.fullscreenElement])) }
  } catch (e) { console.log(k, 'ERR', e.message.slice(0, 200)) } finally { await b.close() }
}
s.close()
