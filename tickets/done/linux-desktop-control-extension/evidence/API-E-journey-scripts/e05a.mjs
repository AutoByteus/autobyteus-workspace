import { tell, team } from './team.mjs'
import { events, sleep, sh, background, testWindow } from './env.mjs'
const show = (label, results) => results.forEach((r) => console.log(label, 'step', r.step, r.result.replace(/\s+/g, ' ').replace(/\/home\S+\/pictures\//, '…/').slice(0, 200)))
const info = team()
const MARKER = 'typed-marker-7f3a9c2e'
await testWindow()
background("exec wl-copy 'clipboard-text-the-user-had' >/tmp/wlcopy.log 2>&1")
await sleep(1500)
console.log('clipboard before:', sh('timeout 5 wl-paste -n 2>&1 || true').trim())
show('A', await tell(info, 'E05A', [{ look: true }, { click: 'entry' }, { type: MARKER }]))
await sleep(1500)
console.log('entry text:', JSON.stringify(events().filter((e) => e.event === 'text').at(-1)?.value))
console.log('clipboard after:', sh('timeout 5 wl-paste -n 2>&1 || true').trim())
const data = '/home/tester/node-data/extensions/desktop-control'
console.log(sh(`cd ${data} && stat -c '%a %n' data data/pictures data/pictures/* data/permission.json extension.log`))
sh(`cp ${data}/data/permission.json /tmp/old-permission.json && chmod 600 /tmp/old-permission.json`)
const token = `python3 -c "import json;print(json.load(open('/tmp/old-permission.json'))['restoreToken'])"`
console.log('lines holding the typed text — extension.log:', sh(`grep -c ${MARKER} ${data}/extension.log || true`).trim(), '| node.log:', sh(`grep -c ${MARKER} /journey/out/node.log || true`).trim())
console.log('lines holding the token — extension.log:', sh(`grep -cF "$(${token})" ${data}/extension.log || true`).trim(), '| node.log:', sh(`grep -cF "$(${token})" /journey/out/node.log || true`).trim())
console.log('lines holding picture bytes (base64 PNG header) — extension.log:', sh(`grep -c iVBORw0KGgo ${data}/extension.log || true`).trim(), '| node.log:', sh('grep -c iVBORw0KGgo /journey/out/node.log || true').trim())
console.log('files under node-data holding the typed text:')
console.log(sh(`grep -rl ${MARKER} /home/tester/node-data 2>/dev/null | sed 's#/home/tester/node-data/##' || true`))
console.log('files under node-data holding the token:')
console.log(sh(`grep -rlF "$(${token})" /home/tester/node-data 2>/dev/null | sed 's#/home/tester/node-data/##' || true`))
console.log(sh('cat /home/tester/node-data/extensions/desktop-control/extension.log | tail -4'))
