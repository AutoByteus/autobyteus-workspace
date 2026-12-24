// Runs inside the storage VM: share, wait for the other side's marker, stop sharing, thirty times.
import fs from 'node:fs'
const home = process.env.HOME
const auth = fs.readFileSync(`${home}/j/auth`, 'utf8').trim().replace('Authorization: ', '')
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (what, probe, ms = 90_000) => { const end = Date.now() + ms; for (;;) { if (await probe()) return; if (Date.now() > end) throw new Error(`timed out: ${what}`); await sleep(200) } }
for (let i = 1; i <= 30; i += 1) {
  if (!(await act('state')).share) await act('share', { name: 'projects', folder: `${home}/j/real-projects` })
  await until('shared', async () => (await act('state')).share?.state === 'ok')
  await until(`ready ${i}`, () => fs.existsSync(`${home}/j/real-projects/ready-${i}`))
  console.log(`cycle ${i} stop_at=${Date.now()}`)
  await act('stopSharing')
}
console.log('done 30 cycles')
