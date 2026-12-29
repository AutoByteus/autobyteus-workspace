// UPG-04: the published beta.10 node after Desktop Control 2.0.0 and the new operator package are published.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
import { J, OUT, sleep, gql, until, startContainer, startNode, stopNode, testWindow } from './env.mjs'
import { tell } from './talk.mjs'
const live = path.join(J, 'agents-live')
const usePackage = (from) => {
  if (!live.startsWith('/home/ryan-ai/hdd_drive/autobyteus_org/scratch-ets-api-e2e-4027fd4a92/journey/')) throw new Error('guard')
  for (const name of fs.readdirSync(live)) fs.rmSync(path.join(live, name), { recursive: true, force: true })
  execFileSync('cp', ['-a', `${path.join(J, from)}/.`, `${live}/`])
}
const listed = { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: 'http://127.0.0.1:8781/extensions-catalog.json', AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: fs.readFileSync(path.join(J, 'in', 'catalog.pub.pem'), 'utf8') }
const report = {}
const card = async () => (await gql('{ extensions(refreshCatalog: true) { catalog extensions { id state enabled ready message installedVersion catalogVersion update notAvailableReason failureMessage } } }')).extensions
const desktop = async () => (await card()).extensions.find((e) => e.id === 'desktop-control')
const attempt = async (query) => { try { return { ok: await gql(query) } } catch (error) { return { refused: error.message.slice(0, 300) } } }
const operator = async () => { const d = (await gql('{ agentDefinitions { id name toolNames skillNames } }')).agentDefinitions.find((a) => a.name === 'Computer Use Operator'); return { id: d.id, desktopTools: d.toolNames.filter((n) => n.includes('desktop')), skillNames: d.skillNames } }
usePackage('agents-old')
await startContainer(); await testWindow()
await startNode('released', listed)
report.freshNode = await desktop()
report.freshInstallAttempt = await attempt('mutation { installExtension(id: "desktop-control") { id } }')
report.freshAfterAttempt = await desktop()
console.log('fresh', JSON.stringify([report.freshNode, report.freshInstallAttempt]))
await stopNode()
await startNode('released')
await gql('mutation { installExtension(id: "desktop-control") { id } }').catch((e) => { report.publicInstallError = e.message.slice(0, 300) })
await until('1.0.0 installed', async () => (await desktop()).state === 'installed', 180_000)
report.installedFromPublic = await desktop()
console.log('public', JSON.stringify(report.installedFromPublic))
await stopNode()
await startNode('released', listed)
report.after2Listed = await desktop()
report.updateAttempt = await attempt('mutation { updateExtension(id: "desktop-control") { id } }')
await sleep(5_000)
report.afterUpdateAttempt = await desktop()
report.operatorOldPackage = await operator()
console.log('listed', JSON.stringify([report.after2Listed, report.updateAttempt, report.afterUpdateAttempt, report.operatorOldPackage]))
const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier)
const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
  agentDefinitionId: report.operatorOldPackage.id, workspaceRootPath: '/home/tester/ws', llmModelIdentifier: models.find((m) => m.startsWith('scripted-desktop-model')), autoExecuteTools: true, runtimeKind: 'autobyteus' } })).createAgentRun
if (!created.success) throw new Error(created.message)
report.lookOldPackage = (await tell(created.runId, 'OLDN-1', [{ look: true }])).results[0]?.slice(0, 300)
console.log('old package look', report.lookOldPackage)
await stopNode()
usePackage('agents-new')
await startNode('released', listed); await sleep(6_000)
report.operatorNewPackage = await operator()
const after = await tell(created.runId, 'OLDN-2', [{ look: true }])
report.lookNewPackage = after.results[0]?.slice(0, 300)
report.toldNewPackage = after.received.replace('CASE:OLDN-2 go', '').replace(/\{"content".*$/gm, '').trim().slice(0, 700)
report.extensionStill = await desktop()
report.log = fs.readFileSync(path.join(OUT, 'node.log'), 'utf8').split('\n').filter((l) => /extensionIds|unknown field|computer-use-operator/i.test(l) && /warn|error/i.test(l)).slice(-5).map((l) => l.slice(0, 200))
fs.writeFileSync(path.join(OUT, 'UPG-04-older-node.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
