// One message to an agent run over its composer socket; resolves with the scripted steps' tool results once the turn ends.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
import { CORE, NODE_URL, OUT, credential, sleep, until } from './env.mjs'
const require = createRequire(`${CORE}/autobyteus-server-ts/package.json`)
const WebSocket = require('ws')
export const tell = async (runId, caseId, steps = [], { ms = 180_000, during } = {}) => {
  for (const f of [`script-${caseId}.json`, `model-results-${caseId}.jsonl`, `model-new-${caseId}.jsonl`]) fs.rmSync(path.join(OUT, f), { force: true })
  fs.writeFileSync(path.join(OUT, `script-${caseId}.json`), JSON.stringify(steps))
  const socket = new WebSocket(`${NODE_URL.replace(/^http/, 'ws')}/ws/agent/${runId}?access_token=${credential}`)
  const frames = []
  socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))) } catch {} })
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject) })
  await until('socket', () => frames.some((f) => f.type === 'CONNECTED'), 60_000)
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: runId, content: `CASE:${caseId} go`, message_id: `m-${Date.now()}`, dedupe_key: `agent_run_input:e2e:m-${Date.now()}`, context_file_paths: [], image_urls: [] } }))
  const lines = (name) => { try { return fs.readFileSync(path.join(OUT, name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) } catch { return [] } }
  try {
    await until(`the model to be asked (${caseId})`, () => lines(`model-new-${caseId}.jsonl`).length > 0, ms)
    await until(`${steps.length} tool results of ${caseId}`, () => lines(`model-results-${caseId}.jsonl`).length >= steps.length, ms)
    await sleep(2_500)
  } finally {
    fs.writeFileSync(path.join(OUT, `frames-${caseId}.json`), JSON.stringify(frames.map((f) => f.type)))
    socket.close()
  }
  return { results: lines(`model-results-${caseId}.jsonl`).map((r) => r.result), received: lines(`model-new-${caseId}.jsonl`).map((r) => r.new).join('\n') }
}
