// E31d (e31b, the program inside written in Python so that no shell adds its own calls): what the connected computer has after the pair ends - from either side - for a program already inside.
import { setTimeout as delay } from 'node:timers/promises'
import { sh, must, gql, act, say, shares, nodeId, pair, until } from './vm.mjs'
const officeId = nodeId('office'), laptopId = nodeId('laptop')
const folder = '/Volumes/autobyteus-files/projects'
const row = () => act('laptop', 'state').others.find((r) => r.name === 'projects')
const unpair = (on, id) => gql(on, 'mutation($nodeId: String!) { unpairPeerNode(nodeId: $nodeId) }', { nodeId: id }).unpairPeerNode
const reconnect = async () => {
  const state = row()
  if (state?.state === 'connected') return
  if (state?.state === 'ended') say('dismiss', act('laptop', 'disconnect', { nodeId: officeId, name: 'projects' }))
  await until('the share is offered', () => act('laptop', 'state').others.find((r) => r.name === 'projects'), 60_000)
  const answer = act('laptop', 'connect', { nodeId: officeId, name: 'projects' })
  say('connect', answer)
  await until('connected', () => row()?.state === 'connected', 60_000, 500)
}
// A program that is inside before the pair ends: its working folder is in the share, and it holds a file open unread.
const inside = `import os, time, threading
os.chdir('${folder}')
fd = os.open('e31-unread.txt', os.O_RDONLY)
open('/tmp/e31-ready', 'w').write('ready')
while not os.path.exists('/tmp/e31-go'): time.sleep(0.2)
def timed(label, call):
    t = time.monotonic()
    try: r = ('ok ' + repr(call()))[:90]
    except OSError as e: r = f'error {e.errno} {e.strerror}'
    print(f'{label}: {r} after {time.monotonic() - t:.1f} s', flush=True)
calls = [threading.Thread(target=timed, args=('held file read', lambda: os.read(fd, 40))),
         threading.Thread(target=timed, args=('held folder listing', lambda: sorted(os.listdir('.'))[:2]))]
for c in calls: c.start()
for c in calls: c.join()
print('done', flush=True)
`
sh('laptop', 'sudo pkill -9 -f e31-inside; true')
say('cleared the cut-off run; pair again:', pair('office', 'laptop', 'office').state)
await delay(3000)
for (const [side, end] of [['the storage computer (office)', () => unpair('office', laptopId)], ['the connected computer (laptop)', () => unpair('laptop', officeId)]]) {
  say(`--- the pair is ended on ${side}`)
  await reconnect()
  must('office', 'head -c 3000000 /dev/urandom | base64 > ~/j/real-projects/e31-unread.txt')
  sh('laptop', 'cat > ~/j/e31-inside.py', inside)
  must('laptop', 'rm -f /tmp/e31-ready /tmp/e31-go; (nohup python3 -I ~/j/e31-inside.py > ~/j/e31-inside.log 2>&1 < /dev/null &)')
  await until('the program is inside', () => sh('laptop', 'test -e /tmp/e31-ready').code === 0, 30_000, 500)
  say('before:', 'mount', must('laptop', `findmnt -n -o FSTYPE ${folder}`), '| names', must('laptop', `ls -A ${folder} | wc -l`))
  const t0 = Date.now()
  say('unpair:', end())
  await until('the folder is unmounted', () => sh('laptop', `findmnt -n ${folder}`).code !== 0, 30_000, 300)
  say('unmounted after', ((Date.now() - t0) / 1000).toFixed(1), 's')
  say('by path: names', must('laptop', `ls -A ${folder} 2>/dev/null | wc -l`), '| folder', sh('laptop', `stat -c '%A %U' ${folder}`).out,
    '| new file:', sh('laptop', `touch ${folder}/e31-should-not-exist 2>&1 && echo WRITTEN`).out,
    '| old file:', sh('laptop', `cat ${folder}/e31-unread.txt 2>&1 | head -c 120`).out)
  must('laptop', 'touch /tmp/e31-go')
  await until('the program inside finished', () => sh('laptop', 'grep -qx done ~/j/e31-inside.log').code === 0, 600_000, 2000)
  say('program that was inside ->', must('laptop', 'cat ~/j/e31-inside.log').replaceAll('\n', ' | ').slice(0, 400))
  say('storage computer: connected now', act('office', 'state').share.computers)
  say('laptop:', 'fileShares', shares('laptop'), 'row', row()?.state ?? '(none)')
  say('storage computer: files unchanged?', must('office', 'ls ~/j/real-projects | grep -c . ; wc -c < ~/j/real-projects/e31-unread.txt').replaceAll('\n', ' files, unread file bytes '))
  say('pair again:', pair('office', 'laptop', 'office').state)
  await delay(7000)
  say('after pairing again, row:', row()?.state ?? '(none)', '| mounted:', sh('laptop', `findmnt -n -o FSTYPE ${folder}`).out || 'no')
}
await reconnect()
say('restored:', shares('laptop'))
must('office', 'rm -f ~/j/real-projects/e31-unread.txt')
must('laptop', 'rm -f /tmp/e31-ready /tmp/e31-go ~/j/e31-inside.py ~/j/e31-inside.log ~/j/e31-watch.log ~/j/e31-watch.pid ~/j/e31.err ~/j/e31-peer.mjs')
