// The wrapper runs as the image runs it, with /tmp redirected into a test-owned tree.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const source = readFileSync(new URL('../layer/wait-for-x-wsl.sh', import.meta.url), 'utf8')
// The program under the wrapper: its arguments, its pid and whether the X socket was there when it started.
const probe = `
const { statSync } = require('node:fs')
const [socket, ...args] = process.argv.slice(1)
let server = false
try { server = statSync(socket).isSocket() } catch {}
console.log(JSON.stringify({ args, server, pid: process.pid }))
process.exit(7)`

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'x-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(dir + '/tmp/.X11-unix', { recursive: true })
  mkdirSync(dir + '/bin')
  const script = dir + '/wait'
  const body = source.replaceAll('/tmp/', dir + '/tmp/')
  assert.ok(body.includes(dir + '/tmp/.X11-unix/X'))
  writeFileSync(script, body, { mode: 0o700 })
  const socket = dir + '/tmp/.X11-unix/X99'
  async function listen() {
    const server = createServer()
    t.after(() => server.close())
    await new Promise((resolve, reject) => server.once('error', reject).listen(socket, resolve))
  }
  function run(args = [], env = {}) {
    const started = Date.now()
    const child = spawn(script, [process.execPath, '-e', probe, socket, ...args],
      { env: { PATH: '/usr/bin:/bin', DISPLAY: ':99', ...env } })
    let stdout = '', stderr = ''
    child.stdout.on('data', data => { stdout += data })
    child.stderr.on('data', data => { stderr += data })
    return new Promise((resolve, reject) => child.on('error', reject).on('close', status => {
      assert.equal(status, 7, 'the program exit status: ' + stderr)
      const program = JSON.parse(stdout)
      assert.equal(program.pid, child.pid, 'exec keeps the pid supervisor signals')
      resolve({ ...program, ms: Date.now() - started })
    }))
  }
  return { dir, socket, listen, run }
}

test('a listening X server starts the program at once, with its arguments unchanged', async t => {
  const { listen, run } = setup(t)
  await listen()
  const args = ['a b', "it's", '"quoted"', '$HOME', '', '-lc', 'if true; then echo "x"; fi']
  const result = await run(args)
  assert.deepEqual(result.args, args)
  assert.equal(result.server, true)
  assert.ok(result.ms < 10000, 'no 30 s wait: ' + result.ms)
})

test('the program starts only after a late X server listens', async t => {
  const { listen, run } = setup(t)
  const running = run()
  await new Promise(resolve => setTimeout(resolve, 300))
  await listen()
  const result = await running
  assert.equal(result.server, true)
  assert.ok(result.ms < 10000, 'no 30 s wait: ' + result.ms)
})

test('without an X server the program still starts after the bounded wait; a plain file is no server', async t => {
  const { socket, run } = setup(t)
  writeFileSync(socket, '')
  const result = await run([], { WAIT_FOR_X_SECONDS: '1' })
  assert.equal(result.server, false)
  assert.ok(result.ms >= 900, 'waited: ' + result.ms)
})

test('the default bound is 30 seconds of 0.1 s checks', async t => {
  const { dir, run } = setup(t)
  writeFileSync(dir + '/bin/sleep', '#!/bin/sh\necho "$1" >> ' + dir + '/sleeps\n', { mode: 0o700 })
  await run([], { PATH: dir + '/bin:/usr/bin:/bin' })
  assert.deepEqual(readFileSync(dir + '/sleeps', 'utf8').split('\n').filter(Boolean), Array(300).fill('0.1'))
})
