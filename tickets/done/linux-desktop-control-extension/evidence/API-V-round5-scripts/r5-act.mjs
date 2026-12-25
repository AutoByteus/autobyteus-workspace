// One agent message to the real Computer Use Operator definition; the scripted model looks, presses the window's button
// and types, through view_desktop / click_on_desktop / type_on_desktop. `new` makes the team first.
import fs from 'node:fs'; import path from 'node:path'
import { events, testWindow, sessions, deskShot, sh, sleep, OUT } from './env.mjs'
import { createTeam, team, tell } from './team.mjs'
const [caseId, mode, word] = process.argv.slice(2)
const info = mode === 'new' ? await createTeam() : team()
if (mode === 'new') console.log('operator tools:', info.operatorTools.join(' '), '| model', info.model)
await testWindow()
const before = events().length
const started = Date.now()
const steps = [{ look: true }, { click: 'button' }, { click: 'entry' }, { type: word ?? caseId }, { look: true }]
const frames = await tell(info, caseId, steps)
const got = events().slice(before)
console.log(caseId, 'turn', Math.round((Date.now() - started) / 1000), 's | presses', got.filter((e) => e.event === 'press').length, '| last text', JSON.stringify(got.filter((e) => e.event === 'text').at(-1)?.value ?? null), '| open sessions', sessions())
const results = path.join(OUT, `model-results-${caseId}.jsonl`)
for (const line of fs.existsSync(results) ? fs.readFileSync(results, 'utf8').trim().split('\n') : []) { const r = JSON.parse(line); console.log('  step', r.step, r.result.replace(/\s+/g, ' ').slice(0, 220)) }
deskShot(`API-V15-desktop-after-${caseId}`)
