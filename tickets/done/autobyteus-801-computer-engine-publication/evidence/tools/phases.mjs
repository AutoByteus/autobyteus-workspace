// usage: node phases.mjs <install json>  -> prints the install's phase durations from the sampler timeline
import fs from 'node:fs'
const r = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const phases = []
let last = null
for (const t of r.timeline ?? []) {
  const name = (t.progress ?? t.message ?? t.state).replace(/ \d+%$/, '')
  if (name !== last) { phases.push({ name, from: t.tMs }); last = name }
}
const total = r.installMs
const out = phases.map((p, i) => ({ name: p.name, fromS: +(p.from / 1000).toFixed(1), seconds: +((((phases[i + 1]?.from) ?? total) - p.from) / 1000).toFixed(1) }))
for (const p of out) console.log(`${String(p.fromS).padStart(6)} s  +${String(p.seconds).padStart(5)} s  ${p.name}`)
console.log(`total install: ${(total / 1000).toFixed(1)} s`)
