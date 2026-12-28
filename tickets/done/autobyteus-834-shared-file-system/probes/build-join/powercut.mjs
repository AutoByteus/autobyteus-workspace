// Share, then cut the storage VM's power at once (its `tart run` process is killed); what is in the records after boot?
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { act, sh, until } from './vm.mjs'
const HERE = new URL('.', import.meta.url).pathname
const records = () => sh('office', 'cd ~/j/data/extensions/shared-file-system/data; for f in share.json connections.json; do [ -e $f ] && echo "$f $(wc -c < $f) bytes" || echo "$f absent"; done; wc -c ~/j/data/file-shares/known-shares.json | cut -d" " -f1').out.replace(/\n/g, '; ')
const restart = () => sh('office', `bash -s <<'EOF'\n${fs.readFileSync(`${HERE}start.sh`, 'utf8')}\nEOF`)
const boot = async () => {
  spawn(`${process.env.HOME}/.cache/mac-vm-834/t.sh`, ['run', 'linux-c', '--no-graphics'], { detached: true, stdio: ['ignore', fs.openSync(`${HERE}../vm-linux-c-cut.log`, 'a'), fs.openSync(`${HERE}../vm-linux-c-cut.log`, 'a')] }).unref()
  await until('linux-c answers', () => sh('office', 'echo up').out === 'up', 90_000, 3000)
}
await until('node', () => act('office', 'state'), 60_000)
if (act('office', 'state').share) act('office', 'stopSharing')
console.log('before share:', records())
act('office', 'share', { name: 'projects', folder: '/home/admin/j/real-projects' })
await until('shared', () => act('office', 'state').share?.state === 'ok', 30_000, 200)
console.log('shared:', records())
await delay(Number(process.env.WAIT_MS ?? 0))
console.log('waited', process.env.WAIT_MS ?? 0, 'ms after sharing')
sh('office', 'echo x > ~/j/unrelated && sync ~/j/unrelated')  // another program flushes its own file, as the node's database does
console.log('another file flushed; commit options:', sh('office', 'findmnt -no OPTIONS /').out)
const pid = execFileSync('pgrep', ['-f', 'tart.app/Contents/MacOS/tart run linux-c']).toString().trim()
process.kill(Number(pid), 'SIGKILL')
console.log('power cut')
await delay(5000)
await boot()
console.log('after boot:', records())
console.log('node', restart().out.split('\n').pop())
await delay(2000)
try { console.log('state:', JSON.stringify(act('office', 'state').share)) } catch (error) { console.log('state:', error.message.slice(0, 200)) }
