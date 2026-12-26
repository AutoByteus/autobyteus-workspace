// UPG-01, before: the released beta.10 server installs Desktop Control 1.0.0 from the public catalog and asks for the screen.
import fs from 'node:fs'; import path from 'node:path'
import { OUT, startContainer, startNode, testWindow, gql, rest, until, sleep, deskShot, promptUp } from './env.mjs'
await startContainer()
await testWindow()
await startNode('released')
const list = async () => (await gql('{ extensions(refreshCatalog: true) { catalog platform extensions { id state enabled ready installedVersion catalogVersion } } }')).extensions
let found = (await list()).extensions.find((e) => e.id === 'desktop-control')
console.log('offered by the public catalog:', JSON.stringify(found))
await gql('mutation { installExtension(id: "desktop-control") { id } }')
await until('installed', async () => (await list()).extensions.find((e) => e.id === 'desktop-control').state === 'installed', 180_000)
found = (await list()).extensions.find((e) => e.id === 'desktop-control')
if (!found.enabled) await gql('mutation { setExtensionEnabled(id: "desktop-control", enabled: true) { id } }')
console.log('installed:', JSON.stringify((await list()).extensions.find((e) => e.id === 'desktop-control')))
rest('/rest/extensions/desktop-control/actions/allow', null).then((r) => console.log('allow answered', r.status, JSON.stringify(r.body).slice(0, 200))).catch((e) => console.log('allow', e.message))
await until('the permission prompt', promptUp, 60_000)
await sleep(2_000)
deskShot('UPG-01-prompt-old')
console.log('prompt is up; screenshot taken')
process.exit(0)
