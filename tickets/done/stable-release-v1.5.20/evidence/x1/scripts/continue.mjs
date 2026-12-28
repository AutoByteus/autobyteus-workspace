import fs from 'node:fs'
import { connect, nodeClient } from './page.mjs'
import { talk } from './talk.mjs'
const [cdp, server, suffix] = process.argv.slice(2)
const ids = JSON.parse(fs.readFileSync('/private/tmp/dlv928/logs/seed-ids.json', 'utf8'))
const page = await connect(Number(cdp))
const out = {}
for (const label of ['custom', 'qwen']) {
  const runId = ids.agentRuns[label]
  out[label] = await talk(page, `ws://127.0.0.1:${server}/ws/agent/${runId}`, { content: `${suffix}-agent-${label}` }, { quietMs: 6000 })
}
out.team = await talk(page, `ws://127.0.0.1:${server}/ws/agent-team/${ids.teamRunId}`, { content: `${suffix}-team-lead`, agent_run_id: ids.teamMembers.lead }, { quietMs: 6000 })
console.log(JSON.stringify(out, null, 1))
page.close()
