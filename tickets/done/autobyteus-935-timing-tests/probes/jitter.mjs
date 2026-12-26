// Small random delays for a whole test run, as a busy computer gives them: file operations of `node:fs/promises` and the
// `exit`/`close` of child processes answer a little later. No CPU load. It changes no result, only when it comes.
// Use: JITTER_SEED=<n> NODE_OPTIONS="--import <this file>" node --test "tests/*.test.mjs"
import { ChildProcess } from 'node:child_process'
import fs from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
if (process.env.JITTER_SEED) {
  let state = Number(process.env.JITTER_SEED) * 7919 + 1
  const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648 }
  const real = setTimeout
  // Most answers come at once; one in five up to 60 ms later; one in fifty 250 ms later.
  const late = () => { const r = random(); return r < 0.02 ? 250 : r < 0.2 ? random() * 60 : 0 }
  const wait = (ms) => new Promise((resolve) => real(resolve, ms))
  for (const name of ['readFile', 'writeFile', 'access', 'stat', 'lstat', 'rename', 'mkdir', 'rm', 'open', 'readdir', 'chmod', 'symlink', 'realpath']) {
    const original = fs[name]
    fs[name] = async (...args) => { const ms = late(); if (ms) await wait(ms); return original(...args) }
  }
  const { emit } = ChildProcess.prototype
  ChildProcess.prototype.emit = function (event, ...rest) {
    if (event !== 'exit' && event !== 'close') return emit.call(this, event, ...rest)
    const ms = late()
    this.jitter = (this.jitter ?? Promise.resolve()).then(() => (ms ? wait(ms) : undefined)).then(() => { emit.call(this, event, ...rest) })
    return true
  }
  syncBuiltinESMExports()
}
