// Starts one script in each VM and reads their logs; no polling through `tart exec`, which crashes the guest.
import fs from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { sh } from './vm.mjs'
const officeId = JSON.parse(await fs.readFile(new URL('state.json', import.meta.url), 'utf8')).officeId
const put = async (node, name) => sh(node, `cat > ~/j/${name}`, await fs.readFile(new URL(name, import.meta.url), 'utf8')).code
const launch = (node, unit, log, args) => sh(node, `sudo systemctl reset-failed ${unit} 2>/dev/null; rm -f ~/j/${log}; sudo systemd-run --quiet --collect --unit=${unit} --uid=admin --gid=admin --setenv=HOME=$HOME -p StandardOutput=file:$HOME/j/${log} -p StandardError=file:$HOME/j/${log} "$HOME/n/bin/node" ${args}`)
sh('office', 'rm -f ~/j/real-projects/ready-* ~/j/real-projects/cycle.txt')
console.log(await put('office', 'inside-office.mjs'), await put('laptop', 'inside.mjs'))
console.log(launch('office', 'ab834-cycle', 'cycle.log', '$HOME/j/inside-office.mjs').code, launch('laptop', 'ab834-cycle', 'cycle.log', `$HOME/j/inside.mjs ${officeId}`).code)
await delay(300_000)
const logs = Object.fromEntries(['office', 'laptop'].map((node) => [node, sh(node, 'cat ~/j/cycle.log; uptime -p; echo "kernel-faults=$(sudo dmesg | grep -cE "Kernel panic|Oops|BUG: |blocked for more than")"; true').out]))
const at = (text, key) => new Map([...text.matchAll(new RegExp(`cycle (\\d+) ${key}=(\\d+)`, 'g'))].map((m) => [m[1], Number(m[2])]))
const stops = at(logs.office, 'stop_at'), gones = at(logs.laptop, 'gone_at')
const offset = Number(sh('laptop', 'date +%s%3N').out) - Number(sh('office', 'date +%s%3N').out)
const times = [...gones].map(([i, gone]) => (gone - stops.get(i)) / 1000)
console.log('office:\n' + logs.office.split('\n').slice(-4).join('\n'))
console.log('laptop:\n' + logs.laptop.split('\n').slice(-4).join('\n'))
console.log(`cycles with the folder gone: ${times.length}; fastest ${Math.min(...times).toFixed(1)} s, slowest ${Math.max(...times).toFixed(1)} s after Stop sharing (VM clocks differ by about ${(offset / 1000).toFixed(1)} s, one exec apart)`)
