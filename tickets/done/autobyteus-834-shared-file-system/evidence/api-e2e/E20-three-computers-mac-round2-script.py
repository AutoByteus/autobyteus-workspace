# One computer of three working in the shared folder at the same time (autobyteus-834, AC-009). usage: e02.py <role> <run>
import os, random, subprocess, sys, time, json, urllib.request  # variant of e02 for AC-009 with a Mac as the third computer
role, run = sys.argv[1], sys.argv[2]
ROLES = ['office', 'laptop', 'mac']
CLIENTS = ['laptop', 'mac']
base = f'/Volumes/autobyteus-files/projects/e02-{run}'
def barrier(key, n=3):
    urllib.request.urlopen(urllib.request.Request(f'http://192.168.64.1:18900/b/{run}-{key}?n={n}', method='POST'), timeout=600).read()
def sh(cmd):
    p = subprocess.run(['bash', '-c', cmd], capture_output=True, text=True)
    return p.returncode, p.stderr.strip()
def read(path):
    try:
        with open(path, 'rb') as f: return f.read().decode()
    except OSError as e: return f'<{e.__class__.__name__}>'
failures, counts = [], {}
def check(what, got, want):
    counts[what] = counts.get(what, 0) + 1
    if got != want: failures.append(f'{what}: got {got!r} want {want!r}')
if role == 'office': os.makedirs(base, exist_ok=True)
barrier('start')
if role != 'office':
    while not os.path.isdir(base): time.sleep(0.5)

# 1. 200 lock files, the contenders meeting at each one: every lock is won exactly once. Half of them are a race of the two
# connected computers alone (the storage computer writes its own disk and is quicker).
def contenders(i): return CLIENTS if i % 2 else ROLES
if role == 'office': os.makedirs(f'{base}/locks', exist_ok=True)
barrier('locks-dir')
if role != 'office': time.sleep(4)
won = []
for i in range(200):
    who = contenders(i)
    if role not in who: continue
    barrier(f'lock-{i}', len(who))
    time.sleep(random.random() * 0.02)  # a few milliseconds either way, so that each computer is sometimes first
    try:
        fd = os.open(f'{base}/locks/L{i}', os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o644)
        os.write(fd, role.encode()); os.close(fd); won.append(i)
    except FileExistsError: pass
    except OSError as e: failures.append(f'lock L{i}: {e}')
with open(f'{base}/won-{role}.json', 'w') as f: json.dump(won, f)
barrier('locks-done')
time.sleep(4)
wins = {r: json.loads(read(f'{base}/won-{r}.json')) for r in ROLES}
for i in range(200):
    winners = [r for r in ROLES if i in wins[r]]
    check('every lock won exactly once', len(winners), 1)
    check('lock file holds its winner', read(f'{base}/locks/L{i}'), winners[0] if winners else None)
print(f"locks won: {', '.join(f'{r} {len(wins[r])}' for r in ROLES)}")

# 2. One file created by two computers at the same moment (same length, so a local disk cannot mix them either).
pairs = [('laptop', 'mac'), ('laptop', 'office'), ('mac', 'office')]
for i in range(30):
    pair = pairs[i % 3]
    barrier(f'two-{i}')
    if role in pair: sh(f'echo "made-by-{role:<6}-{i}" > {base}/two-{i}')
barrier('two-done'); time.sleep(4)
for i in range(30):
    pair = pairs[i % 3]
    got = read(f'{base}/two-{i}')
    check('one of the two texts, whole', got in [f'made-by-{r:<6}-{i}\n' for r in pair], True)
barrier('two-checked')

# 3 and 4. A file saved over, or added to, by a computer that did not know it: it looked before the other made it, or
# never looked at all. The expected result is what a local disk gives.
SEDI = "-i ''" if sys.platform == 'darwin' else '-i'
OPS = {
    'echo >':   lambda p, s: f'echo "{s}" > {p}',
    'echo >>':  lambda p, s: f'echo "{s}" >> {p}',
    'tee':      lambda p, s: f'echo "{s}" | tee {p} >/dev/null',
    'tee -a':   lambda p, s: f'echo "{s}" | tee -a {p} >/dev/null',
    'py w':     lambda p, s: f'python3 -c \'open("{p}","w").write("{s}\\n")\'',
    'py a':     lambda p, s: f'python3 -c \'open("{p}","a").write("{s}\\n")\'',
    'py r+':    lambda p, s: f'python3 -c \'f=open("{p}","r+"); f.write("{s}\\n"); f.close()\'',
    'cp':       lambda p, s: f'echo "{s}" > /tmp/e02src && cp /tmp/e02src {p}',
    'dd keep':  lambda p, s: f'echo "{s}" | dd of={p} conv=notrunc status=none',
    'sed -i':   lambda p, s: f'sed {SEDI} "s/^made by/{s} -/" {p}',
}
def expected(op, old, new):
    if op in ('echo >>', 'tee -a', 'py a'): return old + new + '\n'
    if op in ('dd keep', 'py r+'): return new + '\n' + old[len(new) + 1:]
    if op == 'sed -i': return old.replace('made by', new + ' -', 1)
    return new + '\n'
combos = [('laptop', 'mac'), ('mac', 'laptop'), ('laptop', 'office'), ('mac', 'office'), ('office', 'laptop'), ('office', 'mac')]
todo = []
n = 0
for looked in (True, False):
    for op in OPS:
        for saver, maker in combos:
            # 'r+' and 'sed -i' need the file to be there when they open it: only after a look or without one, both fine.
            todo.append((n, looked, op, saver, maker)); n += 1
for k, looked, op, saver, maker in todo:
    f = f'{base}/s-{k}'
    old = f'made by {maker} for {k}: a first text that is clearly longer than what is put over it\n'
    new = f'{saver}-{k}'
    if looked and role == saver: os.path.exists(f)          # looked for, not there
    barrier(f's{k}-looked')
    if role == maker:
        with open(f, 'w') as h: h.write(old)
    barrier(f's{k}-made')
    if role == saver:
        code, err = sh(OPS[op](f, new))
        if code != 0: failures.append(f'{op} by {saver} on a file of {maker} (looked={looked}): exit {code} {err}')
    barrier(f's{k}-saved')
barrier('s-done'); time.sleep(4)
for k, looked, op, saver, maker in todo:
    old = f'made by {maker} for {k}: a first text that is clearly longer than what is put over it\n'
    check(f'{op} | saver={saver} maker={maker} looked={looked}', read(f'{base}/s-{k}'), expected(op, old, f'{saver}-{k}'))
barrier('s-checked')

# 5. git: one computer after the other commits in one repository, without looking first.
repo = f'{base}/repo'
if role == 'office':
    sh(f'git init -q {repo} && git -C {repo} config user.email e@e && git -C {repo} config user.name e && git -C {repo} config --add safe.directory "*"')
barrier('git-init')
git = f'git -c safe.directory="*" -C {repo}'
for i in range(15):
    who = ROLES[i % 3]
    barrier(f'git-{i}')
    if role == who:
        code, err = sh(f'echo {who}-{i} > {repo}/f-{i} && echo "{who} {i}" >> {repo}/log.txt && {git} add -A && {git} commit -qm {who}-{i}')
        if code != 0: failures.append(f'git commit {i} by {who}: {code} {err}')
    barrier(f'git-{i}-done')
barrier('git-all'); time.sleep(4)
check('git commits', sh(f'test "$({git} rev-list --count HEAD)" = 15')[0], 0)
check('git fsck', subprocess.run(['bash', '-c', f'{git} fsck --full 2>&1 | grep -ciE "error|missing|corrupt" || true'], capture_output=True, text=True).stdout.strip(), '0')
check('git log.txt', read(f'{repo}/log.txt'), ''.join(f'{ROLES[i % 3]} {i}\n' for i in range(15)))
barrier('git-checked')
# 6. git at the same moment from all three: index.lock is exclusive, everybody gets his commits in by trying again.
for k in range(6):
    for attempt in range(200):
        code, err = sh(f'echo {role}-c{k} > {repo}/c-{role}-{k} && {git} add c-{role}-{k} && {git} commit -qm {role}-c{k} -- c-{role}-{k}')
        if code == 0: break
        time.sleep(random.random() / 5)
    else: failures.append(f'concurrent commit {k} never succeeded: {err}')
barrier('gitc-done'); time.sleep(4)
check('concurrent commits all in', subprocess.run(['bash', '-c', f'{git} rev-list --count HEAD'], capture_output=True, text=True).stdout.strip(), str(15 + 18))
check('git fsck after concurrent', subprocess.run(['bash', '-c', f'{git} fsck --full 2>&1 | grep -ciE "error|missing|corrupt" || true'], capture_output=True, text=True).stdout.strip(), '0')
barrier('end')
print(f'{role}: kernel {os.uname().release}: checks {sum(counts.values())}, failures {len(failures)}')
for name in sorted(set(f.split(":")[0] for f in failures)):
    mine = [f for f in failures if f.split(":")[0] == name]
    print(f'  FAIL x{len(mine)} {mine[0]}')
