// UPG-01, after: this build's server package starts on the released node's data, with Desktop Control still 1.0.0.
import fs from 'node:fs'; import path from 'node:path'
import { OUT, J, gql, sh, stopNode, startNode, sleep, sessions, deskShot } from './env.mjs'
import { tell } from './talk.mjs'
const operator = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
await stopNode()
console.log('after the old node stopped: portal sessions', sessions(), '| running record:', sh('cat /home/tester/node-data/restart-resume/running-runs.json 2>/dev/null || echo none').slice(0, 300))
await startNode('new')
await sleep(8_000)
const ext = (await gql('{ extensions(refreshCatalog: true) { catalog extensions { id state enabled ready message installedVersion catalogVersion update agentTools agentSkills notAvailableReason failureMessage } } }')).extensions
console.log('catalog:', ext.catalog, '| extension:', JSON.stringify(ext.extensions.find((e) => e.id === 'desktop-control')))
const def = (await gql('query($id:String!){ agentDefinition(id:$id){ name toolNames extensionIds } agentExtensionSkills(agentDefinitionId:$id){ name } }', { id: operator.definitionId }))
console.log('operator:', JSON.stringify({ desktopTools: def.agentDefinition.toolNames.filter((n) => n.includes('desktop')), extensionIds: def.agentDefinition.extensionIds, extensionSkills: def.agentExtensionSkills }))
const seen = await tell(operator.runId, 'NEW-1', [{ look: true }])
console.log('look on the new node with 1.0.0:', seen.results[0]?.slice(0, 220))
console.log('--- told with this message:', seen.received.slice(0, 900).replaceAll('\n', ' ⏎ '))
const second = await tell(operator.runId, 'NEW-2', [])
console.log('--- told with the next:', second.received.slice(0, 500).replaceAll('\n', ' ⏎ '))
process.exit(0)
