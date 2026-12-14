// Run as vncuser inside the joined archive's networkless test container.
// Wait for the browser to actually render a local sign-in page before measuring.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { verifyListeners } from './check-listeners.mjs'

const [starter, port] = process.argv.slice(2).map(Number)
const page = createServer((request, response) => {
  if (!/\bChrome\//.test(request.headers['user-agent'] ?? '')) {
    response.writeHead(400).end()
  } else if (request.url === '/sign-in') {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Sign in</title><h1>Sign in</h1><img src="/opened">')
  } else if (request.url === '/opened') {
    response.writeHead(204).end()
    page.emit('opened')
  } else {
    response.writeHead(404).end()
  }
})
page.listen(0, '127.0.0.1')
await once(page, 'listening')
const opened = once(page, 'opened', { signal: AbortSignal.timeout(45_000) })
const browser = spawn('/usr/local/bin/open-vnc-browser-url.sh', [
  'http://127.0.0.1:' + page.address().port + '/sign-in',
], { stdio: ['ignore', 'inherit', 'inherit'], detached: true })
browser.unref() // xdg-open can stay with the browser
await opened
await new Promise(resolve => page.close(resolve))
console.error('Chromium opened the sign-in page; fixture listener closed.')

function processInfo(pid) {
  const read = file => readFileSync('/proc/' + pid + '/' + file, 'utf8')
  return {
    parent: Number(read('status').match(/^PPid:\s+(\d+)/m)?.[1]),
    argv: read('cmdline').split('\0'),
  }
}
const snapshot = execFileSync('ss', ['-ltnHp'], { encoding: 'utf8' })
console.error(snapshot)
for (const listener of verifyListeners(snapshot, port, starter, processInfo)) console.error(listener)
