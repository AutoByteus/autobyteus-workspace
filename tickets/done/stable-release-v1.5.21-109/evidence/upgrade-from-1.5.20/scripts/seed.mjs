// Fills a node of the released v1.5.20 image with made-up data. Usage: node seed.mjs <step>...
import fs from 'node:fs'
import { gql, rest, talk } from './node.mjs'

const FAKE = 'http://127.0.0.1:47571/v1'
const WORKSPACE = '/home/autobyteus/workspace/upgrade'
const IDS = '/root/abt/seed-ids.json'
const ids = fs.existsSync(IDS) ? JSON.parse(fs.readFileSync(IDS)) : {}
const save = () => fs.writeFileSync(IDS, JSON.stringify(ids, null, 1))
const show = (label, value) => console.log(label, JSON.stringify(value)?.slice(0, 600))

const snapshots = async () => (await gql('{ providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ ownerProvider { id } llmModels { modelIdentifier } } }')).providerModelCatalogSnapshots
const prepare = async (agentDefinitionId, model) => (await gql('mutation($i:CreateAgentRunInput!){ prepareAgentRun(input:$i){ success message runId } }',
  { i: { agentDefinitionId, workspaceRootPath: WORKSPACE, llmModelIdentifier: model, autoExecuteTools: true, runtimeKind: 'autobyteus' } })).prepareAgentRun

const run = {
  async keys() {
    fs.mkdirSync(WORKSPACE, { recursive: true })
    const add = async (keyring, body) => {
      const r = await rest('POST', `/rest/vault/keyrings/${keyring}/keys`, body)
      show(`key ${keyring}`, { status: r.status, refused: r.status < 300 ? undefined : r.json ?? r.text })
      if (r.status >= 300) throw new Error(`key ${keyring} refused`)
    }
    for (const provider of ['openai', 'anthropic', 'deepseek', 'google.ai-studio']) await add(`provider.${provider}.api-key`, { label: 'Default', value: `made-up-${provider}-key-109` })
    await add('provider.openai.api-key', { label: 'Second', value: 'made-up-openai-second-key-109' })
    await add('provider.qwen.api-key', { label: 'Default', value: 'made-up-qwen-key-109', baseUrl: FAKE })
    await add('search.serper.api-key', { label: 'Default', value: 'made-up-serper-key-109' })
    show('lmstudio', await gql('mutation{ updateServerSetting(key:"LMSTUDIO_HOSTS", value:"http://127.0.0.1:47571") }'))
    show('custom', await gql('mutation($i:CustomProviderInputObject!){ createCustomProvider(input:$i){ __typename } }', { i: { name: 'Upgrade Fake', baseUrl: FAKE, apiKey: 'made-up-custom-key-109' } }))
  },
  async models() {
    const custom = 'provider_upgrade_fake'
    await gql('mutation($p:String!){ reloadProviderModelCatalog(providerId:$p, runtimeKind:"autobyteus"){ llmModels { modelIdentifier } } }', { p: custom })
    await gql('mutation($p:String!){ reloadProviderModelCatalog(providerId:$p, runtimeKind:"autobyteus"){ llmModels { modelIdentifier } } }', { p: 'LMSTUDIO' }).catch((e) => show('lmstudio reload', e.message))
    const all = await snapshots()
    const of = (id) => all.find((x) => x.ownerProvider.id === id)?.llmModels.map((m) => m.modelIdentifier) ?? []
    ids.customModel = of(custom)[0]
    ids.qwenModel = of('QWEN').find((m) => /qwen/i.test(m)) ?? of('QWEN')[0]
    ids.localModel = of('LMSTUDIO')[0]
    save(); show('models', { custom: ids.customModel, qwen: ids.qwenModel, local: ids.localModel, providers: all.filter((x) => x.llmModels.length).map((x) => x.ownerProvider.id) })
  },
  async definitions() {
    const create = async (input) => (await gql('mutation($i:CreateAgentDefinitionInput!){ createAgentDefinition(input:$i){ id name toolNames } }', { i: input })).createAgentDefinition
    const agent = await create({ name: 'Upgrade Helper', role: 'helper', description: 'Made for the upgrade check.', instructions: 'Answer briefly.' })
    ids.agentDefinitionId = agent.id
    // An agent of the user with computer tools ticked, as v1.5.20 allowed.
    const computer = await create({ name: 'Upgrade Computer User', role: 'operator', description: 'Has computer tools ticked.', instructions: 'Use computers.', toolNames: ['create_computer', 'list_computers'] })
    ids.computerAgentDefinitionId = computer.id
    show('computer agent', computer)
    const team = (await gql('mutation($i:CreateAgentTeamDefinitionInput!){ createAgentTeamDefinition(input:$i){ id } }', { i: { name: 'Upgrade Crew', description: 'Two helpers.', instructions: 'Work together.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: agent.id, refScope: 'SHARED' }, { memberName: 'mate', ref: agent.id, refScope: 'SHARED' }] } })).createAgentTeamDefinition
    ids.teamDefinitionId = team.id
    save(); show('definitions', { agent: agent.id, team: team.id })
  },
  async project() {
    const project = (await gql('mutation($i:CreateProjectInput!){ createProject(input:$i){ projectId name } }', { i: { name: 'Upgrade Project', description: 'seed-project-description', workspaces: [{ workspaceRootPath: WORKSPACE, description: 'test folder' }] } })).createProject
    ids.projectId = project.projectId
    const task = (await gql('mutation($i:CreateProjectTaskInput!){ createProjectTask(input:$i){ taskId taskKey title } }', { i: { projectId: project.projectId, title: 'seed-task-title', description: 'seed-task-description' } })).createProjectTask
    ids.taskId = task.taskId
    save(); show('project', { project: project.projectId, task: task.taskKey })
  },
  async agentRuns() {
    ids.agentRuns ??= {}
    for (const [label, definition, model] of [['custom', ids.agentDefinitionId, ids.customModel], ['qwen', ids.agentDefinitionId, ids.qwenModel],
      ['local', ids.agentDefinitionId, ids.localModel], ['switched', ids.agentDefinitionId, ids.customModel], ['computer', ids.computerAgentDefinitionId, ids.customModel]]) {
      const prepared = await prepare(definition, model)
      show('prepare ' + label, prepared)
      if (!prepared.success) continue
      ids.agentRuns[label] = prepared.runId; save()
      show('talk ' + label, await talk(`/ws/agent/${prepared.runId}`, { content: `seed-agent-${label}-before` }, { quietMs: 5000 }))
    }
  },
  // One run that used two models, so its usage record says "several".
  async switchModel() {
    const runId = ids.agentRuns.switched
    show('terminate', await gql('mutation($id:String!){ terminateAgentRun(agentRunId:$id){ success message } }', { id: runId }))
    await new Promise((r) => setTimeout(r, 3000))
    show('selection', await gql('mutation($i:UpdateStoppedAgentRunSelectionInput!){ updateStoppedAgentRunSelection(input:$i){ success outcome message } }',
      { i: { agentRunId: runId, runtimeKind: 'autobyteus', llmModelIdentifier: ids.localModel, llmConfig: null } }))
    show('talk switched', await talk(`/ws/agent/${runId}`, { content: 'seed-agent-switched-second' }, { quietMs: 5000 }))
  },
  async teamRun() {
    const launch = { llmModelIdentifier: ids.customModel, autoExecuteTools: true, runtimeKind: 'autobyteus', workspaceRootPath: WORKSPACE }
    const created = (await gql('mutation($i:CreateAgentTeamRunInput!){ createAgentTeamRun(input:$i){ success message teamRunId } }', { i: { teamDefinitionId: ids.teamDefinitionId, teamConfigs: [{ teamAddress: '/', ...launch }], memberConfigs: ['lead', 'mate'].map((m) => ({ memberAddress: `/${m}`, agentDefinitionId: ids.agentDefinitionId, ...launch })) } })).createAgentTeamRun
    show('team', created); ids.teamRunId = created.teamRunId; save()
  },
  async app() {
    const { buildConfigurationProbePackage } = await import('/root/abt/fixture/build-package.mjs')
    const built = buildConfigurationProbePackage({ destination: '/home/autobyteus/workspace/app-package', agent: true, runtimeKind: 'autobyteus', model: ids.customModel })
    await gql('mutation($i:ImportApplicationPackageInput!){ importApplicationPackage(input:$i){ packageId } }', { i: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } })
    const applications = (await gql('{ listApplications { id localApplicationId } }')).listApplications
    ids.applicationId = applications.find((a) => a.localApplicationId === 'configuration-probe').id
    save()
    const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
    const ready = await rest('POST', `${route}/backend/ensure-ready`); show('ensure-ready', { status: ready.status, body: ready.json?.state ?? ready.text })
  },
  async appData() {
    const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
    const saved = await rest('PUT', `${route}/configuration`, { changes: [
      { key: 'greeting', action: 'SET_VALUE', value: 'seed-greeting' },
      { key: 'maxLeads', action: 'SET_VALUE', value: 33 },
      { key: 'apiKey', action: 'SET_SECRET', secret: 'made-up-app-secret-109' },
    ] }); show('configuration put', saved.status)
    const descriptor = await rest('GET', `${route}/page`)
    const query = (name, input) => rest('POST', `/rest${descriptor.json.pagePath}/backend/queries/${name}`, { input })
    const launched = await query('launchProbeAgentRun', { launchRequestId: 'seed-app-launch-109', text: 'seed-app-before' })
    show('app run', { status: launched.status, body: launched.json ?? launched.text })
    ids.appRun = launched.json?.result; save()
    await new Promise((r) => setTimeout(r, 6000))
    const read = await query('readConfiguration', {})
    show('app reads', { status: read.status, values: read.json?.result?.values, secrets: read.json?.result?.secrets })
  },
}
for (const step of process.argv.slice(2)) {
  try { await run[step]() } catch (error) { console.log('FAILED', step, error.message.slice(0, 900)); process.exitCode = 1; break }
}
process.exit(process.exitCode ?? 0)
