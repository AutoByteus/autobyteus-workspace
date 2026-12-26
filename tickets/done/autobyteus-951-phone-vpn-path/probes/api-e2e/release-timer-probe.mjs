import http from 'node:http'
import { mock } from 'node:test'
const mode = process.argv[2] ?? 'faked'   // 'faked': the second download runs while setTimeout is faked
const server = http.createServer((req, res) => res.end('x'))
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${server.address().port}/`
const real = setTimeout
const sleep = (ms) => new Promise((r) => real(r, ms))
await (await fetch(url)).text()
await sleep(50)
if (mode === 'faked') mock.timers.enable({ apis: ['setTimeout'] })
const second = (async () => (await fetch(url)).text())()
const outcome = await Promise.race([second.then(() => 'answered'), sleep(3000).then(() => 'hung')])
if (mode === 'faked') mock.timers.reset()
server.closeAllConnections()
await sleep(200)
globalThis.gc()
await sleep(200)
globalThis.gc()
await sleep(8000)
console.log(`second download ${outcome}; process survived`)
process.exit(0)
