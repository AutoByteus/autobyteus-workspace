// The candidate repair for probes/group-kill-escape.mjs: SIGKILL the group again until no process is left in it.
// Same shape and timing. Counts rounds that needed more than one kill to end a live member, how long the group took to
// be empty, and children alive afterwards. Usage: node group-kill-until-empty.mjs <rounds>
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const rounds = Number(process.argv[2] ?? 300)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gkue-'))
const file = path.join(dir, 'prog')
const tag = `6${process.pid}`
fs.writeFileSync(path.join(dir, 'hang'), `${tag}.25`)
fs.writeFileSync(file, `#!/bin/bash\necho x >> "$1"\nif [[ -f "${dir}/hang" ]]; then sleep "$(cat "${dir}/hang")"; fi\necho done\n`, { mode: 0o755 })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let survivors = 0, longest = 0
const kills = {}, codes = {}
for (let i = 0; i < rounds; i += 1) {
  const note = path.join(dir, `n${i}`)
  const child = spawn(file, [note], { stdio: ['ignore', 'pipe', 'pipe'], detached: true })
  while (!fs.existsSync(note)) await sleep(0)
  const end = performance.now() + 2 + (i % 6) / 4 // 2 to 3.25 ms: where the escapes were
  while (performance.now() < end) { /* spin */ }
  const from = performance.now()
  let count = 0
  for (;;) {
    try { process.kill(-child.pid, 'SIGKILL'); count += 1 } catch (e) { codes[e.code] = (codes[e.code] ?? 0) + 1; if (e.code === 'ESRCH') break }
    await sleep(5)
  }
  longest = Math.max(longest, performance.now() - from)
  kills[count] = (kills[count] ?? 0) + 1
  await sleep(30)
  const left = spawnSync('/usr/bin/pgrep', ['-f', `sleep ${tag}.25`], { encoding: 'utf8' }).stdout.trim()
  if (left) { survivors += 1; for (const pid of left.split('\n')) process.kill(Number(pid), 'SIGKILL') }
}
console.log(JSON.stringify({ platform: process.platform, node: process.version, load: os.loadavg()[0], rounds, survivors, killsNeeded: kills, errors: codes, longestMs: Math.round(longest) }))
fs.rmSync(dir, { recursive: true, force: true })
