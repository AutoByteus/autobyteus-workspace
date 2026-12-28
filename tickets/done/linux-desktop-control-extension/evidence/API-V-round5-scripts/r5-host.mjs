// The test desktop stands for a computer: without the container marker the node offers the extension.
import { docker, NAME, stopNode, startNode, sh } from './env.mjs'
docker(['exec', '-u', '0', NAME, 'rm', '-f', '/.dockerenv'])
console.log('dockerenv:', sh('test -f /.dockerenv && echo present || echo absent').trim())
await stopNode(); await startNode(); console.log('node restarted')
