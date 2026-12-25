import { stopNode, startNode, sh } from './env.mjs'
const data = '/home/tester/node-data/extensions/desktop-control/data'
const count = () => sh(`ls ${data}/pictures 2>/dev/null | wc -l`).trim()
console.log('pictures before the restart:', count(), '| modes', sh(`stat -c %a ${data}/pictures/* | sort | uniq -c`).trim())
await stopNode()
console.log('pictures with the node stopped:', count())
await startNode({ CODEX_HOME: '/home/tester/codex-home', CODEX_APP_SERVER_COMMAND: '/opt/codex/bin/codex', PATH: '/opt/node/bin:/opt/codex/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' })
console.log('pictures after the node started again:', count())
