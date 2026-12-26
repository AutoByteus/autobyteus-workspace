// Asks the extension for the screen permission and takes a picture of the prompt; a later step answers it.
import { rest, until, sleep, deskShot, promptUp, NAME, docker, OUT } from './env.mjs'
rest('/rest/extensions/desktop-control/actions/allow', null).then((r) => console.log('allow answered', r.status, JSON.stringify(r.body).slice(0, 200))).catch(() => {})
await until('the permission prompt', promptUp, 60_000)
await sleep(2_000)
console.log(deskShot(process.argv[2] ?? 'prompt'))
process.exit(0)
