// Stops the server and starts it again; reports what the start pass did, whether a permission window is open, and what
// the card says. Nothing lists the extensions before the health check answers.
import { stopNode, startNode, sh, sessions, gql } from './env.mjs'
import { promptUp } from './prompt.mjs'
const log = '/home/tester/node-data/extensions/desktop-control/extension.log'
const lines = () => Number(sh(`cat ${log} | wc -l`).trim())
const before = lines()
await stopNode(); await startNode()
console.log('health ok; permission window open:', promptUp(), '| open sessions:', sessions())
console.log('log since the restart:', sh(`tail -n +${before + 1} ${log}`).trim().replace(/\n/g, ' || ') || '(nothing)')
