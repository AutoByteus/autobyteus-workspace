import fs from 'node:fs'; import path from 'node:path'
import { J, OUT, sleep, sessions, deskClick, promptUp, until, gql, PROMPT } from './env.mjs'
import { tell } from './talk.mjs'
const { runId } = JSON.parse(fs.readFileSync(path.join(J, 'operator.json'), 'utf8'))
deskClick(PROMPT.title, PROMPT.interaction, PROMPT.share)
await until('prompt closed', () => !promptUp(), 60_000)
await sleep(5_000)
const r = await tell(runId, 'DESK-H', [{ look: true }, { click: 'button' }])
const ext = (await gql('{ extensions { extensions { id state ready message } } }')).extensions.extensions.find((e) => e.id === 'desktop-control')
const report = { results: r.results.map((x) => x.slice(0, 160)), sessions: sessions(), extension: ext, promptUp: promptUp() }
fs.writeFileSync(path.join(OUT, 'DESK-01d.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report, null, 1))
process.exit(0)
