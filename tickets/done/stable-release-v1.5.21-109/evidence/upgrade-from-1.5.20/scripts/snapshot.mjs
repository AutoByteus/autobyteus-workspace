// What a user can see of the node, read through its own APIs. Usage: node snapshot.mjs <label>
import fs from 'node:fs'
import { gql, rest } from './node.mjs'

const ids = JSON.parse(fs.readFileSync('/root/abt/seed-ids.json'))
const [label] = process.argv.slice(2)
const named = (x) => x?.name ?? named(x?.ofType)
const kindOf = (x) => (x.kind === 'NON_NULL' || x.kind === 'LIST' ? kindOf(x.ofType) : x.kind)
const REF = 'type { name kind ofType { name kind ofType { name kind ofType { name kind } } } }'

/** Every field of a query, to a fixed depth, built from the node's own schema. */
const cache = new Map()
const typeOf = async (name) => {
  if (!cache.has(name)) cache.set(name, (await gql(`{ __type(name:"${name}"){ fields { name args { name type { kind } } ${REF} } } }`)).__type)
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
const q = async (queryName, args = {}) => {
  const root = await typeOf('Query')
  const field = root.fields.find((f) => f.name === queryName)
  if (!field) return { absent: true }
  const kind = kindOf(field.type)
  const body = kind === 'OBJECT' ? ` { ${await selection(named(field.type), 4)} }` : ''
  const literal = Object.entries(args).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(', ')
  try {
    return (await gql(`{ ${queryName}${literal ? `(${literal})` : ''}${body} }`))[queryName]
  } catch (error) { return { error: error.message.slice(0, 400) } }
}

const out = {}
for (const name of ['getAppDataMigrations', 'getServerSettings', 'getSearchConfig', 'getGeminiSetupConfig', 'qwenSetupStatus', 'getSecretVaultStatus',
  'agentDefinitions', 'agentTeamDefinitions', 'workspaces', 'projects', 'listApplications', 'applicationPackages']) out[name] = await q(name)
out.providerCredentialSettings = await q('providerCredentialSettings', { runtimeKind: 'autobyteus' })
out.listWorkspaceRunHistory = await q('listWorkspaceRunHistory', { limitPerAgent: 50 })
out.projectTasks = await q('projectTasks', { projectId: ids.projectId })
const history = async (agentRunId, root) => {
  const frames = []; let before = null
  do {
    const r = (await gql('query($id:String!,$root:AgentRunHistoryRoot,$before:String){ agentRunHistoryPage(agentRunId:$id, root:$root, before:$before){ frames earlier } }', { id: agentRunId, root, before })).agentRunHistoryPage
    frames.unshift(...r.frames); before = r.earlier
  } while (before)
  return frames
}
out.runs = {}
const wanted = [...Object.entries(ids.agentRuns).map(([k, id]) => [`agent-${k}`, id, null]),
  ...Object.entries(ids.teamMembers ?? {}).map(([k, id]) => [`team-${k}`, id, { kind: 'agent_team', runId: ids.teamRunId }]),
  ...(ids.appRun?.agentRunId ? [['app-run', ids.appRun.agentRunId, null]] : [])]
for (const [name, id, root] of wanted) { try { out.runs[name] = await history(id, root) } catch (e) { out.runs[name] = { error: e.message.slice(0, 300) } } }
const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
const app = {}
app.configuration = (await rest('GET', `${route}/configuration`)).json
app.executionResources = (await rest('GET', `${route}/execution-resource-configurations`)).json
const descriptor = await rest('GET', `${route}/page`)
const query = (n, input) => rest('POST', `/rest${descriptor.json.pagePath}/backend/queries/${n}`, { input })
await rest('POST', `${route}/backend/ensure-ready`)
const read = (await query('readConfiguration', {})).json?.result
app.backendReads = { values: read?.values, secrets: read?.secrets }
app.secret = (await query('resolveOutcome', { key: 'apiKey' })).json?.result
out.application = app
fs.mkdirSync('/root/abt/out', { recursive: true })
fs.writeFileSync(`/root/abt/out/snapshot-${label}.json`, JSON.stringify(out, null, 1), { mode: 0o600 })
const count = (x) => (Array.isArray(x) ? x.length : x?.error ? `ERROR ${x.error}` : x?.absent ? 'absent' : x === undefined ? 'undefined' : typeof x)
console.log(Object.entries(out).filter(([k]) => k !== 'runs' && k !== 'application').map(([k, v]) => `${k}=${count(v)}`).join(' '))
console.log('runs', Object.entries(out.runs).map(([k, v]) => `${k}:${count(v)}`).join(' '))
console.log('application', JSON.stringify({ backendReads: app.backendReads, secret: app.secret, slots: app.executionResources?.slots?.length }))
console.log('migrations', out.getAppDataMigrations?.length, JSON.stringify((out.getAppDataMigrations ?? []).filter((m) => m.status !== 'SUCCEEDED').map((m) => [m.migrationId, m.status])))
process.exit(0)
