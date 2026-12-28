// Fills a v1.5.19 isolated instance with made-up data. Usage: node seed.mjs <cdp> <server> <step>...
import fs from 'node:fs'
import { connect, nodeClient } from './page.mjs'
import { talk } from './talk.mjs'
const R = '/private/tmp/dlv928'
const FAKE = 'http://127.0.0.1:47571/v1'
const [cdp, server, ...steps] = process.argv.slice(2)
const page = await connect(Number(cdp)); const base = `http://127.0.0.1:${server}`; const node = nodeClient(page, base)
const idsFile = `${R}/logs/seed-ids.json`
const ids = fs.existsSync(idsFile) ? JSON.parse(fs.readFileSync(idsFile)) : {}
const save = () => fs.writeFileSync(idsFile, JSON.stringify(ids, null, 1))
const show = (label, value) => console.log(label, JSON.stringify(value).slice(0, 500))

const run = {
  async keys() {
    for (const provider of ['OPENAI', 'ANTHROPIC', 'DEEPSEEK']) {
      show(provider, await node.gql(`mutation($p:String!,$k:String!){ saveProviderApiKey(providerId:$p, apiKey:$k){ apiKeyConfigured } }`, { p: provider, k: `made-up-${provider.toLowerCase()}-key-928` }))
    }
    show('gemini', await node.gql(`mutation{ saveGeminiAiStudio(apiKey:"made-up-gemini-key-928", activateAfterSave:true){ __typename } }`))
    show('qwen', await node.gql(`mutation{ saveQwenConfiguration(input:{baseUrl:"${FAKE}", apiKey:"made-up-qwen-key-928"}){ __typename } }`))
    show('serper', await node.gql(`mutation{ setSearchConfig(provider:"serper", serperApiKey:"made-up-serper-key-928") }`))
    show('vertex search', await node.gql(`mutation{ setSearchConfig(provider:"vertex_ai_search", vertexAiSearchApiKey:"made-up-vertex-search-key-928", vertexAiSearchServingConfig:"projects/made-up/locations/global/collections/default_collection/engines/made-up/servingConfigs/default_search") }`))
    show('claude mode', await node.gql(`mutation{ updateServerSetting(key:"CLAUDE_AGENT_SDK_AUTH_MODE", value:"api-key") }`))
    show('custom', await node.gql(`mutation($i:CustomProviderInputObject!){ createCustomProvider(input:$i){ apiKeyConfigured } }`, { i: { name: 'Upgrade Fake', baseUrl: FAKE, apiKey: 'made-up-custom-key-928' } }))
  },
  async models() {
    ids.customProviderId = 'provider_upgrade_fake'
    const reload = async (providerId) => (await node.gql(`mutation($p:String!){ reloadProviderModelCatalog(providerId:$p, runtimeKind:"autobyteus"){ llmModels { modelIdentifier } } }`, { p: providerId })).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier)
    const custom = await reload(ids.customProviderId)
    const qwen = (await node.gql(`{ providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ ownerProvider { id } llmModels { modelIdentifier } } }`)).providerModelCatalogSnapshots.find((x) => x.ownerProvider.id === 'QWEN').llmModels.map((m) => m.modelIdentifier)
    ids.customModel = custom[0]; ids.qwenModel = qwen.find((m) => /qwen/i.test(m)) ?? qwen[0]
    save(); show('models', { custom, qwen: qwen.slice(0, 5) })
  },
  async definitions() {
    const agent = (await node.gql(`mutation($i:CreateAgentDefinitionInput!){ createAgentDefinition(input:$i){ id name } }`, { i: { name: 'Upgrade Helper', role: 'helper', description: 'Made for the upgrade check.', instructions: 'Answer briefly.' } })).createAgentDefinition
    ids.agentDefinitionId = agent.id
    const team = (await node.gql(`mutation($i:CreateAgentTeamDefinitionInput!){ createAgentTeamDefinition(input:$i){ id } }`, { i: { name: 'Upgrade Crew', description: 'Two helpers.', instructions: 'Work together.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: agent.id, refScope: 'SHARED' }, { memberName: 'mate', ref: agent.id, refScope: 'SHARED' }] } })).createAgentTeamDefinition
    ids.teamDefinitionId = team.id
    save(); show('definitions', { agent: agent.id, team: team.id })
  },
  async project() {
    const project = (await node.gql(`mutation($i:CreateProjectInput!){ createProject(input:$i){ projectId name } }`, { i: { name: 'Upgrade Project', description: 'seed-project-description', workspaces: [{ workspaceRootPath: `${R}/data/ws`, description: 'test folder' }] } })).createProject
    ids.projectId = project.projectId
    const task = (await node.gql(`mutation($i:CreateProjectTaskInput!){ createProjectTask(input:$i){ taskId taskKey title } }`, { i: { projectId: project.projectId, title: 'seed-task-title', description: 'seed-task-description' } })).createProjectTask
    ids.taskId = task.taskId
    save(); show('project', { project: project.projectId, task: task.taskKey })
  },
  async agentRuns() {
    ids.agentRuns ??= {}
    for (const [label, model] of [['custom', ids.customModel], ['qwen', ids.qwenModel]]) {
      const prepared = (await node.gql(`mutation($i:CreateAgentRunInput!){ prepareAgentRun(input:$i){ success message runId } }`, { i: { agentDefinitionId: ids.agentDefinitionId, workspaceRootPath: `${R}/data/ws`, llmModelIdentifier: model, autoExecuteTools: true, runtimeKind: 'autobyteus' } })).prepareAgentRun
      show('prepare ' + label, prepared)
      ids.agentRuns[label] = prepared.runId; save()
      show('talk ' + label, await talk(page, `ws://127.0.0.1:${server}/ws/agent/${prepared.runId}`, { content: `seed-agent-${label}-before` }, { quietMs: 5000 }))
    }
  },
  async teamRun() {
    const launch = { llmModelIdentifier: ids.customModel, autoExecuteTools: true, runtimeKind: 'autobyteus', workspaceRootPath: `${R}/data/ws` }
    const created = (await node.gql(`mutation($i:CreateAgentTeamRunInput!){ createAgentTeamRun(input:$i){ success message teamRunId } }`, { i: { teamDefinitionId: ids.teamDefinitionId, teamConfigs: [{ teamAddress: '/', ...launch }], memberConfigs: ['lead', 'mate'].map((m) => ({ memberAddress: `/${m}`, agentDefinitionId: ids.agentDefinitionId, ...launch })) } })).createAgentTeamRun
    show('team', created); ids.teamRunId = created.teamRunId; save()
  },
  async appData() {
    const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
    const saved = await node.rest('PUT', `${route}/configuration`, { changes: [
      { key: 'greeting', action: 'SET_VALUE', value: 'seed-greeting' },
      { key: 'maxLeads', action: 'SET_VALUE', value: 33 },
      { key: 'apiKey', action: 'SET_SECRET', secret: 'made-up-app-secret-928' },
    ] }); show('configuration put', saved.status)
    const descriptor = await node.rest('GET', `${route}/page`)
    const query = (name, input) => node.rest('POST', `/rest${descriptor.json.pagePath}/backend/queries/${name}`, { input })
    const launched = await query('launchProbeAgentRun', { launchRequestId: 'seed-app-launch-928', text: 'seed-app-before' })
    show('app run', { status: launched.status, body: launched.json ?? launched.text })
    ids.appRun = launched.json?.result; save()
    await new Promise((r) => setTimeout(r, 6000))
    const read = await query('readConfiguration', {})
    show('app reads', { status: read.status, values: read.json?.result?.values, secrets: read.json?.result?.secrets })
    const key = await query('resolveOutcome', { key: 'apiKey' }); show('app secret', key.json?.result ?? key.text)
  },
  async app() {
    const { buildConfigurationProbePackage } = await import(`${R}/fixture/autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs`)
    const built = buildConfigurationProbePackage({ destination: `${R}/data/app-package`, agent: true, runtimeKind: 'autobyteus', model: ids.customModel })
    const imported = (await node.gql(`mutation($i:ImportApplicationPackageInput!){ importApplicationPackage(input:$i){ packageId applicationCount sourceKind } }`, { i: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } })).importApplicationPackage
    const applications = (await node.gql('{ listApplications { id localApplicationId } }')).listApplications
    ids.applicationId = applications.find((a) => a.localApplicationId === 'configuration-probe').id
    ids.packageId = imported.filter((p) => p.sourceKind === 'LOCAL_PATH').at(-1)?.packageId
    save(); show('app', { id: ids.applicationId.slice(0, 60), packages: imported.length })
    const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
    const ready = await node.rest('POST', `${route}/backend/ensure-ready`); show('ensure-ready', { status: ready.status, body: ready.json?.state ?? ready.text })
    show('configuration get', await node.rest('GET', `${route}/configuration`))
  },
}
for (const step of steps) { try { await run[step]() } catch (error) { console.log('FAILED', step, error.message.slice(0, 900)); process.exitCode = 1; break } }
page.close()
