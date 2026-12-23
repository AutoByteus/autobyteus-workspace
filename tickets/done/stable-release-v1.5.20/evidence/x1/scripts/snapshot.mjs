// What a user can see of the node, read through its own APIs from the window. Usage: node snapshot.mjs <cdp> <server> <label>
import fs from 'node:fs'
import { connect, nodeClient } from './page.mjs'
const R = '/private/tmp/dlv928'
const [cdp, server, label] = process.argv.slice(2)
const ids = JSON.parse(fs.readFileSync(`${R}/logs/seed-ids.json`))
const page = await connect(Number(cdp)); const node = nodeClient(page, `http://127.0.0.1:${server}`)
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

const q = await allFields(node)
const out = {}
for (const name of ['getAppDataMigrations', 'getServerSettings', 'getSearchConfig', 'getGeminiSetupConfig', 'qwenSetupStatus', 'getSecretVaultStatus',
  'agentDefinitions', 'agentTeamDefinitions', 'workspaces', 'projects', 'listApplications', 'applicationPackages']) out[name] = await q(name)
out.providerCredentialSettings = await q('providerCredentialSettings', { runtimeKind: 'autobyteus' })
out.listWorkspaceRunHistory = await q('listWorkspaceRunHistory', { limitPerAgent: 50 })
out.projectTasks = await q('projectTasks', { projectId: ids.projectId })
out.runs = {}
const history = async (agentRunId, root) => {
  const frames = []; let before = null
  do {
    const r = (await node.gql('query($id:String!,$root:AgentRunHistoryRoot,$before:String){ agentRunHistoryPage(agentRunId:$id, root:$root, before:$before){ frames earlier } }', { id: agentRunId, root, before })).agentRunHistoryPage
    frames.unshift(...r.frames); before = r.earlier
  } while (before)
  return frames
}
const wanted = [['agent-custom', ids.agentRuns.custom, null], ['agent-qwen', ids.agentRuns.qwen, null],
  ['team-lead', ids.teamMembers.lead, { kind: 'agent_team', runId: ids.teamRunId }], ['app-run', ids.appRun.agentRunId, null]]
for (const [name, id, root] of wanted) { try { out.runs[name] = await history(id, root) } catch (e) { out.runs[name] = { error: e.message.slice(0, 300) } } }
const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
const app = {}
app.configuration = (await node.rest('GET', `${route}/configuration`)).json
app.executionResources = (await node.rest('GET', `${route}/execution-resource-configurations`)).json
const descriptor = await node.rest('GET', `${route}/page`)
const query = (n, input) => node.rest('POST', `/rest${descriptor.json.pagePath}/backend/queries/${n}`, { input })
await node.rest('POST', `${route}/backend/ensure-ready`)
const read = (await query('readConfiguration', {})).json?.result
app.backendReads = { values: read?.values, secrets: read?.secrets }
app.secret = (await query('resolveOutcome', { key: 'apiKey' })).json?.result
out.application = app
fs.writeFileSync(`${R}/logs/snapshot-${label}.json`, JSON.stringify(out, null, 1), { mode: 0o600 })
const count = (x) => (Array.isArray(x) ? x.length : x?.error ? `ERROR ${x.error}` : x?.absent ? 'absent' : x === undefined ? 'undefined' : typeof x)
console.log(Object.entries(out).filter(([k]) => k !== 'runs' && k !== 'application').map(([k, v]) => `${k}=${count(v)}`).join(' '))
console.log('runs', Object.entries(out.runs).map(([k, v]) => `${k}:${count(v)}`).join(' '))
console.log('application', JSON.stringify({ backendReads: app.backendReads, secret: app.secret, fields: app.configuration?.fields?.length, slots: app.executionResources?.slots?.length }))
console.log('migrations', out.getAppDataMigrations?.length, JSON.stringify((out.getAppDataMigrations ?? []).filter((m) => m.status !== 'SUCCEEDED').map((m) => [m.migrationId, m.status])))
page.close()
