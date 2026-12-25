// AC-011 with a Mac connected: the shared folder's disk is pulled at the storage computer, another disk is put at the
// same place, the first one comes back. The storage computer shares a folder on a SCSI disk of its own (scsi_debug).
import { readFileSync } from 'node:fs'
import { say, sh, must, act, shares, until, nodeId } from './vm.mjs'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const F = '/Volumes/autobyteus-files/usbwork', M = '/mnt/e834usb'
const usb = () => shares('mac').find((s) => s.name === 'usbwork')
const lookScript = `
import os,time,errno
def t(label, f):
    s=time.monotonic()
    try: r=f()
    except OSError as e: r=errno.errorcode.get(e.errno, str(e.errno))
    return f"{label}: {r} ({time.monotonic()-s:.2f}s)"
F='${F}'
print(' | '.join([t('ls', lambda: sorted(n for n in os.listdir(F) if not n.startswith('._'))[:4]), t('read mine.txt', lambda: open(F+'/mine.txt').read().strip()), t('write', lambda: (open(F+'/tried','w').write('x'), 'written')[1])]))
`
const look = (tag) => say(tag, '| mac state', usb()?.state ?? 'not listed', '| on the Mac:', sh('mac', '/usr/bin/python3 -I -', lookScript).out)

say('office stops sharing projects:', act('office', 'stopSharing'))
must('office', `lsmod | grep -q scsi_debug || { sudo modprobe scsi_debug dev_size_mb=256 && sleep 3; }`)
say('the disk:', must('office', `findmnt -no SOURCE,UUID ${M} || { D=$(for d in /sys/block/sd*; do grep -q scsi_debug $d/device/model && basename $d; done | head -1); sudo mkfs.ext4 -q -F -L e834usb /dev/$D && sudo mkdir -p ${M} && sudo mount /dev/$D ${M} && sudo mkdir -p ${M}/work && echo "on the shared disk" | sudo tee ${M}/work/mine.txt >/dev/null && sudo chown -R admin:admin ${M} && findmnt -no SOURCE,UUID ${M}; }`))
say('office shares it:', act('office', 'share', { folder: `${M}/work`, name: 'usbwork' }))
await until('office shares', () => act('office', 'state').share?.state === 'ok', 60_000, 1000)
await until('mac sees it', () => act('mac', 'state').others.some((o) => o.name === 'usbwork'), 60_000, 1000)
say('mac connects:', act('mac', 'connect', { nodeId: nodeId('office'), name: 'usbwork' }))
await until('mac connected', () => usb()?.state === 'connected', 60_000, 1000)
look('before')

must('mac', 'cat > ~/j/probe8.py', readFileSync(`${process.env.HOME}/.cache/e834-api/tools/probe8.py`, 'utf8'))
must('mac', `rm -f ~/j/probe.stop ~/j/e08-*.log; for k in save look; do (nohup /usr/bin/python3 -I ~/j/probe8.py $k ${F}/e09 </dev/null >/dev/null 2>&1 &); done; true`)
await sleep(8000)
const clock = (node) => Number(must(node, `python3 -I -c "import time; print(time.time())"`))
const offset = clock('mac') - clock('office')
const at = clock('office')
say('PULL:', must('office', `D=$(findmnt -no SOURCE ${M}); echo 1 | sudo tee /sys/block/$(basename $D)/device/delete >/dev/null; sleep 1; ls ${M}/work 2>&1 | head -2`).replace(/\n/g, ' | '))
await sleep(12_000)
look('12 s after the pull')
say('office state:', act('office', 'state').share?.state)
// As a desktop does after a yanked disk: the dead mount is taken away; the empty folder on the system disk stays.
say('dead disk unmounted:', must('office', `sudo umount -l ${M}; sleep 4; findmnt -no SOURCE ${M} || echo "nothing mounted"; echo "entries left under the mount point on the system disk: $(ls -A ${M} | wc -l)"`).replace(/\n/g, ' | '))
look('unmounted')
say('another disk at the same place:', must('office', `truncate -s 128M /tmp/other.img && mkfs.ext4 -q -F /tmp/other.img && sudo mount -o loop /tmp/other.img ${M} && sudo mkdir -p ${M}/work && echo "ANOTHER disk" | sudo tee ${M}/work/other.txt >/dev/null && sudo chown -R admin:admin ${M} && findmnt -no SOURCE ${M}`))
await sleep(15_000)
look('15 s with the other disk')
say('on the other disk:', must('office', `cd ${M} && find . -type f | sort | tr '\\n' ' '`))
must('office', `sudo umount ${M}`)
const back = Date.now()
say('first disk back:', must('office', `for h in /sys/class/scsi_host/host*; do echo '- - -' | sudo tee $h/scan >/dev/null; done; sleep 3; D=$(lsblk -rno NAME,LABEL | awk '$2=="e834usb"{print $1}'); sudo mount /dev/$D ${M} && findmnt -no SOURCE ${M}`))
await until('mac connected again', () => usb()?.state === 'connected', 60_000, 500).then(() => say('mac says connected', ((Date.now() - back) / 1000).toFixed(1), 's after the disk was put back (includes the 3 s rescan); no click')).catch(() => say('NOT connected after 60 s:', usb()))
await sleep(5000)
look('back')
must('mac', 'touch ~/j/probe.stop')
await sleep(1500)
const calls = must('mac', 'cat ~/j/e08-save.log').split('\n').map((l) => { const [a, result, dur, i] = l.split(' '); return { at: Number(a) - offset, result, dur: Number(dur), i: Number(i) } })
const looks = must('mac', 'cat ~/j/e08-look.log').split('\n').map((l) => { const [a, result, dur] = l.split(' '); return { at: Number(a) - offset, result, dur: Number(dur) } })
for (const [kind, list] of [['save', calls], ['look', looks]]) {
  const after = list.filter((c) => c.at + c.dur > at)
  const first = after.find((c) => c.result !== 'ok')
  say(kind, 'calls after the pull', after.length, '| errors', after.filter((c) => c.result !== 'ok').length, [...new Set(after.map((c) => c.result))].join(','), '| first error', first ? `${(first.at + first.dur - at).toFixed(2)} s after the pull` : 'none', '| longest call', Math.max(...after.map((c) => c.dur)).toFixed(2), 's | last call', after.at(-1)?.result)
}
const older = calls.filter((c) => c.result === 'ok' && c.at + c.dur < at - 1).map((c) => c.i)
const host = must('mac', 'python3 -I -c "import os; print(os.uname().nodename)"')
say('saves reported done more than 1 s before the pull:', older.length, '| missing or wrong on the first disk:', must('office', `python3 -I - <<'EOF'
bad = []
for i in [${older.join(',')}]:
    try:
        if open('${M}/work/e09/${host}/f%d.txt' % i).read() != 'line %d from ${host}\\n' % i: bad.append(i)
    except OSError: bad.append(i)
print(len(bad), bad[:5])
EOF`))
