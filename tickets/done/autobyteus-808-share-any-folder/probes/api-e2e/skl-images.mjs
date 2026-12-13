// SKL setup: run from the short clone. Use a disposable engine only for making the two current test builds.
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const [ext, evidence] = process.argv.slice(2)
assert.equal(process.cwd(), '/private/tmp/ab808w')
const e = '/private/tmp/ab808e'
mkdirSync(e)
mkdirSync(e+'/fixtures')
const cli = spawn(process.execPath, [
  'autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs', '--package', ext+'/computer-engine',
  '--dir', e+'/d', '--short-dir', e+'/v', '--share-rw', e+'/fixtures', '--remove'
], { stdio:['ignore','pipe','inherit'] })
const done = once(cli,'close')
const lines = createInterface({input:cli.stdout})
let complete = false
try {
  for await (const line of lines) {
    if (!line.includes('[progress]')) console.log(line)
    if (!line.includes('running; SIGINT or SIGTERM')) continue
    for (const name of ['node-image.sh','node-images-skl.sh']) {
      execFileSync('bash',[evidence+'/scripts/'+name],{stdio:'inherit',timeout:900000})
    }
    complete = true
    cli.kill('SIGTERM')
  }
} finally {
  if (!complete && cli.exitCode === null) cli.kill('SIGTERM')
  const [code] = await done
  assert.equal(code,0)
  assert(complete)
}
