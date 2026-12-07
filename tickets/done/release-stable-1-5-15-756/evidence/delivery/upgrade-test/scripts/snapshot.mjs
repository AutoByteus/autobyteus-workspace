// What a user can see of one node, read through its own APIs from the desktop window.
// Usage: node snapshot.mjs <label>   (desktop A on CDP 47562 / server 47561, paired node B on 47563)
import fs from 'node:fs'
import { connect, nodeClient } from './page.mjs'

const LOGS = '/private/tmp/dlv756/logs'
const label = process.argv[2]
const ids = JSON.parse(fs.readFileSync(`${LOGS}/seed-ids.json`))
const page = await connect(47562)

const named = (x) => x?.name ?? named(x?.ofType)
const kindOf = (x) => (x.kind === 'NON_NULL' || x.kind === 'LIST' ? kindOf(x.ofType) : x.kind)
const REF = 'type { name kind ofType { name kind ofType { name kind ofType { name kind } } } }'

/** Every field of a query, to a fixed depth, built from the node's own schema. */
async function allFields(node) {
  const cache = new Map()
  const typeOf = async (name) => {
    if (!cache.has(name)) cache.set(name, (await node.gql(`{ __type(name:"${name}"){ fields { name args { name type { kind } } ${REF} } } }`)).__type)
    return cache.get(name)
  }
  const selection = async (name, depth) => {
    const type = await typeOf(name)
    const parts = []
    for (const field of type?.fields ?? []) {
      if (field.args.some((a) => a.type.kind === 'NON_NULL')) continue
      const kind = kindOf(field.type)
      if (kind === 'SCALAR' || kind === 'ENUM') parts.push(field.name)
      else if (kind === 'OBJECT' && depth > 0) {
        const inner = await selection(named(field.type), depth - 1)
        if (inner) parts.push(`${field.name} { ${inner} }`)
      }
    }
    return parts.join(' ')
  }
  return async (queryName, args = {}) => {
    const root = await typeOf('Query')
    const field = root.fields.find((f) => f.name === queryName)
    if (!field) return { absent: true }
    const kind = kindOf(field.type)
    const body = kind === 'OBJECT' ? ` { ${await selection(named(field.type), 4)} }` : ''
    const literal = Object.entries(args).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(', ')
    try {
      return (await node.gql(`{ ${queryName}${literal ? `(${literal})` : ''}${body} }`))[queryName]
    } catch (error) { return { error: error.message.slice(0, 400) } }
  }
}

async function snapshotOf(base, runs) {
  const node = nodeClient(page, base)
  const q = await allFields(node)
  const out = {}
  for (const name of ['getAppDataMigrations', 'agentDefinitions', 'agentTeamDefinitions', 'agentOrgDefinitions', 'workspaces',
    'projects', 'remoteCollaborationCapability', 'peerNodes', 'applicationsCapability', 'listApplications', 'applicationPackages']) {
    out[name] = await q(name)
  }
  out.listWorkspaceRunHistory = await q('listWorkspaceRunHistory', { limitPerAgent: 50 })
  const settings = await q('getServerSettings')
  out.serverSettings = Array.isArray(settings) ? Object.fromEntries(settings.filter((s) => /ALLOWED|ENABLE_|SERVER_HOST|REMOTE|NETWORK|TAILSCALE/i.test(s.key)).map((s) => [s.key, s.value])) : settings
  out.projectTasks = {}
  for (const project of Array.isArray(out.projects) ? out.projects : []) out.projectTasks[project.name] = await q('projectTasks', { projectId: project.projectId })
  out.runs = {}
  // The new build reads a run's history with agentRunHistoryPage; 1.5.14 with the projection queries.
  const history = async (agentRunId, root) => {
    const frames = []
    let before = null
    do {
      const pageResult = (await node.gql('query($id:String!,$root:AgentRunHistoryRoot,$before:String){ agentRunHistoryPage(agentRunId:$id, root:$root, before:$before){ frames earlier } }', { id: agentRunId, root, before })).agentRunHistoryPage
      frames.unshift(...pageResult.frames)
      before = pageResult.earlier
    } while (before)
    return { frames }
  }
  const read = async (query, args, agentRunId, root) => {
    const old = await q(query, args)
    if (!old.absent) return old
    try { return await history(agentRunId, root) } catch (error) { return { error: error.message.slice(0, 300) } }
  }
  for (const run of runs.agent ?? []) out.runs[run] = await read('getRunProjection', { runId: run }, run, null)
  for (const [teamRunId, agentRunId] of runs.team ?? []) out.runs[agentRunId] = await read('getTeamMemberRunProjection', { teamRunId, agentRunId }, agentRunId, { kind: 'agent_team', runId: teamRunId })
  for (const [orgRunId, agentRunId, memberAddress] of runs.org ?? []) out.runs[agentRunId] = await read('getAgentOrgMemberRunProjection', { orgRunId, agentRunId, memberAddress }, agentRunId, { kind: 'agent_org', runId: orgRunId })
  for (const [orgRunId] of runs.org ?? []) out.orgHistory = await q('getAgentOrgRootHistory', { orgRunId })
  for (const [path, key] of [['/rest/remote-access/settings', 'phoneSettings'], ['/rest/remote-access/devices', 'phoneDevices']]) {
    const r = await node.rest('GET', path)
    out[key] = { status: r.status, body: r.json ?? r.text }
  }
  return out
}

const A = 'http://127.0.0.1:47561'
const B = 'http://127.0.0.1:47563'
const teamRuns = []
for (const [teamRunId, members] of Object.entries(ids.teamTrees)) {
  // The crew inside the Org is read through the Org below.
  if (teamRunId.startsWith('upgrade_crew_30cf')) continue
  for (const [, agentRunId] of members) teamRuns.push([teamRunId, agentRunId])
}
const result = {
  A: await snapshotOf(A, {
    agent: ids.agentRunDirs,
    team: teamRuns,
    org: [[ids.orgRun, ids.orgClerk, '/clerk']],
  }),
  B: process.env.SKIP_B ? { runs: {} } : await snapshotOf(B, { agent: [ids.peerRun, ids.nodeBRun] }),
}

// Attached files, as the user opens them.
result.attachments = {}
for (const [key, file] of [['agent', ids.agentAttachment], ['team', ids.teamAttachment], ['org', ids.orgAttachment]]) {
  const r = await nodeClient(page, A).rest('GET', file.locator)
  result.attachments[key] = { status: r.status, content: r.text ?? JSON.stringify(r.json) }
}

// The application: its settings and its own data, through its own API.
const a = nodeClient(page, A)
const app = ids.applicationId
const configurations = await a.rest('GET', `/rest/applications/${app}/execution-resource-configurations`)
const slot = configurations.json?.slots?.[0]
const appGql = async (query, variables) => (await a.rest('POST', `/rest/applications/${app}/backend/graphql`, { request: { query, variables } }))
const status = await a.rest('GET', `/rest/applications/${app}/backend/status`)
const briefs = await appGql('{ briefs { briefId title status latestRunId latestBindingStatus lastErrorMessage } }')
const detail = await appGql('query($briefId:ID!){ brief(briefId:$briefId){ title status reviewNotes { body } artifacts { path } } }', { briefId: ids.briefId })
const executions = await appGql('query($briefId:ID!){ briefExecutions(briefId:$briefId){ bindingId status runId } }', { briefId: ids.briefId })
result.application = {
  configurationStatus: configurations.status,
  savedOverride: slot?.savedOverride ?? configurations.json ?? configurations.text,
  savedOverrideState: slot?.savedOverrideState,
  issues: slot?.issues,
  engine: status.json ?? status.text,
  briefs: briefs.json ?? briefs.text,
  brief: detail.json ?? detail.text,
  executions: executions.json ?? executions.text,
}

result.desktop = await page.evaluate(async () => ({
  registry: (await window.electronAPI.getNodeRegistrySnapshot()).nodes.map((n) => ({ id: n.id, name: n.name, baseUrl: n.baseUrl, nodeType: n.nodeType })),
  access: await window.electronAPI.getNodeAccessStates(),
  localStorage: Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, String(localStorage.getItem(k)).slice(0, 200)])),
}))

fs.writeFileSync(`${LOGS}/snapshot-${label}.json`, JSON.stringify(result, null, 1), { mode: 0o600 })
const count = (x) => (Array.isArray(x) ? x.length : x?.error ? `ERROR ${x.error}` : x?.absent ? 'absent' : typeof x)
for (const side of ['A', 'B']) {
  console.log(side, Object.entries(result[side]).filter(([k]) => !['runs', 'projectTasks', 'serverSettings', 'phoneSettings', 'phoneDevices'].includes(k)).map(([k, v]) => `${k}=${count(v)}`).join(' '))
  console.log(side, 'runs', Object.entries(result[side].runs).map(([k, v]) => `${k.slice(0, 22)}:${v.conversation ? v.conversation.length : JSON.stringify(v).slice(0, 150)}`).join(' '))
  console.log(side, 'settings', JSON.stringify(result[side].serverSettings))
}
console.log('attachments', JSON.stringify(result.attachments))
console.log('application', JSON.stringify(result.application).replaceAll(app.split('__')[1], '<PKG>').slice(0, 1200))
console.log('desktop', JSON.stringify(result.desktop).slice(0, 900))
page.close()
