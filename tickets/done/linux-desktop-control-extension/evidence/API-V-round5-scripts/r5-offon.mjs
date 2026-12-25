import { stopNode, startNode, sh, sessions, gql, appIdentity, sleep, until } from './env.mjs'
import { promptUp } from './prompt.mjs'
import { team, tell } from './team.mjs'
import { openApp } from './card.mjs'
const root = '/home/tester/node-data/extensions/desktop-control'
const log = `${root}/extension.log`
const lines = () => Number(sh(`cat ${log} | wc -l`).trim())
const since = (n) => sh(`tail -n +${n + 1} ${log}`).trim().replace(/\n/g, ' || ') || '(nothing)'
const fields = (await gql('{ __schema { mutationType { fields { name args { name } } } } }')).__schema.mutationType.fields.filter((f) => /Extension/.test(f.name))
console.log('mutations:', fields.map((f) => `${f.name}(${f.args.map((a) => a.name)})`).join(' '))
const set = (enabled) => gql(`mutation { setExtensionEnabled(id: "desktop-control", enabled: ${enabled}) { state enabled } }`)
const info = team()
// Off, then a restart: the pass must leave it alone and the agent is told it is not on.
let n = lines(); console.log('off:', JSON.stringify(await set(false))); 
await stopNode(); await startNode(); await sleep(2000)
console.log('A3 log over Off and restart:', since(n))
console.log('A3 look while Off:', (await tell(info, 'A3', [{ look: true }]))[0].result.replace(/\s+/g, ' ').slice(0, 200), '| open sessions:', sessions())
// On again: a start of its own, then the agent acts with the permission kept.
n = lines(); console.log('on:', JSON.stringify(await set(true)))
await until('started', () => since(n).includes('start: started'), 30_000)
console.log('A4 log:', since(n))
const got = await tell(info, 'A4', [{ look: true }])
console.log('A4 look after On:', got[0].result.slice(0, 160), '| permission window open:', promptUp(), '| open sessions:', sessions())
// Off, restart, Remove before anything lists the extension: the part has not been loaded since the node started.
await set(false); await stopNode(); await startNode()
console.log('before Remove:', appIdentity(), '| folder:', sh(`ls ${root} 2>/dev/null | tr '\\n' ' '`))
console.log('remove:', JSON.stringify(await gql('mutation { removeExtension(id: "desktop-control") { state enabled } }')))
await sleep(1000)
console.log('after Remove:', appIdentity(), '| folder:', sh(`ls ${root} 2>/dev/null | tr '\\n' ' ' || true; test -d ${root} || echo gone`), '| open sessions:', sessions())
const app = await openApp()
console.log('CARD after Remove:', await app.cardText()); await app.shot('API-V15-card-removed')
console.log('page errors:', app.errors.length); await app.browser.close()
