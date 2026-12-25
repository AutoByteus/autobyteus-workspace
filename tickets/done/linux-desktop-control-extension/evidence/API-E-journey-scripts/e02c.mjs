import { appIdentity } from './env.mjs'
import { openApp } from './card.mjs'
import { deskClick, deskShot, until, sleep, sessions, sh, run } from './env.mjs'
deskClick([640, 189], [896, 323])
deskShot('API-E02-prompt-answered-toggle')
deskClick([922, 189])
const app = await openApp()
await app.openCardPage()
await until('allowed', async () => (await app.pageText()).startsWith('Allowed'), 30_000)
console.log('PAGE:', await app.pageText())
console.log('CARD:', await app.cardText())
await app.shot('API-E02-allowed')
await sleep(2000)
console.log('open sessions after allow:', sessions())
console.log('APPID after allow:', appIdentity())
const data = '/home/tester/node-data/extensions/desktop-control/data'
console.log(sh(`stat -c '%a %U %s %n' ${data} ${data}/* 2>&1; python3 -c "import json;d=json.load(open('${data}/permission.json'));print({k:(type(v).__name__ if k=='restoreToken' else v) for k,v in d.items()})"`))
console.log('log:', sh('cat /home/tester/node-data/extensions/desktop-control/extension.log'))
console.log('store:', run('gdbus', 'call', '--session', '--dest', 'org.freedesktop.impl.portal.PermissionStore', '--object-path', '/org/freedesktop/impl/portal/PermissionStore', '--method', 'org.freedesktop.impl.portal.PermissionStore.List', 'remote-desktop').replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g, '<token>'))
await app.browser.close()
