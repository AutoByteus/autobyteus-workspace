// Sends a new message to every old run. Usage: node continue.mjs <suffix>
import fs from 'node:fs'
import { rest, talk } from './node.mjs'

const ids = JSON.parse(fs.readFileSync('/root/abt/seed-ids.json'))
const [suffix] = process.argv.slice(2)
for (const [label, runId] of Object.entries(ids.agentRuns)) {
  const r = await talk(`/ws/agent/${runId}`, { content: `${suffix}-agent-${label}` }, { quietMs: 6000 })
  console.log(label, JSON.stringify(r))
}
if (ids.teamMembers?.lead) {
  console.log('team', JSON.stringify(await talk(`/ws/agent-team/${ids.teamRunId}`, { content: `${suffix}-team-lead`, agent_run_id: ids.teamMembers.lead }, { quietMs: 6000 })))
}
if (ids.appRun?.bindingId) {
  const route = `/rest/applications/${encodeURIComponent(ids.applicationId)}`
  await rest('POST', `${route}/backend/ensure-ready`)
  const descriptor = await rest('GET', `${route}/page`)
  const sent = await rest('POST', `/rest${descriptor.json.pagePath}/backend/queries/sendProbeInput`, { input: { bindingId: ids.appRun.bindingId, text: `${suffix}-app` } })
  console.log('app', sent.status, JSON.stringify(sent.json ?? sent.text).slice(0, 300))
  await new Promise((r) => setTimeout(r, 6000))
}
process.exit(0)
