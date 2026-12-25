# What a reading computer sees right after another computer changed something. Run on the reader; the writer is the storage
# computer's or another computer's program, asked over the barrier. usage: e19g.py <read|write> <run>
import os, subprocess, sys, time, urllib.request
role, run = sys.argv[1], sys.argv[2]
base = f'/Volumes/autobyteus-files/projects/e19g-{run}'
def barrier(key):
    urllib.request.urlopen(urllib.request.Request(f'http://192.168.64.1:18900/b/{run}-{key}?n=2', method='POST'), timeout=600).read()
def read(p):
    try: return open(p).read()
    except OSError as e: return e.__class__.__name__
def put(p, s):
    with open(p, 'w') as f: f.write(s)
def rename_over(p, s):
    put(p + '.lock', s); os.rename(p + '.lock', p)
CASES = [('saved over in place', put), ('replaced by rename, as git does a ref', rename_over)]
if role == 'write': os.makedirs(base, exist_ok=True)
barrier('start'); time.sleep(4 if role == 'read' else 0)
for c, (name, change) in enumerate(CASES):
    delays = []
    for i in range(12):
        p = f'{base}/{c}-{i}'
        if role == 'write': put(p, 'old\n')
        barrier(f'{c}-{i}-a')
        if role == 'read': time.sleep(3.5); assert read(p) == 'old\n', (p, read(p))
        barrier(f'{c}-{i}-b')
        if role == 'write': change(p, 'new\n')
        barrier(f'{c}-{i}-c')
        if role == 'read':
            start = time.time()
            while read(p) != 'new\n' and time.time() - start < 10: time.sleep(0.05)
            delays.append(time.time() - start)
    if role == 'read': print(f'{name}: seen at once in {sum(d < 0.3 for d in delays)} of 12, longest {max(delays):.1f} s')
# looked for, then made by the other computer
errors = []
for i in range(12):
    p = f'{base}/n-{i}'
    if role == 'read': os.path.exists(p)
    barrier(f'n-{i}-a')
    if role == 'write': put(p, 'made\n')
    barrier(f'n-{i}-b')
    if role == 'read':
        start = time.time()
        while True:
            try: open(p, 'r+').close(); break
            except FileNotFoundError:
                if time.time() - start > 10: break
                time.sleep(0.05)
        errors.append(time.time() - start)
if role == 'read': print(f'looked for, then made elsewhere, opened to change it: there at once in {sum(d < 0.3 for d in errors)} of 12, longest {max(errors):.1f} s')
