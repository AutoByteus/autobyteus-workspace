# autobyteus-834: a commit on a connected Mac right after a commit on the storage computer. usage: <real folder> <mounted folder> <rounds>
import os, subprocess, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
name = f'g{int(time.time())}'
def git(where, *a):
    p = subprocess.run(['git', '-c', 'safe.directory=*', '-c', 'user.name=x', '-c', 'user.email=e@e', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', '-C', f'{where}/{name}', *a], capture_output=True, text=True)
    return p.returncode, (p.stderr.strip().splitlines() or [''])[0]
def commit(where, file):
    with open(f'{where}/{name}/{file}', 'w') as f: f.write('x\n')
    a, ea = git(where, 'add', '-A'); b, eb = git(where, 'commit', '-qm', file)
    return (ea if a else eb) if a or b else ''
os.mkdir(f'{real}/{name}'); git(real, 'init', '-q'); commit(real, 'base')
time.sleep(4)
failed, again, lost = [], 0, 0
for k in range(rounds):
    git(mounted, 'status', '--porcelain')
    e = commit(real, f'storage-{k}')
    if e: print('storage computer failed:', e)
    e = commit(mounted, f'mac-{k}')
    if e:
        failed.append(e)
        e2 = commit(mounted, f'mac-{k}')
        if e2: again += 1
    time.sleep(0.5)
log = subprocess.run(['git', '-C', f'{real}/{name}', 'log', '--diff-filter=D', '--name-only', '--format='], capture_output=True, text=True).stdout.split()
fsck = subprocess.run(['git', '-C', f'{real}/{name}', 'fsck'], capture_output=True, text=True)
print(f'  git: {len(failed)} of {rounds} commits refused; refused again at once: {again}; files of the other taken out by a commit: {len(log)}; fsck exit {fsck.returncode}')
for text in sorted({f[:32] for f in failed}): print('     ', text)
