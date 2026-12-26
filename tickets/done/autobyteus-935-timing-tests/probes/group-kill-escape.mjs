// Does SIGKILL to a program's process group always end a child that program is just making?
// Runs the shape of the Computer Engine's run() + its test's scripted limactl: a bash script (own process group) that
// notes its start in a file and then makes a child `sleep`. The group is killed as soon as the note is seen, or after
// a small varied delay. Counts the children that are still alive 500 ms later. Usage: node group-kill-escape.mjs <rounds>
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const rounds = Number(process.argv[2] ?? 300)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gke-'))
const file = path.join(dir, 'prog')
const tag = `5${process.pid}`
fs.writeFileSync(path.join(dir, 'hang'), `${tag}.25`)
fs.writeFileSync(file, `#!/bin/bash\necho x >> "$1"\nif [[ -f "${dir}/hang" ]]; then sleep "$(cat "${dir}/hang")"; fi\necho done\n`, { mode: 0o755 })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const alive = () => spawnSync('/usr/bin/pgrep', ['-f', `sleep ${tag}.25`], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean)
let escaped = 0
const at = []
for (let i = 0; i < rounds; i += 1) {
  const note = path.join(dir, `n${i}`)
  const child = spawn(file, [note], { stdio: ['ignore', 'pipe', 'pipe'], detached: true })
  while (!fs.existsSync(note)) await sleep(0)
  const wait = (i % 40) / 4 // 0 to 9.75 ms after the note
  const end = performance.now() + wait
  while (performance.now() < end) { /* spin: exact delay */ }
  process.kill(-child.pid, 'SIGKILL')
  await sleep(60)
  let left = alive()
  if (left.length) { await sleep(440); left = alive() }
  if (left.length) {
    escaped += 1; at.push(wait)
    if (escaped === 1) console.log(spawnSync('ps', ['-o', 'pid,ppid,pgid,stat,command', '-p', left.join(',')], { encoding: 'utf8' }).stdout)
    for (const pid of left) process.kill(Number(pid), 'SIGKILL')
  }
}
console.log(JSON.stringify({ platform: process.platform, node: process.version, load: os.loadavg()[0], rounds, escaped, delaysMs: at }))
fs.rmSync(dir, { recursive: true, force: true })
