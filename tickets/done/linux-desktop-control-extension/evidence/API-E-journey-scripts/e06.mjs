import fs from 'node:fs'; import { createRequire } from 'node:module'
import { CORE, NODE_URL, OUT, credential, gql, sleep, until, testWindow, events, sessions, deskShot, sh } from './env.mjs'
import { openApp } from './card.mjs'
const require = createRequire(`${CORE}/autobyteus-server-ts/package.json`)
const WebSocket = require('ws')
const PROMPT = 'On my desktop there is a window titled TEST WINDOW. Please type "Grüße vom Operator, 42 €" into its text field, then press its button labelled BUTTON once. Tell me when it is done.'
await testWindow()
const before = events().length
const run = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
  agentDefinitionId: 'computer-use-operator', workspaceRootPath: '/home/tester/ws', llmModelIdentifier: 'gpt-6.1-terra', llmConfig: { reasoning_effort: 'medium' }, autoExecuteTools: true, runtimeKind: 'codex_app_server',
} })).createAgentRun
if (!run.success) throw new Error(run.message)
console.log('run', run.runId)
const socket = new WebSocket(`${NODE_URL.replace(/^http/, 'ws')}/ws/agent/${run.runId}?access_token=${credential}`)
const frames = []
socket.on('message', (raw) => { try { const f = JSON.parse(String(raw)); frames.push(f); fs.appendFileSync(`${OUT}/e06-frames.jsonl`, JSON.stringify(f) + '\n') } catch {} })
await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject) })
await until('connected', () => frames.some((f) => f.type === 'CONNECTED'), 60_000)
const started = Date.now()
console.log('PROMPT:', PROMPT)
socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: run.runId, content: PROMPT, message_id: `m-${started}`, dedupe_key: `agent_run_input:e2e:m-${started}`, context_file_paths: [], image_urls: [] } }))
let cardSeen = false, seenTypes = new Set()
const done = () => frames.some((f) => /TURN_COMPLETED|TURN_FAILED|ERROR/.test(f.type))
while (!done() && Date.now() - started < 600_000) {
  await sleep(3000)
  for (const f of frames) if (!seenTypes.has(f.type)) { seenTypes.add(f.type); console.log(`+${Math.round((Date.now() - started) / 1000)}s first ${f.type}`) }
  if (!cardSeen && sessions() > 0) {
    cardSeen = true
    const app = await openApp(); await app.openCardPage()
    console.log('PAGE while in use:', await app.pageText()); await app.shot('API-E06-card-in-use'); await app.browser.close()
    deskShot('API-E06-desktop-in-use')
  }
}
await sleep(4000)
console.log('turn ended after', Math.round((Date.now() - started) / 1000), 's:', [...new Set(frames.map((f) => f.type))].join(' '))
const got = events().slice(before)
console.log('presses', JSON.stringify(got.filter((e) => e.event === 'press')))
console.log('keys', JSON.stringify(got.filter((e) => e.event === 'key').map((e) => [...e.mods, e.key].join('+'))))
console.log('last text', JSON.stringify(got.filter((e) => e.event === 'text').at(-1)?.value))
deskShot('API-E06-desktop-after')
socket.close()
