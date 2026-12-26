// DESK-01 (a): every input tool through the node, checked against what the test window received; then a second run while in use.
import fs from 'node:fs'; import path from 'node:path'
import { J, OUT, gql, sleep, sessions, events, testWindow, deskShot } from './env.mjs'
import { tell } from './talk.mjs'
const operator = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
await testWindow()
const seen = await tell(operator.runId, 'DESK-A', [{ look: true }, { click: 'button' }, { click: 'entry' }, { type: 'first words' }, { keys: 'ctrl+a' }, { type: 'typed by 2.0.0 — 中文 ✓' },
  { drag: 'pad' }, { scroll: 'scroller', direction: 'down', steps: 3 }, { look: true }, { open: true }], { ms: 300_000 })
await sleep(1_500)
const all = events(); const bounds = (n) => all.findLast((e) => e.event === 'bounds' && e.name === n)
const inside = (e, b) => e.x >= b.x && e.x <= b.x + b.w && e.y >= b.y && e.y <= b.y + b.h
const presses = all.filter((e) => e.event === 'press')
const report = {
  results: seen.results.map((r) => r.slice(0, 130)),
  pressOnButton: presses.filter((e) => inside(e, bounds('button'))).length,
  pressOnEntry: presses.filter((e) => inside(e, bounds('entry'))).length,
  finalText: all.findLast((e) => e.event === 'text')?.value,
  ctrlA: all.some((e) => e.event === 'key' && e.key === 'a' && e.mods.includes('ctrl')),
  drag: all.findLast((e) => e.event === 'drag') ?? null,
  vscroll: all.findLast((e) => e.event === 'vscroll')?.value ?? null,
  sessionsAfter: sessions(),
}
deskShot('DESK-01-after-inputs')
const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier)
const created = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
  agentDefinitionId: operator.definitionId, workspaceRootPath: '/home/tester/ws', llmModelIdentifier: models.find((m) => m.startsWith('scripted-desktop-model')), autoExecuteTools: true, runtimeKind: 'autobyteus' } })).createAgentRun
if (!created.success) throw new Error(created.message)
fs.writeFileSync(path.join(J, 'second-run.json'), JSON.stringify({ runId: created.runId }))
const other = await tell(created.runId, 'DESK-B', [{ look: true }])
report.secondRunWhileInUse = other.results[0]?.slice(0, 220)
report.sessionsWithSecond = sessions()
fs.writeFileSync(path.join(OUT, 'DESK-01a.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
