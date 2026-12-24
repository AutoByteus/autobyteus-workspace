# E28: two computers commit in one repository in the share, the second (a Mac) right after the first, having just looked. usage: e28.py <first|second> <run> <pause> <folder>
import os, subprocess, sys, time, urllib.request
role, run, pause = sys.argv[1], sys.argv[2], float(sys.argv[3])
repo = f'{sys.argv[4]}/e28-{run}'
def barrier(key):
    urllib.request.urlopen(urllib.request.Request(f'http://192.168.64.1:18900/b/{run}-{key}?n=2', method='POST'), timeout=600).read()
def git(*a):
    p = subprocess.run(['git', '-c', 'safe.directory=*', '-c', f'user.name={role}', '-c', 'user.email=e@e', '-C', repo, *a], capture_output=True, text=True)
    return p.returncode, (p.stderr.strip().splitlines() or [''])[0]
def put(name, text, mode='w'):
    with open(f'{repo}/{name}', mode) as f: f.write(text)
if role == 'first':
    os.makedirs(repo, exist_ok=True); git('init', '-q'); put('shared.txt', 'base\n'); git('add', '-A'); git('commit', '-qm', 'base')
barrier('start'); time.sleep(4)
failed = []
for k in range(20):
    if role == 'second': git('status', '--porcelain')                 # it has looked at the repository just before
    barrier(f'{k}-a')
    if role == 'first':
        put('shared.txt', f'line {k}\n', 'a'); put(f'first-{k}', 'x\n')
        code, err = git('add', '-A'); code2, err2 = git('commit', '-qm', f'first-{k}')
        if code or code2: failed.append(err or err2)
    barrier(f'{k}-b')
    if role == 'second':
        time.sleep(pause)
        put(f'second-{k}', 'x\n'); code, err = git('add', '-A'); code2, err2 = git('commit', '-qm', f'second-{k}')
        if code or code2: failed.append(err or err2)
    barrier(f'{k}-c'); time.sleep(4 if role == 'first' else 0)
print(f'{role}: {len(failed)} of 20 commits failed', (failed[0][:110] if failed else ''))
