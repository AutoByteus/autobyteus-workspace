// UPG-01, before: on the released node the released Computer Use Operator looks at the screen with the in-node tools.
import fs from 'node:fs'; import path from 'node:path'
import { OUT, J, gql, rest, sleep, until, deskClick, deskShot, PROMPT, promptUp, sessions } from './env.mjs'
import { tell } from './talk.mjs'
if (promptUp()) deskClick(PROMPT.share)
await until('allowed', async () => { const r = await rest('/rest/extensions/desktop-control/actions/status', null); return r.body?.output?.state === 'allowed' || r.status === 404 }, 30_000).catch((e) => console.log(e.message))
await sleep(1_500)
const ext = (await gql('{ extensions(refreshCatalog: false) { extensions { id state enabled ready message installedVersion } } }')).extensions.extensions.find((e) => e.id === 'desktop-control')
console.log('extension:', JSON.stringify(ext))
const defs = (await gql('{ agentDefinitions { id name toolNames } }')).agentDefinitions
const operator = defs.find((d) => d.name === 'Computer Use Operator')
console.log('operator desktop tools:', operator.toolNames.filter((n) => n.includes('desktop')).join(' '))
const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier)
const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
  agentDefinitionId: operator.id, workspaceRootPath: '/home/tester/ws', llmModelIdentifier: models.find((m) => m.startsWith('scripted-desktop-model')), autoExecuteTools: true, runtimeKind: 'autobyteus' } })).createAgentRun
if (!created.success) throw new Error(created.message)
fs.writeFileSync(path.join(J, 'operator.json'), JSON.stringify({ definitionId: operator.id, runId: created.runId }))
const seen = await tell(created.runId, 'OLD-1', [{ look: true }, { open: true }])
console.log('view:', seen.results[0]?.slice(0, 200))
console.log('open:', seen.results[1]?.slice(0, 120))
console.log('image reached the model:', fs.existsSync(path.join(OUT, 'model-image-OLD-1.png')), '| portal sessions of the node:', sessions())
process.exit(0)
