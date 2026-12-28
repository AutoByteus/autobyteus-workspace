// Round 5: the test desktop, the scripted model and the merged built server (the desktop app's code did not change).
import { startContainer, startNode, sh, background, rest, gql } from './env.mjs'
await startContainer()
console.log('dockerenv:', sh('test -f /.dockerenv && echo present || echo absent').trim())
background('exec /opt/node/bin/node /journey/in/model.mjs >/journey/out/model.log 2>&1')
await startNode()
console.log('health ok')
console.log(sh('grep -iE "EXTENSION|Error" /journey/out/node.log | grep -iv "level=info" | head -10 || true'))
