import fs from 'node:fs'
import { connect } from './page.mjs'
import { talk } from './talk.mjs'
const [cdp, server, teamRunId, agentRunId, content] = process.argv.slice(2)
const page = await connect(Number(cdp))
console.log(JSON.stringify(await talk(page, `ws://127.0.0.1:${server}/ws/agent-team/${teamRunId}`, { content, agent_run_id: agentRunId }, { quietMs: 5000 })).slice(0, 700))
page.close()
