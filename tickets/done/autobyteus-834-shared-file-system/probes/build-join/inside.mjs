// Runs inside the laptop VM with one exec call: connect, write, wait for the folder to go, thirty times. The host only
// shares and stops sharing on the other VM, and learns "ready" from a marker this writes into the shared folder.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const auth = fs.readFileSync(`${process.env.HOME}/j/auth`, 'utf8').trim().replace('Authorization: ', '')
const officeId = process.argv[2]
/** Waits out a node or an extension that is still starting; any other refusal is shown. */
const act = async (action, input = {}) => {
  for (let tries = 0; ; tries += 1) {
    const answer = await fetch(`http://127.0.0.1:8000/rest/extensions/shared-file-system/actions/${action}`,
      { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(input) })
    const body = await answer.json()
    if (answer.ok) return body.output
    if (tries >= 100) throw new Error(`${action}: ${answer.status} ${JSON.stringify(body)}`)
    await new Promise((r) => setTimeout(r, 300))
  }
}
const mounted = () => fs.readFileSync('/proc/self/mountinfo', 'utf8').includes('autobyteus-files')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (what, probe, ms = 60_000) => { const end = Date.now() + ms; for (;;) { if (await probe()) return; if (Date.now() > end) throw new Error(`timed out: ${what}`); await sleep(100) } }
for (let i = 1; i <= 30; i += 1) {
  let row
  await until('offered', async () => { row = (await act('state')).others.find((r) => r.name === 'projects'); return row && ['available', 'connected'].includes(row.state) })
  if (row.state !== 'connected') await act('connect', { nodeId: officeId, name: 'projects' })
  await until('mounted', async () => mounted() && (await act('state')).others.find((r) => r.name === 'projects')?.state === 'connected')
  fs.writeFileSync(`/Volumes/autobyteus-files/projects/ready-${i}`, 'ready\n')
  execFileSync('sync')
  await until('folder gone', () => !mounted())
  const gone = Date.now()
  console.log(`cycle ${i} gone_at=${gone}`)
}
console.log('done 30 cycles')
