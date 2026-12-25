// Stop sharing on the storage computer while the Mac is refused: Mac clock just before the call, and when the mount left.
import { act, must, say } from './vm.mjs'
const now = () => Number(must('mac', "/usr/bin/python3 -I -c 'import time;print(int(time.time()*1000))'"))
const last = () => must('mac', 'grep mounted ~/j/watch.log | tail -1') // the watcher's lines only, not my marks
if (!/ mounted /.test(last())) throw new Error('not mounted before: ' + last())
const t0 = now()
act('office', 'stopSharing')
for (let i = 0; i < 60 && !/not-mounted/.test(last()); i++) await new Promise((r) => setTimeout(r, 500))
const line = last()
say('gone', /not-mounted/.test(line) ? `+${Number(line.split(' ')[0]) - t0} ms after the Stop call` : 'NOT in 30 s', line)
