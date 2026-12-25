import { startContainer, startNode, sh, run, rest, NAME } from './env.mjs'
await startContainer()
console.log('dockerenv:', sh('test -f /.dockerenv && echo present || echo absent').trim())
await startNode()
console.log('health ok')
console.log(sh('grep -iE "desktop|extension" /journey/out/node.log | head -20 || true'))
console.log(sh('ss -ltn 2>/dev/null || cat /proc/net/tcp | head'))
