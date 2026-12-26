// DESK-02 (b): answer the permission window; then a real Codex operator run does one task on the test desktop.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
import { J, CORE, OUT, NODE_URL, credential, gql, sleep, until, deskClick, deskShot, promptUp, testWindow, events, sessions, PROMPT } from './env.mjs'
const WebSocket = createRequire(`${CORE}/autobyteus-server-ts/package.json`)('ws')
if (promptUp()) deskClick(PROMPT.title, PROMPT.interaction, PROMPT.share)
await until('prompt closed', () => !promptUp(), 60_000)
const ext = async () => (await gql('{ extensions { extensions { id ready message agentTools } } }')).extensions.extensions.find((e) => e.id === 'desktop-control')
await until('allowed', async () => (await ext()).ready, 60_000)
const def = (await gql('query($id:String!){ agentDefinition(id:$id){ toolNames extensionIds personalSettingsBase } }', { id: 'computer-use-operator' })).agentDefinition
console.log('operator:', JSON.stringify({ extensionIds: def.extensionIds, desktopTools: def.toolNames.filter((n) => n.includes('desktop')) }))
const models = await until('codex models', async () => {
  const s = (await gql('query($k:String){ providerModelCatalogSnapshots(runtimeKind:$k){ llmModels { modelIdentifier } } }', { k: 'codex_app_server' })).providerModelCatalogSnapshots
  const all = s.flatMap((x) => x.llmModels.map((m) => m.modelIdentifier)); return all.length ? all : null
}, 120_000)
const model = models.find((m) => m === 'gpt-6.1-terra') ?? models.find((m) => m.includes('terra'))
if (!model) throw new Error(`no terra model in ${models.join(' ')}`)
await testWindow()
const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
  agentDefinitionId: 'computer-use-operator', runtimeKind: 'codex_app_server', llmModelIdentifier: model, llmConfig: { reasoning_effort: 'medium' }, workspaceRootPath: '/home/tester/ws', autoExecuteTools: true } })).createAgentRun
if (!created.success) throw new Error(created.message)
const socket = new WebSocket(`${NODE_URL.replace(/^http/, 'ws')}/ws/agent/${created.runId}?access_token=${credential}`)
const frames = []
socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))) } catch {} })
await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject) })
await until('socket', () => frames.some((f) => f.type === 'CONNECTED'), 60_000)
const task = 'On the screen of this computer there is a window titled TEST WINDOW. Using the desktop, click its button labelled BUTTON once, then click the empty text field below the button and type exactly: codex was here. Then look at the screen again and tell me in one sentence what the text field shows. Do nothing else on the desktop.'
const sent = Date.now()
socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: created.runId, content: task, message_id: `m-${sent}`, dedupe_key: `agent_run_input:e2e:m-${sent}`, context_file_paths: [], image_urls: [] } }))
await until('the turn to end', () => frames.some((f) => f.type === 'TURN_COMPLETED' || f.type === 'TURN_INTERRUPTED' || f.type === 'ERROR'), 600_000)
await sleep(3_000)
socket.close()
const calls = frames.filter((f) => f.type === 'TOOL_EXECUTION_STARTED' || f.type === 'TOOL_EXECUTION_SUCCEEDED' || f.type === 'TOOL_EXECUTION_FAILED')
  .map((f) => `${f.type.replace('TOOL_EXECUTION_', '')} ${f.payload?.tool_name ?? ''} ${JSON.stringify(f.payload?.arguments ?? f.payload?.error ?? '').slice(0, 220)}`)
const answer = frames.filter((f) => f.type === 'ASSISTANT_COMPLETE').map((f) => f.payload?.content ?? '').join(' ') || frames.filter((f) => f.type === 'SEGMENT_CONTENT_BATCH' || f.type === 'SEGMENT_CONTENT').map((f) => JSON.stringify(f.payload).slice(0, 200)).slice(-6).join(' | ')
const all = events(); const bounds = (n) => all.findLast((e) => e.event === 'bounds' && e.name === n)
const inside = (e, b) => e.x >= b.x && e.x <= b.x + b.w && e.y >= b.y && e.y <= b.y + b.h
const report = {
  model, runId: created.runId, seconds: Math.round((Date.now() - sent) / 1000),
  end: frames.find((f) => f.type.startsWith('TURN_C') || f.type.startsWith('TURN_I') || f.type === 'ERROR')?.type,
  calls, answer: String(answer).slice(0, 900),
  window: { pressOnButton: all.filter((e) => e.event === 'press' && inside(e, bounds('button'))).length, pressOnEntry: all.filter((e) => e.event === 'press' && inside(e, bounds('entry'))).length, otherPresses: all.filter((e) => e.event === 'press' && !inside(e, bounds('button')) && !inside(e, bounds('entry'))).length, finalText: all.findLast((e) => e.event === 'text')?.value },
  sessions: sessions(),
}
deskShot('DESK-02-after')
fs.writeFileSync(path.join(OUT, 'DESK-02-codex.json'), JSON.stringify(report, null, 1))
fs.writeFileSync(path.join(J, 'codex-frames.json'), JSON.stringify(frames))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
